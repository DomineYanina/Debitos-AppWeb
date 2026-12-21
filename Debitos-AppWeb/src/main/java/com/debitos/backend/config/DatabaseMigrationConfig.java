package com.debitos.backend.config;

import java.sql.Connection;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;

@Configuration
public class DatabaseMigrationConfig {

    private static final Logger log = LoggerFactory.getLogger(DatabaseMigrationConfig.class);

    @Bean
    public ApplicationRunner ejecutarMigraciones(
            JdbcTemplate jdbcTemplate,
            @Autowired(required = false) @Qualifier("gestionJdbcTemplate") NamedParameterJdbcTemplate gestionJdbcTemplate,
            @Autowired(required = false) com.debitos.backend.service.EquivalenciaCodigoPrestacionService equivalenciaCodigoService,
            @Autowired(required = false) com.debitos.backend.service.CatalogoMotivoService catalogoMotivoService) {
        return args -> {
            long inicio = System.currentTimeMillis();
            boolean esPostgres = esPostgreSQL(jdbcTemplate);

            // Fase 1 (síncrona): solo DDL ligero e idempotente (tablas, columnas, índices sin reconstrucción innecesaria)
            // para que Spring Boot abra el puerto 8080 en segundos.
            aplicarMigracionesEsquema(jdbcTemplate, esPostgres);
            if (catalogoMotivoService != null) {
                try {
                    catalogoMotivoService.asegurarCatalogoInicial();
                } catch (Exception ex) {
                    log.warn("Aviso inicialización catalogo_motivo: {}", ex.getMessage());
                }
            }
            log.info("Fase 1 de migraciones (esquema e índices) completada en {} ms.", System.currentTimeMillis() - inicio);

            // Fase 2: saneamientos de datos históricos y sincronizaciones iniciales con Gestión.
            // En PostgreSQL corren en segundo plano para no bloquear el arranque del servicio ni devolver status 0 tras un deploy;
            // en H2 (tests) corren síncronas porque las tablas están vacías y evita hilos vivos al cerrar el contexto de test.
            if (esPostgres) {
                CompletableFuture.runAsync(() -> {
                    try {
                        Thread.sleep(3000);
                        aplicarSaneamientosYBackfills(jdbcTemplate, gestionJdbcTemplate, equivalenciaCodigoService, true);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                    } catch (Exception ex) {
                        log.warn("Aviso en migraciones de datos en segundo plano: {}", ex.getMessage());
                    }
                });
            } else {
                aplicarSaneamientosYBackfills(jdbcTemplate, gestionJdbcTemplate, equivalenciaCodigoService, false);
            }
        };
    }

    private boolean esPostgreSQL(JdbcTemplate jdbcTemplate) {
        if (jdbcTemplate.getDataSource() == null) {
            return false;
        }
        try (Connection c = jdbcTemplate.getDataSource().getConnection()) {
            String dbName = c.getMetaData().getDatabaseProductName();
            return dbName != null && dbName.toLowerCase().contains("postgresql");
        } catch (Exception e) {
            return false;
        }
    }

