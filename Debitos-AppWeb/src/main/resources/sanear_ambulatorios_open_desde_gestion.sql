-- =============================================================================
-- SANEAMIENTO DE PRESTACIONES AMBULATORIAS LEGACY (OPEN -> LIQUIDACIÓN)
-- Base de datos destino: Debitos (PostgreSQL) | Origen: gestion (vía dblink, solo lectura)
--
-- Problema que corrige:
--   Las prestaciones ambulatorias importadas antes del 19/10/2026 (fechaimportacion IS NULL
--   o < 2026-10-19) fueron cargadas por el proceso legacy con `codigo`, `descripcion` y
--   `coseguro` de OPEN (tur_prestaciones / cob_prestaciones) en lugar de los valores
--   efectivamente liquidados en `gestion.cob_detaliq`.
--
-- Cómo usar:
--   1. Reemplazar __PASSWORD_GESTION__ en _cfg.conn (o ejecutar en su lugar el endpoint
--      POST /api/admin/prestaciones/sanear-ambulatorios-legacy si no se usa dblink).
--   2. Elegir alcance en _cfg:
--        * idcabecera_unica = 4480  -> prueba puntual sobre FAC A 0031-00009364
--        * idcabecera_unica = NULL y mes = 8 -> todo Agosto 2026
--        * idcabecera_unica = NULL y mes = NULL -> todo el año (recomendado correr mes a mes)
--   3. Ejecutar primero con aplicar = false (simulación, no escribe nada).
--   4. Si el resumen es correcto, cambiar aplicar = true y volver a ejecutar.
--
-- Reglas de seguridad:
--   * No modifica prestaciones con NC o ND asociada (las informa como bloqueadas_nc_nd).
--   * No modifica prestaciones manuales (amb_liquidado_manual) ni con forzar_valores.
--   * No modifica idregistro, tiporegistro, idcabecera ni importes totales.
--   * Registra la ejecución en amb_liq_modificaciones (origen = 'SQL_MANUAL').
-- =============================================================================

-- PARTE 1: asegurar tablas y columnas de auditoría (idempotente)
CREATE TABLE IF NOT EXISTS amb_liq_modificaciones (
    id                    BIGSERIAL PRIMARY KEY,
    fecha_hora            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    origen                VARCHAR(30)  NOT NULL,
    usuario               VARCHAR(100),
    idcabecera            BIGINT REFERENCES cabecera(id),
    anio_procesado        INTEGER,
    cantidad_prestaciones INTEGER      NOT NULL DEFAULT 0,
    cantidad_cambios      INTEGER      NOT NULL DEFAULT 0,
    cantidad_bloqueadas   INTEGER      NOT NULL DEFAULT 0,
    observaciones         TEXT
);
ALTER TABLE amb_liq_modificaciones ADD COLUMN IF NOT EXISTS anio_procesado INTEGER;
ALTER TABLE amb_liq_modificaciones ADD COLUMN IF NOT EXISTS cantidad_bloqueadas INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS amb_liq_modificaciones_detalle (
    id                BIGSERIAL PRIMARY KEY,
    id_modificacion   BIGINT      NOT NULL REFERENCES amb_liq_modificaciones(id) ON DELETE CASCADE,
    id_prestacion     INTEGER     REFERENCES amb_liquidado(id) ON DELETE SET NULL,
    idregistro        INTEGER,
    tipo_modificacion VARCHAR(30) NOT NULL,
    valor_previo      TEXT,
    valor_nuevo       TEXT,
    estado            VARCHAR(30) NOT NULL DEFAULT 'APLICADA'
);
ALTER TABLE amb_liq_modificaciones_detalle ADD COLUMN IF NOT EXISTS idregistro INTEGER;
ALTER TABLE amb_liq_modificaciones_detalle ADD COLUMN IF NOT EXISTS estado VARCHAR(30) NOT NULL DEFAULT 'APLICADA';

-- PARTE 2: SIMULACIÓN / SANEAMIENTO (en una sola transacción)
BEGIN;

CREATE EXTENSION IF NOT EXISTS dblink;

