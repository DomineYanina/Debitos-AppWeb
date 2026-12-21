package com.debitos.backend.service;

import com.debitos.backend.config.CacheConfig;
import com.debitos.backend.dto.EquivalenciaCodigoPrestacionDTO;
import com.debitos.backend.dto.EquivalenciaCodigoRequest;
import com.debitos.backend.dto.EstadoEquivalenciasCodigoDTO;
import com.debitos.backend.dto.ResumenSincronizacionEquivalenciasDTO;
import com.debitos.backend.model.EquivalenciaCodigoPrestacion;
import com.debitos.backend.repository.EquivalenciaCodigoPrestacionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Servicio central de equivalencias entre códigos internos de la clínica (NOMENCLADOR CMM)
 * y códigos de las instituciones/financiadores (Opción B extensible).
 *
 * <p>Mantiene un espejo local en la tabla {@code equivalencia_codigo_prestacion} que combina:
 * <ul>
 *   <li>{@code origen = 'GESTION'}: sincronizado desde {@code gestion.nom_conv_relaciones}.</li>
 *   <li>{@code origen = 'MANUAL'}: reglas propias de financiadores que Gestión no almacena
 *       (ej. nomenclador NBU 66.xx.xx de OMINT) o aprendidas por los auditores.</li>
 * </ul>
 * </p>
 */
@Service
@Transactional(readOnly = true)
public class EquivalenciaCodigoPrestacionService {

    private static final Logger log = LoggerFactory.getLogger(EquivalenciaCodigoPrestacionService.class);

    public static final String ORIGEN_GESTION = "GESTION";
    public static final String ORIGEN_MANUAL = "MANUAL";

    private static final Pattern PATTERN_CODIGO_ALFANUM = Pattern.compile("^([A-Z0-9]+)");
    private static final Pattern PATTERN_LEADING_ZEROS = Pattern.compile("^0+");
    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_NON_ALNUM_RUN = Pattern.compile("[^A-Z0-9]+");

    @Autowired
    private EquivalenciaCodigoPrestacionRepository repository;

    @Autowired(required = false)
    private JdbcTemplate debitosJdbcTemplate;

    @Autowired(required = false)
    @Qualifier("gestionJdbcTemplate")
    private NamedParameterJdbcTemplate gestionJdbcTemplate;

    @Autowired(required = false)
    private PlatformTransactionManager transactionManager;

    @Autowired(required = false)
    private CacheManager cacheManager;

    public record EntradaEquivalencia(
            String codigoEquivalenteNorm,
            String codigoEquivalenteRaw,
            int idespe,
            String especialidadNorm,
            String origen
    ) {}

    /**
     * Índice bidireccional inmutable en memoria para una cobertura dada.
     */
    public static final class IndiceEquivalenciasCobertura {
        public static final IndiceEquivalenciasCobertura VACIO =
                new IndiceEquivalenciasCobertura(Collections.emptyMap(), Collections.emptyMap());

        private final Map<String, List<EntradaEquivalencia>> institucionAInterno;
        private final Map<String, List<EntradaEquivalencia>> internoAInstitucion;

        public IndiceEquivalenciasCobertura(
                Map<String, List<EntradaEquivalencia>> institucionAInterno,
                Map<String, List<EntradaEquivalencia>> internoAInstitucion) {
            this.institucionAInterno = institucionAInterno;
            this.internoAInstitucion = internoAInstitucion;
        }

        public boolean estaVacio() {
            return institucionAInterno.isEmpty() && internoAInstitucion.isEmpty();
        }

        /**
         * Devuelve las entradas equivalentes en ambos sentidos (institución -> interno e interno -> institución)
         * para el código indicado (ya sea crudo o normalizado).
         */
        public List<EntradaEquivalencia> buscarEntradas(String codigo) {
            String norm = normalizarCodigo(codigo);
            if (norm.isEmpty()) {
                return Collections.emptyList();
            }
            List<EntradaEquivalencia> desdeInst = institucionAInterno.get(norm);
            List<EntradaEquivalencia> desdeInt = internoAInstitucion.get(norm);
            if ((desdeInst == null || desdeInst.isEmpty()) && (desdeInt == null || desdeInt.isEmpty())) {
                return Collections.emptyList();
            }
            List<EntradaEquivalencia> combinadas = new ArrayList<>();
            if (desdeInst != null) {
                combinadas.addAll(desdeInst);
            }
            if (desdeInt != null) {
                combinadas.addAll(desdeInt);
            }
            return combinadas;
        }

