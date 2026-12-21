package com.debitos.backend.service;

import com.debitos.backend.config.CacheConfig;
import com.debitos.backend.dto.admin.CoberturaOpcionAdminDTO;
import com.debitos.backend.dto.admin.FiltroExtraccionDebitosDTO;
import com.debitos.backend.dto.admin.FiltrosDisponiblesDebitosDTO;
import com.debitos.backend.dto.admin.ResumenExtraccionDebitosDTO;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.streaming.SXSSFSheet;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;

@Service
public class AdminReportesDebitosService {

    private static final Logger log = LoggerFactory.getLogger(AdminReportesDebitosService.class);

    public static final int TOTAL_COLUMNAS = 65;
    private static final int COL_FIN_BLOQUE_A = 21; // Índice 0-based (columnas 1 a 22)
    private static final DateTimeFormatter FMT_FECHA_AR = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter FMT_FECHA_HORA_AR = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final DateTimeFormatter FMT_PERIODO_YM = DateTimeFormatter.ofPattern("yyyy-MM");
    private static final String FORMATO_MONEDA = "$ #,##0.00;($ #,##0.00);$ 0.00";

    public static final String[] HEADERS = new String[] {
            // Bloque A: notadecredito y cabecera NC (1 a 22) - Azul
            "Motivo de Débito",
            "Importe Debitado ($)",
            "Débito Aceptado (Sí/No)",
            "Motivo de Refacturación",
            "Importe a Refacturar ($)",
            "Prestación Englobante",
            "Usuario Auditor",
            "Comentarios Refacturación",
            "Comentarios Débito",
            "Fecha Registro Débito",
            "Estado NC",
            "NC - Tipo",
            "NC - Letra",
            "NC - Pto. Venta",
            "NC - Número",
            "NC - Fecha Emisión",
            "NC - Período",
            "NC - Debe ($)",
            "NC - Haber ($)",
            "NC - Tipo Registro",
            "NC - Cód. Cobertura",
            "NC - Cobertura",

            // Bloque B: amb_liquidado y cabecera Factura (23 a 65) - Verde
            "Fecha de Prestación",
            "Plan Cobertura",
            "DNI / Doc. Paciente",
            "Historia Clínica",
            "Código de Práctica",
            "Descripción de la Práctica",
            "Cantidad",
            "Coseguro ($)",
            "Reintegro ($)",
            "Imp. No Cubierto ($)",
            "Período Prestación",
            "Honorarios Especialista ($)",
            "Honorarios Ayudantes ($)",
            "Honorarios Anestesista ($)",
            "Gastos Sanatoriales ($)",
            "IVA Práctica ($)",
            "Total Práctica ($)",
            "Paciente",
            "Médico / Profesional",
            "Neto Gravado Práctica ($)",
            "Nº Internación",
            "Fecha Ingreso Internación",
            "Fecha Egreso Internación",
            "Efector",
            "Operador Facturación",
            "Operador Recepción",
            "Visto Bueno (VO)",
            "Especialidad Médica",
            "Servicio / Sub-Especialidad",
            "Médico / Centro Derivador",
            "Grupo de Facturación",
            "Centro de Costos",
            "Tipo Internación",
            "Carácter (Prog / Urg)",
            "Operador Liquidación",
            "Factura - Tipo",
            "Factura - Letra",
            "Factura - Pto. Venta",
            "Factura - Número",
            "Factura - Fecha Emisión",
            "Factura - Período",
            "Factura - Debe ($)",
            "Factura - Haber ($)"
    };

    private static final int[] COLUMN_WIDTHS = new int[] {
            // Bloque A (1 a 22)
            34, 18, 20, 34, 18, 20, 18, 42, 42, 16,
            24, 12, 10, 14, 15, 16, 15, 18, 18, 16, 16, 32,
            // Bloque B (23 a 65)
            16, 22, 16, 15, 16, 38, 12, 16, 16, 16, 15,
            18, 18, 18, 18, 16, 18, 30, 30, 18, 15, 16, 16,
            26, 20, 18, 12, 24, 26, 26, 24, 24, 16, 14, 18,
            12, 10, 14, 15, 16, 15, 18, 18
    };

    /**
     * CTE optimizada (compatible con PostgreSQL 11..18):
     * - Reduce cabecera/anulados/asociados únicamente a los idcabecera distintos presentes en notadecredito.
     * - Reemplaza NOT IN (SELECT id FROM mv_ids_anulados) y subconsultas correlacionadas por LEFT JOINs directos.
     * - Acota fc_madre únicamente a los grupos efectivamente referenciados por las NCs válidas.
     */
    private static final String CTE_BASE_NC_FC = """
            WITH nc_cab_ids AS (
                SELECT DISTINCT idcabecera AS id
                FROM notadecredito
                WHERE idcabecera IS NOT NULL
            ),
            c_nc_valid AS (
                SELECT
                    c.id,
                    c.tipo,
                    c.letra,
                    c.ptovta,
                    c.numero,
                    c.fecha,
                    c.periodo,
                    c.debe,
                    c.haber,
                    c.tiporegistro,
                    c.codigo_cobertura,
                    c.cobertura,
                    COALESCE(c.asociadogrupo, c.grupo) AS gid,
                    (
                        mv.id IS NULL
                        AND (
                            c.asociado IS NULL
                            OR (
                                NOT (c_asoc1.id IS NOT NULL
                                     AND UPPER(TRIM(c_asoc1.tipo)) IN ('FC','FAC','FCE','FCA')
                                     AND (c_asoc1.ptovta IS NULL OR c_asoc1.ptovta NOT IN (30, 31, 32, 36, 53)))
                                AND NOT (c_asoc2.id IS NOT NULL
                                     AND UPPER(TRIM(c_asoc2.tipo)) IN ('FC','FAC','FCE','FCA')
                                     AND (c_asoc2.ptovta IS NULL OR c_asoc2.ptovta NOT IN (30, 31, 32, 36, 53)))
                            )
                        )
                    ) AS es_valida
                FROM nc_cab_ids ids
                INNER JOIN cabecera c ON c.id = ids.id
                LEFT JOIN mv_ids_anulados mv ON mv.id = c.id
                LEFT JOIN cabecera c_asoc1 ON c_asoc1.id = c.asociado
                LEFT JOIN cabecera c_asoc2 ON c_asoc2.id = c_asoc1.asociado
            ),
            gids_nc AS (
                SELECT DISTINCT gid
                FROM c_nc_valid
                WHERE es_valida AND gid IS NOT NULL
            ),
            fc_madre AS (
                SELECT DISTINCT ON (COALESCE(c.asociadogrupo, c.grupo))
                    COALESCE(c.asociadogrupo, c.grupo) AS gid,
                    COALESCE(fpc.periodo_corregido, c.periodo) AS periodo,
                    c.fecha,
                    c.tiporegistro,
                    c.codigo_cobertura,
                    c.cobertura,
                    c.tipo,
                    c.letra,
                    c.ptovta,
                    c.numero
                FROM gids_nc g
                INNER JOIN cabecera c ON COALESCE(c.asociadogrupo, c.grupo) = g.gid
                LEFT JOIN mv_ids_anulados mv ON mv.id = c.id
                LEFT JOIN facturas_periodos_corregidos fpc ON fpc.id_cabecera = c.id
                WHERE UPPER(TRIM(c.tipo)) IN ('FC', 'FAC', 'FCE', 'FCA')
                  AND c.ptovta IN (30, 31, 32, 36, 53)
                  AND mv.id IS NULL
                ORDER BY COALESCE(c.asociadogrupo, c.grupo), c.fecha ASC, c.id ASC
            )
            """;

    private static final String EXPR_PERIODO_FACTURA = """
            COALESCE(
                fpc_fc.periodo_corregido,
                c_fc.periodo,
                fc.periodo,
                c_fc.fecha,
                fc.fecha
            )
            """;

    private static final String EXPR_CODIGO_COBERTURA_EFECTIVO = """
            COALESCE(
                NULLIF(TRIM(c_nc.codigo_cobertura), ''),
                NULLIF(TRIM(c_fc.codigo_cobertura), ''),
                NULLIF(TRIM(fc.codigo_cobertura), ''),
                NULLIF(TRIM(al.codigo_cobertura), '')
            )
            """;

    private static final String EXPR_COBERTURA_EFECTIVA = """
            COALESCE(
                NULLIF(TRIM(c_nc.cobertura), ''),
                NULLIF(TRIM(c_fc.cobertura), ''),
                NULLIF(TRIM(fc.cobertura), '')
            )
            """;