-- ---- Parámetros de ejecución ------------------------------------------------
CREATE TEMP TABLE _cfg ON COMMIT DROP AS
SELECT
    'host=172.16.15.41 port=9090 dbname=gestion user=yanina password=__PASSWORD_GESTION__ sslmode=require'::text AS conn,
    2026              AS anio,
    8::int            AS mes,              -- NULL = todo el año; 1..12 = un mes puntual (recomendado)
    NULL::bigint      AS idcabecera_unica, -- ej. 4480 para probar solo FAC A 0031-00009364; NULL = todas las facturas del período
    false             AS solo_coseguro,    -- false = corrige codigo + descripcion + coseguro; true = solo coseguro
    false             AS aplicar;          -- <<< cambiar a true para aplicar los cambios

-- ---- 1. Filas locales candidatas (Ambulatorios legacy) ----------------------
CREATE TEMP TABLE _locales ON COMMIT DROP AS
SELECT
    al.id AS id_prestacion,
    al.idregistro,
    al.idcabecera,
    UPPER(TRIM(c.tipo))  AS tipo,
    UPPER(TRIM(c.letra)) AS letra,
    c.ptovta,
    c.numero,
    COALESCE(c.comprobante, UPPER(TRIM(c.tipo)) || ' ' || UPPER(TRIM(c.letra)) || LPAD(c.ptovta::text, 4, '0') || '-' || LPAD(c.numero::text, 8, '0')) AS comprobante,
    c.fecha AS fecha_factura,
    al.paciente,
    al.fecha,
    NULLIF(TRIM(al.codigo), '')                  AS codigo_prev,
    NULLIF(TRIM(al.descripcion), '')             AS descripcion_prev,
    ROUND(COALESCE(al.coseguro, 0)::numeric, 2)  AS coseguro_prev,
    (EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
     OR EXISTS (SELECT 1 FROM notadedebito  nd WHERE nd.id_prestacion = al.id)) AS tiene_nc_nd
