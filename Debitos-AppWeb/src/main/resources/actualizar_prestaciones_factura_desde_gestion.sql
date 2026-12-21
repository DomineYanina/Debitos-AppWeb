-- =============================================================================
-- ACTUALIZACIÓN PUNTUAL DE PRESTACIONES DE UNA FACTURA DESDE GESTIÓN (INTERNADOS)
-- Base de datos: Debitos (PostgreSQL)  |  Origen: gestion (vía dblink, solo lectura)
--
-- Qué hace:
--   1. PARTE 1: crea (si no existen) amb_liq_modificaciones y amb_liq_modificaciones_detalle.
--   2. PARTE 2: compara las prestaciones de la factura contra Gestión y, SOLO si
--      aplicar = true, las actualiza y registra cada cambio (fecha, usuario, valor previo/nuevo).
--
-- Reglas:
--   * Con aplicar = false (valor por defecto) es una simulación: no modifica nada.
--   * No toca prestaciones con NC/ND asociada (se informan como BLOQUEADAS_NC_ND).
--   * No modifica idregistro, tiporegistro ni idcabecera (no afecta el índice único).
--   * usar_codigo_liquidado = true toma el código con el que se liquidó (cob_detaliq_i.codigo,
--     ej. 180); con false toma el del catálogo (cob_prestaciones.codigo, ej. 1791/1792).
-- =============================================================================


-- =============================================================================
-- PARTE 1: TABLAS DE REGISTRO (ejecutar una sola vez)
-- =============================================================================
CREATE TABLE IF NOT EXISTS amb_liq_modificaciones (
    id                    BIGSERIAL PRIMARY KEY,
    fecha_hora            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    origen                VARCHAR(30)  NOT NULL,          -- SQL_MANUAL | SYNC_AUTO | SYNC_MANUAL
    usuario               VARCHAR(100),
    idcabecera            BIGINT REFERENCES cabecera(id), -- NULL si el proceso abarca varias facturas
    cantidad_prestaciones INTEGER      NOT NULL DEFAULT 0, -- prestaciones distintas afectadas
    cantidad_cambios      INTEGER      NOT NULL DEFAULT 0, -- filas de detalle (campos modificados)
    observaciones         TEXT
);

CREATE TABLE IF NOT EXISTS amb_liq_modificaciones_detalle (
    id                BIGSERIAL PRIMARY KEY,
    id_modificacion   BIGINT      NOT NULL REFERENCES amb_liq_modificaciones(id) ON DELETE CASCADE,
    id_prestacion     INTEGER     NOT NULL REFERENCES amb_liquidado(id) ON DELETE CASCADE,
    tipo_modificacion VARCHAR(30) NOT NULL,               -- CODIGO, DESCRIPCION, CANTIDAD, ESPECIALISTA, ...
    valor_previo      TEXT,
    valor_nuevo       TEXT
);

CREATE INDEX IF NOT EXISTS idx_amb_liq_mod_det_mod   ON amb_liq_modificaciones_detalle (id_modificacion);
CREATE INDEX IF NOT EXISTS idx_amb_liq_mod_det_prest ON amb_liq_modificaciones_detalle (id_prestacion);
CREATE INDEX IF NOT EXISTS idx_amb_liq_mod_fecha     ON amb_liq_modificaciones (fecha_hora DESC);


-- =============================================================================
-- PARTE 2: SIMULACIÓN / ACTUALIZACIÓN (ejecutar completa, en una sola transacción)
-- =============================================================================
BEGIN;

CREATE EXTENSION IF NOT EXISTS dblink;

-- ---- Parámetros -------------------------------------------------------------
CREATE TEMP TABLE _cfg ON COMMIT DROP AS
SELECT
    'host=172.16.15.41 port=9090 dbname=gestion user=yanina password=__PASSWORD_GESTION__ sslmode=require'::text AS conn,
    'FAC'::text AS tipo,
    'B'::text   AS letra,
    30          AS ptovta,
    4484        AS numero,
    true        AS usar_codigo_liquidado,
    false       AS aplicar;                       -- <<< cambiar a true para actualizar