        /**
         * Devuelve el conjunto de códigos normalizados equivalentes al código recibido (excluyendo al propio código).
         */
        public Set<String> obtenerCodigosEquivalentesNorm(String codigo) {
            String norm = normalizarCodigo(codigo);
            if (norm.isEmpty()) {
                return Collections.emptySet();
            }
            List<EntradaEquivalencia> entradas = buscarEntradas(norm);
            if (entradas.isEmpty()) {
                return Collections.emptySet();
            }
            Set<String> res = new LinkedHashSet<>();
            for (EntradaEquivalencia e : entradas) {
                if (!e.codigoEquivalenteNorm().isEmpty() && !e.codigoEquivalenteNorm().equals(norm)) {
                    res.add(e.codigoEquivalenteNorm());
                }
            }
            return res;
        }

        /**
         * Devuelve los códigos equivalentes filtrados por especialidad si existe alguna regla específica
         * que coincida con la especialidad de la prestación (caída a todas las equivalencias si no hay match específico).
         */
        public boolean coincideEspecialidad(String codigoOrigen, String codigoDestino, String especialidadPrestacion) {
            String normOrigen = normalizarCodigo(codigoOrigen);
            String normDestino = normalizarCodigo(codigoDestino);
            String espeNorm = normalizarTexto(especialidadPrestacion);
            if (normOrigen.isEmpty() || normDestino.isEmpty() || espeNorm.isEmpty()) {
                return false;
            }
            for (EntradaEquivalencia e : buscarEntradas(normOrigen)) {
                if (e.codigoEquivalenteNorm().equals(normDestino)
                        && e.idespe() > 0
                        && !e.especialidadNorm().isEmpty()
                        && (espeNorm.contains(e.especialidadNorm()) || e.especialidadNorm().contains(espeNorm))) {
                    return true;
                }
            }
            return false;
        }

        public boolean sonEquivalentes(String codigoA, String codigoB) {
            String nA = normalizarCodigo(codigoA);
            String nB = normalizarCodigo(codigoB);
            if (nA.isEmpty() || nB.isEmpty() || nA.equals(nB)) {
                return false;
            }
            return obtenerCodigosEquivalentesNorm(nA).contains(nB);
        }
    }

    /**
     * Obtiene y cachea en Caffeine el índice bidireccional de equivalencias activas para una cobertura.
     */
    @Cacheable(
            value = CacheConfig.CACHE_EQUIVALENCIAS_CODIGOS,
            key = "#codigoCobertura != null ? #codigoCobertura.trim().toUpperCase() : ''"
    )
    public IndiceEquivalenciasCobertura obtenerIndicePorCobertura(String codigoCobertura) {
        if (codigoCobertura == null || codigoCobertura.isBlank()) {
            return IndiceEquivalenciasCobertura.VACIO;
        }
        String codCob = codigoCobertura.trim();
        try {
            List<EquivalenciaCodigoPrestacion> filas = repository.findByCodigoCoberturaAndActivoTrue(codCob);
            if (filas == null || filas.isEmpty()) {
                return IndiceEquivalenciasCobertura.VACIO;
            }
            return construirIndice(filas);
        } catch (Exception e) {
            log.warn("Aviso al cargar equivalencias de códigos para cobertura {}: {}", codCob, e.getMessage());
            return IndiceEquivalenciasCobertura.VACIO;
        }
    }