FROM amb_liquidado al
JOIN cabecera c ON c.id = al.idcabecera
CROSS JOIN _cfg cfg
WHERE (al.tiporegistro = 'Ambulatorios' OR (al.tiporegistro IS NULL AND al.nro_internacion IS NULL))
  AND al.idcabecera IS NOT NULL
  AND al.idregistro IS NOT NULL
  AND (al.fechaimportacion IS NULL OR al.fechaimportacion < DATE '2026-10-19')
  AND UPPER(TRIM(c.tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
  AND c.letra IS NOT NULL AND c.ptovta IS NOT NULL AND c.numero IS NOT NULL
  AND (cfg.idcabecera_unica IS NOT NULL AND c.id = cfg.idcabecera_unica
       OR (cfg.idcabecera_unica IS NULL
           AND EXTRACT(YEAR FROM c.fecha) = cfg.anio
           AND (cfg.mes IS NULL OR EXTRACT(MONTH FROM c.fecha) = cfg.mes)))
  AND NULLIF(TRIM(COALESCE(al.forzar_valores, '')), '') IS NULL
  AND NOT EXISTS (SELECT 1 FROM amb_liquidado_manual alm WHERE alm.id_amb_liquidado = al.id);

CREATE INDEX ON _locales (idregistro, tipo, letra, ptovta, numero);

-- ---- 2. Valores liquidados en Gestión (cob_detaliq) para el mismo rango -----
CREATE TEMP TABLE _rango ON COMMIT DROP AS
SELECT
    COALESCE((SELECT (MIN(fecha_factura) - INTERVAL '15 days')::date FROM _locales),
             (make_date(cfg.anio, COALESCE(cfg.mes, 1), 1) - INTERVAL '15 days')::date) AS f_desde,
    COALESCE((SELECT (MAX(fecha_factura) + INTERVAL '15 days')::date FROM _locales),
             (make_date(cfg.anio, COALESCE(cfg.mes, 12), 1) + INTERVAL '1 month' + INTERVAL '15 days')::date) AS f_hasta
FROM _cfg cfg;

CREATE TEMP TABLE _gestion ON COMMIT DROP AS
SELECT g.*
FROM _cfg cfg
CROSS JOIN _rango r,
LATERAL dblink(cfg.conn, format($q$
    SELECT
        cd.idregistro,
        UPPER(TRIM(cl.tipo_doc)) AS tipo,
        UPPER(TRIM(cl.letra))    AS letra,
        TRIM(cl.num4)::int       AS ptovta,
        TRIM(cl.num8)::int       AS numero,
        NULLIF(TRIM(cd.codigo), '')                  AS codigo_liq,
        NULLIF(TRIM(cd.descripcion), '')             AS desc_liq,
        ROUND(COALESCE(cd.coseguro, 0)::numeric, 2)  AS coseguro_liq
    FROM cob_detaliq cd
    JOIN cob_liquidaciones cl ON cl.idliquidacion = cd.idliquidacion
    WHERE cl.tipo_doc IS NOT NULL AND TRIM(cl.tipo_doc) <> ''
      AND cl.letra IS NOT NULL AND TRIM(cl.letra) <> ''
      AND cl.num4 ~ '^\s*[0-9]+\s*$'
      AND cl.num8 ~ '^\s*[0-9]+\s*$'
      AND cl.fecha >= %L::date
      AND cl.fecha <= %L::date
      AND cd.idregistro IS NOT NULL
$q$,
    r.f_desde,
    r.f_hasta
)) AS g(
    idregistro   int,
    tipo         text,
    letra        text,
    ptovta       int,
    numero       int,
    codigo_liq   text,
    desc_liq     text,
    coseguro_liq numeric
);

CREATE INDEX ON _gestion (idregistro, tipo, letra, ptovta, numero);

-- ---- 3. Comparación fila a fila ---------------------------------------------
CREATE TEMP TABLE _cambios ON COMMIT DROP AS
SELECT x.*,
       (x.cambio_codigo OR x.cambio_coseguro) AS hay_cambio
FROM (
    SELECT
        l.id_prestacion,
        l.idregistro,
        l.idcabecera,
        l.comprobante,
        l.paciente,
        l.fecha,
        l.tiene_nc_nd,
        l.codigo_prev,
        CASE WHEN NOT cfg.solo_coseguro AND g.codigo_liq IS NOT NULL THEN g.codigo_liq ELSE l.codigo_prev END AS codigo_new,
        l.descripcion_prev,
        CASE WHEN NOT cfg.solo_coseguro AND l.codigo_prev IS DISTINCT FROM COALESCE(g.codigo_liq, l.codigo_prev)
             THEN COALESCE(g.desc_liq, l.descripcion_prev)
             ELSE l.descripcion_prev END AS descripcion_new,
        l.coseguro_prev,
        g.coseguro_liq AS coseguro_new,
        (NOT cfg.solo_coseguro AND l.codigo_prev IS DISTINCT FROM COALESCE(g.codigo_liq, l.codigo_prev)) AS cambio_codigo,
        (l.coseguro_prev <> g.coseguro_liq) AS cambio_coseguro
    FROM _locales l
    JOIN _gestion g
      ON g.idregistro = l.idregistro
     AND g.tipo       = l.tipo
     AND g.letra      = l.letra
     AND g.ptovta     = l.ptovta
     AND g.numero     = l.numero
    CROSS JOIN _cfg cfg
) x
WHERE x.cambio_codigo OR x.cambio_coseguro;

-- ---- 4. Detalle por campo modificado ----------------------------------------
CREATE TEMP TABLE _detalle ON COMMIT DROP AS
SELECT c.id_prestacion, c.idregistro, c.comprobante, c.paciente, c.fecha, c.tiene_nc_nd, v.tipo, v.previo, v.nuevo
FROM _cambios c
CROSS JOIN LATERAL (VALUES
    ('CODIGO',      c.codigo_prev,         c.codigo_new,         c.cambio_codigo),
    ('DESCRIPCION', c.descripcion_prev,    c.descripcion_new,    c.cambio_codigo AND c.descripcion_prev IS DISTINCT FROM c.descripcion_new),
    ('COSEGURO',    c.coseguro_prev::text, c.coseguro_new::text, c.cambio_coseguro)
) AS v(tipo, previo, nuevo, cambio)
WHERE v.cambio;

-- ---- 5. Aplicación y auditoría (solo si aplicar = true) ---------------------
CREATE TEMP TABLE _mod (id BIGINT) ON COMMIT DROP;

INSERT INTO amb_liq_modificaciones (
    origen, usuario, idcabecera, anio_procesado,
    cantidad_prestaciones, cantidad_cambios, cantidad_bloqueadas, observaciones
)
SELECT
    'SQL_MANUAL',
    current_user,
    cfg.idcabecera_unica,
    cfg.anio,
    (SELECT COUNT(DISTINCT id_prestacion) FROM _detalle WHERE NOT tiene_nc_nd),
    (SELECT COUNT(*)                      FROM _detalle WHERE NOT tiene_nc_nd),
    (SELECT COUNT(DISTINCT id_prestacion) FROM _detalle WHERE tiene_nc_nd),
    'Saneamiento Ambulatorios legacy (OPEN -> cob_detaliq) año=' || cfg.anio ||
    COALESCE(' mes=' || cfg.mes, ' (todo el año)') ||
    ' solo_coseguro=' || cfg.solo_coseguro ||
    '. Facturas afectadas: ' || (SELECT COUNT(DISTINCT idcabecera) FROM _cambios WHERE NOT tiene_nc_nd)
FROM _cfg cfg
WHERE cfg.aplicar AND EXISTS (SELECT 1 FROM _detalle);

INSERT INTO _mod
SELECT currval(pg_get_serial_sequence('amb_liq_modificaciones', 'id'))
WHERE (SELECT aplicar FROM _cfg) AND EXISTS (SELECT 1 FROM _detalle);

-- Persistir detalle campo por campo (acotado a 25.000 filas si se corre en bloque anual masivo)
INSERT INTO amb_liq_modificaciones_detalle (
    id_modificacion, id_prestacion, idregistro, tipo_modificacion, valor_previo, valor_nuevo, estado
)
SELECT
    m.id,
    d.id_prestacion,
    d.idregistro,
    d.tipo,
    d.previo,
    d.nuevo,
    CASE WHEN d.tiene_nc_nd THEN 'BLOQUEADA_NC_ND' ELSE 'APLICADA' END
FROM (
    SELECT * FROM _detalle
    ORDER BY tiene_nc_nd DESC, idregistro, tipo
    LIMIT 25000
) d
CROSS JOIN _mod m;

UPDATE amb_liquidado al
SET codigo      = c.codigo_new,
    descripcion = c.descripcion_new,
    coseguro    = c.coseguro_new
FROM _cambios c, _cfg cfg
WHERE cfg.aplicar
  AND al.id = c.id_prestacion
  AND NOT c.tiene_nc_nd
  AND NULLIF(TRIM(COALESCE(al.forzar_valores, '')), '') IS NULL
  AND NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
  AND NOT EXISTS (SELECT 1 FROM notadedebito  nd WHERE nd.id_prestacion = al.id);

-- ---- Resultado 1: Resumen general -------------------------------------------
SELECT
    (SELECT aplicar FROM _cfg)                                                     AS aplicado,
    (SELECT COUNT(*) FROM _locales)                                                AS ambulatorios_legacy_evaluados,
    (SELECT COUNT(DISTINCT idcabecera) FROM _cambios WHERE NOT tiene_nc_nd)        AS facturas_a_actualizar,
    (SELECT COUNT(*) FROM _cambios WHERE NOT tiene_nc_nd)                          AS prestaciones_a_actualizar,
    (SELECT COUNT(*) FROM _cambios WHERE NOT tiene_nc_nd AND cambio_coseguro)      AS con_cambio_coseguro,
    (SELECT COUNT(*) FROM _cambios WHERE NOT tiene_nc_nd AND cambio_codigo)        AS con_cambio_codigo,
    (SELECT COUNT(*) FROM _cambios WHERE tiene_nc_nd)                              AS bloqueadas_nc_nd,
    (SELECT COUNT(*) FROM _detalle WHERE NOT tiene_nc_nd)                          AS campos_modificados,
    (SELECT id FROM _mod)                                                          AS id_modificacion;

-- ---- Resultado 2: Muestra de las primeras 100 diferencias -------------------
SELECT
    d.comprobante,
    d.id_prestacion,
    d.idregistro,
    d.fecha,
    d.paciente,
    CASE WHEN d.tiene_nc_nd THEN 'BLOQUEADA_NC_ND' ELSE 'ACTUALIZABLE' END AS estado,
    d.tipo AS tipo_modificacion,
    d.previo AS valor_previo,
    d.nuevo AS valor_nuevo
FROM _detalle d
ORDER BY d.tiene_nc_nd DESC, d.tipo = 'COSEGURO' DESC, d.comprobante, d.idregistro
LIMIT 100;

COMMIT; -- con aplicar = false no se escribió nada; con true se confirma el saneamiento