    private static final String EXPR_TIPO_REGISTRO_EFECTIVO = """
            COALESCE(
                NULLIF(TRIM(c_nc.tiporegistro), ''),
                NULLIF(TRIM(c_fc.tiporegistro), ''),
                NULLIF(TRIM(fc.tiporegistro), ''),
                NULLIF(TRIM(al.tiporegistro), '')
            )
            """;

    private static final String FROM_BASE_WHERE = """
            FROM notadecredito nc
            LEFT JOIN c_nc_valid c_nc
                ON nc.idcabecera = c_nc.id
            LEFT JOIN fc_madre fc
                ON c_nc.gid = fc.gid
            INNER JOIN LATERAL (
                SELECT al.*
                FROM amb_liquidado al
                WHERE al.id = nc.id_prestacion
                LIMIT 1
            ) al ON TRUE
            LEFT JOIN cabecera c_fc
                ON al.idcabecera = c_fc.id
            LEFT JOIN mv_ids_anulados mv_fc
                ON mv_fc.id = c_fc.id
            LEFT JOIN facturas_periodos_corregidos fpc_fc
                ON fpc_fc.id_cabecera = c_fc.id
            WHERE (c_nc.id IS NULL OR c_nc.es_valida)
              AND (c_fc.id IS NULL OR (mv_fc.id IS NULL AND c_fc.ptovta IN (30, 31, 32, 36, 53)))
              AND (NULLIF(TRIM(c_nc.codigo_cobertura), '') IS NULL
                   OR NULLIF(TRIM(fc.codigo_cobertura), '') IS NULL
                   OR UPPER(TRIM(c_nc.codigo_cobertura)) = UPPER(TRIM(fc.codigo_cobertura)))
            """;

    private static final String SELECT_DATOS_SQL = """
            SELECT
                COALESCE(
                    NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(nc.motivodedebito, E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), ''),
                    'Sin motivo especificado'
                ) AS motivo_debito,
                COALESCE(nc.importedebitado, 0) AS importe_debitado,
                CASE
                    WHEN nc.debitoaceptado = true THEN 'SÍ (Pérdida)'
                    ELSE 'NO (Refacturable)'
                END AS debito_aceptado,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(nc.motivoderefactura, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS motivo_refactura,
                COALESCE(nc.importederefactura, 0) AS importe_refactura,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(nc.prestacionenglobante, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS prestacion_englobante,
                TRIM(nc.usuario) AS usuario_auditor,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(nc.comentarios, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS comentarios_refactura,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(nc.comentarios_debito, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS comentarios_debito,
                nc.fecha_registro::date AS fecha_registro_debito,
                CASE
                    WHEN nc.idcabecera IS NULL THEN 'Pendiente de asociar NC'
                    ELSE 'NC asociada'
                END AS estado_nc,
                c_nc.tipo AS nc_tipo,
                c_nc.letra AS nc_letra,
                LPAD(c_nc.ptovta::text, 4, '0') AS nc_ptovta,
                LPAD(c_nc.numero::text, 8, '0') AS nc_numero,
                c_nc.fecha AS nc_fecha_emision,
                c_nc.periodo AS nc_periodo,
                c_nc.debe AS nc_debe,
                c_nc.haber AS nc_haber,
            """ + EXPR_TIPO_REGISTRO_EFECTIVO + " AS nc_tiporegistro,\n"
            + EXPR_CODIGO_COBERTURA_EFECTIVO + " AS nc_codigo_cobertura,\n"
            + """
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(
            """ + EXPR_COBERTURA_EFECTIVA + """
                , ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS nc_cobertura,
                al.fecha AS fecha_prestacion,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.plan, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS plan_cobertura,
                al.nro_doc AS nro_doc,
                al.hc AS hc,
                al.codigo AS codigo_practica,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.descripcion, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS descripcion_practica,
                COALESCE(al.cantidad, 1) AS cantidad,
                COALESCE(al.coseguro, 0) AS coseguro,
                COALESCE(al.reintegro, 0) AS reintegro,
                COALESCE(al.imp_no_cubierto, 0) AS imp_no_cubierto,
                COALESCE(c_fc.periodo, fc.periodo, DATE_TRUNC('month', al.fecha)::date) AS periodo_prestacion,
                COALESCE(al.especialista, 0) AS especialista,
                COALESCE(al.ayudantes, 0) AS ayudantes,
                COALESCE(al.anestesista, 0) AS anestesista,
                COALESCE(al.gastos, 0) AS gastos,
                COALESCE(al.iva, 0) AS iva,
                COALESCE(al.total, 0) AS total_practica,
                COALESCE(
                    NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.paciente, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), ''),
                    'S/D'
                ) AS paciente,
                CASE
                    WHEN al.medico IS NOT NULL AND TRIM(al.medico) <> '' AND UPPER(TRIM(al.medico)) <> 'NO ESPECIFICADO'
                        THEN TRIM(REPLACE(REPLACE(REGEXP_REPLACE(al.medico, E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', ''))
                    WHEN al.efector IS NOT NULL AND TRIM(al.efector) <> '' AND UPPER(TRIM(al.efector)) <> 'NO ESPECIFICADO'
                        THEN TRIM(REPLACE(REPLACE(REGEXP_REPLACE(al.efector, E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', ''))
                    WHEN al.grupo IS NOT NULL AND TRIM(al.grupo) <> ''
                        THEN 'Sin médico asignado - ' || TRIM(REPLACE(REPLACE(REGEXP_REPLACE(al.grupo, E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', ''))
                    ELSE 'Sin médico asignado'
                END AS medico_profesional,
                COALESCE(al.total_neto, 0) AS total_neto,
                al.nro_internacion AS nro_internacion,
                al.fecha_ingreso AS fecha_ingreso,
                al.fecha_egreso AS fecha_egreso,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.efector, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS efector,
                COALESCE(
                    CASE
                        WHEN UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), ''), 'AMBULATORIOS')) LIKE 'INTERN%'
                        THEN NULLIF(TRIM(al.operador_liquida), '')
                        ELSE NULLIF(TRIM(al.operador), '')
                    END,
                    NULLIF(TRIM(al.operador), ''),
                    NULLIF(TRIM(al.operador_liquida), ''),
                    'Sin operador asignado'
                ) AS operador_facturacion,
                al.ope_recepcion AS ope_recepcion,
                al.vo AS vo,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.especialidad, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS especialidad,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.serv_espe, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS serv_espe,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.derivador, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS derivador,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.grupo, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS grupo,
                NULLIF(TRIM(REPLACE(REPLACE(REGEXP_REPLACE(COALESCE(al.centrocosto, ''), E'[\\r\\n\\t]+', ' ', 'g'), ';', ','), '"', '')), '') AS centrocosto,
                al.tipo_internacion AS tipo_internacion,
                al.prog_urg AS prog_urg,
                al.operador_liquida AS operador_liquida,
                COALESCE(c_fc.tipo, fc.tipo) AS factura_tipo,
                COALESCE(c_fc.letra, fc.letra) AS factura_letra,
                LPAD(COALESCE(c_fc.ptovta, fc.ptovta)::text, 4, '0') AS factura_ptovta,
                LPAD(COALESCE(c_fc.numero, fc.numero)::text, 8, '0') AS factura_numero,
                COALESCE(c_fc.fecha, fc.fecha) AS factura_fecha_emision,
                COALESCE(
                    fpc_fc.periodo_corregido,
                    c_fc.periodo,
                    fc.periodo
                ) AS factura_periodo,
                COALESCE(c_fc.debe, 0) AS factura_debe,
                COALESCE(c_fc.haber, 0) AS factura_haber
            """;

    private final DataSource dataSource;
    private final NamedParameterJdbcTemplate namedJdbcTemplate;

    public AdminReportesDebitosService(JdbcTemplate jdbcTemplate) {
        this.dataSource = Objects.requireNonNull(jdbcTemplate.getDataSource(), "DataSource principal no disponible");
        this.namedJdbcTemplate = new NamedParameterJdbcTemplate(jdbcTemplate);
    }