    public static IndiceEquivalenciasCobertura construirIndice(List<EquivalenciaCodigoPrestacion> filas) {
        if (filas == null || filas.isEmpty()) {
            return IndiceEquivalenciasCobertura.VACIO;
        }
        Map<String, List<EntradaEquivalencia>> instAInt = new HashMap<>();
        Map<String, List<EntradaEquivalencia>> intAInst = new HashMap<>();

        for (EquivalenciaCodigoPrestacion eq : filas) {
            if (eq == null || Boolean.FALSE.equals(eq.getActivo())) {
                continue;
            }
            String intRaw = eq.getCodigoInterno() != null ? eq.getCodigoInterno().trim().toUpperCase() : "";
            String instRaw = eq.getCodigoInstitucion() != null ? eq.getCodigoInstitucion().trim().toUpperCase() : "";
            String intNorm = normalizarCodigo(intRaw);
            String instNorm = normalizarCodigo(instRaw);
            if (intNorm.isEmpty() || instNorm.isEmpty() || intNorm.equals(instNorm)) {
                continue;
            }
            int idespe = eq.getIdespe() != null ? eq.getIdespe() : 0;
            String espeNorm = normalizarTexto(eq.getEspecialidad());
            String origen = eq.getOrigen() != null ? eq.getOrigen().trim().toUpperCase() : ORIGEN_GESTION;

            instAInt.computeIfAbsent(instNorm, k -> new ArrayList<>())
                    .add(new EntradaEquivalencia(intNorm, intRaw, idespe, espeNorm, origen));
            intAInst.computeIfAbsent(intNorm, k -> new ArrayList<>())
                    .add(new EntradaEquivalencia(instNorm, instRaw, idespe, espeNorm, origen));
        }

        // Ordenar poniendo primero reglas MANUAL y con especialidad específica
        Comparator<EntradaEquivalencia> ordenPrioridad = Comparator
                .comparing((EntradaEquivalencia e) -> ORIGEN_MANUAL.equals(e.origen()) ? 0 : 1)
                .thenComparing((EntradaEquivalencia e) -> e.idespe() > 0 ? 0 : 1)
                .thenComparing(EntradaEquivalencia::codigoEquivalenteNorm);

        Map<String, List<EntradaEquivalencia>> instInmutable = new HashMap<>();
        for (Map.Entry<String, List<EntradaEquivalencia>> en : instAInt.entrySet()) {
            en.getValue().sort(ordenPrioridad);
            instInmutable.put(en.getKey(), Collections.unmodifiableList(en.getValue()));
        }
        Map<String, List<EntradaEquivalencia>> intInmutable = new HashMap<>();
        for (Map.Entry<String, List<EntradaEquivalencia>> en : intAInst.entrySet()) {
            en.getValue().sort(ordenPrioridad);
            intInmutable.put(en.getKey(), Collections.unmodifiableList(en.getValue()));
        }

        return new IndiceEquivalenciasCobertura(
                Collections.unmodifiableMap(instInmutable),
                Collections.unmodifiableMap(intInmutable)
        );
    }

    /**
     * Obtiene métricas globales del catálogo local de equivalencias de códigos.
     */
    public EstadoEquivalenciasCodigoDTO obtenerEstado() {
        EstadoEquivalenciasCodigoDTO dto = new EstadoEquivalenciasCodigoDTO();
        dto.setTotalActivas(repository.countByActivoTrue());
        dto.setTotalGestion(repository.countByOrigenAndActivoTrue(ORIGEN_GESTION));
        dto.setTotalManual(repository.countByOrigenAndActivoTrue(ORIGEN_MANUAL));
        dto.setCoberturasCubiertas(repository.countDistinctCoberturasActivas());
        dto.setUltimaSincronizacionGestion(repository.findUltimaActualizacionPorOrigen(ORIGEN_GESTION));
        return dto;
    }