    private boolean existeIndicePostgres(JdbcTemplate jdbcTemplate, String indexName) {
        try {
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM pg_indexes WHERE schemaname = 'public' AND indexname = ?",
                    Integer.class,
                    indexName);
            return count != null && count > 0;
        } catch (Exception e) {
            return false;
        }
    }

    private String obtenerDefinicionIndicePostgres(JdbcTemplate jdbcTemplate, String indexName) {
        try {
            List<String> defs = jdbcTemplate.queryForList(
                    "SELECT indexdef FROM pg_indexes WHERE schemaname = 'public' AND indexname = ?",
                    String.class,
                    indexName);
            return defs.isEmpty() ? null : defs.get(0);
        } catch (Exception e) {
            return null;
        }
    }

    private void aplicarMigracionesEsquema(JdbcTemplate jdbcTemplate, boolean esPostgres) {
            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS notificacion_lecturas (
                        id BIGSERIAL PRIMARY KEY,
                        notificacion_id BIGINT NOT NULL REFERENCES notificaciones(id) ON DELETE CASCADE,
                        usuario VARCHAR(100) NOT NULL,
                        fecha_lectura TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                        CONSTRAINT uk_notif_lectura_usuario UNIQUE (notificacion_id, usuario)
                    )
                """);
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_notif_lecturas_user ON notificacion_lecturas (usuario)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_notif_lecturas_notif ON notificacion_lecturas (notificacion_id)");
                log.info("Migración automática aplicada: tabla notificacion_lecturas e índices asegurados.");
            } catch (Exception e) {
                log.warn("Aviso migración notificacion_lecturas: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE registro_imputacion ALTER COLUMN tipo_imputacion TYPE VARCHAR(100)");
                log.info("Migración automática aplicada: registro_imputacion.tipo_imputacion ampliado a VARCHAR(100).");
            } catch (Exception e) {
                log.debug(
                        "Aviso migración registro_imputacion (la columna ya tiene el tamaño o la tabla aún no fue creada): {}",
                        e.getMessage());
            }

            try {
                jdbcTemplate.execute(
                        "ALTER TABLE cabecera ADD COLUMN IF NOT EXISTS comprobante VARCHAR(50)");
                log.info("Migración automática aplicada: cabecera.comprobante creada (si no existía).");
            } catch (Exception e) {
                log.debug("Aviso migración cabecera.comprobante: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute(
                        "ALTER TABLE cabecera ADD COLUMN IF NOT EXISTS comprobante_asociado VARCHAR(50)");
                log.info("Migración automática aplicada: cabecera.comprobante_asociado creada (si no existía).");
            } catch (Exception e) {
                log.debug("Aviso migración cabecera.comprobante_asociado: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute(
                        "ALTER TABLE cabecera ADD COLUMN IF NOT EXISTS id_asignacion BIGINT");
                log.info("Migración automática aplicada: cabecera.id_asignacion creada (si no existía).");
            } catch (Exception e) {
                log.debug("Aviso migración cabecera.id_asignacion: {}", e.getMessage());
            }

            try {
                jdbcTemplate
                        .execute("CREATE INDEX IF NOT EXISTS idx_cabecera_id_asignacion ON cabecera (id_asignacion)");
                jdbcTemplate.execute(
                        "CREATE INDEX IF NOT EXISTS idx_cabecera_recibos_grupo ON cabecera (tipo, numero, asociadogrupo)");
            } catch (Exception e) {
                log.debug("Aviso creación índice id_asignacion: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE amb_liquidado ADD COLUMN IF NOT EXISTS tiporegistro VARCHAR(50)");
                jdbcTemplate.execute("ALTER TABLE amb_liquidado ADD COLUMN IF NOT EXISTS codigo_cobertura VARCHAR(50)");
                jdbcTemplate.execute("ALTER TABLE amb_liquidado ADD COLUMN IF NOT EXISTS fecha_ingreso DATE");
                log.info(
                        "Migración automática aplicada: columnas tiporegistro, codigo_cobertura y fecha_ingreso aseguradas en amb_liquidado.");
            } catch (Exception e) {
                log.debug("Aviso migración columnas en amb_liquidado: {}", e.getMessage());
            }

            // Tablas de respaldo y reconciliación para prestaciones reimputadas en múltiples facturas
            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS amb_liquidado_backup_dedup (
                        backup_id BIGSERIAL PRIMARY KEY,
                        fecha_backup TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        motivo VARCHAR(100) NOT NULL,
                        id_original INTEGER NOT NULL,
                        id_conservado INTEGER,
                        idregistro INTEGER,
                        tiporegistro VARCHAR(50),
                        idcabecera BIGINT,
                        fecha DATE,
                        paciente VARCHAR(255),
                        codigo VARCHAR(100),
                        descripcion TEXT,
                        total_neto DOUBLE PRECISION,
                        iva DOUBLE PRECISION,
                        total DOUBLE PRECISION,
                        datos_json JSONB
                    )
                """);
                jdbcTemplate.execute(
                        "CREATE INDEX IF NOT EXISTS idx_amb_backup_dedup_idreg ON amb_liquidado_backup_dedup (idregistro, idcabecera)");
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS reconciliacion_reimputaciones (
                        id BIGSERIAL PRIMARY KEY,
                        fecha_deteccion TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        tipo_caso VARCHAR(50) NOT NULL,
                        idcabecera BIGINT NOT NULL,
                        idregistro INTEGER,
                        tiporegistro VARCHAR(50),
                        id_amb_nuevo INTEGER NOT NULL,
                        id_amb_previo INTEGER NOT NULL,
                        id_notadecredito INTEGER,
                        estado VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE_REVISION',
                        detalle TEXT
                    )
                """);
                jdbcTemplate.execute(
                        "CREATE UNIQUE INDEX IF NOT EXISTS uq_reconc_reimp_caso ON reconciliacion_reimputaciones (tipo_caso, id_amb_nuevo, id_amb_previo)");
                jdbcTemplate.execute(
                        "CREATE INDEX IF NOT EXISTS idx_reconc_reimp_estado ON reconciliacion_reimputaciones (estado, idcabecera)");
            } catch (Exception e) {
                log.warn("Aviso creación tablas amb_liquidado_backup_dedup / reconciliacion_reimputaciones: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE notadedebito DROP CONSTRAINT IF EXISTS unique_id_notadecredito");
                log.info(
                        "Migración automática aplicada: eliminada restricción de unicidad unique_id_notadecredito en notadedebito.");
            } catch (Exception e) {
                log.debug("Aviso migración unique_id_notadecredito: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("DROP INDEX IF EXISTS unique_id_notadecredito");
                log.info(
                        "Migración automática aplicada: eliminado índice unique_id_notadecredito en notadedebito si existía.");
            } catch (Exception e) {
                log.debug("Aviso migración drop index unique_id_notadecredito: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nc_ajustedeiva ADD COLUMN IF NOT EXISTS idcabecera BIGINT");
                log.info("Migración automática aplicada: columna idcabecera asegurada en nc_ajustedeiva.");
            } catch (Exception e) {
                log.debug("Aviso migración idcabecera en nc_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nd_ajustedeiva ADD COLUMN IF NOT EXISTS idcabecera BIGINT");
                log.info("Migración automática aplicada: columna idcabecera asegurada en nd_ajustedeiva.");
            } catch (Exception e) {
                log.debug("Aviso migración idcabecera en nd_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nc_ajustedeiva ALTER COLUMN letra_nc DROP NOT NULL");
            } catch (Exception e) {
                log.debug("Aviso migración drop not null letra_nc en nc_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nc_ajustedeiva ALTER COLUMN ptovta_nc DROP NOT NULL");
            } catch (Exception e) {
                log.debug("Aviso migración drop not null ptovta_nc en nc_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nc_ajustedeiva ALTER COLUMN tipo_nc DROP NOT NULL");
            } catch (Exception e) {
                log.debug("Aviso migración drop not null tipo_nc en nc_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nc_ajustedeiva ALTER COLUMN numero_nc DROP NOT NULL");
            } catch (Exception e) {
                log.debug("Aviso migración drop not null numero_nc en nc_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nd_ajustedeiva ALTER COLUMN letra_nd DROP NOT NULL");
            } catch (Exception e) {
                log.debug("Aviso migración drop not null letra_nd en nd_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nd_ajustedeiva ALTER COLUMN ptovta_nd DROP NOT NULL");
            } catch (Exception e) {
                log.debug("Aviso migración drop not null ptovta_nd en nd_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nd_ajustedeiva ALTER COLUMN tipo_nd DROP NOT NULL");
            } catch (Exception e) {
                log.debug("Aviso migración drop not null tipo_nd en nd_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE nd_ajustedeiva ALTER COLUMN numero_nd DROP NOT NULL");
            } catch (Exception e) {
                log.debug("Aviso migración drop not null numero_nd en nd_ajustedeiva: {}", e.getMessage());
            }

            // Creación de índices estratégicos para alto rendimiento y concurrencia
            String[] indices = {
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_tipo_fecha ON cabecera (tipo, fecha)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_asociadogrupo ON cabecera (asociadogrupo)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_grupo ON cabecera (grupo)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_asociado ON cabecera (asociado)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_codigo_cobertura ON cabecera (codigo_cobertura)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_periodo ON cabecera (periodo)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_tiporegistro ON cabecera (tiporegistro)",
                    "CREATE INDEX IF NOT EXISTS idx_notadecredito_idcabecera ON notadecredito (idcabecera)",
                    "CREATE INDEX IF NOT EXISTS idx_notadecredito_id_prestacion ON notadecredito (id_prestacion)",
                    "CREATE INDEX IF NOT EXISTS idx_notadecredito_id_notadedebito ON notadecredito (id_notadedebito)",
                    "CREATE INDEX IF NOT EXISTS idx_notadedebito_idcabecera ON notadedebito (idcabecera)",
                    "CREATE INDEX IF NOT EXISTS idx_notadedebito_id_prestacion ON notadedebito (id_prestacion)",
                    "CREATE INDEX IF NOT EXISTS idx_notadedebito_id_notadecredito ON notadedebito (id_notadecredito)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_idcabecera ON amb_liquidado (idcabecera)",
                    "CREATE INDEX IF NOT EXISTS idx_nd_ajustedeiva_idcabecera ON nd_ajustedeiva (idcabecera)",
                    "CREATE INDEX IF NOT EXISTS idx_nc_ajustedeiva_idcabecera ON nc_ajustedeiva (idcabecera)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_uppertrim_tipo_fecha ON cabecera ((UPPER(TRIM(tipo))), fecha)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_uppertrim_tipo_periodo ON cabecera ((UPPER(TRIM(tipo))), periodo)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_facturas_impagas ON cabecera (fecha, (debe - COALESCE(haber, 0))) WHERE (debe - COALESCE(haber, 0)) > 0",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_cobranzas_fecha ON cabecera (fecha, codigo_cobertura, haber, debe) WHERE UPPER(TRIM(tipo)) IN ('RC', 'RCA', 'RCB', 'REC', 'OP')",
                    "CREATE INDEX IF NOT EXISTS idx_notadecredito_usuario ON notadecredito (usuario)",
                    "CREATE INDEX IF NOT EXISTS idx_notadedebito_usuario ON notadedebito (usuario)",
                    "CREATE INDEX IF NOT EXISTS idx_notadecredito_motivo ON notadecredito (motivodedebito)",
                    "CREATE INDEX IF NOT EXISTS idx_notadecredito_debitoaceptado ON notadecredito (debitoaceptado)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_medico ON amb_liquidado (medico)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_efector ON amb_liquidado (efector)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_grupo ON amb_liquidado (grupo)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_operador ON amb_liquidado (operador)",
                    "CREATE UNIQUE INDEX IF NOT EXISTS uq_amb_liquidado_idreg_tipo_cab ON amb_liquidado (idregistro, COALESCE(tiporegistro, ''), COALESCE(idcabecera, -1))",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_idreg_tipo_cab ON amb_liquidado (idregistro, tiporegistro, idcabecera)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_tiporegistro ON amb_liquidado (tiporegistro)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_fecha_tipo ON amb_liquidado (fecha, tiporegistro)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_huerfanas ON amb_liquidado (idregistro) WHERE idcabecera IS NULL",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_tipo_letra_ptovta_num ON cabecera (tipo, letra, ptovta, numero)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_upper_tipo_letra_ptovta_num ON cabecera ((UPPER(TRIM(tipo))), (UPPER(TRIM(letra))), ptovta, numero)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_upper_comprobante ON cabecera ((UPPER(TRIM(comprobante))))",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_upper_comprobante_asoc ON cabecera ((UPPER(TRIM(comprobante_asociado))))",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_facturas_mapeo ON cabecera (tipo, letra, ptovta, numero, id) WHERE tipo IN ('FC', 'FAC', 'FCE', 'FR')",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_coalesce_grupo ON cabecera ((COALESCE(asociadogrupo, grupo)))",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_comprobante ON cabecera (comprobante)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_comprobante_asociado ON cabecera (comprobante_asociado)",
                    "CREATE INDEX IF NOT EXISTS idx_comprobantes_anulados_idcabecera ON comprobantes_anulados (idcabecera)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_familia_completa ON cabecera ((COALESCE(asociadogrupo, grupo, asociado, id)))",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_recibos_familia ON cabecera (fecha, (COALESCE(asociadogrupo, grupo, asociado, id)), haber, debe) WHERE UPPER(TRIM(tipo)) IN ('RC', 'RCA', 'RCB', 'REC', 'OP')",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_anulados_fc ON cabecera (fecha, debe, id, asociado, asociadogrupo, grupo) WHERE tipo IN ('FC','FAC','FCE','FCA') AND fecha >= DATE '2024-01-01'",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_anulados_nc ON cabecera (fecha, COALESCE(NULLIF(haber, 0), debe, 0), id, asociado, asociadogrupo, grupo) WHERE tipo IN ('NC','NCE','NCA','NCB') AND fecha >= DATE '2024-01-01'",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_anul_fc_exp ON cabecera (fecha, debe, id, asociado, asociadogrupo, grupo) WHERE UPPER(TRIM(tipo)) IN ('FC','FAC','FCE','FCA') AND fecha >= DATE '2024-01-01'",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_anul_nc_exp ON cabecera (fecha, COALESCE(NULLIF(haber, 0), debe, 0), id, asociado, asociadogrupo, grupo) WHERE UPPER(TRIM(tipo)) IN ('NC','NCE','NCA','NCB') AND fecha >= DATE '2024-01-01'",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_fc_trazabilidad_busqueda ON cabecera (numero, ptovta, (UPPER(TRIM(letra))), fecha DESC) WHERE UPPER(TRIM(tipo)) IN ('FC', 'FAC', 'FCE', 'FCA') AND ptovta IN (30, 31, 32, 36, 53)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_fc_prestaciones_periodo ON cabecera ((COALESCE(periodo, fecha)), codigo_cobertura, id) WHERE UPPER(TRIM(tipo)) IN ('FC', 'FAC', 'FCE', 'FCA') AND ptovta IN (30, 31, 32, 36, 53)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_fc_prestaciones_fecha ON cabecera (fecha, codigo_cobertura, id) WHERE UPPER(TRIM(tipo)) IN ('FC', 'FAC', 'FCE', 'FCA') AND ptovta IN (30, 31, 32, 36, 53)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_idcabecera_fecha ON amb_liquidado (idcabecera, fecha DESC, id DESC)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_fecha_idcab ON amb_liquidado (fecha, idcabecera)",
                    "CREATE INDEX IF NOT EXISTS idx_amb_liquidado_codigo ON amb_liquidado (codigo)",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_norm_comprobante ON cabecera (REPLACE(REPLACE(UPPER(TRIM(comprobante)), ' ', ''), '-', '')) WHERE UPPER(TRIM(tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')",
                    "CREATE INDEX IF NOT EXISTS idx_cabecera_norm_comprobante_asoc ON cabecera (REPLACE(REPLACE(UPPER(TRIM(comprobante_asociado)), ' ', ''), '-', '')) WHERE comprobante_asociado IS NOT NULL"
            };

            if (esPostgres) {
                String[] indicesPtoVta = {
                        "idx_cabecera_fc_trazabilidad_busqueda",
                        "idx_cabecera_fc_prestaciones_periodo",
                        "idx_cabecera_fc_prestaciones_fecha"
                };
                for (String idx : indicesPtoVta) {
                    try {
                        String def = obtenerDefinicionIndicePostgres(jdbcTemplate, idx);
                        if (def != null && !def.contains("53")) {
                            jdbcTemplate.execute("DROP INDEX IF EXISTS " + idx);
                            log.info("Regenerando índice desactualizado {} para incluir ptovta 53.", idx);
                        }
                    } catch (Exception e) {
                        log.debug("Aviso al verificar definición de índice {}: {}", idx, e.getMessage());
                    }
                }
            }

            for (String sqlIndex : indices) {
                try {
                    jdbcTemplate.execute(sqlIndex);
                } catch (Exception e) {
                    log.debug("Aviso creación de índice (puede que la tabla aún no exista): {}", e.getMessage());
                }
            }
            log.info("Verificación y creación de índices estratégicos de rendimiento completada.");

            try {
                jdbcTemplate.execute("""
                            CREATE TABLE IF NOT EXISTS registro_sincronizacion (
                                id BIGSERIAL PRIMARY KEY,
                                fecha_hora TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                usuario VARCHAR(100),
                                anio_procesado INT,
                                nuevos_insertados INT,
                                existentes_omitidos INT,
                                asociados_actualizados INT,
                                huerfanos_reconciliados INT DEFAULT 0,
                                duracion_ms BIGINT,
                                estado VARCHAR(20),
                                mensaje TEXT
                            )
                        """);
                jdbcTemplate.execute(
                        "ALTER TABLE registro_sincronizacion ADD COLUMN IF NOT EXISTS huerfanos_reconciliados INT DEFAULT 0");
                jdbcTemplate.execute(
                        "CREATE INDEX IF NOT EXISTS idx_registro_sincronizacion_fecha ON registro_sincronizacion(fecha_hora DESC)");
                log.info(
                        "Migración automática aplicada: tabla registro_sincronizacion verificada/creada con huerfanos_reconciliados.");
            } catch (Exception e) {
                log.error("Error al verificar/crear tabla registro_sincronizacion: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                            CREATE TABLE IF NOT EXISTS registro_sincronizacion_prestaciones (
                                id BIGSERIAL PRIMARY KEY,
                                fecha_hora TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                usuario VARCHAR(100),
                                anio_procesado INT,
                                nuevas_insertadas INT,
                                existentes_omitidas INT,
                                vinculadas_cabecera INT,
                                sin_cabecera INT,
                                duracion_ms BIGINT,
                                estado VARCHAR(20),
                                mensaje TEXT
                            )
                        """);
                jdbcTemplate.execute(
                        "CREATE INDEX IF NOT EXISTS idx_reg_sinc_prest_fecha ON registro_sincronizacion_prestaciones(fecha_hora DESC)");
                log.info(
                        "Migración automática aplicada: tabla registro_sincronizacion_prestaciones verificada/creada.");
            } catch (Exception e) {
                log.error("Error al verificar/crear tabla registro_sincronizacion_prestaciones: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                            CREATE TABLE IF NOT EXISTS amb_liquidado_manual (
                                id SERIAL PRIMARY KEY,
                                id_amb_liquidado INT NOT NULL REFERENCES amb_liquidado(id) ON DELETE CASCADE,
                                usuario_creacion VARCHAR(100) NOT NULL,
                                fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                                observaciones TEXT
                            )
                        """);
                jdbcTemplate.execute(
                        "CREATE UNIQUE INDEX IF NOT EXISTS uq_amb_liquidado_manual_id ON amb_liquidado_manual (id_amb_liquidado)");
                log.info(
                        "Migración automática aplicada: tabla amb_liquidado_manual verificada/creada.");
            } catch (Exception e) {
                log.error("Error al verificar/crear tabla amb_liquidado_manual: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute(
                        "ALTER TABLE notadecredito ADD COLUMN IF NOT EXISTS idcabecera_factura_destino BIGINT");
                jdbcTemplate.execute(
                        "CREATE INDEX IF NOT EXISTS idx_notadecredito_fac_destino ON notadecredito (idcabecera_factura_destino)");
                log.info("Migración automática aplicada: columna idcabecera_factura_destino verificada/creada en notadecredito.");
            } catch (Exception e) {
                log.debug("Aviso migración notadecredito.idcabecera_factura_destino: {}", e.getMessage());
            }

            // =========================================================================
            // MIGRACIÓN: Módulo Gestión Contable (Tablas y columnas requeridas)
            // =========================================================================
            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS facturas_anuladas_manual (
                        id_cabecera BIGINT PRIMARY KEY,
                        anulada BOOLEAN NOT NULL DEFAULT TRUE
                    )
                """);
                jdbcTemplate.execute("ALTER TABLE facturas_anuladas_manual ADD COLUMN IF NOT EXISTS id_cabecera_anulador BIGINT");
                jdbcTemplate.execute("ALTER TABLE facturas_anuladas_manual ADD COLUMN IF NOT EXISTS fecha_anulacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP");
                jdbcTemplate.execute("ALTER TABLE facturas_anuladas_manual ADD COLUMN IF NOT EXISTS usuario VARCHAR(100)");
                jdbcTemplate.execute("ALTER TABLE facturas_anuladas_manual DROP COLUMN IF EXISTS comprobante_anulador");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_fam_anulador ON facturas_anuladas_manual (id_cabecera_anulador)");
                log.info("Migración automática aplicada: columnas de comprobante anulador verificadas/creadas en facturas_anuladas_manual (comprobante_anulador redundante descartado).");
            } catch (Exception e) {
                log.debug("Aviso migración facturas_anuladas_manual: {}", e.getMessage());
            }

            // Actualizar definición de mv_ids_anulados si aún no contempla docs_desanulados en pares automáticos
            try {
                List<String> defs = jdbcTemplate.queryForList(
                        "SELECT definition FROM pg_matviews WHERE schemaname = 'public' AND matviewname = 'mv_ids_anulados'",
                        String.class);
                if (!defs.isEmpty() && defs.get(0) != null && !defs.get(0).toLowerCase().contains("docs_desanulados")) {
                    org.springframework.core.io.ClassPathResource res =
                            new org.springframework.core.io.ClassPathResource("create_mv_ids_anulados.sql");
                    if (res.exists()) {
                        String sql = new String(res.getInputStream().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
                        jdbcTemplate.execute(sql);
                        log.info("Migración automática aplicada: vista materializada mv_ids_anulados actualizada con exclusión de docs_desanulados.");
                    }
                }
            } catch (Exception e) {
                log.warn("Aviso al verificar/actualizar vista materializada mv_ids_anulados: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS tipo_operacion (
                        id SERIAL PRIMARY KEY,
                        codigo VARCHAR(50) UNIQUE NOT NULL,
                        descripcion VARCHAR(150) NOT NULL
                    )
                """);
                jdbcTemplate.execute("""
                    INSERT INTO tipo_operacion (codigo, descripcion) VALUES
                        ('COBERTURA_RENOMBRE', 'Cambio de nombre a mostrar de cobertura'),
                        ('PERIODO_CORRECCION', 'Corrección del período de factura'),
                        ('PERIODO_SINCRONIZACION', 'Actualización automática de período desde Gestión'),
                        ('PRESTACION_ESTADO', 'Modificación de estado de prestación (Considerar / No considerar)'),
                        ('FACTURA_ANULADA_MANUAL', 'Anulación manual de factura en Débitos'),
                        ('FACTURA_DESANULADA_MANUAL', 'Reversión de anulación manual de factura')
                    ON CONFLICT (codigo) DO NOTHING
                """);
            } catch (Exception e) {
                log.debug("Aviso migración tipo_operacion: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS historial_ajustes_contabilidad (
                        id BIGSERIAL PRIMARY KEY,
                        id_tipo_operacion INTEGER NOT NULL,
                        id_cabecera BIGINT,
                        referencia VARCHAR(150) NOT NULL,
                        valor_anterior TEXT,
                        valor_nuevo TEXT,
                        usuario VARCHAR(100) NOT NULL,
                        fecha_hora TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )
                """);
                jdbcTemplate.execute("ALTER TABLE historial_ajustes_contabilidad ADD COLUMN IF NOT EXISTS id_cabecera BIGINT");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_historial_contab_tipo ON historial_ajustes_contabilidad (id_tipo_operacion)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_historial_contab_cabecera ON historial_ajustes_contabilidad (id_cabecera)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_historial_contab_ref ON historial_ajustes_contabilidad (referencia)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_historial_contab_fecha ON historial_ajustes_contabilidad (fecha_hora DESC)");
            } catch (Exception e) {
                log.debug("Aviso migración historial_ajustes_contabilidad: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS coberturas_alias (
                        codigo_cobertura VARCHAR(50) PRIMARY KEY,
                        nombre_original VARCHAR(255),
                        nombre_mostrar VARCHAR(255) NOT NULL
                    )
                """);
            } catch (Exception e) {
                log.debug("Aviso migración coberturas_alias: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS facturas_periodos_corregidos (
                        id_cabecera BIGINT PRIMARY KEY,
                        periodo_original DATE,
                        periodo_corregido DATE NOT NULL
                    )
                """);
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_fact_per_corregido ON facturas_periodos_corregidos (periodo_corregido)");
            } catch (Exception e) {
                log.debug("Aviso migración facturas_periodos_corregidos: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS prestaciones_consideracion (
                        codigo VARCHAR(50) PRIMARY KEY,
                        descripcion VARCHAR(255),
                        estado VARCHAR(20) NOT NULL DEFAULT 'Considerar',
                        estado_ambulatorio VARCHAR(20) NOT NULL DEFAULT 'Considerar',
                        estado_internado VARCHAR(20) NOT NULL DEFAULT 'Considerar'
                    )
                """);
                jdbcTemplate.execute("ALTER TABLE prestaciones_consideracion ADD COLUMN IF NOT EXISTS estado_ambulatorio VARCHAR(20) NOT NULL DEFAULT 'Considerar'");
                jdbcTemplate.execute("ALTER TABLE prestaciones_consideracion ADD COLUMN IF NOT EXISTS estado_internado VARCHAR(20) NOT NULL DEFAULT 'Considerar'");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_prestaciones_estado ON prestaciones_consideracion (estado)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_prestaciones_estado_amb ON prestaciones_consideracion (estado_ambulatorio)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_prestaciones_estado_int ON prestaciones_consideracion (estado_internado)");
            } catch (Exception e) {
                log.debug("Aviso migración DDL prestaciones_consideracion: {}", e.getMessage());
            }

            // =========================================================================
            // MIGRACIÓN: Tablas de auditoría de modificaciones sobre amb_liquidado
            // (compatible con tablas ya creadas manualmente en producción)
            // =========================================================================
            try {
                jdbcTemplate.execute("""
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
                    )
                """);
                jdbcTemplate.execute("ALTER TABLE amb_liq_modificaciones ADD COLUMN IF NOT EXISTS anio_procesado INTEGER");
                jdbcTemplate.execute("ALTER TABLE amb_liq_modificaciones ADD COLUMN IF NOT EXISTS cantidad_bloqueadas INTEGER NOT NULL DEFAULT 0");

                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS amb_liq_modificaciones_detalle (
                        id                BIGSERIAL PRIMARY KEY,
                        id_modificacion   BIGINT      NOT NULL REFERENCES amb_liq_modificaciones(id) ON DELETE CASCADE,
                        id_prestacion     INTEGER     REFERENCES amb_liquidado(id) ON DELETE SET NULL,
                        idregistro        INTEGER,
                        tipo_modificacion VARCHAR(30) NOT NULL,
                        valor_previo      TEXT,
                        valor_nuevo       TEXT,
                        estado            VARCHAR(30) NOT NULL DEFAULT 'APLICADA'
                    )
                """);
                jdbcTemplate.execute("ALTER TABLE amb_liq_modificaciones_detalle ADD COLUMN IF NOT EXISTS idregistro INTEGER");
                jdbcTemplate.execute("ALTER TABLE amb_liq_modificaciones_detalle ADD COLUMN IF NOT EXISTS estado VARCHAR(30) NOT NULL DEFAULT 'APLICADA'");
                jdbcTemplate.execute("ALTER TABLE amb_liq_modificaciones_detalle ALTER COLUMN id_prestacion DROP NOT NULL");

                // Reemplazar FK CASCADE previa sobre id_prestacion por ON DELETE SET NULL para preservar auditoría
                jdbcTemplate.execute("""
                    DO $$
                    DECLARE
                        v_conname TEXT;
                    BEGIN
                        SELECT conname INTO v_conname
                        FROM pg_constraint
                        WHERE conrelid = 'amb_liq_modificaciones_detalle'::regclass
                          AND confrelid = 'amb_liquidado'::regclass
                          AND contype = 'f'
                          AND confdeltype = 'c'
                        LIMIT 1;
                        IF v_conname IS NOT NULL THEN
                            EXECUTE format('ALTER TABLE amb_liq_modificaciones_detalle DROP CONSTRAINT %I', v_conname);
                            EXECUTE 'ALTER TABLE amb_liq_modificaciones_detalle ADD CONSTRAINT fk_amb_liq_mod_det_prestacion FOREIGN KEY (id_prestacion) REFERENCES amb_liquidado(id) ON DELETE SET NULL';
                        END IF;
                    END $$;
                """);

                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_amb_liq_mod_fecha ON amb_liq_modificaciones (fecha_hora DESC)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_amb_liq_mod_cabecera ON amb_liq_modificaciones (idcabecera)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_amb_liq_mod_det_mod ON amb_liq_modificaciones_detalle (id_modificacion)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_amb_liq_mod_det_prest ON amb_liq_modificaciones_detalle (id_prestacion)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_amb_liq_mod_det_estado ON amb_liq_modificaciones_detalle (estado)");
                jdbcTemplate.execute("""
                    CREATE INDEX IF NOT EXISTS idx_amb_liquidado_idcab_total
                    ON amb_liquidado (idcabecera, total)
                    WHERE idcabecera IS NOT NULL AND idregistro IS NOT NULL
                """);
                log.info("Migración automática aplicada: tablas amb_liq_modificaciones, amb_liq_modificaciones_detalle e índice idx_amb_liquidado_idcab_total asegurados.");
            } catch (Exception e) {
                log.warn("Aviso migración amb_liq_modificaciones: {}", e.getMessage());
            }

            // =========================================================================
            // MIGRACIÓN: Tabla espejo local de equivalencias de códigos de prestaciones
            // (Opción B extensible: GESTION desde nom_conv_relaciones + MANUAL)
            // =========================================================================
            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS equivalencia_codigo_prestacion (
                        id                      BIGSERIAL PRIMARY KEY,
                        codigo_cobertura        VARCHAR(20)  NOT NULL,
                        codigo_interno          VARCHAR(20)  NOT NULL,
                        codigo_institucion      VARCHAR(20)  NOT NULL,
                        idespe                  INTEGER      NOT NULL DEFAULT 0,
                        especialidad            VARCHAR(120),
                        descripcion_interna     VARCHAR(150),
                        descripcion_institucion VARCHAR(150),
                        origen                  VARCHAR(20)  NOT NULL DEFAULT 'GESTION',
                        activo                  BOOLEAN      NOT NULL DEFAULT TRUE,
                        usuario                 VARCHAR(100),
                        fecha_actualizacion     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
                        CONSTRAINT uq_equiv_cod_prest UNIQUE (codigo_cobertura, codigo_interno, codigo_institucion, idespe)
                    )
                """);
                try {
                    jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_equiv_cod_cob_inst ON equivalencia_codigo_prestacion (codigo_cobertura, codigo_institucion) WHERE activo = TRUE");
                    jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_equiv_cod_cob_int ON equivalencia_codigo_prestacion (codigo_cobertura, codigo_interno) WHERE activo = TRUE");
                } catch (Exception idxEx) {
                    // Fallback para motores sin índice parcial (ej. H2 en tests)
                    jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_equiv_cod_cob_inst_all ON equivalencia_codigo_prestacion (codigo_cobertura, codigo_institucion)");
                    jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_equiv_cod_cob_int_all ON equivalencia_codigo_prestacion (codigo_cobertura, codigo_interno)");
                }
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_equiv_cod_origen ON equivalencia_codigo_prestacion (origen, activo)");

                log.info("Migración automática aplicada: tabla equivalencia_codigo_prestacion e índices asegurados.");
            } catch (Exception e) {
                log.warn("Aviso migración DDL equivalencia_codigo_prestacion: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS archivo_debito_huella (
                        id BIGSERIAL PRIMARY KEY,
                        id_cabecera_factura BIGINT NOT NULL,
                        id_cabecera_nc BIGINT,
                        sha256_archivo VARCHAR(64) NOT NULL,
                        sha256_contenido VARCHAR(64) NOT NULL,
                        nombre_archivo VARCHAR(255),
                        total_debitado NUMERIC(15, 2) NOT NULL DEFAULT 0,
                        cantidad_items INTEGER NOT NULL DEFAULT 0,
                        usuario VARCHAR(100),
                        fecha_registro TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                    )
                """);
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS archivo_debito_huella_prestacion (
                        id BIGSERIAL PRIMARY KEY,
                        huella_id BIGINT NOT NULL REFERENCES archivo_debito_huella(id) ON DELETE CASCADE,
                        id_prestacion INTEGER NOT NULL,
                        CONSTRAINT uk_archivo_huella_prestacion UNIQUE (huella_id, id_prestacion)
                    )
                """);
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_huella_fac_archivo ON archivo_debito_huella (id_cabecera_factura, sha256_archivo)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_huella_fac_contenido ON archivo_debito_huella (id_cabecera_factura, sha256_contenido)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_huella_prestacion_id ON archivo_debito_huella_prestacion (id_prestacion)");
                log.info("Migración automática aplicada: tablas de huella de archivo de débitos e índices asegurados.");
            } catch (Exception e) {
                log.warn("Aviso migración archivo_debito_huella: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS motivo_equivalencia_cobertura (
                        id SERIAL PRIMARY KEY,
                        codigo_cobertura VARCHAR(50) NOT NULL,
                        texto_original_cobertura VARCHAR(255) NOT NULL,
                        motivo_homologado VARCHAR(255) NOT NULL,
                        fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        usuario VARCHAR(100),
                        CONSTRAINT uk_motivo_equiv_cob_texto UNIQUE (codigo_cobertura, texto_original_cobertura)
                    )
                """);
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_motivo_equiv_cob ON motivo_equivalencia_cobertura (codigo_cobertura)");
                log.info("Migración automática aplicada: tabla motivo_equivalencia_cobertura e índice asegurados.");
            } catch (Exception e) {
                log.warn("Aviso migración motivo_equivalencia_cobertura: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS catalogo_motivo (
                        id SERIAL PRIMARY KEY,
                        tipo VARCHAR(20) NOT NULL,
                        codigo VARCHAR(20) NOT NULL,
                        codigo_categoria INTEGER NOT NULL,
                        nombre_categoria VARCHAR(120) NOT NULL,
                        codigo_item INTEGER NOT NULL,
                        descripcion VARCHAR(255) NOT NULL,
                        es_especial BOOLEAN NOT NULL DEFAULT FALSE,
                        activo BOOLEAN NOT NULL DEFAULT TRUE,
                        usuario_creacion VARCHAR(100),
                        fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        CONSTRAINT uk_catalogo_motivo_tipo_codigo UNIQUE (tipo, codigo),
                        CONSTRAINT uk_catalogo_motivo_tipo_cat_item UNIQUE (tipo, codigo_categoria, codigo_item)
                    )
                """);
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_catalogo_motivo_tipo_activo ON catalogo_motivo (tipo, activo)");
                log.info("Migración automática aplicada: tabla catalogo_motivo e índice asegurados.");
            } catch (Exception e) {
                log.warn("Aviso migración catalogo_motivo: {}", e.getMessage());
            }
    }

    private void aplicarSaneamientosYBackfills(
            JdbcTemplate jdbcTemplate,
            NamedParameterJdbcTemplate gestionJdbcTemplate,
            com.debitos.backend.service.EquivalenciaCodigoPrestacionService equivalenciaCodigoService,
            boolean esPostgres) {
            long inicio = System.currentTimeMillis();

            try {
                int facturasAsociadoSaneadas = jdbcTemplate.update("""
                            UPDATE cabecera
                            SET asociado = id
                            WHERE UPPER(TRIM(tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                              AND (asociado IS NULL OR asociado <> id)
                        """);
                if (facturasAsociadoSaneadas > 0) {
                    log.info("Migración automática aplicada: saneado asociado = id en {} facturas.",
                            facturasAsociadoSaneadas);
                }
            } catch (Exception e) {
                log.debug("Aviso migración facturas asociado: {}", e.getMessage());
            }

            try {
                int comprobantesAsocActualizados = jdbcTemplate
                        .update("""
                                    UPDATE cabecera c_hijo
                                    SET comprobante_asociado = COALESCE(
                                        c_padre.comprobante,
                                        CASE
                                            WHEN UPPER(TRIM(c_padre.tipo)) = 'RC' THEN c_padre.numero::text
                                            ELSE UPPER(TRIM(c_padre.tipo)) || ' ' || UPPER(TRIM(c_padre.letra)) || LPAD(c_padre.ptovta::text, 4, '0') || '-' || LPAD(c_padre.numero::text, 8, '0')
                                        END
                                    )
                                    FROM cabecera c_padre
                                    WHERE c_hijo.comprobante_asociado IS NULL
                                      AND c_hijo.asociado IS NOT NULL
                                      AND c_hijo.asociado > 0
                                      AND c_padre.id = c_hijo.asociado
                                """);
                if (comprobantesAsocActualizados > 0) {
                    log.info(
                            "Migración automática aplicada: asignado comprobante_asociado a {} documentos que ya tenían ID en asociado.",
                            comprobantesAsocActualizados);
                }
            } catch (Exception e) {
                log.debug("Aviso migración comprobante_asociado desde asociado: {}", e.getMessage());
            }

            try {
                int asociadogrupoAlineados = jdbcTemplate.update("""
                            UPDATE cabecera c_hijo
                            SET asociadogrupo = c_padre.asociadogrupo
                            FROM cabecera c_padre
                            WHERE c_hijo.asociado = c_padre.id
                              AND c_padre.asociadogrupo IS NOT NULL AND c_padre.asociadogrupo > 0
                              AND UPPER(TRIM(c_hijo.tipo)) NOT IN ('FAC', 'FC', 'FCE', 'FR')
                              AND (c_hijo.asociadogrupo IS NULL OR c_hijo.asociadogrupo = 0)
                        """);
                if (asociadogrupoAlineados > 0) {
                    log.info(
                            "Migración automática aplicada: alineado asociadogrupo en {} documentos según el documento al que apunta su columna asociado.",
                            asociadogrupoAlineados);
                }
            } catch (Exception e) {
                log.debug("Aviso migración asociadogrupo desde asociado: {}", e.getMessage());
            }

            try {
                int asociadosReconciliadosPorGrupo = jdbcTemplate
                        .update("""
                                    UPDATE cabecera c_hijo
                                    SET asociado = c_padre.id,
                                        comprobante_asociado = COALESCE(c_hijo.comprobante_asociado, c_padre.comprobante)
                                    FROM (
                                        SELECT DISTINCT ON (asociadogrupo)
                                            id,
                                            COALESCE(
                                                comprobante,
                                                comprobante_asociado,
                                                UPPER(TRIM(tipo)) || ' ' || UPPER(TRIM(letra)) || LPAD(ptovta::text, 4, '0') || '-' || LPAD(numero::text, 8, '0')
                                            ) AS comprobante,
                                            asociadogrupo
                                        FROM cabecera
                                        WHERE UPPER(TRIM(tipo)) IN ('FAC', 'FC', 'FCE', 'FR')
                                          AND asociadogrupo IS NOT NULL AND asociadogrupo > 0
                                        ORDER BY asociadogrupo, fecha DESC
                                    ) c_padre
                                    LEFT JOIN cabecera c_asoc_actual ON c_asoc_actual.id = c_hijo.asociado
                                    WHERE c_hijo.asociadogrupo IS NOT NULL AND c_hijo.asociadogrupo > 0
                                      AND UPPER(TRIM(c_hijo.tipo)) NOT IN ('FAC', 'FC', 'FCE', 'FR')
                                      AND c_padre.asociadogrupo = c_hijo.asociadogrupo
                                      AND c_padre.id <> c_hijo.id
                                      AND (
                                          c_hijo.asociado IS NULL
                                          OR c_hijo.asociado = 0
                                          OR c_asoc_actual.id IS NULL
                                          OR (
                                              c_asoc_actual.asociadogrupo IS NOT NULL
                                              AND c_asoc_actual.asociadogrupo > 0
                                              AND c_asoc_actual.asociadogrupo <> c_hijo.asociadogrupo
                                              AND (
                                                  UPPER(TRIM(c_hijo.tipo)) IN ('RC', 'REC', 'RCA', 'RCB', 'OP', 'NC', 'NCE', 'NCA', 'NCB')
                                                  OR UPPER(TRIM(c_asoc_actual.tipo)) IN ('FAC', 'FC', 'FCE', 'FR')
                                              )
                                          )
                                      )
                                """);
                if (asociadosReconciliadosPorGrupo > 0) {
                    log.info(
                            "Migración automática aplicada: alineado asociado en {} documentos secundarios con la factura de su mismo asociadogrupo.",
                            asociadosReconciliadosPorGrupo);
                }
            } catch (Exception e) {
                log.debug("Aviso migración asociado desde asociadogrupo: {}", e.getMessage());
            }

            // Deduplicación segura en amb_liquidado POR (idregistro, tiporegistro, idcabecera):
            // si el índice UNIQUE ya existe en PostgreSQL, no pueden existir duplicados y se omite el escaneo completo.
            if (!esPostgres || !existeIndicePostgres(jdbcTemplate, "uq_amb_liquidado_idreg_tipo_cab")) {
                try {
                    jdbcTemplate.execute("""
                        DO $$
                        DECLARE
                            r RECORD;
                            v_discard_has_audit BOOLEAN;
                            v_kept_has_audit BOOLEAN;
                            v_eliminados INT := 0;
                        BEGIN
                            FOR r IN (
                                WITH duplicados_candidatos AS (
                                    SELECT idregistro, COALESCE(tiporegistro, '') AS tiporeg_norm, COALESCE(idcabecera, -1) AS idcab_norm
                                    FROM amb_liquidado
                                    WHERE idregistro IS NOT NULL
                                    GROUP BY idregistro, COALESCE(tiporegistro, ''), COALESCE(idcabecera, -1)
                                    HAVING COUNT(*) > 1
                                ),
                                ranking AS (
                                    SELECT
                                        al.id,
                                        FIRST_VALUE(al.id) OVER (
                                            PARTITION BY al.idregistro, COALESCE(al.tiporegistro, ''), COALESCE(al.idcabecera, -1)
                                            ORDER BY
                                                CASE WHEN nc.id_prestacion IS NOT NULL THEN 1 ELSE 2 END ASC,
                                                CASE WHEN nd.id_prestacion IS NOT NULL THEN 1 ELSE 2 END ASC,
                                                CASE WHEN al.fechaimportacion IS NULL THEN 1
                                                     WHEN al.fechaimportacion < DATE '2026-10-19' THEN 2
                                                     ELSE 3 END ASC,
                                                al.id ASC
                                        ) AS kept_id,
                                        ROW_NUMBER() OVER (
                                            PARTITION BY al.idregistro, COALESCE(al.tiporegistro, ''), COALESCE(al.idcabecera, -1)
                                            ORDER BY
                                                CASE WHEN nc.id_prestacion IS NOT NULL THEN 1 ELSE 2 END ASC,
                                                CASE WHEN nd.id_prestacion IS NOT NULL THEN 1 ELSE 2 END ASC,
                                                CASE WHEN al.fechaimportacion IS NULL THEN 1
                                                     WHEN al.fechaimportacion < DATE '2026-10-19' THEN 2
                                                     ELSE 3 END ASC,
                                                al.id ASC
                                        ) AS rn
                                    FROM amb_liquidado al
                                    JOIN duplicados_candidatos dc
                                      ON al.idregistro = dc.idregistro
                                     AND COALESCE(al.tiporegistro, '') = dc.tiporeg_norm
                                     AND COALESCE(al.idcabecera, -1) = dc.idcab_norm
                                    LEFT JOIN (SELECT DISTINCT id_prestacion FROM notadecredito WHERE id_prestacion IS NOT NULL) nc
                                           ON al.id = nc.id_prestacion
                                    LEFT JOIN (SELECT DISTINCT id_prestacion FROM notadedebito WHERE id_prestacion IS NOT NULL) nd
                                           ON al.id = nd.id_prestacion
                                )
                                SELECT id, kept_id FROM ranking WHERE rn > 1
                            ) LOOP
                                SELECT (EXISTS (SELECT 1 FROM notadecredito WHERE id_prestacion = r.id)
                                     OR EXISTS (SELECT 1 FROM notadedebito WHERE id_prestacion = r.id))
                                INTO v_discard_has_audit;

                                SELECT (EXISTS (SELECT 1 FROM notadecredito WHERE id_prestacion = r.kept_id)
                                     OR EXISTS (SELECT 1 FROM notadedebito WHERE id_prestacion = r.kept_id))
                                INTO v_kept_has_audit;

                                IF v_discard_has_audit AND v_kept_has_audit THEN
                                    -- Evitar pérdida de auditoría conflictiva en ambas filas
                                    CONTINUE;
                                END IF;

                                IF v_discard_has_audit AND NOT v_kept_has_audit THEN
                                    UPDATE notadecredito SET id_prestacion = r.kept_id WHERE id_prestacion = r.id;
                                    UPDATE notadedebito SET id_prestacion = r.kept_id WHERE id_prestacion = r.id;
                                END IF;

                                IF to_regclass('public.amb_liquidado_manual') IS NOT NULL THEN
                                    IF EXISTS (SELECT 1 FROM amb_liquidado_manual WHERE id_amb_liquidado = r.id)
                                       AND NOT EXISTS (SELECT 1 FROM amb_liquidado_manual WHERE id_amb_liquidado = r.kept_id) THEN
                                        UPDATE amb_liquidado_manual SET id_amb_liquidado = r.kept_id WHERE id_amb_liquidado = r.id;
                                    ELSE
                                        DELETE FROM amb_liquidado_manual WHERE id_amb_liquidado = r.id;
                                    END IF;
                                END IF;

                                INSERT INTO amb_liquidado_backup_dedup (
                                    motivo, id_original, id_conservado, idregistro, tiporegistro, idcabecera,
                                    fecha, paciente, codigo, descripcion, total_neto, iva, total, datos_json
                                )
                                SELECT
                                    'DEDUP_MISMA_FACTURA', al.id, r.kept_id, al.idregistro, al.tiporegistro, al.idcabecera,
                                    al.fecha, al.paciente, al.codigo, al.descripcion, al.total_neto, al.iva, al.total, to_jsonb(al)
                                FROM amb_liquidado al
                                WHERE al.id = r.id;

                                DELETE FROM amb_liquidado WHERE id = r.id;
                                v_eliminados := v_eliminados + 1;
                            END LOOP;
                        END $$;
                    """);
                } catch (Exception e) {
                    log.warn("Aviso en deduplicación segura de amb_liquidado: {}", e.getMessage());
                }

                try {
                    jdbcTemplate.execute("DROP INDEX IF EXISTS idx_amb_liquidado_idregistro");
                    jdbcTemplate.execute("DROP INDEX IF EXISTS uq_amb_liquidado_idregistro");
                    jdbcTemplate.execute("DROP INDEX IF EXISTS uq_amb_liquidado_idreg_tipo");
                    jdbcTemplate.execute(
                            "CREATE UNIQUE INDEX IF NOT EXISTS uq_amb_liquidado_idreg_tipo_cab ON amb_liquidado (idregistro, COALESCE(tiporegistro, ''), COALESCE(idcabecera, -1))");
                } catch (Exception e) {
                    log.warn("Aviso al verificar/crear índice UNIQUE uq_amb_liquidado_idreg_tipo_cab: {}", e.getMessage());
                }
            }

            // Deduplicación en cabecera: elimina registros repetidos (mismo tipo, letra, ptovta, numero)
            // re-enlazando cualquier comprobante hijo hacia el comprobante principal conservado.
            try {
                jdbcTemplate.execute(
                        """
                                    DO $$
                                    DECLARE
                                        r RECORD;
                                    BEGIN
                                        FOR r IN (
                                            WITH dup AS (
                                                SELECT UPPER(TRIM(tipo)) as t, UPPER(TRIM(letra)) as l, ptovta as p, numero as n
                                                FROM cabecera
                                                WHERE tipo IS NOT NULL AND letra IS NOT NULL AND ptovta IS NOT NULL AND numero IS NOT NULL
                                                  AND UPPER(TRIM(tipo)) NOT IN ('RC', 'REC', 'RCA', 'RCB', 'OP')
                                                GROUP BY UPPER(TRIM(tipo)), UPPER(TRIM(letra)), ptovta, numero
                                                HAVING COUNT(*) > 1
                                            ),
                                            ranked AS (
                                                SELECT c.id,
                                                       FIRST_VALUE(c.id) OVER (
                                                           PARTITION BY UPPER(TRIM(c.tipo)), UPPER(TRIM(c.letra)), c.ptovta, c.numero
                                                           ORDER BY
                                                               CASE WHEN hijos.cnt > 0 THEN 1 ELSE 2 END ASC,
                                                               CASE WHEN c.asociadogrupo IS NOT NULL AND c.asociadogrupo > 0 THEN 1 ELSE 2 END ASC,
                                                               c.id DESC
                                                       ) AS kept_id
                                                FROM cabecera c
                                                JOIN dup ON UPPER(TRIM(c.tipo)) = dup.t
                                                        AND UPPER(TRIM(c.letra)) = dup.l
                                                        AND c.ptovta = dup.p
                                                        AND c.numero = dup.n
                                                LEFT JOIN LATERAL (
                                                    SELECT COUNT(*) as cnt FROM cabecera ch WHERE ch.asociado = c.id
                                                ) hijos ON TRUE
                                            )
                                            SELECT id, kept_id FROM ranked WHERE id <> kept_id
                                        ) LOOP
                                            UPDATE cabecera SET asociado = r.kept_id WHERE asociado = r.id;
                                            UPDATE notadecredito SET idcabecera = r.kept_id WHERE idcabecera = r.id;
                                            UPDATE notadedebito SET idcabecera = r.kept_id WHERE idcabecera = r.id;
                                            IF to_regclass('public.nc_ajustedeiva') IS NOT NULL THEN
                                                UPDATE nc_ajustedeiva SET idcabecera = r.kept_id WHERE idcabecera = r.id;
                                            END IF;
                                            IF to_regclass('public.nd_ajustedeiva') IS NOT NULL THEN
                                                UPDATE nd_ajustedeiva SET idcabecera = r.kept_id WHERE idcabecera = r.id;
                                            END IF;
                                            IF to_regclass('public.amb_liquidado') IS NOT NULL THEN
                                                -- Evitar colisión en uq_amb_liquidado_idreg_tipo_cab si r.id y r.kept_id ya tienen el mismo (idregistro, tiporegistro)
                                                IF to_regclass('public.amb_liquidado_backup_dedup') IS NOT NULL THEN
                                                    INSERT INTO amb_liquidado_backup_dedup (
                                                        motivo, id_original, id_conservado, idregistro, tiporegistro, idcabecera,
                                                        fecha, paciente, codigo, descripcion, total_neto, iva, total, datos_json
                                                    )
                                                    SELECT
                                                        'DEDUP_CABECERA_CONSOLIDADA', al_old.id, al_kept.id, al_old.idregistro, al_old.tiporegistro, al_old.idcabecera,
                                                        al_old.fecha, al_old.paciente, al_old.codigo, al_old.descripcion, al_old.total_neto, al_old.iva, al_old.total, to_jsonb(al_old)
                                                    FROM amb_liquidado al_old
                                                    JOIN amb_liquidado al_kept
                                                      ON al_kept.idcabecera = r.kept_id
                                                     AND al_kept.idregistro = al_old.idregistro
                                                     AND COALESCE(al_kept.tiporegistro, '') = COALESCE(al_old.tiporegistro, '')
                                                    WHERE al_old.idcabecera = r.id
                                                      AND al_old.idregistro IS NOT NULL;
                                                END IF;
                                                UPDATE notadecredito nc
                                                SET id_prestacion = al_kept.id
                                                FROM amb_liquidado al_old
                                                JOIN amb_liquidado al_kept
                                                  ON al_kept.idcabecera = r.kept_id
                                                 AND al_kept.idregistro = al_old.idregistro
                                                 AND COALESCE(al_kept.tiporegistro, '') = COALESCE(al_old.tiporegistro, '')
                                                WHERE nc.id_prestacion = al_old.id
                                                  AND al_old.idcabecera = r.id
                                                  AND al_old.idregistro IS NOT NULL
                                                  AND NOT EXISTS (SELECT 1 FROM notadecredito nc2 WHERE nc2.id_prestacion = al_kept.id);
                                                UPDATE notadedebito nd
                                                SET id_prestacion = al_kept.id
                                                FROM amb_liquidado al_old
                                                JOIN amb_liquidado al_kept
                                                  ON al_kept.idcabecera = r.kept_id
                                                 AND al_kept.idregistro = al_old.idregistro
                                                 AND COALESCE(al_kept.tiporegistro, '') = COALESCE(al_old.tiporegistro, '')
                                                WHERE nd.id_prestacion = al_old.id
                                                  AND al_old.idcabecera = r.id
                                                  AND al_old.idregistro IS NOT NULL
                                                  AND NOT EXISTS (SELECT 1 FROM notadedebito nd2 WHERE nd2.id_prestacion = al_kept.id);
                                                DELETE FROM amb_liquidado al_old
                                                USING amb_liquidado al_kept
                                                WHERE al_old.idcabecera = r.id
                                                  AND al_old.idregistro IS NOT NULL
                                                  AND al_kept.idcabecera = r.kept_id
                                                  AND al_kept.idregistro = al_old.idregistro
                                                  AND COALESCE(al_kept.tiporegistro, '') = COALESCE(al_old.tiporegistro, '');
                                                UPDATE amb_liquidado SET idcabecera = r.kept_id WHERE idcabecera = r.id;
                                            END IF;
                                            IF to_regclass('public.concepto') IS NOT NULL THEN
                                                UPDATE concepto SET idcabecera = r.kept_id WHERE idcabecera = r.id;
                                            END IF;
                                            IF to_regclass('public.comprobantes_anulados') IS NOT NULL THEN
                                                UPDATE comprobantes_anulados SET idcabecera = r.kept_id WHERE idcabecera = r.id;
                                            END IF;
                                            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notadecredito' AND column_name='idcabecera_factura_destino') THEN
                                                UPDATE notadecredito SET idcabecera_factura_destino = r.kept_id WHERE idcabecera_factura_destino = r.id;
                                            END IF;
                                            IF to_regclass('public.facturas_periodos_corregidos') IS NOT NULL THEN
                                                DELETE FROM facturas_periodos_corregidos WHERE id_cabecera = r.id AND EXISTS (SELECT 1 FROM facturas_periodos_corregidos WHERE id_cabecera = r.kept_id);
                                                UPDATE facturas_periodos_corregidos SET id_cabecera = r.kept_id WHERE id_cabecera = r.id;
                                            END IF;
                                            IF to_regclass('public.facturas_anuladas_manual') IS NOT NULL THEN
                                                DELETE FROM facturas_anuladas_manual WHERE id_cabecera = r.id AND EXISTS (SELECT 1 FROM facturas_anuladas_manual WHERE id_cabecera = r.kept_id);
                                                UPDATE facturas_anuladas_manual SET id_cabecera = r.kept_id WHERE id_cabecera = r.id;
                                            END IF;
                                            DELETE FROM cabecera WHERE id = r.id;
                                        END LOOP;
                                    END $$;
                                """);
                log.info(
                        "Migración automática aplicada: deduplicación y consolidación de comprobantes repetidos en cabecera completada.");
            } catch (Exception e) {
                log.warn("Aviso en deduplicación de cabecera: {}", e.getMessage());
            }

            try {
                int recibosActualizados = jdbcTemplate.update("""
                            UPDATE cabecera
                            SET periodo = DATE_TRUNC('month', fecha)::date
                            WHERE UPPER(TRIM(tipo)) IN ('RC', 'RCA', 'RCB', 'REC', 'OP')
                              AND fecha IS NOT NULL
                              AND (periodo IS NULL OR periodo <> DATE_TRUNC('month', fecha)::date)
                        """);
                if (recibosActualizados > 0) {
                    log.info(
                            "Migración automática aplicada: asignado período correspondiente a {} comprobantes de cobranza/recibos según su fecha.",
                            recibosActualizados);
                }
            } catch (Exception e) {
                log.debug("Aviso migración período en recibos de cabecera: {}", e.getMessage());
            }

            try {
                Integer recibosSinNumero = jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM cabecera WHERE UPPER(TRIM(tipo)) IN ('RC', 'REC', 'RCA', 'RCB', 'OP') AND numero IS NULL",
                        Integer.class);

                if (recibosSinNumero != null && recibosSinNumero > 0) {
                    log.info(
                            "Detectados {} comprobantes de cobranza/recibos sin número en cabecera. Iniciando corrección...",
                            recibosSinNumero);
                    int actualizados = 0;
                    try {
                        actualizados = jdbcTemplate
                                .update("""
                                            UPDATE cabecera cab
                                            SET numero = gest.numero_recibo_int,
                                                comprobante = COALESCE(gest.numero_recibo_str, gest.numero_recibo_int::text)
                                            FROM (
                                                SELECT *
                                                FROM dblink(
                                                    'host=172.16.15.41 port=9090 dbname=gestion user=yanina password=yanina**333-',
                                                    $gestion$
                                                    SELECT DISTINCT ON (a.idgrupocomp)
                                                        a.idgrupocomp::bigint AS idgrupocomp,
                                                        CASE
                                                            WHEN TRIM(c.numero) ~ '^[0-9]+$' THEN TRIM(c.numero)::integer
                                                            WHEN TRIM(c.num8) ~ '^[0-9]+$' THEN TRIM(c.num8)::integer
                                                            ELSE NULL
                                                        END AS numero_recibo_int,
                                                        TRIM(c.numero)::text AS numero_recibo_str
                                                    FROM cct_comprobantes_asignacion a
                                                    JOIN cct_comprobantes c ON a.idcomprobante = c.idcomprobante
                                                    JOIN cct_comprobantes_tipo t ON c.idtipocomp = t.idtipocomp
                                                    WHERE UPPER(TRIM(t.abreviatura)) IN ('RC', 'REC', 'RCA', 'RCB', 'OP')
                                                      AND t.idtipo = 1
                                                      AND ((c.numero IS NOT NULL AND TRIM(c.numero) ~ '^[0-9]+$')
                                                           OR (c.num8 IS NOT NULL AND TRIM(c.num8) ~ '^[0-9]+$'))
                                                    ORDER BY a.idgrupocomp, c.idcomprobante DESC
                                                    $gestion$
                                                ) AS g(idgrupocomp bigint, numero_recibo_int integer, numero_recibo_str text)
                                            ) AS gest
                                            WHERE COALESCE(cab.asociadogrupo, cab.grupo) = gest.idgrupocomp
                                              AND UPPER(TRIM(cab.tipo)) IN ('RC', 'REC', 'RCA', 'RCB', 'OP')
                                              AND cab.numero IS NULL
                                              AND gest.numero_recibo_int IS NOT NULL
                                        """);
                        if (actualizados > 0) {
                            log.info(
                                    "Migración automática aplicada vía dblink: {} números y comprobantes de recibos actualizados.",
                                    actualizados);
                        }
                    } catch (Exception exDblink) {
                        log.warn(
                                "No se pudo ejecutar la actualización vía dblink ({}). Intentando vía conexión directa con Gestión...",
                                exDblink.getMessage());
                        if (gestionJdbcTemplate != null) {
                            List<Map<String, Object>> recibosGestion = gestionJdbcTemplate.queryForList("""
                                        SELECT DISTINCT ON (a.idgrupocomp)
                                            a.idgrupocomp,
                                            CASE
                                                WHEN TRIM(c.numero) ~ '^[0-9]+$' THEN TRIM(c.numero)::integer
                                                WHEN TRIM(c.num8) ~ '^[0-9]+$' THEN TRIM(c.num8)::integer
                                                ELSE NULL
                                            END AS numero_recibo_int,
                                            TRIM(c.numero) AS numero_recibo_str
                                        FROM cct_comprobantes_asignacion a
                                        JOIN cct_comprobantes c ON a.idcomprobante = c.idcomprobante
                                        JOIN cct_comprobantes_tipo t ON c.idtipocomp = t.idtipocomp
                                        WHERE UPPER(TRIM(t.abreviatura)) IN ('RC', 'REC', 'RCA', 'RCB', 'OP')
                                          AND t.idtipo = 1
                                          AND ((c.numero IS NOT NULL AND TRIM(c.numero) ~ '^[0-9]+$')
                                               OR (c.num8 IS NOT NULL AND TRIM(c.num8) ~ '^[0-9]+$'))
                                        ORDER BY a.idgrupocomp, c.idcomprobante DESC
                                    """, Collections.emptyMap());

                            List<Object[]> batchParams = new ArrayList<>();
                            for (Map<String, Object> rg : recibosGestion) {
                                Number grp = (Number) rg.get("idgrupocomp");
                                Number numInt = (Number) rg.get("numero_recibo_int");
                                String numStr = (String) rg.get("numero_recibo_str");
                                if (grp != null && numInt != null) {
                                    String comp = (numStr != null && !numStr.trim().isEmpty()) ? numStr.trim()
                                            : String.valueOf(numInt.intValue());
                                    batchParams.add(
                                            new Object[] { numInt.intValue(), comp, grp.longValue(), grp.longValue() });
                                }
                            }

                            if (!batchParams.isEmpty()) {
                                int[] res = jdbcTemplate.batchUpdate("""
                                            UPDATE cabecera
                                            SET numero = ?, comprobante = ?
                                            WHERE (asociadogrupo = ? OR (asociadogrupo IS NULL AND grupo = ?))
                                              AND UPPER(TRIM(tipo)) IN ('RC', 'REC', 'RCA', 'RCB', 'OP')
                                              AND numero IS NULL
                                        """, batchParams);
                                int total = 0;
                                for (int r : res) {
                                    if (r > 0)
                                        total += r;
                                }
                                log.info(
                                        "Migración automática aplicada vía JDBC directo: {} números de recibos actualizados.",
                                        total);
                            }
                        }
                    }
                }
            } catch (Exception e) {
                log.debug("Aviso migración números de recibos: {}", e.getMessage());
            }

            try {
                int comprobanteRcActualizados = jdbcTemplate.update("""
                            UPDATE cabecera
                            SET comprobante = numero::text
                            WHERE UPPER(TRIM(tipo)) IN ('RC', 'REC', 'RCA', 'RCB', 'OP')
                              AND comprobante IS NULL
                              AND numero IS NOT NULL
                        """);
                if (comprobanteRcActualizados > 0) {
                    log.info("Migración automática aplicada: asignado comprobante a {} recibos con comprobante nulo.",
                            comprobanteRcActualizados);
                }
            } catch (Exception e) {
                log.debug("Aviso migración comprobante en recibos: {}", e.getMessage());
            }

            try {
                int comprobantesSinTexto = jdbcTemplate.update("""
                            UPDATE cabecera
                            SET comprobante = UPPER(TRIM(tipo)) || ' ' || UPPER(TRIM(letra)) || LPAD(ptovta::text, 4, '0') || '-' || LPAD(numero::text, 8, '0')
                            WHERE comprobante IS NULL
                              AND tipo IS NOT NULL AND letra IS NOT NULL AND ptovta IS NOT NULL AND numero IS NOT NULL
                              AND UPPER(TRIM(tipo)) NOT IN ('RC', 'REC', 'RCA', 'RCB', 'OP')
                        """);
                if (comprobantesSinTexto > 0) {
                    log.info("Migración automática aplicada: calculado comprobante para {} comprobantes con comprobante nulo.",
                            comprobantesSinTexto);
                }
            } catch (Exception e) {
                log.debug("Aviso migración comprobante general calculado: {}", e.getMessage());
            }

            try {
                int periodosReparados = jdbcTemplate.update("""
                            UPDATE cabecera
                            SET periodo = DATE_TRUNC('month', fecha)::date
                            WHERE fecha IS NOT NULL
                              AND periodo IS NULL
                        """);
                if (periodosReparados > 0) {
                    log.info(
                            "Migración automática aplicada: asignado período correspondiente a {} comprobantes con período nulo según su fecha.",
                            periodosReparados);
                }
            } catch (Exception e) {
                log.debug("Aviso migración período nulo general en cabecera: {}", e.getMessage());
            }

            try {
                int ndSincronizadas = jdbcTemplate
                        .update("""
                                    UPDATE cabecera c_nd
                                    SET asociadogrupo = COALESCE(NULLIF(c_nc.asociadogrupo, 0), NULLIF(c_nc.grupo, 0), NULLIF(c_nc.asociado, 0), c_nc.id),
                                        asociado = COALESCE(c_nd.asociado, c_nc.id),
                                        grupo = COALESCE(NULLIF(c_nd.grupo, 0), NULLIF(c_nc.grupo, 0), c_nc.asociadogrupo)
                                    FROM notadedebito nd
                                    JOIN notadecredito nc ON nd.id_notadecredito = nc.id
                                    JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
                                    WHERE nd.idcabecera = c_nd.id
                                      AND (c_nd.asociadogrupo IS NULL OR c_nd.asociadogrupo = 0)
                                      AND (c_nd.fecha IS NULL OR c_nc.fecha IS NULL OR c_nd.fecha >= c_nc.fecha - INTERVAL '30 days')
                                """);
                if (ndSincronizadas > 0) {
                    log.info(
                            "Migración automática aplicada: sincronizado asociadogrupo en {} cabeceras de ND con sus respectivas NC padre.",
                            ndSincronizadas);
                }
            } catch (Exception e) {
                log.debug("Aviso migración sincronización asociadogrupo ND: {}", e.getMessage());
            }

            try {
                jdbcTemplate.update("""
                            UPDATE nc_ajustedeiva n
                            SET idcabecera = c.id
                            FROM cabecera c
                            WHERE n.idcabecera IS NULL
                              AND UPPER(c.letra) = UPPER(n.letra_nc)
                              AND c.ptovta = n.ptovta_nc
                              AND c.numero = n.numero_nc
                              AND UPPER(TRIM(c.tipo)) IN ('NC', 'NCE', 'NCA', 'NCB')
                        """);
            } catch (Exception e) {
                log.debug("Aviso vinculación idcabecera en nc_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.update("""
                            UPDATE nd_ajustedeiva n
                            SET idcabecera = c.id
                            FROM cabecera c
                            WHERE n.idcabecera IS NULL
                              AND UPPER(c.letra) = UPPER(n.letra_nd)
                              AND c.ptovta = n.ptovta_nd
                              AND c.numero = n.numero_nd
                              AND UPPER(TRIM(c.tipo)) IN ('ND', 'NDE', 'NDA', 'NDB')
                        """);
            } catch (Exception e) {
                log.debug("Aviso vinculación idcabecera en nd_ajustedeiva: {}", e.getMessage());
            }

            try {
                int ncSincronizadas = jdbcTemplate
                        .update("""
                                    UPDATE nc_ajustedeiva n
                                    SET letra_nc = COALESCE(n.letra_nc, c.letra),
                                        ptovta_nc = COALESCE(n.ptovta_nc, c.ptovta),
                                        tipo_nc = COALESCE(n.tipo_nc, c.tipo),
                                        numero_nc = COALESCE(n.numero_nc, c.numero)
                                    FROM cabecera c
                                    WHERE n.idcabecera = c.id
                                      AND (n.letra_nc IS NULL OR n.ptovta_nc IS NULL OR n.tipo_nc IS NULL OR n.numero_nc IS NULL)
                                """);
                if (ncSincronizadas > 0) {
                    log.info(
                            "Migración automática aplicada: sincronizados datos de NC en {} registros de nc_ajustedeiva.",
                            ncSincronizadas);
                }
            } catch (Exception e) {
                log.debug("Aviso sincronización datos nc en nc_ajustedeiva: {}", e.getMessage());
            }

            try {
                int ndSincronizadasAjuste = jdbcTemplate
                        .update("""
                                    UPDATE nd_ajustedeiva n
                                    SET letra_nd = COALESCE(n.letra_nd, c.letra),
                                        ptovta_nd = COALESCE(n.ptovta_nd, c.ptovta),
                                        tipo_nd = COALESCE(n.tipo_nd, c.tipo),
                                        numero_nd = COALESCE(n.numero_nd, c.numero)
                                    FROM cabecera c
                                    WHERE n.idcabecera = c.id
                                      AND (n.letra_nd IS NULL OR n.ptovta_nd IS NULL OR n.tipo_nd IS NULL OR n.numero_nd IS NULL)
                                """);
                if (ndSincronizadasAjuste > 0) {
                    log.info(
                            "Migración automática aplicada: sincronizados datos de ND en {} registros de nd_ajustedeiva.",
                            ndSincronizadasAjuste);
                }
            } catch (Exception e) {
                log.debug("Aviso sincronización datos nd en nd_ajustedeiva: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                            DO $$
                            BEGIN
                                IF EXISTS (
                                    SELECT 1 FROM information_schema.columns 
                                    WHERE table_name = 'amb_liquidado' 
                                      AND column_name = 'grupomodulo' 
                                      AND data_type = 'character varying'
                                ) THEN
                                    UPDATE amb_liquidado SET modulo = NULL WHERE modulo IS NOT NULL AND modulo !~ '^[0-9]+$';
                                    UPDATE amb_liquidado SET grupomodulo = NULL WHERE grupomodulo IS NOT NULL AND grupomodulo !~ '^[0-9]+$';

                                    ALTER TABLE amb_liquidado 
                                      ALTER COLUMN modulo TYPE bigint USING NULLIF(TRIM(modulo), '')::bigint,
                                      ALTER COLUMN grupomodulo TYPE bigint USING NULLIF(TRIM(grupomodulo), '')::bigint;
                                END IF;
                            END $$;
                        """);
                log.info("Migración automática aplicada: columnas modulo y grupomodulo verificadas/convertidas a BIGINT en amb_liquidado.");
            } catch (Exception e) {
                log.warn("Aviso migración modulo/grupomodulo en amb_liquidado: {}", e.getMessage());
            }

            try {
                jdbcTemplate.update("""
                            UPDATE notadecredito nc
                            SET idcabecera_factura_destino = c_nc.asociado
                            FROM cabecera c_nc
                            WHERE nc.idcabecera = c_nc.id
                              AND nc.idcabecera_factura_destino IS NULL
                              AND c_nc.asociado IS NOT NULL
                              AND c_nc.asociado > 0
                        """);
            } catch (Exception e) {
                log.debug("Aviso migración notadecredito.idcabecera_factura_destino: {}", e.getMessage());
            }

            try {
                // Saneamiento de coberturas_alias: excluir SISTEMAS PP (idpersona 259/10001583) y médicos/proveedores
                jdbcTemplate.execute("""
                    DELETE FROM coberturas_alias
                    WHERE codigo_cobertura IN ('1', '259', '10001583', '002014', '002016', '002018', '800', '1186', '1193', '1969', '2029')
                       OR UPPER(TRIM(nombre_original)) LIKE '%SISTEMAS PP%'
                       OR UPPER(TRIM(nombre_mostrar)) LIKE '%SISTEMAS PP%'
                """);
            } catch (Exception e) {
                log.debug("Aviso saneamiento coberturas_alias: {}", e.getMessage());
            }

            try {
                Integer cantPrestaciones = jdbcTemplate.queryForObject(
                        "SELECT count(*) FROM prestaciones_consideracion", Integer.class);
                if (cantPrestaciones != null && cantPrestaciones == 0) {
                    log.info("Sincronizando prestaciones_consideracion inicial desde cob_prestaciones (Gestión)...");
                    try {
                        jdbcTemplate.execute("CREATE EXTENSION IF NOT EXISTS dblink");
                        jdbcTemplate.execute("""
                            CREATE TEMP TABLE IF NOT EXISTS temp_cob_prestaciones_mig (
                                codigo VARCHAR(50) PRIMARY KEY,
                                descripcion VARCHAR(255)
                            ) ON COMMIT DROP;

                            INSERT INTO temp_cob_prestaciones_mig (codigo, descripcion)
                            SELECT DISTINCT ON (TRIM(codigo))
                                TRIM(codigo) AS codigo,
                                TRIM(COALESCE(descripcion, '')) AS descripcion
                            FROM dblink(
                                'host=172.16.15.41 port=9090 dbname=gestion user=yanina password=yanina**333-',
                                $gestion$
                                    SELECT codigo, descripcion, idprestacion
                                    FROM cob_prestaciones
                                    WHERE codigo IS NOT NULL AND TRIM(codigo) <> ''
                                    ORDER BY TRIM(codigo), idprestacion DESC
                                $gestion$
                            ) AS cp(codigo VARCHAR, descripcion VARCHAR, idprestacion INT);

                            DELETE FROM prestaciones_consideracion
                            WHERE estado = 'Considerar'
                              AND estado_ambulatorio = 'Considerar'
                              AND estado_internado = 'Considerar'
                              AND codigo NOT IN (SELECT codigo FROM temp_cob_prestaciones_mig);

                            INSERT INTO prestaciones_consideracion (codigo, descripcion, estado, estado_ambulatorio, estado_internado)
                            SELECT codigo, descripcion, 'Considerar', 'Considerar', 'Considerar'
                            FROM temp_cob_prestaciones_mig
                            ON CONFLICT (codigo) DO UPDATE
                            SET descripcion = EXCLUDED.descripcion;
                        """);
                        log.info("Sincronización de prestaciones_consideracion desde cob_prestaciones finalizada exitosamente vía dblink.");
                    } catch (Exception exDblink) {
                        log.warn("No se pudo sincronizar vía dblink ({}), intentando vía gestionJdbcTemplate...", exDblink.getMessage());
                        if (gestionJdbcTemplate != null) {
                            List<Map<String, Object>> filasGestion = gestionJdbcTemplate.queryForList("""
                                SELECT DISTINCT ON (TRIM(codigo))
                                    TRIM(codigo) AS codigo,
                                    TRIM(COALESCE(descripcion, '')) AS descripcion
                                FROM cob_prestaciones
                                WHERE codigo IS NOT NULL AND TRIM(codigo) <> ''
                                ORDER BY TRIM(codigo), idprestacion DESC
                            """, Collections.emptyMap());

                            if (!filasGestion.isEmpty()) {
                                List<Object[]> batch = new ArrayList<>();
                                for (Map<String, Object> row : filasGestion) {
                                    String c = (String) row.get("codigo");
                                    String d = (String) row.get("descripcion");
                                    if (c != null && !c.isBlank()) {
                                        batch.add(new Object[] { c, d });
                                    }
                                }

                                jdbcTemplate.batchUpdate("""
                                    INSERT INTO prestaciones_consideracion (codigo, descripcion, estado, estado_ambulatorio, estado_internado)
                                    VALUES (?, ?, 'Considerar', 'Considerar', 'Considerar')
                                    ON CONFLICT (codigo) DO UPDATE
                                    SET descripcion = EXCLUDED.descripcion
                                """, batch);

                                log.info("Sincronización de prestaciones_consideracion vía gestionJdbcTemplate completada: {} filas.", batch.size());
                            }
                        }
                    }
                }
            } catch (Exception e) {
                log.debug("Aviso migración prestaciones_consideracion: {}", e.getMessage());
            }

            // =========================================================================
            // MIGRACIÓN: Backfill y propagación de tiporegistro (Ambulatorios / Internados)
            // =========================================================================
            try {
                Integer facturasSinTipo = jdbcTemplate.queryForObject("""
                    SELECT count(*) FROM cabecera
                    WHERE UPPER(TRIM(tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                      AND tiporegistro IS NULL
                """, Integer.class);

                if (facturasSinTipo != null && facturasSinTipo > 0) {
                    log.info("Iniciando migración de tiporegistro: se detectaron {} facturas sin tiporegistro...", facturasSinTipo);

                    // 1. Población desde prestaciones locales en amb_liquidado
                    try {
                        int desdeAmb = jdbcTemplate.update("""
                            UPDATE cabecera c
                            SET tiporegistro = sub.tiporegistro
                            FROM (
                                SELECT idcabecera, tiporegistro
                                FROM (
                                    SELECT idcabecera, tiporegistro,
                                           ROW_NUMBER() OVER(PARTITION BY idcabecera ORDER BY COUNT(*) DESC) as rn
                                    FROM amb_liquidado
                                    WHERE idcabecera IS NOT NULL AND tiporegistro IN ('Ambulatorios', 'Internados')
                                    GROUP BY idcabecera, tiporegistro
                                ) t
                                WHERE t.rn = 1
                            ) sub
                            WHERE c.id = sub.idcabecera
                              AND c.tiporegistro IS NULL
                        """);
                        if (desdeAmb > 0) {
                            log.info("Migración tiporegistro: {} cabeceras actualizadas desde amb_liquidado local.", desdeAmb);
                        }
                    } catch (Exception exAmb) {
                        log.warn("Aviso migración tiporegistro desde amb_liquidado: {}", exAmb.getMessage());
                    }

                    // 2. Población desde cob_liquidaciones en Gestión (vía dblink o consulta directa)
                    boolean completadoDblink = false;
                    try {
                        int desdeGestion = jdbcTemplate.update("""
                            UPDATE cabecera c
                            SET tiporegistro = CASE 
                                WHEN UPPER(TRIM(g.ambint)) = 'I' THEN 'Internados'
                                WHEN UPPER(TRIM(g.ambint)) = 'A' THEN 'Ambulatorios'
                                ELSE NULL
                            END
                            FROM (
                                SELECT DISTINCT ON (letra, num4, num8) letra, num4, num8, ambint
                                FROM dblink('host=172.16.15.41 port=9090 dbname=gestion user=yanina password=yanina**333-',
                                            'SELECT letra, num4, num8, ambint, idliquidacion FROM cob_liquidaciones WHERE ambint IN (''A'', ''I'') ORDER BY letra, num4, num8, idliquidacion DESC')
                                    AS t(letra varchar, num4 varchar, num8 varchar, ambint varchar, idliquidacion int)
                            ) g
                            WHERE c.letra = g.letra
                              AND LPAD(c.ptovta::text, 4, '0') = g.num4
                              AND LPAD(c.numero::text, 8, '0') = g.num8
                              AND UPPER(TRIM(c.tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                              AND c.tiporegistro IS NULL
                        """);
                        completadoDblink = true;
                        log.info("Migración tiporegistro vía dblink: {} facturas actualizadas desde cob_liquidaciones.", desdeGestion);
                    } catch (Exception exDblink) {
                        log.warn("No se pudo ejecutar actualización de tiporegistro vía dblink ({}). Intentando vía gestiónJdbcTemplate...", exDblink.getMessage());
                    }

                    if (!completadoDblink && gestionJdbcTemplate != null) {
                        try {
                            List<Map<String, Object>> liqs = gestionJdbcTemplate.queryForList("""
                                SELECT DISTINCT ON (letra, num4, num8)
                                    letra, num4, num8, ambint
                                FROM cob_liquidaciones
                                WHERE ambint IN ('A', 'I')
                                ORDER BY letra, num4, num8, idliquidacion DESC
                            """, Collections.emptyMap());

                            List<Object[]> batchParams = new ArrayList<>(liqs.size());
                            for (Map<String, Object> row : liqs) {
                                String letra = (String) row.get("letra");
                                String num4Str = (String) row.get("num4");
                                String num8Str = (String) row.get("num8");
                                String ambint = (String) row.get("ambint");
                                if (letra != null && num4Str != null && num8Str != null && ambint != null) {
                                    try {
                                        int p = Integer.parseInt(num4Str.trim());
                                        int n = Integer.parseInt(num8Str.trim());
                                        String tr = "I".equalsIgnoreCase(ambint.trim()) ? "Internados" : "Ambulatorios";
                                        batchParams.add(new Object[] { tr, letra.trim().toUpperCase(), p, n });
                                    } catch (NumberFormatException ignored) {}
                                }
                            }

                            if (!batchParams.isEmpty()) {
                                int batchSize = 2000;
                                int totalActualizados = 0;
                                for (int i = 0; i < batchParams.size(); i += batchSize) {
                                    List<Object[]> sub = batchParams.subList(i, Math.min(i + batchSize, batchParams.size()));
                                    int[] res = jdbcTemplate.batchUpdate("""
                                        UPDATE cabecera
                                        SET tiporegistro = ?
                                        WHERE UPPER(TRIM(letra)) = ?
                                          AND ptovta = ?
                                          AND numero = ?
                                          AND UPPER(TRIM(tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                                          AND tiporegistro IS NULL
                                    """, sub);
                                    for (int r : res) {
                                        if (r > 0) totalActualizados += r;
                                    }
                                }
                                log.info("Migración tiporegistro vía JDBC directo: {} facturas actualizadas desde Gestión.", totalActualizados);
                            }
                        } catch (Exception exDirect) {
                            log.error("Error al migrar tiporegistro vía JDBC directo: {}", exDirect.getMessage(), exDirect);
                        }
                    }

                    // 3. Propagación de tiporegistro a documentos hijos (asociado directo, asociadogrupo, grupo)
                    int propAsociado = jdbcTemplate.update("""
                        UPDATE cabecera c_hijo
                        SET tiporegistro = c_padre.tiporegistro
                        FROM cabecera c_padre
                        WHERE c_hijo.asociado = c_padre.id
                          AND c_padre.tiporegistro IS NOT NULL
                          AND c_hijo.tiporegistro IS NULL
                    """);

                    int propGrupo = jdbcTemplate.update("""
                        UPDATE cabecera c_hijo
                        SET tiporegistro = c_fac.tiporegistro
                        FROM cabecera c_fac
                        WHERE c_hijo.asociadogrupo = c_fac.asociadogrupo
                          AND c_fac.asociadogrupo IS NOT NULL AND c_fac.asociadogrupo > 0
                          AND UPPER(TRIM(c_fac.tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                          AND c_fac.tiporegistro IS NOT NULL
                          AND c_hijo.tiporegistro IS NULL
                    """);

                    int propLegacy = jdbcTemplate.update("""
                        UPDATE cabecera c_hijo
                        SET tiporegistro = c_fac.tiporegistro
                        FROM cabecera c_fac
                        WHERE c_hijo.grupo = c_fac.grupo
                          AND c_fac.grupo IS NOT NULL AND c_fac.grupo > 0
                          AND UPPER(TRIM(c_fac.tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                          AND c_fac.tiporegistro IS NOT NULL
                          AND c_hijo.tiporegistro IS NULL
                    """);

                    log.info("Migración tiporegistro completada: propagado a {} comprobantes por asociado directo, {} por asociadogrupo y {} por grupo legacy.",
                            propAsociado, propGrupo, propLegacy);
                }
            } catch (Exception e) {
                log.warn("Aviso migración tiporegistro en cabecera: {}", e.getMessage());
            }

            try {
                jdbcTemplate.update("""
                    UPDATE amb_liq_modificaciones_detalle d
                    SET idregistro = al.idregistro
                    FROM amb_liquidado al
                    WHERE d.idregistro IS NULL
                      AND d.id_prestacion = al.id
                      AND al.idregistro IS NOT NULL
                """);
            } catch (Exception e) {
                log.debug("Aviso backfill idregistro en amb_liq_modificaciones_detalle: {}", e.getMessage());
            }

            try {
                // Seed idempotente de equivalencias OMINT (750) verificadas en 750 31-1988.pdf (origen = 'MANUAL')
                String[][] seedOmint = new String[][] {
                    {"1000",   "667001", "ACTO PROFESIONAL BIOQUIMICO (APB)",             "Acto Profesional Bioquimico APB"},
                    {"6171",   "661035", "COLESTEROL HDL(FRAC.ALFA)",                     "COLESTEROL HDL"},
                    {"6172",   "661040", "COLESTEROL LDL(FRAC.BETA)",                     "COLESTEROL LDL"},
                    {"4141",   "661070", "HEMOGLOBINA GLICOSILADA",                       "HEMOGLOBINA GLICOSILADA"},
                    {"1900",   "660938", "VITAMINA B12",                                  "VITAMINA B12"},
                    {"3091",   "661155", "TEST RAPIDO DE EXUDADO DE FAUCES",              "TEST RAPIDO DE FAUCES / ESTREPTOCOCO"},
                    {"1575",   "661005", "DAP TEST",                                      "BETA-HCG GONADOTROFINA CORIONICA CUALITATIVA"},
                    {"1084",   "663620", "FERRITINA",                                     "FERRITINA SERICA"},
                    {"2007",   "663006", "ACIDO FOLICO",                                  "Acido Folico"},
                    {"2033",   "664185", "TROPONINA I",                                   "TROPONINA T SERICA"},
                    {"2011",   "663500", "CROSS LAPS",                                    "CROSS LAP"},
                    {"2065",   "663259", "AC IGA ANTITRANSGLUTAMINASA",                   "Anti Transglutaminasa Iga - IgG"},
                    {"1001",   "661010", "BETA SUBUNIDAD DE GONADOTROFINA CORIONICA",     "BETA-HCG GONADOTROFINA CORIONICA CUANTITATIVA"},
                    {"1444",   "661000", "AG.PROSTATICO ESPECIFICO TOTAL (PSA)",          "AG PROSTATICO"},
                    {"1021",   "661080", "HEPATITIS B, IGG ANTICORE (AC HBC IGG)",        "HEP.B ANTI CORE IgG"},
                    {"1096",   "663695", "HEPATITIS B, AC ANTI HBS (AUSAB)",              "HEP.B ANTIG.SUPERFICIE"},
                    {"2115",   "663305", "APOLIPOPROTEINA A1",                            "APOLIPOPROTEINA A"},
                    {"2116",   "663310", "APOLIPOPROTEINA B",                             "APOLIPOPROTEINA B"},
                    {"1057",   "663915", "INVESTIGACION DE MYCOPLASMA HOMINIS",           "MYCOPLASMA CULTIVO"},
                    {"1058",   "664190", "INVEST. DE UREAPLASMA UREALYTICUM",             "UREAPLASMA CULTIVO"},
                    {"2084",   "664085", "IGF 1 (SOMATOMEDINA C)",                        "SOMATOMEDINA C"},
                    {"2005",   "663165", "AC ANTI GLIADINA, IGA",                         "ANTI GLIADINA IgA"},
                    {"2006",   "663170", "AC.ANTI GLIADINA IGG",                          "ANTI GLIADINA IgG"},
                    {"1795",   "664030", "IGF BP3",                                       "PROTEINA LIGADORA 3 DE IGF1"},
                    {"1138",   "663120", "AC ANTI CELULA PARIETAL GASTRICA",              "ANTI CELULA PARIETAL"},
                    {"1060",   "663140", "ANTI DNA NATIVO",                               "ANTI DNA CUALITATIVO"},
                    {"1118",   "663130", "AC ANTI ANCA",                                  "ANTI CIT.NEUTROFILO ANCA"},
                    {"1006",   "663100", "ANDROSTENODIONA (DELTA 4)",                     "ANDROSTENEDIONA"},
                    {"348801", "903419", "MAMOGRAFIA CON TEC.DE MAGNIFICACION",           "Magnificacion o Alta Resolucion"},
                    {"298806", "902917", "EEG DEL SUEÑO PROLONGADO",                      "E. E. G. PROLONGADO"},
                    {"188885", "902108", "TN PLUS - SCREENING DEL 1º TRIMESTRE",          "Test predictivo en el primer trimestre"},
                    {"260508", "260208", "CENTELLOGRAMA OSEO 1 AREA",                     "CENTELLOGRAMA OSEO (1 AREA)"},
                    {"260509", "260209", "AREAS SUBSIGUIENTES",                           "AREAS SUBSIGUIENTES"}
                };
                int seedInsertadas = 0;
                for (String[] row : seedOmint) {
                    int n = jdbcTemplate.update("""
                        INSERT INTO equivalencia_codigo_prestacion (
                            codigo_cobertura, codigo_interno, codigo_institucion, idespe,
                            descripcion_interna, descripcion_institucion, origen, activo, usuario, fecha_actualizacion
                        )
                        SELECT '750', ?, ?, 0, ?, ?, 'MANUAL', TRUE, 'SEED_OMINT', NOW()
                        WHERE NOT EXISTS (
                            SELECT 1 FROM equivalencia_codigo_prestacion
                            WHERE codigo_cobertura = '750'
                              AND codigo_interno = ?
                              AND codigo_institucion = ?
                              AND idespe = 0
                        )
                    """, row[0], row[1], row[2], row[3], row[0], row[1]);
                    if (n > 0) seedInsertadas += n;
                }
                if (seedInsertadas > 0) {
                    log.info("Migración automática aplicada: seed OMINT insertadas: {}.", seedInsertadas);
                }

                // Seed idempotente de equivalencias Premedic (810) verificadas en 810 31-1978.pdf (origen = 'MANUAL')
                String[][] seedPremedic = new String[][] {
                    {"009999", "660999",   "URGENCIA, RECARGO POR CADA DETERMINACION", "URGENCIA GUARDIA"},
                    {"000005", "660005",   "ACIDO BASE, ESTADO, EQUILIBRIO",           "ACIDO BASE ESTADO EQUILIBRIO"},
                    {"016347", "670001",   "ACTO PROFESIONAL BIOQUIMICO (APB)",        "ACTO PROFESIONAL BIOQUIMICO"},
                    {"170119", "17025001", "PRESUROMETRIA - HOLTER DE PRESION",        "PRESUROMETRIA-HOLTER DE PRESION"}
                };
                int seedPremedicInsertadas = 0;
                for (String[] row : seedPremedic) {
                    int n = jdbcTemplate.update("""
                        INSERT INTO equivalencia_codigo_prestacion (
                            codigo_cobertura, codigo_interno, codigo_institucion, idespe,
                            descripcion_interna, descripcion_institucion, origen, activo, usuario, fecha_actualizacion
                        )
                        SELECT '810', ?, ?, 0, ?, ?, 'MANUAL', TRUE, 'SEED_PREMEDIC', NOW()
                        WHERE NOT EXISTS (
                            SELECT 1 FROM equivalencia_codigo_prestacion
                            WHERE codigo_cobertura = '810'
                              AND codigo_interno = ?
                              AND codigo_institucion = ?
                              AND idespe = 0
                        )
                    """, row[0], row[1], row[2], row[3], row[0], row[1]);
                    if (n > 0) seedPremedicInsertadas += n;
                }
                if (seedPremedicInsertadas > 0) {
                    log.info("Seed Premedic (810) aplicado en equivalencia_codigo_prestacion: {} insertadas.", seedPremedicInsertadas);
                }

                // Sincronización inicial automática desde Gestión (solo PostgreSQL real cuando aún no hay reglas GESTION)
                if (esPostgres && equivalenciaCodigoService != null && gestionJdbcTemplate != null) {
                    Long cantGestion = jdbcTemplate.queryForObject(
                            "SELECT COUNT(*) FROM equivalencia_codigo_prestacion WHERE origen = 'GESTION' AND activo = TRUE",
                            Long.class);
                    if (cantGestion != null && cantGestion == 0L) {
                        var resSync = equivalenciaCodigoService.sincronizarDesdeGestion("MIGRACION_AUTO");
                        log.info("Sincronización inicial de equivalencias desde Gestión ejecutada: {}",
                                resSync != null ? resSync.getMensaje() : "sin resultado");
                    }
                }
            } catch (Exception e) {
                log.warn("Aviso migración equivalencia_codigo_prestacion (datos): {}", e.getMessage());
            }

            log.info("Fase 2 de migraciones (saneamientos y backfills) completada en {} ms.", System.currentTimeMillis() - inicio);
    }
}
