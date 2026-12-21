package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoConciliadoItemDTO;
import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.dto.importacion.ResumenConciliacionDebitosDTO;
import com.debitos.backend.model.AmbLiquidado;
import com.debitos.backend.model.ArchivoDebitoHuella;
import com.debitos.backend.model.Cabecera;
import com.debitos.backend.model.CatalogoMotivo;
import com.debitos.backend.model.MotivoEquivalenciaCobertura;
import com.debitos.backend.model.NotaDeCredito;
import com.debitos.backend.model.NotaDeDebito;
import com.debitos.backend.repository.AmbLiquidadoRepository;
import com.debitos.backend.repository.ArchivoDebitoHuellaPrestacionRepository;
import com.debitos.backend.repository.ArchivoDebitoHuellaRepository;
import com.debitos.backend.repository.CabeceraRepository;
import com.debitos.backend.repository.MotivoEquivalenciaCoberturaRepository;
import com.debitos.backend.repository.NotaDeCreditoRepository;
import com.debitos.backend.repository.NotaDeDebitoRepository;
import com.debitos.backend.service.CatalogoMotivoService;
import com.debitos.backend.service.EquivalenciaCodigoPrestacionService;
import com.debitos.backend.service.importacion.base.AbstractDebitoParser;
import org.hibernate.Hibernate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.MonthDay;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class ConciliacionDebitosService {

    private static final Logger log = LoggerFactory.getLogger(ConciliacionDebitosService.class);

    private static final Set<String> PARTICULAS_NOMBRE = Set.of("DE", "DEL", "LA", "LAS", "LO", "LOS", "Y");
    private static final Set<String> STOPWORDS_DESCRIPCION = Set.of(
            "PARA", "COMP", "INY", "X1ML", "X2ML", "ENVX", "CON", "SIN", "POR", "DEL", "LAS", "LOS", "UNA", "UNO",
            "MEDICAMENTO", "MEDICAMENTOS", "AMBULATORIO", "DESCARTABLE", "DESCARTABLES", "MATERIAL", "FARMACIA",
            "INSUMOS", "RECONOCE", "DEBITA", "RESTO", "EXCESO", "VALOR", "FACT", "CONVENIDO", "CONVENIO",
            "COINCIDE", "CORRESPONDE", "INCLUIDA", "COMPROBANTE", "VENCIDO", "GASTOS", "PRESTACION", "CODIGO",
            "MODULO", "FALTA", "INFORME", "DIARIO", "FACTURADO", "LIQUIDADO", "ABONADO", "SOLUCION",
            "AMPOLLA", "AMPOLLAS", "COMPRIMIDO", "COMPRIMIDOS", "FRASCO", "FRASCOS", "JERINGA", "AGUJA",
            "CONSULTA", "ESTUDIO", "PRACTICA", "ANALISIS", "SANGRE", "ORINA", "DOSAJE", "DETERMINACION"
    );
    private static final Set<String> MARCADORES_CLINICOS_CORTOS = Set.of(
            "IGA", "IGG", "IGM", "IGE", "IGD", "HIV", "HPV", "VPH", "TSH", "FSH", "PSA", "PCR",
            "ECG", "EEG", "EMG", "TAC", "RMN", "RNM", "T3", "T4", "RH", "B12", "D3", "OH",
            "CEA", "HBS", "HCV", "HBV", "EBV", "CMV", "FTA", "TPO", "ATG", "PTH", "LDH",
            "GOT", "GPT", "FAL", "GGT", "CPK", "VSG", "RIN", "INR", "HDL", "LDL", "IZQ", "DER", "BIL"
    );
    private static final Pattern PATTERN_DESC_INSUMO_PALABRA = Pattern.compile("\\b(AMP|AMPOLLA|AMPOLLAS|INY|INYECTABLE|COMP|COMPRIMIDO|COMPRIMIDOS|FRASCO|FRASCOS)\\b");
    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_IVA_PALABRA = Pattern.compile("(?<![A-Z])I\\.?V\\.?A\\.?(?![A-Z])");
    private static final Pattern PATTERN_NON_ALNUM = Pattern.compile("[^A-Z0-9]");
    private static final Pattern PATTERN_NON_ALNUM_RUN = Pattern.compile("[^A-Z0-9]+");
    private static final Pattern PATTERN_WHITESPACE = Pattern.compile("\\s+");
    private static final Pattern PATTERN_NON_DIGIT = Pattern.compile("\\D");
    private static final Pattern PATTERN_LEADING_ZEROS = Pattern.compile("^0+");
    private static final Pattern PATTERN_CODIGO_ALFANUM = Pattern.compile("^([A-Z0-9]+)");
    private static final Pattern PATTERN_NUMERIC_DOT = Pattern.compile("^\\d[\\d.]*$");
    private static final Set<String> SIMBOLOS_REPETICION = Set.of("\"", "''", "“", "”", "〃");
    private static final Pattern PATTERN_REFERENCIA_ANTERIOR_EXACTA = Pattern.compile(
            "^(?:" +
                "ID|" +
                "IDEM(?:\\s+(?:AL|DEL|EL|LO|A\\s+LO))?(?:\\s+(?:DEBITO|MOTIVO|ITEM|RENGLON|FILA|PRESTACION|CUPON|CASO|LINEA|REGISTRO))?(?:\\s+(?:ANTERIOR|PREVIO|PREVIA|ARRIBA|SUPRA))?|" +
                "(?:IGUAL|MISMO|MISMA)(?:\\s+(?:AL|A\\s+LA|DEL|QUE\\s+EL|QUE\\s+LA))?(?:\\s+(?:DEBITO|MOTIVO|ITEM|RENGLON|FILA|PRESTACION|CUPON|CASO|LINEA|REGISTRO))?(?:\\s+(?:QUE\\s+EL|QUE\\s+LA|DEL|AL))?\\s+(?:ANTERIOR|PREVIO|PREVIA|ARRIBA)|" +
                "MISMO\\s+(?:MOTIVO|DEBITO)|" +
                "(?:VER|SEGUN|REMITIRSE\\s+A|CONFORME)(?:\\s+(?:AL|EL|A\\s+LA))?(?:\\s+(?:DEBITO|MOTIVO|ITEM|RENGLON|FILA|PRESTACION|CUPON|CASO))?\\s+(?:ANTERIOR|PREVIO|PREVIA|ARRIBA)" +
            ")$"
    );
    private static final Pattern PATTERN_REFERENCIA_ANTERIOR_PREFIJO = Pattern.compile(
            "^(?:" +
                "IDEM(?:\\s+(?:AL|DEL|EL|LO|A\\s+LO))?(?:\\s+(?:DEBITO|MOTIVO|ITEM|RENGLON|FILA|PRESTACION|CUPON|CASO|LINEA|REGISTRO))?\\s+(?:ANTERIOR|PREVIO|PREVIA|ARRIBA|SUPRA)|" +
                "IDEM\\b|" +
                "(?:IGUAL|MISMO|MISMA)(?:\\s+(?:AL|A\\s+LA|DEL|QUE\\s+EL|QUE\\s+LA))?(?:\\s+(?:DEBITO|MOTIVO|ITEM|RENGLON|FILA|PRESTACION|CUPON|CASO|LINEA|REGISTRO))?(?:\\s+(?:QUE\\s+EL|QUE\\s+LA|DEL|AL))?\\s+(?:ANTERIOR|PREVIO|PREVIA|ARRIBA)|" +
                "(?:VER|SEGUN|REMITIRSE\\s+A|CONFORME)(?:\\s+(?:AL|EL|A\\s+LA))?\\s+(?:DEBITO|MOTIVO)\\s+(?:ANTERIOR|PREVIO|PREVIA)" +
            ")(?:\\s+.*)?$"
    );
    private static final BigDecimal TOL_005 = BigDecimal.valueOf(0.05);
    private static final int MAX_CANDIDATAS_SUGERIDAS = 30;

    @Autowired
    private DebitoParserFactory parserFactory;

    @Autowired
    private AmbLiquidadoRepository ambLiquidadoRepository;

    @Autowired
    private CabeceraRepository cabeceraRepository;

    @Autowired
    private MotivoEquivalenciaCoberturaRepository motivoRepo;

    @Autowired
    private NotaDeDebitoRepository notaDeDebitoRepository;

    @Autowired(required = false)
    private NotaDeCreditoRepository notaDeCreditoRepository;

    @Autowired(required = false)
    private ArchivoDebitoHuellaRepository archivoDebitoHuellaRepository;

    @Autowired(required = false)
    private ArchivoDebitoHuellaPrestacionRepository archivoDebitoHuellaPrestacionRepository;

    @Autowired(required = false)
    private EquivalenciaCodigoPrestacionService equivalenciaCodigoPrestacionService;

    @Autowired(required = false)
    private CatalogoMotivoService catalogoMotivoService;

    @Autowired(required = false)
    private PlatformTransactionManager transactionManager;

    private <T> T executeReadOnly(Supplier<T> action) {
        if (transactionManager == null) {
            return action.get();
        }
        TransactionTemplate tpl = new TransactionTemplate(transactionManager);
        tpl.setReadOnly(true);
        return tpl.execute(status -> action.get());
    }

    private static final class DatosBaseConciliacion {
        final Cabecera cabecera;
        final List<AmbLiquidado> ambs;
        final Map<String, String> motivosMap;
        final Map<String, String> codigosDebitoMap;
        final Map<String, String> codigosRefacturaMap;
        final EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura equivCodigos;
        final Map<Integer, String> motivoBloqueoPorPrestacion;

        DatosBaseConciliacion(Cabecera cabecera, List<AmbLiquidado> ambs, Map<String, String> motivosMap,
                              Map<String, String> codigosDebitoMap, Map<String, String> codigosRefacturaMap,
                              EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura equivCodigos,
                              Map<Integer, String> motivoBloqueoPorPrestacion) {
            this.cabecera = cabecera;
            this.ambs = ambs;
            this.motivosMap = motivosMap;
            this.codigosDebitoMap = codigosDebitoMap != null ? codigosDebitoMap : Collections.emptyMap();
            this.codigosRefacturaMap = codigosRefacturaMap != null ? codigosRefacturaMap : Collections.emptyMap();
            this.equivCodigos = equivCodigos != null
                    ? equivCodigos
                    : EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura.VACIO;
            this.motivoBloqueoPorPrestacion = motivoBloqueoPorPrestacion != null
                    ? motivoBloqueoPorPrestacion
                    : Collections.emptyMap();
        }
    }

    private static final class AmbMeta {
        final AmbLiquidado amb;
        final Integer id;
        final String rawCode;
        final String normCode;
        final String fechaStr;
        final BigDecimal totalScaled;
        final BigDecimal netoScaled;
        final String normNombre;
        final String normCanonica;
        final Set<String> tokensNombre;
        final boolean esInsumo;

        AmbMeta(AmbLiquidado amb, String rawCode, String normCode, String fechaStr,
                BigDecimal totalScaled, BigDecimal netoScaled, String normNombre,
                String normCanonica, Set<String> tokensNombre, boolean esInsumo) {
            this.amb = amb;
            this.id = amb.getId();
            this.rawCode = rawCode;
            this.normCode = normCode;
            this.fechaStr = fechaStr;
            this.totalScaled = totalScaled;
            this.netoScaled = netoScaled;
            this.normNombre = normNombre;
            this.normCanonica = normCanonica;
            this.tokensNombre = tokensNombre;
            this.esInsumo = esInsumo;
        }
    }

    private static final class PendienteOtraFactura {
        final DebitoConciliadoItemDTO resItem;
        final LocalDate fecha;
        final String carnetBase;
        final String pacienteNorm;
        final String pacienteRaw;
        final String token1;
        final String token2;
        final String normCode;
        final Set<String> equivCodes;
        final BigDecimal refAmt;

        PendienteOtraFactura(DebitoConciliadoItemDTO resItem, LocalDate fecha, String carnetBase,
                             String pacienteNorm, String pacienteRaw, String token1, String token2,
                             String normCode, Set<String> equivCodes, BigDecimal refAmt) {
            this.resItem = resItem;
            this.fecha = fecha;
            this.carnetBase = carnetBase;
            this.pacienteNorm = pacienteNorm;
            this.pacienteRaw = pacienteRaw;
            this.token1 = token1;
            this.token2 = token2;
            this.normCode = normCode;
            this.equivCodes = equivCodes != null ? equivCodes : Collections.emptySet();
            this.refAmt = refAmt;
        }
    }

    private static final class PendienteReevaluacion {
        final DebitoItemExtraidoDTO item;
        final DebitoConciliadoItemDTO resItem;
        final List<AmbLiquidado> candsDelDia;
        final List<CarnetPair> itemPairs;
        final CarnetPair cp;
        final String nCode;
        final String nCodePrestador;
        final Set<String> equivCodes;
        final BigDecimal debAmt;
        final BigDecimal facAmt;
        final String pNorm;
        final List<String> itemTokensLista;
        final String pNormCanonica;
        final Set<String> itemTokensSet;
        final boolean esAgrupadoOInsumo;

        PendienteReevaluacion(DebitoItemExtraidoDTO item, DebitoConciliadoItemDTO resItem,
                              List<AmbLiquidado> candsDelDia, List<CarnetPair> itemPairs, CarnetPair cp,
                              String nCode, String nCodePrestador, Set<String> equivCodes, BigDecimal debAmt, BigDecimal facAmt,
                              String pNorm, List<String> itemTokensLista, String pNormCanonica,
                              Set<String> itemTokensSet, boolean esAgrupadoOInsumo) {
            this.item = item;
            this.resItem = resItem;
            this.candsDelDia = candsDelDia;
            this.itemPairs = itemPairs;
            this.cp = cp;
            this.nCode = nCode;
            this.nCodePrestador = nCodePrestador;
            this.equivCodes = equivCodes != null ? equivCodes : Collections.emptySet();
            this.debAmt = debAmt;
            this.facAmt = facAmt;
            this.pNorm = pNorm;
            this.itemTokensLista = itemTokensLista;
            this.pNormCanonica = pNormCanonica;
            this.itemTokensSet = itemTokensSet;
            this.esAgrupadoOInsumo = esAgrupadoOInsumo;
        }
    }

    public ResumenConciliacionDebitosDTO procesarArchivo(MultipartFile file, Long idCabeceraOpcional) throws Exception {
        long tInicio = System.currentTimeMillis();
        byte[] bytes = file.getBytes();
        String nombreArchivo = file.getOriginalFilename();

        // 0. Lookup breve de cabecera (solo si vino por parámetro) sin retener conexión durante el parseo
        Cabecera cabeceraInicial = null;
        String codigoCoberturaHint = null;
        if (idCabeceraOpcional != null) {
            cabeceraInicial = executeReadOnly(() -> cabeceraRepository.findById(idCabeceraOpcional).orElse(null));
            if (cabeceraInicial != null && cabeceraInicial.getCodigoCobertura() != null) {
                codigoCoberturaHint = cabeceraInicial.getCodigoCobertura();
            }
        }

        // 1. Parseo del archivo SIN mantener ninguna transacción / conexión HikariCP abierta
        DebitoFileParser parser = parserFactory.obtenerParser(nombreArchivo, bytes, codigoCoberturaHint);
        DebitoDocumentoExtraidoDTO doc = parser.parsear(nombreArchivo, new ByteArrayInputStream(bytes));
        long tParseo = System.currentTimeMillis();
        log.info("[Conciliacion] Archivo: {} -> Parser: {}, TotalDeb: {}, Items: {} ({} ms)",
            nombreArchivo, parser.getClass().getSimpleName(), doc.getTotalDebitadoArchivo(), doc.getItems().size(), (tParseo - tInicio));

        // 2. Carga rápida en una única transacción readOnly corta (cabecera + prestaciones + equivalencias de motivos)
        final Cabecera cabParam = cabeceraInicial;
        DatosBaseConciliacion datosBase = executeReadOnly(() -> cargarDatosBase(cabParam, doc));
        Cabecera cabecera = datosBase.cabecera;
        List<AmbLiquidado> ambs = datosBase.ambs;
        Map<String, String> motivosMap = datosBase.motivosMap;
        Map<String, String> codigosDebitoMap = datosBase.codigosDebitoMap;
        Map<String, String> codigosRefacturaMap = datosBase.codigosRefacturaMap;
        EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura equivCodigos = datosBase.equivCodigos;
        Map<Integer, String> motivoBloqueoPorPrestacion = datosBase.motivoBloqueoPorPrestacion;
        boolean esFacturaInternados = (cabecera != null && "Internados".equalsIgnoreCase(cabecera.getTiporegistro()))
                || ambs.stream().anyMatch(a -> a != null && "Internados".equalsIgnoreCase(a.getTiporegistro()));

        // Filtrar únicamente ítems efectivamente debitados (debitado > 0); las filas aprobadas sin débito no se matchean ni muestran en el modal
        List<DebitoItemExtraidoDTO> itemsDebitados = doc.getItems().stream()
                .filter(it -> it != null && it.getDebitado() != null && it.getDebitado().compareTo(BigDecimal.ZERO) > 0)
                .toList();
        int itemsNoDebitadosOmitidos = doc.getItems().size() - itemsDebitados.size();
        if (itemsNoDebitadosOmitidos > 0) {
            log.info("[Conciliacion] Omitidos {} ítems sin débito (debitado <= 0). Quedan {} ítems debitados para conciliar.",
                itemsNoDebitadosOmitidos, itemsDebitados.size());
        }

        ResumenConciliacionDebitosDTO resumen = new ResumenConciliacionDebitosDTO();
        resumen.setNombreArchivo(nombreArchivo);
        resumen.setCodigoCobertura(cabecera != null && cabecera.getCodigoCobertura() != null ? cabecera.getCodigoCobertura() : doc.getCodigoCoberturaDetectada());
        resumen.setNombreCobertura(cabecera != null && cabecera.getCobertura() != null ? cabecera.getCobertura() : doc.getNombreCoberturaDetectada());
        resumen.setTotalFilasArchivo(itemsDebitados.size());
        resumen.setCantidadSinDebitoOmitidas(itemsNoDebitadosOmitidos);
        resumen.setTotalDebitadoArchivo(doc.getTotalDebitadoArchivo());
        resumen.setOrigenTabular(doc.isOrigenTabular());
        resumen.setColumnasFaltantesObligatorias(doc.getColumnasFaltantesObligatorias());
        resumen.setColumnasFaltantesOpcionales(doc.getColumnasFaltantesOpcionales());
        resumen.setErroresFilas(doc.getErroresFilas());
        resumen.setAvisosFilas(doc.getAvisosFilas());
        if (doc.isEsPlantillaUnificada()) {
            resumen.setColumnasFaltantesArchivo(new ArrayList<>(doc.getColumnasFaltantesOpcionales()));
        } else if (doc.isOrigenTabular()) {
            List<String> faltantes = new ArrayList<>();
            if (!doc.isColumnaMotivoDebitoDetectada()) faltantes.add("Motivo de Débito");
            if (!doc.isColumnaMotivoRefacturaDetectada()) faltantes.add("Motivo de Refactura");
            if (!doc.isColumnaComentarioRefacturaDetectada()) faltantes.add("Comentario Refactura");
            if (!doc.isColumnaImporteRefacturaDetectada()) faltantes.add("Importe Refactura");
            resumen.setColumnasFaltantesArchivo(faltantes);
            resumen.setColumnasFaltantesOpcionales(new ArrayList<>(faltantes));
        }

        if (cabecera != null) {
            resumen.setFacturaDetectada(String.format("%s %s %04d-%08d",
                cabecera.getTipo() != null ? cabecera.getTipo() : "FAC",
                cabecera.getLetra(),
                cabecera.getPtovta(),
                cabecera.getNumero()
            ));
        }

        BigDecimal sumaItemsExtraidos = itemsDebitados.stream()
                .map(DebitoItemExtraidoDTO::getDebitado)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        resumen.setSumaItemsExtraidos(sumaItemsExtraidos);
        if (doc.getTotalDeclaradoResumen() != null) {
            resumen.setTotalDeclaradoResumen(doc.getTotalDeclaradoResumen());
            resumen.setDiferenciaTotalArchivo(sumaItemsExtraidos.subtract(doc.getTotalDeclaradoResumen()).setScale(2, RoundingMode.HALF_UP));
        } else if (doc.getTotalDebitadoArchivo() != null) {
            resumen.setDiferenciaTotalArchivo(sumaItemsExtraidos.subtract(doc.getTotalDebitadoArchivo()).setScale(2, RoundingMode.HALF_UP));
        }
        aplicarValidacionComprobanteYCobertura(resumen, doc, cabecera);

        String sha256Archivo = calcularSha256Bytes(bytes);
        String sha256Contenido = calcularSha256Contenido(doc, itemsDebitados, sumaItemsExtraidos);
        resumen.setSha256Archivo(sha256Archivo);
        resumen.setSha256Contenido(sha256Contenido);

        evaluarBloqueoPorHuellaExistente(resumen, cabecera, sha256Archivo, sha256Contenido, sumaItemsExtraidos);
        if (Boolean.TRUE.equals(resumen.getBloqueadoPorNcVinculada())) {
            log.info("[Conciliacion] '{}' bloqueado tempranamente por huella coincidente con NC {}.",
                    nombreArchivo, resumen.getNcBloqueanteComprobante());
            return resumen;
        }

        log.info("[Conciliacion] Cabecera {}: {} prestaciones encontradas",
            cabecera != null ? cabecera.getId() : "NINGUNA", ambs.size());

        // 3b. Resolver el año exacto en ítems provenientes de archivos con fecha dd/MM sin año (ej. Swiss Medical CSV)
        resolverFechasSinAnio(itemsDebitados, cabecera, ambs);

        // 4. Indexar prestaciones de amb_liquidado (precalculando normalizaciones UNA sola vez)
        Map<String, List<AmbLiquidado>> byCarnetDateCode = new HashMap<>();
        Map<String, List<AmbLiquidado>> byCarnetSubDate = new HashMap<>();
        Map<String, List<AmbLiquidado>> byCarnetDate = new HashMap<>();
        Map<String, List<AmbLiquidado>> byDateCodeAmt = new HashMap<>();
        Map<String, List<AmbLiquidado>> byCarnetDateInsumos = new HashMap<>();
        Map<String, List<AmbLiquidado>> byPatientDateCode = new HashMap<>();
        Map<String, List<AmbLiquidado>> byPatientDateAmt = new HashMap<>();
        Map<String, List<AmbLiquidado>> byPatientDateInsumos = new HashMap<>();
        Map<String, List<AmbLiquidado>> byPatientDateAll = new HashMap<>();
        Map<String, List<AmbLiquidado>> byPatientAll = new HashMap<>();
        Map<String, List<AmbLiquidado>> byCarnetSubAll = new HashMap<>();
        Map<String, List<AmbLiquidado>> byCarnetBaseAll = new HashMap<>();

        List<AmbMeta> allAmbMetas = new ArrayList<>(ambs.size());
        Map<Integer, AmbMeta> metaById = new HashMap<>(Math.max(16, ambs.size() * 2));
        Map<String, List<AmbMeta>> byDateMeta = new HashMap<>();
        Map<String, List<AmbMeta>> byTokenMeta = new HashMap<>();
        Map<String, List<AmbMeta>> byPrefix4Meta = new HashMap<>();
        Map<String, List<AmbMeta>> byCodeMeta = new HashMap<>();

        for (AmbLiquidado amb : ambs) {
            List<CarnetPair> cPairs = normalizarCarnetMulti(amb.getCarnet());
            String rawCode = amb.getCodigo() != null ? amb.getCodigo().trim().toUpperCase().replace(".", "") : "";
            String nCode = normalizarCodigo(amb.getCodigo());
            String fStr = amb.getFecha() != null ? amb.getFecha().toString() : "";
            BigDecimal tot = amb.getTotal() != null ? amb.getTotal().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
            BigDecimal neto = amb.getTotalNeto() != null ? amb.getTotalNeto().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
            String pNorm = normalizarNombre(amb.getPaciente());
            List<String> tokensLista = obtenerTokensNombreLista(amb.getPaciente());
            String pNormCanonica = construirCanonicaDesdeTokens(tokensLista);
            Set<String> tokensSet = tokensLista.isEmpty() ? Collections.emptySet() : new HashSet<>(tokensLista);
            boolean esIns = esInsumoOMedicamento(amb);

            AmbMeta meta = new AmbMeta(amb, rawCode, nCode, fStr, tot, neto, pNorm, pNormCanonica, tokensSet, esIns);
            allAmbMetas.add(meta);
            if (amb.getId() != null) {
                metaById.put(amb.getId(), meta);
            }

            if (!fStr.isEmpty()) {
                byDateMeta.computeIfAbsent(fStr, k -> new ArrayList<>()).add(meta);
            }
            if (!nCode.isEmpty()) {
                byCodeMeta.computeIfAbsent(nCode, k -> new ArrayList<>()).add(meta);
            }
            if (!tokensSet.isEmpty()) {
                Set<String> prefixesVistos = new HashSet<>();
                for (String tok : tokensSet) {
                    if (tok.length() >= 2) {
                        byTokenMeta.computeIfAbsent(tok, k -> new ArrayList<>()).add(meta);
                    }
                    if (tok.length() >= 4) {
                        String pref = tok.substring(0, 4);
                        if (prefixesVistos.add(pref)) {
                            byPrefix4Meta.computeIfAbsent(pref, k -> new ArrayList<>()).add(meta);
                        }
                    }
                }
            }

            for (CarnetPair cp : cPairs) {
                String kFull = cp.base + "|" + cp.sub + "|" + fStr + "|" + nCode;
                byCarnetDateCode.computeIfAbsent(kFull, k -> new ArrayList<>()).add(amb);

                if (cp.base != null && !cp.base.isBlank()) {
                    String kCarnetSubDate = cp.base + "|" + cp.sub + "|" + fStr;
                    byCarnetSubDate.computeIfAbsent(kCarnetSubDate, k -> new ArrayList<>()).add(amb);

                    String kCarnetSub = cp.base + "|" + cp.sub;
                    byCarnetSubAll.computeIfAbsent(kCarnetSub, k -> new ArrayList<>()).add(amb);

                    byCarnetBaseAll.computeIfAbsent(cp.base, k -> new ArrayList<>()).add(amb);
                }

                String kCarnetDate = cp.base + "|" + fStr;
                byCarnetDate.computeIfAbsent(kCarnetDate, k -> new ArrayList<>()).add(amb);

                if (esIns) {
                    byCarnetDateInsumos.computeIfAbsent(kCarnetDate, k -> new ArrayList<>()).add(amb);
                }
            }

            String kDCA = fStr + "|" + nCode + "|" + tot;
            byDateCodeAmt.computeIfAbsent(kDCA, k -> new ArrayList<>()).add(amb);
            if (neto.compareTo(BigDecimal.ZERO) > 0 && neto.compareTo(tot) != 0) {
                String kDCANeto = fStr + "|" + nCode + "|" + neto;
                byDateCodeAmt.computeIfAbsent(kDCANeto, k -> new ArrayList<>()).add(amb);
            }

            Set<String> clavesPaciente = new LinkedHashSet<>();
            if (!pNormCanonica.isEmpty()) clavesPaciente.add(pNormCanonica);
            if (!pNorm.isEmpty()) clavesPaciente.add(pNorm);

            for (String clavePac : clavesPaciente) {
                byPatientAll.computeIfAbsent(clavePac, k -> new ArrayList<>()).add(amb);

                String kPDate = clavePac + "|" + fStr;
                byPatientDateAll.computeIfAbsent(kPDate, k -> new ArrayList<>()).add(amb);

                String kPDC = clavePac + "|" + fStr + "|" + nCode;
                byPatientDateCode.computeIfAbsent(kPDC, k -> new ArrayList<>()).add(amb);

                String kPDA = clavePac + "|" + fStr + "|" + tot;
                byPatientDateAmt.computeIfAbsent(kPDA, k -> new ArrayList<>()).add(amb);

                if (esIns) {
                    byPatientDateInsumos.computeIfAbsent(kPDate, k -> new ArrayList<>()).add(amb);
                }
            }
        }

        Set<Integer> ambsAsignados = new HashSet<>();
        int cantMatcheadas = 0;
        BigDecimal montoMatcheado = BigDecimal.ZERO;
        int cantPendientes = 0;
        BigDecimal montoPendiente = BigDecimal.ZERO;
        List<PendienteOtraFactura> pendientesOtrasFacturas = new ArrayList<>();
        List<PendienteReevaluacion> pendientesPasada1 = new ArrayList<>();

        int tempIdSeq = 1;
        int cantCodigosDebitoInvalidos = 0;
        int cantCodigosRefacturaInvalidos = 0;
        String ultimoMotivoHomologado = null;
        String ultimoMotivoOriginalEfectivo = null;
        boolean esOrigenTabular = doc.isOrigenTabular();

        for (DebitoItemExtraidoDTO item : itemsDebitados) {
            DebitoConciliadoItemDTO resItem = new DebitoConciliadoItemDTO();
            resItem.setIdTemporal("ITEM-" + (tempIdSeq++));
            resItem.setSocio(item.getSocio());
            resItem.setPaciente(item.getPaciente());
            resItem.setPlan(item.getPlan());
            resItem.setCantidad(item.getCantidad());
            resItem.setFilaOrigen(item.getFilaOrigen());
            resItem.setFecha(item.getFecha());
            resItem.setCodigo(item.getCodigo());
            resItem.setDescripcion(item.getDescripcion());
            resItem.setDescripcionArchivo(item.getDescripcion());
            resItem.setMedico(item.getMedico());
            resItem.setFacturado(item.getFacturado());
            resItem.setFacturadoArchivo(item.getFacturado());
            resItem.setDebitado(item.getDebitado());
            resItem.setMotivoOriginal(item.getMotivoCompleto());
            resItem.setComentarios(item.getObservaciones());
            resItem.setComentarioRefactura(item.getComentarioRefactura() != null ? item.getComentarioRefactura().trim() : null);
            resItem.setImporteRefactura(item.getImporteRefactura());

            String rawRef = item.getMotivoRefacturaTexto() != null ? item.getMotivoRefacturaTexto().trim() : null;
            resItem.setMotivoRefacturaOriginal(rawRef);

            if (esOrigenTabular) {
                // En archivos Excel/CSV: resolución estricta por código explícito en la columna estandarizada 'Motivo de Débito'
                String motivoFinanciadorOriginal = item.getMotivoCompleto();
                if (doc.isColumnaMotivoDebitoDetectada()) {
                    String rawCodOp = item.getMotivoDebitoCodigoOperador() != null
                            ? item.getMotivoDebitoCodigoOperador().trim()
                            : null;
                    if (rawCodOp != null && !rawCodOp.isEmpty()) {
                        String norm = CatalogoMotivoService.normalizarCodigoMotivo(rawCodOp);
                        if (codigosDebitoMap.containsKey(norm)) {
                            resItem.setMotivoHomologado(codigosDebitoMap.get(norm));
                            resItem.setMotivoCodigoInvalido(false);
                            resItem.setMotivoOriginal(
                                    (motivoFinanciadorOriginal != null && !motivoFinanciadorOriginal.isBlank()
                                            && !motivoFinanciadorOriginal.trim().equals(rawCodOp))
                                            ? motivoFinanciadorOriginal.trim()
                                            : rawCodOp);
                        } else {
                            resItem.setMotivoHomologado(null);
                            resItem.setMotivoCodigoInvalido(true);
                            String detalleErr = "Código de motivo de débito inválido: '" + rawCodOp + "'";
                            if (motivoFinanciadorOriginal != null && !motivoFinanciadorOriginal.isBlank()
                                    && !motivoFinanciadorOriginal.trim().equals(rawCodOp)) {
                                detalleErr += " — Motivo original en archivo: " + motivoFinanciadorOriginal.trim();
                            }
                            resItem.setMotivoErrorDetalle(detalleErr);
                            resItem.setMotivoOriginal(rawCodOp);
                            cantCodigosDebitoInvalidos++;
                        }
                    } else {
                        resItem.setMotivoHomologado(null);
                        resItem.setMotivoCodigoInvalido(false);
                        resItem.setMotivoOriginal(motivoFinanciadorOriginal);
                    }
                } else {
                    // Sin columna 'Motivo de Débito' en el Excel/CSV: queda vacío (Sin Motivo) sin interpretar texto del financiador como código
                    resItem.setMotivoHomologado(null);
                    resItem.setMotivoCodigoInvalido(false);
                    resItem.setMotivoOriginal(motivoFinanciadorOriginal);
                }

                // Motivo de Refactura (siempre código explícito -> texto oficial; vacío si inválido)
                if (rawRef != null && !rawRef.isEmpty()) {
                    String normRef = CatalogoMotivoService.normalizarCodigoMotivo(rawRef);
                    if (codigosRefacturaMap.containsKey(normRef)) {
                        resItem.setMotivoRefacturaHomologado(codigosRefacturaMap.get(normRef));
                        resItem.setMotivoRefacturaCodigoInvalido(false);
                    } else {
                        resItem.setMotivoRefacturaHomologado(null);
                        resItem.setMotivoRefacturaCodigoInvalido(true);
                        resItem.setMotivoRefacturaErrorDetalle("Código de motivo de refactura inválido: '" + rawRef + "'");
                        cantCodigosRefacturaInvalidos++;
                    }
                }
            } else {
                // Para PDFs / reportes no tabulares: resolver motivo homologado con herencia referencial, equivalencias y heurística
                String motOriginal = item.getMotivoCompleto();
                String obs = item.getObservaciones();
                String textoParaReferencia = (motOriginal != null && !motOriginal.isBlank()) ? motOriginal : obs;

                boolean esRefPura = esReferenciaMotivoAnteriorPura(textoParaReferencia);
                boolean esRefConDetalle = !esRefPura && (
                        esReferenciaMotivoAnterior(textoParaReferencia) ||
                        esReferenciaMotivoAnteriorPura(item.getMotivoTexto())
                );

                String homologado = null;
                boolean heredadoDeAnterior = false;

                if (esRefPura) {
                    homologado = ultimoMotivoHomologado;
                    heredadoDeAnterior = true;
                } else {
                    String motOriginalNorm = (motOriginal != null && !motOriginal.isBlank()) ? motOriginal.trim().toUpperCase() : null;
                    if (motOriginalNorm != null && !esRefConDetalle && motivosMap.containsKey(motOriginalNorm)) {
                        homologado = motivosMap.get(motOriginalNorm);
                    } else {
                        homologado = homologarHeuristico(motOriginal, obs);
                    }

                    if (homologado == null && esRefConDetalle) {
                        homologado = ultimoMotivoHomologado;
                        heredadoDeAnterior = true;
                    }
                }

                if (("Diferencia de aranceles".equals(homologado) || homologado == null) &&
                    ((obs != null && obs.toUpperCase().contains("NOGRAV")) ||
                     (contieneReferenciaIva(motOriginal) && !esMencionIvaSecundariaPremedic(motOriginal, obs)) ||
                     (motOriginal != null && motOriginal.contains("81254")))) {
                    homologado = "Iva mal facturado";
                    heredadoDeAnterior = false;
                }

                if (heredadoDeAnterior && ultimoMotivoOriginalEfectivo != null && !ultimoMotivoOriginalEfectivo.isBlank()) {
                    String baseOrig = (motOriginal != null && !motOriginal.isBlank())
                            ? motOriginal.trim()
                            : (textoParaReferencia != null ? textoParaReferencia.trim() : "");
                    if (!baseOrig.isEmpty()) {
                        resItem.setMotivoOriginal(baseOrig + " (heredado de: " + ultimoMotivoOriginalEfectivo + ")");
                    }
                }

                resItem.setMotivoHomologado(homologado);

                if (!heredadoDeAnterior) {
                    ultimoMotivoHomologado = homologado;
                    ultimoMotivoOriginalEfectivo = (motOriginal != null && !motOriginal.isBlank())
                            ? motOriginal.trim()
                            : (obs != null && !obs.isBlank() ? obs.trim() : null);
                }
            }

            List<CarnetPair> itemPairs = normalizarCarnetMulti(item.getSocio());
            CarnetPair cp = itemPairs.isEmpty() ? new CarnetPair("", "0") : itemPairs.get(0);
            String nCode = normalizarCodigo(item.getCodigo());
            String nCodePrestador = normalizarCodigo(item.getCodigoPrestador());
            Set<String> equivCodes = obtenerCodigosEquivalentes(equivCodigos, nCode, nCodePrestador);
            String fStr = item.getFecha() != null ? item.getFecha().toString() : "";
            BigDecimal debAmt = item.getDebitado() != null ? item.getDebitado().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
            BigDecimal facAmt = item.getFacturado() != null ? item.getFacturado().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
            String pNorm = normalizarNombre(item.getPaciente());
            List<String> itemTokensLista = obtenerTokensNombreLista(item.getPaciente());
            String pNormCanonica = construirCanonicaDesdeTokens(itemTokensLista);
            Set<String> itemTokensSet = itemTokensLista.isEmpty() ? Collections.emptySet() : new HashSet<>(itemTokensLista);

            // Candidatos de este paciente en la misma fecha (deduplicación O(1), aislando integrantes de grupo familiar)
            List<AmbLiquidado> candsDelDia = new ArrayList<>();
            Set<Integer> candsDelDiaIds = new HashSet<>();
            if (!pNormCanonica.isEmpty() && byPatientDateAll.containsKey(pNormCanonica + "|" + fStr)) {
                for (AmbLiquidado amb : byPatientDateAll.get(pNormCanonica + "|" + fStr)) {
                    if (candsDelDiaIds.add(amb.getId())) {
                        candsDelDia.add(amb);
                    }
                }
            }
            if (!pNorm.isEmpty() && !pNorm.equals(pNormCanonica) && byPatientDateAll.containsKey(pNorm + "|" + fStr)) {
                for (AmbLiquidado amb : byPatientDateAll.get(pNorm + "|" + fStr)) {
                    if (candsDelDiaIds.add(amb.getId())) {
                        candsDelDia.add(amb);
                    }
                }
            }
            // Priorizar carnet completo con sub-miembro (cp.base|cp.sub|fecha) para no mezclar familiares del mismo día
            for (CarnetPair pair : itemPairs) {
                if (pair.base != null && !pair.base.isBlank()) {
                    String kCarnetSubDate = pair.base + "|" + pair.sub + "|" + fStr;
                    List<AmbLiquidado> delSub = byCarnetSubDate.get(kCarnetSubDate);
                    if (delSub != null) {
                        for (AmbLiquidado amb : delSub) {
                            if (candsDelDiaIds.add(amb.getId())) {
                                candsDelDia.add(amb);
                            }
                        }
                    }
                }
            }
            // Fallback a base de carnet (sin sub-miembro) solo si no hubo match exacto por nombre ni sub-miembro,
            // validando compatibilidad de nombre para evitar cruzar integrantes distintos del grupo familiar
            if (candsDelDia.isEmpty()) {
                for (CarnetPair pair : itemPairs) {
                    String kCarnetDate = pair.base + "|" + fStr;
                    List<AmbLiquidado> porBase = byCarnetDate.get(kCarnetDate);
                    if (porBase == null || porBase.isEmpty()) {
                        continue;
                    }
                    if (pNorm.isEmpty()) {
                        for (AmbLiquidado amb : porBase) {
                            if (candsDelDiaIds.add(amb.getId())) {
                                candsDelDia.add(amb);
                            }
                        }
                    } else {
                        List<AmbLiquidado> compatibles = new ArrayList<>();
                        Set<String> pacientesDistintosBase = new HashSet<>();
                        for (AmbLiquidado amb : porBase) {
                            AmbMeta meta = amb.getId() != null ? metaById.get(amb.getId()) : null;
                            if (meta != null && !meta.normCanonica.isEmpty()) {
                                pacientesDistintosBase.add(meta.normCanonica);
                            }
                            if (amb.getPaciente() == null || amb.getPaciente().isBlank()
                                    || (meta != null && sonNombresEquivalentesMeta(pNorm, pNormCanonica, itemTokensSet, meta))) {
                                compatibles.add(amb);
                            }
                        }
                        if (compatibles.isEmpty() && pacientesDistintosBase.size() == 1) {
                            // Un único paciente bajo esa base de carnet en el día: aceptar si comparte token significativo (ej. nombre abreviado)
                            for (AmbLiquidado amb : porBase) {
                                if (compartenAlgunTokenSignificativo(item.getPaciente(), amb.getPaciente())) {
                                    compatibles.add(amb);
                                }
                            }
                        }
                        for (AmbLiquidado amb : compatibles) {
                            if (candsDelDiaIds.add(amb.getId())) {
                                candsDelDia.add(amb);
                            }
                        }
                    }
                }
            }
            if (candsDelDia.isEmpty() && !pNorm.isEmpty() && !fStr.isEmpty()) {
                // Coincidencia flexible de nombre (invertido, subconjunto de tokens o truncamiento) en la misma fecha
                for (AmbMeta meta : byDateMeta.getOrDefault(fStr, Collections.emptyList())) {
                    if (sonNombresEquivalentesMeta(pNorm, pNormCanonica, itemTokensSet, meta) && candsDelDiaIds.add(meta.id)) {
                        candsDelDia.add(meta.amb);
                    }
                }
            }

            // PRIORIDAD PREVIA AL CASO A: Si no es un capítulo agrupado genérico y el código del ítem coincide
            // directamente (o mediante equivalencia Opción B) con una prestación libre del paciente en el mismo día,
            // matchear 1 a 1 antes de Subset Sum.
            boolean esCapituloAgr = esCapituloAgrupado(item.getCodigo(), item.getDescripcion());
            if (!esCapituloAgr && (!nCode.isEmpty() || !nCodePrestador.isEmpty()) && !candsDelDia.isEmpty()) {
                String rawCodeItem = item.getCodigo() != null ? item.getCodigo().trim().toUpperCase().replace(".", "") : "";
                String rawCodePrestItem = item.getCodigoPrestador() != null ? item.getCodigoPrestador().trim().toUpperCase().replace(".", "") : "";

                // 1) Coincidencia exacta de código completo (distingue marcas ej. MAAGJL SMD vs MAAGJL WBS)
                List<AmbLiquidado> candsCodExacto = candsDelDia.stream()
                        .filter(c -> !ambsAsignados.contains(c.getId()))
                        .filter(c -> {
                            String rawAmb = c.getCodigo() != null ? c.getCodigo().trim().toUpperCase().replace(".", "") : "";
                            return (!rawCodeItem.isEmpty() && rawAmb.equals(rawCodeItem)) ||
                                   (!rawCodePrestItem.isEmpty() && rawAmb.equals(rawCodePrestItem));
                        })
                        .toList();

                // 2) Coincidencia por código normalizado si no hubo exacta literal
                if (candsCodExacto.isEmpty()) {
                    candsCodExacto = candsDelDia.stream()
                            .filter(c -> !ambsAsignados.contains(c.getId()))
                            .filter(c -> {
                                String codNorm = normalizarCodigo(c.getCodigo());
                                return (!nCode.isEmpty() && codNorm.equalsIgnoreCase(nCode)) ||
                                       (!nCodePrestador.isEmpty() && codNorm.equalsIgnoreCase(nCodePrestador));
                            })
                            .toList();
                }

                candsCodExacto = filtrarPriorizandoConValor(candsCodExacto);

                AmbLiquidado matchDirectoCod = null;
                BigDecimal refAmtDir = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                if (candsCodExacto.size() == 1) {
                    matchDirectoCod = candsCodExacto.get(0);
                } else if (candsCodExacto.size() > 1) {
                    if (refAmtDir.compareTo(BigDecimal.ZERO) > 0) {
                        List<AmbLiquidado> desempatados = candsCodExacto.stream()
                                .filter(c -> coincideImporteAmb(c, refAmtDir, TOL_005))
                                .toList();
                        if (!desempatados.isEmpty()) {
                            matchDirectoCod = elegirPorCantidadOPrimero(desempatados, item.getCantidad());
                        }
                    }
                    if (matchDirectoCod == null && item.getCantidad() != null) {
                        List<AmbLiquidado> porCant = filtrarPorCantidad(candsCodExacto, item.getCantidad());
                        if (porCant.size() == 1) {
                            matchDirectoCod = porCant.get(0);
                        }
                    }
                } else if (!equivCodes.isEmpty()) {
                    // 3) Coincidencia por tabla local de equivalencias de códigos (Opción B: Gestión + Manuales)
                    List<AmbLiquidado> candsCodEquiv = candsDelDia.stream()
                            .filter(c -> !ambsAsignados.contains(c.getId()))
                            .filter(c -> equivCodes.contains(normalizarCodigo(c.getCodigo())))
                            .toList();
                    candsCodEquiv = filtrarPriorizandoConValor(candsCodEquiv);
                    matchDirectoCod = seleccionarCandidataEquivalente(
                            candsCodEquiv, item, nCode, nCodePrestador, refAmtDir, equivCodigos, metaById);
                }

                if (matchDirectoCod != null) {
                    resItem.setEstado("MATCH_EXACTO");
                    resItem.setIdAmbLiquidado(matchDirectoCod.getId());
                    resItem.setDescripcion(matchDirectoCod.getDescripcion());
                    if (resItem.getPaciente() == null || resItem.getPaciente().isBlank()) {
                        resItem.setPaciente(matchDirectoCod.getPaciente());
                    }
                    if (resItem.getFacturado() == null || resItem.getFacturado().compareTo(BigDecimal.ZERO) == 0) {
                        resItem.setFacturado(matchDirectoCod.getTotal());
                    }
                    ambsAsignados.add(matchDirectoCod.getId());
                    cantMatcheadas++;
                    montoMatcheado = montoMatcheado.add(debAmt);
                    resumen.getItems().add(resItem);
                    continue;
                }
            }

            // CASO A: Es un débito agrupado de Medicamento o Descartable (ej: 680000, 600000) o insumo
            boolean esAgrupadoOInsumo = esCapituloAgr ||
                                       esInsumoOMedicamento(item.getCodigo(), item.getDescripcion());

            if (esAgrupadoOInsumo) {
                List<AmbLiquidado> insumosLibres = candsDelDia.stream()
                        .filter(c -> !ambsAsignados.contains(c.getId()) && esInsumoOMedicamento(c))
                        .toList();

                // 1. Intento Match Exacto Individual 1 a 1 por Importe Facturado (ej: Curinflam $2007.53) o Debitado
                BigDecimal refAmtA = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                AmbLiquidado matchInsumo1a1 = null;
                if (refAmtA.compareTo(BigDecimal.ZERO) > 0 && !insumosLibres.isEmpty()) {
                    List<AmbLiquidado> match1a1 = insumosLibres.stream()
                            .filter(c -> coincideImporteAmb(c, refAmtA, TOL_005))
                            .toList();
                    if (match1a1.size() == 1) {
                        matchInsumo1a1 = match1a1.get(0);
                    } else if (match1a1.size() > 1) {
                        String descYObs = (item.getDescripcion() != null ? item.getDescripcion() : "") + " " +
                                          (item.getObservaciones() != null ? item.getObservaciones() : "");
                        matchInsumo1a1 = seleccionarUnicoPorDescripcion(descYObs, match1a1);
                    }
                }

                // 1b. Intento Match Individual por nombre de medicamento/insumo citado en Observaciones
                // (ej. Swiss Medical ITEMS OBSERVADOS: "Se reconoce 1/3 Salbuden. Se debita el resto por exceso")
                if (matchInsumo1a1 == null && !insumosLibres.isEmpty()
                        && item.getObservaciones() != null && !item.getObservaciones().isBlank()) {
                    matchInsumo1a1 = buscarInsumoUnicoPorObservacion(item.getObservaciones(), debAmt, insumosLibres);
                }

                if (matchInsumo1a1 != null) {
                    resItem.setEstado("MATCH_EXACTO");
                    resItem.setIdAmbLiquidado(matchInsumo1a1.getId());
                    resItem.setDescripcion(matchInsumo1a1.getDescripcion());
                    if (resItem.getPaciente() == null || resItem.getPaciente().isBlank()) {
                        resItem.setPaciente(matchInsumo1a1.getPaciente());
                    }
                    if (resItem.getFacturado() == null || resItem.getFacturado().compareTo(BigDecimal.ZERO) == 0) {
                        resItem.setFacturado(matchInsumo1a1.getTotal());
                    }
                    ambsAsignados.add(matchInsumo1a1.getId());
                    cantMatcheadas++;
                    montoMatcheado = montoMatcheado.add(debAmt);
                    resumen.getItems().add(resItem);
                    continue;
                }

                // 2. Intento Match Agrupado por Combinación Exacta (Subset Sum por Total o Total Neto)
                BigDecimal refAmtSubset = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                if (!insumosLibres.isEmpty() && refAmtSubset.compareTo(BigDecimal.ZERO) > 0 && debAmt.compareTo(BigDecimal.ZERO) > 0) {
                    SubsetMatch subsetMatch = buscarSubconjuntoTotalONeto(insumosLibres, refAmtSubset, BigDecimal.valueOf(0.50));
                    if (subsetMatch == null && esCapituloSoloMedicamentos(item.getCodigo(), item.getDescripcion())
                            && refAmtSubset.compareTo(BigDecimal.valueOf(1000)) >= 0) {
                        List<AmbLiquidado> medsLibres = insumosLibres.stream()
                                .filter(this::esMedicamentoPuro)
                                .toList();
                        if (!medsLibres.isEmpty()) {
                            BigDecimal tolMeds = refAmtSubset.multiply(new BigDecimal("0.0005"))
                                    .min(BigDecimal.valueOf(5.00))
                                    .max(BigDecimal.valueOf(0.50));
                            subsetMatch = buscarSubconjuntoTotalONeto(medsLibres, refAmtSubset, tolMeds);
                        }
                    }
                    if (subsetMatch != null && !subsetMatch.items.isEmpty()) {
                        aplicarMatchProrrateoSubset(resItem, item, subsetMatch, debAmt, refAmtSubset, ambsAsignados);
                        cantMatcheadas++;
                        montoMatcheado = montoMatcheado.add(debAmt);
                        resumen.getItems().add(resItem);
                        continue;
                    }
                }

                // 3. Fallback agrupado proporcional si no hubo combinación exacta
                if (esCapituloAgrupado(item.getCodigo(), item.getDescripcion()) &&
                    esDescripcionGenericaCapitulo(item.getDescripcion()) &&
                    !insumosLibres.isEmpty() && debAmt.compareTo(BigDecimal.ZERO) > 0) {
                    List<AmbLiquidado> poolProrrateo = insumosLibres;
                    if (esCapituloSoloMedicamentos(item.getCodigo(), item.getDescripcion())) {
                        List<AmbLiquidado> medsLibres = insumosLibres.stream()
                                .filter(this::esMedicamentoPuro)
                                .toList();
                        if (!medsLibres.isEmpty()) {
                            poolProrrateo = medsLibres;
                        }
                    }
                    poolProrrateo = filtrarPriorizandoConValor(poolProrrateo);
                    BigDecimal sumInsumos = poolProrrateo.stream()
                            .map(c -> c.getTotal() != null ? c.getTotal() : BigDecimal.ZERO)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    // En internados, si los insumos del día informado no alcanzan a cubrir el débito,
                    // diferir a Pasada 2 para buscar una combinación exacta en otra fecha de la internación.
                    boolean diferirAInternacion = esFacturaInternados
                            && sumInsumos.add(BigDecimal.valueOf(0.50)).compareTo(debAmt) < 0;
                    if (!diferirAInternacion) {
                        resItem.setEstado("MATCH_PRORRATEO");
                        resItem.setIdAmbLiquidado(poolProrrateo.get(0).getId());
                        resItem.setPrestacionEnglobante(item.getCodigo() != null && !"-".equals(item.getCodigo().trim())
                                ? item.getCodigo()
                                : item.getDescripcion());

                        if (sumInsumos.compareTo(BigDecimal.ZERO) > 0) {
                            BigDecimal acumulado = BigDecimal.ZERO;
                            List<DebitoConciliadoItemDTO.ProrrateoItemDTO> pItems = new ArrayList<>();
                            List<BigDecimal> pesosRef = new ArrayList<>(poolProrrateo.size());
                            for (int i = 0; i < poolProrrateo.size(); i++) {
                                AmbLiquidado c = poolProrrateo.get(i);
                                BigDecimal cTot = c.getTotal() != null ? c.getTotal() : BigDecimal.ZERO;
                                pesosRef.add(cTot);
                                BigDecimal parteDebito;
                                if (i == poolProrrateo.size() - 1) {
                                    parteDebito = debAmt.subtract(acumulado).setScale(2, RoundingMode.HALF_UP);
                                } else {
                                    parteDebito = debAmt.multiply(cTot).divide(sumInsumos, 2, RoundingMode.HALF_UP);
                                    acumulado = acumulado.add(parteDebito);
                                }
                                pItems.add(new DebitoConciliadoItemDTO.ProrrateoItemDTO(
                                    c.getId(),
                                    parteDebito,
                                    cTot,
                                    c.getCodigo(),
                                    c.getDescripcion()
                                ));
                                ambsAsignados.add(c.getId());
                            }
                            aplicarProrrateoImporteRefactura(pItems, pesosRef, sumInsumos, item.getImporteRefactura());
                            resItem.setProrrateoItems(pItems);
                        }

                        cantMatcheadas++;
                        montoMatcheado = montoMatcheado.add(debAmt);
                        resumen.getItems().add(resItem);
                        continue;
                    }
                }
            }

            // CASO B: Cruce jerárquico directo
            AmbLiquidado matchEncontrado = null;

            // 1. Coincidencia por código de prestación (código Sancor, Prestador o equivalencia Opción B) en el mismo día
            List<AmbLiquidado> candsCod = candsDelDia.stream()
                    .filter(c -> !ambsAsignados.contains(c.getId()))
                    .filter(c -> {
                        String codNorm = normalizarCodigo(c.getCodigo());
                        return (!nCode.isEmpty() && codNorm.equalsIgnoreCase(nCode)) ||
                               (!nCodePrestador.isEmpty() && codNorm.equalsIgnoreCase(nCodePrestador));
                    })
                    .toList();
            boolean candsCodEsEquivalencia = false;
            if (candsCod.isEmpty() && !equivCodes.isEmpty()) {
                candsCod = candsDelDia.stream()
                        .filter(c -> !ambsAsignados.contains(c.getId()))
                        .filter(c -> equivCodes.contains(normalizarCodigo(c.getCodigo())))
                        .toList();
                candsCodEsEquivalencia = !candsCod.isEmpty();
            }
            candsCod = filtrarPriorizandoConValor(candsCod);

            if (candsCod.size() == 1) {
                matchEncontrado = candsCod.get(0);
            } else if (candsCod.size() > 1) {
                BigDecimal refAmtCod = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                if (candsCodEsEquivalencia) {
                    matchEncontrado = seleccionarCandidataEquivalente(
                            candsCod, item, nCode, nCodePrestador, refAmtCod, equivCodigos, metaById);
                } else if (refAmtCod.compareTo(BigDecimal.ZERO) > 0) {
                    List<AmbLiquidado> porImp = candsCod.stream()
                            .filter(c -> coincideImporteAmb(c, refAmtCod, TOL_005))
                            .toList();
                    if (!porImp.isEmpty()) {
                        matchEncontrado = elegirPorCantidadOPrimero(porImp, item.getCantidad());
                    }
                }

                // Si no coincide individual, verificar módulo quirúrgico multi-línea (ej: Walter Villanueva 130104)
                BigDecimal refAmtModulo = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                if (matchEncontrado == null && refAmtModulo.compareTo(BigDecimal.ZERO) > 0) {
                    BigDecimal sumCands = candsCod.stream()
                            .map(c -> c.getTotal() != null ? c.getTotal() : BigDecimal.ZERO)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    if (sumCands.subtract(refAmtModulo).abs().compareTo(BigDecimal.valueOf(1.00)) <= 0) {
                        resItem.setEstado("MATCH_PRORRATEO");
                        resItem.setIdAmbLiquidado(candsCod.get(0).getId());
                        resItem.setPrestacionEnglobante(item.getCodigo());

                        BigDecimal acumulado = BigDecimal.ZERO;
                        List<DebitoConciliadoItemDTO.ProrrateoItemDTO> pItems = new ArrayList<>();
                        List<BigDecimal> pesosRef = new ArrayList<>(candsCod.size());
                        for (int i = 0; i < candsCod.size(); i++) {
                            AmbLiquidado c = candsCod.get(i);
                            BigDecimal cTot = c.getTotal() != null ? c.getTotal() : BigDecimal.ZERO;
                            pesosRef.add(cTot);
                            BigDecimal parteDebito;
                            if (i == candsCod.size() - 1) {
                                parteDebito = debAmt.subtract(acumulado).setScale(2, RoundingMode.HALF_UP);
                            } else {
                                parteDebito = debAmt.multiply(cTot).divide(sumCands, 2, RoundingMode.HALF_UP);
                                acumulado = acumulado.add(parteDebito);
                            }
                            pItems.add(new DebitoConciliadoItemDTO.ProrrateoItemDTO(
                                c.getId(),
                                parteDebito,
                                cTot,
                                c.getCodigo(),
                                c.getDescripcion()
                            ));
                            ambsAsignados.add(c.getId());
                        }
                        aplicarProrrateoImporteRefactura(pItems, pesosRef, sumCands, item.getImporteRefactura());
                        resItem.setProrrateoItems(pItems);
                        cantMatcheadas++;
                        montoMatcheado = montoMatcheado.add(debAmt);
                        resumen.getItems().add(resItem);
                        continue;
                    }
                    if (!candsCodEsEquivalencia) {
                        if (item.getCantidad() != null) {
                            List<AmbLiquidado> porCant = filtrarPorCantidad(candsCod, item.getCantidad());
                            if (porCant.size() == 1) {
                                matchEncontrado = porCant.get(0);
                            }
                        }
                        if (matchEncontrado == null) {
                            resItem.setEstado("AMBIGUO");
                        }
                    } else {
                        long conMismoImporte = candsCod.stream()
                                .filter(c -> coincideImporteAmb(c, refAmtModulo, TOL_005))
                                .count();
                        if (conMismoImporte >= 2) {
                            resItem.setEstado("AMBIGUO");
                        }
                    }
                }
            }

            // 2. Coincidencia por Importe Facturado o Debitado en el mismo día (para códigos '-' o códigos internos de coberturas)
            BigDecimal refAmtB = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
            if (matchEncontrado == null && refAmtB.compareTo(BigDecimal.ZERO) > 0) {
                List<AmbLiquidado> candsMismoImporte = candsDelDia.stream()
                        .filter(c -> !ambsAsignados.contains(c.getId()))
                        .filter(c -> coincideImporteAmb(c, refAmtB, TOL_005))
                        .toList();
                if (candsMismoImporte.isEmpty() && facAmt.compareTo(BigDecimal.ZERO) > 0
                        && debAmt.compareTo(BigDecimal.ZERO) > 0 && debAmt.compareTo(facAmt) != 0) {
                    // Fallback para coberturas (ej. OSPIA) que repiten el total de la factura en Importe Facturado
                    candsMismoImporte = candsDelDia.stream()
                            .filter(c -> !ambsAsignados.contains(c.getId()))
                            .filter(c -> coincideImporteAmb(c, debAmt, TOL_005))
                            .toList();
                }
                if (candsMismoImporte.size() == 1) {
                    matchEncontrado = candsMismoImporte.get(0);
                }
            }

            // 3. Fallback por Nombre de Paciente (canónico o exacto) y Código (directo o equivalente) en el día
            // Resolución estricta: única libre (priorizando con valor), desempate por importe o duplicados idénticos
            if (matchEncontrado == null && (!pNormCanonica.isEmpty() || !pNorm.isEmpty())) {
                List<String> clavesPac = new ArrayList<>();
                if (!pNormCanonica.isEmpty()) clavesPac.add(pNormCanonica);
                if (!pNorm.isEmpty() && !pNorm.equals(pNormCanonica)) clavesPac.add(pNorm);

                BigDecimal refAmtPdc = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                outerPdc:
                for (String clavePac : clavesPac) {
                    List<String> codsDirectos = new ArrayList<>();
                    if (!nCode.isEmpty()) codsDirectos.add(nCode);
                    if (!nCodePrestador.isEmpty() && !nCodePrestador.equals(nCode)) {
                        codsDirectos.add(nCodePrestador);
                    }

                    for (String codB : codsDirectos) {
                        String kPDC = clavePac + "|" + fStr + "|" + codB;
                        List<AmbLiquidado> libresPDC = byPatientDateCode.getOrDefault(kPDC, Collections.emptyList()).stream()
                                .filter(c -> !ambsAsignados.contains(c.getId()))
                                .toList();
                        if (libresPDC.isEmpty()) {
                            continue;
                        }
                        libresPDC = filtrarPriorizandoConValor(libresPDC);
                        if (libresPDC.size() == 1) {
                            matchEncontrado = libresPDC.get(0);
                            break outerPdc;
                        }
                        if (refAmtPdc.compareTo(BigDecimal.ZERO) > 0) {
                            List<AmbLiquidado> desempatadosPdc = libresPDC.stream()
                                    .filter(c -> coincideImporteAmb(c, refAmtPdc, TOL_005))
                                    .toList();
                            if (!desempatadosPdc.isEmpty()) {
                                matchEncontrado = elegirPorCantidadOPrimero(desempatadosPdc, item.getCantidad());
                                break outerPdc;
                            }
                        }
                        if (item.getCantidad() != null) {
                            List<AmbLiquidado> porCantPdc = filtrarPorCantidad(libresPDC, item.getCantidad());
                            if (porCantPdc.size() == 1) {
                                matchEncontrado = porCantPdc.get(0);
                                break outerPdc;
                            }
                        }
                        if (sonTodosDuplicadosIdenticos(libresPDC, metaById)) {
                            matchEncontrado = libresPDC.get(0);
                            break outerPdc;
                        }
                    }

                    if (!equivCodes.isEmpty()) {
                        List<AmbLiquidado> candsPDCEquiv = new ArrayList<>();
                        Set<Integer> vistosPdc = new HashSet<>();
                        for (String codEq : equivCodes) {
                            String kPDC = clavePac + "|" + fStr + "|" + codEq;
                            for (AmbLiquidado c : byPatientDateCode.getOrDefault(kPDC, Collections.emptyList())) {
                                if (!ambsAsignados.contains(c.getId()) && vistosPdc.add(c.getId())) {
                                    candsPDCEquiv.add(c);
                                }
                            }
                        }
                        if (!candsPDCEquiv.isEmpty()) {
                            candsPDCEquiv = filtrarPriorizandoConValor(candsPDCEquiv);
                            matchEncontrado = seleccionarCandidataEquivalente(
                                    candsPDCEquiv, item, nCode, nCodePrestador, refAmtPdc, equivCodigos, metaById);
                            if (matchEncontrado != null) {
                                break outerPdc;
                            }
                        }
                    }
                }
            }

            // 4. Fallback unívoco por Fecha + Código (directo o equivalente) + Importe exacto (cuando falla carnet y nombre exacto)
            BigDecimal refAmtDCA = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
            if (matchEncontrado == null) {
                matchEncontrado = resolverMatchPorFechaCodigoImporte(
                        item, fStr, nCode, nCodePrestador, equivCodes, refAmtDCA, byDateCodeAmt, ambsAsignados);
            }

            if (matchEncontrado != null) {
                resItem.setEstado("MATCH_EXACTO");
                resItem.setIdAmbLiquidado(matchEncontrado.getId());
                resItem.setDescripcion(matchEncontrado.getDescripcion());
                if (resItem.getPaciente() == null || resItem.getPaciente().isBlank()) {
                    resItem.setPaciente(matchEncontrado.getPaciente());
                }
                if (resItem.getFacturado() == null || resItem.getFacturado().compareTo(BigDecimal.ZERO) == 0) {
                    resItem.setFacturado(matchEncontrado.getTotal());
                }
                ambsAsignados.add(matchEncontrado.getId());
                cantMatcheadas++;
                montoMatcheado = montoMatcheado.add(debAmt);
            } else {
                // Diferir resolución de pendientes hasta finalizar la pasada 1 para evitar dependencia del orden del archivo
                pendientesPasada1.add(new PendienteReevaluacion(
                    item, resItem, candsDelDia, itemPairs, cp, nCode, nCodePrestador, equivCodes,
                    debAmt, facAmt, pNorm, itemTokensLista, pNormCanonica, itemTokensSet, esAgrupadoOInsumo
                ));
            }

            resumen.getItems().add(resItem);
        }

        // 4b. Segunda pasada (independiente del orden del archivo):
        // Re-evaluar pendientes cuya ambigüedad por importe en el mismo día se resolvió luego de que
        // otras filas del mismo archivo matchearan exactamente por código.
        if (!pendientesPasada1.isEmpty()) {
            List<PendienteReevaluacion> sinResolver = new ArrayList<>(pendientesPasada1);
            boolean huboResolucion = true;
            while (huboResolucion && !sinResolver.isEmpty()) {
                huboResolucion = false;
                List<PendienteReevaluacion> siguienteRonda = new ArrayList<>();
                for (PendienteReevaluacion p : sinResolver) {
                    AmbLiquidado matchPasada2 = null;
                    if (!"AMBIGUO".equals(p.resItem.getEstado()) && !p.candsDelDia.isEmpty()) {
                        BigDecimal refAmt2 = p.facAmt.compareTo(BigDecimal.ZERO) > 0 ? p.facAmt : p.debAmt;
                        if (refAmt2.compareTo(BigDecimal.ZERO) > 0) {
                            if (p.esAgrupadoOInsumo) {
                                List<AmbLiquidado> insumos1a1 = p.candsDelDia.stream()
                                        .filter(c -> !ambsAsignados.contains(c.getId()) && esInsumoOMedicamento(c))
                                        .filter(c -> coincideImporteAmb(c, refAmt2, TOL_005))
                                        .toList();
                                if (insumos1a1.size() == 1) {
                                    matchPasada2 = insumos1a1.get(0);
                                } else if (insumos1a1.size() > 1) {
                                    String descYObs2 = (p.item.getDescripcion() != null ? p.item.getDescripcion() : "") + " " +
                                                       (p.item.getObservaciones() != null ? p.item.getObservaciones() : "");
                                    matchPasada2 = seleccionarUnicoPorDescripcion(descYObs2, insumos1a1);
                                }
                            }
                            if (matchPasada2 == null) {
                                List<AmbLiquidado> candsMismoImporte2 = p.candsDelDia.stream()
                                        .filter(c -> !ambsAsignados.contains(c.getId()))
                                        .filter(c -> coincideImporteAmb(c, refAmt2, TOL_005))
                                        .toList();
                                if (candsMismoImporte2.size() == 1) {
                                    matchPasada2 = candsMismoImporte2.get(0);
                                } else if (candsMismoImporte2.size() > 1) {
                                    matchPasada2 = seleccionarUnicoPorMarcadorClinico(p.item.getDescripcion(), candsMismoImporte2);
                                    if (matchPasada2 == null) {
                                        matchPasada2 = seleccionarUnicoPorDescripcionExclusiva(p.item.getDescripcion(), candsMismoImporte2);
                                    }
                                    if (matchPasada2 == null && sonTodosDuplicadosIdenticos(candsMismoImporte2, metaById)) {
                                        matchPasada2 = candsMismoImporte2.stream()
                                                .min(Comparator.comparing(c -> c.getId() != null ? c.getId() : Integer.MAX_VALUE))
                                                .orElse(candsMismoImporte2.get(0));
                                    }
                                }
                            }
                        }
                    }
                    if (matchPasada2 == null && !"AMBIGUO".equals(p.resItem.getEstado())) {
                        BigDecimal refAmt2 = p.facAmt.compareTo(BigDecimal.ZERO) > 0 ? p.facAmt : p.debAmt;
                        String fStr2 = p.item.getFecha() != null ? p.item.getFecha().toString() : "";
                        matchPasada2 = resolverMatchPorFechaCodigoImporte(
                                p.item, fStr2, p.nCode, p.nCodePrestador, p.equivCodes, refAmt2, byDateCodeAmt, ambsAsignados);
                    }
                    // Fallback seguro en Pasada 2 para grupo familiar (ej. recién nacido facturado bajo carnet de la madre):
                    // requiere misma base de carnet + fecha exacta + código (o equivalente) + importe exacto + médico efector coincidente y unicidad.
                    if (matchPasada2 == null && !"AMBIGUO".equals(p.resItem.getEstado()) && p.item.getFecha() != null) {
                        BigDecimal refAmtFam = p.facAmt.compareTo(BigDecimal.ZERO) > 0 ? p.facAmt : p.debAmt;
                        matchPasada2 = resolverMatchPorGrupoFamiliarYMedico(
                                p, refAmtFam, byCarnetDate, metaById, ambsAsignados, sinResolver);
                    }
                    // Fallback seguro en Pasada 2 para cruce de medianoche en guardia (±1 día en Ambulatorios):
                    // requiere mismo paciente/carnet, sin candidata con el mismo código en la fecha informada,
                    // coincidencia exacta de código (o equivalente) + importe exacto y unicidad sin competencia.
                    if (matchPasada2 == null && !esFacturaInternados && !"AMBIGUO".equals(p.resItem.getEstado())
                            && p.item.getFecha() != null) {
                        BigDecimal refAmt1d = p.facAmt.compareTo(BigDecimal.ZERO) > 0 ? p.facAmt : p.debAmt;
                        if (refAmt1d.compareTo(BigDecimal.ZERO) > 0) {
                            matchPasada2 = resolverMatchUnicoPorDesfaseUnDia(
                                    p, refAmt1d, byPatientAll, byCarnetSubAll, byCarnetBaseAll,
                                    byPrefix4Meta, byTokenMeta, allAmbMetas, metaById, ambsAsignados, sinResolver);
                        }
                    }
                    SubsetMatch subsetPasada2 = null;
                    // Tolerancia de fecha dentro del rango de internación (solo facturas de Internados)
                    if (matchPasada2 == null && esFacturaInternados && !"AMBIGUO".equals(p.resItem.getEstado())
                            && p.item.getFecha() != null) {
                        BigDecimal refAmtInt = p.facAmt.compareTo(BigDecimal.ZERO) > 0 ? p.facAmt : p.debAmt;
                        if (refAmtInt.compareTo(BigDecimal.ZERO) > 0) {
                            matchPasada2 = resolverMatchEnRangoInternacion(
                                    p, refAmtInt, byPatientAll, byCarnetSubAll, byCarnetBaseAll,
                                    byPrefix4Meta, byTokenMeta, allAmbMetas, metaById, ambsAsignados);
                            if (matchPasada2 == null && p.esAgrupadoOInsumo && p.debAmt.compareTo(BigDecimal.ZERO) > 0) {
                                subsetPasada2 = resolverSubsetEnRangoInternacion(
                                        p, refAmtInt, byPatientAll, byCarnetSubAll, byCarnetBaseAll,
                                        byPrefix4Meta, byTokenMeta, allAmbMetas, metaById, ambsAsignados);
                            }
                        }
                    }
                    // Fallback seguro en Pasada 2 para prácticas/módulos partidos en >= 2 líneas en otra fecha (Ambulatorios)
                    if (matchPasada2 == null && subsetPasada2 == null && !esFacturaInternados
                            && !"AMBIGUO".equals(p.resItem.getEstado()) && p.item.getFecha() != null
                            && p.debAmt.compareTo(BigDecimal.ZERO) > 0) {
                        BigDecimal refAmtMulti = p.facAmt.compareTo(BigDecimal.ZERO) > 0 ? p.facAmt : p.debAmt;
                        if (refAmtMulti.compareTo(BigDecimal.ZERO) > 0) {
                            subsetPasada2 = resolverMatchModuloMultiLineaEnOtraFecha(
                                    p, refAmtMulti, byPatientAll, byCarnetSubAll, byCarnetBaseAll,
                                    byPrefix4Meta, byTokenMeta, allAmbMetas, metaById, ambsAsignados, sinResolver);
                        }
                    }

                    if (matchPasada2 != null) {
                        p.resItem.setEstado("MATCH_EXACTO");
                        p.resItem.setIdAmbLiquidado(matchPasada2.getId());
                        p.resItem.setDescripcion(matchPasada2.getDescripcion());
                        if (p.resItem.getPaciente() == null || p.resItem.getPaciente().isBlank()) {
                            p.resItem.setPaciente(matchPasada2.getPaciente());
                        }
                        if (p.resItem.getFacturado() == null || p.resItem.getFacturado().compareTo(BigDecimal.ZERO) == 0) {
                            p.resItem.setFacturado(matchPasada2.getTotal());
                        }
                        ambsAsignados.add(matchPasada2.getId());
                        cantMatcheadas++;
                        montoMatcheado = montoMatcheado.add(p.debAmt);
                        huboResolucion = true;
                    } else if (subsetPasada2 != null && !subsetPasada2.items.isEmpty()) {
                        BigDecimal refAmtInt = p.facAmt.compareTo(BigDecimal.ZERO) > 0 ? p.facAmt : p.debAmt;
                        aplicarMatchProrrateoSubset(p.resItem, p.item, subsetPasada2, p.debAmt, refAmtInt, ambsAsignados);
                        cantMatcheadas++;
                        montoMatcheado = montoMatcheado.add(p.debAmt);
                        huboResolucion = true;
                    } else {
                        siguienteRonda.add(p);
                    }
                }
                sinResolver = siguienteRonda;
            }

            // 4c. Para los ítems que continúan sin resolver tras la segunda pasada, calcular candidatas usando ambsAsignados final
            for (PendienteReevaluacion p : sinResolver) {
                DebitoItemExtraidoDTO item = p.item;
                DebitoConciliadoItemDTO resItem = p.resItem;
                List<CarnetPair> itemPairs = p.itemPairs;
                CarnetPair cp = p.cp;
                String nCode = p.nCode;
                String nCodePrestador = p.nCodePrestador;
                BigDecimal debAmt = p.debAmt;
                BigDecimal facAmt = p.facAmt;
                String pNorm = p.pNorm;
                List<String> itemTokensLista = p.itemTokensLista;
                String pNormCanonica = p.pNormCanonica;
                Set<String> itemTokensSet = p.itemTokensSet;

                if (!"AMBIGUO".equals(resItem.getEstado())) {
                    resItem.setEstado("NO_ENCONTRADO");
                }
                cantPendientes++;
                montoPendiente = montoPendiente.add(debAmt);

                // 1. Detección y ranking de candidatas dentro de la MISMA factura (discrepancia de fechas)
                List<AmbLiquidado> candsMismaFactura = new ArrayList<>();
                Set<Integer> candsVistas = new HashSet<>();

                if (!pNormCanonica.isEmpty() && byPatientAll.containsKey(pNormCanonica)) {
                    for (AmbLiquidado amb : byPatientAll.get(pNormCanonica)) {
                        if (!ambsAsignados.contains(amb.getId()) && candsVistas.add(amb.getId())) {
                            candsMismaFactura.add(amb);
                        }
                    }
                }
                if (!pNorm.isEmpty() && !pNorm.equals(pNormCanonica) && byPatientAll.containsKey(pNorm)) {
                    for (AmbLiquidado amb : byPatientAll.get(pNorm)) {
                        if (!ambsAsignados.contains(amb.getId()) && candsVistas.add(amb.getId())) {
                            candsMismaFactura.add(amb);
                        }
                    }
                }
                for (CarnetPair pair : itemPairs) {
                    if (pair.base != null && !pair.base.isBlank()) {
                        String kSub = pair.base + "|" + pair.sub;
                        List<AmbLiquidado> porSub = byCarnetSubAll.get(kSub);
                        if (porSub != null) {
                            for (AmbLiquidado amb : porSub) {
                                if (!ambsAsignados.contains(amb.getId()) && candsVistas.add(amb.getId())) {
                                    candsMismaFactura.add(amb);
                                }
                            }
                        }
                    }
                }
                if (candsMismaFactura.isEmpty()) {
                    for (CarnetPair pair : itemPairs) {
                        if (pair.base != null && !pair.base.isBlank() && byCarnetBaseAll.containsKey(pair.base)) {
                            for (AmbLiquidado amb : byCarnetBaseAll.get(pair.base)) {
                                if (!ambsAsignados.contains(amb.getId())) {
                                    AmbMeta meta = amb.getId() != null ? metaById.get(amb.getId()) : null;
                                    boolean compatible = pNorm.isEmpty()
                                            || amb.getPaciente() == null || amb.getPaciente().isBlank()
                                            || (meta != null && sonNombresEquivalentesMeta(pNorm, pNormCanonica, itemTokensSet, meta));
                                    if (compatible && candsVistas.add(amb.getId())) {
                                        candsMismaFactura.add(amb);
                                    }
                                }
                            }
                        }
                    }
                }
                // Coincidencia flexible de nombre (subconjunto de tokens / segundo nombre omitido / truncamiento) usando índices invertidos
                if (candsMismaFactura.isEmpty() && !pNorm.isEmpty()) {
                    Set<Integer> evaluadosFlex = new HashSet<>();
                    for (String tok : itemTokensSet) {
                        if (tok.length() >= 4) {
                            List<AmbMeta> prefList = byPrefix4Meta.get(tok.substring(0, 4));
                            if (prefList != null) {
                                for (AmbMeta meta : prefList) {
                                    if (!ambsAsignados.contains(meta.id) && evaluadosFlex.add(meta.id)
                                            && sonNombresEquivalentesMeta(pNorm, pNormCanonica, itemTokensSet, meta)
                                            && candsVistas.add(meta.id)) {
                                        candsMismaFactura.add(meta.amb);
                                    }
                                }
                            }
                        } else if (tok.length() >= 2) {
                            List<AmbMeta> tokList = byTokenMeta.get(tok);
                            if (tokList != null) {
                                for (AmbMeta meta : tokList) {
                                    if (!ambsAsignados.contains(meta.id) && evaluadosFlex.add(meta.id)
                                            && sonNombresEquivalentesMeta(pNorm, pNormCanonica, itemTokensSet, meta)
                                            && candsVistas.add(meta.id)) {
                                        candsMismaFactura.add(meta.amb);
                                    }
                                }
                            }
                        }
                    }
                    // Fallback substring sobre normNombre precalculado (O(M) en nanosegundos, sin regex ni Normalizer)
                    if (candsMismaFactura.isEmpty() && pNorm.length() >= 6) {
                        for (AmbMeta meta : allAmbMetas) {
                            if (!ambsAsignados.contains(meta.id) && meta.normNombre.length() >= 6
                                    && (pNorm.contains(meta.normNombre) || meta.normNombre.contains(pNorm))
                                    && candsVistas.add(meta.id)) {
                                candsMismaFactura.add(meta.amb);
                            }
                        }
                    }
                }
                // Fallback de candidatas por Código o Importe (±30 días) usando índices invertidos en lugar de escaneo O(N*M)
                if (candsMismaFactura.isEmpty()) {
                    BigDecimal refAmtFallback = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                    boolean sinPaciente = (item.getPaciente() == null || item.getPaciente().isBlank());
                    List<AmbMeta> poolFallback;
                    if (!sinPaciente) {
                        Set<Integer> poolIds = new HashSet<>();
                        poolFallback = new ArrayList<>();
                        for (String tok : itemTokensSet) {
                            if (tok.length() >= 3) {
                                List<AmbMeta> tokList = byTokenMeta.get(tok);
                                if (tokList != null) {
                                    for (AmbMeta meta : tokList) {
                                        if (!ambsAsignados.contains(meta.id) && poolIds.add(meta.id)) {
                                            poolFallback.add(meta);
                                        }
                                    }
                                }
                            }
                        }
                    } else if (!nCode.isEmpty() || !nCodePrestador.isEmpty() || !p.equivCodes.isEmpty()) {
                        Set<Integer> poolIds = new HashSet<>();
                        poolFallback = new ArrayList<>();
                        List<String> keysCod = new ArrayList<>();
                        if (!nCode.isEmpty()) keysCod.add(nCode);
                        if (!nCodePrestador.isEmpty()) keysCod.add(nCodePrestador);
                        keysCod.addAll(p.equivCodes);
                        for (String cKey : keysCod) {
                            if (cKey != null && !cKey.isEmpty()) {
                                List<AmbMeta> cList = byCodeMeta.get(cKey);
                                if (cList != null) {
                                    for (AmbMeta meta : cList) {
                                        if (!ambsAsignados.contains(meta.id) && poolIds.add(meta.id)) {
                                            poolFallback.add(meta);
                                        }
                                    }
                                }
                            }
                        }
                        if (poolFallback.isEmpty() && refAmtFallback.compareTo(BigDecimal.ZERO) > 0) {
                            poolFallback = allAmbMetas;
                        }
                    } else {
                        poolFallback = allAmbMetas;
                    }

                    for (AmbMeta meta : poolFallback) {
                        if (ambsAsignados.contains(meta.id)) continue;
                        if (item.getFecha() != null && meta.amb.getFecha() != null) {
                            long diffDias = Math.abs(java.time.temporal.ChronoUnit.DAYS.between(item.getFecha(), meta.amb.getFecha()));
                            if (diffDias > 30) continue;
                        }
                        boolean coincideCod = (!nCode.isEmpty() && meta.normCode.equalsIgnoreCase(nCode)) ||
                                              (!nCodePrestador.isEmpty() && meta.normCode.equalsIgnoreCase(nCodePrestador)) ||
                                              p.equivCodes.contains(meta.normCode);
                        boolean coincideImp = refAmtFallback.compareTo(BigDecimal.ZERO) > 0 &&
                                (meta.totalScaled.subtract(refAmtFallback).abs().compareTo(TOL_005) <= 0 ||
                                 meta.netoScaled.subtract(refAmtFallback).abs().compareTo(TOL_005) <= 0);
                        if ((coincideCod || coincideImp) && candsVistas.add(meta.id)) {
                            candsMismaFactura.add(meta.amb);
                        }
                    }
                }

                // Fallback de sugerencia (NO match automático) por fecha exacta + código + importe + médico efector único
                // (cubre casos de cambio de grupo familiar/carnet, ej. recién nacido pasado al carnet del otro progenitor)
                BigDecimal refAmtSugMed = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                boolean yaTieneCandRelevante = candsMismaFactura.stream().anyMatch(c -> {
                    AmbMeta m = c.getId() != null ? metaById.get(c.getId()) : null;
                    String codM = m != null ? m.normCode : normalizarCodigo(c.getCodigo());
                    boolean cCod = (!nCode.isEmpty() && codM.equalsIgnoreCase(nCode))
                            || (!nCodePrestador.isEmpty() && codM.equalsIgnoreCase(nCodePrestador))
                            || p.equivCodes.contains(codM);
                    boolean cImp = refAmtSugMed.compareTo(BigDecimal.ZERO) > 0 && coincideImporteAmb(c, refAmtSugMed, TOL_005);
                    return cCod || cImp;
                });
                if (!yaTieneCandRelevante && item.getFecha() != null) {
                    AmbLiquidado sugPorMedico = buscarSugerenciaUnicaPorFechaCodigoImporteMedico(
                            p, refAmtSugMed, byDateMeta, ambsAsignados);
                    if (sugPorMedico != null && candsVistas.add(sugPorMedico.getId())) {
                        candsMismaFactura.add(sugPorMedico);
                    }
                }

                if ((resItem.getPaciente() == null || resItem.getPaciente().isBlank()) && !candsMismaFactura.isEmpty()) {
                    resItem.setPaciente(candsMismaFactura.get(0).getPaciente());
                }

                if (!candsMismaFactura.isEmpty() && !motivoBloqueoPorPrestacion.isEmpty()) {
                    candsMismaFactura.removeIf(amb -> amb != null && amb.getId() != null
                            && motivoBloqueoPorPrestacion.containsKey(amb.getId()));
                }

                if (!candsMismaFactura.isEmpty()) {
                    Set<Integer> idsCoincideCantidad = new HashSet<>();
                    if (item.getCantidad() != null) {
                        for (AmbLiquidado amb : candsMismaFactura) {
                            if (amb.getId() != null && coincideCantidadAmb(amb, item.getCantidad())) {
                                idsCoincideCantidad.add(amb.getId());
                            }
                        }
                    }
                    List<DebitoConciliadoItemDTO.CandidataMismaFacturaDTO> dtos = new ArrayList<>();
                    for (AmbLiquidado amb : candsMismaFactura) {
                        DebitoConciliadoItemDTO.CandidataMismaFacturaDTO cDto = new DebitoConciliadoItemDTO.CandidataMismaFacturaDTO();
                        cDto.setIdAmbLiquidado(amb.getId());
                        cDto.setFecha(amb.getFecha());
                        cDto.setCodigo(amb.getCodigo());
                        cDto.setDescripcion(amb.getDescripcion());
                        cDto.setPaciente(amb.getPaciente());
                        cDto.setCarnet(amb.getCarnet());
                        cDto.setMedico(amb.getMedico());
                        cDto.setEfector(amb.getEfector());
                        AmbMeta meta = amb.getId() != null ? metaById.get(amb.getId()) : null;
                        boolean pacDistinto = !pNorm.isEmpty()
                                && amb.getPaciente() != null && !amb.getPaciente().isBlank()
                                && !(meta != null
                                        ? sonNombresEquivalentesMeta(pNorm, pNormCanonica, itemTokensSet, meta)
                                        : sonNombresEquivalentes(item.getPaciente(), amb.getPaciente()));
                        cDto.setPacienteDistinto(pacDistinto);
                        BigDecimal totAmb = meta != null ? meta.totalScaled : (amb.getTotal() != null ? amb.getTotal().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
                        BigDecimal netoAmb = meta != null ? meta.netoScaled : (amb.getTotalNeto() != null ? amb.getTotalNeto().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
                        cDto.setTotalFacturado(totAmb);
                        cDto.setTotalNeto(netoAmb);

                        int score = 0;
                        String ambCodeNorm = meta != null ? meta.normCode : normalizarCodigo(amb.getCodigo());
                        boolean coincideCodDirecto = (!nCode.isEmpty() && ambCodeNorm.equalsIgnoreCase(nCode)) ||
                                                     (!nCodePrestador.isEmpty() && ambCodeNorm.equalsIgnoreCase(nCodePrestador));
                        boolean coincideCodEquiv = !coincideCodDirecto && p.equivCodes.contains(ambCodeNorm);
                        cDto.setCoincideCodigo(coincideCodDirecto || coincideCodEquiv);
                        if (coincideCodDirecto) {
                            score += 40;
                        } else if (coincideCodEquiv) {
                            score += 35;
                        }

                        BigDecimal refAmtCand = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                        boolean coincideImp = refAmtCand.compareTo(BigDecimal.ZERO) > 0 &&
                            (totAmb.subtract(refAmtCand).abs().compareTo(TOL_005) <= 0 ||
                             netoAmb.subtract(refAmtCand).abs().compareTo(TOL_005) <= 0);
                        cDto.setCoincideImporte(coincideImp);
                        if (coincideImp) score += 40;

                        // Comparar médico (o efector si médico está vacío)
                        boolean coincideMed = false;
                        String medAmbRaw = (amb.getMedico() != null && !amb.getMedico().isBlank()) ? amb.getMedico() : amb.getEfector();
                        if (item.getMedico() != null && !item.getMedico().isBlank() && medAmbRaw != null && !medAmbRaw.isBlank()) {
                            String medItemNorm = normalizarNombre(item.getMedico());
                            String medAmbNorm = normalizarNombre(medAmbRaw);
                            if (medItemNorm.contains(medAmbNorm) || medAmbNorm.contains(medItemNorm) ||
                                (medItemNorm.length() >= 4 && medAmbNorm.startsWith(medItemNorm.substring(0, 4))) ||
                                sonNombresEquivalentes(item.getMedico(), medAmbRaw)) {
                                coincideMed = true;
                                score += 30;
                            }
                        }
                        cDto.setCoincideMedico(coincideMed);

                        // Comparar coincidencia textual de descripción (ej: SEVORANE vs SEVORANE QUICK FILL, IgA vs IgG)
                        int descScore = calcularPuntajeDescripcion(item.getDescripcion(), amb.getDescripcion());
                        if (descScore > 0) {
                            score += 35 + Math.min(20, descScore * 2);
                        }

                        cDto.setScore(score);
                        dtos.add(cDto);
                    }

                    // Ordenar por score descendente, priorizando mismo paciente, prestaciones con valor, cantidad coincidente y fecha más cercana
                    dtos.sort((a, b) -> {
                        int sc = Integer.compare(b.getScore(), a.getScore());
                        if (sc != 0) return sc;
                        int pd = Boolean.compare(Boolean.TRUE.equals(a.getPacienteDistinto()), Boolean.TRUE.equals(b.getPacienteDistinto()));
                        if (pd != 0) return pd;
                        int val = Boolean.compare(tieneValorDto(b), tieneValorDto(a));
                        if (val != 0) return val;
                        if (!idsCoincideCantidad.isEmpty()) {
                            int cant = Boolean.compare(
                                    idsCoincideCantidad.contains(b.getIdAmbLiquidado()),
                                    idsCoincideCantidad.contains(a.getIdAmbLiquidado()));
                            if (cant != 0) return cant;
                        }
                        if (item.getFecha() != null && a.getFecha() != null && b.getFecha() != null) {
                            long diffA = Math.abs(java.time.temporal.ChronoUnit.DAYS.between(item.getFecha(), a.getFecha()));
                            long diffB = Math.abs(java.time.temporal.ChronoUnit.DAYS.between(item.getFecha(), b.getFecha()));
                            return Long.compare(diffA, diffB);
                        }
                        return 0;
                    });

                    if (dtos.size() > MAX_CANDIDATAS_SUGERIDAS) {
                        dtos = new ArrayList<>(dtos.subList(0, MAX_CANDIDATAS_SUGERIDAS));
                    }
                    resItem.setCandidatasMismaFactura(dtos);
                    if (!dtos.isEmpty() && dtos.get(0).getScore() != null && dtos.get(0).getScore() > 0) {
                        resItem.setCandidataRecomendada(dtos.get(0));
                    }
                }

                if (!candsMismaFactura.isEmpty()) {
                    // ... mantener dtos ya ordenados; además calcular motivoNoMatch diagnóstico
                }
                resItem.setMotivoNoMatch(diagnosticarMotivoNoMatch(
                        p, candsMismaFactura, byPatientAll, byCarnetSubAll, byCarnetBaseAll, metaById, ambsAsignados));
                // 2. Si NO tiene candidatas en la misma factura (o todas las candidatas locales están a >30 días),
                //    encolar para búsqueda BATCH en otras facturas (elimina N+1 SQL)
                boolean buscarOtrasFacturas = resItem.getCandidatasMismaFactura().isEmpty();
                if (!buscarOtrasFacturas && item.getFecha() != null) {
                    boolean algunaEnVentana = resItem.getCandidatasMismaFactura().stream().anyMatch(c ->
                            (c.getFecha() != null && Math.abs(ChronoUnit.DAYS.between(item.getFecha(), c.getFecha())) <= 30) ||
                            (c.getFecha() == null && c.getScore() != null && c.getScore() > 0)
                    );
                    if (!algunaEnVentana) {
                        buscarOtrasFacturas = true;
                    }
                }
                if (buscarOtrasFacturas && item.getFecha() != null && cabecera != null
                        && ((cp.base != null && !cp.base.isEmpty()) || (item.getPaciente() != null && !item.getPaciente().isBlank()))) {
                    BigDecimal refAmtOtras = facAmt.compareTo(BigDecimal.ZERO) > 0 ? facAmt : debAmt;
                    String token1 = itemTokensLista.size() >= 2 ? itemTokensLista.get(0) : "";
                    String token2 = itemTokensLista.size() >= 2 ? itemTokensLista.get(itemTokensLista.size() - 1) : "";
                    pendientesOtrasFacturas.add(new PendienteOtraFactura(
                        resItem, item.getFecha(), cp.base, pNorm, item.getPaciente(), token1, token2, nCode, p.equivCodes, refAmtOtras
                    ));
                }
            }
        }

        // 5. Resolver sugerencias en otras facturas en lote (una única consulta breve fuera del loop)
        if (!pendientesOtrasFacturas.isEmpty() && cabecera != null) {
            String cobCodOtras = cabecera.getCodigoCobertura() != null ? cabecera.getCodigoCobertura() : doc.getCodigoCoberturaDetectada();
            if (cobCodOtras != null && !cobCodOtras.isBlank()) {
                resolverSugerenciasOtrasFacturasBatch(pendientesOtrasFacturas, cobCodOtras, cabecera.getId());
            }
        }

        resumen.setCantidadMatcheadas(cantMatcheadas);
        resumen.setMontoMatcheado(montoMatcheado);
        resumen.setCantidadPendientes(cantPendientes);
        resumen.setMontoPendiente(montoPendiente);
        resumen.setCantidadCodigosDebitoInvalidos(cantCodigosDebitoInvalidos);
        resumen.setCantidadCodigosRefacturaInvalidos(cantCodigosRefacturaInvalidos);

        evaluarBloqueoPorNotaCreditoExistente(resumen, cabecera, sumaItemsExtraidos);
        if (!Boolean.TRUE.equals(resumen.getBloqueadoPorNcVinculada())) {
            marcarItemsConPrestacionesYaTrabajadas(resumen, cabecera, motivoBloqueoPorPrestacion);
        }

        log.info("[Conciliacion] Finalizado '{}' en {} ms: {} matcheadas, {} pendientes ({} consultadas en otras facturas).",
            nombreArchivo, (System.currentTimeMillis() - tInicio), cantMatcheadas, cantPendientes, pendientesOtrasFacturas.size());

        return resumen;
    }

    private void marcarItemsConPrestacionesYaTrabajadas(
            ResumenConciliacionDebitosDTO resumen,
            Cabecera cabecera,
            Map<Integer, String> motivoPreCargado) {
        if (notaDeCreditoRepository == null || resumen == null || resumen.getItems() == null || resumen.getItems().isEmpty()) {
            return;
        }
        if (cabecera != null && ("ND".equalsIgnoreCase(cabecera.getTipo()) || "NDE".equalsIgnoreCase(cabecera.getTipo()))) {
            return;
        }

        Set<Integer> idsMatcheados = new LinkedHashSet<>();
        for (DebitoConciliadoItemDTO it : resumen.getItems()) {
            if (it == null) continue;
            String est = it.getEstado();
            if (!"MATCH_EXACTO".equals(est) && !"MATCH_PRORRATEO".equals(est)) continue;
            if (it.getProrrateoItems() != null && !it.getProrrateoItems().isEmpty()) {
                for (DebitoConciliadoItemDTO.ProrrateoItemDTO pi : it.getProrrateoItems()) {
                    if (pi != null && pi.getIdAmbLiquidado() != null) {
                        idsMatcheados.add(pi.getIdAmbLiquidado());
                    }
                }
            } else if (it.getIdAmbLiquidado() != null) {
                idsMatcheados.add(it.getIdAmbLiquidado());
            }
        }
        if (idsMatcheados.isEmpty()) {
            return;
        }

        Map<Integer, String> motivoPorPrestacion = motivoPreCargado != null && !motivoPreCargado.isEmpty()
                ? motivoPreCargado
                : executeReadOnly(() -> cargarMotivosBloqueoPorPrestacion(idsMatcheados));

        if (motivoPorPrestacion == null || motivoPorPrestacion.isEmpty()) {
            return;
        }

        for (DebitoConciliadoItemDTO it : resumen.getItems()) {
            if (it == null) continue;
            String est = it.getEstado();
            if (!"MATCH_EXACTO".equals(est) && !"MATCH_PRORRATEO".equals(est)) continue;

            String motivoDetectado = null;
            if (it.getProrrateoItems() != null && !it.getProrrateoItems().isEmpty()) {
                for (DebitoConciliadoItemDTO.ProrrateoItemDTO pi : it.getProrrateoItems()) {
                    if (pi != null && pi.getIdAmbLiquidado() != null) {
                        motivoDetectado = motivoPorPrestacion.get(pi.getIdAmbLiquidado());
                        if (motivoDetectado != null) break;
                    }
                }
            } else if (it.getIdAmbLiquidado() != null) {
                motivoDetectado = motivoPorPrestacion.get(it.getIdAmbLiquidado());
            }

            if (motivoDetectado != null) {
                it.setBloqueadaYaTrabajada(true);
                it.setMotivoBloqueoPrestacion(motivoDetectado);
            }
        }
    }

    private Map<Integer, String> cargarMotivosBloqueoPorPrestacion(Collection<Integer> idsPrestaciones) {
        if (notaDeCreditoRepository == null || idsPrestaciones == null || idsPrestaciones.isEmpty()) {
            return Collections.emptyMap();
        }
        List<Integer> idsLista = idsPrestaciones instanceof List<Integer> l ? l : new ArrayList<>(idsPrestaciones);
        Map<Integer, String> mapa = new HashMap<>();
        final int batchSize = 5000;
        for (int i = 0; i < idsLista.size(); i += batchSize) {
            List<Integer> batch = idsLista.subList(i, Math.min(i + batchSize, idsLista.size()));
            List<Object[]> rows = notaDeCreditoRepository.findResumenBloqueoPorPrestacionIds(batch);
            if (rows == null || rows.isEmpty()) continue;
            for (Object[] r : rows) {
                if (r == null || r[0] == null) {
                    continue;
                }
                Integer idPrest = ((Number) r[0]).intValue();
                Long idCabNc = r[1] != null ? ((Number) r[1]).longValue() : null;
                BigDecimal impDeb = convertirABigDecimal(r[2]);
                String motDeb = r[3] != null ? r[3].toString() : null;
                Boolean debAceptado = r[4] instanceof Boolean b ? b : null;
                String motRef = r[5] != null ? r[5].toString() : null;
                BigDecimal impRef = convertirABigDecimal(r[6]);

                boolean trabajada = idCabNc != null
                        || (impDeb != null && impDeb.compareTo(BigDecimal.ZERO) > 0)
                        || (motDeb != null && !motDeb.isBlank())
                        || debAceptado != null
                        || (motRef != null && !motRef.isBlank())
                        || (impRef != null && impRef.compareTo(BigDecimal.ZERO) > 0);
                if (!trabajada) {
                    continue;
                }

                String motivo;
                if (idCabNc != null) {
                    String comp = r[7] != null ? r[7].toString().trim() : "";
                    if (comp.isEmpty()) {
                        String tipo = r[8] != null ? r[8].toString().trim().toUpperCase() : "NC";
                        String letra = r[9] != null ? r[9].toString().trim().toUpperCase() : "";
                        String pto = r[10] != null ? String.format("%04d", ((Number) r[10]).intValue()) : "0000";
                        String num = r[11] != null ? String.format("%08d", ((Number) r[11]).intValue()) : "00000000";
                        comp = (tipo + " " + letra + pto + "-" + num).trim();
                    }
                    motivo = "Ya vinculada a " + comp;
                } else {
                    motivo = "Ya posee débito o auditoría previa cargada";
                }
                mapa.putIfAbsent(idPrest, motivo);
            }
        }
        return mapa;
    }

    private boolean esNotaCreditoTrabajada(NotaDeCredito nc) {
        if (nc == null) return false;
        if (nc.getCabecera() != null && nc.getCabecera().getId() != null) return true;
        if (nc.getImporteDebitado() != null && nc.getImporteDebitado().compareTo(BigDecimal.ZERO) > 0) return true;
        if (nc.getMotivoDebito() != null && !nc.getMotivoDebito().isBlank()) return true;
        if (nc.getDebitoaceptado() != null) return true;
        if (nc.getMotivoderefactura() != null && !nc.getMotivoderefactura().isBlank()) return true;
        if (nc.getImportederefactura() != null && nc.getImportederefactura().compareTo(BigDecimal.ZERO) > 0) return true;
        return false;
    }

    private static final class ResultadoNcBloqueante {
        final Cabecera cabNc;
        final BigDecimal montoCoincidente;
        final boolean porHaber;
        final int cantidadPrestaciones;

        ResultadoNcBloqueante(Cabecera cabNc, BigDecimal montoCoincidente, boolean porHaber, int cantidadPrestaciones) {
            this.cabNc = cabNc;
            this.montoCoincidente = montoCoincidente;
            this.porHaber = porHaber;
            this.cantidadPrestaciones = cantidadPrestaciones;
        }
    }

    /**
     * Verifica si el archivo (por hash de bytes o hash de contenido) ya fue importado previamente
     * para esta factura y si todas sus prestaciones vinculadas pertenecen a una misma NC existente
     * cuyo Haber o suma de importeDebitado coincida con el total del documento (Opción B).
     */
    private void evaluarBloqueoPorHuellaExistente(
            ResumenConciliacionDebitosDTO resumen,
            Cabecera cabecera,
            String sha256Archivo,
            String sha256Contenido,
            BigDecimal sumaItemsExtraidos) {
        if (archivoDebitoHuellaRepository == null || archivoDebitoHuellaPrestacionRepository == null
                || notaDeCreditoRepository == null || resumen == null || cabecera == null || cabecera.getId() == null
                || sumaItemsExtraidos == null || sumaItemsExtraidos.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        if ("ND".equalsIgnoreCase(cabecera.getTipo()) || "NDE".equalsIgnoreCase(cabecera.getTipo())) {
            return;
        }

        ResultadoNcBloqueante bloqueo = executeReadOnly(() -> {
            List<ArchivoDebitoHuella> huellas = archivoDebitoHuellaRepository.findCoincidenciasPorFactura(
                    cabecera.getId(), sha256Archivo, sha256Contenido);
            if (huellas == null || huellas.isEmpty()) {
                return null;
            }
            for (ArchivoDebitoHuella huella : huellas) {
                List<Integer> idsPrest = archivoDebitoHuellaPrestacionRepository.findIdsPrestacionByHuellaId(huella.getId());
                if (idsPrest == null || idsPrest.isEmpty()) {
                    continue;
                }
                ResultadoNcBloqueante res = verificarPrestacionesEnMismaNcVinculada(
                        new LinkedHashSet<>(idsPrest), sumaItemsExtraidos);
                if (res != null) {
                    return res;
                }
            }
            return null;
        });

        if (bloqueo != null) {
            aplicarBloqueoNcVinculada(resumen, sumaItemsExtraidos, bloqueo, true);
        }
    }

    /**
     * Bloquea la importación si todos los débitos del documento ya están trabajados
     * y vinculados a una misma Nota de Crédito cuyo Haber o suma de importeDebitado
     * coincide con la suma debitada del archivo (Opción B).
     */
    private void evaluarBloqueoPorNotaCreditoExistente(
            ResumenConciliacionDebitosDTO resumen,
            Cabecera cabecera,
            BigDecimal sumaItemsExtraidos) {
        if (Boolean.TRUE.equals(resumen != null ? resumen.getBloqueadoPorNcVinculada() : null)) {
            return;
        }
        if (notaDeCreditoRepository == null || resumen == null || sumaItemsExtraidos == null
                || sumaItemsExtraidos.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        if (cabecera != null && ("ND".equalsIgnoreCase(cabecera.getTipo()) || "NDE".equalsIgnoreCase(cabecera.getTipo()))) {
            return;
        }
        List<DebitoConciliadoItemDTO> items = resumen.getItems();
        if (items == null || items.isEmpty()) {
            return;
        }

        Set<Integer> idsPrestacionesDoc = new LinkedHashSet<>();
        for (DebitoConciliadoItemDTO item : items) {
            if (item == null) {
                return;
            }
            String est = item.getEstado();
            if (!"MATCH_EXACTO".equals(est) && !"MATCH_PRORRATEO".equals(est)) {
                return;
            }
            if (item.getProrrateoItems() != null && !item.getProrrateoItems().isEmpty()) {
                for (DebitoConciliadoItemDTO.ProrrateoItemDTO pi : item.getProrrateoItems()) {
                    if (pi != null && pi.getIdAmbLiquidado() != null) {
                        idsPrestacionesDoc.add(pi.getIdAmbLiquidado());
                    }
                }
            } else if (item.getIdAmbLiquidado() != null) {
                idsPrestacionesDoc.add(item.getIdAmbLiquidado());
            } else {
                return;
            }
        }
        if (idsPrestacionesDoc.isEmpty()) {
            return;
        }

        ResultadoNcBloqueante bloqueo = executeReadOnly(() ->
                verificarPrestacionesEnMismaNcVinculada(idsPrestacionesDoc, sumaItemsExtraidos));

        if (bloqueo != null) {
            aplicarBloqueoNcVinculada(resumen, sumaItemsExtraidos, bloqueo, false);
        }
    }

    private ResultadoNcBloqueante verificarPrestacionesEnMismaNcVinculada(
            Set<Integer> idsPrestacionesDoc,
            BigDecimal sumaItemsExtraidos) {
        List<NotaDeCredito> ncs = notaDeCreditoRepository.findByPrestacionIdInAndNotaDeDebitoPadreIsNull(idsPrestacionesDoc);
        if (ncs == null || ncs.isEmpty()) {
            return null;
        }
        Map<Integer, Cabecera> cabPorPrestacion = new HashMap<>();
        Map<Long, Cabecera> cabecerasDistintas = new LinkedHashMap<>();
        for (NotaDeCredito nc : ncs) {
            if (nc == null || nc.getPrestacion() == null || nc.getPrestacion().getId() == null) {
                continue;
            }
            Cabecera cabNc = nc.getCabecera();
            if (cabNc != null && cabNc.getId() != null) {
                Hibernate.initialize(cabNc);
                cabPorPrestacion.putIfAbsent(nc.getPrestacion().getId(), cabNc);
                cabecerasDistintas.putIfAbsent(cabNc.getId(), cabNc);
            }
        }
        if (cabPorPrestacion.size() < idsPrestacionesDoc.size() || cabecerasDistintas.size() != 1) {
            return null;
        }
        Cabecera cabNc = cabecerasDistintas.values().iterator().next();
        List<NotaDeCredito> vinculadas = notaDeCreditoRepository.findByCabecera_Id(cabNc.getId());
        if (vinculadas == null || vinculadas.isEmpty()) {
            return null;
        }

        BigDecimal haberNc = cabNc.getHaber() != null ? cabNc.getHaber().setScale(2, RoundingMode.HALF_UP) : null;
        boolean coincideHaber = haberNc != null && haberNc.compareTo(BigDecimal.ZERO) > 0
                && sumaItemsExtraidos.subtract(haberNc).abs().compareTo(TOL_005) <= 0;

        BigDecimal sumaVinculadaNc = vinculadas.stream()
                .map(NotaDeCredito::getImporteDebitado)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        boolean coincideSumaNc = sumaVinculadaNc.compareTo(BigDecimal.ZERO) > 0
                && sumaItemsExtraidos.subtract(sumaVinculadaNc).abs().compareTo(TOL_005) <= 0;

        if (!coincideHaber && !coincideSumaNc) {
            return null;
        }

        // Asegurar lectura de campos dentro de la transacción readOnly
        cabNc.getComprobante();
        cabNc.getTipo();
        cabNc.getLetra();
        cabNc.getPtovta();
        cabNc.getNumero();
        BigDecimal montoCoincidente = coincideHaber ? haberNc : sumaVinculadaNc;
        return new ResultadoNcBloqueante(cabNc, montoCoincidente, coincideHaber, idsPrestacionesDoc.size());
    }

    private void aplicarBloqueoNcVinculada(
            ResumenConciliacionDebitosDTO resumen,
            BigDecimal sumaItemsExtraidos,
            ResultadoNcBloqueante bloqueo,
            boolean porHuella) {
        String compNc = formatearComprobanteCabecera(bloqueo.cabNc);
        BigDecimal montoRef = bloqueo.montoCoincidente != null
                ? bloqueo.montoCoincidente.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        resumen.setBloqueadoPorNcVinculada(true);
        resumen.setNcBloqueanteComprobante(compNc);
        resumen.setNcBloqueanteHaber(montoRef);
        String montoRefFormateado = formatearMontoAr(montoRef);
        String criterioImporte = bloqueo.porHaber
                ? "coinciden con el Haber ($ " + montoRefFormateado + ")"
                : "coinciden con el importe vinculado ($ " + montoRefFormateado + ")";
        String prefijoHuella = porHuella ? "este documento ya fue importado previamente, " : "";
        resumen.setMensajeBloqueo(String.format(
                "No se puede importar el archivo '%s': %stodos los débitos del documento ($ %s) ya se encuentran trabajados y %s de la Nota de Crédito %s, que ya posee prestaciones vinculadas.",
                resumen.getNombreArchivo() != null ? resumen.getNombreArchivo() : "seleccionado",
                prefijoHuella,
                formatearMontoAr(sumaItemsExtraidos),
                criterioImporte,
                compNc
        ));
        log.warn("[Conciliacion] Importación bloqueada ({}) para '{}': {} prestaciones trabajadas, total {} coincide con {} ({}) de NC {}",
                porHuella ? "HUELLA" : "OPCION_B",
                resumen.getNombreArchivo(),
                bloqueo.cantidadPrestaciones,
                sumaItemsExtraidos,
                bloqueo.porHaber ? "Haber" : "SUM(importeDebitado)",
                montoRef,
                compNc);
    }

    private String calcularSha256Bytes(byte[] bytes) {
        if (bytes == null) {
            return "";
        }
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(bytes));
        } catch (Exception e) {
            return "";
        }
    }

    private String calcularSha256Contenido(
            DebitoDocumentoExtraidoDTO doc,
            List<DebitoItemExtraidoDTO> itemsDebitados,
            BigDecimal sumaItemsExtraidos) {
        try {
            StringBuilder sb = new StringBuilder();
            sb.append(doc != null && doc.getCodigoCoberturaDetectada() != null
                    ? doc.getCodigoCoberturaDetectada().trim().toUpperCase() : "").append('|');
            sb.append(doc != null && doc.getFacturaPtoVtaDetectado() != null ? doc.getFacturaPtoVtaDetectado() : "").append('|');
            sb.append(doc != null && doc.getFacturaNumeroDetectado() != null ? doc.getFacturaNumeroDetectado() : "").append('|');
            sb.append(sumaItemsExtraidos != null
                    ? sumaItemsExtraidos.setScale(2, RoundingMode.HALF_UP).toPlainString() : "0.00").append('\n');

            if (itemsDebitados != null && !itemsDebitados.isEmpty()) {
                List<String> lineas = new ArrayList<>(itemsDebitados.size());
                for (DebitoItemExtraidoDTO it : itemsDebitados) {
                    if (it == null) continue;
                    String fecha = it.getFecha() != null ? it.getFecha().toString() : "";
                    String socio = it.getSocio() != null ? it.getSocio().trim().toUpperCase() : "";
                    String codigo = normalizarCodigo(it.getCodigo());
                    String deb = it.getDebitado() != null
                            ? it.getDebitado().setScale(2, RoundingMode.HALF_UP).toPlainString() : "0.00";
                    lineas.add(fecha + "|" + socio + "|" + codigo + "|" + deb);
                }
                Collections.sort(lineas);
                for (String l : lineas) {
                    sb.append(l).append('\n');
                }
            }
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(sb.toString().getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            return "";
        }
    }

    private String formatearComprobanteCabecera(Cabecera cab) {
        if (cab == null) {
            return "";
        }
        if (cab.getComprobante() != null && !cab.getComprobante().isBlank()) {
            return cab.getComprobante().trim();
        }
        String tipo = cab.getTipo() != null ? cab.getTipo().trim().toUpperCase() : "NC";
        String letra = cab.getLetra() != null ? cab.getLetra().trim().toUpperCase() : "";
        String pto = cab.getPtovta() != null ? String.format("%04d", cab.getPtovta()) : "0000";
        String num = cab.getNumero() != null ? String.format("%08d", cab.getNumero()) : "00000000";
        return (tipo + " " + letra + pto + "-" + num).trim();
    }

    /** Formatea importes monetarios con punto para miles y coma para decimales (ej. 192.984,65). */
    private String formatearMontoAr(BigDecimal monto) {
        BigDecimal valor = monto != null
                ? monto.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.forLanguageTag("es-AR"));
        symbols.setGroupingSeparator('.');
        symbols.setDecimalSeparator(',');
        return new DecimalFormat("#,##0.00", symbols).format(valor);
    }

    private DatosBaseConciliacion cargarDatosBase(Cabecera cabecera, DebitoDocumentoExtraidoDTO doc) {
        // 1. Determinar Cabecera destino (si no vino por parámetro)
        if (cabecera == null && doc.getFacturaPtoVtaDetectado() != null && doc.getFacturaNumeroDetectado() != null) {
            String letra = doc.getFacturaLetraDetectada();
            String codCob = doc.getCodigoCoberturaDetectada();
            List<String> tiposComprobante = List.of("FAC", "FCE", "FC", "FCA", "FR", "FCB", "NDE", "ND");

            // A. Prioridad 1: Cobertura detectada + Tipos de Factura + Letra + PtoVta + Número
            if (codCob != null && !codCob.isBlank() && letra != null && !letra.isBlank()) {
                cabecera = cabeceraRepository.findByCodigoCoberturaAndTipoInAndLetraAndPtovtaAndNumero(
                    codCob, tiposComprobante, letra, doc.getFacturaPtoVtaDetectado(), doc.getFacturaNumeroDetectado()
                ).stream().findFirst().orElse(null);
            }

            // A2. Prioridad 1b: Cobertura detectada + Tipos de Factura + PtoVta + Número (sin letra fiscal en el PDF, ej. OMINT EH-...)
            if (cabecera == null && codCob != null && !codCob.isBlank()) {
                cabecera = cabeceraRepository.findByCodigoCoberturaAndTipoInAndPtovtaAndNumero(
                    codCob, tiposComprobante, doc.getFacturaPtoVtaDetectado(), doc.getFacturaNumeroDetectado()
                ).stream().findFirst().orElse(null);
            }

            // B. Prioridad 2: Tipos de Factura + Letra + PtoVta + Número (sin filtro de cobertura)
            if (cabecera == null && letra != null && !letra.isBlank()) {
                cabecera = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(
                    tiposComprobante, letra, doc.getFacturaPtoVtaDetectado(), doc.getFacturaNumeroDetectado()
                ).stream().findFirst().orElse(null);
            }

            // C. Prioridad 3: Tipos de Factura + PtoVta + Número (sin letra)
            if (cabecera == null) {
                cabecera = cabeceraRepository.findByTipoInAndPtovtaAndNumero(
                    tiposComprobante, doc.getFacturaPtoVtaDetectado(), doc.getFacturaNumeroDetectado()
                ).stream().findFirst().orElse(null);
            }
        }

        // 2. Cargar prestaciones asociadas a la cabecera (Factura o Nota de Débito)
        List<AmbLiquidado> ambs = Collections.emptyList();
        if (cabecera != null) {
            String tipoCab = cabecera.getTipo() != null ? cabecera.getTipo().trim().toUpperCase() : "";
            if ("ND".equals(tipoCab) || "NDE".equals(tipoCab)) {
                List<NotaDeDebito> nds = notaDeDebitoRepository.findByCabecera_Id(cabecera.getId());
                ambs = new ArrayList<>();
                Set<Integer> seenIds = new HashSet<>();
                for (NotaDeDebito nd : nds) {
                    AmbLiquidado p = nd.getPrestacion();
                    if (p == null && nd.getNotaDeCreditoPadre() != null) {
                        p = nd.getNotaDeCreditoPadre().getPrestacion();
                    }
                    if (p != null) {
                        Hibernate.initialize(p);
                        if (p.getId() == null || seenIds.add(p.getId())) {
                            ambs.add(p);
                        }
                    }
                }
                if (ambs.isEmpty()) {
                    ambs = ambLiquidadoRepository.findByCabecera_Id(cabecera.getId());
                }
                if (ambs.isEmpty() && cabecera.getAsociado() != null) {
                    ambs = ambLiquidadoRepository.findByCabecera_Id(cabecera.getAsociado());
                }
                if (ambs.isEmpty() && cabecera.getAsociadogrupo() != null) {
                    ambs = ambLiquidadoRepository.findByCabecera_Id(cabecera.getAsociadogrupo());
                }
            } else {
                ambs = ambLiquidadoRepository.findByCabecera_Id(cabecera.getId());
            }
        }

        // 3. Cargar mapeos de motivos para esta cobertura (omitiendo referencias contextuales tipo "Idem...")
        Map<String, String> motivosMap = new HashMap<>();
        String codCob = (cabecera != null && cabecera.getCodigoCobertura() != null && !cabecera.getCodigoCobertura().isBlank())
                ? cabecera.getCodigoCobertura()
                : doc.getCodigoCoberturaDetectada();
        if (codCob != null) {
            List<MotivoEquivalenciaCobertura> eqs = motivoRepo.findByCodigoCobertura(codCob);
            for (MotivoEquivalenciaCobertura eq : eqs) {
                String textoOrig = eq.getTextoOriginalCobertura();
                if (textoOrig == null || textoOrig.isBlank() || esReferenciaMotivoAnterior(textoOrig)) {
                    continue;
                }
                motivosMap.put(textoOrig.trim().toUpperCase(), eq.getMotivoHomologado());
            }
        }

        // 4. Cargar índice cacheado de equivalencias de códigos (Opción B: Gestión + Manuales)
        String codCobEquiv = (cabecera != null && cabecera.getCodigoCobertura() != null && !cabecera.getCodigoCobertura().isBlank())
                ? cabecera.getCodigoCobertura()
                : doc.getCodigoCoberturaDetectada();
        EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura equivCodigos =
                (equivalenciaCodigoPrestacionService != null && codCobEquiv != null && !codCobEquiv.isBlank())
                        ? equivalenciaCodigoPrestacionService.obtenerIndicePorCobertura(codCobEquiv)
                        : EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura.VACIO;
        if (equivCodigos == null) {
            equivCodigos = EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura.VACIO;
        }

        Map<Integer, String> motivoBloqueoPorPrestacion = Collections.emptyMap();
        if (!ambs.isEmpty() && (cabecera == null || (!"ND".equalsIgnoreCase(cabecera.getTipo()) && !"NDE".equalsIgnoreCase(cabecera.getTipo())))) {
            List<Integer> idsAmbs = ambs.stream()
                    .map(AmbLiquidado::getId)
                    .filter(Objects::nonNull)
                    .toList();
            if (!idsAmbs.isEmpty()) {
                motivoBloqueoPorPrestacion = cargarMotivosBloqueoPorPrestacion(idsAmbs);
            }
        }

        Map<String, String> codigosDebitoMap = catalogoMotivoService != null
                ? catalogoMotivoService.obtenerMapaCodigosDebito()
                : CatalogoMotivoService.obtenerMapaSeedPorTipo(CatalogoMotivo.TIPO_DEBITO);
        Map<String, String> codigosRefacturaMap = catalogoMotivoService != null
                ? catalogoMotivoService.obtenerMapaCodigosRefactura()
                : CatalogoMotivoService.obtenerMapaSeedPorTipo(CatalogoMotivo.TIPO_REFACTURA);

        return new DatosBaseConciliacion(cabecera, ambs, motivosMap, codigosDebitoMap, codigosRefacturaMap, equivCodigos, motivoBloqueoPorPrestacion);
    }

    /**
     * Ajusta el año de los ítems cuya fecha fue parseada desde formatos sin año (ej. "11/08" en Swiss Medical CSV)
     * utilizando las prestaciones reales de la factura (amb_liquidado) y la fecha/período de la cabecera.
     */
    private void resolverFechasSinAnio(List<DebitoItemExtraidoDTO> items, Cabecera cabecera, List<AmbLiquidado> ambs) {
        if (items == null || items.isEmpty()) return;
        boolean haySinAnio = false;
        for (DebitoItemExtraidoDTO it : items) {
            if (it != null && it.isFechaSinAnio() && it.getFecha() != null) {
                haySinAnio = true;
                break;
            }
        }
        if (!haySinAnio) return;

        Map<MonthDay, Set<Integer>> aniosPorMesDia = new HashMap<>();
        LocalDate maxFechaAmb = null;
        if (ambs != null) {
            for (AmbLiquidado amb : ambs) {
                if (amb != null && amb.getFecha() != null) {
                    LocalDate f = amb.getFecha();
                    aniosPorMesDia.computeIfAbsent(MonthDay.from(f), k -> new LinkedHashSet<>()).add(f.getYear());
                    if (maxFechaAmb == null || f.isAfter(maxFechaAmb)) {
                        maxFechaAmb = f;
                    }
                }
            }
        }

        LocalDate fechaReferencia = calcularFechaReferenciaAnio(cabecera, maxFechaAmb);

        for (DebitoItemExtraidoDTO item : items) {
            if (item == null || !item.isFechaSinAnio() || item.getFecha() == null) continue;
            MonthDay md = MonthDay.from(item.getFecha());
            Set<Integer> aniosCandidatos = aniosPorMesDia.get(md);
            if (aniosCandidatos != null && aniosCandidatos.size() == 1) {
                int anioExacto = aniosCandidatos.iterator().next();
                try {
                    item.setFecha(LocalDate.of(anioExacto, md.getMonthValue(), md.getDayOfMonth()));
                    continue;
                } catch (Exception ignored) {}
            }
            if (fechaReferencia != null) {
                LocalDate resuelta = AbstractDebitoParser.resolverFechaSinAnio(
                        md.getDayOfMonth(), md.getMonthValue(), fechaReferencia);
                if (resuelta != null) {
                    item.setFecha(resuelta);
                }
            }
        }
    }

    private LocalDate calcularFechaReferenciaAnio(Cabecera cabecera, LocalDate maxFechaAmb) {
        LocalDate refCab = null;
        if (cabecera != null) {
            if (cabecera.getFecha() != null) {
                refCab = cabecera.getFecha();
            } else if (cabecera.getPeriodo() != null) {
                LocalDate p = cabecera.getPeriodo();
                refCab = p.withDayOfMonth(p.lengthOfMonth());
            }
        }
        if (refCab != null && maxFechaAmb != null) {
            String tipoCab = cabecera != null && cabecera.getTipo() != null ? cabecera.getTipo().trim().toUpperCase() : "";
            if (("ND".equals(tipoCab) || "NDE".equals(tipoCab))
                    && ChronoUnit.DAYS.between(maxFechaAmb, refCab) > 60) {
                return maxFechaAmb;
            }
            return maxFechaAmb.isAfter(refCab) ? maxFechaAmb : refCab;
        }
        return refCab != null ? refCab : maxFechaAmb;
    }

    private static final class FilaOtraFacturaMeta {
        final Object[] row;
        final Integer id;
        final String rowCod;
        final String rowCodNorm;
        final BigDecimal rowTotScaled;
        final BigDecimal rowNetoScaled;
        final String rowPacRaw;
        final String rowPacUpper;
        final String rowPacCompact;
        final String rowCarnet;

        FilaOtraFacturaMeta(Object[] row, Integer id, String rowCod, String rowCodNorm,
                            BigDecimal rowTotScaled, BigDecimal rowNetoScaled,
                            String rowPacRaw, String rowPacUpper, String rowPacCompact, String rowCarnet) {
            this.row = row;
            this.id = id;
            this.rowCod = rowCod;
            this.rowCodNorm = rowCodNorm;
            this.rowTotScaled = rowTotScaled;
            this.rowNetoScaled = rowNetoScaled;
            this.rowPacRaw = rowPacRaw;
            this.rowPacUpper = rowPacUpper;
            this.rowPacCompact = rowPacCompact;
            this.rowCarnet = rowCarnet;
        }
    }

    private static final class CandidataOtraScored {
        final Object[] row;
        final Integer id;
        final int score;
        final boolean tieneValor;

        CandidataOtraScored(Object[] row, Integer id, int score, boolean tieneValor) {
            this.row = row;
            this.id = id;
            this.score = score;
            this.tieneValor = tieneValor;
        }
    }

    private void resolverSugerenciasOtrasFacturasBatch(List<PendienteOtraFactura> pendientes, String codCobertura, Long idCabeceraExcluir) {
        List<LocalDate> fechasUnicas = pendientes.stream()
                .map(p -> p.fecha)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (fechasUnicas.isEmpty()) return;

        // Cargar candidatas en bloques de hasta 50 fechas dentro de transacciones readOnly cortas
        List<Object[]> filas = new ArrayList<>();
        final int chunkSize = 50;
        for (int i = 0; i < fechasUnicas.size(); i += chunkSize) {
            List<LocalDate> chunk = fechasUnicas.subList(i, Math.min(i + chunkSize, fechasUnicas.size()));
            List<Object[]> parcial = executeReadOnly(() ->
                ambLiquidadoRepository.buscarCandidatasOtrasFacturasBatch(codCobertura, chunk, idCabeceraExcluir)
            );
            if (parcial != null && !parcial.isEmpty()) {
                filas.addAll(parcial);
            }
        }
        if (filas.isEmpty()) return;

        // Pre-indexar las filas retornadas por fecha (precalculando normalizaciones UNA vez por fila)
        Map<LocalDate, List<FilaOtraFacturaMeta>> porFecha = new HashMap<>();
        for (Object[] row : filas) {
            LocalDate f = convertirALocalDate(row[8]);
            if (f == null) continue;
            Integer idRow = row[0] != null ? ((Number) row[0]).intValue() : null;
            String rowCod = row[6] != null ? row[6].toString().trim() : "";
            String rowCodNorm = normalizarCodigo(rowCod);
            BigDecimal rowTot = convertirABigDecimal(row[7]);
            BigDecimal rowTotScaled = rowTot != null ? rowTot.setScale(2, RoundingMode.HALF_UP) : null;
            BigDecimal rowNeto = row.length > 11 ? convertirABigDecimal(row[11]) : null;
            BigDecimal rowNetoScaled = rowNeto != null ? rowNeto.setScale(2, RoundingMode.HALF_UP) : null;
            String rowPacRaw = row[9] != null ? row[9].toString() : "";
            String rowPacUpper = rowPacRaw.toUpperCase();
            String rowPacCompact = rowPacRaw.replace(" ", "").replace(",", "").replace(".", "");
            String rowCarnet = row[10] != null ? row[10].toString() : "";
            porFecha.computeIfAbsent(f, k -> new ArrayList<>()).add(new FilaOtraFacturaMeta(
                    row, idRow, rowCod, rowCodNorm, rowTotScaled, rowNetoScaled,
                    rowPacRaw, rowPacUpper, rowPacCompact, rowCarnet));
        }

        // 1. Matchear candidatas en memoria primero (evita consultar notadecredito sobre miles de filas irrelevantes)
        Map<PendienteOtraFactura, List<CandidataOtraScored>> candidatasPorPendiente = new LinkedHashMap<>();
        Set<Integer> idsCandidatasReales = new LinkedHashSet<>();

        for (PendienteOtraFactura p : pendientes) {
            List<FilaOtraFacturaMeta> candsFecha = porFecha.get(p.fecha);
            if (candsFecha == null || candsFecha.isEmpty()) continue;

            List<CandidataOtraScored> candsP = null;
            for (FilaOtraFacturaMeta m : candsFecha) {
                boolean coincideCod = (p.normCode != null && !p.normCode.isEmpty() && !m.rowCodNorm.isEmpty())
                        && (m.rowCod.equalsIgnoreCase(p.normCode)
                            || m.rowCodNorm.equalsIgnoreCase(p.normCode)
                            || (p.equivCodes != null && p.equivCodes.contains(m.rowCodNorm)));
                boolean coincideImp = (p.refAmt != null && p.refAmt.compareTo(BigDecimal.ZERO) > 0)
                        && ((m.rowTotScaled != null && m.rowTotScaled.subtract(p.refAmt).abs().compareTo(TOL_005) <= 0)
                            || (m.rowNetoScaled != null && m.rowNetoScaled.subtract(p.refAmt).abs().compareTo(TOL_005) <= 0));

                boolean coincideCodOImp = (p.normCode == null) || coincideCod || coincideImp;
                if (!coincideCodOImp) continue;

                boolean coincideCarnet = p.carnetBase != null && !p.carnetBase.isEmpty() && m.rowCarnet.contains(p.carnetBase);
                boolean coincideNombre = (p.pacienteNorm != null && !p.pacienteNorm.isEmpty() && m.rowPacCompact.equalsIgnoreCase(p.pacienteNorm))
                        || (!p.token1.isEmpty() && !p.token2.isEmpty() && m.rowPacUpper.contains(p.token1) && m.rowPacUpper.contains(p.token2))
                        || (p.pacienteRaw != null && !p.pacienteRaw.isBlank() && sonNombresEquivalentes(p.pacienteRaw, m.rowPacRaw));

                if (coincideCarnet || coincideNombre) {
                    int score = (coincideCod ? 4 : 0) + (coincideImp ? 4 : 0) + (coincideNombre ? 2 : 0) + (coincideCarnet ? 1 : 0);
                    boolean tieneValor = (m.rowTotScaled != null && m.rowTotScaled.compareTo(BigDecimal.ZERO) > 0)
                            || (m.rowNetoScaled != null && m.rowNetoScaled.compareTo(BigDecimal.ZERO) > 0);
                    if (candsP == null) {
                        candsP = new ArrayList<>(4);
                    }
                    candsP.add(new CandidataOtraScored(m.row, m.id, score, tieneValor));
                    if (m.id != null) {
                        idsCandidatasReales.add(m.id);
                    }
                }
            }

            if (candsP != null && !candsP.isEmpty()) {
                candsP.sort((a, b) -> {
                    int sc = Integer.compare(b.score, a.score);
                    if (sc != 0) return sc;
                    return Boolean.compare(b.tieneValor, a.tieneValor);
                });
                candidatasPorPendiente.put(p, candsP);
            }
        }

        if (candidatasPorPendiente.isEmpty()) return;

        // 2. Verificar bloqueo en notadecredito ÚNICAMENTE para las prestaciones que efectivamente coincidieron
        Set<Integer> idsTrabajadasOtras = Collections.emptySet();
        if (notaDeCreditoRepository != null && !idsCandidatasReales.isEmpty()) {
            idsTrabajadasOtras = executeReadOnly(() -> cargarMotivosBloqueoPorPrestacion(idsCandidatasReales).keySet());
        }

        for (Map.Entry<PendienteOtraFactura, List<CandidataOtraScored>> entry : candidatasPorPendiente.entrySet()) {
            PendienteOtraFactura p = entry.getKey();
            Object[] mejorFila = null;
            for (CandidataOtraScored cand : entry.getValue()) {
                if (cand.id != null && idsTrabajadasOtras.contains(cand.id)) {
                    continue;
                }
                mejorFila = cand.row;
                break;
            }
            if (mejorFila != null) {
                p.resItem.setIdPrestacionSugerida(((Number) mejorFila[0]).intValue());
                p.resItem.setIdCabeceraSugerida(((Number) mejorFila[1]).longValue());
                String t = mejorFila[2] != null ? mejorFila[2].toString().trim() : "";
                String l = mejorFila[3] != null ? mejorFila[3].toString().trim() : "";
                int pv = ((Number) mejorFila[4]).intValue();
                int num = ((Number) mejorFila[5]).intValue();
                p.resItem.setComprobanteSugerido(String.format("%s %s %04d-%08d", t, l, pv, num));
            }
        }
    }

    private LocalDate convertirALocalDate(Object val) {
        if (val == null) return null;
        if (val instanceof LocalDate ld) return ld;
        if (val instanceof java.sql.Date sd) return sd.toLocalDate();
        if (val instanceof java.util.Date ud) return ud.toInstant().atZone(java.time.ZoneId.systemDefault()).toLocalDate();
        try {
            return LocalDate.parse(val.toString().trim());
        } catch (Exception e) {
            return null;
        }
    }

    private boolean tieneValorAmb(AmbLiquidado c) {
        if (c == null) {
            return false;
        }
        return (c.getTotal() != null && c.getTotal().compareTo(BigDecimal.ZERO) > 0)
                || (c.getTotalNeto() != null && c.getTotalNeto().compareTo(BigDecimal.ZERO) > 0);
    }

    /**
     * Cuando existen prestaciones equivalentes con y sin valor ($0,00), prioriza las valorizadas
     * conservando la lista original como respaldo si ninguna posee importe positivo.
     */
    private List<AmbLiquidado> filtrarPriorizandoConValor(List<AmbLiquidado> candidatas) {
        if (candidatas == null || candidatas.size() <= 1) {
            return candidatas;
        }
        List<AmbLiquidado> conValor = candidatas.stream()
                .filter(this::tieneValorAmb)
                .toList();
        return conValor.isEmpty() ? candidatas : conValor;
    }

    private boolean tieneValorDto(DebitoConciliadoItemDTO.CandidataMismaFacturaDTO dto) {
        if (dto == null) {
            return false;
        }
        return (dto.getTotalFacturado() != null && dto.getTotalFacturado().compareTo(BigDecimal.ZERO) > 0)
                || (dto.getTotalNeto() != null && dto.getTotalNeto().compareTo(BigDecimal.ZERO) > 0);
    }

    private boolean coincideImporteAmb(AmbLiquidado c, BigDecimal refAmt, BigDecimal tolerancia) {
        if (c == null || refAmt == null || refAmt.compareTo(BigDecimal.ZERO) <= 0) {
            return false;
        }
        if (c.getTotal() != null &&
            c.getTotal().setScale(2, RoundingMode.HALF_UP).subtract(refAmt).abs().compareTo(tolerancia) <= 0) {
            return true;
        }
        return c.getTotalNeto() != null &&
               c.getTotalNeto().setScale(2, RoundingMode.HALF_UP).subtract(refAmt).abs().compareTo(tolerancia) <= 0;
    }

    private boolean coincideCantidadAmb(AmbLiquidado c, BigDecimal cantItem) {
        if (c == null || c.getCantidad() == null || cantItem == null || cantItem.compareTo(BigDecimal.ZERO) <= 0) {
            return false;
        }
        return cantItem.compareTo(BigDecimal.valueOf(c.getCantidad())) == 0;
    }

    private List<AmbLiquidado> filtrarPorCantidad(List<AmbLiquidado> candidatas, BigDecimal cantItem) {
        if (candidatas == null || candidatas.isEmpty() || cantItem == null || cantItem.compareTo(BigDecimal.ZERO) <= 0) {
            return Collections.emptyList();
        }
        return candidatas.stream().filter(c -> coincideCantidadAmb(c, cantItem)).toList();
    }

    private AmbLiquidado elegirPorCantidadOPrimero(List<AmbLiquidado> candidatas, BigDecimal cantItem) {
        if (candidatas.size() > 1 && cantItem != null && cantItem.compareTo(BigDecimal.ZERO) > 0) {
            List<AmbLiquidado> porCant = filtrarPorCantidad(candidatas, cantItem);
            if (!porCant.isEmpty()) {
                return porCant.get(0);
            }
        }
        return candidatas.get(0);
    }

    private BigDecimal convertirABigDecimal(Object val) {
        if (val == null) return null;
        if (val instanceof BigDecimal bd) return bd;
        if (val instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        try {
            return new BigDecimal(val.toString().trim());
        } catch (Exception e) {
            return null;
        }
    }

    private static class CarnetPair {
        String base;
        String sub;
        CarnetPair(String base, String sub) {
            this.base = base;
            this.sub = sub;
        }
    }

    private List<CarnetPair> normalizarCarnetMulti(String raw) {
        List<CarnetPair> list = new ArrayList<>();
        if (raw == null || raw.isBlank()) return list;

        CarnetPair primary = normalizarCarnet(raw);
        list.add(primary);

        String clean = raw.trim().replace(".", "");
        String digits = clean.replaceAll("\\D", "");

        // Credenciales Swiss Medical (prefijo IIN 800006):
        // - 19 dígitos (o >=15): [800006] [7 dígitos contrato] [2 dígitos miembro] [4 dígitos sufijo]
        // - 11..14 dígitos: [800006] [contrato]
        if (digits.startsWith("800006")) {
            if (digits.length() >= 15) {
                String bSmg = digits.substring(6, 13).replaceFirst("^0+", "");
                String sSmg = digits.substring(13, 15).replaceFirst("^0+", "");
                CarnetPair pSmg = new CarnetPair(bSmg.isEmpty() ? "0" : bSmg, sSmg.isEmpty() ? "0" : sSmg);
                if (!contienePar(list, pSmg)) {
                    list.add(pSmg);
                }
            } else if (digits.length() >= 11) {
                String bSmgShort = digits.substring(6).replaceFirst("^0+", "");
                CarnetPair pSmgShort = new CarnetPair(bSmgShort.isEmpty() ? "0" : bSmgShort, "0");
                if (!contienePar(list, pSmgShort)) {
                    list.add(pSmgShort);
                }
            }
        }

        if (digits.length() == 13 && digits.startsWith("0")) {
            // Estructura Premedic con cero inicial: [0][8 dígitos contrato][2 dígitos integrante][2 dígitos verificación]
            String b8 = digits.substring(1, 9).replaceFirst("^0+", "");
            String s2 = digits.substring(9, 11).replaceFirst("^0+", "");
            CarnetPair p13 = new CarnetPair(b8.isEmpty() ? "0" : b8, s2.isEmpty() ? "0" : s2);
            if (!contienePar(list, p13)) {
                list.add(p13);
            }
        } else if (digits.length() == 12) {
            // Estructura clásica Galeno / Sancor / Mutual: [8 dígitos base] [2 dígitos miembro] [2 dígitos verificación]
            String b8 = digits.substring(0, 8).replaceFirst("^0+", "");
            String s2 = digits.substring(8, 10).replaceFirst("^0+", "");
            CarnetPair p12 = new CarnetPair(b8.isEmpty() ? "0" : b8, s2.isEmpty() ? "0" : s2);
            if (!contienePar(list, p12)) {
                list.add(p12);
            }
        } else if (digits.length() == 11) {
            String b7 = digits.substring(0, 7).replaceFirst("^0+", "");
            String s2 = digits.substring(7, 9).replaceFirst("^0+", "");
            CarnetPair p11 = new CarnetPair(b7.isEmpty() ? "0" : b7, s2.isEmpty() ? "0" : s2);
            if (!contienePar(list, p11)) {
                list.add(p11);
            }
        } else if (digits.length() == 10) {
            String b8 = digits.substring(0, 8).replaceFirst("^0+", "");
            String s2 = digits.substring(8, 10).replaceFirst("^0+", "");
            CarnetPair p10 = new CarnetPair(b8.isEmpty() ? "0" : b8, s2.isEmpty() ? "0" : s2);
            if (!contienePar(list, p10)) {
                list.add(p10);
            }
        }

        // Variaciones con guiones o barras (OMINT, Swiss Medical, OSDE)
        if (clean.contains("-") || clean.contains("/")) {
            String[] parts = clean.split("[-/]");
            if (parts.length >= 2) {
                // Caso OMINT ej: 1-1871316-00-03-7 o 11871316/00
                if (parts[0].replaceAll("\\D", "").length() <= 2 && parts.length >= 3 && parts[1].replaceAll("\\D", "").length() >= 6) {
                    String p0 = parts[0].replaceAll("\\D", "");
                    String p1 = parts[1].replaceAll("\\D", "");
                    String p2 = parts[2].replaceAll("\\D", "").replaceFirst("^0+", "");
                    String s2 = p2.isEmpty() ? "0" : p2;

                    // Par con sólo número de afiliado principal
                    CarnetPair pAff = new CarnetPair(p1.replaceFirst("^0+", ""), s2);
                    if (!contienePar(list, pAff)) list.add(pAff);

                    // Par con prefijo + afiliado (11871316)
                    CarnetPair pFull = new CarnetPair((p0 + p1).replaceFirst("^0+", ""), s2);
                    if (!contienePar(list, pFull)) list.add(pFull);
                } else if (parts[0].replaceAll("\\D", "").length() >= 8) {
                    String p0 = parts[0].replaceAll("\\D", "");
                    String b = p0.substring(0, p0.length() - 2).replaceFirst("^0+", "");
                    String s = p0.substring(p0.length() - 2).replaceFirst("^0+", "");
                    CarnetPair pDash = new CarnetPair(b.isEmpty() ? "0" : b, s.isEmpty() ? "0" : s);
                    if (!contienePar(list, pDash)) list.add(pDash);
                } else if (parts.length >= 2) {
                    String b = parts[0].replaceAll("\\D", "").replaceFirst("^0+", "");
                    String s = parts[1].replaceAll("\\D", "").replaceFirst("^0+", "");
                    CarnetPair pDashParts = new CarnetPair(b.isEmpty() ? "0" : b, s.isEmpty() ? "0" : s);
                    if (!contienePar(list, pDashParts)) list.add(pDashParts);
                }
            }
        }

        // Si tenemos más de 6 dígitos continuos, agregar el núcleo numérico sin ceros iniciales
        if (digits.length() >= 6) {
            CarnetPair pCore = new CarnetPair(digits.replaceFirst("^0+", ""), "0");
            if (!contienePar(list, pCore)) list.add(pCore);
        }

        return list;
    }

    private boolean contienePar(List<CarnetPair> list, CarnetPair target) {
        for (CarnetPair cp : list) {
            if (cp.base.equalsIgnoreCase(target.base) && cp.sub.equalsIgnoreCase(target.sub)) {
                return true;
            }
        }
        return false;
    }

    private CarnetPair normalizarCarnet(String raw) {
        if (raw == null || raw.isBlank()) return new CarnetPair("", "0");
        String clean = raw.trim().replace(".", "").replace("-", "/");
        if (clean.contains("/")) {
            String[] parts = clean.split("/");
            String b = parts[0].replaceAll("\\D", "").replaceFirst("^0+", "");
            String s = parts.length > 1 ? parts[1].replaceAll("\\D", "").replaceFirst("^0+", "") : "0";
            return new CarnetPair(b, s.isEmpty() ? "0" : s);
        }
        String digits = clean.replaceAll("\\D", "");
        if (digits.length() >= 8) {
            String b = digits.substring(0, digits.length() - 2).replaceFirst("^0+", "");
            String s = digits.substring(digits.length() - 2).replaceFirst("^0+", "");
            return new CarnetPair(b, s.isEmpty() ? "0" : s);
        }
        return new CarnetPair(digits.replaceFirst("^0+", ""), "0");
    }

    private String normalizarNombre(String raw) {
        if (raw == null || raw.isBlank()) return "";
        String norm = Normalizer.normalize(raw, Normalizer.Form.NFD);
        norm = PATTERN_DIACRITICS.matcher(norm).replaceAll("").toUpperCase();
        return PATTERN_NON_ALNUM.matcher(norm).replaceAll("");
    }

    private List<String> obtenerTokensNombreLista(String raw) {
        if (raw == null || raw.isBlank()) return Collections.emptyList();
        String norm = Normalizer.normalize(raw, Normalizer.Form.NFD);
        norm = PATTERN_DIACRITICS.matcher(norm).replaceAll("").toUpperCase();
        String limpio = PATTERN_NON_ALNUM_RUN.matcher(norm).replaceAll(" ").trim();
        if (limpio.isEmpty()) return Collections.emptyList();
        String[] parts = PATTERN_WHITESPACE.split(limpio);
        List<String> significativos = new ArrayList<>(parts.length);
        for (String p : parts) {
            if (p.length() >= 2 && !PARTICULAS_NOMBRE.contains(p)) {
                significativos.add(p);
            }
        }
        if (!significativos.isEmpty()) {
            return significativos;
        }
        List<String> fallback = new ArrayList<>(parts.length);
        for (String p : parts) {
            if (!p.isEmpty()) fallback.add(p);
        }
        return fallback;
    }

    private String construirCanonicaDesdeTokens(List<String> tokens) {
        if (tokens == null || tokens.isEmpty()) return "";
        List<String> sorted = new ArrayList<>(tokens);
        Collections.sort(sorted);
        StringBuilder sb = new StringBuilder();
        for (String t : sorted) sb.append(t);
        return sb.toString();
    }

    private String normalizarNombreCanonica(String raw) {
        return construirCanonicaDesdeTokens(obtenerTokensNombreLista(raw));
    }

    private Set<String> obtenerTokensNombre(String raw) {
        List<String> tokens = obtenerTokensNombreLista(raw);
        if (tokens.isEmpty()) return Collections.emptySet();
        return new HashSet<>(tokens);
    }

    private boolean sonNombresEquivalentesMeta(String normA, String canA, Set<String> tokensA, AmbMeta meta) {
        if (meta == null || meta.normNombre.isEmpty()) return false;
        if (!canA.isEmpty() && canA.equals(meta.normCanonica)) {
            return true;
        }
        if (!tokensA.isEmpty() && !meta.tokensNombre.isEmpty()) {
            Set<String> menor = tokensA.size() <= meta.tokensNombre.size() ? tokensA : meta.tokensNombre;
            Set<String> mayor = tokensA.size() <= meta.tokensNombre.size() ? meta.tokensNombre : tokensA;

            if (menor.size() >= 2) {
                if (mayor.containsAll(menor)) {
                    return true;
                }
                Set<String> usados = new HashSet<>();
                boolean todosCoinciden = true;
                int exactos = 0;
                int difusos = 0;
                int minLenDifuso = Integer.MAX_VALUE;
                for (String tMin : menor) {
                    String matched = null;
                    if (mayor.contains(tMin) && !usados.contains(tMin)) {
                        matched = tMin;
                        exactos++;
                    } else if (tMin.length() >= 4) {
                        for (String tMay : mayor) {
                            if (!usados.contains(tMay) && tMay.length() >= 4 &&
                                (tMay.startsWith(tMin) || tMin.startsWith(tMay))) {
                                matched = tMay;
                                exactos++;
                                break;
                            }
                        }
                        // Tolerancia segura de 1 caracter (ej. ARAGANARAZ/ARGANARAZ, GISELLE/GISELE, AMALIA/ANALIA)
                        if (matched == null && tMin.length() >= 6 && difusos == 0) {
                            for (String tMay : mayor) {
                                if (!usados.contains(tMay) && tMay.length() >= 6 &&
                                    tMin.charAt(0) == tMay.charAt(0) && esDistanciaEdicionUno(tMin, tMay)) {
                                    matched = tMay;
                                    difusos++;
                                    minLenDifuso = Math.min(tMin.length(), tMay.length());
                                    break;
                                }
                            }
                        }
                    }
                    if (matched != null) {
                        usados.add(matched);
                    } else {
                        todosCoinciden = false;
                        break;
                    }
                }
                if (todosCoinciden && (difusos == 0 || exactos >= 2 || (exactos >= 1 && minLenDifuso >= 7))) {
                    return true;
                }
            }
        }
        return normA.length() >= 6 && meta.normNombre.length() >= 6 &&
               (normA.contains(meta.normNombre) || meta.normNombre.contains(normA));
    }

    private boolean sonNombresEquivalentes(String nomA, String nomB) {
        if (nomA == null || nomA.isBlank() || nomB == null || nomB.isBlank()) return false;

        List<String> listA = obtenerTokensNombreLista(nomA);
        List<String> listB = obtenerTokensNombreLista(nomB);
        String canA = construirCanonicaDesdeTokens(listA);
        String canB = construirCanonicaDesdeTokens(listB);
        if (!canA.isEmpty() && canA.equals(canB)) {
            return true;
        }

        Set<String> tokensA = listA.isEmpty() ? Collections.emptySet() : new HashSet<>(listA);
        Set<String> tokensB = listB.isEmpty() ? Collections.emptySet() : new HashSet<>(listB);
        if (!tokensA.isEmpty() && !tokensB.isEmpty()) {
            Set<String> menor = tokensA.size() <= tokensB.size() ? tokensA : tokensB;
            Set<String> mayor = tokensA.size() <= tokensB.size() ? tokensB : tokensA;

            if (menor.size() >= 2) {
                if (mayor.containsAll(menor)) {
                    return true;
                }
                // Coincidencia flexible por prefijo (ej: nombres truncados en columnas de PDF)
                Set<String> usados = new HashSet<>();
                boolean todosCoinciden = true;
                int exactos = 0;
                int difusos = 0;
                int minLenDifuso = Integer.MAX_VALUE;
                for (String tMin : menor) {
                    String matched = null;
                    if (mayor.contains(tMin) && !usados.contains(tMin)) {
                        matched = tMin;
                        exactos++;
                    } else if (tMin.length() >= 4) {
                        for (String tMay : mayor) {
                            if (!usados.contains(tMay) && tMay.length() >= 4 &&
                                (tMay.startsWith(tMin) || tMin.startsWith(tMay))) {
                                matched = tMay;
                                exactos++;
                                break;
                            }
                        }
                        // Tolerancia segura de 1 caracter (ej. ARAGANARAZ/ARGANARAZ, GISELLE/GISELE, AMALIA/ANALIA)
                        if (matched == null && tMin.length() >= 6 && difusos == 0) {
                            for (String tMay : mayor) {
                                if (!usados.contains(tMay) && tMay.length() >= 6 &&
                                    tMin.charAt(0) == tMay.charAt(0) && esDistanciaEdicionUno(tMin, tMay)) {
                                    matched = tMay;
                                    difusos++;
                                    minLenDifuso = Math.min(tMin.length(), tMay.length());
                                    break;
                                }
                            }
                        }
                    }
                    if (matched != null) {
                        usados.add(matched);
                    } else {
                        todosCoinciden = false;
                        break;
                    }
                }
                if (todosCoinciden && (difusos == 0 || exactos >= 2 || (exactos >= 1 && minLenDifuso >= 7))) {
                    return true;
                }
            }
        }

        String normA = normalizarNombre(nomA);
        String normB = normalizarNombre(nomB);
        return normA.length() >= 6 && normB.length() >= 6 &&
               (normA.contains(normB) || normB.contains(normA));
    }

    private boolean compartenAlgunTokenSignificativo(String nomA, String nomB) {
        return contarTokensSignificativosCompartidos(nomA, nomB) > 0;
    }

    private int contarTokensSignificativosCompartidos(String nomA, String nomB) {
        Set<String> tokensA = obtenerTokensNombre(nomA);
        Set<String> tokensB = obtenerTokensNombre(nomB);
        if (tokensA.isEmpty() || tokensB.isEmpty()) return 0;
        int count = 0;
        for (String t : tokensA) {
            if (t.length() >= 3 && tokensB.contains(t)) {
                count++;
            }
        }
        return count;
    }

    private AmbLiquidado resolverMatchPorFechaCodigoImporte(
            DebitoItemExtraidoDTO item,
            String fStr,
            String nCode,
            String nCodePrestador,
            Set<String> equivCodes,
            BigDecimal refAmtDCA,
            Map<String, List<AmbLiquidado>> byDateCodeAmt,
            Set<Integer> ambsAsignados) {
        if (fStr == null || fStr.isEmpty() || refAmtDCA == null || refAmtDCA.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        if ((nCode == null || nCode.isEmpty()) && (nCodePrestador == null || nCodePrestador.isEmpty())
                && (equivCodes == null || equivCodes.isEmpty())) {
            return null;
        }
        List<AmbLiquidado> candsDCA = Collections.emptyList();
        if (nCode != null && !nCode.isEmpty()) {
            candsDCA = byDateCodeAmt.getOrDefault(fStr + "|" + nCode + "|" + refAmtDCA, Collections.emptyList()).stream()
                    .filter(c -> !ambsAsignados.contains(c.getId()))
                    .toList();
        }
        if (candsDCA.isEmpty() && nCodePrestador != null && !nCodePrestador.isEmpty()) {
            candsDCA = byDateCodeAmt.getOrDefault(fStr + "|" + nCodePrestador + "|" + refAmtDCA, Collections.emptyList()).stream()
                    .filter(c -> !ambsAsignados.contains(c.getId()))
                    .toList();
        }
        if (candsDCA.isEmpty() && equivCodes != null && !equivCodes.isEmpty()) {
            List<AmbLiquidado> acumEquiv = new ArrayList<>();
            Set<Integer> vistos = new HashSet<>();
            for (String codEq : equivCodes) {
                for (AmbLiquidado c : byDateCodeAmt.getOrDefault(fStr + "|" + codEq + "|" + refAmtDCA, Collections.emptyList())) {
                    if (!ambsAsignados.contains(c.getId()) && vistos.add(c.getId())) {
                        acumEquiv.add(c);
                    }
                }
            }
            candsDCA = acumEquiv;
        }
        if (candsDCA.isEmpty()) {
            return null;
        }
        boolean sinPaciente = (item.getPaciente() == null || item.getPaciente().isBlank());
        if (candsDCA.size() == 1) {
            AmbLiquidado cand = candsDCA.get(0);
            if (sinPaciente ||
                sonNombresEquivalentes(item.getPaciente(), cand.getPaciente()) ||
                compartenAlgunTokenSignificativo(item.getPaciente(), cand.getPaciente())) {
                return cand;
            }
            return null;
        }
        if (sinPaciente) {
            return null;
        }
        // Si hay varias prestaciones iguales en el día (ej. varias Consultas de Guardia), filtrar primero por nombre equivalente
        List<AmbLiquidado> porNombreEq = candsDCA.stream()
                .filter(c -> sonNombresEquivalentes(item.getPaciente(), c.getPaciente()))
                .toList();
        if (porNombreEq.size() == 1) {
            return porNombreEq.get(0);
        }
        // O por coincidencia unívoca de al menos 2 tokens significativos de nombre (ej. nombre compuesto / apellido de casada)
        List<AmbLiquidado> porDosTokens = candsDCA.stream()
                .filter(c -> contarTokensSignificativosCompartidos(item.getPaciente(), c.getPaciente()) >= 2)
                .toList();
        if (porDosTokens.size() == 1) {
            return porDosTokens.get(0);
        }
        return null;
    }

    private static final Set<String> TOKENS_EFECTOR_INSTITUCIONAL = Set.of(
            "CL", "CLINICA", "CLINICAS", "INSTITUTO", "INSTITUTOS", "SANATORIO", "HOSPITAL",
            "POLICLINICO", "LABORATORIO", "DIAGNOSTICO", "ECOGRAFIA", "RADIOLOGIA", "TOMOGRAFIA",
            "RESONANCIA", "HEMODINAMIA", "CONSULTORIO", "CONSULTORIOS", "FUNDACION", "SRL"
    );

    private boolean esEfectorInstitucional(String medico) {
        if (medico == null || medico.isBlank()) {
            return true;
        }
        String norm = Normalizer.normalize(medico, Normalizer.Form.NFD);
        norm = PATTERN_DIACRITICS.matcher(norm).replaceAll("").toUpperCase(Locale.ROOT);
        String limpio = PATTERN_NON_ALNUM_RUN.matcher(norm).replaceAll(" ").trim();
        if (limpio.isEmpty()) {
            return true;
        }
        if ("GUARDIA".equals(limpio) || limpio.startsWith("GUARDIA ")
                || limpio.startsWith("CENTRO ") || limpio.contains("CENTRO MEDICO")
                || limpio.contains("MODELO DE MORON")
                || limpio.endsWith(" S A") || limpio.endsWith(" SA")) {
            return true;
        }
        for (String tok : PATTERN_WHITESPACE.split(limpio)) {
            if (TOKENS_EFECTOR_INSTITUCIONAL.contains(tok)) {
                return true;
            }
        }
        return false;
    }

    private boolean coincideNombreMedicoEstricto(String medA, String medB) {
        if (medA == null || medA.isBlank() || medB == null || medB.isBlank()) {
            return false;
        }
        if (esEfectorInstitucional(medA) || esEfectorInstitucional(medB)) {
            return false;
        }
        List<String> tokA = obtenerTokensNombreLista(medA);
        List<String> tokB = obtenerTokensNombreLista(medB);
        if (tokA.size() < 2 || tokB.size() < 2) {
            return false;
        }
        return sonNombresEquivalentes(medA, medB);
    }

    private boolean coincideMedicoEstricto(String medicoItem, AmbLiquidado amb) {
        if (medicoItem == null || medicoItem.isBlank() || amb == null || esEfectorInstitucional(medicoItem)) {
            return false;
        }
        return coincideNombreMedicoEstricto(medicoItem, amb.getMedico())
                || coincideNombreMedicoEstricto(medicoItem, amb.getEfector());
    }

    private boolean coincideCodigoConItem(String codAmbNorm, PendienteReevaluacion p) {
        if (codAmbNorm == null || codAmbNorm.isEmpty()) {
            return false;
        }
        return (!p.nCode.isEmpty() && codAmbNorm.equalsIgnoreCase(p.nCode))
                || (!p.nCodePrestador.isEmpty() && codAmbNorm.equalsIgnoreCase(p.nCodePrestador))
                || p.equivCodes.contains(codAmbNorm);
    }

    /**
     * Match automático seguro en Pasada 2 para integrantes del mismo grupo familiar
     * (típico caso de recién nacido autorizado bajo el carnet/nombre de la madre y facturado bajo su propio sub-miembro).
     * Exige coincidencia simultánea de: base de carnet familiar, fecha exacta, código (o equivalente),
     * importe exacto, médico efector coincidente en modo estricto y unicidad sin competencia con otros pendientes.
     */
    private AmbLiquidado resolverMatchPorGrupoFamiliarYMedico(
            PendienteReevaluacion p,
            BigDecimal refAmt,
            Map<String, List<AmbLiquidado>> byCarnetDate,
            Map<Integer, AmbMeta> metaById,
            Set<Integer> ambsAsignados,
            List<PendienteReevaluacion> sinResolver) {
        if (p == null || p.item == null || p.item.getFecha() == null
                || refAmt == null || refAmt.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        if (p.nCode.isEmpty() && p.nCodePrestador.isEmpty() && p.equivCodes.isEmpty()) {
            return null;
        }
        String medicoItem = p.item.getMedico();
        if (medicoItem == null || medicoItem.isBlank() || esEfectorInstitucional(medicoItem)) {
            return null;
        }

        String fStr = p.item.getFecha().toString();
        List<AmbLiquidado> candidatas = new ArrayList<>();
        Set<Integer> vistos = new HashSet<>();
        Set<String> basesValidas = new HashSet<>();

        for (CarnetPair pair : p.itemPairs) {
            if (pair.base == null || pair.base.length() < 4 || "0".equals(pair.base)) {
                continue;
            }
            basesValidas.add(pair.base);
            List<AmbLiquidado> porBase = byCarnetDate.get(pair.base + "|" + fStr);
            if (porBase == null || porBase.isEmpty()) {
                continue;
            }
            for (AmbLiquidado c : porBase) {
                if (c.getId() == null || ambsAsignados.contains(c.getId()) || !vistos.add(c.getId())) {
                    continue;
                }
                AmbMeta meta = metaById.get(c.getId());
                String codNorm = meta != null ? meta.normCode : normalizarCodigo(c.getCodigo());
                if (!coincideCodigoConItem(codNorm, p)) {
                    continue;
                }
                if (!coincideImporteAmb(c, refAmt, TOL_005)) {
                    continue;
                }
                if (!coincideMedicoEstricto(medicoItem, c)) {
                    continue;
                }
                candidatas.add(c);
            }
        }

        if (candidatas.size() != 1) {
            return null;
        }
        AmbLiquidado unica = candidatas.get(0);
        AmbMeta metaUnica = metaById.get(unica.getId());
        String codUnica = metaUnica != null ? metaUnica.normCode : normalizarCodigo(unica.getCodigo());

        // Evitar asignar arbitrariamente si otro ítem aún sin resolver en esta ronda compite por la misma prestación
        if (sinResolver != null) {
            for (PendienteReevaluacion otro : sinResolver) {
                if (otro == p || otro.item == null || !p.item.getFecha().equals(otro.item.getFecha())) {
                    continue;
                }
                boolean comparteBase = false;
                for (CarnetPair pairOtro : otro.itemPairs) {
                    if (pairOtro.base != null && basesValidas.contains(pairOtro.base)) {
                        comparteBase = true;
                        break;
                    }
                }
                if (!comparteBase) {
                    continue;
                }
                BigDecimal refOtro = otro.facAmt.compareTo(BigDecimal.ZERO) > 0 ? otro.facAmt : otro.debAmt;
                if (coincideCodigoConItem(codUnica, otro)
                        && coincideImporteAmb(unica, refOtro, TOL_005)
                        && coincideMedicoEstricto(otro.item.getMedico(), unica)) {
                    return null;
                }
            }
        }

        return unica;
    }

    /**
     * Match automático conservador en Pasada 2 para prestaciones con desfase de ±1 día (cruce de medianoche en guardia):
     * exige mismo paciente/carnet, ausencia de candidatas con igual código en la fecha exacta,
     * coincidencia simultánea de código (o equivalente) + importe exacto y unicidad sin competencia.
     */
    private AmbLiquidado resolverMatchUnicoPorDesfaseUnDia(
            PendienteReevaluacion p,
            BigDecimal refAmt,
            Map<String, List<AmbLiquidado>> byPatientAll,
            Map<String, List<AmbLiquidado>> byCarnetSubAll,
            Map<String, List<AmbLiquidado>> byCarnetBaseAll,
            Map<String, List<AmbMeta>> byPrefix4Meta,
            Map<String, List<AmbMeta>> byTokenMeta,
            List<AmbMeta> allAmbMetas,
            Map<Integer, AmbMeta> metaById,
            Set<Integer> ambsAsignados,
            List<PendienteReevaluacion> sinResolver) {
        if (p == null || p.item == null || p.item.getFecha() == null
                || refAmt == null || refAmt.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        if (p.nCode.isEmpty() && p.nCodePrestador.isEmpty() && p.equivCodes.isEmpty()) {
            return null;
        }

        if (tieneCandidataLibreMismoCodigoEnDia(p, metaById, ambsAsignados)) {
            return null;
        }

        List<AmbLiquidado> candsPaciente = obtenerCandidatasLibresPaciente(
                p, byPatientAll, byCarnetSubAll, byCarnetBaseAll, byPrefix4Meta, byTokenMeta, allAmbMetas, metaById, ambsAsignados);
        if (candsPaciente.isEmpty()) {
            return null;
        }

        LocalDate fechaItem = p.item.getFecha();
        List<AmbLiquidado> candidatas = new ArrayList<>();
        for (AmbLiquidado c : candsPaciente) {
            if (c.getId() == null || c.getFecha() == null) {
                continue;
            }
            if (Math.abs(ChronoUnit.DAYS.between(fechaItem, c.getFecha())) != 1L) {
                continue;
            }
            AmbMeta meta = metaById.get(c.getId());
            String codNorm = meta != null ? meta.normCode : normalizarCodigo(c.getCodigo());
            if (!coincideCodigoConItem(codNorm, p)) {
                continue;
            }
            if (!coincideImporteAmb(c, refAmt, TOL_005)) {
                continue;
            }
            candidatas.add(c);
        }

        if (candidatas.size() != 1) {
            return null;
        }
        AmbLiquidado unica = candidatas.get(0);
        AmbMeta metaUnica = metaById.get(unica.getId());
        String codUnica = metaUnica != null ? metaUnica.normCode : normalizarCodigo(unica.getCodigo());

        // Evitar asignar si otro ítem pendiente del mismo paciente/carnet compite por esta prestación
        if (sinResolver != null) {
            for (PendienteReevaluacion otro : sinResolver) {
                if (otro == p || otro.item == null || otro.item.getFecha() == null) {
                    continue;
                }
                if (Math.abs(ChronoUnit.DAYS.between(otro.item.getFecha(), unica.getFecha())) > 1L) {
                    continue;
                }
                if (!mismoPacienteOCarnet(p, otro)) {
                    continue;
                }
                BigDecimal refOtro = otro.facAmt.compareTo(BigDecimal.ZERO) > 0 ? otro.facAmt : otro.debAmt;
                if (coincideCodigoConItem(codUnica, otro) && coincideImporteAmb(unica, refOtro, TOL_005)) {
                    return null;
                }
            }
        }

        return unica;
    }

    /**
     * Match automático conservador en Pasada 2 cuando una práctica o módulo no agrupado
     * aparece partido en >= 2 líneas del mismo código y paciente en otra fecha de la factura
     * cuya suma coincide exactamente con el monto del débito/facturado y existe una única fecha candidata.
     */
    private SubsetMatch resolverMatchModuloMultiLineaEnOtraFecha(
            PendienteReevaluacion p,
            BigDecimal refAmt,
            Map<String, List<AmbLiquidado>> byPatientAll,
            Map<String, List<AmbLiquidado>> byCarnetSubAll,
            Map<String, List<AmbLiquidado>> byCarnetBaseAll,
            Map<String, List<AmbMeta>> byPrefix4Meta,
            Map<String, List<AmbMeta>> byTokenMeta,
            List<AmbMeta> allAmbMetas,
            Map<Integer, AmbMeta> metaById,
            Set<Integer> ambsAsignados,
            List<PendienteReevaluacion> sinResolver) {
        if (p == null || p.item == null || p.item.getFecha() == null
                || refAmt == null || refAmt.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        if ((p.nCode.isEmpty() && p.nCodePrestador.isEmpty() && p.equivCodes.isEmpty())
                || esCapituloAgrupado(p.item.getCodigo(), p.item.getDescripcion())) {
            return null;
        }
        if (tieneCandidataLibreMismoCodigoEnDia(p, metaById, ambsAsignados)) {
            return null;
        }

        List<AmbLiquidado> candsPaciente = obtenerCandidatasLibresPaciente(
                p, byPatientAll, byCarnetSubAll, byCarnetBaseAll, byPrefix4Meta, byTokenMeta, allAmbMetas, metaById, ambsAsignados);
        if (candsPaciente.isEmpty()) {
            return null;
        }

        Map<LocalDate, List<AmbLiquidado>> porFecha = new LinkedHashMap<>();
        for (AmbLiquidado c : candsPaciente) {
            if (c.getId() == null || c.getFecha() == null) {
                continue;
            }
            AmbMeta meta = metaById.get(c.getId());
            String codNorm = meta != null ? meta.normCode : normalizarCodigo(c.getCodigo());
            if (coincideCodigoConItem(codNorm, p)) {
                porFecha.computeIfAbsent(c.getFecha(), k -> new ArrayList<>()).add(c);
            }
        }

        List<SubsetMatch> matchesPorFecha = new ArrayList<>();
        BigDecimal tolExacta = BigDecimal.valueOf(1.00);
        BigDecimal tolSubset = BigDecimal.valueOf(0.50);
        for (List<AmbLiquidado> grupo : porFecha.values()) {
            grupo = filtrarPriorizandoConValor(grupo);
            if (grupo.size() < 2) {
                continue;
            }
            SubsetMatch matchDia = evaluarSumaCompletaOSubsetMultiLinea(grupo, refAmt, tolExacta, tolSubset);
            if (matchDia != null) {
                matchesPorFecha.add(matchDia);
                if (matchesPorFecha.size() > 1) {
                    return null;
                }
            }
        }

        if (matchesPorFecha.size() != 1) {
            return null;
        }
        SubsetMatch ganador = matchesPorFecha.get(0);
        if (tieneCompetidorPendienteMismoCodigo(p, ganador.items, metaById, sinResolver)) {
            return null;
        }
        return ganador;
    }

    private boolean tieneCandidataLibreMismoCodigoEnDia(
            PendienteReevaluacion p,
            Map<Integer, AmbMeta> metaById,
            Set<Integer> ambsAsignados) {
        for (AmbLiquidado cDia : p.candsDelDia) {
            if (cDia.getId() != null && !ambsAsignados.contains(cDia.getId())) {
                AmbMeta meta = metaById.get(cDia.getId());
                String codNorm = meta != null ? meta.normCode : normalizarCodigo(cDia.getCodigo());
                if (coincideCodigoConItem(codNorm, p)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean mismoPacienteOCarnet(PendienteReevaluacion a, PendienteReevaluacion b) {
        return (!a.pNormCanonica.isEmpty() && a.pNormCanonica.equals(b.pNormCanonica))
                || (!a.cp.base.isEmpty() && a.cp.base.equals(b.cp.base));
    }

    private SubsetMatch evaluarSumaCompletaOSubsetMultiLinea(
            List<AmbLiquidado> grupo,
            BigDecimal refAmt,
            BigDecimal tolExacta,
            BigDecimal tolSubset) {
        BigDecimal sumTotal = grupo.stream()
                .map(c -> obtenerImporteBaseSubset(c, false))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (sumTotal.subtract(refAmt).abs().compareTo(tolExacta) <= 0) {
            return new SubsetMatch(grupo, false);
        }
        BigDecimal sumNeto = grupo.stream()
                .map(c -> obtenerImporteBaseSubset(c, true))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (sumNeto.compareTo(BigDecimal.ZERO) > 0
                && sumNeto.subtract(refAmt).abs().compareTo(tolExacta) <= 0) {
            return new SubsetMatch(grupo, true);
        }
        SubsetMatch sub = buscarSubconjuntoTotalONeto(grupo, refAmt, tolSubset);
        return (sub != null && sub.items.size() >= 2) ? sub : null;
    }

    private boolean tieneCompetidorPendienteMismoCodigo(
            PendienteReevaluacion p,
            List<AmbLiquidado> itemsGanadores,
            Map<Integer, AmbMeta> metaById,
            List<PendienteReevaluacion> sinResolver) {
        if (sinResolver == null || itemsGanadores.isEmpty()) {
            return false;
        }
        for (PendienteReevaluacion otro : sinResolver) {
            if (otro == p || otro.item == null || !mismoPacienteOCarnet(p, otro)) {
                continue;
            }
            for (AmbLiquidado amb : itemsGanadores) {
                AmbMeta meta = metaById.get(amb.getId());
                String codAmb = meta != null ? meta.normCode : normalizarCodigo(amb.getCodigo());
                if (coincideCodigoConItem(codAmb, otro)) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Búsqueda de sugerencia (NO match automático) por fecha exacta + código (o equivalente)
     * + importe exacto + médico efector coincidente en modo estricto cuando queda una única prestación libre.
     */
    private AmbLiquidado buscarSugerenciaUnicaPorFechaCodigoImporteMedico(
            PendienteReevaluacion p,
            BigDecimal refAmt,
            Map<String, List<AmbMeta>> byDateMeta,
            Set<Integer> ambsAsignados) {
        if (p == null || p.item == null || p.item.getFecha() == null
                || refAmt == null || refAmt.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        if (p.nCode.isEmpty() && p.nCodePrestador.isEmpty() && p.equivCodes.isEmpty()) {
            return null;
        }
        String medicoItem = p.item.getMedico();
        if (medicoItem == null || medicoItem.isBlank() || esEfectorInstitucional(medicoItem)) {
            return null;
        }

        List<AmbMeta> delDia = byDateMeta.get(p.item.getFecha().toString());
        if (delDia == null || delDia.isEmpty()) {
            return null;
        }

        AmbLiquidado unica = null;
        for (AmbMeta meta : delDia) {
            if (meta.id == null || ambsAsignados.contains(meta.id)) {
                continue;
            }
            if (!coincideCodigoConItem(meta.normCode, p)) {
                continue;
            }
            if (!coincideImporteAmb(meta.amb, refAmt, TOL_005)) {
                continue;
            }
            if (!coincideMedicoEstricto(medicoItem, meta.amb)) {
                continue;
            }
            if (unica != null) {
                // Hay más de una prestación libre con igual fecha, código, importe y médico: no sugerir arbitrariamente
                return null;
            }
            unica = meta.amb;
        }
        return unica;
    }

    private Set<String> obtenerCodigosEquivalentes(
            EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura equivCodigos,
            String nCode,
            String nCodePrestador) {
        if (equivCodigos == null || equivCodigos.estaVacio()) {
            return Collections.emptySet();
        }
        Set<String> res = null;
        if (nCode != null && !nCode.isEmpty()) {
            Set<String> s1 = equivCodigos.obtenerCodigosEquivalentesNorm(nCode);
            if (!s1.isEmpty()) {
                res = new LinkedHashSet<>(s1);
            }
        }
        if (nCodePrestador != null && !nCodePrestador.isEmpty() && !nCodePrestador.equals(nCode)) {
            Set<String> s2 = equivCodigos.obtenerCodigosEquivalentesNorm(nCodePrestador);
            if (!s2.isEmpty()) {
                if (res == null) {
                    res = new LinkedHashSet<>(s2);
                } else {
                    res.addAll(s2);
                }
            }
        }
        return res != null ? res : Collections.emptySet();
    }

    private boolean coincideEspecialidadEquivalencia(
            EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura equivCodigos,
            String nCode,
            String nCodePrestador,
            AmbLiquidado amb) {
        if (equivCodigos == null || equivCodigos.estaVacio() || amb == null) {
            return false;
        }
        String ambCodeNorm = normalizarCodigo(amb.getCodigo());
        if (ambCodeNorm.isEmpty()) {
            return false;
        }
        String espeAmb = (amb.getServEspe() != null && !amb.getServEspe().isBlank())
                ? amb.getServEspe()
                : amb.getEspecialidad();
        if (espeAmb == null || espeAmb.isBlank()) {
            return false;
        }
        if (nCode != null && !nCode.isEmpty() && equivCodigos.coincideEspecialidad(nCode, ambCodeNorm, espeAmb)) {
            return true;
        }
        return nCodePrestador != null && !nCodePrestador.isEmpty()
                && equivCodigos.coincideEspecialidad(nCodePrestador, ambCodeNorm, espeAmb);
    }

    private AmbLiquidado seleccionarCandidataEquivalente(
            List<AmbLiquidado> candsEquiv,
            DebitoItemExtraidoDTO item,
            String nCode,
            String nCodePrestador,
            BigDecimal refAmt,
            EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura equivCodigos,
            Map<Integer, AmbMeta> metaById) {
        if (candsEquiv == null || candsEquiv.isEmpty()) {
            return null;
        }
        if (candsEquiv.size() == 1) {
            return candsEquiv.get(0);
        }
        List<AmbLiquidado> pool = filtrarPriorizandoConValor(candsEquiv);
        if (pool.size() == 1) {
            return pool.get(0);
        }
        List<AmbLiquidado> porEspe = pool.stream()
                .filter(c -> coincideEspecialidadEquivalencia(equivCodigos, nCode, nCodePrestador, c))
                .toList();
        if (porEspe.size() == 1) {
            return porEspe.get(0);
        }
        if (!porEspe.isEmpty()) {
            pool = filtrarPriorizandoConValor(porEspe);
            if (pool.size() == 1) {
                return pool.get(0);
            }
        }
        if (refAmt != null && refAmt.compareTo(BigDecimal.ZERO) > 0) {
            List<AmbLiquidado> porImp = pool.stream()
                    .filter(c -> coincideImporteAmb(c, refAmt, TOL_005))
                    .toList();
            if (porImp.size() == 1) {
                return porImp.get(0);
            }
            if (!porImp.isEmpty()) {
                pool = porImp;
            }
        }
        if (item.getCantidad() != null) {
            List<AmbLiquidado> porCant = filtrarPorCantidad(pool, item.getCantidad());
            if (porCant.size() == 1) {
                return porCant.get(0);
            }
            if (!porCant.isEmpty()) {
                pool = porCant;
            }
        }
        AmbLiquidado porMarcador = seleccionarUnicoPorMarcadorClinico(item.getDescripcion(), pool);
        if (porMarcador != null) {
            return porMarcador;
        }
        AmbLiquidado porDesc = seleccionarUnicoPorDescripcion(item.getDescripcion(), pool);
        if (porDesc != null) {
            return porDesc;
        }
        if (sonTodosDuplicadosIdenticos(pool, metaById)) {
            return pool.stream()
                    .min(Comparator.comparing(c -> c.getId() != null ? c.getId() : Integer.MAX_VALUE))
                    .orElse(pool.get(0));
        }
        return null;
    }

    private boolean sonTodosDuplicadosIdenticos(List<AmbLiquidado> candidatas, Map<Integer, AmbMeta> metaById) {
        if (candidatas == null || candidatas.size() < 2) {
            return false;
        }
        AmbLiquidado primero = candidatas.get(0);
        AmbMeta m0 = primero.getId() != null ? metaById.get(primero.getId()) : null;
        String cod0 = m0 != null ? m0.normCode : normalizarCodigo(primero.getCodigo());
        BigDecimal tot0 = m0 != null ? m0.totalScaled : (primero.getTotal() != null ? primero.getTotal().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
        BigDecimal neto0 = m0 != null ? m0.netoScaled : (primero.getTotalNeto() != null ? primero.getTotalNeto().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
        if (cod0.isEmpty()) {
            return false;
        }
        for (int i = 1; i < candidatas.size(); i++) {
            AmbLiquidado c = candidatas.get(i);
            AmbMeta mc = c.getId() != null ? metaById.get(c.getId()) : null;
            String codC = mc != null ? mc.normCode : normalizarCodigo(c.getCodigo());
            BigDecimal totC = mc != null ? mc.totalScaled : (c.getTotal() != null ? c.getTotal().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
            BigDecimal netoC = mc != null ? mc.netoScaled : (c.getTotalNeto() != null ? c.getTotalNeto().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
            if (!cod0.equalsIgnoreCase(codC)) {
                return false;
            }
            if (tot0.subtract(totC).abs().compareTo(TOL_005) > 0
                    || neto0.subtract(netoC).abs().compareTo(TOL_005) > 0) {
                return false;
            }
        }
        return true;
    }

    /**
     * Desempata candidatas de igual importe cuando exactamente UNA candidata comparte términos
     * significativos con la descripción del débito y todas las demás tienen puntaje 0
     * (evita falsos positivos entre estudios similares como RMN de Cerebro vs RMN de Columna).
     */
    private AmbLiquidado seleccionarUnicoPorDescripcionExclusiva(String descripcionItem, List<AmbLiquidado> candidatas) {
        if (descripcionItem == null || descripcionItem.isBlank() || candidatas == null || candidatas.size() < 2) {
            return null;
        }
        AmbLiquidado mejor = null;
        int mejorScore = 0;
        int segundoScore = 0;
        for (AmbLiquidado c : candidatas) {
            int sc = calcularPuntajeDescripcion(descripcionItem, c.getDescripcion());
            if (sc > mejorScore) {
                segundoScore = mejorScore;
                mejorScore = sc;
                mejor = c;
            } else if (sc > segundoScore) {
                segundoScore = sc;
            }
        }
        return (mejor != null && mejorScore > 0 && segundoScore == 0) ? mejor : null;
    }

    private List<AmbLiquidado> obtenerCandidatasLibresPaciente(
            PendienteReevaluacion p,
            Map<String, List<AmbLiquidado>> byPatientAll,
            Map<String, List<AmbLiquidado>> byCarnetSubAll,
            Map<String, List<AmbLiquidado>> byCarnetBaseAll,
            Map<String, List<AmbMeta>> byPrefix4Meta,
            Map<String, List<AmbMeta>> byTokenMeta,
            List<AmbMeta> allAmbMetas,
            Map<Integer, AmbMeta> metaById,
            Set<Integer> ambsAsignados) {
        List<AmbLiquidado> candsPaciente = new ArrayList<>();
        Set<Integer> vistos = new HashSet<>();

        if (!p.pNormCanonica.isEmpty() && byPatientAll.containsKey(p.pNormCanonica)) {
            for (AmbLiquidado amb : byPatientAll.get(p.pNormCanonica)) {
                if (!ambsAsignados.contains(amb.getId()) && vistos.add(amb.getId())) {
                    candsPaciente.add(amb);
                }
            }
        }
        if (!p.pNorm.isEmpty() && !p.pNorm.equals(p.pNormCanonica) && byPatientAll.containsKey(p.pNorm)) {
            for (AmbLiquidado amb : byPatientAll.get(p.pNorm)) {
                if (!ambsAsignados.contains(amb.getId()) && vistos.add(amb.getId())) {
                    candsPaciente.add(amb);
                }
            }
        }
        for (CarnetPair pair : p.itemPairs) {
            if (pair.base != null && !pair.base.isBlank()) {
                List<AmbLiquidado> porSub = byCarnetSubAll.get(pair.base + "|" + pair.sub);
                if (porSub != null) {
                    for (AmbLiquidado amb : porSub) {
                        if (!ambsAsignados.contains(amb.getId()) && vistos.add(amb.getId())) {
                            candsPaciente.add(amb);
                        }
                    }
                }
            }
        }
        if (candsPaciente.isEmpty()) {
            for (CarnetPair pair : p.itemPairs) {
                if (pair.base != null && !pair.base.isBlank() && byCarnetBaseAll.containsKey(pair.base)) {
                    for (AmbLiquidado amb : byCarnetBaseAll.get(pair.base)) {
                        if (!ambsAsignados.contains(amb.getId())) {
                            AmbMeta meta = amb.getId() != null ? metaById.get(amb.getId()) : null;
                            boolean compatible = p.pNorm.isEmpty()
                                    || amb.getPaciente() == null || amb.getPaciente().isBlank()
                                    || (meta != null && sonNombresEquivalentesMeta(p.pNorm, p.pNormCanonica, p.itemTokensSet, meta));
                            if (compatible && vistos.add(amb.getId())) {
                                candsPaciente.add(amb);
                            }
                        }
                    }
                }
            }
        }
        if (candsPaciente.isEmpty() && !p.pNorm.isEmpty()) {
            Set<Integer> evaluadosFlex = new HashSet<>();
            for (String tok : p.itemTokensSet) {
                if (tok.length() >= 4) {
                    List<AmbMeta> prefList = byPrefix4Meta.get(tok.substring(0, 4));
                    if (prefList != null) {
                        for (AmbMeta meta : prefList) {
                            if (!ambsAsignados.contains(meta.id) && evaluadosFlex.add(meta.id)
                                    && sonNombresEquivalentesMeta(p.pNorm, p.pNormCanonica, p.itemTokensSet, meta)
                                    && vistos.add(meta.id)) {
                                candsPaciente.add(meta.amb);
                            }
                        }
                    }
                } else if (tok.length() >= 2) {
                    List<AmbMeta> tokList = byTokenMeta.get(tok);
                    if (tokList != null) {
                        for (AmbMeta meta : tokList) {
                            if (!ambsAsignados.contains(meta.id) && evaluadosFlex.add(meta.id)
                                    && sonNombresEquivalentesMeta(p.pNorm, p.pNormCanonica, p.itemTokensSet, meta)
                                    && vistos.add(meta.id)) {
                                candsPaciente.add(meta.amb);
                            }
                        }
                    }
                }
            }
            if (candsPaciente.isEmpty() && p.itemTokensSet.size() <= 1 && p.pNorm.length() >= 6) {
                for (AmbMeta meta : allAmbMetas) {
                    if (!ambsAsignados.contains(meta.id)
                            && sonNombresEquivalentesMeta(p.pNorm, p.pNormCanonica, p.itemTokensSet, meta)
                            && vistos.add(meta.id)) {
                        candsPaciente.add(meta.amb);
                    }
                }
            }
        }
        return candsPaciente;
    }

    /**
     * Para facturas de Internados únicamente: cuando el financiador informa la fecha de ingreso
     * pero la prestación se liquidó en otro día de la internación, busca una candidata libre UNÍVOCA
     * del mismo paciente dentro del rango de la internación (fecha_ingreso..fecha_egreso o ±7 días)
     * con coincidencia exacta de importe (o código/equivalente + importe).
     */
    private AmbLiquidado resolverMatchEnRangoInternacion(
            PendienteReevaluacion p,
            BigDecimal refAmt,
            Map<String, List<AmbLiquidado>> byPatientAll,
            Map<String, List<AmbLiquidado>> byCarnetSubAll,
            Map<String, List<AmbLiquidado>> byCarnetBaseAll,
            Map<String, List<AmbMeta>> byPrefix4Meta,
            Map<String, List<AmbMeta>> byTokenMeta,
            List<AmbMeta> allAmbMetas,
            Map<Integer, AmbMeta> metaById,
            Set<Integer> ambsAsignados) {
        List<AmbLiquidado> candsPaciente = obtenerCandidatasLibresPaciente(
                p, byPatientAll, byCarnetSubAll, byCarnetBaseAll, byPrefix4Meta, byTokenMeta, allAmbMetas, metaById, ambsAsignados);
        if (candsPaciente.isEmpty()) {
            return null;
        }

        LocalDate fechaItem = p.item.getFecha();
        List<AmbLiquidado> enRangoMismoImporte = candsPaciente.stream()
                .filter(c -> estaEnRangoInternacion(fechaItem, c))
                .filter(c -> coincideImporteAmb(c, refAmt, TOL_005))
                .toList();
        if (enRangoMismoImporte.isEmpty()) {
            return null;
        }

        // Priorizar coincidencia de código directo o equivalente + importe
        List<AmbLiquidado> conCodigo = enRangoMismoImporte.stream()
                .filter(c -> {
                    String codNorm = normalizarCodigo(c.getCodigo());
                    return (!p.nCode.isEmpty() && codNorm.equalsIgnoreCase(p.nCode))
                            || (!p.nCodePrestador.isEmpty() && codNorm.equalsIgnoreCase(p.nCodePrestador))
                            || p.equivCodes.contains(codNorm);
                })
                .toList();
        if (conCodigo.size() == 1) {
            return conCodigo.get(0);
        }

        // Si existe exactamente UNA prestación libre con ese importe exacto en el rango de internación
        return enRangoMismoImporte.size() == 1 ? enRangoMismoImporte.get(0) : null;
    }

    /**
     * Para facturas de Internados únicamente y débitos agrupados de insumos/descartables (ej. Mat.descartable):
     * cuando el financiador informa la fecha de ingreso/orden pero los descartables fueron liquidados en otro día
     * de la internación, busca una combinación exacta (Subset Sum por Total o Total Neto) agrupada por fecha
     * dentro del rango de la internación. Solo acepta el resultado si existe una fecha ganadora unívoca.
     */
    private SubsetMatch resolverSubsetEnRangoInternacion(
            PendienteReevaluacion p,
            BigDecimal refAmt,
            Map<String, List<AmbLiquidado>> byPatientAll,
            Map<String, List<AmbLiquidado>> byCarnetSubAll,
            Map<String, List<AmbLiquidado>> byCarnetBaseAll,
            Map<String, List<AmbMeta>> byPrefix4Meta,
            Map<String, List<AmbMeta>> byTokenMeta,
            List<AmbMeta> allAmbMetas,
            Map<Integer, AmbMeta> metaById,
            Set<Integer> ambsAsignados) {
        List<AmbLiquidado> candsPaciente = obtenerCandidatasLibresPaciente(
                p, byPatientAll, byCarnetSubAll, byCarnetBaseAll, byPrefix4Meta, byTokenMeta, allAmbMetas, metaById, ambsAsignados);
        if (candsPaciente.isEmpty()) {
            return null;
        }

        LocalDate fechaItem = p.item.getFecha();
        Map<LocalDate, List<AmbLiquidado>> insumosPorFecha = new LinkedHashMap<>();
        for (AmbLiquidado c : candsPaciente) {
            if (c.getFecha() != null && estaEnRangoInternacion(fechaItem, c) && esInsumoOMedicamento(c)) {
                insumosPorFecha.computeIfAbsent(c.getFecha(), k -> new ArrayList<>()).add(c);
            }
        }
        if (insumosPorFecha.isEmpty()) {
            return null;
        }

        SubsetMatch mejorMatch = null;
        long mejorDistDias = Long.MAX_VALUE;
        boolean empateDistancia = false;

        for (Map.Entry<LocalDate, List<AmbLiquidado>> entry : insumosPorFecha.entrySet()) {
            SubsetMatch match = buscarSubconjuntoTotalONeto(entry.getValue(), refAmt, BigDecimal.valueOf(0.50));
            if (match == null || match.items.isEmpty()) {
                continue;
            }
            long dist = Math.abs(ChronoUnit.DAYS.between(fechaItem, entry.getKey()));
            if (mejorMatch == null || dist < mejorDistDias) {
                mejorMatch = match;
                mejorDistDias = dist;
                empateDistancia = false;
            } else if (dist == mejorDistDias) {
                empateDistancia = true;
            }
        }

        return empateDistancia ? null : mejorMatch;
    }

    private boolean estaEnRangoInternacion(LocalDate fechaItem, AmbLiquidado amb) {
        if (fechaItem == null || amb == null) {
            return false;
        }
        LocalDate fIng = amb.getFechaIngreso();
        LocalDate fEgr = amb.getFechaEgreso();
        LocalDate fPrest = amb.getFecha();
        if (fIng != null || fEgr != null) {
            LocalDate desde = (fIng != null ? fIng : (fPrest != null ? fPrest : fechaItem)).minusDays(1);
            LocalDate hasta = (fEgr != null ? fEgr : (fPrest != null ? fPrest.plusDays(7) : fechaItem.plusDays(7))).plusDays(1);
            if (!fechaItem.isBefore(desde) && !fechaItem.isAfter(hasta)) {
                return true;
            }
        }
        return fPrest != null && Math.abs(ChronoUnit.DAYS.between(fechaItem, fPrest)) <= 7;
    }

    /**
     * Desempata candidatas de igual importe en el mismo día cuando la descripción del ítem
     * contiene un marcador clínico diferenciador (ej. IGA vs IGG, IGM, T3 vs T4, HDL vs LDL)
     * que coincide de forma unívoca con exactamente una candidata que además comparte términos base.
     */
    private AmbLiquidado seleccionarUnicoPorMarcadorClinico(String descripcionItem, List<AmbLiquidado> candidatas) {
        if (descripcionItem == null || descripcionItem.isBlank() || candidatas == null || candidatas.size() < 2) {
            return null;
        }
        Set<String> tokensItem = extraerTokensDescripcion(descripcionItem);
        Set<String> marcadoresItem = new HashSet<>();
        Set<String> baseItem = new HashSet<>();
        for (String tok : tokensItem) {
            if (MARCADORES_CLINICOS_CORTOS.contains(tok)) {
                marcadoresItem.add(tok);
            } else {
                baseItem.add(tok);
            }
        }
        if (marcadoresItem.isEmpty() || baseItem.isEmpty()) {
            return null;
        }

        List<AmbLiquidado> coincidentes = new ArrayList<>();
        for (AmbLiquidado c : candidatas) {
            if (c.getDescripcion() == null || c.getDescripcion().isBlank()) {
                continue;
            }
            Set<String> tokensAmb = extraerTokensDescripcion(c.getDescripcion());
            String ambNorm = normalizarTextoSinAcentos(c.getDescripcion());
            boolean coincideMarcador = false;
            for (String m : marcadoresItem) {
                if (tokensAmb.contains(m)) {
                    coincideMarcador = true;
                    break;
                }
            }
            if (!coincideMarcador) {
                continue;
            }
            boolean coincideBase = false;
            for (String b : baseItem) {
                if (tokensAmb.contains(b) || (b.length() >= 5 && ambNorm.contains(b))) {
                    coincideBase = true;
                    break;
                }
            }
            if (coincideBase) {
                coincidentes.add(c);
            }
        }
        return coincidentes.size() == 1 ? coincidentes.get(0) : null;
    }

    private AmbLiquidado seleccionarUnicoPorDescripcion(String descripcionItem, List<AmbLiquidado> candidatas) {
        if (descripcionItem == null || descripcionItem.isBlank() || candidatas == null || candidatas.size() < 2) {
            return null;
        }
        AmbLiquidado mejor = null;
        int mejorScore = 0;
        int segundoScore = 0;
        for (AmbLiquidado c : candidatas) {
            int sc = calcularPuntajeDescripcion(descripcionItem, c.getDescripcion());
            if (sc > mejorScore) {
                segundoScore = mejorScore;
                mejorScore = sc;
                mejor = c;
            } else if (sc > segundoScore) {
                segundoScore = sc;
            }
        }
        return (mejor != null && mejorScore > 0 && mejorScore > segundoScore) ? mejor : null;
    }

    private int calcularPuntajeDescripcion(String descItem, String descAmb) {
        if (descItem == null || descItem.isBlank() || descAmb == null || descAmb.isBlank()) {
            return 0;
        }
        Set<String> tokensItem = extraerTokensDescripcion(descItem);
        if (tokensItem.isEmpty()) {
            return 0;
        }
        String ambNorm = normalizarTextoSinAcentos(descAmb);
        Set<String> tokensAmb = extraerTokensDescripcion(descAmb);
        int score = 0;
        for (String tok : tokensItem) {
            if (tokensAmb.contains(tok)) {
                score += MARCADORES_CLINICOS_CORTOS.contains(tok) ? 3 : 2;
            } else if (tok.length() >= 5 && ambNorm.contains(tok)) {
                score += 1;
            }
        }
        return score;
    }

    private Set<String> extraerTokensDescripcion(String raw) {
        if (raw == null || raw.isBlank()) {
            return Collections.emptySet();
        }
        String norm = normalizarTextoSinAcentos(raw);
        String[] parts = PATTERN_NON_ALNUM_RUN.split(norm);
        Set<String> tokens = new HashSet<>();
        for (String p : parts) {
            if (p.isEmpty() || STOPWORDS_DESCRIPCION.contains(p)) {
                continue;
            }
            if (p.length() >= 4 || MARCADORES_CLINICOS_CORTOS.contains(p)) {
                tokens.add(p);
            }
        }
        return tokens;
    }

    private AmbLiquidado buscarInsumoUnicoPorObservacion(String observaciones, BigDecimal debAmt, List<AmbLiquidado> insumosLibres) {
        if (observaciones == null || observaciones.isBlank() || insumosLibres == null || insumosLibres.isEmpty()) {
            return null;
        }
        String obsNorm = normalizarTextoSinAcentos(observaciones);
        Set<String> obsTokens = new HashSet<>();
        for (String p : PATTERN_NON_ALNUM_RUN.split(obsNorm)) {
            if (p.length() >= 4 && !STOPWORDS_DESCRIPCION.contains(p)) {
                obsTokens.add(p);
            }
        }
        if (obsTokens.isEmpty()) {
            return null;
        }

        List<AmbLiquidado> coincidencias = new ArrayList<>();
        for (AmbLiquidado c : insumosLibres) {
            if (c.getDescripcion() == null || c.getDescripcion().isBlank()) {
                continue;
            }
            BigDecimal maxImp = BigDecimal.ZERO;
            if (c.getTotal() != null && c.getTotal().compareTo(maxImp) > 0) {
                maxImp = c.getTotal();
            }
            if (c.getTotalNeto() != null && c.getTotalNeto().compareTo(maxImp) > 0) {
                maxImp = c.getTotalNeto();
            }
            if (debAmt != null && debAmt.compareTo(BigDecimal.ZERO) > 0
                    && maxImp.add(TOL_005).compareTo(debAmt) < 0) {
                continue;
            }
            String descNorm = normalizarTextoSinAcentos(c.getDescripcion());
            boolean hit = false;
            for (String p : PATTERN_NON_ALNUM_RUN.split(descNorm)) {
                if (p.length() >= 4 && !STOPWORDS_DESCRIPCION.contains(p) && obsTokens.contains(p)) {
                    hit = true;
                    break;
                }
            }
            if (hit) {
                coincidencias.add(c);
            }
        }
        return coincidencias.size() == 1 ? coincidencias.get(0) : null;
    }

    private static String normalizarTextoSinAcentos(String raw) {
        String norm = Normalizer.normalize(raw, Normalizer.Form.NFD);
        return PATTERN_DIACRITICS.matcher(norm).replaceAll("").toUpperCase(Locale.ROOT);
    }

    private static boolean esDistanciaEdicionUno(String a, String b) {
        int lenA = a.length();
        int lenB = b.length();
        if (Math.abs(lenA - lenB) > 1) {
            return false;
        }
        int i = 0;
        int j = 0;
        int diffs = 0;
        while (i < lenA && j < lenB) {
            if (a.charAt(i) == b.charAt(j)) {
                i++;
                j++;
            } else {
                if (++diffs > 1) {
                    return false;
                }
                if (lenA > lenB) {
                    i++;
                } else if (lenB > lenA) {
                    j++;
                } else {
                    i++;
                    j++;
                }
            }
        }
        if (i < lenA || j < lenB) {
            diffs++;
        }
        return diffs == 1;
    }

    private String normalizarCodigo(String raw) {
        if (raw == null || raw.isBlank()) return "";
        String s = raw.trim().toUpperCase().replace(".", "");
        Matcher m = PATTERN_CODIGO_ALFANUM.matcher(s);
        String code = m.find() ? m.group(1) : s;
        String sinCeros = PATTERN_LEADING_ZEROS.matcher(code).replaceFirst("");
        return sinCeros.isEmpty() ? "0" : sinCeros;
    }

    private boolean esCapituloMedicacionGuardia(String desc) {
        if (desc == null || desc.isBlank()) {
            return false;
        }
        String d = normalizarTextoSinAcentos(desc).trim();
        return "MEDICACION DE GUARDIA".equals(d) || "MEDICAMENTOS DE GUARDIA".equals(d);
    }

    private boolean esCapituloSoloMedicamentos(String codigo, String desc) {
        if (esCapituloMedicacionGuardia(desc)) {
            return true;
        }
        if (desc == null || desc.isBlank()) {
            return false;
        }
        String d = normalizarTextoSinAcentos(desc).trim();
        return "MEDICAMENTOS".equals(d) || "MEDICAMENTO".equals(d) || "FARMACIA".equals(d)
                || d.startsWith("MEDICAMENTOS PARA");
    }

    private boolean esMedicamentoPuro(AmbLiquidado amb) {
        if (amb == null) {
            return false;
        }
        if (amb.getGrupo() != null && !amb.getGrupo().isBlank()) {
            String g = normalizarTextoSinAcentos(amb.getGrupo());
            if (g.contains("MEDICAMENTO") || g.contains("DOSIFICAD")) {
                return true;
            }
            if (g.startsWith("DESCART") || g.startsWith("MATERIAL") || g.contains("INSUMO")
                    || g.contains("PROTESIS") || g.contains("LABORATORIO")) {
                return false;
            }
        }
        String c = amb.getCodigo() != null ? amb.getCodigo().trim().toUpperCase(Locale.ROOT) : "";
        String d = amb.getDescripcion() != null ? normalizarTextoSinAcentos(amb.getDescripcion()) : "";
        if (d.contains("DESCARTABLE") || d.contains("JERINGA") || d.contains("AGUJA")
                || d.contains("CATETER") || d.contains("SONDA") || d.contains("GUANTE")
                || d.contains("LLAVE") || d.contains("PROLONGADOR") || d.contains("MACROGOTERO")
                || d.contains("CONECTOR") || d.contains("SET DE BOMBA")) {
            return false;
        }
        return c.startsWith("M") || c.startsWith("SL") || c.startsWith("SC")
                || PATTERN_DESC_INSUMO_PALABRA.matcher(d).find();
    }

    private boolean esCapituloAgrupado(String codigo, String desc) {
        if (esCapituloMedicacionGuardia(desc)) {
            return true;
        }
        if (codigo != null) {
            String c = codigo.trim().toUpperCase();
            if (c.startsWith("700208") || c.startsWith("70")) {
                return false; // Códigos individuales de descartables de Galeno
            }
            String nC = normalizarCodigo(codigo);
            if ("677".equals(nC)) {
                return false; // Código NBU individual (Material descartable para extracción de sangre)
            }
            if (nC.startsWith("680000") || nC.startsWith("600000") || nC.startsWith("650000") ||
                c.startsWith("680000") || c.startsWith("600000") || c.startsWith("650000") ||
                c.equals("MD") || c.equals("ME") || c.equals("- MD") || c.equals("- ME")) {
                return true;
            }
        }
        if (desc != null) {
            String d = desc.trim().toUpperCase();
            if (codigo != null && (codigo.trim().startsWith("70") || codigo.trim().startsWith("700208"))) {
                return false;
            }
            if (d.equals("MEDICAMENTOS") || d.equals("MATERIAL DESCARTABLE") || d.equals("MAT.DESCARTABLE")
                || d.equals("MAT. DESCARTABLE") || d.equals("MAT DESCARTABLE") || d.equals("MEDICAMENTO") || d.equals("DESCARTABLE") ||
                d.startsWith("MATERIAL DESCARTABLE PARA") || d.startsWith("MEDICAMENTOS PARA") ||
                d.equals("FARMACIA") || d.equals("INSUMOS") || d.equals("DESCARTABLES")) {
                return true;
            }
        }
        return false;
    }

    private boolean esDescripcionGenericaCapitulo(String desc) {
        if (desc == null || desc.isBlank()) return true;
        if (esCapituloMedicacionGuardia(desc)) return true;
        String d = desc.trim().toUpperCase();
        return d.equals("MEDICAMENTOS") || d.equals("MATERIAL DESCARTABLE") || d.equals("MAT.DESCARTABLE")
               || d.equals("MAT. DESCARTABLE") || d.equals("MAT DESCARTABLE") || d.equals("MEDICAMENTO") ||
               d.equals("DESCARTABLE") || d.startsWith("MATERIAL DESCARTABLE PARA") || d.startsWith("MEDICAMENTOS PARA") ||
               d.equals("FARMACIA") || d.equals("INSUMOS") || d.equals("DESCARTABLES") || d.equals("-");
    }

    private boolean esInsumoOMedicamento(AmbLiquidado amb) {
        if (amb == null) return false;
        if (amb.getGrupo() != null) {
            String g = amb.getGrupo().trim().toUpperCase();
            if (g.contains("MEDICAMENTO") || g.contains("DOSIFICAD") || g.startsWith("DESCART") || g.contains("FARMACIA")
                    || g.startsWith("MATERIAL") || g.contains("INSUMO") || g.contains("PROTESIS")
                    || g.contains("PRÓTESIS")) {
                return true;
            }
        }
        return esInsumoOMedicamento(amb.getCodigo(), amb.getDescripcion());
    }

    private boolean esInsumoOMedicamento(String codigo, String desc) {
        if (codigo != null) {
            String c = codigo.trim().toUpperCase();
            String soloDigitos = PATTERN_NON_DIGIT.matcher(c).replaceAll("");
            boolean prefijoNumericoInsumo = soloDigitos.length() >= 6 && PATTERN_NUMERIC_DOT.matcher(c).matches() &&
                (soloDigitos.startsWith("68") || soloDigitos.startsWith("60") || soloDigitos.startsWith("65") || soloDigitos.startsWith("70"));
            if (c.startsWith("M") || prefijoNumericoInsumo ||
                c.startsWith("MA") || c.startsWith("MS") || c.equals("MD") || c.equals("ME") || c.endsWith("- ME") || c.endsWith("- MD") ||
                c.contains("- ME") || c.contains("- MD") || c.startsWith("LL") || c.startsWith("SL")) {
                return true;
            }
        }
        if (desc != null) {
            String d = desc.trim().toUpperCase();
            if (d.contains("DESCARTABLE") || d.contains("JERINGA") || d.contains("AGUJA") || 
                d.contains("MEDICAM") || d.contains("MEDICACION") || d.contains("FARMACIA") || d.contains("COMPRESA") || 
                d.contains("CATETER") || d.contains("SONDA") || d.contains("GUANTE") || 
                d.contains("SUERO") || d.contains("SOLUCION") || d.contains("GASAS") ||
                d.contains("LLAVE") || d.contains("PROLONGADOR") || d.contains("MACROGOTERO") ||
                d.contains("ALAMBRE GUIA") || d.contains("ALAMBRE GUÍA") || d.contains("ANSA ") ||
                d.contains("MALLA") || d.contains("STENT") || d.contains("PROTESIS") ||
                d.contains("PRÓTESIS") ||
                PATTERN_DESC_INSUMO_PALABRA.matcher(d).find()) {
                return true;
            }
        }
        return false;
    }

    private static final class SubsetMatch {
        final List<AmbLiquidado> items;
        final boolean porNeto;

        SubsetMatch(List<AmbLiquidado> items, boolean porNeto) {
            this.items = items;
            this.porNeto = porNeto;
        }
    }

    private BigDecimal obtenerImporteBaseSubset(AmbLiquidado c, boolean usarNeto) {
        if (c == null) return BigDecimal.ZERO;
        BigDecimal v = usarNeto ? c.getTotalNeto() : c.getTotal();
        return v != null ? v : BigDecimal.ZERO;
    }

    private SubsetMatch buscarSubconjuntoTotalONeto(List<AmbLiquidado> candidatos, BigDecimal target, BigDecimal tolerancia) {
        List<AmbLiquidado> subsetTotal = buscarSubconjuntoPorImporte(candidatos, target, tolerancia, false);
        if (subsetTotal != null && !subsetTotal.isEmpty()) {
            return new SubsetMatch(subsetTotal, false);
        }
        List<AmbLiquidado> subsetNeto = buscarSubconjuntoPorImporte(candidatos, target, tolerancia, true);
        if (subsetNeto != null && !subsetNeto.isEmpty()) {
            return new SubsetMatch(subsetNeto, true);
        }
        return null;
    }

    private void aplicarMatchProrrateoSubset(DebitoConciliadoItemDTO resItem,
                                             DebitoItemExtraidoDTO item,
                                             SubsetMatch subsetMatch,
                                             BigDecimal debAmt,
                                             BigDecimal refAmtSubset,
                                             Set<Integer> ambsAsignados) {
        List<AmbLiquidado> subset = subsetMatch.items;
        boolean porNeto = subsetMatch.porNeto;

        resItem.setEstado("MATCH_PRORRATEO");
        resItem.setIdAmbLiquidado(subset.get(0).getId());
        resItem.setPrestacionEnglobante(item.getCodigo() != null && !"-".equals(item.getCodigo().trim())
                ? item.getCodigo()
                : item.getDescripcion());
        if (resItem.getPaciente() == null || resItem.getPaciente().isBlank()) {
            resItem.setPaciente(subset.get(0).getPaciente());
        }

        BigDecimal sumBase = subset.stream()
                .map(c -> obtenerImporteBaseSubset(c, porNeto))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (resItem.getFacturado() == null || resItem.getFacturado().compareTo(BigDecimal.ZERO) == 0) {
            resItem.setFacturado(sumBase.setScale(2, RoundingMode.HALF_UP));
        }

        BigDecimal sumIva = subset.stream()
                .map(c -> c.getIva() != null ? c.getIva() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean esDebitoIva = !porNeto
                && sumIva.compareTo(BigDecimal.ZERO) > 0
                && sumIva.subtract(debAmt).abs().compareTo(BigDecimal.valueOf(0.50)) <= 0;

        BigDecimal denominador = sumBase.compareTo(BigDecimal.ZERO) > 0 ? sumBase : refAmtSubset;
        BigDecimal acumulado = BigDecimal.ZERO;
        List<DebitoConciliadoItemDTO.ProrrateoItemDTO> pItems = new ArrayList<>();
        List<BigDecimal> pesosRef = new ArrayList<>(subset.size());
        for (int i = 0; i < subset.size(); i++) {
            AmbLiquidado c = subset.get(i);
            BigDecimal cTot = c.getTotal() != null ? c.getTotal() : BigDecimal.ZERO;
            BigDecimal cBase = obtenerImporteBaseSubset(c, porNeto);
            pesosRef.add(cBase);
            BigDecimal parteDebito;
            if (i == subset.size() - 1) {
                parteDebito = debAmt.subtract(acumulado).setScale(2, RoundingMode.HALF_UP);
            } else {
                if (esDebitoIva && c.getIva() != null && c.getIva().compareTo(BigDecimal.ZERO) > 0) {
                    parteDebito = c.getIva().setScale(2, RoundingMode.HALF_UP);
                } else {
                    parteDebito = debAmt.multiply(cBase).divide(denominador, 2, RoundingMode.HALF_UP);
                }
                acumulado = acumulado.add(parteDebito);
            }
            pItems.add(new DebitoConciliadoItemDTO.ProrrateoItemDTO(
                c.getId(),
                parteDebito,
                cTot,
                c.getCodigo(),
                c.getDescripcion()
            ));
            ambsAsignados.add(c.getId());
        }
        aplicarProrrateoImporteRefactura(pItems, pesosRef, sumBase, item.getImporteRefactura());
        resItem.setProrrateoItems(pItems);
    }

    private static void aplicarProrrateoImporteRefactura(
            List<DebitoConciliadoItemDTO.ProrrateoItemDTO> pItems,
            List<BigDecimal> pesos,
            BigDecimal sumPesos,
            BigDecimal importeRefacturaTotal) {
        if (importeRefacturaTotal == null || pItems == null || pItems.isEmpty()) {
            return;
        }
        BigDecimal total = importeRefacturaTotal.setScale(2, RoundingMode.HALF_UP);
        if (total.compareTo(BigDecimal.ZERO) == 0) {
            for (DebitoConciliadoItemDTO.ProrrateoItemDTO pi : pItems) {
                pi.setImporteRefactura(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            }
            return;
        }
        if (sumPesos == null || sumPesos.compareTo(BigDecimal.ZERO) <= 0) {
            BigDecimal n = BigDecimal.valueOf(pItems.size());
            BigDecimal acum = BigDecimal.ZERO;
            for (int i = 0; i < pItems.size(); i++) {
                BigDecimal parte = (i == pItems.size() - 1)
                        ? total.subtract(acum).setScale(2, RoundingMode.HALF_UP)
                        : total.divide(n, 2, RoundingMode.HALF_UP);
                acum = acum.add(parte);
                pItems.get(i).setImporteRefactura(parte);
            }
            return;
        }
        BigDecimal acum = BigDecimal.ZERO;
        for (int i = 0; i < pItems.size(); i++) {
            BigDecimal parte;
            if (i == pItems.size() - 1) {
                parte = total.subtract(acum).setScale(2, RoundingMode.HALF_UP);
            } else {
                BigDecimal peso = (i < pesos.size() && pesos.get(i) != null) ? pesos.get(i) : BigDecimal.ZERO;
                parte = total.multiply(peso).divide(sumPesos, 2, RoundingMode.HALF_UP);
                acum = acum.add(parte);
            }
            pItems.get(i).setImporteRefactura(parte);
        }
    }

    private List<AmbLiquidado> buscarSubconjuntoPorImporte(List<AmbLiquidado> candidatos, BigDecimal target, BigDecimal tolerancia) {
        return buscarSubconjuntoPorImporte(candidatos, target, tolerancia, false);
    }

    private List<AmbLiquidado> buscarSubconjuntoPorImporte(List<AmbLiquidado> candidatos, BigDecimal target, BigDecimal tolerancia, boolean usarNeto) {
        if (candidatos == null || candidatos.isEmpty() || target == null || target.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        BigDecimal limite = target.add(tolerancia);
        List<AmbLiquidado> validos = new ArrayList<>();
        for (AmbLiquidado c : candidatos) {
            BigDecimal val = usarNeto ? c.getTotalNeto() : c.getTotal();
            if (val != null && val.compareTo(BigDecimal.ZERO) > 0 && val.compareTo(limite) <= 0) {
                validos.add(c);
                if (validos.size() == 16) break;
            }
        }
        if (validos.isEmpty()) return null;

        int n = validos.size();
        long[] valoresCentavos = new long[n];
        long sumAll = 0L;
        for (int i = 0; i < n; i++) {
            BigDecimal t = usarNeto ? validos.get(i).getTotalNeto() : validos.get(i).getTotal();
            long c = t != null ? t.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValue() : 0L;
            valoresCentavos[i] = c;
            sumAll += c;
        }
        long targetCentavos = target.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValue();
        long tolCentavos = tolerancia.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValue();

        if (Math.abs(sumAll - targetCentavos) <= tolCentavos) {
            return new ArrayList<>(validos);
        }
        // Poda temprana: si todos los elementos positivos suman menos que (target - tolerancia), es imposible alcanzar el objetivo
        if (sumAll < targetCentavos - tolCentavos) {
            return null;
        }

        int mejorMask = -1;
        long menorDiff = tolCentavos;

        if (n <= 10) {
            int totalComb = 1 << n;
            for (int mask = 1; mask < totalComb; mask++) {
                long suma = 0L;
                int m = mask;
                while (m != 0) {
                    int bit = Integer.numberOfTrailingZeros(m);
                    suma += valoresCentavos[bit];
                    m &= m - 1;
                }
                long diff = Math.abs(suma - targetCentavos);
                if (diff <= menorDiff) {
                    menorDiff = diff;
                    mejorMask = mask;
                    if (diff == 0L) {
                        break;
                    }
                }
            }
        } else {
            // Meet-in-the-Middle O(2^(n/2)): reduce 65.536 iteraciones a ~256 combinaciones por mitad
            int leftSize = n / 2;
            int rightSize = n - leftSize;
            int leftCount = 1 << leftSize;
            int rightCount = 1 << rightSize;

            long[] leftSums = new long[leftCount];
            int[] leftMasks = new int[leftCount];
            for (int mask = 1; mask < leftCount; mask++) {
                int lsb = Integer.numberOfTrailingZeros(mask);
                leftSums[mask] = leftSums[mask & (mask - 1)] + valoresCentavos[lsb];
                leftMasks[mask] = mask;
            }
            // Ordenar pares (sum, mask) de la mitad izquierda por suma ascendente
            Integer[] order = new Integer[leftCount];
            for (int i = 0; i < leftCount; i++) order[i] = i;
            Arrays.sort(order, Comparator.comparingLong(idx -> leftSums[idx]));
            long[] sortedLeftSums = new long[leftCount];
            int[] sortedLeftMasks = new int[leftCount];
            for (int i = 0; i < leftCount; i++) {
                sortedLeftSums[i] = leftSums[order[i]];
                sortedLeftMasks[i] = leftMasks[order[i]];
            }

            long maxAllowed = targetCentavos + tolCentavos;
            long[] rightSums = new long[rightCount];
            for (int rMask = 0; rMask < rightCount; rMask++) {
                long rSum = 0L;
                if (rMask != 0) {
                    int lsb = Integer.numberOfTrailingZeros(rMask);
                    rSum = rightSums[rMask & (rMask - 1)] + valoresCentavos[leftSize + lsb];
                    rightSums[rMask] = rSum;
                }
                if (rSum > maxAllowed) {
                    continue;
                }
                long needed = targetCentavos - rSum;
                int pos = Arrays.binarySearch(sortedLeftSums, needed);
                int baseIdx = pos >= 0 ? pos : -(pos + 1);

                for (int probe = Math.max(0, baseIdx - 1); probe <= Math.min(leftCount - 1, baseIdx + 1); probe++) {
                    int lMask = sortedLeftMasks[probe];
                    if (lMask == 0 && rMask == 0) continue;
                    long totalSum = sortedLeftSums[probe] + rSum;
                    long diff = Math.abs(totalSum - targetCentavos);
                    if (diff <= menorDiff) {
                        menorDiff = diff;
                        mejorMask = lMask | (rMask << leftSize);
                        if (diff == 0L) {
                            break;
                        }
                    }
                }
                if (menorDiff == 0L) {
                    break;
                }
            }
        }

        if (mejorMask == -1) return null;
        List<AmbLiquidado> resultado = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            if ((mejorMask & (1 << i)) != 0) {
                resultado.add(validos.get(i));
            }
        }
        return resultado;
    }

    private String homologarHeuristico(String texto) {
        return homologarHeuristico(texto, null);
    }

    private static String normalizarTextoHeuristico(String texto) {
        if (texto == null || texto.isBlank()) {
            return "";
        }
        String norm = Normalizer.normalize(texto, Normalizer.Form.NFD);
        return PATTERN_DIACRITICS.matcher(norm).replaceAll("").toUpperCase(Locale.ROOT).trim();
    }

    private static boolean contieneReferenciaIva(String texto) {
        String norm = normalizarTextoHeuristico(texto);
        return !norm.isEmpty() && PATTERN_IVA_PALABRA.matcher(norm).find();
    }

    private static boolean esMencionIvaSecundariaPremedic(String texto, String observaciones) {
        String combined = (texto != null ? texto : "") + " " + (observaciones != null ? observaciones : "");
        return esMencionIvaSecundariaPremedicNormalizado(normalizarTextoHeuristico(combined));
    }

    private static boolean esMencionIvaSecundariaPremedicNormalizado(String u) {
        if (u == null || !u.contains("CORRESPONDE FACTURAR EL IVA")) {
            return false;
        }
        return u.contains("COPAGO NO DESCONTADO")
                || u.contains("DIF POR COPAGO")
                || u.contains("DIFERENCIA DE VALOR CO PAGO")
                || u.contains("NO CORRESPONDE FACTURAR")
                || u.contains("INCLUIDO EN")
                || u.contains("INCLUIDA EN");
    }

    private String homologarHeuristico(String texto, String observaciones) {
        String combined = (texto != null ? texto : "") + " " + (observaciones != null ? observaciones : "");
        String u = normalizarTextoHeuristico(combined);
        if (u.isEmpty() || u.equals("DEBITO SIN MOTIVO")) {
            return null;
        }
        if (!esMencionIvaSecundariaPremedicNormalizado(u)
            && (PATTERN_IVA_PALABRA.matcher(u).find() || u.contains("NOGRAV") || u.contains("81254"))) {
            return "Iva mal facturado";
        }
        if (u.contains("COPAGO NO DESCONTADO") || u.contains("COSEGURO NO DESCONTADO")
            || u.contains("COSEGURO NO COBRADO")) {
            return "Coseguro no cobrado/ No descontado";
        }
        if (u.contains("DIF POR COPAGO") || u.contains("DIFERENCIA DE VALOR CO PAGO")
            || u.contains("DIFERENCIA DE COPAGO") || u.contains("DIFERENCIA POR COPAGO")
            || u.contains("DIFERENCIA DE COSEGURO")) {
            return "Diferencia de coseguro";
        }
        if (u.contains("PRESTACION DUPLICADA") || u.contains("PREST DUPLICADA")
            || u.contains("PRESATCION DUPLICADA") || u.contains("FACTURACION DUPLICADA")) {
            return "Facturación duplicada";
        }
        if (u.contains("COMPROBANTE VENCIDO") || u.contains("FUERA DE TERMINO")) {
            return "Prestación fuera de término";
        }
        boolean mencionInclusionFacturacion = u.contains("NO DEBE ESTAR INCLUID")
            || u.contains("INCLUIDA EN FACTURACION") || u.contains("INCLUIDO EN FACTURACION");
        if (u.contains("COMPLEMENTARIA") || u.contains("PRESTACION AGRUPADA")
            || (!mencionInclusionFacturacion && (u.contains("INCLUIDA") || u.contains("INCLUIDO")))) {
            return "Prestaciones incluidas en otra";
        }
        if (u.contains("ALCANZO EL TOPE") || u.contains("SUPERA TOPE")) {
            return "Supera tope";
        }
        if (u.contains("SIN CONVENIO")) {
            return "Prestación sin convenio";
        }
        if (u.contains("FALTA AUTORIZACION") || u.contains("FALTA DE AUTORIZACION")
            || u.contains("SIN AUTORIZACION") || u.contains("NO AUTORIZADA")
            || u.contains("NO AUTORIZADO") || u.contains("NO ENVIAN AUTORIZACION")
            || u.contains("NO ENVIA AUTORIZACION") || u.contains("REQUIERE AUTORIZACION")
            || u.contains("NO POSEE VALIDACION")) {
            return "Falta de autorización/Token";
        }
        if (u.contains("DIFERENCIA CON EL FACTURADO") || u.contains("DIFERENCIA DE VALOR") || u.contains("DIFERENCIA EN VALOR")
            || u.contains("ARANCEL") || u.contains("VALOR PACTADO") || u.contains("VALOR CONVENIDO") || u.contains("VALORES CONVENIDOS")
            || u.contains("CONVENIDO") || u.contains("CONVENIO")) {
            return "Diferencia de aranceles";
        }
        if (u.contains("DOCUMENTACION RESPALDATORIA") || u.contains("DOCUMENTACION AVALATORIA")
            || u.contains("FALTA DOCUMENTACION") || u.contains("FALTA DE DOCUMENTACION")) {
            return "Falta de documentación avalatoria";
        }
        if (u.contains("AUDITORIA MEDICA") || u.contains("CRITERIO MEDICO")) {
            return "Diferencia de criterio médico";
        }
        if (u.contains("EVIDENCIA") || u.contains("NO JUSTIFICADA")) {
            return "Prestación no justificada";
        }
        if (u.contains("EXCLUIDA") || u.contains("NO RECONOCIDA")) {
            return "Prestación no reconocida(Prestacional/ Medicamento/ Material Descartable)";
        }
        if (u.contains("HOMOLOGADA") || u.contains("NO HOMOLOGADA")) {
            return "Prestación no homologada";
        }
        return null;
    }

    /**
     * Indica si el texto es puramente una referencia anafórica al motivo del débito anterior
     * (ej. "Idem débito anterior", "Ídem", "Igual al anterior", "Id.", "\"").
     */
    public static boolean esReferenciaMotivoAnteriorPura(String texto) {
        if (texto == null || texto.isBlank()) {
            return false;
        }
        String trimmed = texto.trim();
        if (SIMBOLOS_REPETICION.contains(trimmed)) {
            return true;
        }
        String norm = normalizarTextoReferencia(trimmed);
        return !norm.isEmpty() && PATTERN_REFERENCIA_ANTERIOR_EXACTA.matcher(norm).matches();
    }

    /**
     * Indica si el texto es una referencia al motivo del débito anterior, ya sea pura
     * o encabezada por una frase referencial (ej. "Idem débito anterior - Cupón 55").
     */
    public static boolean esReferenciaMotivoAnterior(String texto) {
        if (esReferenciaMotivoAnteriorPura(texto)) {
            return true;
        }
        if (texto == null || texto.isBlank()) {
            return false;
        }
        String norm = normalizarTextoReferencia(texto);
        return !norm.isEmpty() && PATTERN_REFERENCIA_ANTERIOR_PREFIJO.matcher(norm).matches();
    }

    private static String normalizarTextoReferencia(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String norm = Normalizer.normalize(raw, Normalizer.Form.NFD);
        norm = PATTERN_DIACRITICS.matcher(norm).replaceAll("").toUpperCase(Locale.ROOT);
        norm = PATTERN_NON_ALNUM_RUN.matcher(norm).replaceAll(" ").trim();
        return norm;
    }

    private void aplicarValidacionComprobanteYCobertura(
            ResumenConciliacionDebitosDTO resumen,
            DebitoDocumentoExtraidoDTO doc,
            Cabecera cabecera) {
        if (resumen == null || doc == null) {
            return;
        }
        resumen.setCodigoCoberturaArchivo(doc.getCodigoCoberturaDetectada());
        resumen.setNombreCoberturaArchivo(doc.getNombreCoberturaDetectada());
        resumen.setFacturaPtoVtaArchivo(doc.getFacturaPtoVtaDetectado());
        resumen.setFacturaNumeroArchivo(doc.getFacturaNumeroDetectado());

        boolean tieneCompEnArchivo = doc.getFacturaPtoVtaDetectado() != null || doc.getFacturaNumeroDetectado() != null;
        resumen.setComprobanteVerificadoEnArchivo(tieneCompEnArchivo);

        if (tieneCompEnArchivo) {
            String prefTipo = (doc.getFacturaTipoDetectada() != null && !doc.getFacturaTipoDetectada().isBlank())
                    ? doc.getFacturaTipoDetectada().trim().toUpperCase() + " " : "";
            String prefLetra = (doc.getFacturaLetraDetectada() != null && !doc.getFacturaLetraDetectada().isBlank())
                    ? doc.getFacturaLetraDetectada().trim().toUpperCase() + " " : "";
            String ptoStr = doc.getFacturaPtoVtaDetectado() != null
                    ? String.format("%04d", doc.getFacturaPtoVtaDetectado()) : "----";
            String numStr = doc.getFacturaNumeroDetectado() != null
                    ? String.format("%08d", doc.getFacturaNumeroDetectado()) : "--------";
            resumen.setFacturaArchivoDetectada((prefTipo + prefLetra + ptoStr + "-" + numStr).trim());
        }

        if (cabecera == null) {
            return;
        }

        boolean diffPto = doc.getFacturaPtoVtaDetectado() != null && cabecera.getPtovta() != null
                && !Objects.equals(doc.getFacturaPtoVtaDetectado(), cabecera.getPtovta());
        boolean diffNum = doc.getFacturaNumeroDetectado() != null && cabecera.getNumero() != null
                && !Objects.equals(doc.getFacturaNumeroDetectado(), cabecera.getNumero());
        boolean discComp = diffPto || diffNum;
        resumen.setDiscrepanciaComprobante(discComp);

        String cobCab = cabecera.getCodigoCobertura() != null ? cabecera.getCodigoCobertura().trim() : "";
        String cobDoc = doc.getCodigoCoberturaDetectada() != null ? doc.getCodigoCoberturaDetectada().trim() : "";
        boolean discCob = !cobCab.isEmpty() && !cobDoc.isEmpty() && !cobCab.equalsIgnoreCase(cobDoc);
        resumen.setDiscrepanciaCobertura(discCob);

        List<String> mensajes = new ArrayList<>();
        if (discComp) {
            mensajes.add(String.format(
                    "El archivo importado informa el comprobante %s, que no coincide con el documento buscado (%s).",
                    resumen.getFacturaArchivoDetectada() != null ? resumen.getFacturaArchivoDetectada() : "sin identificar",
                    resumen.getFacturaDetectada() != null ? resumen.getFacturaDetectada() : "-"
            ));
        }
        if (discCob) {
            String nomArch = doc.getNombreCoberturaDetectada() != null && !doc.getNombreCoberturaDetectada().isBlank()
                    ? cobDoc + " (" + doc.getNombreCoberturaDetectada() + ")" : cobDoc;
            String nomCab = cabecera.getCobertura() != null && !cabecera.getCobertura().isBlank()
                    ? cobCab + " (" + cabecera.getCobertura() + ")" : cobCab;
            mensajes.add(String.format(
                    "La cobertura del archivo (%s) difiere de la cobertura de la factura (%s).",
                    nomArch, nomCab
            ));
        }
        if (!mensajes.isEmpty()) {
            resumen.setMensajeDiscrepancia(String.join(" ", mensajes));
        }
    }

    private String diagnosticarMotivoNoMatch(
            PendienteReevaluacion p,
            List<AmbLiquidado> candsLibres,
            Map<String, List<AmbLiquidado>> byPatientAll,
            Map<String, List<AmbLiquidado>> byCarnetSubAll,
            Map<String, List<AmbLiquidado>> byCarnetBaseAll,
            Map<Integer, AmbMeta> metaById,
            Set<Integer> ambsAsignados) {
        if (p == null) {
            return null;
        }
        if ("AMBIGUO".equals(p.resItem.getEstado())) {
            return "Múltiples prestaciones libres coinciden con el mismo código e importe";
        }

        List<AmbLiquidado> delPacienteTotal = new ArrayList<>();
        Set<Integer> vistos = new HashSet<>();
        if (!p.pNormCanonica.isEmpty() && byPatientAll.containsKey(p.pNormCanonica)) {
            for (AmbLiquidado a : byPatientAll.get(p.pNormCanonica)) {
                if (a.getId() != null && vistos.add(a.getId())) delPacienteTotal.add(a);
            }
        }
        if (!p.pNorm.isEmpty() && !p.pNorm.equals(p.pNormCanonica) && byPatientAll.containsKey(p.pNorm)) {
            for (AmbLiquidado a : byPatientAll.get(p.pNorm)) {
                if (a.getId() != null && vistos.add(a.getId())) delPacienteTotal.add(a);
            }
        }
        for (CarnetPair pair : p.itemPairs) {
            if (pair.base != null && !pair.base.isBlank()) {
                List<AmbLiquidado> porSub = byCarnetSubAll.get(pair.base + "|" + pair.sub);
                if (porSub != null) {
                    for (AmbLiquidado a : porSub) {
                        if (a.getId() != null && vistos.add(a.getId())) delPacienteTotal.add(a);
                    }
                }
            }
        }
        if (delPacienteTotal.isEmpty()) {
            for (CarnetPair pair : p.itemPairs) {
                if (pair.base != null && !pair.base.isBlank() && byCarnetBaseAll.containsKey(pair.base)) {
                    for (AmbLiquidado a : byCarnetBaseAll.get(pair.base)) {
                        if (a.getId() != null && vistos.add(a.getId())) delPacienteTotal.add(a);
                    }
                }
            }
        }
        for (AmbLiquidado a : candsLibres) {
            if (a.getId() != null && vistos.add(a.getId())) delPacienteTotal.add(a);
        }

        if (delPacienteTotal.isEmpty()) {
            return "Paciente / carnet no encontrado en esta factura";
        }

        int conMismoCodigoTotal = 0;
        int conMismoCodigoLibres = 0;
        for (AmbLiquidado a : delPacienteTotal) {
            AmbMeta meta = a.getId() != null ? metaById.get(a.getId()) : null;
            String codNorm = meta != null ? meta.normCode : normalizarCodigo(a.getCodigo());
            if (coincideCodigoConItem(codNorm, p)) {
                conMismoCodigoTotal++;
                if (a.getId() == null || !ambsAsignados.contains(a.getId())) {
                    conMismoCodigoLibres++;
                }
            }
        }

        if (conMismoCodigoLibres > 0) {
            return "Fecha, médico o importe difieren de la tolerancia automática";
        }
        if (conMismoCodigoTotal > 0) {
            return "Las prestaciones del paciente con ese código ya fueron asignadas a otros débitos";
        }
        return "Paciente en factura sin prestaciones libres con el código del débito";
    }
}