    /**
     * Devuelve el rango de períodos (YYYY-MM) y las coberturas disponibles con débitos trabajados
     * en una única pasada optimizada sobre notadecredito + lookups indexados (y cacheada en Caffeine).
     */
    @Cacheable(CacheConfig.CACHE_ADMIN_REPORTES_FILTROS)
    @Transactional(readOnly = true)
    public FiltrosDisponiblesDebitosDTO obtenerFiltrosDisponibles() {
        String sqlUnificado = CTE_BASE_NC_FC + """
                , nc_al AS (
                    SELECT
                        al.idcabecera AS al_idcabecera,
                        al.codigo_cobertura AS al_codigo_cobertura,
                        c_nc.codigo_cobertura AS c_nc_codigo_cobertura,
                        c_nc.cobertura AS c_nc_cobertura,
                        fc.periodo AS fc_periodo,
                        fc.fecha AS fc_fecha,
                        fc.codigo_cobertura AS fc_codigo_cobertura,
                        fc.cobertura AS fc_cobertura
                    FROM notadecredito nc
                    LEFT JOIN c_nc_valid c_nc ON nc.idcabecera = c_nc.id
                    LEFT JOIN fc_madre fc ON c_nc.gid = fc.gid
                    INNER JOIN LATERAL (
                        SELECT al.idcabecera, al.codigo_cobertura
                        FROM amb_liquidado al
                        WHERE al.id = nc.id_prestacion
                        LIMIT 1
                    ) al ON TRUE
                    WHERE (c_nc.id IS NULL OR c_nc.es_valida)
                      AND (NULLIF(TRIM(c_nc.codigo_cobertura), '') IS NULL
                           OR NULLIF(TRIM(fc.codigo_cobertura), '') IS NULL
                           OR UPPER(TRIM(c_nc.codigo_cobertura)) = UPPER(TRIM(fc.codigo_cobertura)))
                ),
                fc_dir_ids AS (
                    SELECT DISTINCT al_idcabecera AS id
                    FROM nc_al
                    WHERE al_idcabecera IS NOT NULL
                ),
                c_fc_valid AS (
                    SELECT
                        c.id,
                        c.periodo,
                        c.fecha,
                        c.codigo_cobertura,
                        c.cobertura,
                        fpc.periodo_corregido,
                        (mv.id IS NULL AND c.ptovta IN (30, 31, 32, 36, 53)) AS es_valida
                    FROM fc_dir_ids ids
                    INNER JOIN cabecera c ON c.id = ids.id
                    LEFT JOIN mv_ids_anulados mv ON mv.id = c.id
                    LEFT JOIN facturas_periodos_corregidos fpc ON fpc.id_cabecera = c.id
                )
                SELECT
                    NULLIF(UPPER(TRIM(COALESCE(
                        NULLIF(TRIM(b.c_nc_codigo_cobertura), ''),
                        NULLIF(TRIM(c_fc.codigo_cobertura), ''),
                        NULLIF(TRIM(b.fc_codigo_cobertura), ''),
                        NULLIF(TRIM(b.al_codigo_cobertura), '')
                    ))), '') AS codigo,
                    MAX(TRIM(COALESCE(
                        NULLIF(TRIM(b.c_nc_cobertura), ''),
                        NULLIF(TRIM(c_fc.cobertura), ''),
                        NULLIF(TRIM(b.fc_cobertura), '')
                    ))) AS nombre,
                    COUNT(*) AS cantidad,
                    MIN(COALESCE(c_fc.periodo_corregido, c_fc.periodo, b.fc_periodo, c_fc.fecha, b.fc_fecha)) AS periodo_min,
                    MAX(COALESCE(c_fc.periodo_corregido, c_fc.periodo, b.fc_periodo, c_fc.fecha, b.fc_fecha)) AS periodo_max
                FROM nc_al b
                LEFT JOIN c_fc_valid c_fc ON b.al_idcabecera = c_fc.id
                WHERE (c_fc.id IS NULL OR c_fc.es_valida)
                GROUP BY NULLIF(UPPER(TRIM(COALESCE(
                    NULLIF(TRIM(b.c_nc_codigo_cobertura), ''),
                    NULLIF(TRIM(c_fc.codigo_cobertura), ''),
                    NULLIF(TRIM(b.fc_codigo_cobertura), ''),
                    NULLIF(TRIM(b.al_codigo_cobertura), '')
                ))), '')
                """;

        final LocalDate[] globalMinMax = new LocalDate[2];
        List<CoberturaOpcionAdminDTO> coberturas = new ArrayList<>();

        namedJdbcTemplate.query(sqlUnificado, new MapSqlParameterSource(), (ResultSet rs) -> {
            Date dMin = rs.getDate("periodo_min");
            Date dMax = rs.getDate("periodo_max");
            if (dMin != null) {
                LocalDate ldMin = dMin.toLocalDate();
                if (globalMinMax[0] == null || ldMin.isBefore(globalMinMax[0])) {
                    globalMinMax[0] = ldMin;
                }
            }
            if (dMax != null) {
                LocalDate ldMax = dMax.toLocalDate();
                if (globalMinMax[1] == null || ldMax.isAfter(globalMinMax[1])) {
                    globalMinMax[1] = ldMax;
                }
            }

            String codigo = rs.getString("codigo");
            if (codigo != null && !codigo.isBlank()) {
                String nombre = rs.getString("nombre");
                long cantidad = rs.getLong("cantidad");
                coberturas.add(new CoberturaOpcionAdminDTO(
                        codigo,
                        (nombre != null && !nombre.isBlank()) ? nombre : codigo,
                        cantidad
                ));
            }
        });

        coberturas.sort(Comparator.comparing(CoberturaOpcionAdminDTO::getNombre, String.CASE_INSENSITIVE_ORDER));

        String periodoMin = globalMinMax[0] != null ? globalMinMax[0].format(FMT_PERIODO_YM) : null;
        String periodoMax = globalMinMax[1] != null ? globalMinMax[1].format(FMT_PERIODO_YM) : null;
        return new FiltrosDisponiblesDebitosDTO(periodoMin, periodoMax, coberturas);
    }

    /**
     * Calcula los conteos y totales previos de la extracción según los filtros seleccionados.
     */
    @Transactional(readOnly = true)
    public ResumenExtraccionDebitosDTO obtenerResumen(FiltroExtraccionDebitosDTO filtro) {
        FiltroNormalizado norm = normalizarYValidarFiltro(filtro);
        TotalesReporte totales = consultarTotales(norm);
        return new ResumenExtraccionDebitosDTO(
                totales.totalRegistros,
                totales.cantidadConNc,
                totales.cantidadSinNc,
                totales.sumaDebitado,
                totales.sumaRefactura
        );
    }

    /**
     * Valida los filtros, pre-calcula los totales y prepara el contexto para iniciar el streaming Excel.
     * Si el filtro es inválido o no arroja registros, lanza IllegalArgumentException antes de abrir el stream.
     */
    @Transactional(readOnly = true)
    public ContextoExportacion prepararExportacion(FiltroExtraccionDebitosDTO filtro) {
        FiltroNormalizado norm = normalizarYValidarFiltro(filtro);
        TotalesReporte totales = consultarTotales(norm);
        if (totales.totalRegistros == 0) {
            throw new IllegalArgumentException("No se encontraron débitos trabajados para los filtros seleccionados.");
        }
        List<String> nombresCoberturas = resolverNombresCoberturas(norm.codigosCobertura);
        String filename = construirNombreArchivo(norm);
        return new ContextoExportacion(norm, totales, nombresCoberturas, filename);
    }