    /**
     * Lista equivalencias activas con filtros opcionales de cobertura, texto (código/descripción) y origen.
     */
    public List<EquivalenciaCodigoPrestacionDTO> listar(String codigoCobertura, String busqueda, String origen, int limiteParam) {
        int limite = (limiteParam > 0 && limiteParam <= 500) ? limiteParam : 150;
        if (debitosJdbcTemplate == null) {
            return repository.findAll().stream()
                    .filter(e -> Boolean.TRUE.equals(e.getActivo()))
                    .filter(e -> codigoCobertura == null || codigoCobertura.isBlank()
                            || codigoCobertura.trim().equalsIgnoreCase(e.getCodigoCobertura()))
                    .filter(e -> origen == null || origen.isBlank() || "TODOS".equalsIgnoreCase(origen.trim())
                            || origen.trim().equalsIgnoreCase(e.getOrigen()))
                    .limit(limite)
                    .map(this::mapearADto)
                    .toList();
        }

        StringBuilder sql = new StringBuilder("""
            SELECT id, codigo_cobertura, codigo_interno, codigo_institucion, idespe,
                   especialidad, descripcion_interna, descripcion_institucion,
                   origen, activo, usuario, fecha_actualizacion
            FROM equivalencia_codigo_prestacion
            WHERE activo = TRUE
        """);
        List<Object> params = new ArrayList<>();

        if (codigoCobertura != null && !codigoCobertura.isBlank()) {
            sql.append(" AND UPPER(TRIM(codigo_cobertura)) = ? ");
            params.add(codigoCobertura.trim().toUpperCase());
        }
        if (origen != null && !origen.isBlank() && !"TODOS".equalsIgnoreCase(origen.trim())) {
            sql.append(" AND UPPER(TRIM(origen)) = ? ");
            params.add(origen.trim().toUpperCase());
        }
        if (busqueda != null && !busqueda.isBlank()) {
            String like = "%" + busqueda.trim().toUpperCase() + "%";
            String likeSinPuntos = "%" + busqueda.trim().toUpperCase().replace(".", "") + "%";
            sql.append("""
                 AND (
                     UPPER(codigo_interno) LIKE ?
                     OR UPPER(codigo_institucion) LIKE ?
                     OR UPPER(codigo_institucion) LIKE ?
                     OR UPPER(COALESCE(descripcion_interna, '')) LIKE ?
                     OR UPPER(COALESCE(descripcion_institucion, '')) LIKE ?
                     OR UPPER(COALESCE(especialidad, '')) LIKE ?
                     OR UPPER(codigo_cobertura) LIKE ?
                 )
            """);
            params.add(like);
            params.add(like);
            params.add(likeSinPuntos);
            params.add(like);
            params.add(like);
            params.add(like);
            params.add(like);
        }

        sql.append(" ORDER BY CASE WHEN origen = 'MANUAL' THEN 0 ELSE 1 END, codigo_cobertura, codigo_institucion, codigo_interno, idespe LIMIT ? ");
        params.add(limite);

        List<Map<String, Object>> rows = debitosJdbcTemplate.queryForList(sql.toString(), params.toArray());
        List<EquivalenciaCodigoPrestacionDTO> res = new ArrayList<>();
        if (rows != null) {
            for (Map<String, Object> r : rows) {
                EquivalenciaCodigoPrestacionDTO dto = new EquivalenciaCodigoPrestacionDTO();
                dto.setId(r.get("id") instanceof Number n ? n.longValue() : null);
                dto.setCodigoCobertura(trimOrNull(r.get("codigo_cobertura")));
                dto.setCodigoInterno(trimOrNull(r.get("codigo_interno")));
                dto.setCodigoInstitucion(trimOrNull(r.get("codigo_institucion")));
                dto.setIdespe(r.get("idespe") instanceof Number n ? n.intValue() : 0);
                dto.setEspecialidad(trimOrNull(r.get("especialidad")));
                dto.setDescripcionInterna(trimOrNull(r.get("descripcion_interna")));
                dto.setDescripcionInstitucion(trimOrNull(r.get("descripcion_institucion")));
                dto.setOrigen(trimOrNull(r.get("origen")));
                dto.setActivo(Boolean.TRUE.equals(r.get("activo")));
                dto.setUsuario(trimOrNull(r.get("usuario")));
                Object ts = r.get("fecha_actualizacion");
                if (ts instanceof java.sql.Timestamp t) {
                    dto.setFechaActualizacion(t.toLocalDateTime());
                } else if (ts instanceof java.time.OffsetDateTime odt) {
                    dto.setFechaActualizacion(odt.toLocalDateTime());
                } else if (ts instanceof LocalDateTime ldt) {
                    dto.setFechaActualizacion(ldt);
                }
                res.add(dto);
            }
        }
        return res;
    }

