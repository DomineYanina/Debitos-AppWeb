package com.debitos.backend.service;

import com.debitos.backend.dto.directorio.*;
import com.debitos.backend.dto.reportes.*;
import com.debitos.backend.dto.PrestacionAuditoriaDTO;
import com.debitos.backend.dto.ComprobanteSinAsociarDTO;
import java.time.format.DateTimeFormatter;
import java.util.stream.Collectors;
import com.debitos.backend.model.AmbLiquidado;
import com.debitos.backend.model.Cabecera;
import com.debitos.backend.model.CabeceraBase;
import com.debitos.backend.model.ComprobanteAnulado;
import com.debitos.backend.dto.CabeceraLigeraDTO;
import com.debitos.backend.dto.PrestacionLigeraDTO;
import com.debitos.backend.dto.NotaCreditoLigeraDTO;
import com.debitos.backend.dto.NotaDebitoLigeraDTO;
import com.debitos.backend.model.NcAjusteDeIva;
import com.debitos.backend.model.NdAjusteDeIva;
import com.debitos.backend.model.NotaDeCredito;
import com.debitos.backend.model.NotaDeDebito;
import com.debitos.backend.repository.AmbLiquidadoRepository;
import com.debitos.backend.repository.CabeceraRepository;
import com.debitos.backend.repository.ComprobanteAnuladoRepository;
import com.debitos.backend.repository.NcAjusteDeIvaRepository;
import com.debitos.backend.repository.NdAjusteDeIvaRepository;
import com.debitos.backend.repository.NotaDeCreditoRepository;
import com.debitos.backend.repository.NotaDeDebitoRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.Cacheable;
import com.debitos.backend.config.CacheConfig;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class DirectorioService {

    private static final Logger log = LoggerFactory.getLogger(DirectorioService.class);

    public static final Set<Integer> PTO_VTA_PERMITIDOS = Set.of(30, 31, 32, 36, 53);

    @PersistenceContext
    private EntityManager entityManager;

    @Autowired
    private CabeceraRepository cabeceraRepository;

    @Autowired
    private NotaDeCreditoRepository notaDeCreditoRepository;

    @Autowired
    private NotaDeDebitoRepository notaDeDebitoRepository;

    @Autowired
    private NcAjusteDeIvaRepository ncAjusteDeIvaRepository;

    @Autowired
    private NdAjusteDeIvaRepository ndAjusteDeIvaRepository;

    @Autowired
    private AmbLiquidadoRepository ambLiquidadoRepository;

    @Autowired
    private ComprobanteAnuladoRepository comprobanteAnuladoRepository;

    /**
     * Auto-inyección perezosa para permitir que las llamadas internas pasen por el
     * proxy de Spring y se beneficien de @Cacheable y @Transactional.
     * Evita el problema de self-invocation sin necesidad de dividir el servicio.
     */
    @Autowired
    @org.springframework.context.annotation.Lazy
    private DirectorioService self;

    private volatile LocalDate cachedFechaMinimaPermitida = null;
    private volatile Integer cachedDsoPonderado = null;
    private volatile long lastDsoCalculatedTime = 0L;

    /**
     * Identifica en memoria los IDs de comprobantes anulados y sus anuladores:
     * 1. Comprobantes presentes formalmente en la tabla comprobantes_anulados.
     * 2. Documentos anuladores asociados con <= 15 días de diferencia y mismo
     * monto:
     * - Caso 1: Factura anulada por Nota de Crédito
     * - Caso 2: Nota de Crédito anulada por Nota de Débito
     * - Caso 3: Nota de Débito anulada por Nota de Crédito
     * 3. Pares directos de NC que apuntan a FC con <= 15 días y mismo monto.
     */
    private Set<Long> identificarComprobantesAnulados15Dias(Collection<? extends CabeceraBase> cabeceras,
            Set<Long> idsDesdeRepo) {
        Set<Long> anulados = new HashSet<>();
        if (idsDesdeRepo != null) {
            anulados.addAll(idsDesdeRepo);
        }
        if (comprobanteAnuladoRepository != null) {
            try {
                List<Long> idsCa = comprobanteAnuladoRepository.findIdsCabeceraAnulados();
                if (idsCa != null) {
                    anulados.addAll(idsCa);
                }
            } catch (Exception e) {
                log.warn("No se pudieron cargar IDs desde comprobanteAnuladoRepository: {}", e.getMessage());
            }
        }
        if (cabeceras == null || cabeceras.isEmpty()) {
            return anulados;
        }

        // ── Índices O(1) para eliminar los bucles anidados O(N²) ─────────────────
        // porId: id → CabeceraBase
        // porAsociado: asociado → List<CabeceraBase> (comprobantes que apuntan a ese
        // padre)
        // porGrupo: idGrupo → List<CabeceraBase> (todos los miembros de la familia)
        Map<Long, CabeceraBase> porId = new HashMap<>(cabeceras.size() * 2);
        Map<Long, List<CabeceraBase>> porAsociado = new HashMap<>();
        Map<Long, List<CabeceraBase>> porGrupo = new HashMap<>();

        for (CabeceraBase c : cabeceras) {
            if (c == null)
                continue;
            if (c.getId() != null) {
                porId.put(c.getId(), c);
            }
            // Indexar por asociado solo cuando NO apunta a sí mismo
            if (c.getAsociado() != null && !c.getAsociado().equals(c.getId())) {
                porAsociado.computeIfAbsent(c.getAsociado(), k -> new ArrayList<>()).add(c);
            }
            Long g = resolverIdGrupoTrazabilidad(c);
            if (g != null) {
                porGrupo.computeIfAbsent(g, k -> new ArrayList<>()).add(c);
            }
        }

        // 1. Pares donde un documento anulado (en comprobantes_anulados) tiene un
        // anulador con <= 15 días y mismo monto
        for (CabeceraBase cAnulado : cabeceras) {
            if (cAnulado == null || cAnulado.getId() == null || !anulados.contains(cAnulado.getId())) {
                continue;
            }
            String tAnulado = resolverTipoBase(cAnulado.getTipo());
            String expectedAnuladorTipo = null;
            if ("FC".equalsIgnoreCase(tAnulado)) {
                expectedAnuladorTipo = "NC"; // Caso 1: FC anulada por NC
            } else if ("NC".equalsIgnoreCase(tAnulado)) {
                expectedAnuladorTipo = "ND"; // Caso 2: NC anulada por ND
            } else if ("ND".equalsIgnoreCase(tAnulado)) {
                expectedAnuladorTipo = "NC"; // Caso 3: ND anulada por NC
            }
            if (expectedAnuladorTipo == null)
                continue;
            BigDecimal montoAnulado = resolverMontoDocumento(cAnulado);
            if (montoAnulado.compareTo(BigDecimal.ZERO) <= 0 || cAnulado.getFecha() == null)
                continue;

            // Candidatos con asociado directo → O(1) en lugar de O(N)
            List<CabeceraBase> candidatosPorAsociado = porAsociado.getOrDefault(cAnulado.getId(),
                    Collections.emptyList());
            for (CabeceraBase cAnulador : candidatosPorAsociado) {
                if (cAnulador == null || cAnulador.getId() == null)
                    continue;
                if (!expectedAnuladorTipo.equalsIgnoreCase(resolverTipoBase(cAnulador.getTipo())))
                    continue;
                if (cAnulador.getFecha() == null)
                    continue;
                BigDecimal montoAnulador = resolverMontoDocumento(cAnulador);
                if (montoAnulador.compareTo(montoAnulado) == 0) {
                    long diffDias = Math
                            .abs(java.time.temporal.ChronoUnit.DAYS.between(cAnulado.getFecha(), cAnulador.getFecha()));
                    if (diffDias <= 15) {
                        anulados.add(cAnulador.getId());
                    }
                }
            }

            // Candidatos sin asociado directo, hallados por grupo compartido
            Long grupoAnulado = resolverIdGrupoTrazabilidad(cAnulado);
            if (grupoAnulado != null) {
                List<CabeceraBase> miembrosGrupo = porGrupo.getOrDefault(grupoAnulado, Collections.emptyList());
                for (CabeceraBase cAnulador : miembrosGrupo) {
                    if (cAnulador == null || cAnulador.getId() == null
                            || Objects.equals(cAnulador.getId(), cAnulado.getId()))
                        continue;
                    // Saltar los ya cubiertos por porAsociado (tienen asociado != null)
                    if (cAnulador.getAsociado() != null && !cAnulador.getAsociado().equals(cAnulador.getId()))
                        continue;
                    if (!expectedAnuladorTipo.equalsIgnoreCase(resolverTipoBase(cAnulador.getTipo())))
                        continue;
                    if (cAnulador.getFecha() == null)
                        continue;
                    BigDecimal montoAnulador = resolverMontoDocumento(cAnulador);
                    if (montoAnulador.compareTo(montoAnulado) == 0) {
                        long diffDias = Math.abs(
                                java.time.temporal.ChronoUnit.DAYS.between(cAnulado.getFecha(), cAnulador.getFecha()));
                        if (diffDias <= 15) {
                            anulados.add(cAnulador.getId());
                        }
                    }
                }
            }
        }

        // 2. Par general NC -> FC con <= 15 días y mismo monto
        for (CabeceraBase nc : cabeceras) {
            if (nc == null || !"NC".equalsIgnoreCase(resolverTipoBase(nc.getTipo())) || nc.getFecha() == null) {
                continue;
            }
            BigDecimal montoNc = resolverMontoDocumento(nc);
            if (montoNc.compareTo(BigDecimal.ZERO) <= 0)
                continue;

            if (nc.getAsociado() != null && !nc.getAsociado().equals(nc.getId())) {
                // Caso 1: la NC apunta directamente a la FC → lookup O(1)
                CabeceraBase fc = porId.get(nc.getAsociado());
                if (fc != null && "FC".equalsIgnoreCase(resolverTipoBase(fc.getTipo())) && fc.getFecha() != null) {
                    BigDecimal montoFc = resolverMontoDocumento(fc);
                    if (montoFc.compareTo(montoNc) == 0) {
                        long diffDias = Math
                                .abs(java.time.temporal.ChronoUnit.DAYS.between(fc.getFecha(), nc.getFecha()));
                        if (diffDias <= 15) {
                            if (nc.getId() != null)
                                anulados.add(nc.getId());
                            if (fc.getId() != null)
                                anulados.add(fc.getId());
                        }
                    }
                }
            } else {
                // Caso 2: la NC no tiene asociado directo → buscar FC en el mismo grupo
                Long grupoNc = resolverIdGrupoTrazabilidad(nc);
                if (grupoNc != null) {
                    List<CabeceraBase> miembrosGrupo = porGrupo.getOrDefault(grupoNc, Collections.emptyList());
                    for (CabeceraBase fc : miembrosGrupo) {
                        if (fc == null || Objects.equals(fc.getId(), nc.getId()))
                            continue;
                        if (!"FC".equalsIgnoreCase(resolverTipoBase(fc.getTipo())) || fc.getFecha() == null)
                            continue;
                        BigDecimal montoFc = resolverMontoDocumento(fc);
                        if (montoFc.compareTo(montoNc) == 0) {
                            long diffDias = Math
                                    .abs(java.time.temporal.ChronoUnit.DAYS.between(fc.getFecha(), nc.getFecha()));
                            if (diffDias <= 15) {
                                if (nc.getId() != null)
                                    anulados.add(nc.getId());
                                if (fc.getId() != null)
                                    anulados.add(fc.getId());
                            }
                        }
                    }
                }
            }
        }

        return anulados;
    }

    private BigDecimal resolverMontoDocumento(CabeceraBase c) {
        if (c == null)
            return BigDecimal.ZERO;
        String t = resolverTipoBase(c.getTipo());
        if ("NC".equalsIgnoreCase(t)) {
            return (c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0)
                    ? c.getHaber()
                    : (c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO);
        }
        return c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO;
    }

    private boolean sonAsociados(CabeceraBase hijo, CabeceraBase padre) {
        if (hijo == null || padre == null)
            return false;
        if (hijo.getAsociado() != null && padre.getId() != null && Objects.equals(hijo.getAsociado(), padre.getId())) {
            return true;
        }
        if (hijo.getAsociado() == null) {
            Long gHijo = resolverIdGrupoTrazabilidad(hijo);
            Long gPadre = resolverIdGrupoTrazabilidad(padre);
            if (gHijo != null && gPadre != null && Objects.equals(gHijo, gPadre)) {
                return true;
            }
            if (gHijo != null && padre.getId() != null && Objects.equals(gHijo, padre.getId())) {
                return true;
            }
        }
        return false;
    }

    /**
     * Clasifica los comprobantes de tipo ND en refacturaciones (hijos de NC) o
     * incrementos/ajustes (hijos de FC)
     * resolviendo primero las relaciones en memoria sobre la colección recibida, y
     * únicamente si algún comprobante
     * padre no se encuentra en el lote actual, consultando sus IDs específicos
     * mediante una búsqueda puntual por PK.
     * Evita escaneos de tabla completa y subconsultas correlacionadas sobre toda la
     * base de datos.
     */
    private void clasificarHijosNd(Collection<? extends CabeceraBase> comprobantes, Set<Long> ndHijosDeNc,
            Set<Long> ndHijosDeFc) {
        if (comprobantes == null || comprobantes.isEmpty())
            return;
        Map<Long, CabeceraBase> cabeceraMap = comprobantes.stream()
                .filter(c -> c.getId() != null)
                .collect(Collectors.toMap(CabeceraBase::getId, c -> c, (a, b) -> a));

        for (CabeceraBase c : comprobantes) {
            if ("ND".equalsIgnoreCase(resolverTipoBase(c.getTipo())) && c.getAsociado() != null && c.getId() != null) {
                CabeceraBase p = cabeceraMap.get(c.getAsociado());
                if (p != null && p.getTipo() != null) {
                    String pt = p.getTipo().toUpperCase();
                    if (pt.contains("N")) {
                        ndHijosDeNc.add(c.getId());
                    } else if (pt.contains("F")) {
                        ndHijosDeFc.add(c.getId());
                    }
                }
            }
        }

        Set<Long> missingParentIds = comprobantes.stream()
                .filter(c -> "ND".equalsIgnoreCase(resolverTipoBase(c.getTipo()))
                        && c.getAsociado() != null
                        && c.getId() != null
                        && !ndHijosDeNc.contains(c.getId())
                        && !ndHijosDeFc.contains(c.getId())
                        && !cabeceraMap.containsKey(c.getAsociado()))
                .map(CabeceraBase::getAsociado)
                .collect(Collectors.toSet());

        if (!missingParentIds.isEmpty()) {
            Map<Long, String> tiposPorId = cabeceraRepository.findAllById(missingParentIds).stream()
                    .filter(p -> p.getId() != null && p.getTipo() != null)
                    .collect(Collectors.toMap(Cabecera::getId, p -> p.getTipo().toUpperCase(), (a, b) -> a));
            for (CabeceraBase c : comprobantes) {
                if ("ND".equalsIgnoreCase(resolverTipoBase(c.getTipo())) && c.getAsociado() != null
                        && c.getId() != null) {
                    String pt = tiposPorId.get(c.getAsociado());
                    if (pt != null) {
                        if (pt.contains("N")) {
                            ndHijosDeNc.add(c.getId());
                        } else if (pt.contains("F")) {
                            ndHijosDeFc.add(c.getId());
                        }
                    }
                }
            }
        }
    }

    private List<DirectorioCoberturaDTO> getCoberturasDisponiblesProxy() {
        return (self != null ? self : this).obtenerCoberturasDisponibles();
    }

    @Cacheable(CacheConfig.CACHE_COBERTURAS)
    public List<DirectorioCoberturaDTO> obtenerCoberturasDisponibles() {
        return obtenerCoberturasDisponibles(null, null, "periodo");
    }

    public List<DirectorioCoberturaDTO> obtenerCoberturasDisponibles(LocalDate fechaDesde, LocalDate fechaHasta, String criterioFecha) {
        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty())
                ? criterioFecha.trim().toLowerCase()
                : "periodo";

        StringBuilder sql = new StringBuilder("""
                SELECT DISTINCT
                    TRIM(c.codigo_cobertura) AS codigo_cobertura,
                    TRIM(c.cobertura) AS cobertura
                FROM cabecera c
                WHERE c.codigo_cobertura IS NOT NULL AND TRIM(c.codigo_cobertura) <> ''
                  AND UPPER(TRIM(c.tipo)) IN ('FAC', 'FC', 'FCE', 'FCA', 'FR', 'FCB')
                  AND c.ptovta IN (30, 31, 32, 36, 53)
                  AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
                """);

        if ("fecha".equals(criterio)) {
            if (fechaDesde != null) {
                sql.append(" AND c.fecha >= :fechaDesde");
            }
            if (fechaHasta != null) {
                sql.append(" AND c.fecha <= :fechaHasta");
            }
        } else if ("analisis".equals(criterio)) {
            if (fechaDesde != null) {
                sql.append(" AND COALESCE(c.fecha, c.periodo) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                sql.append(" AND COALESCE(c.fecha, c.periodo) <= :fechaHasta");
            }
        } else {
            // "periodo" por defecto: respeta período corregido o período contable de factura
            if (fechaDesde != null) {
                sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) <= :fechaHasta");
            }
        }

        sql.append(" ORDER BY cobertura ASC, codigo_cobertura ASC");

        Query q = entityManager.createNativeQuery(sql.toString());
        if (fechaDesde != null) {
            q.setParameter("fechaDesde", java.sql.Date.valueOf(fechaDesde));
        }
        if (fechaHasta != null) {
            q.setParameter("fechaHasta", java.sql.Date.valueOf(fechaHasta));
        }

        @SuppressWarnings("unchecked")
        List<Object[]> rows = q.getResultList();
        Map<String, DirectorioCoberturaDTO> mapa = new LinkedHashMap<>();
        for (Object[] row : rows) {
            String cod = row[0] != null ? row[0].toString().trim() : "";
            String nom = row[1] != null && !row[1].toString().trim().isEmpty() ? row[1].toString().trim() : cod;
            if (!cod.isEmpty() && !mapa.containsKey(cod.toLowerCase())) {
                mapa.put(cod.toLowerCase(), new DirectorioCoberturaDTO(cod, nom));
            }
        }
        return new ArrayList<>(mapa.values());
    }

    @Cacheable(CacheConfig.CACHE_TIPOS_DOC)
    public List<String> obtenerTiposDocumentoDisponibles() {
        return List.of("Facturas", "Notas de Crédito", "Notas de Débito", "Recibos (RC)");
    }

    private List<String> resolverTiposDocExpandidos(String tipoDoc) {
        if (tipoDoc == null || tipoDoc.trim().isEmpty() || "TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            return Collections.emptyList();
        }
        String t = tipoDoc.trim().toUpperCase();
        if (t.contains("FACTURA") || t.equals("FC") || t.equals("FAC") || t.equals("FCE") || t.equals("FCA")
                || t.equals("FCB") || t.equals("FR")) {
            return List.of("FC", "FAC", "FCE", "FCA", "FCB", "FR");
        }
        if (t.contains("CREDIT") || t.contains("CRÉDIT") || t.equals("NC") || t.equals("NCE") || t.equals("NCA")
                || t.equals("NCB")) {
            return List.of("NC", "NCE", "NCA", "NCB");
        }
        if (t.contains("DEBIT") || t.contains("DÉBIT") || t.equals("ND") || t.equals("NDE") || t.equals("NDA")
                || t.equals("NDB")) {
            return List.of("ND", "NDE", "NDA", "NDB");
        }
        if (t.contains("RECIB") || t.contains("COBRANZA") || t.equals("RC") || t.equals("REC") || t.equals("RCA")
                || t.equals("RCB")) {
            return List.of("RC", "REC", "RCA", "RCB");
        }
        return List.of(t);
    }

    private String formatInClause(List<String> list) {
        return list.stream()
                .map(s -> "'" + s.replace("'", "''") + "'")
                .collect(Collectors.joining(", "));
    }

    private void appendFiltroTipoDoc(StringBuilder sb, String colExpr, String tipoDoc) {
        List<String> tipos = resolverTiposDocExpandidos(tipoDoc);
        if (tipos.isEmpty())
            return;
        sb.append(" AND UPPER(TRIM(").append(colExpr).append(")) IN (").append(formatInClause(tipos)).append(")");
    }

    public LocalDate obtenerFechaMinimaPermitida() {
        if (cachedFechaMinimaPermitida != null) {
            return cachedFechaMinimaPermitida;
        }
        try {
            String sql = "SELECT MIN(COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha)) FROM cabecera c WHERE UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) AND c.fecha >= DATE '2024-01-01'";
            Object res = entityManager.createNativeQuery(sql).getSingleResult();
            LocalDate fechaMin = convertirALocalDate(res);
            LocalDate julio2024 = LocalDate.of(2024, 7, 1);
            if (fechaMin != null && fechaMin.isBefore(julio2024)) {
                cachedFechaMinimaPermitida = fechaMin.withDayOfMonth(1);
            } else {
                cachedFechaMinimaPermitida = julio2024;
            }
            return cachedFechaMinimaPermitida;
        } catch (Exception e) {
            log.warn("Error al calcular fecha minima permitida: {}", e.getMessage());
            cachedFechaMinimaPermitida = LocalDate.of(2024, 7, 1);
            return cachedFechaMinimaPermitida;
        }
    }

    public int obtenerDsoPonderadoGlobal() {
        long now = System.currentTimeMillis();
        if (cachedDsoPonderado != null && (now - lastDsoCalculatedTime) < 3600000L) {
            return cachedDsoPonderado;
        }
        try {
            String sqlDso = """
                        SELECT CAST(ROUND(
                            SUM(GREATEST(0, CAST(CURRENT_DATE - f.fecha_emision AS INTEGER)) * f.saldo_vivo) / NULLIF(SUM(f.saldo_vivo), 0)
                        ) AS INTEGER)
                        FROM (
                            SELECT
                                MIN(CASE WHEN UPPER(TRIM(c2.tipo)) IN ('FC','FAC','FCE','FCA') AND c2.ptovta IN (30, 31, 32, 36, 53) THEN c2.fecha END) AS fecha_emision,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c2.tipo)) IN ('FC','FAC','FCE','FCA') AND c2.ptovta IN (30, 31, 32, 36, 53) THEN c2.debe WHEN UPPER(TRIM(c2.tipo)) IN ('ND','NDE','NDA','NDB') THEN c2.debe ELSE 0 END), 0)
                                - COALESCE(SUM(CASE WHEN UPPER(TRIM(c2.tipo)) IN ('RC','RCA','RCB','REC','NC','NCE','NCA','NCB') THEN COALESCE(c2.haber, c2.debe, 0) ELSE 0 END), 0) AS saldo_vivo
                            FROM cabecera c2
                            WHERE c2.fecha >= DATE '2024-01-01'
                              AND (UPPER(TRIM(c2.tipo)) NOT IN ('FC','FAC','FCE','FCA') OR c2.ptovta IN (30, 31, 32, 36, 53))
                              AND (
                                  c2.asociado IS NULL
                                  OR NOT EXISTS (
                                      SELECT 1 FROM cabecera c_asoc
                                      WHERE (c_asoc.id = c2.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c2.asociado))
                                        AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                        AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                  )
                              )
                              AND NOT (
                                  UPPER(TRIM(c2.tipo)) IN ('RC','RCA','RCB','REC')
                                  AND EXISTS (
                                      SELECT 1 FROM cabecera c_dup
                                      WHERE UPPER(TRIM(c_dup.tipo)) = UPPER(TRIM(c2.tipo))
                                        AND c_dup.asociado = c2.asociado
                                        AND c_dup.fecha = c2.fecha
                                        AND ABS(COALESCE(c_dup.haber, c_dup.debe, 0) - COALESCE(c2.haber, c2.debe, 0)) <= 0.05
                                        AND c_dup.id < c2.id
                                  )
                              )
                            GROUP BY COALESCE(c2.asociadogrupo, c2.grupo, c2.asociado, c2.id)
                            HAVING MIN(CASE WHEN UPPER(TRIM(c2.tipo)) IN ('FC','FAC','FCE','FCA') AND c2.ptovta IN (30, 31, 32, 36, 53) THEN c2.fecha END) IS NOT NULL
                               AND (
                                    COALESCE(SUM(CASE WHEN UPPER(TRIM(c2.tipo)) IN ('FC','FAC','FCE','FCA') AND c2.ptovta IN (30, 31, 32, 36, 53) THEN c2.debe WHEN UPPER(TRIM(c2.tipo)) IN ('ND','NDE','NDA','NDB') THEN c2.debe ELSE 0 END), 0)
                                    - COALESCE(SUM(CASE WHEN UPPER(TRIM(c2.tipo)) IN ('RC','RCA','RCB','REC','NC','NCE','NCA','NCB') THEN COALESCE(c2.haber, c2.debe, 0) ELSE 0 END), 0)
                               ) > 0
                        ) f
                    """;
            Object res = entityManager.createNativeQuery(sqlDso).getSingleResult();
            if (res != null) {
                if (res instanceof Object[] arr && arr.length > 0) {
                    res = arr[0];
                }
                if (res instanceof Number num) {
                    cachedDsoPonderado = num.intValue();
                    lastDsoCalculatedTime = now;
                    return cachedDsoPonderado;
                }
            }
        } catch (Exception e) {
            log.warn("Error al calcular DSO ponderado: {}", e.getMessage());
        }
        return 429;
    }

    @Cacheable(CacheConfig.CACHE_TOTALES)
    public DirectorioTotalesDTO obtenerTotalesMacro(String codigoCobertura, String tipoDoc, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        // ── Opción B: uso de mv_ids_anulados (Vista Materializada pre-computada)
        // ──────
        // Los 5 CTEs originales (docs_anulados, docs_anuladores, pares_anulados_15d,
        // mv_ids_anulados, fc_madre con OR en JOINs) se reemplazaron por una referencia
        // directa a la Vista Materializada. El costo de los self-joins se paga una sola
        // vez al refrescar la vista (MaterializedViewRefreshService), no en cada
        // request.
        StringBuilder sql = new StringBuilder(
                """
                            WITH fc_madre AS (
                                SELECT DISTINCT ON (COALESCE(c_fc.asociadogrupo, c_fc.grupo))
                                    COALESCE(c_fc.asociadogrupo, c_fc.grupo) AS gid,
                                    COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo) AS periodo,
                                    c_fc.fecha,
                                    c_fc.codigo_cobertura AS fc_cod
                                FROM cabecera c_fc
                                WHERE UPPER(TRIM(c_fc.tipo)) IN ('FC','FAC','FCE','FCA')
                                  AND c_fc.ptovta IN (30, 31, 32, 36, 53)
                                  AND COALESCE(c_fc.asociadogrupo, c_fc.grupo) IS NOT NULL
                                  AND c_fc.id NOT IN (SELECT id FROM mv_ids_anulados)
                                ORDER BY COALESCE(c_fc.asociadogrupo, c_fc.grupo), c_fc.fecha ASC, c_fc.id ASC
                            )
                            SELECT
                                -- 0. Facturación Original (FC)
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.debe ELSE 0 END), 0) AS facturacion_fc,
                                -- 1. Cantidad de comprobantes FC
                                COALESCE(COUNT(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN 1 END), 0) AS cant_facturas,

                                -- 2. Incrementos (ND cuyo asociado es Factura con 'F' y ptovta 30, 31, 32, 36 o 53)
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') AND EXISTS (
                                    SELECT 1 FROM cabecera c_fac WHERE c_fac.id = c.asociado AND UPPER(TRIM(c_fac.tipo)) LIKE '%F%' AND c_fac.ptovta IN (30, 31, 32, 36, 53)
                                ) THEN c.debe ELSE 0 END), 0) AS incrementos_nd,

                                -- 3. Débitos Recibidos (NC)
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('NC','NCE','NCA','NCB') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) AS debitos_nc,

                                -- 4. Refacturación (ND cuyo asociado es NC con 'N')
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') AND EXISTS (
                                    SELECT 1 FROM cabecera c_nc WHERE c_nc.id = c.asociado AND UPPER(TRIM(c_nc.tipo)) LIKE '%N%'
                                ) THEN c.debe ELSE 0 END), 0) AS refacturacion_nd,

                                -- 5. Cobranzas (RC, REC)
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) AS cobranzas_rc,

                                -- 6. DSO Ponderado por Saldo Vivo de Familias
                                429 AS dso_ponderado

                            FROM cabecera c
                            LEFT JOIN fc_madre fc ON COALESCE(c.asociadogrupo, c.grupo) = fc.gid
                            WHERE (
                                CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') THEN COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha)
                                     ELSE COALESCE(fc.periodo, fc.fecha)
                                END
                            ) IS NOT NULL
                              AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
                              AND fc.gid IS NOT NULL
                              AND (UPPER(TRIM(c.tipo)) NOT IN ('FC','FAC','FCE','FCA') OR c.ptovta IN (30, 31, 32, 36, 53))
                              AND (UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA')
                                   OR NULLIF(TRIM(c.codigo_cobertura), '') IS NULL
                                   OR NULLIF(TRIM(fc.fc_cod), '') IS NULL
                                   OR UPPER(TRIM(c.codigo_cobertura)) = UPPER(TRIM(fc.fc_cod)))
                              AND (
                                  c.asociado IS NULL
                                  OR NOT EXISTS (
                                      SELECT 1 FROM cabecera c_asoc
                                      WHERE (c_asoc.id = c.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c.asociado))
                                        AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                        AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                  )
                              )
                              AND NOT (
                                  UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC')
                                  AND EXISTS (
                                      SELECT 1 FROM cabecera c_dup
                                      WHERE UPPER(TRIM(c_dup.tipo)) = UPPER(TRIM(c.tipo))
                                        AND c_dup.asociado = c.asociado
                                        AND c_dup.fecha = c.fecha
                                        AND ABS(COALESCE(c_dup.haber, c_dup.debe, 0) - COALESCE(c.haber, c.debe, 0)) <= 0.05
                                        AND c_dup.id < c.id
                                  )
                              )
                        """);

        aplicarFiltrosCabeceraPeriodo(sql, "c", "fc", codigoCobertura, fechaDesde, fechaHasta);
        appendFiltroTipoDoc(sql, "c.tipo", tipoDoc);

        Query q = crearQueryConFiltros(sql.toString(), codigoCobertura, tipoDoc, fechaDesde, fechaHasta);
        Object[] row = (Object[]) q.getSingleResult();

        BigDecimal fc = row[0] != null ? new BigDecimal(row[0].toString()) : BigDecimal.ZERO;
        long cantFacturas = row[1] != null ? ((Number) row[1]).longValue() : 0L;
        BigDecimal incrementoNd = row[2] != null ? new BigDecimal(row[2].toString()) : BigDecimal.ZERO;
        BigDecimal debitosNc = row[3] != null ? new BigDecimal(row[3].toString()) : BigDecimal.ZERO;
        BigDecimal refacturacionNd = row[4] != null ? new BigDecimal(row[4].toString()) : BigDecimal.ZERO;
        BigDecimal cobranzasRc = row[5] != null ? new BigDecimal(row[5].toString()) : BigDecimal.ZERO;
        Integer dso = row[6] != null ? ((Number) row[6]).intValue() : 429;

        // 1. Tasa de Recupero % = (Refacturación ND / Débitos NC) * 100
        BigDecimal tasaRecupero = BigDecimal.ZERO;
        if (debitosNc.compareTo(BigDecimal.ZERO) > 0) {
            tasaRecupero = refacturacionNd.multiply(BigDecimal.valueOf(100))
                    .divide(debitosNc, 1, RoundingMode.HALF_UP);
        }

        // 2. Efectividad % = (Cobranzas RC / (FC + Incrementos ND)) * 100
        BigDecimal denominadorEfectividad = fc.add(incrementoNd);
        BigDecimal efectividadCobro = BigDecimal.ZERO;
        if (denominadorEfectividad.compareTo(BigDecimal.ZERO) > 0) {
            efectividadCobro = cobranzasRc.multiply(BigDecimal.valueOf(100))
                    .divide(denominadorEfectividad, 1, RoundingMode.HALF_UP);
        }

        // 3. Saldo Pendiente Real = FC + Incrementos ND + Refacturación ND - Débitos NC
        // - Cobranzas RC
        BigDecimal saldoReal = fc.add(incrementoNd)
                .add(refacturacionNd)
                .subtract(debitosNc)
                .subtract(cobranzasRc)
                .setScale(2, RoundingMode.HALF_UP);

        DirectorioTotalesDTO dto = new DirectorioTotalesDTO();
        dto.setTotalFacturado(fc.setScale(2, RoundingMode.HALF_UP));
        dto.setCantidadFacturas(cantFacturas);
        dto.setTotalIncrementosNd(incrementoNd.setScale(2, RoundingMode.HALF_UP));
        dto.setTotalDebitosNc(debitosNc.setScale(2, RoundingMode.HALF_UP));
        dto.setTotalRefacturacionNd(refacturacionNd.setScale(2, RoundingMode.HALF_UP));
        dto.setTasaRecupero(tasaRecupero);
        dto.setTotalCobranzas(cobranzasRc.setScale(2, RoundingMode.HALF_UP));
        dto.setEfectividadCobro(efectividadCobro);
        dto.setSaldoPendienteReal(saldoReal);
        dto.setDsoPonderadoDias(obtenerDsoPonderadoGlobal());

        // Campos legados por compatibilidad
        dto.setCobranzaEfectiva(dto.getTotalCobranzas());
        dto.setDeudaNeta(dto.getSaldoPendienteReal());
        BigDecimal perdidaAsumida = debitosNc.subtract(refacturacionNd);
        if (perdidaAsumida.compareTo(BigDecimal.ZERO) < 0) {
            perdidaAsumida = BigDecimal.ZERO;
        }
        dto.setPerdidaAsumida(perdidaAsumida.setScale(2, RoundingMode.HALF_UP));
        dto.setCantidadComprobantes(cantFacturas);

        return dto;
    }

    public PaginatedResponseDTO<DirectorioGrupoFacturaDTO> obtenerGruposFacturasPaginado(
            String codigoCobertura, String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta, int page, int size) {
        int pageIndex = Math.max(0, page);
        int pageSize = size > 0 ? size : 50;
        int offset = pageIndex * pageSize;

        StringBuilder whereSql = new StringBuilder("""
                    FROM cabecera c
                    WHERE c.id NOT IN (SELECT id FROM mv_ids_anulados)
                """);
        if (tipoDoc != null && !tipoDoc.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            appendFiltroTipoDoc(whereSql, "c.tipo", tipoDoc);
        } else {
            whereSql.append(
                    " AND (UPPER(TRIM(c.tipo)) IN ('FC', 'FCE', 'FCA', 'FAC', 'FR') OR UPPER(TRIM(c.tipo)) LIKE 'FC%')");
        }
        whereSql.append(
                " AND (UPPER(TRIM(c.tipo)) NOT IN ('FC', 'FCE', 'FCA', 'FAC', 'FR') AND UPPER(TRIM(c.tipo)) NOT LIKE 'FC%' OR c.ptovta IN (30, 31, 32, 36, 53))");
        aplicarFiltrosCabeceraPeriodo(whereSql, "c", null, codigoCobertura, fechaDesde, fechaHasta);

        String countSql = "SELECT COUNT(c.id) " + whereSql;
        Query countQuery = crearQueryConFiltros(countSql, codigoCobertura, tipoDoc, fechaDesde, fechaHasta);

        long totalElements = 0L;
        try {
            Object countRes = countQuery.getSingleResult();
            if (countRes instanceof Number) {
                totalElements = ((Number) countRes).longValue();
            }
        } catch (Exception e) {
            log.warn("No se pudo obtener el COUNT previo para grupos de facturas: {}", e.getMessage());
        }

        String dataSql = """
                    SELECT c.id, c.tipo, c.letra, c.ptovta, c.numero, c.fecha, c.periodo,
                           c.codigo_cobertura, c.cobertura, c.asociadogrupo, c.debe, c.id_estado
                """ + whereSql
                + " ORDER BY COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) DESC, c.fecha DESC, c.numero DESC LIMIT :limit OFFSET :offset";

        Query query = crearQueryConFiltros(dataSql, codigoCobertura, tipoDoc, fechaDesde, fechaHasta);
        query.setParameter("limit", pageSize);
        query.setParameter("offset", offset);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = query.getResultList();

        if (totalElements == 0 && rows != null && !rows.isEmpty()) {
            totalElements = rows.size() + (long) offset;
        }

        List<DirectorioGrupoFacturaDTO> resultado = new ArrayList<>();
        Set<Long> grupoIds = new HashSet<>();

        for (Object[] r : rows) {
            DirectorioGrupoFacturaDTO dto = new DirectorioGrupoFacturaDTO();
            Long id = r[0] != null ? ((Number) r[0]).longValue() : null;
            dto.setId(id);
            dto.setTipo(r[1] != null ? r[1].toString() : "FC");
            dto.setLetra(r[2] != null ? r[2].toString() : "");
            dto.setPtovta(r[3] != null ? ((Number) r[3]).intValue() : 0);
            dto.setNumero(r[4] != null ? ((Number) r[4]).intValue() : 0);
            dto.setFecha(convertirALocalDate(r[5]));
            dto.setPeriodo(convertirALocalDate(r[6]));
            dto.setCodigoCobertura(r[7] != null ? r[7].toString() : "");
            dto.setCobertura(r[8] != null ? r[8].toString() : "");
            dto.setAsociadogrupo(r[9] != null ? ((Number) r[9]).longValue() : id);
            dto.setTotalFacturado(r[10] != null ? new BigDecimal(r[10].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO);
            dto.setIdEstado(r[11] != null ? ((Number) r[11]).intValue() : 1);

            Long idGrupo = dto.getAsociadogrupo() != null ? dto.getAsociadogrupo() : id;
            if (idGrupo != null) {
                grupoIds.add(idGrupo);
            }
            resultado.add(dto);
        }

        // Carga BATCH de todas las familias de cabecera en una sola consulta
        Map<Long, List<Cabecera>> familiaPorGrupo = new HashMap<>();
        Set<Long> ncCabeceraIds = new HashSet<>();
        Set<Long> ndCabeceraIds = new HashSet<>();

        Map<Long, Cabecera> cabecerasPorId = new HashMap<>();
        if (!grupoIds.isEmpty()) {
            List<Cabecera> todasLasFamilias = new ArrayList<>(
                    cabeceraRepository.findByGrupoOrAsociadogrupoOrIdIn(grupoIds));
            Set<Long> idsCargados = todasLasFamilias.stream().map(Cabecera::getId).filter(Objects::nonNull)
                    .collect(Collectors.toSet());
            if (!idsCargados.isEmpty()) {
                List<Cabecera> hijosExtras = cabeceraRepository.findByAsociadoIn(idsCargados);
                for (Cabecera hExtra : hijosExtras) {
                    if (hExtra.getId() != null && idsCargados.add(hExtra.getId())) {
                        todasLasFamilias.add(hExtra);
                    }
                }
            }

            todasLasFamilias = filtrarComprobantesPorPtoVtaFactura(todasLasFamilias);
            Map<Long, List<CabeceraBase>> familiasConexas = agruparComprobantesPorFamilia(todasLasFamilias);
            for (Cabecera c : todasLasFamilias) {
                if (c.getId() != null)
                    cabecerasPorId.put(c.getId(), c);
                String t = resolverTipoBase(c.getTipo());
                if ("NC".equalsIgnoreCase(t) && c.getId() != null) {
                    ncCabeceraIds.add(c.getId());
                } else if ("ND".equalsIgnoreCase(t) && c.getId() != null) {
                    ndCabeceraIds.add(c.getId());
                }
            }

            for (List<CabeceraBase> miembrosFam : familiasConexas.values()) {
                for (Long gId : grupoIds) {
                    boolean coincide = miembrosFam.stream().anyMatch(m -> Objects.equals(m.getId(), gId)
                            || Objects.equals(m.getAsociadogrupo(), gId) || Objects.equals(m.getGrupo(), gId));
                    if (coincide) {
                        for (CabeceraBase m : miembrosFam) {
                            if (m instanceof Cabecera cCab) {
                                List<Cabecera> famList = familiaPorGrupo.computeIfAbsent(gId, k -> new ArrayList<>());
                                if (famList.stream()
                                        .noneMatch(existente -> Objects.equals(existente.getId(), cCab.getId()))) {
                                    famList.add(cCab);
                                }
                            }
                        }
                    }
                }
            }
        }

        // Detección de NCs que contienen prestaciones de las facturas paginadas
        // (multi-factura)
        Set<Long> facturaIds = resultado.stream().map(DirectorioGrupoFacturaDTO::getId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, Set<Long>> ncsPorFacturaIdExtra = new HashMap<>();
        Set<Long> ncCabeceraIdsExtras = new HashSet<>();
        if (!facturaIds.isEmpty()) {
            List<Object[]> filasNcFc = notaDeCreditoRepository.findNcCabeceraIdsPorFacturaIds(facturaIds);
            for (Object[] fila : filasNcFc) {
                if (fila != null && fila.length >= 2 && fila[0] != null && fila[1] != null) {
                    Long idNc = ((Number) fila[0]).longValue();
                    Long idFc = ((Number) fila[1]).longValue();
                    ncsPorFacturaIdExtra.computeIfAbsent(idFc, k -> new HashSet<>()).add(idNc);
                    ncCabeceraIdsExtras.add(idNc);
                }
            }
        }

        if (!ncCabeceraIdsExtras.isEmpty()) {
            ncCabeceraIds.addAll(ncCabeceraIdsExtras);
            Set<Long> idsNcFaltantes = ncCabeceraIdsExtras.stream().filter(idNc -> !cabecerasPorId.containsKey(idNc))
                    .collect(Collectors.toSet());
            if (!idsNcFaltantes.isEmpty()) {
                List<Cabecera> ncExtras = cabeceraRepository.findAllById(idsNcFaltantes);
                for (Cabecera c : ncExtras) {
                    if (c.getId() != null)
                        cabecerasPorId.put(c.getId(), c);
                }
            }
        }

        // Carga BATCH de Notas de Crédito
        Map<Long, List<NotaDeCredito>> ncsPorCabeceraId = new HashMap<>();
        if (!ncCabeceraIds.isEmpty()) {
            List<NotaDeCredito> todasNcs = notaDeCreditoRepository.findByCabecera_IdIn(ncCabeceraIds);
            for (NotaDeCredito nc : todasNcs) {
                try {
                    if (nc.getCabecera() != null && nc.getCabecera().getId() != null) {
                        ncsPorCabeceraId.computeIfAbsent(nc.getCabecera().getId(), k -> new ArrayList<>()).add(nc);
                    }
                } catch (Exception ignored) {
                }
            }
        }

        // Carga BATCH de Notas de Débito
        Map<Long, List<NotaDeDebito>> ndsPorCabeceraId = new HashMap<>();
        if (!ndCabeceraIds.isEmpty()) {
            List<NotaDeDebito> todasNds = notaDeDebitoRepository.findByCabecera_IdIn(ndCabeceraIds);
            for (NotaDeDebito nd : todasNds) {
                try {
                    if (nd.getCabecera() != null && nd.getCabecera().getId() != null) {
                        ndsPorCabeceraId.computeIfAbsent(nd.getCabecera().getId(), k -> new ArrayList<>()).add(nd);
                    }
                } catch (Exception ignored) {
                }
            }
        }

        // Mapeo en memoria (0 consultas SQL adicionales)
        for (DirectorioGrupoFacturaDTO dto : resultado) {
            Long idGrupo = dto.getAsociadogrupo() != null ? dto.getAsociadogrupo() : dto.getId();
            List<Cabecera> familiaBase = familiaPorGrupo.getOrDefault(idGrupo, Collections.emptyList());
            List<Cabecera> familia = new ArrayList<>(familiaBase);

            // Anexar NCs multi-factura vinculadas a las prestaciones de esta factura
            Set<Long> ncIdsExtrasDeEstaFc = ncsPorFacturaIdExtra.getOrDefault(dto.getId(), Collections.emptySet());
            for (Long extraNcId : ncIdsExtrasDeEstaFc) {
                if (familia.stream().noneMatch(c -> Objects.equals(c.getId(), extraNcId))) {
                    Cabecera cExtra = cabecerasPorId.get(extraNcId);
                    if (cExtra != null) {
                        familia.add(cExtra);
                    }
                }
            }

            Set<Long> idsAnuladosGrupo = identificarComprobantesAnulados15Dias(familia, null);

            List<DirectorioComprobanteDTO> derivados = new ArrayList<>();
            BigDecimal sumaAceptado = BigDecimal.ZERO;
            BigDecimal sumaNoAceptado = BigDecimal.ZERO;
            BigDecimal sumaCobranza = BigDecimal.ZERO;
            int cantRefacturaciones = 0;

            for (Cabecera c : familia) {
                if (Objects.equals(c.getId(), dto.getId()))
                    continue; // omitir la propia factura raíz
                if (c.getId() != null && idsAnuladosGrupo.contains(c.getId()))
                    continue; // omitir comprobantes anulados <= 15 días

                String t = resolverTipoBase(c.getTipo());
                DirectorioComprobanteDTO derivado = new DirectorioComprobanteDTO();
                derivado.setId(c.getId());
                derivado.setTipo(c.getTipo());
                derivado.setLetra(c.getLetra());
                derivado.setPtovta(c.getPtovta());
                derivado.setNumero(c.getNumero());
                derivado.setFecha(c.getFecha());

                if ("NC".equalsIgnoreCase(t)) {
                    derivado.setOrigenTipo("DEB");
                    List<NotaDeCredito> ncs = ncsPorCabeceraId.getOrDefault(c.getId(), Collections.emptyList());

                    BigDecimal debAcep = BigDecimal.ZERO;
                    BigDecimal debNoAcep = BigDecimal.ZERO;
                    for (NotaDeCredito nc : ncs) {
                        // Prorrateo multi-factura: Solo sumar débitos cuyas prestaciones correspondan a
                        // ESTA factura
                        Long idFacturaPrestacion = null;
                        try {
                            if (nc.getPrestacion() != null && nc.getPrestacion().getCabecera() != null) {
                                idFacturaPrestacion = nc.getPrestacion().getCabecera().getId();
                            }
                        } catch (Exception ignored) {
                        }

                        if (idFacturaPrestacion == null || Objects.equals(idFacturaPrestacion, dto.getId())) {
                            BigDecimal imp = nc.getImporteDebitado() != null ? nc.getImporteDebitado()
                                    : BigDecimal.ZERO;
                            BigDecimal ref = nc.getImportederefactura() != null ? nc.getImportederefactura()
                                    : BigDecimal.ZERO;
                            if (Boolean.TRUE.equals(nc.getDebitoaceptado())) {
                                BigDecimal acep = imp.subtract(ref).max(BigDecimal.ZERO);
                                debAcep = debAcep.add(acep);
                                debNoAcep = debNoAcep.add(imp.subtract(acep));
                            } else {
                                debNoAcep = debNoAcep.add(imp);
                            }
                        }
                    }

                    BigDecimal totalNcEstaFc = debAcep.add(debNoAcep);
                    // Si era una NC extra pero no tiene débitos para esta factura, no la agregamos
                    if (totalNcEstaFc.compareTo(BigDecimal.ZERO) == 0 && ncIdsExtrasDeEstaFc.contains(c.getId())) {
                        continue;
                    }

                    derivado.setDebitoAceptado(debAcep);
                    derivado.setDebitoNoAceptado(debNoAcep);
                    derivado.setTotal(totalNcEstaFc);
                    sumaAceptado = sumaAceptado.add(debAcep);
                    sumaNoAceptado = sumaNoAceptado.add(debNoAcep);
                } else if ("ND".equalsIgnoreCase(t)) {
                    derivado.setOrigenTipo("REF");
                    cantRefacturaciones++;

                    List<NotaDeDebito> nds = ndsPorCabeceraId.getOrDefault(c.getId(), Collections.emptyList());
                    BigDecimal totalRef = nds.stream()
                            .map(NotaDeDebito::getImporterefactura)
                            .filter(Objects::nonNull)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    if (totalRef.compareTo(BigDecimal.ZERO) == 0 && c.getDebe() != null) {
                        totalRef = c.getDebe();
                    }
                    derivado.setRefacturado(totalRef);
                    derivado.setTotal(totalRef);
                } else if ("RC".equalsIgnoreCase(t)) {
                    derivado.setOrigenTipo("COB");
                    BigDecimal montoCob = c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0
                            ? c.getHaber()
                            : (c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO);
                    derivado.setTotal(montoCob);
                    sumaCobranza = sumaCobranza.add(montoCob);
                }

                derivados.add(derivado);
            }

            // Ordenar derivados por fecha
            derivados.sort((d1, d2) -> {
                if (d1.getFecha() != null && d2.getFecha() != null) {
                    return d1.getFecha().compareTo(d2.getFecha());
                }
                return 0;
            });

            dto.setComprobantesDerivados(derivados);
            dto.setTotalDebitadoAceptado(sumaAceptado.setScale(2, RoundingMode.HALF_UP));
            dto.setTotalDebitadoNoAceptado(sumaNoAceptado.setScale(2, RoundingMode.HALF_UP));
            dto.setTotalCobranza(sumaCobranza.setScale(2, RoundingMode.HALF_UP));
            dto.setCantidadRefacturaciones(cantRefacturaciones);
        }

        return new PaginatedResponseDTO<>(resultado, totalElements, pageIndex, pageSize);
    }

    public List<DirectorioGrupoFacturaDTO> obtenerGruposFacturas(String codigoCobertura, String tipoDoc,
            LocalDate fechaDesde, LocalDate fechaHasta) {
        return obtenerGruposFacturasPaginado(codigoCobertura, tipoDoc, fechaDesde, fechaHasta, 0, 200).getContent();
    }

    private static final String CTE_ANULADOS_15D_CON_FC_MADRE = """
            WITH fc_madre AS (
                SELECT DISTINCT ON (COALESCE(c_fc.asociadogrupo, c_fc.grupo))
                    COALESCE(c_fc.asociadogrupo, c_fc.grupo) AS gid,
                    c_fc.id,
                    c_fc.periodo,
                    c_fc.fecha,
                    c_fc.codigo_cobertura,
                    c_fc.cobertura,
                    c_fc.tipo,
                    c_fc.letra,
                    c_fc.ptovta,
                    c_fc.numero
                FROM cabecera c_fc
                WHERE UPPER(TRIM(c_fc.tipo)) IN ('FC','FAC','FCE','FCA')
                  AND c_fc.ptovta IN (30, 31, 32, 36, 53)
                  AND COALESCE(c_fc.asociadogrupo, c_fc.grupo) IS NOT NULL
                  AND c_fc.id NOT IN (SELECT id FROM mv_ids_anulados)
                ORDER BY COALESCE(c_fc.asociadogrupo, c_fc.grupo), c_fc.fecha ASC, c_fc.id ASC
            )
            """;

    @Cacheable(CacheConfig.CACHE_MOTIVOS)
    public PaginatedResponseDTO<DirectorioMotivoDebitoDTO> obtenerDistribucionMotivosPaginado(
            String codigoCobertura, String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta, int page, int size) {
        return obtenerDistribucionMotivosPaginado(codigoCobertura, tipoDoc, fechaDesde, fechaHasta, "periodo", page, size);
    }

    public PaginatedResponseDTO<DirectorioMotivoDebitoDTO> obtenerDistribucionMotivosPaginado(
            String codigoCobertura, String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta, String criterioFecha, int page, int size) {
        int pageIndex = Math.max(0, page);
        int pageSize = size > 0 ? size : 1000;
        int offset = pageIndex * pageSize;

        String nombreCobertura = null;
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            for (DirectorioCoberturaDTO c : getCoberturasDisponiblesProxy()) {
                if (c.getCodigo().equalsIgnoreCase(codigoCobertura.trim())) {
                    nombreCobertura = c.getNombre() != null ? c.getNombre().trim().toLowerCase() : null;
                    break;
                }
            }
        }

        StringBuilder whereSql = new StringBuilder(
                """
                            FROM notadecredito nc
                            LEFT JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
                            LEFT JOIN amb_liquidado al ON nc.id_prestacion = al.id
                            LEFT JOIN cabecera c_fc ON al.idcabecera = c_fc.id
                            LEFT JOIN fc_madre fc ON COALESCE(c_nc.asociadogrupo, c_nc.grupo) = fc.gid
                            WHERE nc.motivodedebito IS NOT NULL
                              AND TRIM(nc.motivodedebito) <> ''
                              AND (c_nc.id IS NULL OR c_nc.id NOT IN (SELECT id FROM mv_ids_anulados))
                              AND (NULLIF(TRIM(c_nc.codigo_cobertura), '') IS NULL OR NULLIF(TRIM(fc.codigo_cobertura), '') IS NULL OR UPPER(TRIM(c_nc.codigo_cobertura)) = UPPER(TRIM(fc.codigo_cobertura)))
                              AND (c_fc.id IS NULL OR (c_fc.id NOT IN (SELECT id FROM mv_ids_anulados) AND c_fc.ptovta IN (30, 31, 32, 36, 53)))
                              AND (
                                  c_nc.asociado IS NULL
                                  OR NOT EXISTS (
                                      SELECT 1 FROM cabecera c_asoc
                                      WHERE (c_asoc.id = c_nc.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c_nc.asociado))
                                        AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                        AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                  )
                              )
                        """);

        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            if (nombreCobertura != null) {
                whereSql.append(
                        " AND (c_nc.codigo_cobertura = :codigoCobertura OR c_fc.codigo_cobertura = :codigoCobertura OR fc.codigo_cobertura = :codigoCobertura OR LOWER(TRIM(c_nc.cobertura)) = :nombreCob OR LOWER(TRIM(c_fc.cobertura)) = :nombreCob OR LOWER(TRIM(fc.cobertura)) = :nombreCob)");
            } else {
                whereSql.append(
                        " AND (c_nc.codigo_cobertura = :codigoCobertura OR c_fc.codigo_cobertura = :codigoCobertura OR fc.codigo_cobertura = :codigoCobertura)");
            }
        }
        if (tipoDoc != null && !tipoDoc.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            List<String> tipos = resolverTiposDocExpandidos(tipoDoc);
            if (!tipos.isEmpty()) {
                String inClause = formatInClause(tipos);
                whereSql.append(" AND (UPPER(TRIM(c_nc.tipo)) IN (").append(inClause)
                        .append(") OR UPPER(TRIM(c_fc.tipo)) IN (").append(inClause)
                        .append(") OR UPPER(TRIM(fc.tipo)) IN (").append(inClause).append("))");
            }
        }

        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty())
                ? criterioFecha.trim().toLowerCase()
                : "periodo";

        if ("fecha".equals(criterio)) {
            whereSql.append(" AND COALESCE(c_fc.fecha, fc.fecha) IS NOT NULL");
            whereSql.append(" AND fc.gid IS NOT NULL");
            if (fechaDesde != null) {
                whereSql.append(" AND COALESCE(c_fc.fecha, fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                whereSql.append(" AND COALESCE(c_fc.fecha, fc.fecha) <= :fechaHasta");
            }
        } else if ("analisis".equals(criterio)) {
            whereSql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) IS NOT NULL");
            if (fechaDesde != null) {
                whereSql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                whereSql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) <= :fechaHasta");
            }
        } else {
            // "periodo" por defecto
            whereSql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) IS NOT NULL");
            whereSql.append(" AND fc.gid IS NOT NULL");
            if (fechaDesde != null) {
                whereSql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                whereSql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) <= :fechaHasta");
            }
        }

        String countSql = CTE_ANULADOS_15D_CON_FC_MADRE + """
                    SELECT COUNT(DISTINCT TRIM(nc.motivodedebito)),
                           COALESCE(SUM(COALESCE(nc.importedebitado, 0)), 0)
                """ + whereSql;

        Query qCount = crearQueryConFiltrosDetalle(countSql, null, codigoCobertura, nombreCobertura, tipoDoc,
                fechaDesde, fechaHasta);

        long totalElements = 0L;
        BigDecimal granTotalDebitado = BigDecimal.ZERO;
        try {
            Object res = qCount.getSingleResult();
            if (res instanceof Object[]) {
                Object[] arr = (Object[]) res;
                if (arr.length > 0 && arr[0] instanceof Number) {
                    totalElements = ((Number) arr[0]).longValue();
                }
                if (arr.length > 1 && arr[1] != null) {
                    granTotalDebitado = new BigDecimal(arr[1].toString());
                }
            }
        } catch (Exception e) {
            log.warn("No se pudo obtener el COUNT/SUM global para motivos: {}", e.getMessage());
        }

        String dataSql = CTE_ANULADOS_15D_CON_FC_MADRE + """
                    SELECT TRIM(nc.motivodedebito) AS motivo,
                           SUM(COALESCE(nc.importedebitado, 0)) AS montoTotal,
                           COUNT(nc.id) AS cantidadCasos,
                           SUM(
                             CASE
                               WHEN nc.debitoaceptado = true THEN GREATEST(0, COALESCE(nc.importedebitado, 0) - COALESCE(nc.importederefactura, 0))
                               ELSE 0
                             END
                           ) AS montoAceptado,
                           SUM(COALESCE(nc.importederefactura, 0)) AS montoRefacturado
                """ + whereSql
                + " GROUP BY TRIM(nc.motivodedebito) ORDER BY montoTotal DESC LIMIT :limit OFFSET :offset";

        Query q = crearQueryConFiltrosDetalle(dataSql, null, codigoCobertura, nombreCobertura, tipoDoc, fechaDesde,
                fechaHasta);
        q.setParameter("limit", pageSize);
        q.setParameter("offset", offset);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = q.getResultList();

        List<DirectorioMotivoDebitoDTO> lista = new ArrayList<>();
        BigDecimal sumaPagina = BigDecimal.ZERO;

        if (rows != null) {
            for (Object[] r : rows) {
                String motivo = r[0] != null ? r[0].toString() : "Sin Especificar";
                BigDecimal monto = r[1] != null ? new BigDecimal(r[1].toString()) : BigDecimal.ZERO;
                long casos = r[2] != null ? ((Number) r[2]).longValue() : 0L;
                BigDecimal mtoAcep = r.length > 3 && r[3] != null
                        ? new BigDecimal(r[3].toString()).setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO;
                BigDecimal mtoRef = r.length > 4 && r[4] != null
                        ? new BigDecimal(r[4].toString()).setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO;

                sumaPagina = sumaPagina.add(monto);

                BigDecimal porcAcep = BigDecimal.ZERO;
                BigDecimal porcRef = BigDecimal.ZERO;
                if (monto.compareTo(BigDecimal.ZERO) > 0) {
                    porcAcep = mtoAcep
                            .multiply(BigDecimal.valueOf(100))
                            .divide(monto, 2, RoundingMode.HALF_UP)
                            .min(BigDecimal.valueOf(100));
                    porcRef = mtoRef
                            .multiply(BigDecimal.valueOf(100))
                            .divide(monto, 2, RoundingMode.HALF_UP)
                            .min(BigDecimal.valueOf(100));
                }

                DirectorioMotivoDebitoDTO dto = new DirectorioMotivoDebitoDTO(motivo,
                        monto.setScale(2, RoundingMode.HALF_UP), BigDecimal.ZERO, casos);
                dto.setMontoAceptado(mtoAcep);
                dto.setMontoRefacturado(mtoRef);
                dto.setPorcentajeAceptados(porcAcep);
                dto.setPorcentajeRefacturados(porcRef);
                lista.add(dto);
            }
        }

        if (totalElements == 0 && rows != null && !rows.isEmpty()) {
            totalElements = rows.size() + (long) offset;
        }
        if (granTotalDebitado.compareTo(BigDecimal.ZERO) <= 0) {
            granTotalDebitado = sumaPagina;
        }

        // Calcular porcentajes contra el granTotalDebitado del universo total filtrado
        if (granTotalDebitado.compareTo(BigDecimal.ZERO) > 0) {
            for (DirectorioMotivoDebitoDTO item : lista) {
                BigDecimal porc = item.getMontoTotal()
                        .multiply(BigDecimal.valueOf(100))
                        .divide(granTotalDebitado, 2, RoundingMode.HALF_UP);
                item.setPorcentaje(porc);
            }
        }

        return new PaginatedResponseDTO<>(lista, totalElements, pageIndex, pageSize);
    }

    public List<DirectorioMotivoDebitoDTO> obtenerDistribucionMotivos(String codigoCobertura, String tipoDoc,
            LocalDate fechaDesde, LocalDate fechaHasta) {
        return obtenerDistribucionMotivosPaginado(codigoCobertura, tipoDoc, fechaDesde, fechaHasta, 0, 100)
                .getContent();
    }

    public PaginatedResponseDTO<DirectorioPrestacionDetalleDTO> obtenerPrestacionesPorMotivoPaginado(
            String motivo, String codigoCobertura, String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta, int page,
            int size) {
        return obtenerPrestacionesPorMotivoPaginado(motivo, codigoCobertura, tipoDoc, fechaDesde, fechaHasta, "periodo", page, size);
    }

    public PaginatedResponseDTO<DirectorioPrestacionDetalleDTO> obtenerPrestacionesPorMotivoPaginado(
            String motivo, String codigoCobertura, String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta, String criterioFecha, int page,
            int size) {
        int pageIndex = Math.max(0, page);
        int pageSize = size > 0 ? size : 50;
        int offset = pageIndex * pageSize;
        String nombreCobertura = null;
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            for (DirectorioCoberturaDTO c : getCoberturasDisponiblesProxy()) {
                if (c.getCodigo().equalsIgnoreCase(codigoCobertura.trim())) {
                    nombreCobertura = c.getNombre() != null ? c.getNombre().trim().toLowerCase() : null;
                    break;
                }
            }
        }

        String cteSql = """
                            WITH fc_madre AS (
                                SELECT DISTINCT ON (COALESCE(asociadogrupo, grupo))
                                    COALESCE(asociadogrupo, grupo) AS gid,
                                    COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = cabecera.id), periodo) AS periodo,
                                    fecha,
                                    codigo_cobertura,
                                    cobertura,
                                    tipo,
                                    letra,
                                    ptovta,
                                    numero
                                FROM cabecera
                                WHERE UPPER(TRIM(tipo)) IN ('FC','FAC','FCE','FCA')
                                  AND ptovta IN (30, 31, 32, 36, 53)
                                  AND COALESCE(asociadogrupo, grupo) IS NOT NULL
                                  AND id NOT IN (SELECT id FROM mv_ids_anulados)
                                ORDER BY COALESCE(asociadogrupo, grupo), fecha ASC, id ASC
                            )
                        """;

        String selectColumns = """
                            SELECT COALESCE(al.id, nc.id) AS id,
                                   al.paciente, al.carnet, al.plan, al.efector,
                                   CASE
                                       WHEN al.medico IS NOT NULL AND TRIM(al.medico) <> '' AND UPPER(TRIM(al.medico)) <> 'NO ESPECIFICADO'
                                           THEN TRIM(al.medico)
                                       WHEN al.efector IS NOT NULL AND TRIM(al.efector) <> '' AND UPPER(TRIM(al.efector)) <> 'NO ESPECIFICADO'
                                           THEN TRIM(al.efector)
                                       WHEN al.grupo IS NOT NULL AND TRIM(al.grupo) <> ''
                                           THEN 'Sin médico asignado - ' || TRIM(al.grupo)
                                       ELSE 'Sin médico asignado'
                                   END AS medico,
                                   al.fecha AS fechaPrestacion,
                                   al.codigo, al.descripcion,
                                   COALESCE(c_nc.tipo, c_fc.tipo, fc.tipo) AS tipoDoc,
                                   COALESCE(c_nc.letra, c_fc.letra, fc.letra) AS letraDoc,
                                   COALESCE(c_nc.ptovta, c_fc.ptovta, fc.ptovta) AS ptovtaDoc,
                                   COALESCE(c_nc.numero, c_fc.numero, fc.numero) AS numeroDoc,
                                   COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_nc.periodo, c_fc.fecha, fc.fecha, c_nc.fecha) AS fechaDoc,
                                   nc.motivodedebito, nc.comentarios_debito,
                                   nc.importedebitado, nc.debitoaceptado,
                                   COALESCE(
                                       CASE 
                                           WHEN UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), ''), 'AMBULATORIOS')) LIKE 'INTERN%' 
                                           THEN NULLIF(TRIM(al.operador_liquida), '') 
                                           ELSE NULLIF(TRIM(al.operador), '') 
                                       END,
                                       NULLIF(TRIM(al.operador), ''),
                                       NULLIF(TRIM(al.operador_liquida), ''),
                                       'Sin operador asignado'
                                   ) AS operador,
                                   nc.motivoderefactura,
                                   nc.importederefactura,
                                   nc.prestacionenglobante,
                                   nc.usuario,
                                   nc.comentarios,
                                   nc.fecha_registro::date AS nc_fecha_registro,
                                   c_nc.tipo AS nc_tipo,
                                   c_nc.letra AS nc_letra,
                                   c_nc.ptovta AS nc_ptovta,
                                   c_nc.numero AS nc_numero,
                                   c_nc.fecha AS nc_fecha,
                                   c_nc.periodo AS nc_periodo,
                                   c_nc.debe AS nc_debe,
                                   c_nc.haber AS nc_haber,
                                   c_nc.tiporegistro AS nc_tiporegistro,
                                   c_nc.codigo_cobertura AS nc_codigo_cobertura,
                                   c_nc.cobertura AS nc_cobertura,
                                   al.nro_doc,
                                   al.hc,
                                   al.cantidad,
                                   al.coseguro,
                                   al.reintegro,
                                   al.imp_no_cubierto,
                                   COALESCE(c_fc.periodo, fc.periodo, DATE_TRUNC('month', al.fecha)::date) AS al_periodo,
                                   al.especialista,
                                   al.ayudantes,
                                   al.anestesista,
                                   al.gastos,
                                   al.iva,
                                   al.total,
                                   al.total_neto,
                                   al.nro_internacion,
                                   al.fecha_ingreso,
                                   al.fecha_egreso,
                                   al.ope_recepcion,
                                   al.vo,
                                   al.especialidad,
                                   al.serv_espe,
                                   al.derivador,
                                   al.grupo,
                                   al.centrocosto,
                                   al.tipo_internacion,
                                   al.prog_urg,
                                   al.operador_liquida,
                                   COALESCE(c_fc.tipo, fc.tipo) AS fc_tipo,
                                   COALESCE(c_fc.letra, fc.letra) AS fc_letra,
                                   COALESCE(c_fc.ptovta, fc.ptovta) AS fc_ptovta,
                                   COALESCE(c_fc.numero, fc.numero) AS fc_numero,
                                   COALESCE(c_fc.fecha, fc.fecha) AS fc_fecha,
                                   COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo) AS fc_periodo,
                                   c_fc.debe AS fc_debe,
                                   c_fc.haber AS fc_haber
                        """;

        StringBuilder fromWhereSql = new StringBuilder(
                """
                            FROM notadecredito nc
                            LEFT JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
                            LEFT JOIN amb_liquidado al ON nc.id_prestacion = al.id
                            LEFT JOIN cabecera c_fc ON al.idcabecera = c_fc.id
                            LEFT JOIN fc_madre fc ON COALESCE(c_nc.asociadogrupo, c_nc.grupo) = fc.gid
                        """);

        if (motivo == null || motivo.trim().isEmpty() || "Sin Especificar".equalsIgnoreCase(motivo.trim())
                || "Sin motivo especificado".equalsIgnoreCase(motivo.trim())) {
            fromWhereSql.append(" WHERE (nc.motivodedebito IS NULL OR TRIM(nc.motivodedebito) = '')");
        } else {
            fromWhereSql.append(" WHERE LOWER(TRIM(nc.motivodedebito)) = LOWER(TRIM(:motivo))");
        }
        fromWhereSql.append(" AND (c_nc.id IS NULL OR c_nc.id NOT IN (SELECT id FROM mv_ids_anulados))");
        fromWhereSql.append(" AND (NULLIF(TRIM(c_nc.codigo_cobertura), '') IS NULL OR NULLIF(TRIM(fc.codigo_cobertura), '') IS NULL OR UPPER(TRIM(c_nc.codigo_cobertura)) = UPPER(TRIM(fc.codigo_cobertura)))");
        fromWhereSql.append(
                " AND (c_fc.id IS NULL OR (c_fc.id NOT IN (SELECT id FROM mv_ids_anulados) AND c_fc.ptovta IN (30, 31, 32, 36, 53)))");
        fromWhereSql.append(
                """
                            AND (
                                c_nc.asociado IS NULL
                                OR NOT EXISTS (
                                    SELECT 1 FROM cabecera c_asoc
                                    WHERE (c_asoc.id = c_nc.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c_nc.asociado))
                                      AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                      AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                )
                            )
                        """);

        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            if (nombreCobertura != null) {
                fromWhereSql.append(
                        " AND (c_nc.codigo_cobertura = :codigoCobertura OR c_fc.codigo_cobertura = :codigoCobertura OR fc.codigo_cobertura = :codigoCobertura OR LOWER(TRIM(c_nc.cobertura)) = :nombreCob OR LOWER(TRIM(c_fc.cobertura)) = :nombreCob OR LOWER(TRIM(fc.cobertura)) = :nombreCob)");
            } else {
                fromWhereSql.append(
                        " AND (c_nc.codigo_cobertura = :codigoCobertura OR c_fc.codigo_cobertura = :codigoCobertura OR fc.codigo_cobertura = :codigoCobertura)");
            }
        }
        if (tipoDoc != null && !tipoDoc.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            List<String> tipos = resolverTiposDocExpandidos(tipoDoc);
            if (!tipos.isEmpty()) {
                String inClause = formatInClause(tipos);
                fromWhereSql.append(" AND (UPPER(TRIM(c_nc.tipo)) IN (").append(inClause)
                        .append(") OR UPPER(TRIM(c_fc.tipo)) IN (").append(inClause)
                        .append(") OR UPPER(TRIM(fc.tipo)) IN (").append(inClause).append("))");
            }
        }
        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty())
                ? criterioFecha.trim().toLowerCase()
                : "periodo";

        if ("fecha".equals(criterio)) {
            fromWhereSql.append(" AND COALESCE(c_fc.fecha, fc.fecha) IS NOT NULL");
            fromWhereSql.append(" AND fc.gid IS NOT NULL");
            if (fechaDesde != null) {
                fromWhereSql.append(" AND COALESCE(c_fc.fecha, fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                fromWhereSql.append(" AND COALESCE(c_fc.fecha, fc.fecha) <= :fechaHasta");
            }
        } else if ("analisis".equals(criterio)) {
            fromWhereSql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) IS NOT NULL");
            if (fechaDesde != null) {
                fromWhereSql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                fromWhereSql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) <= :fechaHasta");
            }
        } else {
            // "periodo" por defecto
            fromWhereSql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) IS NOT NULL");
            fromWhereSql.append(" AND fc.gid IS NOT NULL");
            if (fechaDesde != null) {
                fromWhereSql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                fromWhereSql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) <= :fechaHasta");
            }
        }
        // Consulta COUNT previa
        String countSql = cteSql + " SELECT COUNT(nc.id) " + fromWhereSql;

        long totalElements = 0L;
        try {
            Query qCount = crearQueryConFiltrosDetalle(countSql, motivo, codigoCobertura, nombreCobertura, tipoDoc,
                    fechaDesde, fechaHasta);
            Object countRes = qCount.getSingleResult();
            if (countRes instanceof Number) {
                totalElements = ((Number) countRes).longValue();
            }
        } catch (Exception e) {
            log.warn("No se pudo obtener el COUNT previo para prestaciones por motivo: {}", e.getMessage());
        }

        String dataSql = cteSql + selectColumns + fromWhereSql
                + " ORDER BY COALESCE(c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) DESC, nc.id DESC LIMIT :limit OFFSET :offset";

        Query q = crearQueryConFiltrosDetalle(dataSql, motivo, codigoCobertura, nombreCobertura, tipoDoc,
                fechaDesde, fechaHasta);
        q.setParameter("limit", pageSize);
        q.setParameter("offset", offset);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = q.getResultList();

        if (totalElements == 0 && rows != null && !rows.isEmpty()) {
            totalElements = rows.size() + (long) offset;
        }

        List<DirectorioPrestacionDetalleDTO> lista = new ArrayList<>();

        if (rows != null) {
            for (Object[] r : rows) {
                Integer id = r[0] != null ? ((Number) r[0]).intValue() : null;
                String paciente = r[1] != null ? r[1].toString() : "";
                String carnet = r[2] != null ? r[2].toString() : "";
                String plan = r[3] != null ? r[3].toString() : "";
                String efector = r[4] != null ? r[4].toString() : "";
                String medico = r[5] != null ? r[5].toString() : "";
                LocalDate fechaPrestacion = convertirALocalDate(r[6]);
                String codigo = r[7] != null ? r[7].toString() : "";
                String descripcion = r[8] != null ? r[8].toString() : "";
                String tipoDocumento = r[9] != null ? r[9].toString() : "";
                String letraDoc = r[10] != null ? r[10].toString() : "";
                Integer ptovtaDoc = r[11] != null ? ((Number) r[11]).intValue() : null;
                Integer numeroDoc = r[12] != null ? ((Number) r[12]).intValue() : null;
                LocalDate fechaDoc = convertirALocalDate(r[13]);
                String motivoDebito = r[14] != null ? r[14].toString() : "";
                String comentariosDebito = r[15] != null ? r[15].toString() : "";
                BigDecimal importeDebitado = toBigDecimal(r[16]);
                if (importeDebitado == null) {
                    importeDebitado = BigDecimal.ZERO;
                }
                Boolean debitoAceptado = Boolean.TRUE.equals(r[17]);
                String operador = r.length > 18 && r[18] != null ? r[18].toString() : "Sin operador asignado";

                DirectorioPrestacionDetalleDTO dto = new DirectorioPrestacionDetalleDTO(
                        id, paciente, carnet, plan, efector, medico, fechaPrestacion, codigo, descripcion,
                        tipoDocumento, letraDoc, ptovtaDoc, numeroDoc, fechaDoc, motivoDebito, comentariosDebito,
                        importeDebitado, debitoAceptado, operador);

                if (r.length > 19) {
                    dto.setMotivoRefactura(toStr(r[19]));
                    dto.setImporteRefactura(toBigDecimal(r[20]));
                    dto.setPrestacionEnglobante(toStr(r[21]));
                    dto.setUsuarioAuditor(toStr(r[22]));
                    dto.setComentariosRefactura(toStr(r[23]));
                    dto.setFechaRegistroDebito(convertirALocalDate(r[24]));

                    dto.setNcTipo(toStr(r[25]));
                    dto.setNcLetra(toStr(r[26]));
                    dto.setNcPtovta(toInteger(r[27]));
                    dto.setNcNumero(toInteger(r[28]));
                    dto.setNcFechaEmision(convertirALocalDate(r[29]));
                    dto.setNcPeriodo(convertirALocalDate(r[30]));
                    dto.setNcDebe(toBigDecimal(r[31]));
                    dto.setNcHaber(toBigDecimal(r[32]));
                    dto.setNcTipoRegistro(toStr(r[33]));
                    dto.setNcCodigoCobertura(toStr(r[34]));
                    dto.setNcCobertura(toStr(r[35]));

                    dto.setNroDoc(toLong(r[36]));
                    dto.setHc(toStr(r[37]));
                    dto.setCantidad(toDouble(r[38]));
                    dto.setCoseguro(toBigDecimal(r[39]));
                    dto.setReintegro(toBigDecimal(r[40]));
                    dto.setImpNoCubierto(toBigDecimal(r[41]));
                    dto.setPeriodoPrestacion(convertirALocalDate(r[42]));
                    dto.setEspecialista(toBigDecimal(r[43]));
                    dto.setAyudantes(toBigDecimal(r[44]));
                    dto.setAnestesista(toBigDecimal(r[45]));
                    dto.setGastos(toBigDecimal(r[46]));
                    dto.setIva(toBigDecimal(r[47]));
                    dto.setTotal(toBigDecimal(r[48]));
                    dto.setTotalNeto(toBigDecimal(r[49]));
                    dto.setNroInternacion(toLong(r[50]));
                    dto.setFechaIngreso(convertirALocalDate(r[51]));
                    dto.setFechaEgreso(convertirALocalDate(r[52]));
                    dto.setOpeRecepcion(toStr(r[53]));
                    dto.setVo(toStr(r[54]));
                    dto.setEspecialidad(toStr(r[55]));
                    dto.setServEspe(toStr(r[56]));
                    dto.setDerivador(toStr(r[57]));
                    dto.setGrupo(toStr(r[58]));
                    dto.setCentrocosto(toStr(r[59]));
                    dto.setTipoInternacion(toStr(r[60]));
                    dto.setProgUrg(toStr(r[61]));
                    dto.setOperadorLiquida(toStr(r[62]));

                    dto.setFacturaTipo(toStr(r[63]));
                    dto.setFacturaLetra(toStr(r[64]));
                    dto.setFacturaPtovta(toInteger(r[65]));
                    dto.setFacturaNumero(toInteger(r[66]));
                    dto.setFacturaFechaEmision(convertirALocalDate(r[67]));
                    dto.setFacturaPeriodo(convertirALocalDate(r[68]));
                    dto.setFacturaDebe(toBigDecimal(r[69]));
                    dto.setFacturaHaber(toBigDecimal(r[70]));
                }

                lista.add(dto);
            }
        }

        return new PaginatedResponseDTO<>(lista, totalElements, pageIndex, pageSize);
    }

    public List<DirectorioPrestacionDetalleDTO> obtenerPrestacionesPorMotivo(String motivo, String codigoCobertura,
            String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta) {
        return obtenerPrestacionesPorMotivoPaginado(motivo, codigoCobertura, tipoDoc, fechaDesde, fechaHasta, 0, 500)
                .getContent();
    }

    private void aplicarFiltrosCabecera(StringBuilder sb, String alias, String codigoCobertura, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        aplicarFiltrosCabeceraPeriodo(sb, alias, null, codigoCobertura, fechaDesde, fechaHasta);
    }

    private void aplicarFiltrosCabeceraPeriodo(StringBuilder sb, String aliasCabecera, String aliasFcMadre,
            String codigoCobertura, LocalDate fechaDesde, LocalDate fechaHasta) {
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            sb.append(" AND ").append(aliasCabecera).append(".codigo_cobertura = :codigoCobertura");
        }
        sb.append(" AND ").append(aliasCabecera).append(".id NOT IN (SELECT id_cabecera FROM facturas_anuladas_manual WHERE anulada = TRUE)");

        String exprPeriodo;
        if (aliasFcMadre != null && !aliasFcMadre.trim().isEmpty()) {
            exprPeriodo = String.format(
                    "CASE WHEN UPPER(TRIM(%s.tipo)) IN ('FC','FAC','FCE','FCA') THEN COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = %s.id), %s.periodo, %s.fecha) ELSE COALESCE(%s.periodo, %s.fecha) END",
                    aliasCabecera, aliasCabecera, aliasCabecera, aliasCabecera, aliasFcMadre, aliasFcMadre);
            sb.append(" AND (").append(exprPeriodo).append(") IS NOT NULL");
        } else {
            exprPeriodo = String.format("COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = %s.id), %s.periodo, %s.fecha)", aliasCabecera, aliasCabecera, aliasCabecera);
        }

        if (fechaDesde != null) {
            sb.append(" AND ").append(exprPeriodo).append(" >= CAST(:fechaDesde AS DATE)");
        }
        if (fechaHasta != null) {
            sb.append(" AND ").append(exprPeriodo).append(" <= CAST(:fechaHasta AS DATE)");
        }
    }

    private Query crearQueryConFiltros(String sql, String codigoCobertura, String tipoDoc, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        Query q = entityManager.createNativeQuery(sql);
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            q.setParameter("codigoCobertura", codigoCobertura.trim());
        }
        if (sql.contains(":tipoDoc") && tipoDoc != null && !tipoDoc.trim().isEmpty()
                && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            q.setParameter("tipoDoc", tipoDoc.trim().toUpperCase());
        }
        if (fechaDesde != null) {
            q.setParameter("fechaDesde", java.sql.Date.valueOf(fechaDesde));
        }
        if (fechaHasta != null) {
            q.setParameter("fechaHasta", java.sql.Date.valueOf(fechaHasta));
        }
        return q;
    }

    private Query crearQueryConFiltrosDetalle(String sql, String motivo, String codigoCobertura, String nombreCobertura,
            String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta) {
        Query q = entityManager.createNativeQuery(sql);
        if (motivo != null && !motivo.trim().isEmpty() && !"Sin Especificar".equalsIgnoreCase(motivo.trim())
                && !"Sin motivo especificado".equalsIgnoreCase(motivo.trim())) {
            q.setParameter("motivo", motivo.trim());
        }
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            q.setParameter("codigoCobertura", codigoCobertura.trim());
            if (nombreCobertura != null) {
                q.setParameter("nombreCob", nombreCobertura.toLowerCase());
            }
        }
        if (sql.contains(":tipoDoc") && tipoDoc != null && !tipoDoc.trim().isEmpty()
                && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            q.setParameter("tipoDoc", tipoDoc.trim().toUpperCase());
        }
        if (fechaDesde != null) {
            q.setParameter("fechaDesde", java.sql.Date.valueOf(fechaDesde));
        }
        if (fechaHasta != null) {
            q.setParameter("fechaHasta", java.sql.Date.valueOf(fechaHasta));
        }
        return q;
    }

    private String resolverTipoBase(String tipo) {
        if (tipo == null || tipo.trim().isEmpty())
            return "";
        String t = tipo.trim().toUpperCase();
        if ("NC".equals(t) || "NCE".equals(t) || "NCB".equals(t) || "NCA".equals(t))
            return "NC";
        if ("ND".equals(t) || "NDE".equals(t) || "NDB".equals(t) || "NDA".equals(t))
            return "ND";
        if ("FC".equals(t) || "FAC".equals(t) || "FCE".equals(t) || "FCA".equals(t) || "FCB".equals(t)
                || "FR".equals(t))
            return "FC";
        if ("RC".equals(t) || "RCB".equals(t) || "RCA".equals(t) || "REC".equals(t))
            return "RC";
        if ("OP".equals(t))
            return "OP";
        return t;
    }

    private boolean esTipoPermitidoCuentaCorriente(String tipo) {
        if (tipo == null || tipo.trim().isEmpty())
            return false;
        String t = tipo.trim().toUpperCase();
        if ("OP".equals(t))
            return false;
        String base = resolverTipoBase(t);
        return "FC".equals(base) || "NC".equals(base) || "ND".equals(base) || "RC".equals(base);
    }

    private LocalDate convertirALocalDate(Object obj) {
        if (obj == null)
            return null;
        if (obj instanceof LocalDate ld)
            return ld;
        if (obj instanceof java.time.LocalDateTime ldt)
            return ldt.toLocalDate();
        if (obj instanceof java.time.OffsetDateTime odt)
            return odt.toLocalDate();
        if (obj instanceof java.time.ZonedDateTime zdt)
            return zdt.toLocalDate();
        if (obj instanceof java.time.Instant inst)
            return inst.atZone(java.time.ZoneId.systemDefault()).toLocalDate();
        if (obj instanceof java.sql.Date sqld)
            return sqld.toLocalDate();
        if (obj instanceof java.sql.Timestamp ts)
            return ts.toLocalDateTime().toLocalDate();
        if (obj instanceof java.util.Date d)
            return d.toInstant().atZone(java.time.ZoneId.systemDefault()).toLocalDate();
        try {
            String str = obj.toString().trim();
            if (str.contains("T")) {
                str = str.split("T")[0];
            } else if (str.contains(" ")) {
                str = str.split(" ")[0];
            }
            if (str.length() >= 10 && str.charAt(4) == '-' && str.charAt(7) == '-') {
                return LocalDate.parse(str.substring(0, 10));
            }
            if (str.length() >= 10 && str.charAt(2) == '/' && str.charAt(5) == '/') {
                return LocalDate.parse(str.substring(0, 10), java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"));
            }
            return LocalDate.parse(str);
        } catch (Exception e) {
            return null;
        }
    }

    private BigDecimal toBigDecimal(Object obj) {
        if (obj == null) return null;
        if (obj instanceof BigDecimal bd) return bd.setScale(2, RoundingMode.HALF_UP);
        if (obj instanceof Number n) return BigDecimal.valueOf(n.doubleValue()).setScale(2, RoundingMode.HALF_UP);
        try {
            return new BigDecimal(obj.toString().trim()).setScale(2, RoundingMode.HALF_UP);
        } catch (Exception e) {
            return null;
        }
    }

    private Integer toInteger(Object obj) {
        if (obj == null) return null;
        if (obj instanceof Number n) return n.intValue();
        try {
            return Integer.parseInt(obj.toString().trim());
        } catch (Exception e) {
            return null;
        }
    }

    private Long toLong(Object obj) {
        if (obj == null) return null;
        if (obj instanceof Number n) return n.longValue();
        try {
            return Long.parseLong(obj.toString().trim());
        } catch (Exception e) {
            return null;
        }
    }

    private Double toDouble(Object obj) {
        if (obj == null) return null;
        if (obj instanceof Number n) return n.doubleValue();
        try {
            return Double.parseDouble(obj.toString().trim());
        } catch (Exception e) {
            return null;
        }
    }

    private String toStr(Object obj) {
        return obj != null ? obj.toString().trim() : "";
    }

    // -------------------------------------------------------------------------
    // Gráficos financieros
    // -------------------------------------------------------------------------

    /**
     * 1. TABLA: Resumen de Cartera y Balance Financiero por Financiador.
     */
    public List<BalanceFinanciadorDTO> obtenerBalanceFinanciero() {
        return obtenerBalanceFinanciero(null, null, null, null);
    }

    @Cacheable(CacheConfig.CACHE_BALANCE)
    public List<BalanceFinanciadorDTO> obtenerBalanceFinanciero(String codigoCobertura, String tipoDoc,
            LocalDate fechaDesde, LocalDate fechaHasta) {
        // ── Opción B: uso de mv_ids_anulados (Vista Materializada pre-computada)
        // ──────
        // Los 5 CTEs originales (docs_anulados, docs_anuladores, pares_anulados_15d,
        // mv_ids_anulados, fc_madre con OR en JOINs) se reemplazaron por una referencia
        // directa a la Vista Materializada. El costo de los self-joins se paga una sola
        // vez al refrescar la vista (MaterializedViewRefreshService), no en cada
        // request.
        StringBuilder sql = new StringBuilder(
                """
                            WITH fc_madre AS (
                                SELECT DISTINCT ON (COALESCE(c_fc.asociadogrupo, c_fc.grupo))
                                    COALESCE(c_fc.asociadogrupo, c_fc.grupo) AS gid,
                                    COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo) AS periodo,
                                    c_fc.fecha,
                                    c_fc.codigo_cobertura AS fc_cod
                                FROM cabecera c_fc
                                WHERE UPPER(TRIM(c_fc.tipo)) IN ('FC','FAC','FCE','FCA')
                                  AND c_fc.ptovta IN (30, 31, 32, 36, 53)
                                  AND COALESCE(c_fc.asociadogrupo, c_fc.grupo) IS NOT NULL
                                  AND c_fc.id NOT IN (SELECT id FROM mv_ids_anulados)
                                ORDER BY COALESCE(c_fc.asociadogrupo, c_fc.grupo), c_fc.fecha ASC, c_fc.id ASC
                            )
                            SELECT
                                COALESCE(NULLIF(TRIM(c.codigo_cobertura), ''), 'S/C') || ' - ' || COALESCE(NULLIF(TRIM(c.cobertura), ''), 'Sin financiador') AS financiador,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.debe ELSE 0 END), 0) AS facturacion_fc,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') AND EXISTS (
                                    SELECT 1 FROM cabecera c_fac WHERE c_fac.id = c.asociado AND UPPER(TRIM(c_fac.tipo)) LIKE '%F%' AND c_fac.ptovta IN (30, 31, 32, 36, 53)
                                ) THEN c.debe ELSE 0 END), 0) AS incrementos_nd,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('NC','NCE','NCA','NCB') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) AS debitos_nc,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') AND EXISTS (
                                    SELECT 1 FROM cabecera c_nc WHERE c_nc.id = c.asociado AND UPPER(TRIM(c_nc.tipo)) LIKE '%N%'
                                ) THEN c.debe ELSE 0 END), 0) AS refacturado_nd,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) AS cobrado_rc,
                                (
                                    COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.debe ELSE 0 END), 0) +
                                    COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') THEN c.debe ELSE 0 END), 0) -
                                    COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('NC','NCE','NCA','NCB') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) -
                                    COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0)
                                ) AS saldo_pendiente
                            FROM cabecera c
                            LEFT JOIN fc_madre fc ON COALESCE(c.asociadogrupo, c.grupo) = fc.gid
                            WHERE (
                                CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') THEN COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha)
                                     ELSE COALESCE(fc.periodo, fc.fecha)
                                END
                            ) IS NOT NULL
                              AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
                              AND fc.gid IS NOT NULL
                              AND (UPPER(TRIM(c.tipo)) NOT IN ('FC','FAC','FCE','FCA') OR c.ptovta IN (30, 31, 32, 36, 53))
                              AND (UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA')
                                   OR NULLIF(TRIM(c.codigo_cobertura), '') IS NULL
                                   OR NULLIF(TRIM(fc.fc_cod), '') IS NULL
                                   OR UPPER(TRIM(c.codigo_cobertura)) = UPPER(TRIM(fc.fc_cod)))
                              AND (
                                  c.asociado IS NULL
                                  OR NOT EXISTS (
                                      SELECT 1 FROM cabecera c_asoc
                                      WHERE (c_asoc.id = c.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c.asociado))
                                        AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                        AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                  )
                              )
                              AND NOT (
                                  UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC')
                                  AND EXISTS (
                                      SELECT 1 FROM cabecera c_dup
                                      WHERE UPPER(TRIM(c_dup.tipo)) = UPPER(TRIM(c.tipo))
                                        AND c_dup.asociado = c.asociado
                                        AND c_dup.fecha = c.fecha
                                        AND ABS(COALESCE(c_dup.haber, c_dup.debe, 0) - COALESCE(c.haber, c.debe, 0)) <= 0.05
                                        AND c_dup.id < c.id
                                  )
                              )
                        """);

        aplicarFiltrosCabeceraPeriodo(sql, "c", "fc", codigoCobertura, fechaDesde, fechaHasta);
        appendFiltroTipoDoc(sql, "c.tipo", tipoDoc);

        sql.append(
                """
                            GROUP BY 1
                            HAVING (
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') THEN c.debe ELSE 0 END), 0) <> 0
                                OR COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') THEN c.debe ELSE 0 END), 0) <> 0
                                OR COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('NC','NCE','NCA','NCB') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) <> 0
                                OR COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) <> 0
                            )
                            ORDER BY saldo_pendiente DESC, facturacion_fc DESC
                        """);

        Query q = crearQueryConFiltros(sql.toString(), codigoCobertura, tipoDoc, fechaDesde, fechaHasta);
        List<Object[]> rows = q.getResultList();
        List<BalanceFinanciadorDTO> lista = new ArrayList<>();
        for (Object[] r : rows) {
            String financiador = r != null && r.length > 0 && r[0] != null ? r[0].toString().trim() : "Sin financiador";
            BigDecimal facturacionFc = r != null && r.length > 1 && r[1] != null
                    ? new BigDecimal(r[1].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal incrementosNd = r != null && r.length > 2 && r[2] != null
                    ? new BigDecimal(r[2].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal debitosNc = r != null && r.length > 3 && r[3] != null
                    ? new BigDecimal(r[3].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal refacturadoNd = r != null && r.length > 4 && r[4] != null
                    ? new BigDecimal(r[4].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal cobradoRc = r != null && r.length > 5 && r[5] != null
                    ? new BigDecimal(r[5].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal saldoPendiente = r != null && r.length > 6 && r[6] != null
                    ? new BigDecimal(r[6].toString()).setScale(2, RoundingMode.HALF_UP)
                    : (r != null && r.length == 2 && r[1] != null
                            ? new BigDecimal(r[1].toString()).setScale(2, RoundingMode.HALF_UP)
                            : BigDecimal.ZERO);

            lista.add(new BalanceFinanciadorDTO(
                    financiador, facturacionFc, incrementosNd, debitosNc, refacturadoNd, cobradoRc, saldoPendiente));
        }
        return lista;
    }

    /**
     * 2. DONUT: Distribución de Cartera por Financiador (solo saldos positivos).
     */
    public List<PuntoDonutDTO> obtenerDistribucionCarteraDonut() {
        return obtenerDistribucionCarteraDonut(null, null, null, null);
    }

    @Cacheable(CacheConfig.CACHE_DONUT)
    public List<PuntoDonutDTO> obtenerDistribucionCarteraDonut(String codigoCobertura, String tipoDoc,
            LocalDate fechaDesde, LocalDate fechaHasta) {
        List<BalanceFinanciadorDTO> balance = obtenerBalanceFinanciero(codigoCobertura, tipoDoc, fechaDesde,
                fechaHasta);
        if (balance == null || balance.isEmpty()) {
            return Collections.emptyList();
        }
        return balance.stream()
                .filter(b -> b.getSaldoPendiente() != null && b.getSaldoPendiente().compareTo(BigDecimal.ZERO) > 0)
                .map(b -> new PuntoDonutDTO(b.getFinanciador(), b.getSaldoPendiente()))
                .collect(Collectors.toList());
    }

    /**
     * Distribución de cartera: saldo pendiente por financiador (Dataset
     * tradicional).
     */
    public DatasetGraficoDTO getDistribucionCartera() {
        return getDistribucionCartera(null, null, null, null);
    }

    @Cacheable(CacheConfig.CACHE_DISTRIBUCION)
    public DatasetGraficoDTO getDistribucionCartera(String codigoCobertura, String tipoDoc, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        List<PuntoDonutDTO> donuts = obtenerDistribucionCarteraDonut(codigoCobertura, tipoDoc, fechaDesde, fechaHasta);
        List<PuntoGraficoDTO> puntos = new ArrayList<>();
        for (PuntoDonutDTO p : donuts) {
            puntos.add(new PuntoGraficoDTO(p.getEtiqueta(), p.getSaldo()));
        }
        return new DatasetGraficoDTO("Saldo por Financiador", puntos);
    }

    /**
     * Evolución mensual: 3 datasets (Facturación, Débitos, Cobranzas) agrupados por
     * período YYYY-MM.
     * Cada dataset tiene un PuntoGraficoDTO por mes con etiqueta=período y
     * valor=monto.
     */
    public List<DatasetGraficoDTO> getEvolucionMensual() {
        return getEvolucionMensual(null, null, null, null);
    }

    @Cacheable(CacheConfig.CACHE_EVOLUCION)
    public List<DatasetGraficoDTO> getEvolucionMensual(String codigoCobertura, String tipoDoc, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        LocalDate fDesdeEfectiva = fechaDesde;
        LocalDate fHastaEfectiva = fechaHasta;

        if (fHastaEfectiva != null) {
            if (fDesdeEfectiva == null) {
                fDesdeEfectiva = fHastaEfectiva.minusMonths(11).withDayOfMonth(1);
            } else {
                long meses = ChronoUnit.MONTHS.between(
                        YearMonth.from(fDesdeEfectiva),
                        YearMonth.from(fHastaEfectiva)) + 1;
                if (meses < 12) {
                    // Si el filtro abarca menos de 12 meses (ej. 1 mes, 2 meses, etc.),
                    // en el gráfico de evolución siempre se muestran 12 meses culminando en
                    // fechaHasta.
                    fDesdeEfectiva = fHastaEfectiva.minusMonths(11).withDayOfMonth(1);
                }
            }
        } else if (fDesdeEfectiva != null) {
            fHastaEfectiva = fDesdeEfectiva.plusMonths(11)
                    .withDayOfMonth(fDesdeEfectiva.plusMonths(11).lengthOfMonth());
        }

        // ── Opción B: uso de mv_ids_anulados (Vista Materializada pre-computada)
        // ──────
        // Los 5 CTEs originales (docs_anulados, docs_anuladores, pares_anulados_15d,
        // mv_ids_anulados, fc_madre con OR en JOINs) se reemplazaron por una referencia
        // directa a la Vista Materializada. El costo de los self-joins se paga una sola
        // vez al refrescar la vista (MaterializedViewRefreshService), no en cada
        // request.
        StringBuilder sql = new StringBuilder(
                """
                            WITH fc_madre AS (
                                SELECT DISTINCT ON (COALESCE(c_fc.asociadogrupo, c_fc.grupo))
                                    COALESCE(c_fc.asociadogrupo, c_fc.grupo) AS gid,
                                    COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo) AS periodo,
                                    c_fc.fecha,
                                    c_fc.codigo_cobertura AS fc_cod
                                FROM cabecera c_fc
                                WHERE UPPER(TRIM(c_fc.tipo)) IN ('FC','FAC','FCE','FCA')
                                  AND c_fc.ptovta IN (30, 31, 32, 36, 53)
                                  AND COALESCE(c_fc.asociadogrupo, c_fc.grupo) IS NOT NULL
                                  AND c_fc.id NOT IN (SELECT id FROM mv_ids_anulados)
                                ORDER BY COALESCE(c_fc.asociadogrupo, c_fc.grupo), c_fc.fecha ASC, c_fc.id ASC
                            )
                            SELECT
                                TO_CHAR(
                                    CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') THEN COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha)
                                         ELSE COALESCE(fc.periodo, fc.fecha)
                                    END
                                , 'YYYY-MM') AS periodo,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.debe ELSE 0 END), 0) AS facturado,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('NC','NCE','NCA','NCB') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) AS debitos,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') AND EXISTS (
                                    SELECT 1 FROM cabecera c_nc WHERE c_nc.id = c.asociado AND UPPER(TRIM(c_nc.tipo)) LIKE '%N%'
                                ) THEN c.debe ELSE 0 END), 0) AS refacturado,
                                COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) AS cobrado
                            FROM cabecera c
                            LEFT JOIN fc_madre fc ON COALESCE(c.asociadogrupo, c.grupo) = fc.gid
                            WHERE (
                                CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') THEN COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha)
                                     ELSE COALESCE(fc.periodo, fc.fecha)
                                END
                            ) IS NOT NULL
                              AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
                              AND fc.gid IS NOT NULL
                              AND (UPPER(TRIM(c.tipo)) NOT IN ('FC','FAC','FCE','FCA') OR c.ptovta IN (30, 31, 32, 36, 53))
                              AND (UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA')
                                   OR NULLIF(TRIM(c.codigo_cobertura), '') IS NULL
                                   OR NULLIF(TRIM(fc.fc_cod), '') IS NULL
                                   OR UPPER(TRIM(c.codigo_cobertura)) = UPPER(TRIM(fc.fc_cod)))
                              AND (
                                  c.asociado IS NULL
                                  OR NOT EXISTS (
                                      SELECT 1 FROM cabecera c_asoc
                                      WHERE (c_asoc.id = c.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c.asociado))
                                        AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                        AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                  )
                              )
                              AND NOT (
                                  UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC')
                                  AND EXISTS (
                                      SELECT 1 FROM cabecera c_dup
                                      WHERE UPPER(TRIM(c_dup.tipo)) = UPPER(TRIM(c.tipo))
                                        AND c_dup.asociado = c.asociado
                                        AND c_dup.fecha = c.fecha
                                        AND ABS(COALESCE(c_dup.haber, c_dup.debe, 0) - COALESCE(c.haber, c.debe, 0)) <= 0.05
                                        AND c_dup.id < c.id
                                  )
                              )
                        """);

        aplicarFiltrosCabeceraPeriodo(sql, "c", "fc", codigoCobertura, fDesdeEfectiva, fHastaEfectiva);
        appendFiltroTipoDoc(sql, "c.tipo", tipoDoc);

        sql.append("""
                    GROUP BY 1
                    ORDER BY 1 ASC
                """);

        Query q = crearQueryConFiltros(sql.toString(), codigoCobertura, tipoDoc, fDesdeEfectiva, fHastaEfectiva);

        List<Object[]> rows = q.getResultList();

        Map<String, BigDecimal[]> mapaMeses = new LinkedHashMap<>();
        if (fDesdeEfectiva != null && fHastaEfectiva != null) {
            LocalDate cursor = fDesdeEfectiva.withDayOfMonth(1);
            LocalDate fin = fHastaEfectiva.withDayOfMonth(1);
            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM");
            while (!cursor.isAfter(fin)) {
                mapaMeses.put(cursor.format(fmt), new BigDecimal[] {
                        BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO
                });
                cursor = cursor.plusMonths(1);
            }
        }

        for (Object[] row : rows) {
            String periodo = row[0] != null ? row[0].toString() : "";
            BigDecimal mtoFc = row[1] != null ? new BigDecimal(row[1].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal mtoNc = row[2] != null ? new BigDecimal(row[2].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal mtoNd = row[3] != null ? new BigDecimal(row[3].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal mtoRc = row[4] != null ? new BigDecimal(row[4].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            // Deudas = Facturación (FC) + Refacturación (ND) - Débitos (NC) - Cobranzas
            // (RC)
            BigDecimal mtoDeudas = mtoFc.add(mtoNd).subtract(mtoNc).subtract(mtoRc).setScale(2, RoundingMode.HALF_UP);
            if (mtoDeudas.compareTo(BigDecimal.ZERO) < 0) {
                mtoDeudas = BigDecimal.ZERO;
            }

            mapaMeses.put(periodo, new BigDecimal[] { mtoFc, mtoNc, mtoNd, mtoRc, mtoDeudas });
        }

        List<PuntoGraficoDTO> facturacion = new ArrayList<>();
        List<PuntoGraficoDTO> debitos = new ArrayList<>();
        List<PuntoGraficoDTO> refacturacion = new ArrayList<>();
        List<PuntoGraficoDTO> cobranzas = new ArrayList<>();
        List<PuntoGraficoDTO> deudas = new ArrayList<>();

        for (Map.Entry<String, BigDecimal[]> entry : mapaMeses.entrySet()) {
            String mes = entry.getKey();
            BigDecimal[] vals = entry.getValue();
            facturacion.add(new PuntoGraficoDTO(mes, vals[0]));
            debitos.add(new PuntoGraficoDTO(mes, vals[1]));
            refacturacion.add(new PuntoGraficoDTO(mes, vals[2]));
            cobranzas.add(new PuntoGraficoDTO(mes, vals[3]));
            deudas.add(new PuntoGraficoDTO(mes, vals[4]));
        }

        return List.of(
                new DatasetGraficoDTO("Facturación", facturacion),
                new DatasetGraficoDTO("Débitos", debitos),
                new DatasetGraficoDTO("Refacturación (ND)", refacturacion),
                new DatasetGraficoDTO("Cobranzas", cobranzas),
                new DatasetGraficoDTO("Deudas", deudas));
    }

    /**
     * Aging financiero: saldo pendiente de FC agrupado por rango de antigüedad.
     * Devuelve un único DatasetGraficoDTO con título "Saldo en Mora".
     * Cada PuntoGraficoDTO: etiqueta=rango ('0-30 días', etc.), valor=saldo.
     */
    @Cacheable(CacheConfig.CACHE_AGING)
    public DatasetGraficoDTO getAgingFinanciero() {
        List<Object[]> rows = cabeceraRepository.obtenerAgingFinanciero();
        List<PuntoGraficoDTO> puntos = new ArrayList<>();
        for (Object[] row : rows) {
            String rango = row[0] != null ? row[0].toString().trim() : "Sin rango";
            BigDecimal saldo = row[1] != null
                    ? new BigDecimal(row[1].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            puntos.add(new PuntoGraficoDTO(rango, saldo));
        }
        return new DatasetGraficoDTO("Saldo en Mora", puntos);
    }

    /**
     * Tiempos de Cobranza: métricas de DSO global, cobro real promedio,
     * saldo total en mora y desglose en 5 rangos de antigüedad.
     */
    public TiemposCobranzaDTO getTiemposCobranza() {
        return getTiemposCobranza(null, null, null, null);
    }

    @Cacheable(CacheConfig.CACHE_TIEMPOS)
    public TiemposCobranzaDTO getTiemposCobranza(String codigoCobertura, String tipoDoc, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        String nombreCobertura = null;
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            for (DirectorioCoberturaDTO c : getCoberturasDisponiblesProxy()) {
                if (c.getCodigo().equalsIgnoreCase(codigoCobertura.trim())) {
                    nombreCobertura = c.getNombre() != null ? c.getNombre().trim().toLowerCase() : null;
                    break;
                }
            }
        }

        // Predicados tempranos (Predicate Pushdown) para filtrar la CTE 'facturas' y
        // podar familias de raíz
        StringBuilder sqlFilterFacturasWhere = new StringBuilder();
        StringBuilder sqlFilterFacturasHaving = new StringBuilder();
        StringBuilder sqlFilterF = new StringBuilder();
        StringBuilder sqlFilterFs = new StringBuilder();

        if (tipoDoc != null && !tipoDoc.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            List<String> tipos = resolverTiposDocExpandidos(tipoDoc);
            if (!tipos.isEmpty()) {
                String inClause = formatInClause(tipos);
                sqlFilterFacturasWhere.append(" AND UPPER(TRIM(c.tipo)) IN (").append(inClause).append(")");
                sqlFilterF.append(" AND f.tipo_doc IN (").append(inClause).append(")");
                sqlFilterFs.append(" AND fs.tipo_doc IN (").append(inClause).append(")");
            }
        }
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            if (nombreCobertura != null) {
                sqlFilterFacturasWhere.append(
                        " AND (c.codigo_cobertura = :codigoCobertura OR LOWER(TRIM(c.cobertura)) = :nombreCob)");
                sqlFilterF.append(
                        " AND (f.codigo_cobertura = :codigoCobertura OR LOWER(TRIM(f.cobertura)) = :nombreCob)");
                sqlFilterFs.append(
                        " AND (fs.codigo_cobertura = :codigoCobertura OR LOWER(TRIM(fs.cobertura)) = :nombreCob)");
            } else {
                sqlFilterFacturasWhere.append(" AND c.codigo_cobertura = :codigoCobertura");
                sqlFilterF.append(" AND f.codigo_cobertura = :codigoCobertura");
                sqlFilterFs.append(" AND fs.codigo_cobertura = :codigoCobertura");
            }
        }
        LocalDate fechaDesdeEfectiva = (fechaDesde != null && !fechaDesde.isBefore(LocalDate.of(2025, 1, 1)))
                ? fechaDesde
                : LocalDate.of(2025, 1, 1);

        sqlFilterFacturasHaving.append(" AND COALESCE(MIN(c.periodo), MIN(c.fecha)) >= :fechaDesde");
        sqlFilterF.append(" AND COALESCE(f.periodo_emision, f.fecha_emision) >= :fechaDesde");
        sqlFilterFs.append(" AND COALESCE(fs.periodo_emision, fs.fecha_emision) >= :fechaDesde");

        if (fechaHasta != null) {
            sqlFilterFacturasHaving.append(" AND COALESCE(MIN(c.periodo), MIN(c.fecha)) <= :fechaHasta");
            sqlFilterF.append(" AND COALESCE(f.periodo_emision, f.fecha_emision) <= :fechaHasta");
            sqlFilterFs.append(" AND COALESCE(fs.periodo_emision, fs.fecha_emision) <= :fechaHasta");
        }

        // 1. Cobranzas por plazo (recibos) y Deuda pendiente (Aún no cobrados)
        StringBuilder sql = new StringBuilder("""
                    WITH facturas AS (
                        SELECT
                            COALESCE(c.asociadogrupo, c.grupo) AS id_familia,
                            MIN(c.fecha) AS fecha_emision,
                            MIN(c.periodo) AS periodo_emision,
                            MAX(c.codigo_cobertura) AS codigo_cobertura,
                            MAX(c.cobertura) AS cobertura,
                            MAX(UPPER(TRIM(c.tipo))) AS tipo_doc
                        FROM cabecera c
                        WHERE UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA')
                          AND c.ptovta IN (30, 31, 32, 36, 53)
                          AND c.fecha IS NOT NULL
                          AND COALESCE(c.asociadogrupo, c.grupo) IS NOT NULL
                          AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
                """);

        sql.append(sqlFilterFacturasWhere);
        sql.append("""
                        GROUP BY COALESCE(c.asociadogrupo, c.grupo)
                        HAVING 1=1
                """);
        sql.append(sqlFilterFacturasHaving);
        sql.append(
                """
                            ),
                            recibos AS (
                                SELECT
                                    c.id,
                                    COALESCE(c.asociadogrupo, c.grupo) AS id_familia,
                                    c.fecha AS fecha_pago,
                                    COALESCE(CASE WHEN c.haber > 0 THEN c.haber WHEN c.debe > 0 THEN c.debe ELSE 0 END, 0) AS monto_recibo
                                FROM cabecera c
                                WHERE UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC')
                                  AND c.fecha IS NOT NULL
                                  AND (c.haber > 0 OR c.debe > 0)
                                  AND COALESCE(c.asociadogrupo, c.grupo) IS NOT NULL
                                  AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
                                  AND COALESCE(c.asociadogrupo, c.grupo) IN (SELECT id_familia FROM facturas)
                                  AND (
                                      c.asociado IS NULL
                                      OR NOT EXISTS (
                                          SELECT 1 FROM cabecera c_asoc
                                          WHERE (c_asoc.id = c.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c.asociado))
                                            AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                            AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                      )
                                  )
                                  AND NOT EXISTS (
                                      SELECT 1 FROM cabecera c_dup
                                      WHERE UPPER(TRIM(c_dup.tipo)) = UPPER(TRIM(c.tipo))
                                        AND c_dup.asociado = c.asociado
                                        AND c_dup.fecha = c.fecha
                                        AND ABS(COALESCE(c_dup.haber, c_dup.debe, 0) - COALESCE(c.haber, c.debe, 0)) <= 0.05
                                        AND c_dup.id < c.id
                                  )
                            ),
                            familia_saldo AS (
                                SELECT
                                    COALESCE(c.asociadogrupo, c.grupo) AS id_familia,
                                    MIN(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.fecha END) AS fecha_emision,
                                    MIN(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.periodo END) AS periodo_emision,
                                    MAX(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.codigo_cobertura END) AS codigo_cobertura,
                                    MAX(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.cobertura END) AS cobertura,
                                    MAX(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN UPPER(TRIM(c.tipo)) END) AS tipo_doc,
                                    COALESCE(SUM(CASE
                                        WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.debe
                                        WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') AND (
                                            EXISTS (SELECT 1 FROM cabecera c_fac WHERE c_fac.id = c.asociado AND UPPER(TRIM(c_fac.tipo)) LIKE '%F%' AND c_fac.ptovta IN (30, 31, 32, 36, 53))
                                            OR EXISTS (SELECT 1 FROM cabecera c_nc WHERE c_nc.id = c.asociado AND UPPER(TRIM(c_nc.tipo)) LIKE '%N%')
                                        ) THEN c.debe
                                        ELSE 0
                                    END), 0)
                                    - COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC','NC','NCE','NCA','NCB') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0) AS saldo_vivo
                                FROM cabecera c
                                WHERE c.id NOT IN (SELECT id FROM mv_ids_anulados)
                                  AND COALESCE(c.asociadogrupo, c.grupo) IS NOT NULL
                                  AND COALESCE(c.asociadogrupo, c.grupo) IN (SELECT id_familia FROM facturas)
                                  AND (UPPER(TRIM(c.tipo)) NOT IN ('FC','FAC','FCE','FCA') OR c.ptovta IN (30, 31, 32, 36, 53))
                                  AND (
                                      c.asociado IS NULL
                                      OR NOT EXISTS (
                                          SELECT 1 FROM cabecera c_asoc
                                          WHERE (c_asoc.id = c.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c.asociado))
                                            AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                            AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                      )
                                  )
                                  AND NOT (
                                      UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC')
                                      AND EXISTS (
                                          SELECT 1 FROM cabecera c_dup
                                          WHERE UPPER(TRIM(c_dup.tipo)) = UPPER(TRIM(c.tipo))
                                            AND c_dup.asociado = c.asociado
                                            AND c_dup.fecha = c.fecha
                                            AND ABS(COALESCE(c_dup.haber, c_dup.debe, 0) - COALESCE(c.haber, c.debe, 0)) <= 0.05
                                            AND c_dup.id < c.id
                                      )
                                  )
                                GROUP BY COALESCE(c.asociadogrupo, c.grupo)
                                HAVING MIN(CASE WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.fecha END) IS NOT NULL
                                   AND (
                                        COALESCE(SUM(CASE
                                            WHEN UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA') AND c.ptovta IN (30, 31, 32, 36, 53) THEN c.debe
                                            WHEN UPPER(TRIM(c.tipo)) IN ('ND','NDE','NDA','NDB') AND (
                                                EXISTS (SELECT 1 FROM cabecera c_fac WHERE c_fac.id = c.asociado AND UPPER(TRIM(c_fac.tipo)) LIKE '%F%' AND c_fac.ptovta IN (30, 31, 32, 36, 53))
                                                OR EXISTS (SELECT 1 FROM cabecera c_nc WHERE c_nc.id = c.asociado AND UPPER(TRIM(c_nc.tipo)) LIKE '%N%')
                                            ) THEN c.debe
                                            ELSE 0
                                        END), 0)
                                        - COALESCE(SUM(CASE WHEN UPPER(TRIM(c.tipo)) IN ('RC','RCA','RCB','REC','NC','NCE','NCA','NCB') THEN COALESCE(c.haber, c.debe, 0) ELSE 0 END), 0)
                                   ) > 0
                            )
                            SELECT
                                'COBRADO' AS tipo_registro,
                                CASE
                                    WHEN t.dias <= 45 THEN 0
                                    WHEN t.dias <= 75 THEN 1
                                    WHEN t.dias <= 105 THEN 2
                                    WHEN t.dias <= 135 THEN 3
                                    ELSE 4
                                END AS tramo,
                                COUNT(*) AS cantidad,
                                COALESCE(SUM(t.monto), 0) AS monto,
                                COALESCE(SUM(CAST(t.dias AS BIGINT) * t.monto), 0) AS ponderado
                            FROM (
                                SELECT
                                    GREATEST(0, CAST(r.fecha_pago - f.fecha_emision AS INTEGER)) AS dias,
                                    r.monto_recibo AS monto
                                FROM recibos r
                                JOIN facturas f ON r.id_familia = f.id_familia
                                WHERE 1=1
                        """);

        sql.append(sqlFilterF);
        sql.append(
                """
                            ) t
                            WHERE t.monto > 0
                            GROUP BY 1, 2

                            UNION ALL

                            SELECT
                                'PENDIENTE' AS tipo_registro,
                                5 AS tramo,
                                COUNT(*) AS cantidad,
                                COALESCE(SUM(fs.saldo_vivo), 0) AS monto,
                                COALESCE(SUM(CAST(GREATEST(0, CAST(CURRENT_DATE - fs.fecha_emision AS INTEGER)) AS BIGINT) * fs.saldo_vivo), 0) AS ponderado
                            FROM familia_saldo fs
                            WHERE 1=1
                        """);
        sql.append(sqlFilterFs);
        sql.append("""
                    AND fs.saldo_vivo > 0
                    GROUP BY 1, 2
                """);

        Query q = entityManager.createNativeQuery(sql.toString());
        if (tipoDoc != null && !tipoDoc.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            q.setParameter("tipoDoc", tipoDoc.trim().toUpperCase());
        }
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            q.setParameter("codigoCobertura", codigoCobertura.trim());
            if (nombreCobertura != null) {
                q.setParameter("nombreCob", nombreCobertura);
            }
        }
        q.setParameter("fechaDesde", fechaDesdeEfectiva);
        if (fechaHasta != null) {
            q.setParameter("fechaHasta", fechaHasta);
        }

        @SuppressWarnings("unchecked")
        List<Object[]> rows = q.getResultList();

        String[] nombresRangos = {
                "De 0 a 45 días",
                "De 46 a 75 días",
                "De 76 a 105 días",
                "De 106 a 135 días",
                "Más de 135 días",
                "Aún no cobrados"
        };

        int[] cantidades = new int[6];
        BigDecimal[] saldos = new BigDecimal[6];
        for (int i = 0; i < 6; i++) {
            saldos[i] = BigDecimal.ZERO;
        }

        BigDecimal saldoTotalMora = BigDecimal.ZERO;
        BigDecimal sumatoriaPonderadaDso = BigDecimal.ZERO;
        BigDecimal sumatoriaPonderadaCobro = BigDecimal.ZERO;
        BigDecimal totalCobrado = BigDecimal.ZERO;

        for (Object[] row : rows) {
            if (row == null)
                continue;
            if (row.length >= 5 && row[0] != null && row[1] != null) {
                // Modo optimizado (agrupado directamente en PostgreSQL por tramos)
                String tipo = row[0].toString();
                int tramo = ((Number) row[1]).intValue();
                int cant = row[2] != null ? ((Number) row[2]).intValue() : 0;
                BigDecimal monto = row[3] != null ? new BigDecimal(row[3].toString()).setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO;
                BigDecimal ponderado = row[4] != null ? new BigDecimal(row[4].toString()) : BigDecimal.ZERO;

                if (monto.compareTo(BigDecimal.ZERO) <= 0)
                    continue;

                if ("PENDIENTE".equalsIgnoreCase(tipo)) {
                    cantidades[5] += cant;
                    saldos[5] = saldos[5].add(monto);
                    saldoTotalMora = saldoTotalMora.add(monto);
                    sumatoriaPonderadaDso = sumatoriaPonderadaDso.add(ponderado);
                } else if (tramo >= 0 && tramo < 5) {
                    cantidades[tramo] += cant;
                    saldos[tramo] = saldos[tramo].add(monto);
                    totalCobrado = totalCobrado.add(monto);
                    sumatoriaPonderadaCobro = sumatoriaPonderadaCobro.add(ponderado);
                }
            } else {
                // Modo fila por fila individual (compatibilidad hacia atrás y pruebas unitarias
                // con mock de 2 o 3 columnas)
                String tipo = "PENDIENTE";
                int dias = 0;
                BigDecimal monto = BigDecimal.ZERO;

                if (row.length >= 3 && row[0] != null && row[1] != null && row[2] != null) {
                    tipo = row[0].toString();
                    dias = Math.max(0, ((Number) row[1]).intValue());
                    monto = new BigDecimal(row[2].toString()).setScale(2, RoundingMode.HALF_UP);
                } else if (row.length == 2 && row[0] != null && row[1] != null) {
                    dias = Math.max(0, ((Number) row[0]).intValue());
                    monto = new BigDecimal(row[1].toString()).setScale(2, RoundingMode.HALF_UP);
                    tipo = "PENDIENTE";
                } else {
                    continue;
                }

                if (monto.compareTo(BigDecimal.ZERO) <= 0)
                    continue;

                if ("PENDIENTE".equalsIgnoreCase(tipo)) {
                    cantidades[5]++;
                    saldos[5] = saldos[5].add(monto);
                    saldoTotalMora = saldoTotalMora.add(monto);
                    sumatoriaPonderadaDso = sumatoriaPonderadaDso.add(monto.multiply(BigDecimal.valueOf(dias)));
                } else {
                    totalCobrado = totalCobrado.add(monto);
                    sumatoriaPonderadaCobro = sumatoriaPonderadaCobro.add(monto.multiply(BigDecimal.valueOf(dias)));

                    int idx;
                    if (dias <= 45) {
                        idx = 0;
                    } else if (dias <= 75) {
                        idx = 1;
                    } else if (dias <= 105) {
                        idx = 2;
                    } else if (dias <= 135) {
                        idx = 3;
                    } else {
                        idx = 4;
                    }

                    cantidades[idx]++;
                    saldos[idx] = saldos[idx].add(monto);
                }
            }
        }

        // Alinear de manera idéntica al centavo con el Saldo Pendiente Real del Tablero
        // de Control
        try {
            DirectorioTotalesDTO totalesMacro = obtenerTotalesMacro(codigoCobertura, tipoDoc, fechaDesdeEfectiva,
                    fechaHasta);
            if (totalesMacro != null && totalesMacro.getSaldoPendienteReal() != null) {
                saldoTotalMora = totalesMacro.getSaldoPendienteReal().setScale(2, RoundingMode.HALF_UP);
                saldos[5] = saldoTotalMora;
            }
        } catch (Exception e) {
            log.warn("No se pudo sincronizar saldoTotalMora con obtenerTotalesMacro: {}", e.getMessage());
        }

        Integer dsoGlobal = 0;
        if (saldoTotalMora.compareTo(BigDecimal.ZERO) > 0) {
            dsoGlobal = sumatoriaPonderadaDso.divide(saldoTotalMora, 0, RoundingMode.HALF_UP).intValue();
        }

        Integer cobroRealPromedio = 0;
        if (totalCobrado.compareTo(BigDecimal.ZERO) > 0) {
            cobroRealPromedio = sumatoriaPonderadaCobro.divide(totalCobrado, 0, RoundingMode.HALF_UP).intValue();
        }

        BigDecimal totalGeneral = BigDecimal.ZERO;
        for (int i = 0; i < 6; i++) {
            totalGeneral = totalGeneral.add(saldos[i]);
        }

        List<RangoAntiguedadDTO> detalles = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            BigDecimal saldoRango = saldos[i];
            BigDecimal pct = BigDecimal.ZERO;
            if (totalGeneral.compareTo(BigDecimal.ZERO) > 0) {
                pct = saldoRango.multiply(BigDecimal.valueOf(100))
                        .divide(totalGeneral, 1, RoundingMode.HALF_UP);
            }
            detalles.add(new RangoAntiguedadDTO(
                    nombresRangos[i],
                    cantidades[i],
                    saldoRango,
                    pct));
        }

        return new TiemposCobranzaDTO(
                dsoGlobal,
                cobroRealPromedio,
                saldoTotalMora.setScale(2, RoundingMode.HALF_UP),
                detalles);
    }

    /**
     * Pareto de glosas (motivos de débito): top 10 por monto.
     * Devuelve exactamente 2 DatasetGraficoDTO:
     * [0] "Refacturado" → índice [1] del Object[]
     * [1] "Pérdida" → índice [2] del Object[]
     * La etiqueta de cada PuntoGraficoDTO es el nombre del motivo.
     */
    public List<DatasetGraficoDTO> getParetoMotivos() {
        return getParetoMotivos(null, null, null, null);
    }

    public List<DatasetGraficoDTO> getParetoMotivos(String codigoCobertura, String tipoDoc, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        return getParetoMotivos(codigoCobertura, tipoDoc, fechaDesde, fechaHasta, "periodo");
    }

    @Cacheable(CacheConfig.CACHE_MOTIVOS)
    public List<DatasetGraficoDTO> getParetoMotivos(String codigoCobertura, String tipoDoc, LocalDate fechaDesde,
            LocalDate fechaHasta, String criterioFecha) {
        String nombreCobertura = null;
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            for (DirectorioCoberturaDTO c : getCoberturasDisponiblesProxy()) {
                if (c.getCodigo().equalsIgnoreCase(codigoCobertura.trim())) {
                    nombreCobertura = c.getNombre() != null ? c.getNombre().trim().toLowerCase() : null;
                    break;
                }
            }
        }

        StringBuilder sql = new StringBuilder(
                """
                            WITH fc_madre AS (
                                SELECT DISTINCT ON (COALESCE(c_fc.asociadogrupo, c_fc.grupo))
                                    COALESCE(c_fc.asociadogrupo, c_fc.grupo) AS gid,
                                    COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo) AS periodo,
                                    c_fc.fecha,
                                    c_fc.codigo_cobertura,
                                    c_fc.cobertura,
                                    c_fc.tipo
                                FROM cabecera c_fc
                                WHERE UPPER(TRIM(c_fc.tipo)) IN ('FC','FAC','FCE','FCA')
                                  AND c_fc.ptovta IN (30, 31, 32, 36, 53)
                                  AND COALESCE(c_fc.asociadogrupo, c_fc.grupo) IS NOT NULL
                                  AND c_fc.id NOT IN (SELECT id FROM mv_ids_anulados)
                                ORDER BY COALESCE(c_fc.asociadogrupo, c_fc.grupo), c_fc.fecha ASC, c_fc.id ASC
                            )
                            SELECT
                              COALESCE(NULLIF(TRIM(nc.motivodedebito), ''), 'Sin motivo especificado') AS motivo,
                              SUM(COALESCE(nc.importederefactura, 0)) AS refacturado,
                              SUM(
                                  CASE
                                    WHEN nc.debitoaceptado = true THEN GREATEST(0, COALESCE(nc.importedebitado, 0) - COALESCE(nc.importederefactura, 0))
                                    ELSE 0
                                  END
                              ) AS perdida,
                              GREATEST(
                                  0,
                                  SUM(COALESCE(nc.importedebitado, 0)) - (
                                      SUM(COALESCE(nc.importederefactura, 0)) +
                                      SUM(
                                          CASE
                                            WHEN nc.debitoaceptado = true THEN GREATEST(0, COALESCE(nc.importedebitado, 0) - COALESCE(nc.importederefactura, 0))
                                            ELSE 0
                                          END
                                      )
                                  )
                              ) AS diferencia
                            FROM notadecredito nc
                            LEFT JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
                            LEFT JOIN amb_liquidado al ON nc.id_prestacion = al.id
                            LEFT JOIN cabecera c_fc ON al.idcabecera = c_fc.id
                            LEFT JOIN fc_madre fc ON COALESCE(c_nc.asociadogrupo, c_nc.grupo) = fc.gid
                            WHERE nc.motivodedebito IS NOT NULL AND TRIM(nc.motivodedebito) <> ''
                              AND (c_nc.id IS NULL OR c_nc.id NOT IN (SELECT id FROM mv_ids_anulados))
                              AND (NULLIF(TRIM(c_nc.codigo_cobertura), '') IS NULL OR NULLIF(TRIM(fc.codigo_cobertura), '') IS NULL OR UPPER(TRIM(c_nc.codigo_cobertura)) = UPPER(TRIM(fc.codigo_cobertura)))
                              AND (c_fc.id IS NULL OR (c_fc.id NOT IN (SELECT id FROM mv_ids_anulados) AND c_fc.ptovta IN (30, 31, 32, 36, 53)))
                              AND (
                                  c_nc.asociado IS NULL
                                  OR NOT EXISTS (
                                      SELECT 1 FROM cabecera c_asoc
                                      WHERE (c_asoc.id = c_nc.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c_nc.asociado))
                                        AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                        AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                  )
                              )
                        """);

        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            if (nombreCobertura != null) {
                sql.append(
                        " AND (c_nc.codigo_cobertura = :codigoCobertura OR c_fc.codigo_cobertura = :codigoCobertura OR fc.codigo_cobertura = :codigoCobertura OR LOWER(TRIM(c_nc.cobertura)) = :nombreCob OR LOWER(TRIM(c_fc.cobertura)) = :nombreCob OR LOWER(TRIM(fc.cobertura)) = :nombreCob)");
            } else {
                sql.append(
                        " AND (c_nc.codigo_cobertura = :codigoCobertura OR c_fc.codigo_cobertura = :codigoCobertura OR fc.codigo_cobertura = :codigoCobertura)");
            }
        }
        if (tipoDoc != null && !tipoDoc.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            List<String> tipos = resolverTiposDocExpandidos(tipoDoc);
            if (!tipos.isEmpty()) {
                String inClause = formatInClause(tipos);
                sql.append(" AND (UPPER(TRIM(c_nc.tipo)) IN (").append(inClause)
                        .append(") OR UPPER(TRIM(c_fc.tipo)) IN (").append(inClause)
                        .append(") OR UPPER(TRIM(fc.tipo)) IN (").append(inClause).append("))");
            }
        }

        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty())
                ? criterioFecha.trim().toLowerCase()
                : "periodo";

        if ("fecha".equals(criterio)) {
            sql.append(" AND COALESCE(c_fc.fecha, fc.fecha) IS NOT NULL");
            sql.append(" AND fc.gid IS NOT NULL");
            if (fechaDesde != null) {
                sql.append(" AND COALESCE(c_fc.fecha, fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                sql.append(" AND COALESCE(c_fc.fecha, fc.fecha) <= :fechaHasta");
            }
        } else if ("analisis".equals(criterio)) {
            sql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) IS NOT NULL");
            if (fechaDesde != null) {
                sql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                sql.append(" AND COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) <= :fechaHasta");
            }
        } else {
            // "periodo" por defecto
            sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) IS NOT NULL");
            sql.append(" AND fc.gid IS NOT NULL");
            if (fechaDesde != null) {
                sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) >= :fechaDesde");
            }
            if (fechaHasta != null) {
                sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) <= :fechaHasta");
            }
        }

        sql.append("""
                    GROUP BY 1
                    ORDER BY SUM(COALESCE(nc.importedebitado, 0)) DESC, 2 DESC
                    LIMIT 10
                """);

        Query q = entityManager.createNativeQuery(sql.toString());
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            q.setParameter("codigoCobertura", codigoCobertura.trim());
            if (nombreCobertura != null) {
                q.setParameter("nombreCob", nombreCobertura.toLowerCase());
            }
        }
        if (tipoDoc != null && !tipoDoc.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            q.setParameter("tipoDoc", tipoDoc.trim().toUpperCase());
        }
        if (fechaDesde != null) {
            q.setParameter("fechaDesde", fechaDesde);
        }
        if (fechaHasta != null) {
            q.setParameter("fechaHasta", fechaHasta);
        }

        List<Object[]> rows = q.getResultList();

        List<PuntoGraficoDTO> refacturado = new ArrayList<>();
        List<PuntoGraficoDTO> perdida = new ArrayList<>();
        List<PuntoGraficoDTO> diferencia = new ArrayList<>();

        for (Object[] row : rows) {
            String motivo = row[0] != null ? row[0].toString().trim() : "Sin motivo";
            BigDecimal mtoRef = row[1] != null
                    ? new BigDecimal(row[1].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal mtoPer = row[2] != null
                    ? new BigDecimal(row[2].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal mtoDif = row.length > 3 && row[3] != null
                    ? new BigDecimal(row[3].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            refacturado.add(new PuntoGraficoDTO(motivo, mtoRef));
            perdida.add(new PuntoGraficoDTO(motivo, mtoPer));
            diferencia.add(new PuntoGraficoDTO(motivo, mtoDif));
        }

        return List.of(
                new DatasetGraficoDTO("Refacturado", refacturado),
                new DatasetGraficoDTO("Pérdida", perdida),
                new DatasetGraficoDTO("Diferencia", diferencia));
    }

    /**
     * Cuenta Corriente a 3 Niveles:
     * Nivel 1: Financiador (ordenado por saldo descendente)
     * Nivel 2: Período YYYY-MM (ordenado cronológicamente inverso)
     * Nivel 3: Comprobantes detallados (FC, ND, NC, RC)
     *
     * Agrupa y calcula los saldos y acumuladores mediante Java Streams
     * (Collectors.groupingBy).
     */
    /**
     * Retorna la lista de recibos que no han sido imputados aún (asociadogrupo IS
     * NULL o 0),
     * con soporte de filtros opcionales por financiador y rango de fechas.
     * Utiliza JPQL dinámico para evitar errores de PostgreSQL con tipos de
     * parámetros nulos ("could not determine data type of parameter").
     */
    public List<ComprobanteSinAsociarDTO> getRecibosNoImputados(String financiadorFiltro, String fechaDesde,
            String fechaHasta) {
        LocalDate fDesde = null;
        LocalDate fHasta = null;
        if (fechaDesde != null && !fechaDesde.trim().isEmpty()) {
            try {
                fDesde = LocalDate.parse(fechaDesde.trim());
            } catch (Exception ignored) {
            }
        }
        if (fechaHasta != null && !fechaHasta.trim().isEmpty()) {
            try {
                fHasta = LocalDate.parse(fechaHasta.trim());
            } catch (Exception ignored) {
            }
        }
        String finFiltro = (financiadorFiltro != null && !financiadorFiltro.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(financiadorFiltro.trim()))
                        ? financiadorFiltro.trim()
                        : null;

        StringBuilder jpql = new StringBuilder(
                """
                            SELECT new com.debitos.backend.dto.ComprobanteSinAsociarDTO(
                                c.id, c.tipo, c.letra, c.ptovta, c.numero, c.comprobante, c.fecha, c.periodo,
                                c.debe, c.haber, c.codigoCobertura, c.cobertura, c.origen,
                                c.comprobanteAsociado, c.asociadogrupo
                            )
                            FROM Cabecera c
                            WHERE (c.asociado IS NULL OR c.asociado = 0)
                              AND UPPER(TRIM(c.tipo)) IN ('RC', 'RCA', 'RCB', 'NC', 'NCE', 'NCA', 'NCB')
                              AND (c.id NOT IN (SELECT ca.cabecera.id FROM ComprobanteAnulado ca WHERE ca.cabecera.id IS NOT NULL))
                        """);

        Map<String, Object> params = new HashMap<>();

        if (finFiltro != null) {
            jpql.append(" AND (c.codigoCobertura = :financiador OR UPPER(c.cobertura) LIKE :financiadorLike)");
            params.put("financiador", finFiltro);
            params.put("financiadorLike", "%" + finFiltro.toUpperCase() + "%");
        }
        if (fDesde != null) {
            jpql.append(" AND c.fecha >= :fechaDesde");
            params.put("fechaDesde", fDesde);
        }
        if (fHasta != null) {
            jpql.append(" AND c.fecha <= :fechaHasta");
            params.put("fechaHasta", fHasta);
        }

        jpql.append(" ORDER BY c.fecha DESC, c.id DESC");

        var query = entityManager.createQuery(jpql.toString(), ComprobanteSinAsociarDTO.class);
        params.forEach(query::setParameter);

        return query.getResultList();
    }

    public List<CcFinanciadorDTO> getCuentaCorrienteTresNiveles(String financiadorFiltro, String periodoFiltro) {
        return getCuentaCorrienteTresNiveles(financiadorFiltro, periodoFiltro, null, null, "periodo");
    }

    public List<CcFinanciadorDTO> getCuentaCorrienteTresNiveles(String financiadorFiltro, String periodoFiltro,
            String fechaDesde, String fechaHasta) {
        return getCuentaCorrienteTresNiveles(financiadorFiltro, periodoFiltro, fechaDesde, fechaHasta, "periodo");
    }

    @Cacheable(CacheConfig.CACHE_CUENTA_CORRIENTE)
    public List<CcFinanciadorDTO> getCuentaCorrienteTresNiveles(String financiadorFiltro, String periodoFiltro,
            String fechaDesde, String fechaHasta, String criterioFecha) {

        // ── Pre-filtrado a nivel SQL: cargar sólo las familias del rango solicitado ──
        // Según criterioFecha se filtra por 'periodo' (campo periodo de la FC Madre)
        // o por 'fecha' (campo fecha de emisión de la FC Madre).
        // Sigue el mismo patrón de dos pasos ya usado en getTrazabilidad().
        boolean filtrarPorFecha = "fecha".equalsIgnoreCase(criterioFecha);
        LocalDate fDesde = null;
        LocalDate fHasta = null;
        if (fechaDesde != null && !fechaDesde.trim().isEmpty()) {
            try {
                if (filtrarPorFecha) {
                    // Para filtro por fecha: usar el día exacto tal cual vino
                    fDesde = LocalDate.parse(fechaDesde.trim());
                } else {
                    // Para filtro por período: normalizar al primer día del mes
                    fDesde = LocalDate.parse(fechaDesde.trim()).withDayOfMonth(1);
                }
            } catch (Exception ignored) {
            }
        }
        if (fechaHasta != null && !fechaHasta.trim().isEmpty()) {
            try {
                if (filtrarPorFecha) {
                    // Para filtro por fecha: usar el día exacto tal cual vino
                    fHasta = LocalDate.parse(fechaHasta.trim());
                } else {
                    // Para filtro por período: normalizar al último día del mes
                    fHasta = LocalDate.parse(fechaHasta.trim()).with(TemporalAdjusters.lastDayOfMonth());
                }
            } catch (Exception ignored) {
            }
        }
        // Si no se especificó ningún rango, aplicar ventana por defecto desde la fecha
        // mínima permitida
        // (julio 2024 en adelante o factura rescatista más antigua) para evitar cargar
        // histórico anterior.
        if (fDesde == null && fHasta == null) {
            fDesde = obtenerFechaMinimaPermitida();
        }

        List<? extends CabeceraBase> cabeceras = null;
        if (fDesde != null || fHasta != null) {
            // Seleccionar la consulta SQL de pre-filtrado según el criterio elegido
            List<Long> idsGrupos = filtrarPorFecha
                    ? cabeceraRepository.findIdsGruposFacturasPorRangoFechas(fDesde, fHasta)
                    : cabeceraRepository.findIdsGruposFacturasPorRangoPeriodos(fDesde, fHasta);
            if (idsGrupos != null && !idsGrupos.isEmpty()) {
                List<CabeceraLigeraDTO> ligeras = new ArrayList<>();
                int batchSize = 500;
                for (int i = 0; i < idsGrupos.size(); i += batchSize) {
                    List<Long> batch = idsGrupos.subList(i, Math.min(i + batchSize, idsGrupos.size()));
                    ligeras.addAll(cabeceraRepository.findLigeraByGrupoOrAsociadogrupoOrIdIn(batch));
                }

                // Carga transitiva por 'asociado' para incorporar documentos sueltos que
                // apunten a estas familias
                if (!ligeras.isEmpty()) {
                    Map<Long, CabeceraLigeraDTO> conocidosPorId = new HashMap<>();
                    for (CabeceraLigeraDTO l : ligeras) {
                        if (l.getId() != null) {
                            conocidosPorId.put(l.getId(), l);
                        }
                    }
                    List<Long> idsBuscar = new ArrayList<>(conocidosPorId.keySet());
                    while (!idsBuscar.isEmpty()) {
                        List<Long> nuevosIds = new ArrayList<>();
                        for (int i = 0; i < idsBuscar.size(); i += batchSize) {
                            List<Long> batch = idsBuscar.subList(i, Math.min(i + batchSize, idsBuscar.size()));
                            List<CabeceraLigeraDTO> extras = cabeceraRepository.findLigeraByAsociadoIn(batch);
                            for (CabeceraLigeraDTO ext : extras) {
                                if (ext.getId() != null && !conocidosPorId.containsKey(ext.getId())) {
                                    CabeceraLigeraDTO padre = ext.getAsociado() != null
                                            ? conocidosPorId.get(ext.getAsociado())
                                            : null;
                                    if (padre != null && !esVinculoAsociadoValido(ext, padre)) {
                                        continue;
                                    }
                                    conocidosPorId.put(ext.getId(), ext);
                                    ligeras.add(ext);
                                    nuevosIds.add(ext.getId());
                                }
                            }
                        }
                        idsBuscar = nuevosIds;
                    }
                }

                cabeceras = ligeras;
            }
        }
        if (cabeceras == null || cabeceras.isEmpty()) {
            cabeceras = cabeceraRepository.findCabecerasParaCuentaCorriente();
        }

        if (cabeceras == null || cabeceras.isEmpty()) {
            return Collections.emptyList();
        }
        Set<Long> idsAnulados = new HashSet<>(identificarComprobantesAnulados15Dias(cabeceras, null));
        if (!idsAnulados.isEmpty()) {
            cabeceras = cabeceras.stream()
                    .filter(c -> c.getId() == null || !idsAnulados.contains(c.getId()))
                    .collect(Collectors.toList());
            if (cabeceras.isEmpty()) {
                return Collections.emptyList();
            }
        }
        cabeceras = filtrarComprobantesPorPtoVtaFactura(cabeceras);
        // Excluir comprobantes tipo OP y restringir estrictamente a FC, NC, ND y RC
        if (!cabeceras.isEmpty()) {
            cabeceras = cabeceras.stream()
                    .filter(c -> esTipoPermitidoCuentaCorriente(c.getTipo()))
                    .collect(Collectors.toList());
        }
        if (cabeceras.isEmpty()) {
            return Collections.emptyList();
        }
        Set<Long> ndHijosDeNc = new HashSet<>();
        Set<Long> ndHijosDeFc = new HashSet<>();
        clasificarHijosNd(cabeceras, ndHijosDeNc, ndHijosDeFc);
        DateTimeFormatter periodoFormatter = DateTimeFormatter.ofPattern("yyyy-MM");

        // Identificar en lote qué cabeceras tienen prestaciones en la BD de Débitos
        List<Long> idsFcList = new ArrayList<>();
        List<Long> idsNcList = new ArrayList<>();
        List<Long> idsNdList = new ArrayList<>();
        for (CabeceraBase c : cabeceras) {
            if (c.getId() == null) continue;
            String tb = resolverTipoBase(c.getTipo());
            if ("FC".equalsIgnoreCase(tb)) {
                idsFcList.add(c.getId());
            } else if ("NC".equalsIgnoreCase(tb)) {
                idsNcList.add(c.getId());
            } else if ("ND".equalsIgnoreCase(tb)) {
                idsNdList.add(c.getId());
            }
        }

        Set<Long> idsConPrestaciones = new HashSet<>();
        int batchSizePrest = 1000;
        for (int i = 0; i < idsFcList.size(); i += batchSizePrest) {
            List<Long> batch = idsFcList.subList(i, Math.min(i + batchSizePrest, idsFcList.size()));
            idsConPrestaciones.addAll(ambLiquidadoRepository.findCabeceraIdsConPrestaciones(batch));
        }
        for (int i = 0; i < idsNcList.size(); i += batchSizePrest) {
            List<Long> batch = idsNcList.subList(i, Math.min(i + batchSizePrest, idsNcList.size()));
            idsConPrestaciones.addAll(notaDeCreditoRepository.findCabeceraIdsConPrestaciones(batch));
        }
        for (int i = 0; i < idsNdList.size(); i += batchSizePrest) {
            List<Long> batch = idsNdList.subList(i, Math.min(i + batchSizePrest, idsNdList.size()));
            idsConPrestaciones.addAll(notaDeDebitoRepository.findCabeceraIdsConPrestaciones(batch));
        }

        YearMonth ymDesde = null;
        if (fechaDesde != null && !fechaDesde.trim().isEmpty()) {
            String fd = fechaDesde.trim();
            try {
                ymDesde = fd.length() >= 7 ? YearMonth.parse(fd.substring(0, 7)) : YearMonth.parse(fd);
            } catch (Exception ignored) {
            }
        }

        YearMonth ymHasta = null;
        if (fechaHasta != null && !fechaHasta.trim().isEmpty()) {
            String fh = fechaHasta.trim();
            try {
                ymHasta = fh.length() >= 7 ? YearMonth.parse(fh.substring(0, 7)) : YearMonth.parse(fh);
            } catch (Exception ignored) {
            }
        }

        // 1. Agrupar comprobantes por Familia Conexa vinculando documentos sueltos a su
        // documento asociado
        Map<Long, List<CabeceraBase>> familias = agruparComprobantesPorFamilia(cabeceras);

        // Estructura intermedia: Financiador -> Periodo (de la FC) ->
        // List<CcComprobanteDTO> (Facturas Madres)
        Map<String, Map<String, List<CcComprobanteDTO>>> agrupado = new LinkedHashMap<>();

        for (List<CabeceraBase> miembros : familias.values()) {
            if (miembros.isEmpty())
                continue;

            // Determinar la Factura Madre (raíz): FC / FAC / FCE / FCA
            CabeceraBase fcRaiz = miembros.stream()
                    .filter(c -> "FC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))
                            && c.getPtovta() != null && PTO_VTA_PERMITIDOS.contains(c.getPtovta()))
                    .min((c1, c2) -> {
                        boolean c1Self = c1.getAsociado() != null && c1.getAsociado().equals(c1.getId());
                        boolean c2Self = c2.getAsociado() != null && c2.getAsociado().equals(c2.getId());
                        if (c1Self != c2Self)
                            return c1Self ? -1 : 1;
                        if (c1.getFecha() != null && c2.getFecha() != null) {
                            int comp = c1.getFecha().compareTo(c2.getFecha());
                            if (comp != 0)
                                return comp;
                        }
                        return c1.getId().compareTo(c2.getId());
                    })
                    .orElse(null);

            if (fcRaiz == null) {
                // Si la familia no tiene Factura Madre (FC), se descarta según las reglas de
                // negocio
                continue;
            }

            // Financiador: tomado de la FC raíz (o del primer miembro que lo tenga
            // definido)
            String financiador = obtenerNombreFinanciador(fcRaiz);
            if (financiador == null || financiador.trim().isEmpty()
                    || "Sin financiador".equalsIgnoreCase(financiador.trim())) {
                for (CabeceraBase m : miembros) {
                    String finM = obtenerNombreFinanciador(m);
                    if (finM != null && !finM.trim().isEmpty() && !"Sin financiador".equalsIgnoreCase(finM.trim())) {
                        financiador = finM;
                        break;
                    }
                }
            }
            if (financiador == null || financiador.trim().isEmpty()
                    || "Sin financiador".equalsIgnoreCase(financiador.trim())) {
                continue; // Omitir sin financiador
            }

            // Filtro por Financiador
            if (financiadorFiltro != null && !financiadorFiltro.trim().isEmpty()
                    && !"TODAS".equalsIgnoreCase(financiadorFiltro.trim())) {
                String fFiltro = financiadorFiltro.trim().toLowerCase();
                String cod = fcRaiz.getCodigoCobertura() != null ? fcRaiz.getCodigoCobertura().trim().toLowerCase()
                        : "";
                String nom = fcRaiz.getCobertura() != null ? fcRaiz.getCobertura().trim().toLowerCase() : "";
                boolean coincideCod = !cod.isEmpty() && (cod.equals(fFiltro) || fFiltro.equals(cod));
                boolean coincideNom = !nom.isEmpty() && (nom.contains(fFiltro) || fFiltro.contains(nom));
                boolean coincideFin = financiador != null
                        && (financiador.toLowerCase().contains(fFiltro) || fFiltro.contains(financiador.toLowerCase()));
                if (!coincideCod && !coincideNom && !coincideFin) {
                    continue;
                }
            }

            // ── Filtro en memoria por rango de fechas / períodos
            // ──────────────────────────────────
            // La clave de agrupación en la jerarquía siempre es el Período de la FC Madre;
            // el filtro de rango en cambio puede aplicarse sobre 'periodo' o sobre 'fecha'.

            // Período de la FC raíz (se usa como etiqueta de agrupación Nivel 2 siempre)
            LocalDate fechaPeriodo = fcRaiz.getPeriodo();
            if (fechaPeriodo == null) {
                for (CabeceraBase m : miembros) {
                    if (m.getPeriodo() != null) {
                        fechaPeriodo = m.getPeriodo();
                        break;
                    }
                }
            }
            if (fechaPeriodo == null)
                continue;

            if (filtrarPorFecha) {
                // Filtro por fecha de emisión de la FC Madre
                LocalDate fechaEmision = fcRaiz.getFecha();
                if (fechaEmision == null)
                    continue;
                if (fDesde != null && fechaEmision.isBefore(fDesde))
                    continue;
                if (fHasta != null && fechaEmision.isAfter(fHasta))
                    continue;
            } else {
                // Filtro por período prestacional de la FC Madre (comportamiento original)
                YearMonth ymPeriodo = YearMonth.from(fechaPeriodo);
                if (ymDesde != null && ymPeriodo.isBefore(ymDesde))
                    continue;
                if (ymHasta != null && ymPeriodo.isAfter(ymHasta))
                    continue;
            }

            String periodo = fechaPeriodo.format(periodoFormatter);
            if (periodoFiltro != null && !periodoFiltro.trim().isEmpty()) {
                if (!periodo.equalsIgnoreCase(periodoFiltro.trim())) {
                    continue;
                }
            }

            // Construir el árbol de la Factura Madre y sus descendientes
            CcComprobanteDTO facturaDTO = construirArbolExpediente(fcRaiz, miembros, ndHijosDeNc, ndHijosDeFc, idsConPrestaciones);

            agrupado
                    .computeIfAbsent(financiador, k -> new LinkedHashMap<>())
                    .computeIfAbsent(periodo, k -> new ArrayList<>())
                    .add(facturaDTO);
        }

        List<CcFinanciadorDTO> resultadoFinanciadores = new ArrayList<>();

        for (Map.Entry<String, Map<String, List<CcComprobanteDTO>>> entryFin : agrupado.entrySet()) {
            String financiador = entryFin.getKey();
            Map<String, List<CcComprobanteDTO>> periodosMap = entryFin.getValue();

            List<CcPeriodoDTO> periodosDTO = new ArrayList<>();

            for (Map.Entry<String, List<CcComprobanteDTO>> entryPer : periodosMap.entrySet()) {
                String periodo = entryPer.getKey();
                List<CcComprobanteDTO> facturasDTO = entryPer.getValue();

                // Ordenar facturas por fecha descendente, luego número
                facturasDTO.sort(Comparator
                        .comparing(CcComprobanteDTO::getFecha, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(CcComprobanteDTO::getComprobante,
                                Comparator.nullsLast(Comparator.naturalOrder())));

                // Totalizadores Nivel 2 (Período): suman la Factura Madre + todos sus hijos
                // dependientes
                BigDecimal perFacturacion = BigDecimal.ZERO;
                BigDecimal perIncrementos = BigDecimal.ZERO;
                BigDecimal perDebitos = BigDecimal.ZERO;
                BigDecimal perRefacturacion = BigDecimal.ZERO;
                BigDecimal perCobranzas = BigDecimal.ZERO;

                for (CcComprobanteDTO fc : facturasDTO) {
                    perFacturacion = perFacturacion.add(fc.getFacturacionFc());
                    perIncrementos = perIncrementos.add(fc.getIncrementosNd());
                    perDebitos = perDebitos.add(fc.getDebitosNc());
                    perRefacturacion = perRefacturacion.add(fc.getRefacturacionNd());
                    perCobranzas = perCobranzas.add(fc.getCobranzasRc());
                }

                perFacturacion = perFacturacion.setScale(2, RoundingMode.HALF_UP);
                perIncrementos = perIncrementos.setScale(2, RoundingMode.HALF_UP);
                perDebitos = perDebitos.setScale(2, RoundingMode.HALF_UP);
                perRefacturacion = perRefacturacion.setScale(2, RoundingMode.HALF_UP);
                perCobranzas = perCobranzas.setScale(2, RoundingMode.HALF_UP);

                BigDecimal perSaldo = perFacturacion
                        .add(perIncrementos)
                        .add(perRefacturacion)
                        .subtract(perDebitos)
                        .subtract(perCobranzas)
                        .setScale(2, RoundingMode.HALF_UP);

                periodosDTO.add(new CcPeriodoDTO(
                        periodo,
                        perFacturacion,
                        perIncrementos,
                        perDebitos,
                        perRefacturacion,
                        perCobranzas,
                        perSaldo,
                        facturasDTO));
            }

            // Ordenar períodos cronológicamente inverso (más reciente primero)
            periodosDTO.sort(
                    Comparator.comparing(CcPeriodoDTO::getPeriodo, Comparator.nullsLast(Comparator.reverseOrder())));

            if (periodosDTO.isEmpty()) {
                continue;
            }

            // Totalizadores Nivel 1 (Financiador)
            BigDecimal finFacturacion = periodosDTO.stream()
                    .map(CcPeriodoDTO::getFacturacionFc)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal finIncrementos = periodosDTO.stream()
                    .map(CcPeriodoDTO::getIncrementosNd)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal finDebitos = periodosDTO.stream()
                    .map(CcPeriodoDTO::getDebitosNc)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal finRefacturacion = periodosDTO.stream()
                    .map(CcPeriodoDTO::getRefacturacionNd)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal finCobranzas = periodosDTO.stream()
                    .map(CcPeriodoDTO::getCobranzasRc)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal finSaldo = finFacturacion
                    .add(finIncrementos)
                    .add(finRefacturacion)
                    .subtract(finDebitos)
                    .subtract(finCobranzas)
                    .setScale(2, RoundingMode.HALF_UP);

            resultadoFinanciadores.add(new CcFinanciadorDTO(
                    financiador,
                    finFacturacion,
                    finIncrementos,
                    finDebitos,
                    finRefacturacion,
                    finCobranzas,
                    finSaldo,
                    periodosDTO));
        }

        // Ordenar financiadores por saldo descendente
        resultadoFinanciadores.sort(
                Comparator.comparing(CcFinanciadorDTO::getSaldo, Comparator.nullsLast(Comparator.reverseOrder())));

        return resultadoFinanciadores;
    }

    private CcComprobanteDTO construirArbolExpediente(CabeceraBase fcRaiz, List<? extends CabeceraBase> miembros,
            Set<Long> ndHijosDeNc, Set<Long> ndHijosDeFc, Set<Long> idsConPrestaciones) {
        CcComprobanteDTO rootDTO = mapearAComprobanteDTO(fcRaiz, ndHijosDeNc, ndHijosDeFc, idsConPrestaciones);
        rootDTO.setNivel(0);
        rootDTO.setId(fcRaiz.getId());
        rootDTO.setAsociado(fcRaiz.getAsociado());
        rootDTO.setAsociadogrupo(fcRaiz.getAsociadogrupo());
        rootDTO.setComprobanteAsociado(fcRaiz.getComprobanteAsociado());
        rootDTO.setOrigenTipo("FC");
        rootDTO.setLetra(fcRaiz.getLetra());
        rootDTO.setPtovta(fcRaiz.getPtovta());
        rootDTO.setNumero(fcRaiz.getNumero());
        rootDTO.setTienePrestaciones(fcRaiz.getId() != null && idsConPrestaciones != null && idsConPrestaciones.contains(fcRaiz.getId()));

        Long grupoRaiz = (fcRaiz.getAsociadogrupo() != null && fcRaiz.getAsociadogrupo() != 0L)
                ? fcRaiz.getAsociadogrupo()
                : null;

        Map<Long, CabeceraBase> preliminaresPorId = new HashMap<>();
        for (CabeceraBase m : miembros) {
            if (m.getId() != null) {
                preliminaresPorId.put(m.getId(), m);
            }
        }

        miembros = miembros.stream()
                .filter(c -> esTipoPermitidoCuentaCorriente(c.getTipo()))
                .filter(c -> {
                    if (Objects.equals(c.getId(), fcRaiz.getId())) {
                        return true;
                    }
                    Long grupoMiembro = (c.getAsociadogrupo() != null && c.getAsociadogrupo() != 0L)
                            ? c.getAsociadogrupo()
                            : null;
                    if (grupoRaiz != null && grupoMiembro != null && !Objects.equals(grupoRaiz, grupoMiembro)) {
                        // Si tiene otro asociadogrupo explícito, solo se admite si apunta válidamente a
                        // una NC/ND de esta familia
                        if (c.getAsociado() == null || Objects.equals(c.getAsociado(), c.getId())
                                || Objects.equals(c.getAsociado(), fcRaiz.getId())) {
                            return false;
                        }
                        CabeceraBase padre = preliminaresPorId.get(c.getAsociado());
                        return padre != null && esVinculoAsociadoValido(c, padre);
                    }
                    if (c.getAsociado() != null && !Objects.equals(c.getAsociado(), c.getId())) {
                        CabeceraBase padre = preliminaresPorId.get(c.getAsociado());
                        if (padre != null && !esVinculoAsociadoValido(c, padre)) {
                            return false;
                        }
                    }
                    return true;
                })
                .collect(Collectors.toList());

        Map<Long, CabeceraBase> miembrosMap = new HashMap<>();
        for (CabeceraBase m : miembros) {
            if (m.getId() != null)
                miembrosMap.put(m.getId(), m);
        }

        // Construir mapa de hijos directos en memoria usando la columna asociado
        // padreId -> List<CabeceraBase>
        Map<Long, List<CabeceraBase>> hijosPorPadre = new LinkedHashMap<>();

        for (CabeceraBase c : miembros) {
            if (Objects.equals(c.getId(), fcRaiz.getId()))
                continue;

            Long padreId = c.getAsociado();
            // Si el asociado apunta a sí mismo:
            if (padreId != null && padreId.equals(c.getId())) {
                padreId = null;
            }

            if (padreId != null) {
                hijosPorPadre.computeIfAbsent(padreId, k -> new ArrayList<>()).add(c);
            } else {
                // Si asociado es nulo:
                // Caso especial de RC: si comparte grupo con una ND de la familia, su padre es
                // esa ND
                Long padrePorGrupo = null;
                if (c.getGrupo() != null && c.getGrupo() != 0L) {
                    for (CabeceraBase cand : miembros) {
                        if (!Objects.equals(cand.getId(), c.getId())
                                && "ND".equalsIgnoreCase(resolverTipoBase(cand.getTipo()))
                                && Objects.equals(cand.getGrupo(), c.getGrupo())) {
                            padrePorGrupo = cand.getId();
                            break;
                        }
                    }
                }
                if (padrePorGrupo != null && !Objects.equals(padrePorGrupo, c.getId())) {
                    hijosPorPadre.computeIfAbsent(padrePorGrupo, k -> new ArrayList<>()).add(c);
                } else {
                    // Si no tiene asociado ni grupo específico, es hijo directo de la Factura Madre
                    hijosPorPadre.computeIfAbsent(fcRaiz.getId(), k -> new ArrayList<>()).add(c);
                }
            }
        }

        // Ordenar hijos por fecha ASC, id ASC dentro de cada padre
        for (List<CabeceraBase> listaHijos : hijosPorPadre.values()) {
            listaHijos.sort((c1, c2) -> {
                if (c1.getFecha() != null && c2.getFecha() != null) {
                    int comp = c1.getFecha().compareTo(c2.getFecha());
                    if (comp != 0)
                        return comp;
                }
                if (c1.getId() != null && c2.getId() != null) {
                    return c1.getId().compareTo(c2.getId());
                }
                return 0;
            });
        }

        // Recorrido en profundidad recursivo para construir la lista de descendientes
        // con su nivel
        List<CcComprobanteDTO> descendientes = new ArrayList<>();
        Set<Long> visitados = new HashSet<>();
        if (fcRaiz.getId() != null) {
            visitados.add(fcRaiz.getId());
        }

        recorrerDescendientesEnProfundidad(fcRaiz.getId(), 1, hijosPorPadre, descendientes, visitados, ndHijosDeNc,
                ndHijosDeFc, miembrosMap, idsConPrestaciones);

        // Seguridad: agregar cualquier miembro no visitado de la familia
        for (CabeceraBase c : miembros) {
            if (c.getId() != null && !visitados.contains(c.getId())) {
                visitados.add(c.getId());
                CcComprobanteDTO orfDTO = mapearAComprobanteDTO(c, ndHijosDeNc, ndHijosDeFc, idsConPrestaciones);
                orfDTO.setNivel(1);
                orfDTO.setId(c.getId());
                orfDTO.setAsociado(c.getAsociado());
                orfDTO.setAsociadogrupo(c.getAsociadogrupo());

                String compAsoc = c.getComprobanteAsociado();
                if ((compAsoc == null || compAsoc.trim().isEmpty()) && c.getAsociado() != null) {
                    CabeceraBase padreObj = miembrosMap.get(c.getAsociado());
                    if (padreObj != null) {
                        compAsoc = formatearComprobante(padreObj);
                    }
                }
                orfDTO.setComprobanteAsociado(compAsoc);
                String t = resolverTipoBase(c.getTipo());
                String origenTipo = t;
                if ("RC".equalsIgnoreCase(t))
                    origenTipo = "COB";
                else if ("NC".equalsIgnoreCase(t))
                    origenTipo = "DEB";
                else if ("ND".equalsIgnoreCase(t)) {
                    origenTipo = (c.getId() != null && ndHijosDeNc.contains(c.getId())) ? "REF"
                            : ((c.getId() != null && ndHijosDeFc.contains(c.getId())) ? "INC" : "ND");
                }
                orfDTO.setOrigenTipo(origenTipo);
                descendientes.add(orfDTO);
            }
        }

        rootDTO.setHijos(descendientes);

        // ── HIJO FC RAÍZ (posición 0): factura de origen con monto bruto original
        // ──────────
        // Se inserta PRIMERO en la lista de hijos para que el acordeón muestre la FC
        // cabecera
        // con su importe bruto original (antes de cualquier descuento), dejando las
        // demás
        // columnas financieras en cero. El padre (rootDTO) NO se modifica y sigue
        // mostrando
        // el saldo neto real con todas las deducciones aplicadas.
        BigDecimal montoBrutoOriginal = fcRaiz.getDebe() != null
                ? fcRaiz.getDebe().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        CcComprobanteDTO hijoFcRaiz = new CcComprobanteDTO(
                fcRaiz.getTipo() != null ? fcRaiz.getTipo().trim().toUpperCase() : "FC",
                formatearComprobante(fcRaiz),
                fcRaiz.getFecha() != null ? fcRaiz.getFecha().toString() : "",
                montoBrutoOriginal, // facturacionFc = monto bruto original
                BigDecimal.ZERO, // incrementosNd = 0
                BigDecimal.ZERO, // debitosNc = 0
                BigDecimal.ZERO, // refacturacionNd = 0
                BigDecimal.ZERO, // cobranzasRc = 0
                montoBrutoOriginal // saldo = monto bruto (sin deducciones)
        );
        hijoFcRaiz.setId(fcRaiz.getId());
        hijoFcRaiz.setAsociado(fcRaiz.getAsociado());
        hijoFcRaiz.setAsociadogrupo(fcRaiz.getAsociadogrupo());
        hijoFcRaiz.setNivel(1);
        hijoFcRaiz.setOrigenTipo("FC");
        hijoFcRaiz.setLetra(fcRaiz.getLetra());
        hijoFcRaiz.setPtovta(fcRaiz.getPtovta());
        hijoFcRaiz.setNumero(fcRaiz.getNumero());
        hijoFcRaiz.setTienePrestaciones(fcRaiz.getId() != null && idsConPrestaciones != null && idsConPrestaciones.contains(fcRaiz.getId()));

        descendientes.add(0, hijoFcRaiz);

        // Saldo consolidado de la Factura Madre:
        // Saldo = Facturación FC + sum(incrementos) + sum(refacturacion) - sum(debitos)
        // - sum(cobranzas)
        BigDecimal totFc = rootDTO.getFacturacionFc();
        BigDecimal totInc = rootDTO.getIncrementosNd();
        BigDecimal totDeb = rootDTO.getDebitosNc();
        BigDecimal totRef = rootDTO.getRefacturacionNd();
        BigDecimal totCob = rootDTO.getCobranzasRc();

        for (CcComprobanteDTO h : descendientes) {
            // Saltar el hijo FC inyectado (posición 0): su facturacionFc ya está
            // contabilizada en rootDTO.getFacturacionFc() (el debe de la FC raíz).
            // Sumarlo nuevamente inflaría el saldo del encabezado padre.
            if ("FC".equalsIgnoreCase(h.getOrigenTipo()))
                continue;
            totFc = totFc.add(h.getFacturacionFc());
            totInc = totInc.add(h.getIncrementosNd());
            totDeb = totDeb.add(h.getDebitosNc());
            totRef = totRef.add(h.getRefacturacionNd());
            totCob = totCob.add(h.getCobranzasRc());
        }

        BigDecimal saldoConsolidado = totFc
                .add(totInc)
                .add(totRef)
                .subtract(totDeb)
                .subtract(totCob)
                .setScale(2, RoundingMode.HALF_UP);

        rootDTO.setFacturacionFc(totFc.setScale(2, RoundingMode.HALF_UP));
        rootDTO.setIncrementosNd(totInc.setScale(2, RoundingMode.HALF_UP));
        rootDTO.setDebitosNc(totDeb.setScale(2, RoundingMode.HALF_UP));
        rootDTO.setRefacturacionNd(totRef.setScale(2, RoundingMode.HALF_UP));
        rootDTO.setCobranzasRc(totCob.setScale(2, RoundingMode.HALF_UP));
        rootDTO.setSaldo(saldoConsolidado);

        return rootDTO;
    }

    private void recorrerDescendientesEnProfundidad(Long padreId, int nivel,
            Map<Long, List<CabeceraBase>> hijosPorPadre,
            List<CcComprobanteDTO> resultado,
            Set<Long> visitados,
            Set<Long> ndHijosDeNc,
            Set<Long> ndHijosDeFc,
            Map<Long, CabeceraBase> miembrosMap,
            Set<Long> idsConPrestaciones) {
        if (padreId == null)
            return;
        List<CabeceraBase> hijos = hijosPorPadre.get(padreId);
        if (hijos == null || hijos.isEmpty())
            return;

        for (CabeceraBase h : hijos) {
            if (h.getId() != null && visitados.contains(h.getId()))
                continue;
            if (h.getId() != null)
                visitados.add(h.getId());

            CcComprobanteDTO hijoDTO = mapearAComprobanteDTO(h, ndHijosDeNc, ndHijosDeFc, idsConPrestaciones);
            hijoDTO.setNivel(nivel);
            hijoDTO.setId(h.getId());
            hijoDTO.setAsociado(h.getAsociado());
            hijoDTO.setAsociadogrupo(h.getAsociadogrupo());

            String compAsoc = h.getComprobanteAsociado();
            if ((compAsoc == null || compAsoc.trim().isEmpty()) && h.getAsociado() != null && miembrosMap != null) {
                CabeceraBase padreObj = miembrosMap.get(h.getAsociado());
                if (padreObj != null) {
                    compAsoc = formatearComprobante(padreObj);
                }
            }
            hijoDTO.setComprobanteAsociado(compAsoc);

            String tipoBase = resolverTipoBase(h.getTipo());
            if ("RC".equalsIgnoreCase(tipoBase)) {
                hijoDTO.setOrigenTipo("COB");
            } else if ("NC".equalsIgnoreCase(tipoBase)) {
                hijoDTO.setOrigenTipo("DEB");
            } else if ("ND".equalsIgnoreCase(tipoBase)) {
                if (h.getId() != null && ndHijosDeNc.contains(h.getId())) {
                    hijoDTO.setOrigenTipo("REF");
                } else if (h.getId() != null && ndHijosDeFc.contains(h.getId())) {
                    hijoDTO.setOrigenTipo("INC");
                } else {
                    hijoDTO.setOrigenTipo("ND");
                }
            } else {
                hijoDTO.setOrigenTipo(tipoBase);
            }

            resultado.add(hijoDTO);

            if (h.getId() != null) {
                recorrerDescendientesEnProfundidad(h.getId(), nivel + 1, hijosPorPadre, resultado, visitados,
                        ndHijosDeNc, ndHijosDeFc, miembrosMap, idsConPrestaciones);
            }
        }
    }

    private CcComprobanteDTO mapearAComprobanteDTO(CabeceraBase c, Set<Long> ndHijosDeNc, Set<Long> ndHijosDeFc,
            Set<Long> idsConPrestaciones) {
        String tipoBase = resolverTipoBase(c.getTipo());
        String tipoRaw = c.getTipo() != null ? c.getTipo().trim().toUpperCase() : "";
        String comp = formatearComprobante(c);
        String fecha = c.getFecha() != null ? c.getFecha().toString() : "";

        BigDecimal facturacion = BigDecimal.ZERO;
        BigDecimal incrementos = BigDecimal.ZERO;
        BigDecimal debitos = BigDecimal.ZERO;
        BigDecimal refacturacion = BigDecimal.ZERO;
        BigDecimal cobranzas = BigDecimal.ZERO;

        switch (tipoBase) {
            case "FC" -> {
                facturacion = c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO;
            }
            case "NC" -> {
                debitos = (c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0)
                        ? c.getHaber()
                        : (c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO);
            }
            case "RC" -> {
                cobranzas = (c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0)
                        ? c.getHaber()
                        : (c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO);
            }
            case "ND" -> {
                BigDecimal montoNd = c.getDebe() != null ? c.getDebe()
                        : (c.getHaber() != null ? c.getHaber() : BigDecimal.ZERO);
                if (c.getId() != null && ndHijosDeNc.contains(c.getId())) {
                    refacturacion = montoNd;
                } else if (c.getId() != null && ndHijosDeFc.contains(c.getId())) {
                    incrementos = montoNd;
                }
            }
            default -> {
                if (c.getDebe() != null && c.getDebe().compareTo(BigDecimal.ZERO) > 0) {
                    facturacion = c.getDebe();
                } else if (c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0) {
                    cobranzas = c.getHaber();
                }
            }
        }

        facturacion = facturacion.setScale(2, RoundingMode.HALF_UP);
        incrementos = incrementos.setScale(2, RoundingMode.HALF_UP);
        debitos = debitos.setScale(2, RoundingMode.HALF_UP);
        refacturacion = refacturacion.setScale(2, RoundingMode.HALF_UP);
        cobranzas = cobranzas.setScale(2, RoundingMode.HALF_UP);

        BigDecimal saldo = facturacion
                .add(incrementos)
                .add(refacturacion)
                .subtract(debitos)
                .subtract(cobranzas)
                .setScale(2, RoundingMode.HALF_UP);

        CcComprobanteDTO dto = new CcComprobanteDTO(
                tipoRaw,
                comp,
                fecha,
                facturacion,
                incrementos,
                debitos,
                refacturacion,
                cobranzas,
                saldo);
        dto.setLetra(c.getLetra());
        dto.setPtovta(c.getPtovta());
        dto.setNumero(c.getNumero());
        dto.setTienePrestaciones(c.getId() != null && idsConPrestaciones != null && idsConPrestaciones.contains(c.getId()));
        return dto;
    }

    private String obtenerNombreFinanciador(CabeceraBase c) {
        String cod = c.getCodigoCobertura() != null && !c.getCodigoCobertura().trim().isEmpty()
                ? c.getCodigoCobertura().trim()
                : null;
        String nom = c.getCobertura() != null && !c.getCobertura().trim().isEmpty()
                ? c.getCobertura().trim()
                : null;

        if (cod != null && nom != null) {
            if (nom.startsWith(cod)) {
                return nom;
            }
            return cod + " - " + nom;
        } else if (nom != null) {
            return nom;
        } else if (cod != null) {
            return cod;
        }
        return "Sin financiador";
    }

    private String formatearComprobante(CabeceraBase c) {
        if (c == null)
            return "";
        try {
            if (c.getComprobante() != null && !c.getComprobante().trim().isEmpty()) {
                return c.getComprobante().trim();
            }
            String tipo = c.getTipo() != null ? c.getTipo().trim().toUpperCase() : "";
            if ("RC".equalsIgnoreCase(tipo)) {
                if (c.getNumero() != null && c.getNumero() != 0) {
                    return String.valueOf(c.getNumero());
                }
                return c.getId() != null ? "RC #" + c.getId() : "-";
            }
            String letra = c.getLetra() != null ? c.getLetra().trim().toUpperCase() : "";
            int ptovta = c.getPtovta() != null ? c.getPtovta() : 0;
            int numero = c.getNumero() != null ? c.getNumero() : 0;
            return String.format("%s %s%04d-%08d", tipo, letra, ptovta, numero).trim();
        } catch (Exception e) {
            try {
                return c.getId() != null ? ("DOC #" + c.getId()) : "";
            } catch (Exception ex) {
                return "";
            }
        }
    }

    /**
     * Matriz Anual de Recaudación:
     * Cruza los financiadores contra los 12 meses de un año específico,
     * sumando únicamente los comprobantes de cobro.
     *
     * @param anioObjetivo año a consultar (si es nulo, se utiliza el año calendario
     *                     actual)
     * @return MatrizRecaudacionDTO con los años disponibles, filas por financiador,
     *         totales mensuales y gran total.
     */
    public MatrizRecaudacionDTO getMatrizRecaudacion(Integer anioObjetivo) {
        return getMatrizRecaudacion(anioObjetivo, null);
    }

    @Cacheable(CacheConfig.CACHE_MATRIZ)
    public MatrizRecaudacionDTO getMatrizRecaudacion(Integer anioObjetivo, String financiadorFiltro) {
        int anio = anioObjetivo != null ? anioObjetivo : LocalDate.now().getYear();

        List<Integer> aniosDisponibles = cabeceraRepository.obtenerAniosRecaudacionDisponibles();
        if (aniosDisponibles == null) {
            aniosDisponibles = new ArrayList<>();
        }

        // Si anioObjetivo fue nulo y el año actual no tiene datos pero existen años
        // previos, seleccionamos el más reciente
        if (anioObjetivo == null && !aniosDisponibles.isEmpty() && !aniosDisponibles.contains(anio)) {
            anio = aniosDisponibles.get(0);
        }

        List<Object[]> rows = cabeceraRepository.obtenerMatrizRecaudacionPorAnio(anio);

        String nombreCobertura = null;
        if (financiadorFiltro != null && !financiadorFiltro.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(financiadorFiltro.trim())) {
            for (DirectorioCoberturaDTO c : getCoberturasDisponiblesProxy()) {
                if (c.getCodigo().equalsIgnoreCase(financiadorFiltro.trim())) {
                    nombreCobertura = c.getNombre() != null ? c.getNombre().trim().toLowerCase() : null;
                    break;
                }
            }
        }

        Map<String, MatrizRecaudacionFilaDTO> mapaFinanciadores = new LinkedHashMap<>();
        BigDecimal[] totalesMes = MatrizRecaudacionDTO.inicializarArrayMeses();
        BigDecimal granTotal = BigDecimal.ZERO;

        for (Object[] row : rows) {
            String rawFinanciador = row[0] != null ? row[0].toString().trim() : "Sin financiador";
            int mes = row[1] != null ? ((Number) row[1]).intValue() : 0;
            BigDecimal monto = row[2] != null
                    ? new BigDecimal(row[2].toString()).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            String codCob = row.length > 3 && row[3] != null ? row[3].toString().trim() : "";

            String financiador;
            if (!codCob.isEmpty()) {
                if (rawFinanciador.toLowerCase().startsWith(codCob.toLowerCase() + " - ")
                        || rawFinanciador.toLowerCase().startsWith(codCob.toLowerCase() + "-")) {
                    financiador = rawFinanciador;
                } else if (!rawFinanciador.equalsIgnoreCase("Sin financiador")) {
                    financiador = codCob + " - " + rawFinanciador;
                } else {
                    financiador = codCob;
                }
            } else {
                financiador = rawFinanciador;
            }

            if (financiadorFiltro != null && !financiadorFiltro.trim().isEmpty()
                    && !"TODAS".equalsIgnoreCase(financiadorFiltro.trim())) {
                String fFiltro = financiadorFiltro.trim().toLowerCase();
                boolean coincideCod = !codCob.isEmpty() && codCob.equalsIgnoreCase(financiadorFiltro.trim());
                boolean coincideNombre = !rawFinanciador.isEmpty() && rawFinanciador.toLowerCase().contains(fFiltro);
                boolean coincidePorDenominacion = nombreCobertura != null
                        && (rawFinanciador.toLowerCase().contains(nombreCobertura)
                                || nombreCobertura.contains(rawFinanciador.toLowerCase()));
                if (!coincideCod && !coincideNombre && !coincidePorDenominacion) {
                    continue;
                }
            }

            MatrizRecaudacionFilaDTO fila = mapaFinanciadores.computeIfAbsent(
                    financiador,
                    k -> {
                        MatrizRecaudacionFilaDTO f = new MatrizRecaudacionFilaDTO(k);
                        if (!codCob.isEmpty()) {
                            f.setCodigoFinanciador(codCob);
                        }
                        return f;
                    });
            if (fila.getCodigoFinanciador() == null && !codCob.isEmpty()) {
                fila.setCodigoFinanciador(codCob);
            }

            int mesIndex = mes - 1; // Mes 1 (Enero) -> índice 0, Mes 12 (Diciembre) -> índice 11
            if (mesIndex >= 0 && mesIndex < 12) {
                // Inyectar en el array del mes para esta fila
                fila.getMeses()[mesIndex] = fila.getMeses()[mesIndex].add(monto);
                fila.setTotalAnual(fila.getTotalAnual().add(monto));

                // Incrementar acumuladores globales
                totalesMes[mesIndex] = totalesMes[mesIndex].add(monto);
                granTotal = granTotal.add(monto);
            }
        }

        // Ordenar filas por totalAnual descendente
        List<MatrizRecaudacionFilaDTO> filas = new ArrayList<>(mapaFinanciadores.values());
        filas.sort(Comparator.comparing(MatrizRecaudacionFilaDTO::getTotalAnual,
                Comparator.nullsLast(Comparator.reverseOrder())));

        return new MatrizRecaudacionDTO(
                anio,
                aniosDisponibles,
                filas,
                totalesMes,
                granTotal);
    }

    /**
     * Módulo de Detalle y Trazabilidad (Árbol Encadenado):
     * Agrupa comprobantes vinculados a la misma cadena de vida (por
     * asociadogrupo/grupo/id),
     * reconstruyendo su cronología de eventos (FC -> NC -> ND -> RC) y metadatos de
     * prestación.
     *
     * @param financiadorFiltro filtro opcional por financiador o código de
     *                          cobertura
     * @param medicoFiltro      filtro opcional por profesional / médico
     *                          interviniente
     * @param periodoFiltro     filtro opcional por período (YYYY-MM)
     * @return Lista de hasta 500 expedientes/cadenas ordenadas cronológicamente
     */
    public List<CadenaTrazabilidadDTO> getTrazabilidad(String financiadorFiltro, String medicoFiltro,
            String periodoFiltro) {
        return getTrazabilidad(financiadorFiltro, medicoFiltro, periodoFiltro, null, null);
    }

    @Cacheable(CacheConfig.CACHE_TRAZABILIDAD)
    public List<CadenaTrazabilidadDTO> getTrazabilidad(String financiadorFiltro, String medicoFiltro,
            String periodoFiltro, String fechaDesde, String fechaHasta) {
        return getTrazabilidad(financiadorFiltro, medicoFiltro, periodoFiltro, fechaDesde, fechaHasta, null, null,
                null);
    }

    @Cacheable(CacheConfig.CACHE_TRAZABILIDAD)
    public List<CadenaTrazabilidadDTO> getTrazabilidad(String financiadorFiltro, String medicoFiltro,
            String periodoFiltro, String fechaDesde, String fechaHasta, Integer ptovtaFiltro, String letraFiltro,
            Long numeroFiltro) {
        LocalDate fDesde = null;
        LocalDate fHasta = null;
        if (fechaDesde != null && !fechaDesde.trim().isEmpty()) {
            try {
                fDesde = LocalDate.parse(fechaDesde.trim());
            } catch (Exception ignored) {
            }
        }
        if (fechaHasta != null && !fechaHasta.trim().isEmpty()) {
            try {
                fHasta = LocalDate.parse(fechaHasta.trim());
            } catch (Exception ignored) {
            }
        }
        // Si no se pasaron fechas específicas pero sí un período (ej: "2026-03"):
        if (fDesde == null && fHasta == null && periodoFiltro != null && !periodoFiltro.trim().isEmpty()
                && !"TODOS".equalsIgnoreCase(periodoFiltro.trim())) {
            try {
                YearMonth ym = YearMonth.parse(periodoFiltro.trim());
                fDesde = ym.atDay(1);
                fHasta = ym.atEndOfMonth();
            } catch (Exception ignored) {
            }
        }
        // Protección contra OOM: si no se especificó ninguna fecha ni período, acotar
        // por defecto a los últimos 12 meses
        if (fDesde == null && fHasta == null) {
            fDesde = LocalDate.now().minusMonths(12).withDayOfMonth(1);
        }

        String letraLimpia = (letraFiltro != null && !letraFiltro.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(letraFiltro.trim()))
                        ? letraFiltro.trim().toUpperCase()
                        : null;
        boolean tieneFiltrosFactura = ptovtaFiltro != null || letraLimpia != null || numeroFiltro != null;

        List<Long> idsGrupos = null;
        try {
            if (tieneFiltrosFactura) {
                idsGrupos = cabeceraRepository.findIdsGruposFacturasTrazabilidadFiltrada(
                        fDesde, fHasta, financiadorFiltro, ptovtaFiltro, letraLimpia, numeroFiltro, 500);
            } else {
                idsGrupos = cabeceraRepository.findIdsGruposFacturasPorRangoFechasYFinanciador(fDesde, fHasta,
                        financiadorFiltro, 500);
            }
        } catch (Exception e) {
            log.warn("Error en findIdsGruposFacturasPorRangoFechasYFinanciador: {}", e.getMessage());
        }

        if (idsGrupos == null || idsGrupos.isEmpty()) {
            // Fallback para tests unitarios o casos donde
            // findIdsGruposFacturasPorRangoFechas esté mockeado
            try {
                idsGrupos = cabeceraRepository.findIdsGruposFacturasPorRangoFechas(fDesde, fHasta);
                if (idsGrupos != null && idsGrupos.size() > 500) {
                    idsGrupos = idsGrupos.subList(0, 500);
                }
            } catch (Exception ignored) {
            }
        }

        if (idsGrupos == null || idsGrupos.isEmpty()) {
            return Collections.emptyList();
        }

        List<? extends CabeceraBase> comprobantes;
        List<CabeceraLigeraDTO> ligeros = new ArrayList<>();
        int batchSize = 500;
        for (int i = 0; i < idsGrupos.size(); i += batchSize) {
            List<Long> batch = idsGrupos.subList(i, Math.min(i + batchSize, idsGrupos.size()));
            ligeros.addAll(cabeceraRepository.findLigeraByGrupoOrAsociadogrupoOrIdIn(batch));
        }
        if (!ligeros.isEmpty()) {
            comprobantes = ligeros;
        } else {
            List<Cabecera> entidades = new ArrayList<>();
            for (int i = 0; i < idsGrupos.size(); i += batchSize) {
                List<Long> batch = idsGrupos.subList(i, Math.min(i + batchSize, idsGrupos.size()));
                entidades.addAll(cabeceraRepository.findByGrupoOrAsociadogrupoOrIdIn(batch));
            }
            comprobantes = entidades;
        }

        if (comprobantes == null || comprobantes.isEmpty()) {
            return Collections.emptyList();
        }

        Set<Long> idsAnulados = new HashSet<>(identificarComprobantesAnulados15Dias(comprobantes, null));
        if (!idsAnulados.isEmpty()) {
            comprobantes = comprobantes.stream()
                    .filter(c -> c.getId() == null || !idsAnulados.contains(c.getId()))
                    .collect(Collectors.toList());
            if (comprobantes.isEmpty()) {
                return Collections.emptyList();
            }
        }
        comprobantes = filtrarComprobantesPorPtoVtaFactura(comprobantes);
        if (comprobantes.isEmpty()) {
            return Collections.emptyList();
        }

        return construirCadenasTrazabilidad(comprobantes, financiadorFiltro, medicoFiltro, periodoFiltro, fDesde,
                fHasta, ptovtaFiltro, letraLimpia, numeroFiltro);
    }

    private List<CadenaTrazabilidadDTO> construirCadenasTrazabilidad(
            List<? extends CabeceraBase> comprobantes,
            String financiadorFiltro, String medicoFiltro, String periodoFiltro,
            LocalDate fDesde, LocalDate fHasta) {
        return construirCadenasTrazabilidad(comprobantes, financiadorFiltro, medicoFiltro, periodoFiltro, fDesde,
                fHasta, null, null, null);
    }

    /**
     * Construye la lista de {@link CadenaTrazabilidadDTO} a partir de un conjunto
     * de comprobantes
     * ya cargados y filtrados (sin anulados). Este método es reutilizado por
     * {@link #getTrazabilidad} y {@link #getBuclesInsistencia} para evitar
     * duplicación de lógica.
     */
    private List<CadenaTrazabilidadDTO> construirCadenasTrazabilidad(
            List<? extends CabeceraBase> comprobantes,
            String financiadorFiltro, String medicoFiltro, String periodoFiltro,
            LocalDate fDesde, LocalDate fHasta,
            Integer ptovtaFiltro, String letraFiltro, Long numeroFiltro) {

        Set<Long> ndHijosDeNc = new HashSet<>();
        Set<Long> ndHijosDeFc = new HashSet<>();
        clasificarHijosNd(comprobantes, ndHijosDeNc, ndHijosDeFc);

        // Agrupar en memoria por familia conexa asegurando vincular documentos sueltos
        // a su comprobante asociado
        Map<Long, List<CabeceraBase>> grupos = agruparComprobantesPorFamilia(comprobantes);

        // Obtener IDs de las facturas raíces de cada grupo para precargar prestaciones
        // y médicos
        Set<Long> fcIds = new HashSet<>();
        for (List<CabeceraBase> miembros : grupos.values()) {
            CabeceraBase fcRaiz = miembros.stream()
                    .filter(c -> "FC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))
                            && c.getPtovta() != null && PTO_VTA_PERMITIDOS.contains(c.getPtovta()))
                    .findFirst()
                    .orElse(null);
            if (fcRaiz != null && fcRaiz.getId() != null) {
                fcIds.add(fcRaiz.getId());
            }
        }

        // Carga batch de prestaciones por FC en lotes seguros de 500 elementos usando
        // DTOs livianos
        Map<Long, PrestacionLigeraDTO> prestacionPorFc = new HashMap<>();
        if (!fcIds.isEmpty()) {
            List<Long> fcIdsList = new ArrayList<>(fcIds);
            int batchSize = 500;
            for (int i = 0; i < fcIdsList.size(); i += batchSize) {
                List<Long> batch = fcIdsList.subList(i, Math.min(i + batchSize, fcIdsList.size()));
                List<PrestacionLigeraDTO> dtos = ambLiquidadoRepository.findPrestacionesLigerasPorCabeceraIds(batch);
                if (dtos != null && !dtos.isEmpty()) {
                    dtos.forEach(dto -> prestacionPorFc.putIfAbsent(dto.getIdCabecera(), dto));
                } else {
                    ambLiquidadoRepository.findByCabecera_IdIn(batch).stream()
                            .filter(al -> al.getCabecera() != null)
                            .forEach(al -> prestacionPorFc.putIfAbsent(al.getCabecera().getId(),
                                    new PrestacionLigeraDTO(al.getCabecera().getId(),
                                            (al.getMedico() != null && !al.getMedico().trim().isEmpty()) ? al.getMedico() : al.getEfector(),
                                            al.getDescripcion(), al.getOperador())));
                }
            }
        }

        // Carga batch de usuarios responsables de NC y ND en lotes seguros usando DTOs
        // livianos
        Set<Long> ncIds = comprobantes.stream()
                .filter(c -> "NC".equalsIgnoreCase(resolverTipoBase(c.getTipo())))
                .map(CabeceraBase::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<NotaCreditoLigeraDTO> notasCredito = new ArrayList<>();
        if (!ncIds.isEmpty()) {
            List<Long> ncIdsList = new ArrayList<>(ncIds);
            int batchSize = 500;
            for (int i = 0; i < ncIdsList.size(); i += batchSize) {
                List<Long> batch = ncIdsList.subList(i, Math.min(i + batchSize, ncIdsList.size()));
                List<NotaCreditoLigeraDTO> dtos = notaDeCreditoRepository.findNotasCreditoLigerasPorCabeceraIds(batch);
                if (dtos != null && !dtos.isEmpty()) {
                    notasCredito.addAll(dtos);
                } else {
                    notaDeCreditoRepository.findByCabecera_IdIn(batch).stream()
                            .filter(nc -> nc.getCabecera() != null)
                            .forEach(nc -> notasCredito.add(new NotaCreditoLigeraDTO(
                                    nc.getCabecera().getId(), nc.getUsuario(), nc.getMotivoDebito())));
                }
            }
        }

        Map<Long, String> usuariosNc = notasCredito.stream()
                .filter(nc -> nc.getIdCabecera() != null && nc.getUsuario() != null
                        && !nc.getUsuario().trim().isEmpty())
                .collect(Collectors.toMap(
                        NotaCreditoLigeraDTO::getIdCabecera,
                        nc -> nc.getUsuario().trim(),
                        (e, r) -> e));

        Map<Long, String> motivosNc = notasCredito.stream()
                .filter(nc -> nc.getIdCabecera() != null && nc.getMotivoDebito() != null
                        && !nc.getMotivoDebito().trim().isEmpty())
                .collect(Collectors.toMap(
                        NotaCreditoLigeraDTO::getIdCabecera,
                        nc -> nc.getMotivoDebito().trim(),
                        (e, r) -> e));

        Set<Long> ndIds = comprobantes.stream()
                .filter(c -> "ND".equalsIgnoreCase(resolverTipoBase(c.getTipo())))
                .map(CabeceraBase::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, String> usuariosNd = new HashMap<>();
        if (!ndIds.isEmpty()) {
            List<Long> ndIdsList = new ArrayList<>(ndIds);
            int batchSize = 500;
            for (int i = 0; i < ndIdsList.size(); i += batchSize) {
                List<Long> batch = ndIdsList.subList(i, Math.min(i + batchSize, ndIdsList.size()));
                List<NotaDebitoLigeraDTO> dtos = notaDeDebitoRepository.findNotasDebitoLigerasPorCabeceraIds(batch);
                if (dtos != null && !dtos.isEmpty()) {
                    dtos.stream()
                            .filter(nd -> nd.getIdCabecera() != null && nd.getUsuario() != null
                                    && !nd.getUsuario().trim().isEmpty())
                            .forEach(nd -> usuariosNd.putIfAbsent(nd.getIdCabecera(), nd.getUsuario().trim()));
                } else {
                    notaDeDebitoRepository.findByCabecera_IdIn(batch).stream()
                            .filter(nd -> nd.getCabecera() != null && nd.getUsuario() != null
                                    && !nd.getUsuario().trim().isEmpty())
                            .forEach(nd -> usuariosNd.putIfAbsent(nd.getCabecera().getId(), nd.getUsuario().trim()));
                }
            }
        }

        Map<Long, String> tiposRegistroPorCabeceraNc = new HashMap<>();
        if (!ncIds.isEmpty()) {
            List<Long> ncIdsList = new ArrayList<>(ncIds);
            int batchSize = 500;
            for (int i = 0; i < ncIdsList.size(); i += batchSize) {
                List<Long> batch = ncIdsList.subList(i, Math.min(i + batchSize, ncIdsList.size()));
                List<Object[]> tipos = notaDeCreditoRepository.findTiposRegistroPorCabeceraIds(new HashSet<>(batch));
                for (Object[] row : tipos) {
                    if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                        Long cId = ((Number) row[0]).longValue();
                        String tipoReg = row[1].toString().trim();
                        if (!tipoReg.isEmpty() && !tiposRegistroPorCabeceraNc.containsKey(cId)) {
                            tiposRegistroPorCabeceraNc.put(cId, tipoReg);
                        }
                    }
                }
            }
        }

        List<CadenaTrazabilidadDTO> cadenas = new ArrayList<>();

        for (Map.Entry<Long, List<CabeceraBase>> entry : grupos.entrySet()) {
            List<CabeceraBase> miembros = entry.getValue();
            if (miembros.isEmpty())
                continue;

            // Identificar la factura origen (FC) para llenar la cabecera del
            // CadenaTrazabilidadDTO
            CabeceraBase fcRaiz = miembros.stream()
                    .filter(c -> "FC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))
                            && c.getPtovta() != null && PTO_VTA_PERMITIDOS.contains(c.getPtovta()))
                    .findFirst()
                    .orElse(null);

            if (fcRaiz == null) {
                continue; // Descartar grupos sin Factura Madre (FC con punto de venta 30, 31, 32, 36 o 53)
            }

            PrestacionLigeraDTO amb = prestacionPorFc.get(fcRaiz.getId());
            String medico = (amb != null && amb.getMedico() != null && !amb.getMedico().trim().isEmpty())
                    ? amb.getMedico().trim()
                    : "No especificado";
            String descripcion = (amb != null && amb.getDescripcion() != null && !amb.getDescripcion().trim().isEmpty())
                    ? amb.getDescripcion().trim()
                    : ("Factura " + formatearComprobante(fcRaiz));
            String financiador = obtenerNombreFinanciador(fcRaiz);
            String idPrestacion = formatearComprobante(fcRaiz);

            // Filtro por Financiador
            if (financiadorFiltro != null && !financiadorFiltro.trim().isEmpty()
                    && !"TODAS".equalsIgnoreCase(financiadorFiltro.trim())) {
                String fFiltro = financiadorFiltro.trim().toLowerCase();
                String cob = fcRaiz.getCobertura() != null ? fcRaiz.getCobertura().toLowerCase() : "";
                String cod = fcRaiz.getCodigoCobertura() != null ? fcRaiz.getCodigoCobertura().toLowerCase() : "";
                boolean coincideCod = !cod.isEmpty() && cod.equals(fFiltro);
                boolean coincideNom = !cob.isEmpty() && cob.contains(fFiltro);
                if (!coincideCod && !coincideNom) {
                    continue;
                }
            }

            // Filtro por Período
            if (periodoFiltro != null && !periodoFiltro.trim().isEmpty()
                    && !"TODOS".equalsIgnoreCase(periodoFiltro.trim())) {
                String pFiltro = periodoFiltro.trim();
                String perStr = fcRaiz.getPeriodo() != null ? fcRaiz.getPeriodo().toString() : "";
                String fecStr = fcRaiz.getFecha() != null ? fcRaiz.getFecha().toString() : "";
                if (!perStr.startsWith(pFiltro) && !fecStr.startsWith(pFiltro)) {
                    continue;
                }
            }

            // Filtro por Rango de Fechas de la Factura Origen (fechaDesde y fechaHasta)
            if (fDesde != null && (fcRaiz.getFecha() == null || fcRaiz.getFecha().isBefore(fDesde))) {
                continue;
            }
            if (fHasta != null && (fcRaiz.getFecha() == null || fcRaiz.getFecha().isAfter(fHasta))) {
                continue;
            }

            // Filtro por Médico
            if (medicoFiltro != null && !medicoFiltro.trim().isEmpty()
                    && !"TODOS".equalsIgnoreCase(medicoFiltro.trim())) {
                String mFiltro = medicoFiltro.trim().toLowerCase();
                if (!medico.toLowerCase().contains(mFiltro)) {
                    continue;
                }
            }

            // Filtros específicos de Factura Madre (Punto de Venta, Letra y Número)
            if (ptovtaFiltro != null && !Objects.equals(fcRaiz.getPtovta(), ptovtaFiltro)) {
                continue;
            }
            if (letraFiltro != null && !letraFiltro.trim().isEmpty()
                    && !"TODAS".equalsIgnoreCase(letraFiltro.trim())) {
                String letraFc = fcRaiz.getLetra() != null ? fcRaiz.getLetra().trim().toUpperCase() : "";
                if (!letraFc.equals(letraFiltro.trim().toUpperCase())) {
                    continue;
                }
            }
            if (numeroFiltro != null
                    && (fcRaiz.getNumero() == null || fcRaiz.getNumero().longValue() != numeroFiltro.longValue())) {
                continue;
            }

            BigDecimal montoFacturadoOriginal = fcRaiz.getDebe() != null
                    ? fcRaiz.getDebe().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            BigDecimal totalDebitado = miembros.stream()
                    .filter(c -> "NC".equalsIgnoreCase(resolverTipoBase(c.getTipo())))
                    .map(c -> (c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0)
                            ? c.getHaber()
                            : (c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            // Mapear cada comprobante a un EventoTrazabilidadDTO ordenados cronológicamente
            final PrestacionLigeraDTO ambFinal = amb;
            List<EventoTrazabilidadDTO> historial = miembros.stream()
                    .sorted(Comparator
                            .comparing(CabeceraBase::getFecha, Comparator.nullsLast(Comparator.naturalOrder()))
                            .thenComparing(CabeceraBase::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                    .map(c -> {
                        String t = resolverTipoBase(c.getTipo());
                        String comp = formatearComprobante(c);
                        String fechaStr = c.getFecha() != null ? c.getFecha().toString() : "";
                        BigDecimal monto;
                        String desc;
                        String resp;

                        switch (t) {
                            case "FC" -> {
                                monto = c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO;
                                desc = "Emisión inicial";
                                resp = (ambFinal != null && ambFinal.getOperador() != null
                                        && !ambFinal.getOperador().trim().isEmpty())
                                                ? ambFinal.getOperador().trim()
                                                : "Sin operador asignado";
                            }
                            case "NC" -> {
                                monto = (c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0)
                                        ? c.getHaber()
                                        : (c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO);
                                desc = motivosNc.getOrDefault(c.getId(), "Sin motivo especificado");
                                resp = usuariosNc.getOrDefault(c.getId(),
                                        (c.getOrigen() != null ? c.getOrigen() : "Auditoría Médica"));
                            }
                            case "ND" -> {
                                monto = (c.getDebe() != null && c.getDebe().compareTo(BigDecimal.ZERO) > 0)
                                        ? c.getDebe()
                                        : (c.getHaber() != null ? c.getHaber() : BigDecimal.ZERO);
                                desc = (c.getId() != null && ndHijosDeNc.contains(c.getId())) ? "Refacturación"
                                        : ((c.getId() != null && ndHijosDeFc.contains(c.getId()))
                                                ? "Incremento / Ajuste"
                                                : "Nota de Débito");
                                resp = usuariosNd.getOrDefault(c.getId(),
                                        (c.getOrigen() != null ? c.getOrigen() : "Facturación"));
                            }
                            case "RC" -> {
                                monto = (c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0)
                                        ? c.getHaber()
                                        : (c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO);
                                desc = "Cobranza percibida";
                                resp = c.getOrigen() != null ? c.getOrigen() : "Tesorería";
                            }
                            default -> {
                                monto = c.getDebe() != null ? c.getDebe()
                                        : (c.getHaber() != null ? c.getHaber() : BigDecimal.ZERO);
                                desc = c.getTipo();
                                resp = c.getOrigen() != null ? c.getOrigen() : "Sistema";
                            }
                        }

                        String tipoReg;
                        if ("NC".equalsIgnoreCase(t)) {
                            tipoReg = tiposRegistroPorCabeceraNc.get(c.getId());
                            if (tipoReg == null || tipoReg.isEmpty()) {
                                tipoReg = (c.getTiporegistro() != null && !c.getTiporegistro().trim().isEmpty())
                                        ? c.getTiporegistro().trim()
                                        : (fcRaiz.getTiporegistro() != null
                                                && !fcRaiz.getTiporegistro().trim().isEmpty()
                                                        ? fcRaiz.getTiporegistro().trim()
                                                        : "");
                            }
                        } else {
                            tipoReg = (c.getTiporegistro() != null && !c.getTiporegistro().trim().isEmpty())
                                    ? c.getTiporegistro().trim()
                                    : (fcRaiz.getTiporegistro() != null && !fcRaiz.getTiporegistro().trim().isEmpty()
                                            ? fcRaiz.getTiporegistro().trim()
                                            : "");
                        }

                        return new EventoTrazabilidadDTO(
                                t,
                                comp,
                                fechaStr,
                                monto.setScale(2, RoundingMode.HALF_UP),
                                desc,
                                resp,
                                tipoReg);
                    })
                    .collect(Collectors.toList());

            CadenaTrazabilidadDTO cad = new CadenaTrazabilidadDTO(
                    idPrestacion,
                    descripcion,
                    financiador,
                    medico,
                    montoFacturadoOriginal,
                    totalDebitado,
                    historial);
            cad.setTipoRegistro(fcRaiz.getTiporegistro() != null ? fcRaiz.getTiporegistro().trim() : "");
            cad.setCodigoCobertura(fcRaiz.getCodigoCobertura() != null ? fcRaiz.getCodigoCobertura().trim() : "");
            cad.setFechaFactura(fcRaiz.getFecha() != null ? fcRaiz.getFecha().toString() : "");
            cadenas.add(cad);
        }

        // Ordenar expedientes por fecha de comprobante origen descendente (más
        // recientes primero)
        // y limitar a los 500 expedientes más recientes para la vista si aplica
        return cadenas.stream()
                .sorted((a, b) -> {
                    String fA = (a.getHistorialEventos() != null && !a.getHistorialEventos().isEmpty())
                            ? a.getHistorialEventos().get(0).getFecha()
                            : "";
                    String fB = (b.getHistorialEventos() != null && !b.getHistorialEventos().isEmpty())
                            ? b.getHistorialEventos().get(0).getFecha()
                            : "";
                    return fB.compareTo(fA);
                })
                .limit(500)
                .collect(Collectors.toList());
    }

    /**
     * Reporte de Desempeño por Analistas de Débito (Tabla a 3 Niveles):
     * Nivel 1: Analista (Responsable de débito)
     * Nivel 2: Motivo de Débito (Glosa)
     * Nivel 3: Financiador Afectado (Obra Social / Prepaga)
     *
     * @param periodoFiltro período opcional (YYYY-MM o TODOS)
     * @return Lista de MetricaAnalistaDTO ordenadas por monto total tramitado
     *         descendente
     */
    // Estructuras internas auxiliares para el cálculo de desempeño a 3 niveles
    private record ItemDebitoDesempeno(
            String actor,
            String motivo,
            String financiador,
            BigDecimal montoDebitado,
            BigDecimal montoAceptado,
            BigDecimal montoRefacturado,
            String tipoAtencion) {
        public ItemDebitoDesempeno(String actor, String motivo, String financiador, BigDecimal monto,
                boolean esRefacturado, String tipoAtencion) {
            this(
                    actor,
                    motivo,
                    financiador,
                    monto != null ? monto : BigDecimal.ZERO,
                    esRefacturado ? BigDecimal.ZERO : (monto != null ? monto : BigDecimal.ZERO),
                    esRefacturado ? (monto != null ? monto : BigDecimal.ZERO) : BigDecimal.ZERO,
                    tipoAtencion);
        }
    }

    private record MetricasActorConsolidadas(
            String actor,
            int cantidadRegistros,
            BigDecimal debitosAceptados,
            BigDecimal debitosRefacturados,
            BigDecimal totalTramitado,
            BigDecimal ticketPromedio,
            BigDecimal tasaRecupero,
            List<DesgloseMotivoDTO> motivos,
            String distribucionAtencion,
            BigDecimal porcentajeAmb,
            BigDecimal porcentajeInt,
            int cantidadAmb,
            int cantidadInt) {
    }

    private boolean esAmbulatorio(String tipo) {
        if (tipo == null)
            return false;
        String t = tipo.trim().toUpperCase();
        return t.contains("AMB");
    }

    private boolean esInternado(String tipo) {
        if (tipo == null)
            return false;
        String t = tipo.trim().toUpperCase();
        return t.contains("INT");
    }

    private List<MetricasActorConsolidadas> agruparMetricasPorItems(List<ItemDebitoDesempeno> items) {
        if (items == null || items.isEmpty()) {
            return Collections.emptyList();
        }

        // Nivel 1: Actor (Analista / Médico / Operador)
        Map<String, List<ItemDebitoDesempeno>> porActor = items.stream()
                .collect(Collectors.groupingBy(ItemDebitoDesempeno::actor, LinkedHashMap::new, Collectors.toList()));

        List<MetricasActorConsolidadas> resultado = new ArrayList<>();

        for (Map.Entry<String, List<ItemDebitoDesempeno>> entryActor : porActor.entrySet()) {
            String actor = entryActor.getKey();
            List<ItemDebitoDesempeno> itemsActor = entryActor.getValue();

            // Nivel 2: Motivo
            Map<String, List<ItemDebitoDesempeno>> porMotivo = itemsActor.stream()
                    .collect(Collectors.groupingBy(ItemDebitoDesempeno::motivo, LinkedHashMap::new,
                            Collectors.toList()));

            List<DesgloseMotivoDTO> motivosDto = new ArrayList<>();

            for (Map.Entry<String, List<ItemDebitoDesempeno>> entryMotivo : porMotivo.entrySet()) {
                String motivo = entryMotivo.getKey();
                List<ItemDebitoDesempeno> itemsMotivo = entryMotivo.getValue();

                // Nivel 3: Financiador
                Map<String, List<ItemDebitoDesempeno>> porFinanciador = itemsMotivo.stream()
                        .collect(Collectors.groupingBy(ItemDebitoDesempeno::financiador, LinkedHashMap::new,
                                Collectors.toList()));

                List<DesgloseFinanciadorDTO> financiadoresDto = porFinanciador.entrySet().stream()
                        .map(ef -> {
                            String fin = ef.getKey();
                            List<ItemDebitoDesempeno> itemsFin = ef.getValue();
                            int cCasos = itemsFin.size();
                            BigDecimal cAceptado = itemsFin.stream()
                                    .map(ItemDebitoDesempeno::montoAceptado)
                                    .filter(Objects::nonNull)
                                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                                    .setScale(2, RoundingMode.HALF_UP);
                            BigDecimal cRefacturado = itemsFin.stream()
                                    .map(ItemDebitoDesempeno::montoRefacturado)
                                    .filter(Objects::nonNull)
                                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                                    .setScale(2, RoundingMode.HALF_UP);
                            BigDecimal sumDebitadoF = itemsFin.stream()
                                    .map(ItemDebitoDesempeno::montoDebitado)
                                    .filter(Objects::nonNull)
                                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                                    .setScale(2, RoundingMode.HALF_UP);
                            BigDecimal cMontoDebitado = sumDebitadoF;

                            long fCountAmb = itemsFin.stream().filter(it -> esAmbulatorio(it.tipoAtencion())).count();
                            long fCountInt = itemsFin.stream().filter(it -> esInternado(it.tipoAtencion())).count();
                            long fTotalConTipo = fCountAmb + fCountInt;
                            BigDecimal fPctAmb;
                            BigDecimal fPctInt;
                            if (fTotalConTipo > 0) {
                                fPctAmb = BigDecimal.valueOf(fCountAmb * 100.0 / fTotalConTipo).setScale(1,
                                        RoundingMode.HALF_UP);
                                fPctInt = BigDecimal.valueOf(100.0).subtract(fPctAmb).setScale(1, RoundingMode.HALF_UP);
                            } else {
                                fPctAmb = BigDecimal.valueOf(100.0).setScale(1, RoundingMode.HALF_UP);
                                fPctInt = BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP);
                            }
                            String fDistribucion;
                            if (fPctAmb.remainder(BigDecimal.ONE).compareTo(BigDecimal.ZERO) == 0 &&
                                    fPctInt.remainder(BigDecimal.ONE).compareTo(BigDecimal.ZERO) == 0) {
                                fDistribucion = String.format(Locale.US, "%.0f%% Amb / %.0f%% Int", fPctAmb, fPctInt);
                            } else {
                                fDistribucion = String.format(Locale.US, "%.1f%% Amb / %.1f%% Int", fPctAmb, fPctInt);
                            }

                            BigDecimal fTasaRecupero = BigDecimal.ZERO;
                            if (cMontoDebitado.compareTo(BigDecimal.ZERO) > 0) {
                                fTasaRecupero = cRefacturado.multiply(BigDecimal.valueOf(100))
                                        .divide(cMontoDebitado, 1, RoundingMode.HALF_UP)
                                        .min(BigDecimal.valueOf(100));
                            }

                            return new DesgloseFinanciadorDTO(fin, cCasos, cMontoDebitado, cAceptado, cRefacturado,
                                    fDistribucion, fTasaRecupero);
                        })
                        .sorted(Comparator.comparing(DesgloseFinanciadorDTO::getMontoDebitado,
                                Comparator.reverseOrder()))
                        .collect(Collectors.toList());

                int mCasos = itemsMotivo.size();
                BigDecimal mAceptado = itemsMotivo.stream()
                        .map(ItemDebitoDesempeno::montoAceptado)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .setScale(2, RoundingMode.HALF_UP);
                BigDecimal mRefacturado = itemsMotivo.stream()
                        .map(ItemDebitoDesempeno::montoRefacturado)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .setScale(2, RoundingMode.HALF_UP);
                BigDecimal sumDebitadoM = itemsMotivo.stream()
                        .map(ItemDebitoDesempeno::montoDebitado)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .setScale(2, RoundingMode.HALF_UP);
                BigDecimal mMontoDebitado = sumDebitadoM;

                long mCountAmb = itemsMotivo.stream().filter(it -> esAmbulatorio(it.tipoAtencion())).count();
                long mCountInt = itemsMotivo.stream().filter(it -> esInternado(it.tipoAtencion())).count();
                long mTotalConTipo = mCountAmb + mCountInt;
                BigDecimal mPctAmb;
                BigDecimal mPctInt;
                if (mTotalConTipo > 0) {
                    mPctAmb = BigDecimal.valueOf(mCountAmb * 100.0 / mTotalConTipo).setScale(1, RoundingMode.HALF_UP);
                    mPctInt = BigDecimal.valueOf(100.0).subtract(mPctAmb).setScale(1, RoundingMode.HALF_UP);
                } else {
                    mPctAmb = BigDecimal.valueOf(100.0).setScale(1, RoundingMode.HALF_UP);
                    mPctInt = BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP);
                }
                String mDistribucion;
                if (mPctAmb.remainder(BigDecimal.ONE).compareTo(BigDecimal.ZERO) == 0 &&
                        mPctInt.remainder(BigDecimal.ONE).compareTo(BigDecimal.ZERO) == 0) {
                    mDistribucion = String.format(Locale.US, "%.0f%% Amb / %.0f%% Int", mPctAmb, mPctInt);
                } else {
                    mDistribucion = String.format(Locale.US, "%.1f%% Amb / %.1f%% Int", mPctAmb, mPctInt);
                }

                motivosDto.add(new DesgloseMotivoDTO(
                        motivo,
                        mCasos,
                        mMontoDebitado,
                        mAceptado,
                        mRefacturado,
                        financiadoresDto,
                        mDistribucion,
                        mPctAmb,
                        mPctInt,
                        (int) mCountAmb,
                        (int) mCountInt));
            }

            motivosDto.sort(Comparator.comparing(DesgloseMotivoDTO::getMontoDebitado, Comparator.reverseOrder()));

            // Cálculos consolidados Nivel 1
            int aCantidadRegistros = itemsActor.size();
            long countAmb = itemsActor.stream().filter(it -> esAmbulatorio(it.tipoAtencion())).count();
            long countInt = itemsActor.stream().filter(it -> esInternado(it.tipoAtencion())).count();
            long totalConTipo = countAmb + countInt;

            BigDecimal pctAmb;
            BigDecimal pctInt;
            if (totalConTipo > 0) {
                pctAmb = BigDecimal.valueOf(countAmb * 100.0 / totalConTipo).setScale(1, RoundingMode.HALF_UP);
                pctInt = BigDecimal.valueOf(100.0).subtract(pctAmb).setScale(1, RoundingMode.HALF_UP);
            } else {
                pctAmb = BigDecimal.valueOf(100.0).setScale(1, RoundingMode.HALF_UP);
                pctInt = BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP);
            }

            String distribucionAtencion;
            if (pctAmb.remainder(BigDecimal.ONE).compareTo(BigDecimal.ZERO) == 0 &&
                    pctInt.remainder(BigDecimal.ONE).compareTo(BigDecimal.ZERO) == 0) {
                distribucionAtencion = String.format(Locale.US, "%.0f%% Amb / %.0f%% Int", pctAmb, pctInt);
            } else {
                distribucionAtencion = String.format(Locale.US, "%.1f%% Amb / %.1f%% Int", pctAmb, pctInt);
            }

            BigDecimal aAceptados = itemsActor.stream()
                    .map(ItemDebitoDesempeno::montoAceptado)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal aRefacturados = itemsActor.stream()
                    .map(ItemDebitoDesempeno::montoRefacturado)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal sumDebitadoA = itemsActor.stream()
                    .map(ItemDebitoDesempeno::montoDebitado)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal aTotalTramitado = sumDebitadoA;

            BigDecimal aTicketPromedio = (aCantidadRegistros > 0)
                    ? aTotalTramitado.divide(BigDecimal.valueOf(aCantidadRegistros), 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

            BigDecimal aTasaRecupero = (aTotalTramitado.compareTo(BigDecimal.ZERO) > 0)
                    ? aRefacturados.multiply(BigDecimal.valueOf(100)).divide(aTotalTramitado, 2, RoundingMode.HALF_UP)
                            .min(BigDecimal.valueOf(100))
                    : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

            resultado.add(new MetricasActorConsolidadas(
                    actor,
                    aCantidadRegistros,
                    aAceptados,
                    aRefacturados,
                    aTotalTramitado,
                    aTicketPromedio,
                    aTasaRecupero,
                    motivosDto,
                    distribucionAtencion,
                    pctAmb,
                    pctInt,
                    (int) countAmb,
                    (int) countInt));
        }

        resultado.sort(Comparator.comparing(MetricasActorConsolidadas::totalTramitado, Comparator.reverseOrder()));
        return resultado;
    }

    /**
     * Reporte Unificado de Desempeño Operativo (Tabla a 3 Niveles):
     * Procesa las prestaciones auditadas en notadecredito y notadedebito para
     * Analistas,
     * y la trazabilidad de expedientes para Médicos/Prestadores y Operadores de
     * Carga.
     *
     * @param periodoFiltro período opcional (YYYY-MM o TODOS)
     * @return DesempenoGlobalDTO con analistas, medicos y operadores
     */
    public DesempenoGlobalDTO getDesempenoGlobal(String periodoFiltro) {
        return getDesempenoGlobal(periodoFiltro, null, null);
    }

    public DesempenoGlobalDTO getDesempenoGlobal(String periodoFiltro, LocalDate fechaDesde, LocalDate fechaHasta) {
        return getDesempenoGlobal(periodoFiltro, fechaDesde, fechaHasta, "analisis");
    }

    @Cacheable(CacheConfig.CACHE_DESEMPENO)
    public DesempenoGlobalDTO getDesempenoGlobal(String periodoFiltro, LocalDate fechaDesde, LocalDate fechaHasta,
            String criterioFecha) {
        final String fDesdeStr = fechaDesde != null ? fechaDesde.toString() : null;
        final String fHastaStr = fechaHasta != null ? fechaHasta.toString() : null;

        // ── Ejecución SECUENCIAL — segura con transacciones Spring ───────────────────
        List<MetricaAnalistaDTO> analistas = self.getMetricasAnalistas(periodoFiltro, fechaDesde, fechaHasta, criterioFecha);
        List<MetricaMedicoDTO> medicos = self.getMetricasMedicos(periodoFiltro, fechaDesde, fechaHasta, criterioFecha);
        List<MetricaOperadorDTO> operadores = self.getMetricasOperadores(periodoFiltro, fechaDesde, fechaHasta, criterioFecha);

        if (analistas == null)
            analistas = Collections.emptyList();
        if (medicos == null)
            medicos = Collections.emptyList();
        if (operadores == null)
            operadores = Collections.emptyList();
        return new DesempenoGlobalDTO(analistas, medicos, operadores);
    }

    /**
     * Reporte de Desempeño por Analistas de Débito (Tabla a 3 Niveles):
     * Nivel 1: Analista (Usuario de notadecredito / notadedebito por prestación)
     * Nivel 2: Motivo de Débito (Glosa)
     * Nivel 3: Financiador Afectado (Obra Social / Prepaga)
     *
     * Extrae el contenido de la columna usuario de las tablas notadecredito o
     * notadedebito
     * según corresponda a cada prestación.
     *
     * @param periodoFiltro período opcional (YYYY-MM o TODOS)
     * @return Lista de MetricaAnalistaDTO ordenadas por monto total tramitado
     *         descendente
     */
    public List<MetricaAnalistaDTO> getMetricasAnalistas(String periodoFiltro) {
        return getMetricasAnalistas(periodoFiltro, null, null, "analisis");
    }

    public List<MetricaAnalistaDTO> getMetricasAnalistas(String periodoFiltro, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        return getMetricasAnalistas(periodoFiltro, fechaDesde, fechaHasta, "analisis");
    }

    @Cacheable(CacheConfig.CACHE_ANALISTAS)
    public List<MetricaAnalistaDTO> getMetricasAnalistas(String periodoFiltro, LocalDate fechaDesde,
            LocalDate fechaHasta, String criterioFecha) {

        // Protección contra OOM: si no hay filtro de fechas ni período, acotar a los
        // últimos 12 meses
        // (igual que la protección aplicada en trazabilidad y cuenta corriente).
        // Si se especificó un rango por fechaDesde/fechaHasta, el rango tiene prioridad
        // sobre un período individual
        boolean filtrarPeriodo = (fechaDesde == null && fechaHasta == null)
                && periodoFiltro != null && !periodoFiltro.trim().isEmpty()
                && !"TODOS".equalsIgnoreCase(periodoFiltro.trim());
        if (fechaDesde == null && fechaHasta == null && !filtrarPeriodo) {
            fechaDesde = obtenerFechaMinimaPermitida();
        }

        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty())
                ? criterioFecha.trim().toLowerCase()
                : "analisis";

        String filtroFechaNc;

        if ("periodo".equals(criterio)) {
            filtroFechaNc = """
                    AND fc.gid IS NOT NULL
                    AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) IS NOT NULL
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR TO_CHAR(COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha), 'YYYY-MM') = CAST(:p_per AS text)
                         OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id)::text, c_fc.periodo::text, fc.periodo::text, c_fc.fecha::text, fc.fecha::text) LIKE CAST(:p_per AS text) || '%')
                    """;
        } else if ("fecha".equals(criterio)) {
            filtroFechaNc = """
                    AND fc.gid IS NOT NULL
                    AND COALESCE(c_fc.fecha, fc.fecha) IS NOT NULL
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE(c_fc.fecha, fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE(c_fc.fecha, fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR TO_CHAR(COALESCE(c_fc.fecha, fc.fecha), 'YYYY-MM') = CAST(:p_per AS text))
                    """;
        } else {
            // "analisis": Por fecha de emisión/registro del débito
            filtroFechaNc = """
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR COALESCE(c_nc.periodo::text, c_fc.periodo::text) LIKE CAST(:p_per AS text) || '%'
                         OR TO_CHAR(COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha), 'YYYY-MM') = CAST(:p_per AS text))
                    """;
        }

        // ── El filtro de fecha se inyecta DENTRO de la CTE items para que
        // ──────────────
        // PostgreSQL pueda usar los índices de fecha antes de materializar los CTEs.
        // Se usan parámetros con cast explícito para que el planner resuelva null = sin
        // filtro.
        String sql = CTE_ANULADOS_15D_CON_FC_MADRE
                + """
                        , items AS (
                          SELECT
                            COALESCE(NULLIF(TRIM(nc.usuario), ''), NULLIF(TRIM(COALESCE(nd.usuario, nd_prest.usuario)), ''), 'Sin Analista') AS analista,
                            COALESCE(NULLIF(TRIM(nc.motivodedebito), ''), NULLIF(TRIM(COALESCE(nd.motivorefactura, nd_prest.motivorefactura)), ''), 'Sin motivo especificado') AS motivo,
                            COALESCE(NULLIF(TRIM(c_fc.cobertura), ''), NULLIF(TRIM(c_nc.cobertura), ''), 'Sin especificar') AS financiador,
                            COALESCE(nc.importedebitado, 0) AS monto_debitado,
                            CASE WHEN nc.debitoaceptado = true THEN GREATEST(0, COALESCE(nc.importedebitado, 0) - COALESCE(COALESCE(nd.importerefactura, nd_prest.importerefactura), nc.importederefactura, 0)) ELSE 0 END AS aceptado,
                            COALESCE(COALESCE(nd.importerefactura, nd_prest.importerefactura), nc.importederefactura, 0) AS refacturado,
                            COALESCE(NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), ''), 'Ambulatorios') AS tipo_registro
                          FROM notadecredito nc
                          LEFT JOIN LATERAL (
                              SELECT nd_sub.id, nd_sub.usuario, nd_sub.motivorefactura, nd_sub.importerefactura
                              FROM notadedebito nd_sub
                              LEFT JOIN cabecera c_nd_sub ON nd_sub.idcabecera = c_nd_sub.id
                              WHERE nd_sub.id_notadecredito = nc.id
                              ORDER BY CASE WHEN c_nd_sub.origen NOT IN ('BDD', 'APP_AUTO_ADMIN') THEN 0 ELSE 1 END, nd_sub.id DESC
                              LIMIT 1
                          ) nd ON true
                          LEFT JOIN notadedebito nd_prest ON (nd.id IS NULL AND nd_prest.id_prestacion = nc.id_prestacion)
                          LEFT JOIN amb_liquidado al ON nc.id_prestacion = al.id
                          LEFT JOIN cabecera c_fc ON al.idcabecera = c_fc.id
                          LEFT JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
                          LEFT JOIN fc_madre fc ON COALESCE(c_nc.asociadogrupo, c_nc.grupo) = fc.gid

                          WHERE nc.motivodedebito IS NOT NULL
                            AND TRIM(nc.motivodedebito) <> ''
                            AND fc.gid IS NOT NULL
                            AND (c_nc.id IS NULL OR c_nc.id NOT IN (SELECT id FROM mv_ids_anulados))
                            AND (NULLIF(TRIM(c_nc.codigo_cobertura), '') IS NULL OR NULLIF(TRIM(fc.codigo_cobertura), '') IS NULL OR UPPER(TRIM(c_nc.codigo_cobertura)) = UPPER(TRIM(fc.codigo_cobertura)))
                            AND (c_fc.id IS NULL OR (c_fc.id NOT IN (SELECT id FROM mv_ids_anulados) AND c_fc.ptovta IN (30, 31, 32, 36, 53)))
                            AND (
                                c_nc.asociado IS NULL
                                OR NOT EXISTS (
                                    SELECT 1 FROM cabecera c_asoc
                                    WHERE (c_asoc.id = c_nc.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c_nc.asociado))
                                      AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                      AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                )
                            )
                        """
                + filtroFechaNc
                + """
                        )
                        SELECT analista, motivo, financiador, monto_debitado, aceptado, refacturado, tipo_registro
                        FROM items
                        """;

        Query q = entityManager.createNativeQuery(sql);
        q.setParameter("p_fd", fechaDesde != null ? java.sql.Date.valueOf(fechaDesde) : null);
        q.setParameter("p_fh", fechaHasta != null ? java.sql.Date.valueOf(fechaHasta) : null);
        q.setParameter("p_per", filtrarPeriodo ? periodoFiltro.trim() : null);

        List<ItemDebitoDesempeno> items = new ArrayList<>();
        @SuppressWarnings("unchecked")
        List<Object[]> rows = q.getResultList();
        for (Object[] r : rows) {
            items.add(mapearFilaItemDebito(r));
        }

        return agruparMetricasPorItems(items).stream()
                .map(m -> new MetricaAnalistaDTO(
                        m.actor(),
                        m.cantidadRegistros(),
                        m.debitosAceptados(),
                        m.debitosRefacturados(),
                        m.totalTramitado(),
                        m.ticketPromedio(),
                        m.tasaRecupero(),
                        m.motivos(),
                        m.distribucionAtencion(),
                        m.porcentajeAmb(),
                        m.porcentajeInt(),
                        m.cantidadAmb(),
                        m.cantidadInt()))
                .collect(Collectors.toList());
    }

    private ItemDebitoDesempeno mapearFilaItemDebito(Object[] r) {
        String actor = r != null && r.length > 0 && r[0] != null ? r[0].toString().trim() : "Sin Analista";
        String motivo = (r != null && r.length > 1 && r[1] != null && !r[1].toString().trim().isEmpty()
                && !"Débito recibido".equalsIgnoreCase(r[1].toString().trim()))
                        ? r[1].toString().trim()
                        : "Sin motivo especificado";
        String financiador = r != null && r.length > 2 && r[2] != null ? r[2].toString().trim() : "Sin especificar";
        BigDecimal montoDebitado = r != null && r.length > 3 && r[3] != null ? new BigDecimal(r[3].toString())
                : BigDecimal.ZERO;
        BigDecimal montoAceptado = r != null && r.length > 4 && r[4] != null ? new BigDecimal(r[4].toString())
                : BigDecimal.ZERO;
        BigDecimal montoRefacturado = r != null && r.length > 5 && r[5] != null ? new BigDecimal(r[5].toString())
                : BigDecimal.ZERO;
        String tipoAtencion = r != null && r.length > 6 && r[6] != null ? r[6].toString().trim() : "Ambulatorios";

        return new ItemDebitoDesempeno(
                actor,
                motivo,
                financiador,
                montoDebitado,
                montoAceptado,
                montoRefacturado,
                tipoAtencion);
    }

    public List<MetricaAnalistaDTO> procesarMetricasAnalistas(List<CadenaTrazabilidadDTO> cadenas) {
        if (cadenas == null || cadenas.isEmpty()) {
            return Collections.emptyList();
        }

        List<ItemDebitoDesempeno> items = new ArrayList<>();

        for (CadenaTrazabilidadDTO cadena : cadenas) {
            List<EventoTrazabilidadDTO> historial = cadena.getHistorialEventos();
            if (historial == null || historial.isEmpty()) {
                continue;
            }

            for (int i = 0; i < historial.size(); i++) {
                EventoTrazabilidadDTO e = historial.get(i);
                if ("NC".equalsIgnoreCase(e.getTipo())) {
                    String analista = (e.getResponsable() != null && !e.getResponsable().trim().isEmpty())
                            ? e.getResponsable().trim()
                            : "Auditoría Médica";
                    String motivo = (e.getDescripcion() != null && !e.getDescripcion().trim().isEmpty()
                            && !"Débito recibido".equalsIgnoreCase(e.getDescripcion().trim()))
                                    ? e.getDescripcion().trim()
                                    : "Sin motivo especificado";
                    String financiador = (cadena.getFinanciador() != null && !cadena.getFinanciador().trim().isEmpty())
                            ? cadena.getFinanciador().trim()
                            : "Sin especificar";
                    BigDecimal monto = e.getMonto() != null ? e.getMonto() : BigDecimal.ZERO;

                    boolean tieneNdPosterior = false;
                    for (int j = i + 1; j < historial.size(); j++) {
                        EventoTrazabilidadDTO evPost = historial.get(j);
                        if ("ND".equalsIgnoreCase(evPost.getTipo())
                                && !"Incremento / Ajuste".equalsIgnoreCase(evPost.getDescripcion())) {
                            tieneNdPosterior = true;
                            break;
                        }
                    }

                    items.add(new ItemDebitoDesempeno(analista, motivo, financiador, monto, tieneNdPosterior,
                            e.getTipoRegistro()));
                }
            }
        }

        return agruparMetricasPorItems(items).stream()
                .map(m -> new MetricaAnalistaDTO(
                        m.actor(),
                        m.cantidadRegistros(),
                        m.debitosAceptados(),
                        m.debitosRefacturados(),
                        m.totalTramitado(),
                        m.ticketPromedio(),
                        m.tasaRecupero(),
                        m.motivos(),
                        m.distribucionAtencion(),
                        m.porcentajeAmb(),
                        m.porcentajeInt(),
                        m.cantidadAmb(),
                        m.cantidadInt()))
                .collect(Collectors.toList());
    }

    /**
     * Reporte de Desempeño por Médicos / Prestadores (Tabla a 3 Niveles):
     * Nivel 1: Médico (Profesional interviniente en la prestación facturada)
     * Nivel 2: Motivo de Débito (Glosa)
     * Nivel 3: Financiador Afectado (Obra Social / Prepaga)
     *
     * @param periodoFiltro período opcional (YYYY-MM o TODOS)
     * @return Lista de MetricaMedicoDTO ordenadas por monto total tramitado
     *         descendente
     */
    public List<MetricaMedicoDTO> getMetricasMedicos(String periodoFiltro) {
        return getMetricasMedicos(periodoFiltro, null, null, "periodo");
    }

    public List<MetricaMedicoDTO> getMetricasMedicos(String periodoFiltro, LocalDate fechaDesde, LocalDate fechaHasta) {
        return getMetricasMedicos(periodoFiltro, fechaDesde, fechaHasta, "periodo");
    }

    @Cacheable(CacheConfig.CACHE_MEDICOS)
    public List<MetricaMedicoDTO> getMetricasMedicos(String periodoFiltro, LocalDate fechaDesde, LocalDate fechaHasta,
            String criterioFecha) {
        boolean filtrarPeriodo = (fechaDesde == null && fechaHasta == null)
                && periodoFiltro != null && !periodoFiltro.trim().isEmpty()
                && !"TODOS".equalsIgnoreCase(periodoFiltro.trim());

        if (!filtrarPeriodo && fechaDesde == null && fechaHasta == null) {
            fechaDesde = obtenerFechaMinimaPermitida();
        }

        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty())
                ? criterioFecha.trim().toLowerCase()
                : "periodo";

        String filtroFechaNc;

        if ("periodo".equals(criterio)) {
            filtroFechaNc = """
                    AND fc.gid IS NOT NULL
                    AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) IS NOT NULL
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR TO_CHAR(COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha), 'YYYY-MM') = CAST(:p_per AS text)
                         OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id)::text, c_fc.periodo::text, fc.periodo::text, c_fc.fecha::text, fc.fecha::text) LIKE CAST(:p_per AS text) || '%')
                    """;
        } else if ("fecha".equals(criterio)) {
            filtroFechaNc = """
                    AND fc.gid IS NOT NULL
                    AND COALESCE(c_fc.fecha, fc.fecha) IS NOT NULL
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE(c_fc.fecha, fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE(c_fc.fecha, fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR TO_CHAR(COALESCE(c_fc.fecha, fc.fecha), 'YYYY-MM') = CAST(:p_per AS text))
                    """;
        } else {
            // "analisis": Por fecha de emisión/registro del débito
            filtroFechaNc = """
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR COALESCE(c_nc.periodo::text, c_fc.periodo::text) LIKE CAST(:p_per AS text) || '%'
                         OR TO_CHAR(COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha), 'YYYY-MM') = CAST(:p_per AS text))
                    """;
        }

        String sql = CTE_ANULADOS_15D_CON_FC_MADRE
                + """
                        , items AS (
                          SELECT
                            CASE
                                WHEN al.medico IS NOT NULL AND TRIM(al.medico) <> '' AND UPPER(TRIM(al.medico)) <> 'NO ESPECIFICADO'
                                    THEN TRIM(al.medico)
                                WHEN al.efector IS NOT NULL AND TRIM(al.efector) <> '' AND UPPER(TRIM(al.efector)) <> 'NO ESPECIFICADO'
                                    THEN TRIM(al.efector)
                                WHEN al.grupo IS NOT NULL AND TRIM(al.grupo) <> ''
                                    THEN 'Sin médico asignado - ' || TRIM(al.grupo)
                                ELSE 'Sin médico asignado'
                            END AS medico,
                            COALESCE(NULLIF(TRIM(nc.motivodedebito), ''), NULLIF(TRIM(COALESCE(nd.motivorefactura, nd_prest.motivorefactura)), ''), 'Sin motivo especificado') AS motivo,
                            COALESCE(NULLIF(TRIM(c_fc.cobertura), ''), NULLIF(TRIM(c_nc.cobertura), ''), 'Sin especificar') AS financiador,
                            COALESCE(nc.importedebitado, 0) AS monto_debitado,
                            CASE WHEN nc.debitoaceptado = true THEN GREATEST(0, COALESCE(nc.importedebitado, 0) - COALESCE(COALESCE(nd.importerefactura, nd_prest.importerefactura), nc.importederefactura, 0)) ELSE 0 END AS aceptado,
                            COALESCE(COALESCE(nd.importerefactura, nd_prest.importerefactura), nc.importederefactura, 0) AS refacturado,
                            COALESCE(NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), ''), 'Ambulatorios') AS tipo_registro
                          FROM notadecredito nc
                          LEFT JOIN LATERAL (
                              SELECT nd_sub.id, nd_sub.usuario, nd_sub.motivorefactura, nd_sub.importerefactura
                              FROM notadedebito nd_sub
                              LEFT JOIN cabecera c_nd_sub ON nd_sub.idcabecera = c_nd_sub.id
                              WHERE nd_sub.id_notadecredito = nc.id
                              ORDER BY CASE WHEN c_nd_sub.origen NOT IN ('BDD', 'APP_AUTO_ADMIN') THEN 0 ELSE 1 END, nd_sub.id DESC
                              LIMIT 1
                          ) nd ON true
                          LEFT JOIN notadedebito nd_prest ON (nd.id IS NULL AND nd_prest.id_prestacion = nc.id_prestacion)
                          LEFT JOIN amb_liquidado al ON nc.id_prestacion = al.id
                          LEFT JOIN cabecera c_fc ON al.idcabecera = c_fc.id
                          LEFT JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
                          LEFT JOIN fc_madre fc ON COALESCE(c_nc.asociadogrupo, c_nc.grupo) = fc.gid

                          WHERE nc.motivodedebito IS NOT NULL
                            AND TRIM(nc.motivodedebito) <> ''
                            AND fc.gid IS NOT NULL
                            AND (c_nc.id IS NULL OR c_nc.id NOT IN (SELECT id FROM mv_ids_anulados))
                            AND (NULLIF(TRIM(c_nc.codigo_cobertura), '') IS NULL OR NULLIF(TRIM(fc.codigo_cobertura), '') IS NULL OR UPPER(TRIM(c_nc.codigo_cobertura)) = UPPER(TRIM(fc.codigo_cobertura)))
                            AND (c_fc.id IS NULL OR (c_fc.id NOT IN (SELECT id FROM mv_ids_anulados) AND c_fc.ptovta IN (30, 31, 32, 36, 53)))
                            AND (
                                c_nc.asociado IS NULL
                                OR NOT EXISTS (
                                    SELECT 1 FROM cabecera c_asoc
                                    WHERE (c_asoc.id = c_nc.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c_nc.asociado))
                                      AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                      AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                )
                            )
                        """
                + filtroFechaNc
                + """
                        )
                        SELECT medico, motivo, financiador, monto_debitado, aceptado, refacturado, tipo_registro
                        FROM items
                        """;

        Query q = entityManager.createNativeQuery(sql);
        q.setParameter("p_fd", fechaDesde != null ? java.sql.Date.valueOf(fechaDesde) : null);
        q.setParameter("p_fh", fechaHasta != null ? java.sql.Date.valueOf(fechaHasta) : null);
        q.setParameter("p_per", filtrarPeriodo ? periodoFiltro.trim() : null);

        List<ItemDebitoDesempeno> items = new ArrayList<>();
        @SuppressWarnings("unchecked")
        List<Object[]> rows = q.getResultList();
        for (Object[] r : rows) {
            items.add(mapearFilaItemDebito(r));
        }

        return agruparMetricasPorItems(items).stream()
                .map(m -> new MetricaMedicoDTO(
                        m.actor(),
                        m.cantidadRegistros(),
                        m.debitosAceptados(),
                        m.debitosRefacturados(),
                        m.totalTramitado(),
                        m.ticketPromedio(),
                        m.tasaRecupero(),
                        m.motivos()))
                .collect(Collectors.toList());
    }

    public List<MetricaMedicoDTO> procesarMetricasMedicos(List<CadenaTrazabilidadDTO> cadenas) {
        if (cadenas == null || cadenas.isEmpty()) {
            return Collections.emptyList();
        }

        List<ItemDebitoDesempeno> items = new ArrayList<>();

        for (CadenaTrazabilidadDTO cadena : cadenas) {
            List<EventoTrazabilidadDTO> historial = cadena.getHistorialEventos();
            if (historial == null || historial.isEmpty()) {
                continue;
            }

            String medico = (cadena.getMedico() != null && !cadena.getMedico().trim().isEmpty()
                    && !"No especificado".equalsIgnoreCase(cadena.getMedico().trim())
                    && !"Médico no especificado".equalsIgnoreCase(cadena.getMedico().trim()))
                            ? cadena.getMedico().trim()
                            : "Sin médico asignado";

            for (int i = 0; i < historial.size(); i++) {
                EventoTrazabilidadDTO e = historial.get(i);
                if ("NC".equalsIgnoreCase(e.getTipo())) {
                    String motivo = (e.getDescripcion() != null && !e.getDescripcion().trim().isEmpty()
                            && !"Débito recibido".equalsIgnoreCase(e.getDescripcion().trim()))
                                    ? e.getDescripcion().trim()
                                    : "Sin motivo especificado";
                    String financiador = (cadena.getFinanciador() != null && !cadena.getFinanciador().trim().isEmpty())
                            ? cadena.getFinanciador().trim()
                            : "Sin especificar";
                    BigDecimal monto = e.getMonto() != null ? e.getMonto() : BigDecimal.ZERO;

                    boolean tieneNdPosterior = false;
                    for (int j = i + 1; j < historial.size(); j++) {
                        EventoTrazabilidadDTO evPost = historial.get(j);
                        if ("ND".equalsIgnoreCase(evPost.getTipo())
                                && !"Incremento / Ajuste".equalsIgnoreCase(evPost.getDescripcion())) {
                            tieneNdPosterior = true;
                            break;
                        }
                    }

                    items.add(new ItemDebitoDesempeno(medico, motivo, financiador, monto, tieneNdPosterior,
                            e.getTipoRegistro()));
                }
            }
        }

        return agruparMetricasPorItems(items).stream()
                .map(m -> new MetricaMedicoDTO(
                        m.actor(),
                        m.cantidadRegistros(),
                        m.debitosAceptados(),
                        m.debitosRefacturados(),
                        m.totalTramitado(),
                        m.ticketPromedio(),
                        m.tasaRecupero(),
                        m.motivos()))
                .collect(Collectors.toList());
    }

    /**
     * Reporte de Desempeño por Usuarios de Carga / Operadores (Tabla a 3 Niveles):
     * Nivel 1: Operador (Responsable del comprobante de emisión inicial FC)
     * Nivel 2: Motivo de Débito (Glosa)
     * Nivel 3: Financiador Afectado (Obra Social / Prepaga)
     *
     * @param periodoFiltro período opcional (YYYY-MM o TODOS)
     * @return Lista de MetricaOperadorDTO ordenadas por monto total tramitado
     *         descendente
     */
    public List<MetricaOperadorDTO> getMetricasOperadores(String periodoFiltro) {
        return getMetricasOperadores(periodoFiltro, null, null, "analisis");
    }

    public List<MetricaOperadorDTO> getMetricasOperadores(String periodoFiltro, LocalDate fechaDesde,
            LocalDate fechaHasta) {
        return getMetricasOperadores(periodoFiltro, fechaDesde, fechaHasta, "analisis");
    }

    @Cacheable(CacheConfig.CACHE_OPERADORES)
    public List<MetricaOperadorDTO> getMetricasOperadores(String periodoFiltro, LocalDate fechaDesde,
            LocalDate fechaHasta, String criterioFecha) {
        return getMetricasOperadores(periodoFiltro, fechaDesde, fechaHasta, criterioFecha, "Todos");
    }

    @Cacheable(CacheConfig.CACHE_OPERADORES)
    public List<MetricaOperadorDTO> getMetricasOperadores(String periodoFiltro, LocalDate fechaDesde,
            LocalDate fechaHasta, String criterioFecha, String tipoRegistro) {
        boolean filtrarPeriodo = (fechaDesde == null && fechaHasta == null)
                && periodoFiltro != null && !periodoFiltro.trim().isEmpty()
                && !"TODOS".equalsIgnoreCase(periodoFiltro.trim());

        if (fechaDesde == null && fechaHasta == null && !filtrarPeriodo) {
            fechaDesde = obtenerFechaMinimaPermitida();
        }

        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty())
                ? criterioFecha.trim().toLowerCase()
                : "analisis";

        boolean esTodos = tipoRegistro == null
                || tipoRegistro.trim().isEmpty()
                || "todos".equalsIgnoreCase(tipoRegistro.trim());

        boolean esInternados = !esTodos
                && tipoRegistro.trim().toLowerCase().startsWith("intern");

        String columnaOperadorSql = esInternados
                ? "COALESCE(NULLIF(TRIM(al.operador_liquida), ''), 'Sin operador asignado') AS operador,"
                : (esTodos
                        ? """
                          COALESCE(
                              CASE 
                                  WHEN UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), ''), 'AMBULATORIOS')) LIKE 'INTERN%' 
                                  THEN NULLIF(TRIM(al.operador_liquida), '') 
                                  ELSE NULLIF(TRIM(al.operador), '') 
                              END,
                              NULLIF(TRIM(al.operador), ''),
                              NULLIF(TRIM(al.operador_liquida), ''),
                              'Sin operador asignado'
                          ) AS operador,
                          """
                        : "COALESCE(NULLIF(TRIM(al.operador), ''), 'Sin operador asignado') AS operador,");

        String filtroTipoRegistroSql = esInternados
                ? " AND UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), ''), 'AMBULATORIOS')) LIKE 'INTERN%' "
                : (esTodos
                        ? ""
                        : " AND UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), ''), 'AMBULATORIOS')) NOT LIKE 'INTERN%' ");

        String filtroFechaNc;

        if ("periodo".equals(criterio)) {
            filtroFechaNc = """
                    AND fc.gid IS NOT NULL
                    AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) IS NOT NULL
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR TO_CHAR(COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id), c_fc.periodo, fc.periodo, c_fc.fecha, fc.fecha), 'YYYY-MM') = CAST(:p_per AS text)
                         OR COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c_fc.id)::text, c_fc.periodo::text, fc.periodo::text, c_fc.fecha::text, fc.fecha::text) LIKE CAST(:p_per AS text) || '%')
                    """;
        } else if ("fecha".equals(criterio)) {
            filtroFechaNc = """
                    AND fc.gid IS NOT NULL
                    AND COALESCE(c_fc.fecha, fc.fecha) IS NOT NULL
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE(c_fc.fecha, fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE(c_fc.fecha, fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR TO_CHAR(COALESCE(c_fc.fecha, fc.fecha), 'YYYY-MM') = CAST(:p_per AS text))
                    """;
        } else {
            // "analisis": Por fecha de emisión/registro del débito
            filtroFechaNc = """
                    AND (CAST(:p_fd AS DATE) IS NULL OR COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) >= CAST(:p_fd AS DATE))
                    AND (CAST(:p_fh AS DATE) IS NULL OR COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha) <= CAST(:p_fh AS DATE))
                    AND (CAST(:p_per AS text) IS NULL OR COALESCE(c_nc.periodo::text, c_fc.periodo::text) LIKE CAST(:p_per AS text) || '%'
                         OR TO_CHAR(COALESCE(c_nc.fecha, nc.fecha_registro::date, c_fc.fecha), 'YYYY-MM') = CAST(:p_per AS text))
                    """;
        }

        String sql = CTE_ANULADOS_15D_CON_FC_MADRE
                + """
                        , items AS (
                          SELECT
                            """
                + columnaOperadorSql
                + """
                            COALESCE(NULLIF(TRIM(nc.motivodedebito), ''), NULLIF(TRIM(COALESCE(nd.motivorefactura, nd_prest.motivorefactura)), ''), 'Sin motivo especificado') AS motivo,
                            COALESCE(NULLIF(TRIM(c_fc.cobertura), ''), NULLIF(TRIM(c_nc.cobertura), ''), 'Sin especificar') AS financiador,
                            COALESCE(nc.importedebitado, 0) AS monto_debitado,
                            CASE WHEN nc.debitoaceptado = true THEN GREATEST(0, COALESCE(nc.importedebitado, 0) - COALESCE(COALESCE(nd.importerefactura, nd_prest.importerefactura), nc.importederefactura, 0)) ELSE 0 END AS aceptado,
                            COALESCE(COALESCE(nd.importerefactura, nd_prest.importerefactura), nc.importederefactura, 0) AS refacturado,
                            COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), ''), 'Ambulatorios') AS tipo_registro
                          FROM notadecredito nc
                          LEFT JOIN LATERAL (
                              SELECT nd_sub.id, nd_sub.usuario, nd_sub.motivorefactura, nd_sub.importerefactura
                              FROM notadedebito nd_sub
                              LEFT JOIN cabecera c_nd_sub ON nd_sub.idcabecera = c_nd_sub.id
                              WHERE nd_sub.id_notadecredito = nc.id
                              ORDER BY CASE WHEN c_nd_sub.origen NOT IN ('BDD', 'APP_AUTO_ADMIN') THEN 0 ELSE 1 END, nd_sub.id DESC
                              LIMIT 1
                          ) nd ON true
                          LEFT JOIN notadedebito nd_prest ON (nd.id IS NULL AND nd_prest.id_prestacion = nc.id_prestacion)
                          LEFT JOIN amb_liquidado al ON nc.id_prestacion = al.id
                          LEFT JOIN cabecera c_fc ON al.idcabecera = c_fc.id
                          LEFT JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
                          LEFT JOIN fc_madre fc ON COALESCE(c_nc.asociadogrupo, c_nc.grupo) = fc.gid

                          WHERE nc.motivodedebito IS NOT NULL
                            AND TRIM(nc.motivodedebito) <> ''
                            AND fc.gid IS NOT NULL
                            AND (c_nc.id IS NULL OR c_nc.id NOT IN (SELECT id FROM mv_ids_anulados))
                            AND (NULLIF(TRIM(c_nc.codigo_cobertura), '') IS NULL OR NULLIF(TRIM(fc.codigo_cobertura), '') IS NULL OR UPPER(TRIM(c_nc.codigo_cobertura)) = UPPER(TRIM(fc.codigo_cobertura)))
                            AND (c_fc.id IS NULL OR (c_fc.id NOT IN (SELECT id FROM mv_ids_anulados) AND c_fc.ptovta IN (30, 31, 32, 36, 53)))
                            AND (
                                c_nc.asociado IS NULL
                                OR NOT EXISTS (
                                    SELECT 1 FROM cabecera c_asoc
                                    WHERE (c_asoc.id = c_nc.asociado OR c_asoc.id = (SELECT c_sub.asociado FROM cabecera c_sub WHERE c_sub.id = c_nc.asociado))
                                      AND UPPER(TRIM(c_asoc.tipo)) IN ('FC','FAC','FCE','FCA')
                                      AND (c_asoc.ptovta IS NULL OR c_asoc.ptovta NOT IN (30, 31, 32, 36, 53))
                                )
                            )
                        """
                + filtroTipoRegistroSql
                + filtroFechaNc
                + """
                        )
                        SELECT operador, motivo, financiador, monto_debitado, aceptado, refacturado, tipo_registro
                        FROM items
                        """;

        Query q = entityManager.createNativeQuery(sql);
        q.setParameter("p_fd", fechaDesde != null ? java.sql.Date.valueOf(fechaDesde) : null);
        q.setParameter("p_fh", fechaHasta != null ? java.sql.Date.valueOf(fechaHasta) : null);
        q.setParameter("p_per", filtrarPeriodo ? periodoFiltro.trim() : null);

        List<ItemDebitoDesempeno> items = new ArrayList<>();
        @SuppressWarnings("unchecked")
        List<Object[]> rows = q.getResultList();
        for (Object[] r : rows) {
            items.add(mapearFilaItemDebitoOperador(r));
        }

        return agruparMetricasPorItems(items).stream()
                .map(m -> new MetricaOperadorDTO(
                        m.actor(),
                        m.cantidadRegistros(),
                        m.debitosAceptados(),
                        m.debitosRefacturados(),
                        m.totalTramitado(),
                        m.ticketPromedio(),
                        m.tasaRecupero(),
                        m.motivos()))
                .collect(Collectors.toList());
    }

    private ItemDebitoDesempeno mapearFilaItemDebitoOperador(Object[] r) {
        String actor = r != null && r.length > 0 && r[0] != null && !r[0].toString().trim().isEmpty()
                ? r[0].toString().trim()
                : "Sin operador asignado";
        String motivo = (r != null && r.length > 1 && r[1] != null && !r[1].toString().trim().isEmpty()
                && !"Débito recibido".equalsIgnoreCase(r[1].toString().trim()))
                        ? r[1].toString().trim()
                        : "Sin motivo especificado";
        String financiador = r != null && r.length > 2 && r[2] != null ? r[2].toString().trim() : "Sin especificar";
        BigDecimal montoDebitado = r != null && r.length > 3 && r[3] != null ? new BigDecimal(r[3].toString())
                : BigDecimal.ZERO;
        BigDecimal montoAceptado = r != null && r.length > 4 && r[4] != null ? new BigDecimal(r[4].toString())
                : BigDecimal.ZERO;
        BigDecimal montoRefacturado = r != null && r.length > 5 && r[5] != null ? new BigDecimal(r[5].toString())
                : BigDecimal.ZERO;
        String tipoAtencion = r != null && r.length > 6 && r[6] != null ? r[6].toString().trim() : "Ambulatorios";

        return new ItemDebitoDesempeno(
                actor,
                motivo,
                financiador,
                montoDebitado,
                montoAceptado,
                montoRefacturado,
                tipoAtencion);
    }

    public List<MetricaOperadorDTO> procesarMetricasOperadores(List<CadenaTrazabilidadDTO> cadenas) {
        if (cadenas == null || cadenas.isEmpty()) {
            return Collections.emptyList();
        }

        List<ItemDebitoDesempeno> items = new ArrayList<>();

        for (CadenaTrazabilidadDTO cadena : cadenas) {
            List<EventoTrazabilidadDTO> historial = cadena.getHistorialEventos();
            if (historial == null || historial.isEmpty()) {
                continue;
            }

            // Extraer el operador responsable del evento FC (emisión inicial)
            String operador = historial.stream()
                    .filter(e -> "FC".equalsIgnoreCase(e.getTipo()) && e.getResponsable() != null
                            && !e.getResponsable().trim().isEmpty())
                    .map(EventoTrazabilidadDTO::getResponsable)
                    .findFirst()
                    .orElse("Sin operador asignado");

            for (int i = 0; i < historial.size(); i++) {
                EventoTrazabilidadDTO e = historial.get(i);
                if ("NC".equalsIgnoreCase(e.getTipo())) {
                    String motivo = (e.getDescripcion() != null && !e.getDescripcion().trim().isEmpty()
                            && !"Débito recibido".equalsIgnoreCase(e.getDescripcion().trim()))
                                    ? e.getDescripcion().trim()
                                    : "Sin motivo especificado";
                    String financiador = (cadena.getFinanciador() != null && !cadena.getFinanciador().trim().isEmpty())
                            ? cadena.getFinanciador().trim()
                            : "Sin especificar";
                    BigDecimal monto = e.getMonto() != null ? e.getMonto() : BigDecimal.ZERO;

                    boolean tieneNdPosterior = false;
                    for (int j = i + 1; j < historial.size(); j++) {
                        EventoTrazabilidadDTO evPost = historial.get(j);
                        if ("ND".equalsIgnoreCase(evPost.getTipo())
                                && !"Incremento / Ajuste".equalsIgnoreCase(evPost.getDescripcion())) {
                            tieneNdPosterior = true;
                            break;
                        }
                    }

                    items.add(new ItemDebitoDesempeno(operador, motivo, financiador, monto, tieneNdPosterior,
                            e.getTipoRegistro()));
                }
            }
        }

        return agruparMetricasPorItems(items).stream()
                .map(m -> new MetricaOperadorDTO(
                        m.actor(),
                        m.cantidadRegistros(),
                        m.debitosAceptados(),
                        m.debitosRefacturados(),
                        m.totalTramitado(),
                        m.ticketPromedio(),
                        m.tasaRecupero(),
                        m.motivos()))
                .collect(Collectors.toList());
    }

    /**
     * Agrupa una colección de comprobantes en familias conexas.
     * Si un comprobante tiene la columna 'asociado' apuntando a otro comprobante de
     * la colección,
     * se garantiza que pertenezca a la misma familia del comprobante al que apunta,
     * incluso si su 'asociadogrupo' es nulo o difiere del de la familia.
     */
    private Map<Long, List<CabeceraBase>> agruparComprobantesPorFamilia(
            Collection<? extends CabeceraBase> comprobantes) {
        if (comprobantes == null || comprobantes.isEmpty()) {
            return Collections.emptyMap();
        }

        Map<Long, CabeceraBase> porId = new HashMap<>();
        for (CabeceraBase c : comprobantes) {
            if (c.getId() != null) {
                porId.put(c.getId(), c);
            }
        }

        Map<String, String> parent = new HashMap<>();
        @SuppressWarnings("unchecked")
        java.util.function.Function<String, String>[] findHolder = new java.util.function.Function[1];
        findHolder[0] = x -> {
            String p = parent.get(x);
            if (p == null || p.equals(x)) {
                return x;
            }
            String root = findHolder[0].apply(p);
            parent.put(x, root);
            return root;
        };

        java.util.function.BiConsumer<String, String> union = (a, b) -> {
            if (a == null || b == null)
                return;
            String rootA = findHolder[0].apply(a);
            String rootB = findHolder[0].apply(b);
            if (!rootA.equals(rootB)) {
                parent.put(rootA, rootB);
            }
        };

        Map<Long, CabeceraBase> repPorGrupo = new HashMap<>();

        for (CabeceraBase c : comprobantes) {
            if (c.getId() == null)
                continue;
            String docNode = "DOC:" + c.getId();

            // 1. Vincular por columna 'asociado' hacia el documento padre (mismo espacio
            // DOC:)
            boolean esFactura = "FC".equalsIgnoreCase(resolverTipoBase(c.getTipo()));
            if (!esFactura && c.getAsociado() != null && !c.getAsociado().equals(c.getId())
                    && porId.containsKey(c.getAsociado())) {
                CabeceraBase padre = porId.get(c.getAsociado());
                if (padre != null && esVinculoAsociadoValido(c, padre)) {
                    union.accept(docNode, "DOC:" + c.getAsociado());
                }
            }
            // 2. Vincular por asociadogrupo (o grupo solo como fallback cuando
            // asociadogrupo es nulo/0)
            Long grpEfectivo = (c.getAsociadogrupo() != null && c.getAsociadogrupo() != 0L)
                    ? c.getAsociadogrupo()
                    : ((c.getGrupo() != null && c.getGrupo() != 0L) ? c.getGrupo() : null);
            if (grpEfectivo != null) {
                CabeceraBase rep = repPorGrupo.get(grpEfectivo);
                if (rep == null) {
                    repPorGrupo.put(grpEfectivo, c);
                    union.accept(docNode, "GRP:" + grpEfectivo);
                } else if (sonCoberturasCompatibles(c, rep)) {
                    union.accept(docNode, "GRP:" + grpEfectivo);
                }
            }
        }

        // Agrupar por la raíz del componente conexo asignando un ID numérico secuencial
        Map<Long, List<CabeceraBase>> gruposPorRaiz = new LinkedHashMap<>();
        Map<String, Long> rootToNumericId = new HashMap<>();
        long idCounter = 1L;

        for (CabeceraBase c : comprobantes) {
            Long numericRoot;
            if (c.getId() != null) {
                String docNode = "DOC:" + c.getId();
                String root = findHolder[0].apply(docNode);
                numericRoot = rootToNumericId.get(root);
                if (numericRoot == null) {
                    numericRoot = idCounter++;
                    rootToNumericId.put(root, numericRoot);
                }
            } else {
                numericRoot = 0L;
            }
            gruposPorRaiz.computeIfAbsent(numericRoot, k -> new ArrayList<>()).add(c);
        }

        return gruposPorRaiz;
    }

    private boolean sonCoberturasCompatibles(CabeceraBase c1, CabeceraBase c2) {
        if (c1 == null || c2 == null)
            return true;
        String cod1 = c1.getCodigoCobertura() != null ? c1.getCodigoCobertura().trim() : "";
        String cod2 = c2.getCodigoCobertura() != null ? c2.getCodigoCobertura().trim() : "";
        if (!cod1.isEmpty() && !cod2.isEmpty() && !cod1.equalsIgnoreCase(cod2)) {
            return false;
        }
        String nom1 = c1.getCobertura() != null ? c1.getCobertura().trim() : "";
        String nom2 = c2.getCobertura() != null ? c2.getCobertura().trim() : "";
        if (!nom1.isEmpty() && !nom2.isEmpty()
                && !"sin financiador".equalsIgnoreCase(nom1)
                && !"sin financiador".equalsIgnoreCase(nom2)) {
            String n1 = nom1.toLowerCase();
            String n2 = nom2.toLowerCase();
            if (!n1.contains(n2) && !n2.contains(n1)) {
                return sonNombresCoberturaEquivalentes(nom1, nom2);
            }
        }
        return true;
    }

    /**
     * Normaliza un nombre de cobertura: mayúsculas, sin acentos, puntuación
     * convertida en espacio y espacios colapsados.
     */
    static String normalizarNombreCobertura(String nombre) {
        if (nombre == null) {
            return "";
        }
        String s = java.text.Normalizer.normalize(nombre, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toUpperCase(Locale.ROOT);
        s = s.replaceAll("[^A-Z0-9]+", " ").trim();
        return s;
    }

    /**
     * Compara dos nombres de cobertura de forma tolerante a variantes de escritura:
     * 1) iguales una vez normalizados (ej: "S B" vs "S/B");
     * 2) uno contiene al otro una vez normalizados;
     * 3) cada palabra del nombre más corto es prefijo de una palabra distinta del
     * más largo, y al menos una coincide completa (ej: "W. HOPE" vs "WILLIAM HOPE").
     * Esta regla será reemplazada por la tabla de coberturas/alias (Etapa 2).
     */
    static boolean sonNombresCoberturaEquivalentes(String nombre1, String nombre2) {
        String a = normalizarNombreCobertura(nombre1);
        String b = normalizarNombreCobertura(nombre2);
        if (a.isEmpty() || b.isEmpty()) {
            return true;
        }
        if (a.equals(b) || a.contains(b) || b.contains(a)) {
            return true;
        }
        String[] ta = a.split(" ");
        String[] tb = b.split(" ");
        if (ta.length < tb.length) {
            return tokensCubiertosPorPrefijo(ta, tb);
        }
        if (tb.length < ta.length) {
            return tokensCubiertosPorPrefijo(tb, ta);
        }
        return tokensCubiertosPorPrefijo(ta, tb) || tokensCubiertosPorPrefijo(tb, ta);
    }

    /**
     * Cada palabra de {@code corto} debe ser prefijo de una palabra distinta de
     * {@code largo}, y al menos una debe coincidir de forma completa.
     */
    private static boolean tokensCubiertosPorPrefijo(String[] corto, String[] largo) {
        boolean[] usado = new boolean[largo.length];
        boolean hayCompleta = false;
        for (String tc : corto) {
            int match = -1;
            // Preferir coincidencia completa
            for (int i = 0; i < largo.length; i++) {
                if (!usado[i] && largo[i].equals(tc)) {
                    match = i;
                    hayCompleta = true;
                    break;
                }
            }
            if (match < 0) {
                for (int i = 0; i < largo.length; i++) {
                    if (!usado[i] && largo[i].startsWith(tc)) {
                        match = i;
                        break;
                    }
                }
            }
            if (match < 0) {
                return false;
            }
            usado[match] = true;
        }
        return hayCompleta;
    }

    /**
     * Verifica si el vínculo por columna 'asociado' entre un comprobante hijo y su
     * supuesto padre
     * es contablemente válido y no responde a una colisión de IDs entre distintos
     * expedientes (asociadogrupo).
     */
    private boolean esVinculoAsociadoValido(CabeceraBase hijo, CabeceraBase padre) {
        if (hijo == null || padre == null)
            return false;
        if (!sonCoberturasCompatibles(hijo, padre))
            return false;

        String tipoHijo = resolverTipoBase(hijo.getTipo());
        // Una factura jamás es hija de otro comprobante mediante 'asociado'
        if ("FC".equalsIgnoreCase(tipoHijo)) {
            return false;
        }

        Long grpHijo = (hijo.getAsociadogrupo() != null && hijo.getAsociadogrupo() != 0L) ? hijo.getAsociadogrupo()
                : null;
        Long grpPadre = (padre.getAsociadogrupo() != null && padre.getAsociadogrupo() != 0L) ? padre.getAsociadogrupo()
                : null;
        boolean padreEsFactura = "FC".equalsIgnoreCase(resolverTipoBase(padre.getTipo()));

        // Si ambos tienen asociadogrupo explícito de Gestión y son distintos:
        if (grpHijo != null && grpPadre != null && !Objects.equals(grpHijo, grpPadre)) {
            // Un recibo (RC), una nota de crédito (NC) o cualquier documento que apunta
            // directo a una Factura (FC)
            // jamás puede pertenecer a un asociadogrupo de Gestión distinto.
            if ("RC".equalsIgnoreCase(tipoHijo) || "NC".equalsIgnoreCase(tipoHijo) || padreEsFactura) {
                return false;
            }
            // Incluso en vínculos secundarios (ej. ND -> NC), el hijo no puede tener fecha
            // anterior al padre
            if (hijo.getFecha() != null && padre.getFecha() != null && hijo.getFecha().isBefore(padre.getFecha())) {
                return false;
            }
        }

        // Un recibo (RC) que no comparte asociadogrupo con el padre no puede ser
        // anterior al período/fecha del padre
        if ("RC".equalsIgnoreCase(tipoHijo) && !Objects.equals(grpHijo, grpPadre) && hijo.getFecha() != null) {
            LocalDate refPadre = padre.getPeriodo() != null ? padre.getPeriodo() : padre.getFecha();
            if (refPadre != null && hijo.getFecha().isBefore(refPadre)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Filtra una lista de comprobantes para que ÚNICAMENTE contenga:
     * 1) Facturas cuyo punto de venta sea 30 o 31.
     * 2) Comprobantes (RC, NC, ND, etc.) cuyo asociado NO apunte a una factura de
     * otro punto de venta (ej: 3).
     * Si un recibo cancela una factura con punto de venta 3, es descartado
     * terminantemente.
     */
    private <T extends CabeceraBase> List<T> filtrarComprobantesPorPtoVtaFactura(Collection<T> comprobantes) {
        if (comprobantes == null || comprobantes.isEmpty()) {
            return Collections.emptyList();
        }

        Map<Long, CabeceraBase> porId = new HashMap<>();
        for (CabeceraBase c : comprobantes) {
            if (c.getId() != null) {
                porId.put(c.getId(), c);
            }
        }

        Set<Long> fcInvalidas = new HashSet<>();
        Set<Long> fcValidas = new HashSet<>();

        for (CabeceraBase c : comprobantes) {
            if (c.getId() != null && "FC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))) {
                if (c.getPtovta() != null && PTO_VTA_PERMITIDOS.contains(c.getPtovta())) {
                    fcValidas.add(c.getId());
                } else {
                    fcInvalidas.add(c.getId());
                }
            }
        }

        Set<Long> asociadosFaltantes = new HashSet<>();
        for (CabeceraBase c : comprobantes) {
            if (c.getAsociado() != null && !c.getAsociado().equals(c.getId())) {
                if (!porId.containsKey(c.getAsociado())) {
                    asociadosFaltantes.add(c.getAsociado());
                }
            }
        }

        if (!asociadosFaltantes.isEmpty()) {
            List<Cabecera> extras = cabeceraRepository.findAllById(asociadosFaltantes);
            for (Cabecera ext : extras) {
                if (ext.getId() != null) {
                    porId.put(ext.getId(), ext);
                    if ("FC".equalsIgnoreCase(resolverTipoBase(ext.getTipo()))) {
                        if (ext.getPtovta() != null && PTO_VTA_PERMITIDOS.contains(ext.getPtovta())) {
                            fcValidas.add(ext.getId());
                        } else {
                            fcInvalidas.add(ext.getId());
                        }
                    }
                }
            }
        }

        List<T> resultado = new ArrayList<>();
        for (T c : comprobantes) {
            if (c.getId() == null)
                continue;

            // 1. Si es factura, solo se admiten ptovta 30, 31, 32, 36 o 53
            if ("FC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))) {
                if (c.getPtovta() != null && PTO_VTA_PERMITIDOS.contains(c.getPtovta())) {
                    resultado.add(c);
                }
                continue;
            }

            // 2. Si no es factura, verificar que su asociado no apunte (directa o
            // indirectamente) a una FC inválida
            if (c.getAsociado() != null && !c.getAsociado().equals(c.getId())) {
                Long asocId = c.getAsociado();
                if (fcInvalidas.contains(asocId)) {
                    continue; // Excluir porque cancela o apunta a factura no 30/31/32/36/53 (ej: ptovta 3)
                }
                CabeceraBase padre = porId.get(asocId);
                if (padre != null) {
                    if ("FC".equalsIgnoreCase(resolverTipoBase(padre.getTipo()))) {
                        if (padre.getPtovta() == null || !PTO_VTA_PERMITIDOS.contains(padre.getPtovta())) {
                            continue; // Excluir
                        }
                    } else if (padre.getAsociado() != null && !padre.getAsociado().equals(padre.getId())) {
                        Long abueloId = padre.getAsociado();
                        if (fcInvalidas.contains(abueloId)) {
                            continue; // Excluir
                        }
                        CabeceraBase abuelo = porId.get(abueloId);
                        if (abuelo != null && "FC".equalsIgnoreCase(resolverTipoBase(abuelo.getTipo()))) {
                            if (abuelo.getPtovta() == null || !PTO_VTA_PERMITIDOS.contains(abuelo.getPtovta())) {
                                continue; // Excluir
                            }
                        }
                    }
                }
            }

            resultado.add(c);
        }

        return resultado;
    }

    private Long resolverIdGrupoTrazabilidad(CabeceraBase c) {
        if (c.getAsociadogrupo() != null && c.getAsociadogrupo() != 0L) {
            return c.getAsociadogrupo();
        }
        if (c.getGrupo() != null && c.getGrupo() != 0L) {
            return c.getGrupo();
        }
        if (c.getAsociado() != null && c.getAsociado() != 0L) {
            return c.getAsociado();
        }
        return c.getId();
    }

    /**
     * Bucles de Insistencia:
     * Reutiliza el motor de trazabilidad para filtrar únicamente aquellos
     * expedientes
     * que hayan recibido 2 o más débitos (eventos de tipo 'NC') a lo largo de su
     * ciclo de vida,
     * ordenados por severidad: cantidad de débitos descendente y monto debitado
     * descendente.
     *
     * @param financiador filtro opcional por financiador
     * @param medico      filtro opcional por médico
     * @param periodo     filtro opcional por período
     * @return Lista de CadenaTrazabilidadDTO con bucles de insistencia
     */
    public List<CadenaTrazabilidadDTO> getBuclesInsistencia(String financiador, String medico, String periodo) {
        return getBuclesInsistencia(financiador, medico, periodo, null, null);
    }

    @Cacheable(CacheConfig.CACHE_BUCLES)
    public List<CadenaTrazabilidadDTO> getBuclesInsistencia(String financiador, String medico, String periodo,
            String fechaDesde, String fechaHasta) {
        // ── Pre-filtrado SQL: solo familias con ND >= 2 y NC >= 1 (bucles candidatos)
        // ─────────
        LocalDate fDesde = null;
        LocalDate fHasta = null;
        if (fechaDesde != null && !fechaDesde.trim().isEmpty()) {
            try {
                fDesde = LocalDate.parse(fechaDesde.trim());
            } catch (Exception ignored) {
            }
        }
        if (fechaHasta != null && !fechaHasta.trim().isEmpty()) {
            try {
                fHasta = LocalDate.parse(fechaHasta.trim());
            } catch (Exception ignored) {
            }
        }
        if (fDesde == null && fHasta == null && periodo != null && !periodo.trim().isEmpty()
                && !"TODOS".equalsIgnoreCase(periodo.trim())) {
            try {
                YearMonth ym = YearMonth.parse(periodo.trim());
                fDesde = ym.atDay(1);
                fHasta = ym.atEndOfMonth();
            } catch (Exception ignored) {
            }
        }
        // Ventana por defecto desde la fecha mínima permitida si no hay filtro
        if (fDesde == null && fHasta == null) {
            fDesde = obtenerFechaMinimaPermitida();
        }

        // Solo cargar las familias que tienen 2+ ND y 1+ NC (candidatos a bucle de
        // insistencia)
        List<Long> idsGruposConBucles = cabeceraRepository.findIdsGruposConMultiplesNc(fDesde, fHasta);
        if (idsGruposConBucles == null || idsGruposConBucles.isEmpty()) {
            return Collections.emptyList();
        }

        List<? extends CabeceraBase> comprobantes;
        List<CabeceraLigeraDTO> comprobantesLigeros = new ArrayList<>();
        int batchSize = 500;
        for (int i = 0; i < idsGruposConBucles.size(); i += batchSize) {
            List<Long> batch = idsGruposConBucles.subList(i, Math.min(i + batchSize, idsGruposConBucles.size()));
            comprobantesLigeros.addAll(cabeceraRepository.findLigeraByGrupoOrAsociadogrupoOrIdIn(batch));
        }
        if (!comprobantesLigeros.isEmpty()) {
            comprobantes = comprobantesLigeros;
        } else {
            List<Cabecera> comprobantesEntidad = new ArrayList<>();
            for (int i = 0; i < idsGruposConBucles.size(); i += batchSize) {
                List<Long> batch = idsGruposConBucles.subList(i, Math.min(i + batchSize, idsGruposConBucles.size()));
                comprobantesEntidad.addAll(cabeceraRepository.findByGrupoOrAsociadogrupoOrIdIn(batch));
            }
            comprobantes = comprobantesEntidad;
        }
        if (comprobantes.isEmpty()) {
            return Collections.emptyList();
        }

        // Filtrar comprobantes anulados antes de construir las cadenas
        Set<Long> idsAnulados = new HashSet<>(identificarComprobantesAnulados15Dias(comprobantes, null));
        if (!idsAnulados.isEmpty()) {
            comprobantes = comprobantes.stream()
                    .filter(c -> c.getId() == null || !idsAnulados.contains(c.getId()))
                    .collect(Collectors.toList());
            if (comprobantes.isEmpty())
                return Collections.emptyList();
        }
        comprobantes = filtrarComprobantesPorPtoVtaFactura(comprobantes);
        if (comprobantes.isEmpty())
            return Collections.emptyList();

        // Construir cadenas de bucles desglosadas por prestación
        return construirCadenasBucles(comprobantes, financiador, medico, periodo, fDesde, fHasta);
    }

    private List<CadenaTrazabilidadDTO> construirCadenasBucles(
            List<? extends CabeceraBase> comprobantes,
            String financiadorFiltro, String medicoFiltro, String periodoFiltro,
            LocalDate fDesde, LocalDate fHasta) {

        // Agrupar en memoria por familia conexa asegurando vincular documentos sueltos
        // a su comprobante asociado
        Map<Long, List<CabeceraBase>> grupos = agruparComprobantesPorFamilia(comprobantes);

        // Obtener IDs de las facturas raíces de cada grupo
        Set<Long> fcIds = new HashSet<>();
        Set<Long> ncIds = new HashSet<>();
        Set<Long> ndIds = new HashSet<>();

        for (List<CabeceraBase> miembros : grupos.values()) {
            for (CabeceraBase c : miembros) {
                if (c.getId() == null)
                    continue;
                String t = resolverTipoBase(c.getTipo());
                if ("FC".equalsIgnoreCase(t))
                    fcIds.add(c.getId());
                else if ("NC".equalsIgnoreCase(t))
                    ncIds.add(c.getId());
                else if ("ND".equalsIgnoreCase(t))
                    ndIds.add(c.getId());
            }
        }

        // 1. Carga batch de Notas de Crédito
        Map<Long, List<NotaDeCredito>> ncPorCabeceraId = new HashMap<>();
        Map<Integer, NotaDeCredito> ncPorId = new HashMap<>();
        if (!ncIds.isEmpty()) {
            List<Long> ncIdsList = new ArrayList<>(ncIds);
            int batchSize = 500;
            for (int i = 0; i < ncIdsList.size(); i += batchSize) {
                List<Long> batch = ncIdsList.subList(i, Math.min(i + batchSize, ncIdsList.size()));
                List<NotaDeCredito> ncs = notaDeCreditoRepository.findByCabecera_IdIn(batch);
                for (NotaDeCredito nc : ncs) {
                    try {
                        if (nc.getId() != null)
                            ncPorId.put(nc.getId(), nc);
                        if (nc.getCabecera() != null && nc.getCabecera().getId() != null) {
                            ncPorCabeceraId.computeIfAbsent(nc.getCabecera().getId(), k -> new ArrayList<>()).add(nc);
                        }
                    } catch (Exception ignored) {
                    }
                }
            }
        }

        // 2. Carga batch de Notas de Débito
        Map<Long, List<NotaDeDebito>> ndPorCabeceraId = new HashMap<>();
        Map<Integer, NotaDeDebito> ndPorId = new HashMap<>();
        if (!ndIds.isEmpty()) {
            List<Long> ndIdsList = new ArrayList<>(ndIds);
            int batchSize = 500;
            for (int i = 0; i < ndIdsList.size(); i += batchSize) {
                List<Long> batch = ndIdsList.subList(i, Math.min(i + batchSize, ndIdsList.size()));
                List<NotaDeDebito> nds = notaDeDebitoRepository.findByCabecera_IdIn(batch);
                for (NotaDeDebito nd : nds) {
                    try {
                        if (nd.getId() != null)
                            ndPorId.put(nd.getId(), nd);
                        if (nd.getCabecera() != null && nd.getCabecera().getId() != null) {
                            ndPorCabeceraId.computeIfAbsent(nd.getCabecera().getId(), k -> new ArrayList<>()).add(nd);
                        }
                    } catch (Exception ignored) {
                    }
                }
            }
        }

        // 3. Carga batch por Primary Key ÚNICAMENTE de las prestaciones que tienen
        // débitos o refacturaciones
        // (Optimización crítica: evita el escaneo de millones de filas en amb_liquidado
        // de facturas sin bucles)
        Set<Integer> prestacionIdsNecesarias = new HashSet<>();
        for (NotaDeCredito nc : ncPorId.values()) {
            try {
                if (nc.getPrestacion() != null && nc.getPrestacion().getId() != null) {
                    prestacionIdsNecesarias.add(nc.getPrestacion().getId());
                }
            } catch (Exception ignored) {
            }
        }
        for (NotaDeDebito nd : ndPorId.values()) {
            try {
                if (nd.getPrestacion() != null && nd.getPrestacion().getId() != null) {
                    prestacionIdsNecesarias.add(nd.getPrestacion().getId());
                }
            } catch (Exception ignored) {
            }
        }

        Map<Integer, AmbLiquidado> ambPorId = new HashMap<>();
        if (!prestacionIdsNecesarias.isEmpty()) {
            List<Integer> idsList = new ArrayList<>(prestacionIdsNecesarias);
            int batchSize = 500;
            for (int i = 0; i < idsList.size(); i += batchSize) {
                List<Integer> batch = idsList.subList(i, Math.min(i + batchSize, idsList.size()));
                List<AmbLiquidado> ambs = ambLiquidadoRepository.findAllById(batch);
                for (AmbLiquidado al : ambs) {
                    if (al != null && al.getId() != null) {
                        ambPorId.put(al.getId(), al);
                    }
                }
            }
        }

        List<CadenaTrazabilidadDTO> resultado = new ArrayList<>();

        for (Map.Entry<Long, List<CabeceraBase>> entry : grupos.entrySet()) {
            List<CabeceraBase> miembros = entry.getValue();
            if (miembros.isEmpty())
                continue;

            CabeceraBase fcRaiz = miembros.stream()
                    .filter(c -> "FC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))
                            && c.getPtovta() != null && PTO_VTA_PERMITIDOS.contains(c.getPtovta()))
                    .findFirst()
                    .orElse(null);

            if (fcRaiz == null)
                continue;

            // Filtros generales de Factura
            if (financiadorFiltro != null && !financiadorFiltro.trim().isEmpty()
                    && !"TODAS".equalsIgnoreCase(financiadorFiltro.trim())) {
                String fFiltro = financiadorFiltro.trim().toLowerCase();
                String cob = fcRaiz.getCobertura() != null ? fcRaiz.getCobertura().toLowerCase() : "";
                String cod = fcRaiz.getCodigoCobertura() != null ? fcRaiz.getCodigoCobertura().toLowerCase() : "";
                boolean coincideCod = !cod.isEmpty() && cod.equals(fFiltro);
                boolean coincideNom = !cob.isEmpty() && cob.contains(fFiltro);
                if (!coincideCod && !coincideNom) {
                    continue;
                }
            }

            if (periodoFiltro != null && !periodoFiltro.trim().isEmpty()
                    && !"TODOS".equalsIgnoreCase(periodoFiltro.trim())) {
                String pFiltro = periodoFiltro.trim();
                String perStr = fcRaiz.getPeriodo() != null ? fcRaiz.getPeriodo().toString() : "";
                String fecStr = fcRaiz.getFecha() != null ? fcRaiz.getFecha().toString() : "";
                if (!perStr.startsWith(pFiltro) && !fecStr.startsWith(pFiltro)) {
                    continue;
                }
            }

            if (fDesde != null && (fcRaiz.getFecha() == null || fcRaiz.getFecha().isBefore(fDesde))) {
                continue;
            }
            if (fHasta != null && (fcRaiz.getFecha() == null || fcRaiz.getFecha().isAfter(fHasta))) {
                continue;
            }

            Map<Long, CabeceraBase> cabeceraMap = new HashMap<>();
            for (CabeceraBase c : miembros) {
                if (c.getId() != null)
                    cabeceraMap.put(c.getId(), c);
            }

            java.util.function.Function<NotaDeCredito, CabeceraBase> resolverCabNc = ncItem -> {
                if (ncItem == null)
                    return null;
                try {
                    Cabecera c = ncItem.getCabecera();
                    if (c != null && c.getId() != null && cabeceraMap.containsKey(c.getId())) {
                        return cabeceraMap.get(c.getId());
                    }
                    return c;
                } catch (Exception e) {
                    return null;
                }
            };

            java.util.function.Function<NotaDeDebito, CabeceraBase> resolverCabNd = ndItem -> {
                if (ndItem == null)
                    return null;
                try {
                    Cabecera c = ndItem.getCabecera();
                    if (c != null && c.getId() != null && cabeceraMap.containsKey(c.getId())) {
                        return cabeceraMap.get(c.getId());
                    }
                    return c;
                } catch (Exception e) {
                    return null;
                }
            };

            // Obtener NCs y NDs del grupo desde los mapas precargados por lote
            List<NotaDeCredito> ncsGrupo = new ArrayList<>();
            for (CabeceraBase c : miembros) {
                if ("NC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))) {
                    List<NotaDeCredito> list = c.getId() != null ? ncPorCabeceraId.get(c.getId()) : null;
                    if (list != null && !list.isEmpty()) {
                        ncsGrupo.addAll(list);
                    }
                }
            }

            List<NotaDeDebito> ndsGrupo = new ArrayList<>();
            for (CabeceraBase c : miembros) {
                if ("ND".equalsIgnoreCase(resolverTipoBase(c.getTipo()))) {
                    List<NotaDeDebito> list = c.getId() != null ? ndPorCabeceraId.get(c.getId()) : null;
                    if (list != null && !list.isEmpty()) {
                        ndsGrupo.addAll(list);
                    }
                }
            }

            if (ncsGrupo.isEmpty() || ndsGrupo.size() < 2)
                continue;

            // Recolectar todas las prestaciones candidatas desde débitos y refacturaciones
            // del grupo
            Map<Integer, AmbLiquidado> prestacionesCandidatas = new LinkedHashMap<>();

            // A) Desde las prestaciones asociadas directamente a los débitos NC del grupo
            for (NotaDeCredito nc : ncsGrupo) {
                AmbLiquidado p = resolverPrestacionDeNc(nc, ndPorId, ncPorId, ambPorId);
                if (p != null && p.getId() != null) {
                    prestacionesCandidatas.putIfAbsent(p.getId(), p);
                }
            }

            // B) Desde las prestaciones asociadas a las refacturaciones ND del grupo
            for (NotaDeDebito nd : ndsGrupo) {
                AmbLiquidado p = resolverPrestacionDeNd(nd, ncPorId, ambPorId);
                if (p != null && p.getId() != null) {
                    prestacionesCandidatas.putIfAbsent(p.getId(), p);
                }
            }

            // C) Si hay débitos o refacturaciones no vinculados por FK directa (ej.
            // prestacionenglobante o código),
            // cargar las prestaciones de la factura madre sólo para este grupo específico
            boolean tieneItemsSinVincular = ncsGrupo.stream()
                    .anyMatch(nc -> nc.getPrestacion() == null
                            && (nc.getPrestacionenglobante() != null || nc.getMotivoDebito() != null))
                    || ndsGrupo.stream().anyMatch(nd -> nd.getPrestacion() == null
                            && (nd.getPrestacionenglobante() != null || nd.getCodigo() != null));

            if ((prestacionesCandidatas.isEmpty() || tieneItemsSinVincular) && fcRaiz.getId() != null) {
                try {
                    List<AmbLiquidado> ambsFc = ambLiquidadoRepository.findByCabecera_Id(fcRaiz.getId());
                    if (ambsFc != null) {
                        for (AmbLiquidado amb : ambsFc) {
                            if (amb.getId() != null) {
                                prestacionesCandidatas.putIfAbsent(amb.getId(), amb);
                                ambPorId.putIfAbsent(amb.getId(), amb);
                            }
                        }
                    }
                } catch (Exception ignored) {
                }
            }

            // D) Fallback nativo: findPrestacionesPorFactura si aún no hay candidatos
            if (prestacionesCandidatas.isEmpty() && fcRaiz.getLetra() != null && fcRaiz.getPtovta() != null
                    && fcRaiz.getNumero() != null) {
                try {
                    List<PrestacionAuditoriaDTO> auditDtos = ambLiquidadoRepository.findPrestacionesPorFactura(
                            fcRaiz.getLetra(), fcRaiz.getPtovta(), fcRaiz.getNumero());
                    if (auditDtos != null) {
                        for (PrestacionAuditoriaDTO dto : auditDtos) {
                            if (dto.getId() != null && !prestacionesCandidatas.containsKey(dto.getId())) {
                                AmbLiquidado ambStub = new AmbLiquidado();
                                ambStub.setId(dto.getId());
                                ambStub.setCodigo(dto.getCodigo());
                                ambStub.setDescripcion(dto.getDescripcion());
                                ambStub.setPaciente(dto.getPaciente());
                                ambStub.setCarnet(dto.getCarnet());
                                ambStub.setMedico(dto.getMedico());
                                ambStub.setTotal(dto.getTotal());
                                ambStub.setTotalNeto(dto.getTotalNeto());
                                prestacionesCandidatas.put(dto.getId(), ambStub);
                            }
                        }
                    }
                } catch (Exception ignored) {
                }
            }

            // E) Fallback nativo: findPrestacionesPorNotaCredito
            if (prestacionesCandidatas.isEmpty()) {
                for (CabeceraBase cNc : miembros) {
                    if ("NC".equalsIgnoreCase(resolverTipoBase(cNc.getTipo())) && cNc.getLetra() != null
                            && cNc.getPtovta() != null && cNc.getNumero() != null) {
                        try {
                            List<PrestacionAuditoriaDTO> auditNcs = notaDeCreditoRepository
                                    .findPrestacionesPorNotaCredito(
                                            cNc.getLetra(), cNc.getPtovta(), cNc.getNumero());
                            if (auditNcs != null) {
                                for (PrestacionAuditoriaDTO dto : auditNcs) {
                                    if (dto.getId() != null && !prestacionesCandidatas.containsKey(dto.getId())) {
                                        AmbLiquidado ambStub = new AmbLiquidado();
                                        ambStub.setId(dto.getId());
                                        ambStub.setCodigo(dto.getCodigo());
                                        ambStub.setDescripcion(dto.getDescripcion());
                                        ambStub.setPaciente(dto.getPaciente());
                                        ambStub.setCarnet(dto.getCarnet());
                                        ambStub.setMedico(dto.getMedico());
                                        ambStub.setTotal(dto.getTotal());
                                        ambStub.setTotalNeto(dto.getTotalNeto());
                                        prestacionesCandidatas.put(dto.getId(), ambStub);
                                    }
                                }
                            }
                        } catch (Exception ignored) {
                        }
                    }
                }
            }

            List<BuclePrestacionDTO> prestacionesBucle = new ArrayList<>();

            for (AmbLiquidado amb : new ArrayList<>(prestacionesCandidatas.values())) {
                if (amb == null)
                    continue;
                Integer pId = amb.getId();
                if (pId == null)
                    continue;
                String codigoTemp;
                try {
                    codigoTemp = amb.getCodigo() != null ? amb.getCodigo().trim() : "";
                } catch (Exception e) {
                    // Si el registro de prestación referenciado no existe físicamente en la BD
                    // (huérfano), se descarta
                    continue;
                }
                final String pCod = codigoTemp;

                List<NotaDeCredito> ncsPrest = ncsGrupo.stream()
                        .filter(nc -> {
                            Integer idResuelto = resolverIdPrestacionNc(nc, ndPorId, ncPorId, ambPorId);
                            if (idResuelto != null) {
                                return Objects.equals(pId, idResuelto);
                            }
                            if (nc.getPrestacion() == null && nc.getNotaDeDebitoPadre() == null && !pCod.isEmpty()
                                    && nc.getPrestacionenglobante() != null) {
                                long cantPrestasMismoCodigo = prestacionesCandidatas.values().stream()
                                        .filter(p -> p != null && pCod
                                                .equalsIgnoreCase(p.getCodigo() != null ? p.getCodigo().trim() : ""))
                                        .count();
                                if (cantPrestasMismoCodigo == 1
                                        && pCod.equalsIgnoreCase(nc.getPrestacionenglobante().trim())) {
                                    return true;
                                }
                            }
                            return false;
                        })
                        .collect(Collectors.toList());

                List<NotaDeDebito> ndsPrest = ndsGrupo.stream()
                        .filter(nd -> {
                            Integer idResuelto = resolverIdPrestacionNd(nd, ncPorId, ambPorId);
                            if (idResuelto != null) {
                                return Objects.equals(pId, idResuelto);
                            }
                            // Si idResuelto es null, pero la ND tiene vinculación con una NC padre:
                            // Sólo asignar si la NC padre pertenece a esta prestación específica
                            if (nd.getNotaDeCreditoPadre() != null && nd.getNotaDeCreditoPadre().getId() != null) {
                                Integer idNcPadre = nd.getNotaDeCreditoPadre().getId();
                                return ncsPrest.stream().anyMatch(nc -> Objects.equals(nc.getId(), idNcPadre));
                            }
                            // Fallback por código: SOLO si la ND no tiene ningún vínculo explícito a otra
                            // prestación/NC
                            // Y solo si en esta factura no hay múltiples prestaciones con el mismo código
                            // que generen falsos positivos cruzados
                            if (nd.getPrestacion() == null && nd.getNotaDeCreditoPadre() == null && !pCod.isEmpty()) {
                                long cantPrestasMismoCodigo = prestacionesCandidatas.values().stream()
                                        .filter(p -> p != null && pCod
                                                .equalsIgnoreCase(p.getCodigo() != null ? p.getCodigo().trim() : ""))
                                        .count();
                                if (cantPrestasMismoCodigo == 1) {
                                    if (nd.getCodigo() != null && pCod.equalsIgnoreCase(nd.getCodigo().trim()))
                                        return true;
                                    if (nd.getPrestacionenglobante() != null
                                            && pCod.equalsIgnoreCase(nd.getPrestacionenglobante().trim()))
                                        return true;
                                }
                            }
                            return false;
                        })
                        .collect(Collectors.toList());

                // Contar comprobantes distintos de ND (refacturaciones) para esta prestación
                Set<Long> cabecerasNdIds = ndsPrest.stream()
                        .map(nd -> {
                            CabeceraBase c = resolverCabNd.apply(nd);
                            try {
                                return c != null ? c.getId() : null;
                            } catch (Exception e) {
                                return null;
                            }
                        })
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet());

                int cantRefacturaciones = !cabecerasNdIds.isEmpty() ? cabecerasNdIds.size()
                        : (int) ndsPrest.stream()
                                .map(nd -> {
                                    CabeceraBase c = resolverCabNd.apply(nd);
                                    return c != null ? formatearComprobante(c) : "";
                                })
                                .filter(s -> !s.isEmpty())
                                .distinct()
                                .count();

                Set<Long> cabecerasNcIds = ncsPrest.stream()
                        .map(nc -> {
                            CabeceraBase c = resolverCabNc.apply(nc);
                            try {
                                return c != null ? c.getId() : null;
                            } catch (Exception e) {
                                return null;
                            }
                        })
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet());

                int cantDebitos = !cabecerasNcIds.isEmpty() ? cabecerasNcIds.size()
                        : (int) ncsPrest.stream()
                                .map(nc -> {
                                    CabeceraBase c = resolverCabNc.apply(nc);
                                    return c != null ? formatearComprobante(c) : "";
                                })
                                .filter(s -> !s.isEmpty())
                                .distinct()
                                .count();

                // Condición estricta de bucle de insistencia:
                // Al menos 2 comprobantes distintos de Nota de Débito (refacturación reiterada)
                // Y al menos 1 comprobante de Nota de Crédito (débitos previos) para esta
                // prestación específica
                // (Facturación FC -> Débito recibido NC -> Refacturación ND 1 -> Débito NC 2 ->
                // Refacturación ND 2)
                boolean esBuclePresta = (cantRefacturaciones >= 2) && (!ncsPrest.isEmpty());
                if (!esBuclePresta)
                    continue;

                // Construir eventos cronológicos específicos de ESTA prestación con SUS montos
                List<EventoTrazabilidadDTO> eventosPrest = new ArrayList<>();

                // 1. Emisión inicial de la prestación (FC)
                BigDecimal montoPresta = BigDecimal.ZERO;
                try {
                    montoPresta = (amb.getTotal() != null && amb.getTotal().compareTo(BigDecimal.ZERO) > 0)
                            ? amb.getTotal().setScale(2, RoundingMode.HALF_UP)
                            : (amb.getTotalNeto() != null ? amb.getTotalNeto().setScale(2, RoundingMode.HALF_UP)
                                    : BigDecimal.ZERO);
                } catch (Exception ignored) {
                }

                String compFc = formatearComprobante(fcRaiz);
                String fechaFcStr = fcRaiz.getFecha() != null ? fcRaiz.getFecha().toString() : "";
                String respFc = "Sin operador asignado";
                try {
                    if (amb.getOperador() != null && !amb.getOperador().trim().isEmpty()) {
                        respFc = amb.getOperador().trim();
                    }
                } catch (Exception ignored) {
                }

                eventosPrest.add(new EventoTrazabilidadDTO(
                        "FC",
                        compFc,
                        fechaFcStr,
                        montoPresta,
                        "Emisión inicial",
                        respFc,
                        fcRaiz.getTiporegistro() != null ? fcRaiz.getTiporegistro().trim() : ""));

                // 2. Débitos recibidos de la prestación (NC consolidada por comprobante)
                Map<String, List<NotaDeCredito>> ncsPorComprobante = new LinkedHashMap<>();
                for (NotaDeCredito nc : ncsPrest) {
                    CabeceraBase cNc = resolverCabNc.apply(nc);
                    String compNc = cNc != null ? formatearComprobante(cNc)
                            : ("NC-" + (nc.getId() != null ? nc.getId() : ""));
                    ncsPorComprobante.computeIfAbsent(compNc, k -> new ArrayList<>()).add(nc);
                }

                for (Map.Entry<String, List<NotaDeCredito>> entryNc : ncsPorComprobante.entrySet()) {
                    String compNc = entryNc.getKey();
                    List<NotaDeCredito> items = entryNc.getValue();
                    NotaDeCredito primerNc = items.get(0);
                    CabeceraBase cNc = resolverCabNc.apply(primerNc);
                    String fechaNc = (cNc != null && cNc.getFecha() != null) ? cNc.getFecha().toString() : "";
                    BigDecimal montoNc = items.stream()
                            .map(nc -> nc.getImporteDebitado() != null ? nc.getImporteDebitado() : BigDecimal.ZERO)
                            .reduce(BigDecimal.ZERO, BigDecimal::add)
                            .setScale(2, RoundingMode.HALF_UP);
                    String descNc = items.stream()
                            .map(NotaDeCredito::getMotivoDebito)
                            .filter(m -> m != null && !m.trim().isEmpty()
                                    && !"Débito recibido".equalsIgnoreCase(m.trim()))
                            .findFirst()
                            .orElse("Sin motivo especificado");
                    String respNc = items.stream()
                            .map(NotaDeCredito::getUsuario)
                            .filter(u -> u != null && !u.trim().isEmpty())
                            .findFirst()
                            .orElse(cNc != null && cNc.getOrigen() != null ? cNc.getOrigen() : "Auditoría Médica");

                    eventosPrest.add(new EventoTrazabilidadDTO(
                            "NC",
                            compNc,
                            fechaNc,
                            montoNc,
                            descNc,
                            respNc,
                            cNc != null && cNc.getTiporegistro() != null ? cNc.getTiporegistro().trim() : ""));
                }

                // 3. Refacturaciones de la prestación (ND consolidada por comprobante)
                Map<String, List<NotaDeDebito>> ndsPorComprobante = new LinkedHashMap<>();
                for (NotaDeDebito nd : ndsPrest) {
                    CabeceraBase cNd = resolverCabNd.apply(nd);
                    String compNd = cNd != null ? formatearComprobante(cNd)
                            : ("ND-" + (nd.getId() != null ? nd.getId() : ""));
                    ndsPorComprobante.computeIfAbsent(compNd, k -> new ArrayList<>()).add(nd);
                }

                for (Map.Entry<String, List<NotaDeDebito>> entryNd : ndsPorComprobante.entrySet()) {
                    String compNd = entryNd.getKey();
                    List<NotaDeDebito> items = entryNd.getValue();
                    NotaDeDebito primerNd = items.get(0);
                    CabeceraBase cNd = resolverCabNd.apply(primerNd);
                    String fechaNd = (cNd != null && cNd.getFecha() != null) ? cNd.getFecha().toString() : "";
                    BigDecimal montoNd = items.stream()
                            .map(nd -> nd.getImporterefactura() != null ? nd.getImporterefactura() : BigDecimal.ZERO)
                            .reduce(BigDecimal.ZERO, BigDecimal::add)
                            .setScale(2, RoundingMode.HALF_UP);
                    String descNd = items.stream()
                            .map(NotaDeDebito::getMotivorefactura)
                            .filter(m -> m != null && !m.trim().isEmpty())
                            .findFirst()
                            .orElse("Refacturación");
                    String respNd = items.stream()
                            .map(NotaDeDebito::getUsuario)
                            .filter(u -> u != null && !u.trim().isEmpty())
                            .findFirst()
                            .orElse(cNd != null && cNd.getOrigen() != null ? cNd.getOrigen() : "Facturación");

                    eventosPrest.add(new EventoTrazabilidadDTO(
                            "ND",
                            compNd,
                            fechaNd,
                            montoNd,
                            descNd,
                            respNd,
                            cNd != null && cNd.getTiporegistro() != null ? cNd.getTiporegistro().trim() : ""));
                }

                // Ordenar cronológicamente los eventos de la prestación
                eventosPrest.sort((e1, e2) -> {
                    int cmpFecha = (e1.getFecha() != null && e2.getFecha() != null)
                            ? e1.getFecha().compareTo(e2.getFecha())
                            : 0;
                    if (cmpFecha != 0)
                        return cmpFecha;
                    int p1 = prioridadTipoEvento(e1.getTipo());
                    int p2 = prioridadTipoEvento(e2.getTipo());
                    return Integer.compare(p1, p2);
                });

                BigDecimal totalDebitadoPresta = ncsPrest.stream()
                        .map(nc -> nc.getImporteDebitado() != null ? nc.getImporteDebitado() : BigDecimal.ZERO)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .setScale(2, RoundingMode.HALF_UP);

                BigDecimal totalRefacturadoPresta = ndsPrest.stream()
                        .map(nd -> nd.getImporterefactura() != null ? nd.getImporterefactura() : BigDecimal.ZERO)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .setScale(2, RoundingMode.HALF_UP);

                String codPresta = pCod;
                String descPresta = "Prestación " + codPresta;
                String pacPresta = "";
                String carPresta = "";
                String medPresta = "No especificado";
                try {
                    if (amb.getDescripcion() != null && !amb.getDescripcion().trim().isEmpty()) {
                        descPresta = amb.getDescripcion().trim();
                    }
                    if (amb.getPaciente() != null)
                        pacPresta = amb.getPaciente().trim();
                    if (amb.getCarnet() != null)
                        carPresta = amb.getCarnet().trim();
                    if (amb.getMedico() != null && !amb.getMedico().trim().isEmpty()) {
                        medPresta = amb.getMedico().trim();
                    } else if (amb.getEfector() != null && !amb.getEfector().trim().isEmpty()) {
                        medPresta = amb.getEfector().trim();
                    }
                } catch (Exception ignored) {
                }

                BuclePrestacionDTO bucleDto = new BuclePrestacionDTO(
                        amb.getId(),
                        codPresta,
                        descPresta,
                        pacPresta,
                        carPresta,
                        medPresta,
                        montoPresta,
                        totalDebitadoPresta,
                        cantDebitos,
                        eventosPrest);
                bucleDto.setCantidadRefacturaciones(cantRefacturaciones);
                bucleDto.setTotalRefacturado(totalRefacturadoPresta);
                prestacionesBucle.add(bucleDto);
            }

            if (prestacionesBucle.isEmpty())
                continue;

            // Ordenar prestaciones por cantidad de refacturaciones (ND) desc, débitos (NC)
            // desc y total debitado desc
            prestacionesBucle.sort(Comparator
                    .<BuclePrestacionDTO>comparingInt(BuclePrestacionDTO::getCantidadRefacturaciones)
                    .reversed()
                    .thenComparing(
                            Comparator.<BuclePrestacionDTO>comparingInt(BuclePrestacionDTO::getCantidadDebitos)
                                    .reversed())
                    .thenComparing(
                            p -> p.getTotalDebitado() != null ? p.getTotalDebitado() : BigDecimal.ZERO,
                            Comparator.reverseOrder()));

            // Filtro por médico (si se especificó en filtros)
            if (medicoFiltro != null && !medicoFiltro.trim().isEmpty()
                    && !"TODOS".equalsIgnoreCase(medicoFiltro.trim())) {
                String mFiltro = medicoFiltro.trim().toLowerCase();
                boolean coincide = prestacionesBucle.stream()
                        .anyMatch(p -> p.getMedico() != null && p.getMedico().toLowerCase().contains(mFiltro));
                if (!coincide)
                    continue;
            }

            // Datos consolidados de cabecera de la factura
            BigDecimal montoFacturadoOriginal = fcRaiz.getDebe() != null
                    ? fcRaiz.getDebe().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            BigDecimal totalDebitadoFactura = miembros.stream()
                    .filter(c -> "NC".equalsIgnoreCase(resolverTipoBase(c.getTipo())))
                    .map(c -> (c.getHaber() != null && c.getHaber().compareTo(BigDecimal.ZERO) > 0)
                            ? c.getHaber()
                            : (c.getDebe() != null ? c.getDebe() : BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            String idPrestacion = formatearComprobante(fcRaiz);
            String financiador = obtenerNombreFinanciador(fcRaiz);

            // Determinar descripción y médico para la fila principal de la factura
            String descripcion;
            if (prestacionesBucle.size() > 1) {
                descripcion = prestacionesBucle.size() + " prestaciones con bucle recurrente";
            } else {
                descripcion = prestacionesBucle.get(0).getDescripcion();
            }

            Set<String> medicosDistintos = prestacionesBucle.stream()
                    .map(BuclePrestacionDTO::getMedico)
                    .filter(m -> m != null && !m.trim().isEmpty() && !"No especificado".equalsIgnoreCase(m.trim()))
                    .collect(Collectors.toSet());

            String medicoFinal;
            if (medicosDistintos.isEmpty()) {
                medicoFinal = "No especificado";
            } else if (medicosDistintos.size() == 1) {
                medicoFinal = medicosDistintos.iterator().next();
            } else {
                medicoFinal = "Varios médicos (" + medicosDistintos.size() + ")";
            }

            // Historial de eventos representativo (si hay 1 sola prestación, su timeline
            // directo)
            List<EventoTrazabilidadDTO> historialRepresentativo = prestacionesBucle.size() == 1
                    ? prestacionesBucle.get(0).getHistorialEventos()
                    : prestacionesBucle.get(0).getHistorialEventos();

            CadenaTrazabilidadDTO cad = new CadenaTrazabilidadDTO(
                    idPrestacion,
                    descripcion,
                    financiador,
                    medicoFinal,
                    montoFacturadoOriginal,
                    totalDebitadoFactura,
                    historialRepresentativo);

            cad.setPrestaciones(prestacionesBucle);
            cad.setTipoRegistro(fcRaiz.getTiporegistro() != null ? fcRaiz.getTiporegistro().trim() : "");
            cad.setCodigoCobertura(fcRaiz.getCodigoCobertura() != null ? fcRaiz.getCodigoCobertura().trim() : "");
            cad.setFechaFactura(fcRaiz.getFecha() != null ? fcRaiz.getFecha().toString() : "");

            resultado.add(cad);
        }

        // Ordenar facturas por cantidad de prestaciones con bucle y total debitado
        // descendente
        resultado.sort(Comparator
                .<CadenaTrazabilidadDTO>comparingInt(c -> c.getPrestaciones() != null ? c.getPrestaciones().size() : 0)
                .reversed()
                .thenComparing(
                        c -> c.getTotalDebitado() != null ? c.getTotalDebitado() : BigDecimal.ZERO,
                        Comparator.reverseOrder()));

        return resultado;
    }

    private AmbLiquidado obtenerPrestacionSegura(AmbLiquidado p) {
        if (p == null)
            return null;
        try {
            // Verificar si el proxy existe realmente en BD (evita ObjectNotFoundException
            // si la fila fue eliminada)
            p.getCodigo();
            return p;
        } catch (Exception e) {
            return null;
        }
    }

    private Integer resolverIdPrestacionNc(NotaDeCredito nc, Map<Integer, NotaDeDebito> ndPorId,
            Map<Integer, NotaDeCredito> ncPorId) {
        return resolverIdPrestacionNc(nc, ndPorId, ncPorId, null);
    }

    private Integer resolverIdPrestacionNc(NotaDeCredito nc, Map<Integer, NotaDeDebito> ndPorId,
            Map<Integer, NotaDeCredito> ncPorId, Map<Integer, AmbLiquidado> ambPorId) {
        AmbLiquidado p = resolverPrestacionDeNc(nc, ndPorId, ncPorId, ambPorId);
        return (p != null) ? p.getId() : null;
    }

    private Integer resolverIdPrestacionNd(NotaDeDebito nd, Map<Integer, NotaDeCredito> ncPorId) {
        return resolverIdPrestacionNd(nd, ncPorId, null);
    }

    private Integer resolverIdPrestacionNd(NotaDeDebito nd, Map<Integer, NotaDeCredito> ncPorId,
            Map<Integer, AmbLiquidado> ambPorId) {
        AmbLiquidado p = resolverPrestacionDeNd(nd, ncPorId, ambPorId);
        return (p != null) ? p.getId() : null;
    }

    private AmbLiquidado resolverPrestacionDeNc(NotaDeCredito nc, Map<Integer, NotaDeDebito> ndPorId,
            Map<Integer, NotaDeCredito> ncPorId) {
        return resolverPrestacionDeNc(nc, ndPorId, ncPorId, null);
    }

    private AmbLiquidado resolverPrestacionDeNc(NotaDeCredito nc, Map<Integer, NotaDeDebito> ndPorId,
            Map<Integer, NotaDeCredito> ncPorId, Map<Integer, AmbLiquidado> ambPorId) {
        if (nc == null)
            return null;
        try {
            if (nc.getPrestacion() != null) {
                Integer pId = nc.getPrestacion().getId();
                if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                    return ambPorId.get(pId);
                }
                AmbLiquidado p = obtenerPrestacionSegura(nc.getPrestacion());
                if (p != null) {
                    return p;
                }
            }
            if (nc.getNotaDeDebitoPadre() != null) {
                NotaDeDebito nd = nc.getNotaDeDebitoPadre();
                if (nd.getPrestacion() != null) {
                    Integer pId = nd.getPrestacion().getId();
                    if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                        return ambPorId.get(pId);
                    }
                }
                AmbLiquidado p = obtenerPrestacionSegura(nd.getPrestacion());
                if (p != null) {
                    return p;
                }
                if (nd.getNotaDeCreditoPadre() != null) {
                    if (nd.getNotaDeCreditoPadre().getPrestacion() != null) {
                        Integer pId = nd.getNotaDeCreditoPadre().getPrestacion().getId();
                        if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                            return ambPorId.get(pId);
                        }
                    }
                    p = obtenerPrestacionSegura(nd.getNotaDeCreditoPadre().getPrestacion());
                    if (p != null) {
                        return p;
                    }
                }
                if (nd.getId() != null && ndPorId.containsKey(nd.getId())) {
                    NotaDeDebito ndFull = ndPorId.get(nd.getId());
                    if (ndFull.getPrestacion() != null) {
                        Integer pId = ndFull.getPrestacion().getId();
                        if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                            return ambPorId.get(pId);
                        }
                    }
                    p = obtenerPrestacionSegura(ndFull.getPrestacion());
                    if (p != null) {
                        return p;
                    }
                    if (ndFull.getNotaDeCreditoPadre() != null) {
                        NotaDeCredito ncAbuelo = ndFull.getNotaDeCreditoPadre();
                        if (ncAbuelo.getPrestacion() != null) {
                            Integer pId = ncAbuelo.getPrestacion().getId();
                            if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                                return ambPorId.get(pId);
                            }
                        }
                        p = obtenerPrestacionSegura(ncAbuelo.getPrestacion());
                        if (p != null) {
                            return p;
                        }
                        if (ncAbuelo.getId() != null && ncPorId.containsKey(ncAbuelo.getId())) {
                            NotaDeCredito ncAbueloFull = ncPorId.get(ncAbuelo.getId());
                            if (ncAbueloFull.getPrestacion() != null) {
                                Integer pId = ncAbueloFull.getPrestacion().getId();
                                if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                                    return ambPorId.get(pId);
                                }
                            }
                            p = obtenerPrestacionSegura(ncAbueloFull.getPrestacion());
                            if (p != null) {
                                return p;
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            // Protección contra referencias huérfanas en la base de datos
        }
        return null;
    }

    private AmbLiquidado resolverPrestacionDeNd(NotaDeDebito nd, Map<Integer, NotaDeCredito> ncPorId) {
        return resolverPrestacionDeNd(nd, ncPorId, null);
    }

    private AmbLiquidado resolverPrestacionDeNd(NotaDeDebito nd, Map<Integer, NotaDeCredito> ncPorId,
            Map<Integer, AmbLiquidado> ambPorId) {
        if (nd == null)
            return null;
        try {
            if (nd.getPrestacion() != null) {
                Integer pId = nd.getPrestacion().getId();
                if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                    return ambPorId.get(pId);
                }
                AmbLiquidado p = obtenerPrestacionSegura(nd.getPrestacion());
                if (p != null) {
                    return p;
                }
            }
            if (nd.getNotaDeCreditoPadre() != null) {
                NotaDeCredito nc = nd.getNotaDeCreditoPadre();
                if (nc.getPrestacion() != null) {
                    Integer pId = nc.getPrestacion().getId();
                    if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                        return ambPorId.get(pId);
                    }
                }
                AmbLiquidado p = obtenerPrestacionSegura(nc.getPrestacion());
                if (p != null) {
                    return p;
                }
                if (nc.getId() != null && ncPorId.containsKey(nc.getId())) {
                    NotaDeCredito ncFull = ncPorId.get(nc.getId());
                    if (ncFull.getPrestacion() != null) {
                        Integer pId = ncFull.getPrestacion().getId();
                        if (pId != null && ambPorId != null && ambPorId.containsKey(pId)) {
                            return ambPorId.get(pId);
                        }
                    }
                    p = obtenerPrestacionSegura(ncFull.getPrestacion());
                    if (p != null) {
                        return p;
                    }
                }
            }
        } catch (Exception e) {
            // Protección contra referencias huérfanas en la base de datos
        }
        return null;
    }

    private int prioridadTipoEvento(String tipo) {
        if (tipo == null)
            return 99;
        String t = tipo.trim().toUpperCase();
        if (t.startsWith("FC") || t.startsWith("FAC"))
            return 1;
        if (t.startsWith("NC"))
            return 2;
        if (t.startsWith("ND"))
            return 3;
        if (t.startsWith("RC"))
            return 4;
        return 5;
    }

    public DirectorioPrestacionesResponseDTO obtenerPrestacionesFacturadasPaginado(
            String codigoCobertura, String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta,
            String criterioFecha, String tipoRegistro, String medico, String prestacion,
            int page, int size) {
        return obtenerPrestacionesFacturadasPaginado(codigoCobertura, tipoDoc, fechaDesde, fechaHasta,
                criterioFecha, tipoRegistro, medico, prestacion, page, size, null, null);
    }

    public DirectorioPrestacionesResponseDTO obtenerPrestacionesFacturadasPaginado(
            String codigoCobertura, String tipoDoc, LocalDate fechaDesde, LocalDate fechaHasta,
            String criterioFecha, String tipoRegistro, String medico, String prestacion,
            int page, int size, String sortBy, String sortDir) {
        int pageIndex = Math.max(0, page);
        int pageSize = size > 0 ? size : 50;
        int offset = pageIndex * pageSize;

        String nombreCobertura = null;
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty()
                && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            for (DirectorioCoberturaDTO c : getCoberturasDisponiblesProxy()) {
                if (c.getCodigo().equalsIgnoreCase(codigoCobertura.trim())) {
                    nombreCobertura = c.getNombre() != null ? c.getNombre().trim().toLowerCase() : null;
                    break;
                }
            }
        }

        StringBuilder whereClause = new StringBuilder("""
            WHERE UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA')
              AND c.ptovta IN (30, 31, 32, 36, 53)
              AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
        """);

        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty() && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            if (nombreCobertura != null) {
                whereClause.append(" AND (c.codigo_cobertura = :codigoCob OR al.codigo_cobertura = :codigoCob OR LOWER(TRIM(c.cobertura)) = :nombreCob) ");
            } else {
                whereClause.append(" AND (c.codigo_cobertura = :codigoCob OR al.codigo_cobertura = :codigoCob) ");
            }
        }

        if (tipoDoc != null && !tipoDoc.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoDoc.trim())) {
            List<String> tipos = resolverTiposDocExpandidos(tipoDoc);
            if (!tipos.isEmpty()) {
                whereClause.append(" AND UPPER(TRIM(c.tipo)) IN (").append(formatInClause(tipos)).append(") ");
            }
        }

        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty())
                ? criterioFecha.trim().toLowerCase() : "periodo";

        if ("fecha".equals(criterio)) {
            whereClause.append(" AND c.fecha IS NOT NULL ");
            if (fechaDesde != null) {
                whereClause.append(" AND c.fecha >= :fechaDesde ");
            }
            if (fechaHasta != null) {
                whereClause.append(" AND c.fecha <= :fechaHasta ");
            }
        } else {
            // "periodo" por defecto
            whereClause.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) IS NOT NULL ");
            if (fechaDesde != null) {
                whereClause.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) >= :fechaDesde ");
            }
            if (fechaHasta != null) {
                whereClause.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) <= :fechaHasta ");
            }
        }

        if (tipoRegistro != null && !tipoRegistro.trim().isEmpty() && !"TODOS".equalsIgnoreCase(tipoRegistro.trim())) {
            if (tipoRegistro.trim().toLowerCase().startsWith("intern")) {
                whereClause.append(" AND UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c.tiporegistro), ''), 'AMBULATORIOS')) LIKE 'INTERN%' ");
            } else {
                whereClause.append(" AND UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c.tiporegistro), ''), 'AMBULATORIOS')) NOT LIKE 'INTERN%' ");
            }
        }

        if (medico != null && !medico.trim().isEmpty()) {
            whereClause.append(" AND LOWER(COALESCE(al.medico, al.efector, '')) LIKE LOWER(CONCAT('%', :medicoFiltro, '%')) ");
        }

        if (prestacion != null && !prestacion.trim().isEmpty()) {
            whereClause.append(" AND (LOWER(COALESCE(al.codigo, '')) LIKE LOWER(CONCAT('%', :prestacionFiltro, '%')) OR LOWER(COALESCE(al.descripcion, '')) LIKE LOWER(CONCAT('%', :prestacionFiltro, '%'))) ");
        }

        // 1. KPI Totales
        String sqlTotals = "SELECT COUNT(al.id) AS total_registros, " +
                "COALESCE(SUM(COALESCE(al.total, al.total_neto, 0)), 0) AS total_monto, " +
                "COUNT(DISTINCT CASE WHEN al.medico IS NOT NULL AND TRIM(al.medico) <> '' AND UPPER(TRIM(al.medico)) <> 'NO ESPECIFICADO' THEN TRIM(al.medico) WHEN al.efector IS NOT NULL AND TRIM(al.efector) <> '' AND UPPER(TRIM(al.efector)) <> 'NO ESPECIFICADO' THEN TRIM(al.efector) END) AS total_medicos, " +
                "COUNT(DISTINCT COALESCE(NULLIF(TRIM(al.carnet), ''), NULLIF(TRIM(al.paciente), ''))) AS total_pacientes " +
                "FROM amb_liquidado al JOIN cabecera c ON al.idcabecera = c.id " +
                whereClause;

        long totalRegistros = 0L;
        BigDecimal totalMonto = BigDecimal.ZERO;
        long cantidadMedicos = 0L;
        long cantidadPacientes = 0L;

        try {
            Query qTot = entityManager.createNativeQuery(sqlTotals);
            asignarParametrosPrestaciones(qTot, codigoCobertura, nombreCobertura, fechaDesde, fechaHasta, medico, prestacion);
            Object result = qTot.getSingleResult();
            if (result instanceof Object[] row) {
                if (row.length > 0 && row[0] instanceof Number n) totalRegistros = n.longValue();
                if (row.length > 1 && row[1] instanceof Number n) totalMonto = BigDecimal.valueOf(n.doubleValue());
                if (row.length > 2 && row[2] instanceof Number n) cantidadMedicos = n.longValue();
                if (row.length > 3 && row[3] instanceof Number n) cantidadPacientes = n.longValue();
            }
        } catch (Exception e) {
            log.warn("Error al calcular KPIs de prestaciones facturadas: {}", e.getMessage());
        }

        int totalPaginas = (int) Math.ceil((double) totalRegistros / pageSize);
        if (totalPaginas == 0) totalPaginas = 1;

        // 2. Query Paginado
        String orderByClause = resolverOrderByPrestaciones(sortBy, sortDir);
        String sqlList = "SELECT al.id, " +
                "c.tipo AS tipo_doc, c.letra AS letra_doc, c.ptovta AS ptovta_doc, c.numero AS numero_doc, " +
                "al.fecha AS fecha_prestacion, c.fecha AS fecha_doc, " +
                "al.paciente, al.carnet, al.plan, al.especialidad, " +
                "al.codigo AS codigo_prestacion, al.descripcion AS descripcion_prestacion, " +
                "COALESCE(al.cantidad, 1) AS cantidad, " +
                "COALESCE(al.total, al.total_neto, 0) AS importe_total, " +
                "CASE WHEN al.medico IS NOT NULL AND TRIM(al.medico) <> '' AND UPPER(TRIM(al.medico)) <> 'NO ESPECIFICADO' THEN TRIM(al.medico) " +
                "     WHEN al.efector IS NOT NULL AND TRIM(al.efector) <> '' AND UPPER(TRIM(al.efector)) <> 'NO ESPECIFICADO' THEN TRIM(al.efector) " +
                "     ELSE 'Sin médico asignado' END AS medico, " +
                "COALESCE(NULLIF(TRIM(c.cobertura), ''), NULLIF(TRIM(al.codigo_cobertura), ''), 'Sin cobertura') AS cobertura, " +
                "CASE WHEN UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c.tiporegistro), ''), 'AMBULATORIOS')) LIKE 'INTERN%' THEN 'Internados' ELSE 'Ambulatorios' END AS tipo_registro " +
                "FROM amb_liquidado al JOIN cabecera c ON al.idcabecera = c.id " +
                whereClause +
                "ORDER BY " + orderByClause + " LIMIT :limit OFFSET :offset";

        List<DirectorioPrestacionItemDTO> items = new ArrayList<>();
        try {
            Query qList = entityManager.createNativeQuery(sqlList);
            asignarParametrosPrestaciones(qList, codigoCobertura, nombreCobertura, fechaDesde, fechaHasta, medico, prestacion);
            qList.setParameter("limit", pageSize);
            qList.setParameter("offset", offset);

            @SuppressWarnings("unchecked")
            List<Object[]> rows = qList.getResultList();
            for (Object[] row : rows) {
                Integer id = row[0] instanceof Number n ? n.intValue() : null;
                String tipoDocRow = row[1] != null ? row[1].toString() : null;
                String letraDoc = row[2] != null ? row[2].toString() : null;
                Integer ptovtaDoc = row[3] instanceof Number n ? n.intValue() : null;
                Integer numeroDoc = row[4] instanceof Number n ? n.intValue() : null;
                LocalDate fechaPrest = convertirALocalDate(row[5]);
                LocalDate fechaDoc = convertirALocalDate(row[6]);
                String paciente = row[7] != null ? row[7].toString() : null;
                String carnet = row[8] != null ? row[8].toString() : null;
                String plan = row[9] != null ? row[9].toString() : null;
                String especialidad = row[10] != null ? row[10].toString() : null;
                String codPrest = row[11] != null ? row[11].toString() : null;
                String descPrest = row[12] != null ? row[12].toString() : null;
                Integer cant = row[13] instanceof Number n ? n.intValue() : 1;
                BigDecimal impTotal = row[14] instanceof Number n ? BigDecimal.valueOf(n.doubleValue()) : BigDecimal.ZERO;
                String med = row[15] != null ? row[15].toString() : "Sin médico asignado";
                String cob = row[16] != null ? row[16].toString() : "Sin cobertura";
                String tipReg = row[17] != null ? row[17].toString() : "Ambulatorios";

                items.add(new DirectorioPrestacionItemDTO(
                        id, tipoDocRow, letraDoc, ptovtaDoc, numeroDoc, fechaPrest, fechaDoc,
                        paciente, carnet, plan, codPrest, descPrest, especialidad, cant, impTotal,
                        med, cob, tipReg));
            }
        } catch (Exception e) {
            log.error("Error al obtener listado paginado de prestaciones facturadas: {}", e.getMessage(), e);
        }

        return new DirectorioPrestacionesResponseDTO(
                totalRegistros, totalMonto, cantidadMedicos, cantidadPacientes,
                pageIndex + 1, totalPaginas, pageSize, items);
    }

    private String resolverOrderByPrestaciones(String sortBy, String sortDir) {
        String dir = "asc".equalsIgnoreCase(sortDir) ? "ASC" : "DESC";
        if (sortBy == null || sortBy.trim().isEmpty()) {
            return "al.fecha DESC NULLS LAST, al.id DESC";
        }
        return switch (sortBy.trim().toLowerCase()) {
            case "comprobante" -> "c.tipo " + dir + ", c.letra " + dir + ", c.ptovta " + dir + ", c.numero " + dir + ", al.id " + dir;
            case "fecha" -> "al.fecha " + dir + " NULLS LAST, al.id " + dir;
            case "paciente" -> "al.paciente " + dir + " NULLS LAST, al.id " + dir;
            case "cobertura" -> "COALESCE(NULLIF(TRIM(c.cobertura), ''), NULLIF(TRIM(al.codigo_cobertura), ''), 'Sin cobertura') " + dir + ", al.id " + dir;
            case "plan" -> "al.plan " + dir + " NULLS LAST, al.id " + dir;
            case "prestacion" -> "al.codigo " + dir + " NULLS LAST, al.descripcion " + dir + " NULLS LAST, al.id " + dir;
            case "especialidad" -> "al.especialidad " + dir + " NULLS LAST, al.id " + dir;
            case "cantidad" -> "COALESCE(al.cantidad, 1) " + dir + ", al.id " + dir;
            case "importe" -> "COALESCE(al.total, al.total_neto, 0) " + dir + ", al.id " + dir;
            case "medico" -> "(CASE WHEN al.medico IS NOT NULL AND TRIM(al.medico) <> '' AND UPPER(TRIM(al.medico)) <> 'NO ESPECIFICADO' THEN TRIM(al.medico) WHEN al.efector IS NOT NULL AND TRIM(al.efector) <> '' AND UPPER(TRIM(al.efector)) <> 'NO ESPECIFICADO' THEN TRIM(al.efector) ELSE 'Sin médico asignado' END) " + dir + ", al.id " + dir;
            case "tipo" -> "(CASE WHEN UPPER(COALESCE(NULLIF(TRIM(al.tiporegistro), ''), NULLIF(TRIM(c.tiporegistro), ''), 'AMBULATORIOS')) LIKE 'INTERN%' THEN 'Internados' ELSE 'Ambulatorios' END) " + dir + ", al.id " + dir;
            default -> "al.fecha DESC NULLS LAST, al.id DESC";
        };
    }

    private void asignarParametrosPrestaciones(Query q, String codigoCobertura, String nombreCobertura,
                                             LocalDate fechaDesde, LocalDate fechaHasta,
                                             String medico, String prestacion) {
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty() && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            q.setParameter("codigoCob", codigoCobertura.trim());
            if (nombreCobertura != null) {
                q.setParameter("nombreCob", nombreCobertura.trim().toLowerCase());
            }
        }
        if (fechaDesde != null) {
            q.setParameter("fechaDesde", fechaDesde);
        }
        if (fechaHasta != null) {
            q.setParameter("fechaHasta", fechaHasta);
        }
        if (medico != null && !medico.trim().isEmpty()) {
            q.setParameter("medicoFiltro", medico.trim());
        }
        if (prestacion != null && !prestacion.trim().isEmpty()) {
            q.setParameter("prestacionFiltro", prestacion.trim());
        }
    }

    public List<String> obtenerSugerenciasMedicosPrestaciones(String q, String codigoCobertura, LocalDate fechaDesde, LocalDate fechaHasta, String criterioFecha) {
        if (q == null || q.trim().isEmpty()) return Collections.emptyList();
        StringBuilder sql = new StringBuilder("""
            SELECT DISTINCT
                CASE WHEN al.medico IS NOT NULL AND TRIM(al.medico) <> '' AND UPPER(TRIM(al.medico)) <> 'NO ESPECIFICADO' THEN TRIM(al.medico)
                     WHEN al.efector IS NOT NULL AND TRIM(al.efector) <> '' AND UPPER(TRIM(al.efector)) <> 'NO ESPECIFICADO' THEN TRIM(al.efector)
                END AS med
            FROM amb_liquidado al
            JOIN cabecera c ON al.idcabecera = c.id
            WHERE UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA')
              AND c.ptovta IN (30, 31, 32, 36, 53)
              AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
              AND LOWER(COALESCE(al.medico, al.efector, '')) LIKE LOWER(CONCAT('%', :q, '%'))
        """);
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty() && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            sql.append(" AND (c.codigo_cobertura = :codigoCob OR al.codigo_cobertura = :codigoCob) ");
        }
        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty()) ? criterioFecha.trim().toLowerCase() : "periodo";
        if ("fecha".equals(criterio)) {
            if (fechaDesde != null) sql.append(" AND c.fecha >= :fechaDesde ");
            if (fechaHasta != null) sql.append(" AND c.fecha <= :fechaHasta ");
        } else {
            if (fechaDesde != null) sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) >= :fechaDesde ");
            if (fechaHasta != null) sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) <= :fechaHasta ");
        }
        sql.append(" ORDER BY med ASC LIMIT 15 ");
        try {
            Query query = entityManager.createNativeQuery(sql.toString());
            query.setParameter("q", q.trim());
            if (codigoCobertura != null && !codigoCobertura.trim().isEmpty() && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
                query.setParameter("codigoCob", codigoCobertura.trim());
            }
            if (fechaDesde != null) query.setParameter("fechaDesde", fechaDesde);
            if (fechaHasta != null) query.setParameter("fechaHasta", fechaHasta);

            @SuppressWarnings("unchecked")
            List<Object> rows = query.getResultList();
            List<String> res = new ArrayList<>();
            for (Object r : rows) {
                if (r != null && !r.toString().trim().isEmpty()) {
                    res.add(r.toString().trim());
                }
            }
            return res;
        } catch (Exception e) {
            log.warn("Error al sugerir médicos: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    public List<Map<String, String>> obtenerSugerenciasCodigosPrestaciones(String q, String codigoCobertura, LocalDate fechaDesde, LocalDate fechaHasta, String criterioFecha) {
        if (q == null || q.trim().isEmpty()) return Collections.emptyList();
        StringBuilder sql = new StringBuilder("""
            SELECT DISTINCT
                TRIM(al.codigo) AS cod,
                TRIM(al.descripcion) AS descrip
            FROM amb_liquidado al
            JOIN cabecera c ON al.idcabecera = c.id
            WHERE UPPER(TRIM(c.tipo)) IN ('FC','FAC','FCE','FCA')
              AND c.ptovta IN (30, 31, 32, 36, 53)
              AND c.id NOT IN (SELECT id FROM mv_ids_anulados)
              AND (LOWER(COALESCE(al.codigo, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(al.descripcion, '')) LIKE LOWER(CONCAT('%', :q, '%')))
        """);
        if (codigoCobertura != null && !codigoCobertura.trim().isEmpty() && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
            sql.append(" AND (c.codigo_cobertura = :codigoCob OR al.codigo_cobertura = :codigoCob) ");
        }
        String criterio = (criterioFecha != null && !criterioFecha.trim().isEmpty()) ? criterioFecha.trim().toLowerCase() : "periodo";
        if ("fecha".equals(criterio)) {
            if (fechaDesde != null) sql.append(" AND c.fecha >= :fechaDesde ");
            if (fechaHasta != null) sql.append(" AND c.fecha <= :fechaHasta ");
        } else {
            if (fechaDesde != null) sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) >= :fechaDesde ");
            if (fechaHasta != null) sql.append(" AND COALESCE((SELECT fpc.periodo_corregido FROM facturas_periodos_corregidos fpc WHERE fpc.id_cabecera = c.id), c.periodo, c.fecha) <= :fechaHasta ");
        }
        sql.append(" ORDER BY cod ASC LIMIT 15 ");
        try {
            Query query = entityManager.createNativeQuery(sql.toString());
            query.setParameter("q", q.trim());
            if (codigoCobertura != null && !codigoCobertura.trim().isEmpty() && !"TODAS".equalsIgnoreCase(codigoCobertura.trim())) {
                query.setParameter("codigoCob", codigoCobertura.trim());
            }
            if (fechaDesde != null) query.setParameter("fechaDesde", fechaDesde);
            if (fechaHasta != null) query.setParameter("fechaHasta", fechaHasta);

            @SuppressWarnings("unchecked")
            List<Object[]> rows = query.getResultList();
            List<Map<String, String>> res = new ArrayList<>();
            for (Object[] r : rows) {
                String cod = r[0] != null ? r[0].toString().trim() : "";
                String desc = r[1] != null ? r[1].toString().trim() : "";
                if (!cod.isEmpty() || !desc.isEmpty()) {
                    res.add(Map.of("codigo", cod, "descripcion", desc));
                }
            }
            return res;
        } catch (Exception e) {
            log.warn("Error al sugerir prestaciones: {}", e.getMessage());
            return Collections.emptyList();
        }
    }
}