    /**
     * Genera el archivo Excel (.xlsx) en modo streaming (SXSSFWorkbook) escribiendo directamente en OutputStream.
     */
    @Transactional(readOnly = true)
    public void escribirExcelStreaming(ContextoExportacion ctx, OutputStream outputStream) throws IOException {
        log.info("Iniciando generación streaming Excel de débitos trabajados: {} registros, archivo={}",
                ctx.totales.totalRegistros, ctx.filename);

        MapSqlParameterSource params = new MapSqlParameterSource();
        String whereExtra = construirClausulasWhere(ctx.filtro, params);
        String dataSql = CTE_BASE_NC_FC + SELECT_DATOS_SQL + FROM_BASE_WHERE + whereExtra
                + " ORDER BY " + EXPR_PERIODO_FACTURA + " DESC, nc.id DESC";

        JdbcTemplate streamingJdbc = new JdbcTemplate(dataSource);
        streamingJdbc.setFetchSize(500);
        try {
            streamingJdbc.execute("SET LOCAL statement_timeout = '180s'");
        } catch (Exception ex) {
            log.debug("No se pudo ajustar statement_timeout local para exportación streaming: {}", ex.getMessage());
        }
        NamedParameterJdbcTemplate streamingNamedJdbc = new NamedParameterJdbcTemplate(streamingJdbc);

        try (SXSSFWorkbook workbook = new SXSSFWorkbook(200)) {
            workbook.setCompressTempFiles(true);
            SXSSFSheet sheet = workbook.createSheet("Detalle de Prestaciones");

            // Anchos fijos por columna (compatibles con streaming sin autoSize)
            for (int c = 0; c < TOTAL_COLUMNAS; c++) {
                sheet.setColumnWidth(c, COLUMN_WIDTHS[c] * 256);
            }

            EstilosExcel estilos = crearEstilos(workbook);

            // Fila 1 (idx 0): Banner título
            escribirBannerTitulo(sheet, estilos);

            // Fila 2 (idx 1): Banner filtros y resumen
            escribirBannerFiltros(sheet, estilos, ctx);

            // Fila 3 (idx 2): Separador
            Row spacerRow = sheet.createRow(2);
            spacerRow.setHeightInPoints(8);

            // Fila 4 (idx 3): Super-encabezados agrupadores (Azul A-V / Verde W-BM)
            escribirSuperEncabezados(sheet, estilos);

            // Fila 5 (idx 4): Encabezados de las 65 columnas
            escribirEncabezadosColumnas(sheet, estilos);

            // Fila 6 (idx 5): Fila TOTAL GENERAL
            escribirFilaTotales(sheet, estilos, ctx.totales);

            // Filas 7+ (idx 6+): Streaming de datos desde PostgreSQL
            final int[] currentRowIdx = { 6 };
            streamingNamedJdbc.query(dataSql, params, (ResultSet rs) -> {
                int rIdx = currentRowIdx[0]++;
                boolean par = ((rIdx - 6) % 2 == 0);
                Row row = sheet.createRow(rIdx);
                row.setHeightInPoints(20);
                escribirFilaDatos(row, rs, estilos, par);
            });

            // Autofiltro sobre la fila de encabezados (fila 5 -> índice 4) hasta la última fila escrita
            int lastRowIdx = Math.max(5, currentRowIdx[0] - 1);
            sheet.setAutoFilter(new CellRangeAddress(4, lastRowIdx, 0, TOTAL_COLUMNAS - 1));

            workbook.write(outputStream);
            outputStream.flush();
            workbook.dispose();
            log.info("Excel de débitos trabajados generado con éxito: {} filas escritas.", currentRowIdx[0] - 6);
        }
    }

    /**
     * Genera un workbook completo a partir de filas en memoria (helper testeable en unit tests sin depender de PostgreSQL).
     */
    public void escribirExcelDesdeFilas(List<Object[]> filas, ContextoExportacion ctx, OutputStream outputStream) throws IOException {
        try (SXSSFWorkbook workbook = new SXSSFWorkbook(200)) {
            workbook.setCompressTempFiles(true);
            SXSSFSheet sheet = workbook.createSheet("Detalle de Prestaciones");
            for (int c = 0; c < TOTAL_COLUMNAS; c++) {
                sheet.setColumnWidth(c, COLUMN_WIDTHS[c] * 256);
            }
            EstilosExcel estilos = crearEstilos(workbook);
            escribirBannerTitulo(sheet, estilos);
            escribirBannerFiltros(sheet, estilos, ctx);
            sheet.createRow(2).setHeightInPoints(8);
            escribirSuperEncabezados(sheet, estilos);
            escribirEncabezadosColumnas(sheet, estilos);
            escribirFilaTotales(sheet, estilos, ctx.totales);

            int rIdx = 6;
            for (int i = 0; i < filas.size(); i++) {
                Row row = sheet.createRow(rIdx++);
                row.setHeightInPoints(20);
                escribirFilaDesdeArray(row, filas.get(i), estilos, i % 2 == 0);
            }
            int lastRowIdx = Math.max(5, rIdx - 1);
            sheet.setAutoFilter(new CellRangeAddress(4, lastRowIdx, 0, TOTAL_COLUMNAS - 1));
            workbook.write(outputStream);
            outputStream.flush();
            workbook.dispose();
        }
    }

    // =========================================================================
    // MÉTODOS INTERNOS DE CONSULTA Y NORMALIZACIÓN
    // =========================================================================

    public FiltroNormalizado normalizarYValidarFiltro(FiltroExtraccionDebitosDTO filtro) {
        if (filtro == null) {
            return new FiltroNormalizado(true, null, null, null, null, Collections.emptyList(), "TODOS");
        }

        boolean todos = filtro.isTodosLosPeriodos();
        YearMonth ymDesde = null;
        YearMonth ymHasta = null;
        LocalDate fechaDesde = null;
        LocalDate fechaHasta = null;

        if (!todos) {
            ymDesde = parsearYearMonth(filtro.getPeriodoDesde(), "Período Desde");
            ymHasta = parsearYearMonth(filtro.getPeriodoHasta(), "Período Hasta");

            if (ymDesde == null && ymHasta == null) {
                todos = true;
            } else {
                if (ymDesde != null && ymHasta != null && ymDesde.isAfter(ymHasta)) {
                    throw new IllegalArgumentException("El Período Desde no puede ser posterior al Período Hasta.");
                }
                if (ymDesde != null) {
                    fechaDesde = ymDesde.atDay(1);
                }
                if (ymHasta != null) {
                    fechaHasta = ymHasta.atEndOfMonth();
                }
            }
        }

        List<String> codigosLimpios = new ArrayList<>();
        if (filtro.getCodigosCobertura() != null) {
            Set<String> unicos = new LinkedHashSet<>();
            for (String cod : filtro.getCodigosCobertura()) {
                if (cod != null && !cod.trim().isEmpty() && !"TODAS".equalsIgnoreCase(cod.trim())) {
                    unicos.add(cod.trim().toUpperCase(Locale.ROOT));
                }
            }
            codigosLimpios.addAll(unicos);
        }

        String tipoReg = "TODOS";
        if (filtro.getTipoRegistro() != null && !filtro.getTipoRegistro().trim().isEmpty()) {
            String upper = filtro.getTipoRegistro().trim().toUpperCase(Locale.ROOT);
            if (upper.startsWith("AMBULAT")) {
                tipoReg = "AMBULATORIOS";
            } else if (upper.startsWith("INTERN")) {
                tipoReg = "INTERNADOS";
            }
        }

        return new FiltroNormalizado(todos, ymDesde, ymHasta, fechaDesde, fechaHasta, codigosLimpios, tipoReg);
    }

    private YearMonth parsearYearMonth(String valor, String nombreCampo) {
        if (valor == null || valor.trim().isEmpty()) {
            return null;
        }
        try {
            return YearMonth.parse(valor.trim(), FMT_PERIODO_YM);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("Formato inválido para " + nombreCampo + " (esperado YYYY-MM): " + valor);
        }
    }

    public String construirClausulasWhere(FiltroNormalizado norm, MapSqlParameterSource params) {
        StringBuilder sb = new StringBuilder();
        if (!norm.todosLosPeriodos) {
            if (norm.fechaDesde != null) {
                sb.append(" AND ").append(EXPR_PERIODO_FACTURA).append(" >= :fechaDesde ");
                params.addValue("fechaDesde", norm.fechaDesde);
            }
            if (norm.fechaHasta != null) {
                sb.append(" AND ").append(EXPR_PERIODO_FACTURA).append(" <= :fechaHasta ");
                params.addValue("fechaHasta", norm.fechaHasta);
            }
        }

        if (!norm.codigosCobertura.isEmpty()) {
            sb.append(" AND UPPER(TRIM(").append(EXPR_CODIGO_COBERTURA_EFECTIVO).append(")) IN (:codigosCobertura) ");
            params.addValue("codigosCobertura", norm.codigosCobertura);
        }

        if ("AMBULATORIOS".equals(norm.tipoRegistro)) {
            sb.append(" AND UPPER(TRIM(").append(EXPR_TIPO_REGISTRO_EFECTIVO).append(")) LIKE 'AMBULAT%' ");
        } else if ("INTERNADOS".equals(norm.tipoRegistro)) {
            sb.append(" AND UPPER(TRIM(").append(EXPR_TIPO_REGISTRO_EFECTIVO).append(")) LIKE 'INTERN%' ");
        }

        return sb.toString();
    }