ALTER TABLE _cfg ADD COLUMN idcabecera BIGINT;
UPDATE _cfg SET idcabecera = (
    SELECT c.id FROM cabecera c
    WHERE UPPER(TRIM(c.tipo)) = _cfg.tipo AND UPPER(TRIM(c.letra)) = _cfg.letra
      AND c.ptovta = _cfg.ptovta AND c.numero = _cfg.numero);

-- ---- Valores actuales en Gestión para la factura ------------------------------
CREATE TEMP TABLE _gestion ON COMMIT DROP AS
SELECT g.*
FROM _cfg c,
LATERAL dblink(c.conn, format($q$
    SELECT ip.id AS idregistro, ip.idliquidacion, ip.cantidad::numeric AS cantidad,
           NULLIF(TRIM(cdi.codigo), '')      AS cdi_codigo,
           NULLIF(TRIM(cdi.descripcion), '') AS cdi_desc,
           NULLIF(TRIM(cp.codigo), '')       AS cp_codigo,
           NULLIF(TRIM(cp.descripcion), '')  AS cp_desc,
           cdi.especialista, cdi.ayudante, cdi.anestesista, cdi.gastos, cdi.iva
    FROM int_prestaciones ip
    JOIN cob_liquidaciones cl ON cl.idliquidacion = ip.idliquidacion
    LEFT JOIN cob_prestaciones cp ON cp.idprestacion = ip.idprestacion
    LEFT JOIN cob_detaliq_i cdi ON cdi.idregistro = ip.id AND cdi.idliquidacion = ip.idliquidacion
    WHERE UPPER(TRIM(cl.tipo_doc)) = %L AND UPPER(TRIM(cl.letra)) = %L
      AND TRIM(cl.num4) = %L AND TRIM(cl.num8) = %L
$q$, c.tipo, c.letra, LPAD(c.ptovta::text, 4, '0'), LPAD(c.numero::text, 8, '0')))
AS g(idregistro int, idliquidacion int, cantidad numeric,
     cdi_codigo text, cdi_desc text, cp_codigo text, cp_desc text,
     especialista numeric, ayudante numeric, anestesista numeric, gastos numeric, iva numeric);

-- ---- Comparación fila a fila (valores previos vs nuevos) ----------------------
CREATE TEMP TABLE _cambios ON COMMIT DROP AS
SELECT x.*,
       (x.codigo_prev      IS DISTINCT FROM x.codigo_new
     OR x.descripcion_prev IS DISTINCT FROM x.descripcion_new
     OR x.cantidad_prev    <> x.cantidad_new
     OR x.especialista_prev<> x.especialista_new
     OR x.ayudantes_prev   <> x.ayudantes_new
     OR x.anestesista_prev <> x.anestesista_new
     OR x.gastos_prev      <> x.gastos_new
     OR x.iva_prev         <> x.iva_new
     OR x.total_neto_prev  <> x.total_neto_new
     OR x.total_prev       <> x.total_new) AS hay_cambio