    /**
     * Registra o actualiza una equivalencia manual de código entre la institución y la clínica.
     */
    @Transactional
    public EquivalenciaCodigoPrestacionDTO guardarManual(EquivalenciaCodigoRequest req, String usuario) {
        if (req == null) {
            throw new IllegalArgumentException("La solicitud de equivalencia es obligatoria.");
        }
        String codCob = sanitizarCodigoCobertura(req.getCodigoCobertura());
        String codInt = limpiarCodigoPersistible(req.getCodigoInterno());
        String codInst = limpiarCodigoPersistible(req.getCodigoInstitucion());

        if (codCob.isEmpty()) {
            throw new IllegalArgumentException("El código de cobertura es obligatorio.");
        }
        if (codInt.isEmpty() || codInst.isEmpty()) {
            throw new IllegalArgumentException("Tanto el código interno de la clínica como el código de la institución son obligatorios.");
        }
        if (normalizarCodigo(codInt).equals(normalizarCodigo(codInst))) {
            throw new IllegalArgumentException("El código interno y el código de la institución son equivalentes sin necesidad de regla ('" + codInt + "').");
        }

        int idespe = (req.getIdespe() != null && req.getIdespe() > 0) ? req.getIdespe() : 0;
        String user = (usuario != null && !usuario.isBlank()) ? usuario.trim() : "OPERADOR";

        EquivalenciaCodigoPrestacion entity = repository
                .findByCodigoCoberturaAndCodigoInternoAndCodigoInstitucionAndIdespe(codCob, codInt, codInst, idespe)
                .orElseGet(EquivalenciaCodigoPrestacion::new);

        entity.setCodigoCobertura(codCob);
        entity.setCodigoInterno(codInt);
        entity.setCodigoInstitucion(codInst);
        entity.setIdespe(idespe);
        entity.setEspecialidad(recortar(req.getEspecialidad(), 120));
        entity.setDescripcionInterna(recortar(req.getDescripcionInterna(), 150));
        entity.setDescripcionInstitucion(recortar(req.getDescripcionInstitucion(), 150));
        entity.setOrigen(ORIGEN_MANUAL);
        entity.setActivo(true);
        entity.setUsuario(recortar(user, 100));
        entity.setFechaActualizacion(LocalDateTime.now());

        EquivalenciaCodigoPrestacion saved = repository.save(entity);
        evictCacheCobertura(codCob);
        log.info("Equivalencia MANUAL guardada por '{}': cobertura={} interno={} <-> institucion={} (idespe={})",
                user, codCob, codInt, codInst, idespe);
        return mapearADto(saved);
    }