    private TotalesReporte consultarTotales(FiltroNormalizado norm) {
        MapSqlParameterSource params = new MapSqlParameterSource();
        String whereExtra = construirClausulasWhere(norm, params);

        String sqlTotales = CTE_BASE_NC_FC + """
                SELECT
                    COUNT(nc.id) AS total_registros,
                    COUNT(nc.idcabecera) AS cantidad_con_nc,
                    COUNT(nc.id) - COUNT(nc.idcabecera) AS cantidad_sin_nc,
                    COALESCE(SUM(COALESCE(nc.importedebitado, 0)), 0) AS suma_debitado,
                    COALESCE(SUM(COALESCE(nc.importederefactura, 0)), 0) AS suma_refactura,
                    COALESCE(SUM(COALESCE(c_nc.debe, 0)), 0) AS suma_nc_debe,
                    COALESCE(SUM(COALESCE(c_nc.haber, 0)), 0) AS suma_nc_haber,
                    COALESCE(SUM(COALESCE(al.cantidad, 1)), 0) AS suma_cantidad,
                    COALESCE(SUM(COALESCE(al.coseguro, 0)), 0) AS suma_coseguro,
                    COALESCE(SUM(COALESCE(al.reintegro, 0)), 0) AS suma_reintegro,
                    COALESCE(SUM(COALESCE(al.imp_no_cubierto, 0)), 0) AS suma_imp_no_cubierto,
                    COALESCE(SUM(COALESCE(al.especialista, 0)), 0) AS suma_especialista,
                    COALESCE(SUM(COALESCE(al.ayudantes, 0)), 0) AS suma_ayudantes,
                    COALESCE(SUM(COALESCE(al.anestesista, 0)), 0) AS suma_anestesista,
                    COALESCE(SUM(COALESCE(al.gastos, 0)), 0) AS suma_gastos,
                    COALESCE(SUM(COALESCE(al.iva, 0)), 0) AS suma_iva,
                    COALESCE(SUM(COALESCE(al.total, 0)), 0) AS suma_total,
                    COALESCE(SUM(COALESCE(al.total_neto, 0)), 0) AS suma_total_neto,
                    COALESCE(SUM(COALESCE(c_fc.debe, 0)), 0) AS suma_factura_debe,
                    COALESCE(SUM(COALESCE(c_fc.haber, 0)), 0) AS suma_factura_haber
                """ + FROM_BASE_WHERE + whereExtra;

        return namedJdbcTemplate.query(sqlTotales, params, rs -> {
            TotalesReporte t = new TotalesReporte();
            if (rs.next()) {
                t.totalRegistros = rs.getLong("total_registros");
                t.cantidadConNc = rs.getLong("cantidad_con_nc");
                t.cantidadSinNc = rs.getLong("cantidad_sin_nc");
                t.sumaDebitado = nvl(rs.getBigDecimal("suma_debitado"));
                t.sumaRefactura = nvl(rs.getBigDecimal("suma_refactura"));
                t.sumaNcDebe = nvl(rs.getBigDecimal("suma_nc_debe"));
                t.sumaNcHaber = nvl(rs.getBigDecimal("suma_nc_haber"));
                t.sumaCantidad = rs.getDouble("suma_cantidad");
                t.sumaCoseguro = nvl(rs.getBigDecimal("suma_coseguro"));
                t.sumaReintegro = nvl(rs.getBigDecimal("suma_reintegro"));
                t.sumaImpNoCubierto = nvl(rs.getBigDecimal("suma_imp_no_cubierto"));
                t.sumaEspecialista = nvl(rs.getBigDecimal("suma_especialista"));
                t.sumaAyudantes = nvl(rs.getBigDecimal("suma_ayudantes"));
                t.sumaAnestesista = nvl(rs.getBigDecimal("suma_anestesista"));
                t.sumaGastos = nvl(rs.getBigDecimal("suma_gastos"));
                t.sumaIva = nvl(rs.getBigDecimal("suma_iva"));
                t.sumaTotal = nvl(rs.getBigDecimal("suma_total"));
                t.sumaTotalNeto = nvl(rs.getBigDecimal("suma_total_neto"));
                t.sumaFacturaDebe = nvl(rs.getBigDecimal("suma_factura_debe"));
                t.sumaFacturaHaber = nvl(rs.getBigDecimal("suma_factura_haber"));
            }
            return t;
        });
    }

    private List<String> resolverNombresCoberturas(List<String> codigos) {
        if (codigos == null || codigos.isEmpty()) {
            return Collections.emptyList();
        }
        String sql = """
                SELECT UPPER(TRIM(codigo_cobertura)) AS codigo, MAX(TRIM(cobertura)) AS nombre
                FROM cabecera
                WHERE UPPER(TRIM(codigo_cobertura)) IN (:codigos)
                  AND cobertura IS NOT NULL AND TRIM(cobertura) <> ''
                GROUP BY UPPER(TRIM(codigo_cobertura))
                """;
        Map<String, String> mapa = new HashMap<>();
        namedJdbcTemplate.query(sql, new MapSqlParameterSource("codigos", codigos), rs -> {
            mapa.put(rs.getString("codigo"), rs.getString("nombre"));
        });
        List<String> res = new ArrayList<>();
        for (String cod : codigos) {
            res.add(mapa.getOrDefault(cod, cod));
        }
        return res;
    }