FROM (
    SELECT al.id AS id_prestacion, al.idregistro,
           (EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
         OR EXISTS (SELECT 1 FROM notadedebito  nd WHERE nd.id_prestacion = al.id)) AS tiene_nc_nd,
           NULLIF(TRIM(al.codigo), '')      AS codigo_prev,
           n.codigo                         AS codigo_new,
           NULLIF(TRIM(al.descripcion), '') AS descripcion_prev,
           -- La descripción solo se actualiza si cambia el código (evita ruido cosmético Nº vs N)
           CASE WHEN NULLIF(TRIM(al.codigo), '') IS DISTINCT FROM n.codigo
                THEN n.descripcion ELSE NULLIF(TRIM(al.descripcion), '') END AS descripcion_new,
           ROUND(COALESCE(al.cantidad, 0)::numeric, 2)     AS cantidad_prev,     ROUND(n.cantidad, 2)     AS cantidad_new,
           ROUND(COALESCE(al.especialista, 0)::numeric, 2) AS especialista_prev, ROUND(n.especialista, 2) AS especialista_new,
           ROUND(COALESCE(al.ayudantes, 0)::numeric, 2)    AS ayudantes_prev,    ROUND(n.ayudantes, 2)    AS ayudantes_new,
           ROUND(COALESCE(al.anestesista, 0)::numeric, 2)  AS anestesista_prev,  ROUND(n.anestesista, 2)  AS anestesista_new,
           ROUND(COALESCE(al.gastos, 0)::numeric, 2)       AS gastos_prev,       ROUND(n.gastos, 2)       AS gastos_new,
           ROUND(COALESCE(al.iva, 0)::numeric, 2)          AS iva_prev,          ROUND(n.iva, 2)          AS iva_new,
           ROUND(COALESCE(al.total_neto, 0)::numeric, 2)   AS total_neto_prev,   ROUND(n.total_neto, 2)   AS total_neto_new,
           ROUND(COALESCE(al.total, 0)::numeric, 2)        AS total_prev,        ROUND(n.total, 2)        AS total_new
    FROM _cfg c
    JOIN amb_liquidado al ON al.idcabecera = c.idcabecera AND al.tiporegistro = 'Internados'
    JOIN _gestion g ON g.idregistro = al.idregistro
    CROSS JOIN LATERAL (
        SELECT CASE WHEN c.usar_codigo_liquidado AND g.cdi_codigo IS NOT NULL THEN g.cdi_codigo ELSE g.cp_codigo END AS codigo,
               CASE WHEN c.usar_codigo_liquidado AND g.cdi_desc   IS NOT NULL THEN g.cdi_desc   ELSE g.cp_desc   END AS descripcion,
               COALESCE(g.cantidad, 0)     AS cantidad,
               COALESCE(g.especialista, 0) AS especialista,
               COALESCE(g.ayudante, 0)     AS ayudantes,
               COALESCE(g.anestesista, 0)  AS anestesista,
               COALESCE(g.gastos, 0)       AS gastos,
               COALESCE(g.iva, 0)          AS iva,
               COALESCE(g.especialista, 0) + COALESCE(g.ayudante, 0) + COALESCE(g.anestesista, 0) + COALESCE(g.gastos, 0) AS total_neto,
               COALESCE(g.especialista, 0) + COALESCE(g.ayudante, 0) + COALESCE(g.anestesista, 0) + COALESCE(g.gastos, 0) + COALESCE(g.iva, 0) AS total
    ) n
) x;

-- ---- Detalle: una fila por campo modificado ----------------------------------------
CREATE TEMP TABLE _detalle ON COMMIT DROP AS
SELECT c.id_prestacion, c.idregistro, c.tiene_nc_nd, v.tipo, v.previo, v.nuevo
FROM _cambios c
CROSS JOIN LATERAL (VALUES
    ('CODIGO',       c.codigo_prev,              c.codigo_new,              c.codigo_prev      IS DISTINCT FROM c.codigo_new),
    ('DESCRIPCION',  c.descripcion_prev,         c.descripcion_new,         c.descripcion_prev IS DISTINCT FROM c.descripcion_new),
    ('CANTIDAD',     c.cantidad_prev::text,      c.cantidad_new::text,      c.cantidad_prev     <> c.cantidad_new),
    ('ESPECIALISTA', c.especialista_prev::text,  c.especialista_new::text,  c.especialista_prev <> c.especialista_new),
    ('AYUDANTES',    c.ayudantes_prev::text,     c.ayudantes_new::text,     c.ayudantes_prev    <> c.ayudantes_new),
    ('ANESTESISTA',  c.anestesista_prev::text,   c.anestesista_new::text,   c.anestesista_prev  <> c.anestesista_new),
    ('GASTOS',       c.gastos_prev::text,        c.gastos_new::text,        c.gastos_prev       <> c.gastos_new),
    ('IVA',          c.iva_prev::text,           c.iva_new::text,           c.iva_prev          <> c.iva_new),
    ('TOTAL_NETO',   c.total_neto_prev::text,    c.total_neto_new::text,    c.total_neto_prev   <> c.total_neto_new),
    ('TOTAL',        c.total_prev::text,         c.total_new::text,         c.total_prev        <> c.total_new)
) AS v(tipo, previo, nuevo, cambio)
WHERE v.cambio;