    /**
     * Elimina una equivalencia manual (o desactiva una regla existente).
     */
    @Transactional
    public void eliminar(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("El identificador de la equivalencia es obligatorio.");
        }
        EquivalenciaCodigoPrestacion entity = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("No se encontró la equivalencia con id=" + id));
        String codCob = entity.getCodigoCobertura();
        if (ORIGEN_MANUAL.equalsIgnoreCase(entity.getOrigen())) {
            repository.delete(entity);
        } else {
            entity.setActivo(false);
            entity.setFechaActualizacion(LocalDateTime.now());
            repository.save(entity);
        }
        evictCacheCobertura(codCob);
    }

    /**
     * Sincroniza la tabla local {@code equivalencia_codigo_prestacion} desde {@code gestion.nom_conv_relaciones}
     * reemplazando únicamente las reglas con {@code origen = 'GESTION'} y preservando intactas las {@code origen = 'MANUAL'}.
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public ResumenSincronizacionEquivalenciasDTO sincronizarDesdeGestion(String usuario) {
        long inicioMs = System.currentTimeMillis();
        ResumenSincronizacionEquivalenciasDTO resumen = new ResumenSincronizacionEquivalenciasDTO();
        String user = (usuario != null && !usuario.isBlank()) ? usuario.trim() : "ADMIN";

        if (gestionJdbcTemplate == null) {
            resumen.setExito(false);
            resumen.setTotalManualesPreservadas((int) repository.countByOrigenAndActivoTrue(ORIGEN_MANUAL));
            resumen.setMensaje("Conexión a base de datos Gestión no disponible. Se conserva el catálogo local.");
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
            return resumen;
        }
        if (debitosJdbcTemplate == null) {
            resumen.setExito(false);
            resumen.setMensaje("DataSource local de Débitos no disponible.");
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
            return resumen;
        }

        try {
            String sqlGestion = """
                SELECT DISTINCT
                    TRIM(cob.codigo) AS codigo_cobertura,
                    TRIM(cp.codigo) AS codigo_interno,
                    TRIM(r.codcon) AS codigo_institucion,
                    COALESCE(r.idespe, 0) AS idespe,
                    NULLIF(TRIM(me.nombre), '') AS especialidad,
                    NULLIF(TRIM(cp.descripcion), '') AS descripcion_interna,
                    NULLIF(TRIM(r.descon), '') AS descripcion_institucion
                FROM cob_cobertura cob
                JOIN nom_conv_relaciones r
                  ON r.idconvenio = cob.idconvenio_a OR r.idconvenio = cob.idconvenio_i
                JOIN cob_prestaciones cp
                  ON cp.idprestacion = r.idprestacion
                LEFT JOIN med_especialidades me
                  ON me.idespe = r.idespe AND r.idespe > 0
                WHERE cob.activa = 'S'
                  AND cob.codigo IS NOT NULL AND TRIM(cob.codigo) <> ''
                  AND cp.codigo IS NOT NULL AND TRIM(cp.codigo) <> ''
                  AND r.codcon IS NOT NULL AND TRIM(r.codcon) <> ''
            """;

            List<Map<String, Object>> filasGestion = gestionJdbcTemplate.queryForList(sqlGestion, Collections.emptyMap());
            int totalLeidas = filasGestion != null ? filasGestion.size() : 0;
            resumen.setTotalLeidasGestion(totalLeidas);

            // Deduplicar por clave única normalizada y descartar identidades
            Map<String, Object[]> deduplicadas = new LinkedHashMap<>();
            Set<String> coberturas = new HashSet<>();
            if (filasGestion != null) {
                for (Map<String, Object> f : filasGestion) {
                    String codCob = sanitizarCodigoCobertura(asString(f.get("codigo_cobertura")));
                    String codInt = limpiarCodigoPersistible(asString(f.get("codigo_interno")));
                    String codInst = limpiarCodigoPersistible(asString(f.get("codigo_institucion")));
                    if (codCob.isEmpty() || codInt.isEmpty() || codInst.isEmpty()) {
                        continue;
                    }
                    if (normalizarCodigo(codInt).equals(normalizarCodigo(codInst))) {
                        continue;
                    }
                    int idespe = (f.get("idespe") instanceof Number n) ? n.intValue() : 0;
                    String key = codCob + "|" + codInt + "|" + codInst + "|" + idespe;
                    if (!deduplicadas.containsKey(key)) {
                        deduplicadas.put(key, new Object[] {
                            codCob,
                            codInt,
                            codInst,
                            idespe,
                            recortar(asString(f.get("especialidad")), 120),
                            recortar(asString(f.get("descripcion_interna")), 150),
                            recortar(asString(f.get("descripcion_institucion")), 150),
                            recortar(user, 100)
                        });
                        coberturas.add(codCob);
                    }
                }
            }

            List<Object[]> batchRows = new ArrayList<>(deduplicadas.values());

            Runnable aplicarCambios = () -> {
                debitosJdbcTemplate.update("DELETE FROM equivalencia_codigo_prestacion WHERE origen = 'GESTION'");

                String sqlUpsert = """
                    INSERT INTO equivalencia_codigo_prestacion (
                        codigo_cobertura, codigo_interno, codigo_institucion, idespe,
                        especialidad, descripcion_interna, descripcion_institucion,
                        origen, activo, usuario, fecha_actualizacion
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'GESTION', TRUE, ?, NOW())
                    ON CONFLICT (codigo_cobertura, codigo_interno, codigo_institucion, idespe)
                    DO UPDATE SET
                        especialidad = EXCLUDED.especialidad,
                        descripcion_interna = EXCLUDED.descripcion_interna,
                        descripcion_institucion = EXCLUDED.descripcion_institucion,
                        activo = TRUE,
                        usuario = EXCLUDED.usuario,
                        fecha_actualizacion = NOW()
                    WHERE equivalencia_codigo_prestacion.origen = 'GESTION'
                """;

                int chunkSize = 1000;
                for (int i = 0; i < batchRows.size(); i += chunkSize) {
                    List<Object[]> chunk = batchRows.subList(i, Math.min(i + chunkSize, batchRows.size()));
                    debitosJdbcTemplate.batchUpdate(sqlUpsert, chunk);
                }
            };

            if (transactionManager != null) {
                TransactionTemplate tpl = new TransactionTemplate(transactionManager);
                tpl.executeWithoutResult(status -> aplicarCambios.run());
            } else {
                aplicarCambios.run();
            }

            evictTodaCache();

            long manualesPreservadas = repository.countByOrigenAndActivoTrue(ORIGEN_MANUAL);
            resumen.setExito(true);
            resumen.setTotalSincronizadasGestion(batchRows.size());
            resumen.setTotalManualesPreservadas((int) manualesPreservadas);
            resumen.setCoberturasProcesadas(coberturas.size());
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
            resumen.setMensaje(String.format(
                    "Equivalencias sincronizadas desde Gestión: %d reglas activas en %d coberturas (%d reglas manuales preservadas).",
                    batchRows.size(), coberturas.size(), manualesPreservadas
            ));
            log.info("[EquivalenciasCodigos] {}", resumen.getMensaje());
        } catch (Exception e) {
            log.error("[EquivalenciasCodigos] Error sincronizando equivalencias desde Gestión: {}", e.getMessage(), e);
            resumen.setExito(false);
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
            resumen.setMensaje("Error al sincronizar equivalencias desde Gestión: " + e.getMessage());
        }

        return resumen;
    }

    public void evictTodaCache() {
        if (cacheManager != null) {
            Cache cache = cacheManager.getCache(CacheConfig.CACHE_EQUIVALENCIAS_CODIGOS);
            if (cache != null) {
                cache.clear();
            }
        }
    }

    private void evictCacheCobertura(String codigoCobertura) {
        if (cacheManager != null && codigoCobertura != null) {
            Cache cache = cacheManager.getCache(CacheConfig.CACHE_EQUIVALENCIAS_CODIGOS);
            if (cache != null) {
                cache.evict(codigoCobertura.trim().toUpperCase());
            }
        }
    }

    public static String normalizarCodigo(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String s = raw.trim().toUpperCase(Locale.ROOT).replace(".", "");
        Matcher m = PATTERN_CODIGO_ALFANUM.matcher(s);
        String code = m.find() ? m.group(1) : s;
        String sinCeros = PATTERN_LEADING_ZEROS.matcher(code).replaceFirst("");
        return sinCeros.isEmpty() ? "0" : sinCeros;
    }

    public static String limpiarCodigoPersistible(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String limpio = raw.trim().toUpperCase(Locale.ROOT).replace(".", "");
        return limpio.length() > 20 ? limpio.substring(0, 20) : limpio;
    }

    private static String sanitizarCodigoCobertura(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String limpio = raw.trim().toUpperCase(Locale.ROOT);
        return limpio.length() > 20 ? limpio.substring(0, 20) : limpio;
    }

    private static String normalizarTexto(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String norm = Normalizer.normalize(raw, Normalizer.Form.NFD);
        norm = PATTERN_DIACRITICS.matcher(norm).replaceAll("").toUpperCase(Locale.ROOT);
        return PATTERN_NON_ALNUM_RUN.matcher(norm).replaceAll(" ").trim();
    }

    private static String recortar(String raw, int maxLen) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String t = raw.trim();
        return t.length() > maxLen ? t.substring(0, maxLen) : t;
    }

    private static String trimOrNull(Object val) {
        if (val == null) return null;
        String s = val.toString().trim();
        return s.isEmpty() ? null : s;
    }

    private static String asString(Object val) {
        return val != null ? val.toString() : null;
    }

    private EquivalenciaCodigoPrestacionDTO mapearADto(EquivalenciaCodigoPrestacion e) {
        EquivalenciaCodigoPrestacionDTO dto = new EquivalenciaCodigoPrestacionDTO();
        dto.setId(e.getId());
        dto.setCodigoCobertura(e.getCodigoCobertura());
        dto.setCodigoInterno(e.getCodigoInterno());
        dto.setCodigoInstitucion(e.getCodigoInstitucion());
        dto.setIdespe(e.getIdespe());
        dto.setEspecialidad(e.getEspecialidad());
        dto.setDescripcionInterna(e.getDescripcionInterna());
        dto.setDescripcionInstitucion(e.getDescripcionInstitucion());
        dto.setOrigen(e.getOrigen());
        dto.setActivo(e.getActivo());
        dto.setUsuario(e.getUsuario());
        dto.setFechaActualizacion(e.getFechaActualizacion());
        return dto;
    }
}