    public String construirNombreArchivo(FiltroNormalizado norm) {
        String hoy = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE);
        if (norm.todosLosPeriodos) {
            return "Debitos_Trabajados_Historico_" + hoy + ".xlsx";
        }
        String d = norm.ymDesde != null ? norm.ymDesde.format(FMT_PERIODO_YM) : "Inicio";
        String h = norm.ymHasta != null ? norm.ymHasta.format(FMT_PERIODO_YM) : "Actual";
        return "Debitos_Trabajados_" + d + "_a_" + h + ".xlsx";
    }

    // =========================================================================
    // CONSTRUCCIÓN VISUAL DEL EXCEL (ESTILO TABLERO DE CONTROL)
    // =========================================================================

    private void escribirBannerTitulo(SXSSFSheet sheet, EstilosExcel estilos) {
        Row row = sheet.createRow(0);
        row.setHeightInPoints(30);
        for (int c = 0; c < TOTAL_COLUMNAS; c++) {
            Cell cell = row.createCell(c);
            cell.setCellStyle(estilos.bannerTitulo);
            if (c == 0) {
                cell.setCellValue("ADMINISTRACIÓN — EXTRACCIÓN DE DÉBITOS TRABAJADOS (DETALLE COMPLETO)");
            }
        }
        sheet.addMergedRegion(new CellRangeAddress(0, 0, 0, TOTAL_COLUMNAS - 1));
    }

    private void escribirBannerFiltros(SXSSFSheet sheet, EstilosExcel estilos, ContextoExportacion ctx) {
        Row row = sheet.createRow(1);
        row.setHeightInPoints(22);

        List<String> partes = new ArrayList<>();
        if (ctx.filtro.todosLosPeriodos) {
            partes.add("Período Factura Madre: Todos los períodos (Histórico completo)");
        } else {
            String d = ctx.filtro.ymDesde != null ? formatearPeriodoCorto(ctx.filtro.ymDesde) : "Inicio";
            String h = ctx.filtro.ymHasta != null ? formatearPeriodoCorto(ctx.filtro.ymHasta) : "Actual";
            partes.add("Período Factura Madre: " + d + " a " + h);
        }

        if (ctx.filtro.codigosCobertura.isEmpty()) {
            partes.add("Institución: Todas las Instituciones");
        } else if (ctx.nombresCoberturas.size() <= 4) {
            partes.add("Instituciones (" + ctx.nombresCoberturas.size() + "): " + String.join(", ", ctx.nombresCoberturas));
        } else {
            partes.add("Instituciones (" + ctx.nombresCoberturas.size() + " seleccionadas): "
                    + String.join(", ", ctx.nombresCoberturas.subList(0, 3)) + " y "
                    + (ctx.nombresCoberturas.size() - 3) + " más");
        }

        if (!"TODOS".equals(ctx.filtro.tipoRegistro)) {
            partes.add("Modalidad: " + ("AMBULATORIOS".equals(ctx.filtro.tipoRegistro) ? "Ambulatorios" : "Internados"));
        } else {
            partes.add("Modalidad: Ambulatorios e Internados");
        }

        partes.add("Registros: " + ctx.totales.totalRegistros
                + " (Con NC: " + ctx.totales.cantidadConNc
                + " | Pendientes NC: " + ctx.totales.cantidadSinNc + ")");
        partes.add("Exportado: " + LocalDateTime.now().format(FMT_FECHA_HORA_AR));

        String texto = String.join("  |  ", partes);
        for (int c = 0; c < TOTAL_COLUMNAS; c++) {
            Cell cell = row.createCell(c);
            cell.setCellStyle(estilos.bannerSubtitulo);
            if (c == 0) {
                cell.setCellValue(texto);
            }
        }
        sheet.addMergedRegion(new CellRangeAddress(1, 1, 0, TOTAL_COLUMNAS - 1));
    }

    private void escribirSuperEncabezados(SXSSFSheet sheet, EstilosExcel estilos) {
        Row row = sheet.createRow(3);
        row.setHeightInPoints(24);
        for (int c = 0; c <= COL_FIN_BLOQUE_A; c++) {
            Cell cell = row.createCell(c);
            cell.setCellStyle(estilos.superHeaderAzul);
            if (c == 0) {
                cell.setCellValue("INFORMACIÓN DE NOTA DE CRÉDITO Y DÉBITO");
            }
        }
        sheet.addMergedRegion(new CellRangeAddress(3, 3, 0, COL_FIN_BLOQUE_A));

        for (int c = COL_FIN_BLOQUE_A + 1; c < TOTAL_COLUMNAS; c++) {
            Cell cell = row.createCell(c);
            cell.setCellStyle(estilos.superHeaderVerde);
            if (c == COL_FIN_BLOQUE_A + 1) {
                cell.setCellValue("INFORMACIÓN DE PRESTACIÓN Y FACTURACIÓN");
            }
        }
        sheet.addMergedRegion(new CellRangeAddress(3, 3, COL_FIN_BLOQUE_A + 1, TOTAL_COLUMNAS - 1));
    }

    private void escribirEncabezadosColumnas(SXSSFSheet sheet, EstilosExcel estilos) {
        Row row = sheet.createRow(4);
        row.setHeightInPoints(28);
        for (int c = 0; c < TOTAL_COLUMNAS; c++) {
            Cell cell = row.createCell(c);
            cell.setCellValue(HEADERS[c]);
            cell.setCellStyle(c <= COL_FIN_BLOQUE_A ? estilos.headerAzul : estilos.headerVerde);
        }
    }

    private void escribirFilaTotales(SXSSFSheet sheet, EstilosExcel estilos, TotalesReporte t) {
        Row row = sheet.createRow(5);
        row.setHeightInPoints(24);

        Cell c0 = row.createCell(0);
        c0.setCellValue("TOTAL GENERAL (" + t.totalRegistros + " Registros)");
        c0.setCellStyle(estilos.totalLeft);

        for (int c = 1; c < TOTAL_COLUMNAS; c++) {
            Cell cell = row.createCell(c);
            cell.setCellValue("—");
            cell.setCellStyle(estilos.totalCenter);
        }

        setTotalMoneda(row, 1, t.sumaDebitado, estilos);
        setTotalMoneda(row, 4, t.sumaRefactura, estilos);
        setTotalMoneda(row, 17, t.sumaNcDebe, estilos);
        setTotalMoneda(row, 18, t.sumaNcHaber, estilos);

        Cell cCant = row.getCell(28);
        cCant.setCellValue(t.sumaCantidad);
        cCant.setCellStyle(estilos.totalNumCenter);

        setTotalMoneda(row, 29, t.sumaCoseguro, estilos);
        setTotalMoneda(row, 30, t.sumaReintegro, estilos);
        setTotalMoneda(row, 31, t.sumaImpNoCubierto, estilos);
        setTotalMoneda(row, 33, t.sumaEspecialista, estilos);
        setTotalMoneda(row, 34, t.sumaAyudantes, estilos);
        setTotalMoneda(row, 35, t.sumaAnestesista, estilos);
        setTotalMoneda(row, 36, t.sumaGastos, estilos);
        setTotalMoneda(row, 37, t.sumaIva, estilos);
        setTotalMoneda(row, 38, t.sumaTotal, estilos);
        setTotalMoneda(row, 41, t.sumaTotalNeto, estilos);
        setTotalMoneda(row, 63, t.sumaFacturaDebe, estilos);
        setTotalMoneda(row, 64, t.sumaFacturaHaber, estilos);
    }

    private void setTotalMoneda(Row row, int colIdx, BigDecimal valor, EstilosExcel estilos) {
        Cell cell = row.getCell(colIdx);
        cell.setCellValue(nvl(valor).doubleValue());
        cell.setCellStyle(estilos.totalMoneda);
    }

    private void escribirFilaDatos(Row row, ResultSet rs, EstilosExcel estilos, boolean par) throws SQLException {
        Object[] vals = new Object[TOTAL_COLUMNAS];
        for (int i = 0; i < TOTAL_COLUMNAS; i++) {
            vals[i] = rs.getObject(i + 1);
        }
        escribirFilaDesdeArray(row, vals, estilos, par);
    }

    private void escribirFilaDesdeArray(Row row, Object[] v, EstilosExcel estilos, boolean par) {
        CellStyle stLeft = par ? estilos.dataLeftPar : estilos.dataLeftImpar;
        CellStyle stCenter = par ? estilos.dataCenterPar : estilos.dataCenterImpar;
        CellStyle stMoneda = par ? estilos.dataMonedaPar : estilos.dataMonedaImpar;
        CellStyle stNumCenter = par ? estilos.dataNumCenterPar : estilos.dataNumCenterImpar;

        // Bloque A (0..21)
        setStr(row, 0, v[0], stLeft);                   // Motivo de Débito
        setMoneda(row, 1, v[1], false, stMoneda);       // Importe Debitado ($)
        setStr(row, 2, v[2], stCenter);                 // Débito Aceptado (Sí/No)
        setStr(row, 3, v[3], stLeft);                   // Motivo de Refacturación
        setMoneda(row, 4, v[4], false, stMoneda);       // Importe a Refacturar ($)
        setStr(row, 5, v[5], stLeft);                   // Prestación Englobante
        setStr(row, 6, v[6], stLeft);                   // Usuario Auditor
        setStr(row, 7, v[7], stLeft);                   // Comentarios Refacturación
        setStr(row, 8, v[8], stLeft);                   // Comentarios Débito
        setFecha(row, 9, v[9], stCenter);               // Fecha Registro Débito
        setStr(row, 10, v[10], stCenter);               // Estado NC
        setStr(row, 11, v[11], stCenter);               // NC - Tipo
        setStr(row, 12, v[12], stCenter);               // NC - Letra
        setStrTextoComprobante(row, 13, v[13], stCenter); // NC - Pto. Venta (texto con ceros)
        setStrTextoComprobante(row, 14, v[14], stCenter); // NC - Número (texto con ceros)
        setFecha(row, 15, v[15], stCenter);             // NC - Fecha Emisión
        setFecha(row, 16, v[16], stCenter);             // NC - Período
        setMoneda(row, 17, v[17], true, stMoneda);      // NC - Debe ($) (vacío si sin NC)
        setMoneda(row, 18, v[18], true, stMoneda);      // NC - Haber ($) (vacío si sin NC)
        setStr(row, 19, v[19], stLeft);                 // NC - Tipo Registro
        setStr(row, 20, v[20], stCenter);               // NC - Cód. Cobertura
        setStr(row, 21, v[21], stLeft);                 // NC - Cobertura

        // Bloque B (22..64)
        setFecha(row, 22, v[22], stCenter);             // Fecha de Prestación
        setStr(row, 23, v[23], stLeft);                 // Plan Cobertura
        setStr(row, 24, v[24], stCenter);               // DNI / Doc. Paciente
        setStr(row, 25, v[25], stCenter);               // Historia Clínica
        setStr(row, 26, v[26], stCenter);               // Código de Práctica
        setStr(row, 27, v[27], stLeft);                 // Descripción de la Práctica
        setNum(row, 28, v[28], 1.0, stNumCenter);       // Cantidad
        setMoneda(row, 29, v[29], false, stMoneda);     // Coseguro ($)
        setMoneda(row, 30, v[30], false, stMoneda);     // Reintegro ($)
        setMoneda(row, 31, v[31], false, stMoneda);     // Imp. No Cubierto ($)
        setFecha(row, 32, v[32], stCenter);             // Período Prestación
        setMoneda(row, 33, v[33], false, stMoneda);     // Honorarios Especialista ($)
        setMoneda(row, 34, v[34], false, stMoneda);     // Honorarios Ayudantes ($)
        setMoneda(row, 35, v[35], false, stMoneda);     // Honorarios Anestesista ($)
        setMoneda(row, 36, v[36], false, stMoneda);     // Gastos Sanatoriales ($)
        setMoneda(row, 37, v[37], false, stMoneda);     // IVA Práctica ($)
        setMoneda(row, 38, v[38], false, stMoneda);     // Total Práctica ($)
        setStr(row, 39, v[39], stLeft);                 // Paciente
        setStr(row, 40, v[40], stLeft);                 // Médico / Profesional
        setMoneda(row, 41, v[41], false, stMoneda);     // Neto Gravado Práctica ($)
        setStr(row, 42, v[42], stCenter);               // Nº Internación
        setFecha(row, 43, v[43], stCenter);             // Fecha Ingreso Internación
        setFecha(row, 44, v[44], stCenter);             // Fecha Egreso Internación
        setStr(row, 45, v[45], stLeft);                 // Efector
        setStr(row, 46, v[46], stLeft);                 // Operador Facturación
        setStr(row, 47, v[47], stLeft);                 // Operador Recepción
        setStr(row, 48, v[48], stCenter);               // Visto Bueno (VO)
        setStr(row, 49, v[49], stLeft);                 // Especialidad Médica
        setStr(row, 50, v[50], stLeft);                 // Servicio / Sub-Especialidad
        setStr(row, 51, v[51], stLeft);                 // Médico / Centro Derivador
        setStr(row, 52, v[52], stLeft);                 // Grupo de Facturación
        setStr(row, 53, v[53], stLeft);                 // Centro de Costos
        setStr(row, 54, v[54], stLeft);                 // Tipo Internación
        setStr(row, 55, v[55], stCenter);               // Carácter (Prog / Urg)
        setStr(row, 56, v[56], stLeft);                 // Operador Liquidación
        setStr(row, 57, v[57], stCenter);               // Factura - Tipo
        setStr(row, 58, v[58], stCenter);               // Factura - Letra
        setStrTextoComprobante(row, 59, v[59], stCenter); // Factura - Pto. Venta (texto con ceros)
        setStrTextoComprobante(row, 60, v[60], stCenter); // Factura - Número (texto con ceros)
        setFecha(row, 61, v[61], stCenter);             // Factura - Fecha Emisión
        setFecha(row, 62, v[62], stCenter);             // Factura - Período
        setMoneda(row, 63, v[63], false, stMoneda);     // Factura - Debe ($)
        setMoneda(row, 64, v[64], false, stMoneda);     // Factura - Haber ($)
    }

    private void setStr(Row row, int col, Object val, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellStyle(style);
        if (val != null) {
            cell.setCellValue(val.toString());
        } else {
            cell.setBlank();
        }
    }

    private void setStrTextoComprobante(Row row, int col, Object val, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellStyle(style);
        if (val != null && !val.toString().isBlank()) {
            cell.setCellValue(val.toString());
        } else {
            cell.setBlank();
        }
    }

    private void setMoneda(Row row, int col, Object val, boolean mantenerVacioSiNull, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellStyle(style);
        if (val == null) {
            if (mantenerVacioSiNull) {
                cell.setBlank();
            } else {
                cell.setCellValue(0.0);
            }
            return;
        }
        if (val instanceof Number n) {
            cell.setCellValue(n.doubleValue());
        } else {
            try {
                cell.setCellValue(Double.parseDouble(val.toString().trim()));
            } catch (NumberFormatException e) {
                cell.setCellValue(0.0);
            }
        }
    }

    private void setNum(Row row, int col, Object val, double defaultVal, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellStyle(style);
        if (val == null) {
            cell.setCellValue(defaultVal);
        } else if (val instanceof Number n) {
            cell.setCellValue(n.doubleValue());
        } else {
            try {
                cell.setCellValue(Double.parseDouble(val.toString().trim()));
            } catch (NumberFormatException e) {
                cell.setCellValue(defaultVal);
            }
        }
    }

    private void setFecha(Row row, int col, Object val, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellStyle(style);
        if (val == null) {
            cell.setBlank();
            return;
        }
        if (val instanceof Date sqlDate) {
            cell.setCellValue(sqlDate.toLocalDate().format(FMT_FECHA_AR));
        } else if (val instanceof LocalDate ld) {
            cell.setCellValue(ld.format(FMT_FECHA_AR));
        } else if (val instanceof java.sql.Timestamp ts) {
            cell.setCellValue(ts.toLocalDateTime().toLocalDate().format(FMT_FECHA_AR));
        } else {
            String s = val.toString().trim();
            if (s.length() >= 10 && s.charAt(4) == '-' && s.charAt(7) == '-') {
                try {
                    cell.setCellValue(LocalDate.parse(s.substring(0, 10)).format(FMT_FECHA_AR));
                    return;
                } catch (DateTimeParseException ignored) {
                    // continúa con el string original
                }
            }
            cell.setCellValue(s);
        }
    }

    private String formatearPeriodoCorto(YearMonth ym) {
        return String.format("%02d/%04d", ym.getMonthValue(), ym.getYear());
    }

    private BigDecimal nvl(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }

    // =========================================================================
    // ESTILOS APACHE POI (RÉPLICA VISUAL DEL TABLERO DE CONTROL)
    // =========================================================================

    private EstilosExcel crearEstilos(SXSSFWorkbook wb) {
        DataFormat df = wb.createDataFormat();
        short fmtMoneda = df.getFormat(FORMATO_MONEDA);
        short fmtNum = df.getFormat("#,##0.##");

        EstilosExcel e = new EstilosExcel();

        // Banner Título (#0F172A, blanco, 13pt bold)
        e.bannerTitulo = crearEstiloColor(wb, "0F172A", "FFFFFF", (short) 13, true, false, HorizontalAlignment.CENTER);

        // Banner Subtítulo (#F1F5F9, #334155, 9.5pt italic)
        e.bannerSubtitulo = crearEstiloColor(wb, "F1F5F9", "334155", (short) 9, false, true, HorizontalAlignment.CENTER);
        e.bannerSubtitulo.setWrapText(true);

        // Super-Encabezado Azul (#0F4C81)
        e.superHeaderAzul = crearEstiloColor(wb, "0F4C81", "FFFFFF", (short) 11, true, false, HorizontalAlignment.CENTER);
        aplicarBorde(e.superHeaderAzul, BorderStyle.MEDIUM, BorderStyle.THIN, BorderStyle.THIN, BorderStyle.THIN, "0A3356", "FFFFFF");

        // Super-Encabezado Verde (#0D5C3A)
        e.superHeaderVerde = crearEstiloColor(wb, "0D5C3A", "FFFFFF", (short) 11, true, false, HorizontalAlignment.CENTER);
        aplicarBorde(e.superHeaderVerde, BorderStyle.MEDIUM, BorderStyle.THIN, BorderStyle.THIN, BorderStyle.THIN, "093D27", "FFFFFF");

        // Encabezado Columna Azul (#0F4C81)
        e.headerAzul = crearEstiloColor(wb, "0F4C81", "FFFFFF", (short) 10, true, false, HorizontalAlignment.CENTER);
        e.headerAzul.setWrapText(true);
        aplicarBordeHeader(e.headerAzul);

        // Encabezado Columna Verde (#0D5C3A)
        e.headerVerde = crearEstiloColor(wb, "0D5C3A", "FFFFFF", (short) 10, true, false, HorizontalAlignment.CENTER);
        e.headerVerde.setWrapText(true);
        aplicarBordeHeader(e.headerVerde);

        // Fila Total (#E0F2FE, #0F172A, 10.5pt bold, bordes #0284C7 / #BAE6FD)
        e.totalLeft = crearEstiloTotal(wb, HorizontalAlignment.LEFT, null);
        e.totalCenter = crearEstiloTotal(wb, HorizontalAlignment.CENTER, null);
        e.totalMoneda = crearEstiloTotal(wb, HorizontalAlignment.RIGHT, fmtMoneda);
        e.totalNumCenter = crearEstiloTotal(wb, HorizontalAlignment.CENTER, fmtNum);

        // Filas de Datos Par (#FFFFFF) e Impar (#F8FAFC)
        e.dataLeftPar = crearEstiloDatos(wb, "FFFFFF", HorizontalAlignment.LEFT, null);
        e.dataLeftImpar = crearEstiloDatos(wb, "F8FAFC", HorizontalAlignment.LEFT, null);
        e.dataCenterPar = crearEstiloDatos(wb, "FFFFFF", HorizontalAlignment.CENTER, null);
        e.dataCenterImpar = crearEstiloDatos(wb, "F8FAFC", HorizontalAlignment.CENTER, null);
        e.dataMonedaPar = crearEstiloDatos(wb, "FFFFFF", HorizontalAlignment.RIGHT, fmtMoneda);
        e.dataMonedaImpar = crearEstiloDatos(wb, "F8FAFC", HorizontalAlignment.RIGHT, fmtMoneda);
        e.dataNumCenterPar = crearEstiloDatos(wb, "FFFFFF", HorizontalAlignment.CENTER, fmtNum);
        e.dataNumCenterImpar = crearEstiloDatos(wb, "F8FAFC", HorizontalAlignment.CENTER, fmtNum);

        return e;
    }

    private XSSFCellStyle crearEstiloColor(SXSSFWorkbook wb, String bgHex, String fgHex,
                                           short fontSize, boolean bold, boolean italic, HorizontalAlignment align) {
        XSSFCellStyle style = (XSSFCellStyle) wb.createCellStyle();
        XSSFFont font = (XSSFFont) wb.createFont();
        font.setFontName("Calibri");
        font.setFontHeightInPoints(fontSize);
        font.setBold(bold);
        font.setItalic(italic);
        font.setColor(hexColor(fgHex));
        style.setFont(font);
        style.setFillForegroundColor(hexColor(bgHex));
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        style.setAlignment(align);
        style.setVerticalAlignment(VerticalAlignment.CENTER);
        return style;
    }

    private XSSFCellStyle crearEstiloTotal(SXSSFWorkbook wb, HorizontalAlignment align, Short dataFormat) {
        XSSFCellStyle style = crearEstiloColor(wb, "E0F2FE", "0F172A", (short) 10, true, false, align);
        XSSFColor borderMain = hexColor("0284C7");
        XSSFColor borderSide = hexColor("BAE6FD");
        style.setBorderTop(BorderStyle.MEDIUM);
        style.setTopBorderColor(borderMain);
        style.setBorderBottom(BorderStyle.DOUBLE);
        style.setBottomBorderColor(borderMain);
        style.setBorderLeft(BorderStyle.THIN);
        style.setLeftBorderColor(borderSide);
        style.setBorderRight(BorderStyle.THIN);
        style.setRightBorderColor(borderSide);
        if (dataFormat != null) {
            style.setDataFormat(dataFormat);
        }
        return style;
    }

    private XSSFCellStyle crearEstiloDatos(SXSSFWorkbook wb, String bgHex, HorizontalAlignment align, Short dataFormat) {
        XSSFCellStyle style = crearEstiloColor(wb, bgHex, "1E293B", (short) 10, false, false, align);
        XSSFColor borderCol = hexColor("E2E8F0");
        style.setBorderTop(BorderStyle.THIN);
        style.setTopBorderColor(borderCol);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBottomBorderColor(borderCol);
        style.setBorderLeft(BorderStyle.THIN);
        style.setLeftBorderColor(borderCol);
        style.setBorderRight(BorderStyle.THIN);
        style.setRightBorderColor(borderCol);
        if (dataFormat != null) {
            style.setDataFormat(dataFormat);
        }
        return style;
    }

    private void aplicarBorde(XSSFCellStyle style, BorderStyle top, BorderStyle bottom, BorderStyle left, BorderStyle right,
                              String mainHex, String bottomHex) {
        XSSFColor main = hexColor(mainHex);
        style.setBorderTop(top);
        style.setTopBorderColor(main);
        style.setBorderBottom(bottom);
        style.setBottomBorderColor(hexColor(bottomHex));
        style.setBorderLeft(left);
        style.setLeftBorderColor(main);
        style.setBorderRight(right);
        style.setRightBorderColor(main);
    }

    private void aplicarBordeHeader(XSSFCellStyle style) {
        style.setBorderTop(BorderStyle.THIN);
        style.setTopBorderColor(hexColor("FFFFFF"));
        style.setBorderBottom(BorderStyle.MEDIUM);
        style.setBottomBorderColor(hexColor("0F172A"));
        XSSFColor side = hexColor("E2E8F0");
        style.setBorderLeft(BorderStyle.THIN);
        style.setLeftBorderColor(side);
        style.setBorderRight(BorderStyle.THIN);
        style.setRightBorderColor(side);
    }

    private XSSFColor hexColor(String hex) {
        byte[] rgb = new byte[] {
                (byte) Integer.parseInt(hex.substring(0, 2), 16),
                (byte) Integer.parseInt(hex.substring(2, 4), 16),
                (byte) Integer.parseInt(hex.substring(4, 6), 16)
        };
        return new XSSFColor(rgb, null);
    }

    // =========================================================================
    // CLASES DE SOPORTE INTERNAS
    // =========================================================================

    private static class EstilosExcel {
        XSSFCellStyle bannerTitulo;
        XSSFCellStyle bannerSubtitulo;
        XSSFCellStyle superHeaderAzul;
        XSSFCellStyle superHeaderVerde;
        XSSFCellStyle headerAzul;
        XSSFCellStyle headerVerde;
        XSSFCellStyle totalLeft;
        XSSFCellStyle totalCenter;
        XSSFCellStyle totalMoneda;
        XSSFCellStyle totalNumCenter;
        XSSFCellStyle dataLeftPar;
        XSSFCellStyle dataLeftImpar;
        XSSFCellStyle dataCenterPar;
        XSSFCellStyle dataCenterImpar;
        XSSFCellStyle dataMonedaPar;
        XSSFCellStyle dataMonedaImpar;
        XSSFCellStyle dataNumCenterPar;
        XSSFCellStyle dataNumCenterImpar;
    }

    public static class FiltroNormalizado {
        public final boolean todosLosPeriodos;
        public final YearMonth ymDesde;
        public final YearMonth ymHasta;
        public final LocalDate fechaDesde;
        public final LocalDate fechaHasta;
        public final List<String> codigosCobertura;
        public final String tipoRegistro;

        public FiltroNormalizado(boolean todosLosPeriodos, YearMonth ymDesde, YearMonth ymHasta,
                                 LocalDate fechaDesde, LocalDate fechaHasta,
                                 List<String> codigosCobertura, String tipoRegistro) {
            this.todosLosPeriodos = todosLosPeriodos;
            this.ymDesde = ymDesde;
            this.ymHasta = ymHasta;
            this.fechaDesde = fechaDesde;
            this.fechaHasta = fechaHasta;
            this.codigosCobertura = codigosCobertura;
            this.tipoRegistro = tipoRegistro;
        }
    }

    public static class TotalesReporte {
        public long totalRegistros;
        public long cantidadConNc;
        public long cantidadSinNc;
        public BigDecimal sumaDebitado = BigDecimal.ZERO;
        public BigDecimal sumaRefactura = BigDecimal.ZERO;
        public BigDecimal sumaNcDebe = BigDecimal.ZERO;
        public BigDecimal sumaNcHaber = BigDecimal.ZERO;
        public double sumaCantidad;
        public BigDecimal sumaCoseguro = BigDecimal.ZERO;
        public BigDecimal sumaReintegro = BigDecimal.ZERO;
        public BigDecimal sumaImpNoCubierto = BigDecimal.ZERO;
        public BigDecimal sumaEspecialista = BigDecimal.ZERO;
        public BigDecimal sumaAyudantes = BigDecimal.ZERO;
        public BigDecimal sumaAnestesista = BigDecimal.ZERO;
        public BigDecimal sumaGastos = BigDecimal.ZERO;
        public BigDecimal sumaIva = BigDecimal.ZERO;
        public BigDecimal sumaTotal = BigDecimal.ZERO;
        public BigDecimal sumaTotalNeto = BigDecimal.ZERO;
        public BigDecimal sumaFacturaDebe = BigDecimal.ZERO;
        public BigDecimal sumaFacturaHaber = BigDecimal.ZERO;
    }

    public static class ContextoExportacion {
        public final FiltroNormalizado filtro;
        public final TotalesReporte totales;
        public final List<String> nombresCoberturas;
        public final String filename;

        public ContextoExportacion(FiltroNormalizado filtro, TotalesReporte totales,
                                   List<String> nombresCoberturas, String filename) {
            this.filtro = filtro;
            this.totales = totales;
            this.nombresCoberturas = nombresCoberturas;
            this.filename = filename;
        }
    }
}