-- ---- Aplicación (solo si aplicar = true) ------------------------------------------------
CREATE TEMP TABLE _mod (id BIGINT) ON COMMIT DROP;

INSERT INTO amb_liq_modificaciones (origen, usuario, idcabecera, cantidad_prestaciones, cantidad_cambios, observaciones)
SELECT 'SQL_MANUAL', current_user, f.idcabecera,
       (SELECT COUNT(DISTINCT id_prestacion) FROM _detalle WHERE NOT tiene_nc_nd),
       (SELECT COUNT(*)                      FROM _detalle WHERE NOT tiene_nc_nd),
       'Actualización manual desde Gestión de la factura ' || f.tipo || ' ' || f.letra ||
       LPAD(f.ptovta::text, 4, '0') || '-' || LPAD(f.numero::text, 8, '0') ||
       ' (código liquidado: ' || f.usar_codigo_liquidado || '). Bloqueadas por NC/ND: ' ||
       (SELECT COUNT(DISTINCT id_prestacion) FROM _detalle WHERE tiene_nc_nd)
FROM _cfg f
WHERE f.aplicar AND EXISTS (SELECT 1 FROM _detalle WHERE NOT tiene_nc_nd);

INSERT INTO _mod
SELECT currval(pg_get_serial_sequence('amb_liq_modificaciones', 'id'))
WHERE (SELECT aplicar FROM _cfg) AND EXISTS (SELECT 1 FROM _detalle WHERE NOT tiene_nc_nd);

INSERT INTO amb_liq_modificaciones_detalle (id_modificacion, id_prestacion, tipo_modificacion, valor_previo, valor_nuevo)
SELECT m.id, d.id_prestacion, d.tipo, d.previo, d.nuevo
FROM _detalle d CROSS JOIN _mod m
WHERE NOT d.tiene_nc_nd;

UPDATE amb_liquidado al
SET codigo       = c.codigo_new,
    descripcion  = c.descripcion_new,
    cantidad     = c.cantidad_new,
    especialista = c.especialista_new,
    ayudantes    = c.ayudantes_new,
    anestesista  = c.anestesista_new,
    gastos       = c.gastos_new,
    iva          = c.iva_new,
    total_neto   = c.total_neto_new,
    total        = c.total_new
FROM _cambios c, _cfg f
WHERE f.aplicar AND al.id = c.id_prestacion AND c.hay_cambio AND NOT c.tiene_nc_nd;

-- ---- Resultado 1: resumen ---------------------------------------------------------------
SELECT (SELECT aplicar FROM _cfg)                                                    AS aplicado,
       (SELECT COUNT(*) FROM amb_liquidado al, _cfg c WHERE al.idcabecera = c.idcabecera) AS prestaciones_en_factura_debitos,
       (SELECT COUNT(*) FROM _gestion)                                               AS prestaciones_en_gestion,
       (SELECT COUNT(*) FROM _cambios WHERE hay_cambio AND NOT tiene_nc_nd)          AS prestaciones_a_actualizar,
       (SELECT COUNT(*) FROM _cambios WHERE hay_cambio AND tiene_nc_nd)              AS bloqueadas_nc_nd,
       (SELECT COUNT(*) FROM _detalle WHERE NOT tiene_nc_nd)                         AS campos_modificados,
       (SELECT id FROM _mod)                                                         AS id_modificacion;

-- ---- Resultado 2: detalle de cambios (lo que se modificará / se modificó) ---------------------
SELECT d.id_prestacion, d.idregistro,
       CASE WHEN d.tiene_nc_nd THEN 'BLOQUEADA_NC_ND' ELSE 'ACTUALIZABLE' END AS estado,
       d.tipo AS tipo_modificacion, d.previo AS valor_previo, d.nuevo AS valor_nuevo
FROM _detalle d
ORDER BY d.idregistro, d.tipo;

COMMIT;   -- con aplicar = false no se escribió nada; con true se confirma la actualización
