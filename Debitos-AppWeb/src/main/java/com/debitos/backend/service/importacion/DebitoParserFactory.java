package com.debitos.backend.service.importacion;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Factory extensible para selección dinámica de parsers de débitos médicos.
 * Resuelve el parser adecuado evaluando prioridad, tipo de archivo, cobertura y contenido.
 */
@Service
public class DebitoParserFactory {

    private static final Logger log = LoggerFactory.getLogger(DebitoParserFactory.class);

    @Autowired(required = false)
    private List<DebitoFileParser> registeredParsers;

    // Campos individuales para retrocompatibilidad con tests unitarios existentes
    @Autowired(required = false)
    private SancorExcelParser sancorExcelParser;

    @Autowired(required = false)
    private SancorPdfParser sancorPdfParser;

    @Autowired(required = false)
    private HominisExcelParser hominisExcelParser;

    @Autowired(required = false)
    private OsdeExcelParser osdeExcelParser;

    @Autowired(required = false)
    private OsdePdfParser osdePdfParser;

    @Autowired(required = false)
    private MedicusExcelParser medicusExcelParser;

    @Autowired(required = false)
    private GalenoExcelParser galenoExcelParser;

    @Autowired(required = false)
    private OspiaExcelParser ospiaExcelParser;

    @Autowired(required = false)
    private PremedicExcelParser premedicExcelParser;

    @Autowired(required = false)
    private PremedicPdfParser premedicPdfParser;

    @Autowired(required = false)
    private SwissMedicalPdfParser swissMedicalPdfParser;

    @Autowired(required = false)
    private OmintPdfParser omintPdfParser;

    @Autowired(required = false)
    private GenericoTabularParser genericoTabularParser;

    @Autowired(required = false)
    private MedifePdfParser medifePdfParser;

    @Autowired(required = false)
    private PrivamedPdfParser privamedPdfParser;

    @Autowired(required = false)
    private MedicusPdfParser medicusPdfParser;

    @Autowired(required = false)
    private MedicusSpoolTextParser medicusSpoolTextParser;

    @Autowired(required = false)
    private OspiaPdfParser ospiaPdfParser;

    @Autowired(required = false)
    private HominisPdfParser hominisPdfParser;

    @Autowired(required = false)
    private ConfigurableTabularDebitoParser configurableTabularDebitoParser;

    /**
     * Interruptor de retorno: con true se reactivan los parsers tabulares por institución (Excel/CSV);
     * con false (por defecto) Excel y CSV se procesan con la plantilla unificada.
     */
    @Value("${debitos.import.parsers-legacy-tabulares:false}")
    private boolean parsersLegacyTabulares;

    @Autowired(required = false)
    private PlantillaUnificadaParser plantillaUnificadaParser;

    private volatile List<DebitoFileParser> cachedSortedParsers;

    public void setParsersLegacyTabulares(boolean parsersLegacyTabulares) {
        this.parsersLegacyTabulares = parsersLegacyTabulares;
        this.cachedSortedParsers = null;
    }

    public DebitoParserFactory() {}

    public DebitoParserFactory(List<DebitoFileParser> parsers) {
        this.registeredParsers = parsers;
    }

    public DebitoFileParser obtenerParser(String nombreArchivo, byte[] contenido) {
        return obtenerParser(nombreArchivo, contenido, null);
    }

    public DebitoFileParser obtenerParser(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        List<DebitoFileParser> all = getAllParsers();
        Supplier<String> pdfPage1TextProvider = createLazyPdfPage1TextProvider(contenido);

        // 1. Primer intento: comprobación autónoma por nombre de archivo y contenido
        // Evita que un archivo explícitamente de otra cobertura (ej. 405 Sancor cuando está abierta una factura 810 Premedic)
        // sea forzado al parser de la cabecera abierta sin disparar la alerta de discrepancia de cobertura.
        for (DebitoFileParser parser : all) {
            try {
                if (parser.soporta(nombreArchivo, contenido, null, pdfPage1TextProvider)) {
                    log.debug("Parser seleccionado por nombre/contenido: {}", parser.getClass().getSimpleName());
                    return parser;
                }
            } catch (Exception e) {
                log.warn("Error evaluando parser {}: {}", parser.getClass().getSimpleName(), e.getMessage());
            }
        }

        // 2. Segundo intento: fallback usando el hint de cobertura cuando el archivo fue renombrado o no se identifica solo
        if (codigoCoberturaHint != null && !codigoCoberturaHint.isBlank()) {
            for (DebitoFileParser parser : all) {
                try {
                    if (parser.soporta(nombreArchivo, contenido, codigoCoberturaHint, pdfPage1TextProvider)) {
                        log.debug("Parser seleccionado con hint '{}': {}", codigoCoberturaHint, parser.getClass().getSimpleName());
                        return parser;
                    }
                } catch (Exception e) {
                    log.warn("Error evaluando parser {} con hint: {}", parser.getClass().getSimpleName(), e.getMessage());
                }
            }
        }

        // 3. Fallback genérico tabular si está disponible
        if (parsersLegacyTabulares) {
            DebitoFileParser generico = obtenerGenericoFallback();
            if (generico != null && generico.soporta(nombreArchivo, contenido)) {
                return generico;
            }
        }

        throw new IllegalArgumentException("No se encontró un parser compatible para el archivo: " + nombreArchivo);
    }

    private DebitoFileParser obtenerGenericoFallback() {
        if (genericoTabularParser != null) {
            return genericoTabularParser;
        }
        if (registeredParsers != null) {
            for (DebitoFileParser p : registeredParsers) {
                if (p instanceof GenericoTabularParser) {
                    return p;
                }
            }
        }
        return null;
    }

    /**
     * Extrae el texto de la página 1 del PDF como máximo UNA vez bajo demanda si algún parser
     * necesita inspeccionar el contenido interno del documento.
     */
    private static Supplier<String> createLazyPdfPage1TextProvider(byte[] contenido) {
        if (contenido == null || contenido.length < 5) {
            return () -> null;
        }
        String magic = new String(contenido, 0, Math.min(contenido.length, 16), StandardCharsets.ISO_8859_1);
        if (!magic.startsWith("%PDF-")) {
            return () -> null;
        }
        AtomicBoolean extracted = new AtomicBoolean(false);
        AtomicReference<String> cachedText = new AtomicReference<>();
        return () -> {
            if (!extracted.get()) {
                synchronized (extracted) {
                    if (!extracted.get()) {
                        try (PDDocument pdDoc = Loader.loadPDF(contenido)) {
                            if (pdDoc.getNumberOfPages() >= 1) {
                                PDFTextStripper stripper = new PDFTextStripper();
                                stripper.setSortByPosition(true);
                                stripper.setStartPage(1);
                                stripper.setEndPage(1);
                                cachedText.set(stripper.getText(pdDoc));
                            }
                        } catch (Exception e) {
                            log.debug("[DebitoParserFactory] Error inspeccionando página 1 de PDF: {}", e.getMessage());
                        } finally {
                            extracted.set(true);
                        }
                    }
                }
            }
            return cachedText.get();
        };
    }

    private static boolean esParserTabularLegacy(DebitoFileParser p) {
        return p instanceof ConfigurableTabularDebitoParser
                || p instanceof GenericoTabularParser
                || p.getClass().getSimpleName().endsWith("ExcelParser");
    }

    private List<DebitoFileParser> getAllParsers() {
        List<DebitoFileParser> cached = this.cachedSortedParsers;
        if (cached != null) {
            return cached;
        }
        List<DebitoFileParser> parsers;
        if (registeredParsers != null && !registeredParsers.isEmpty()) {
            parsers = new ArrayList<>(registeredParsers);
        } else {
            parsers = Stream.of(
                    medifePdfParser,
                    privamedPdfParser,
                    medicusPdfParser,
                    medicusSpoolTextParser,
                    ospiaPdfParser,
                    hominisPdfParser,
                    omintPdfParser,
                    swissMedicalPdfParser,
                    sancorPdfParser,
                    sancorExcelParser,
                    hominisExcelParser,
                    medicusExcelParser,
                    osdeExcelParser,
                    osdePdfParser,
                    galenoExcelParser,
                    ospiaExcelParser,
                    premedicExcelParser,
                    premedicPdfParser,
                    configurableTabularDebitoParser,
                    plantillaUnificadaParser,
                    genericoTabularParser
            ).filter(Objects::nonNull).collect(Collectors.toList());
        }

        // Interruptor plantilla unificada vs parsers tabulares por institución (PDF y TXT no se tocan)
        boolean hayUnificado = parsers.stream().anyMatch(p -> p instanceof PlantillaUnificadaParser);
        if (parsersLegacyTabulares || !hayUnificado) {
            parsers.removeIf(p -> p instanceof PlantillaUnificadaParser);
        } else {
            parsers.removeIf(DebitoParserFactory::esParserTabularLegacy);
        }
        // Excluir el parser genérico de la lista principal para que solo actúe como fallback de último recurso
        parsers.removeIf(p -> p instanceof GenericoTabularParser);

        // Ordenar por prioridad descendente (mayor valor ejecuta primero)
        parsers.sort(Comparator.comparingInt(DebitoFileParser::getPrioridad).reversed());
        List<DebitoFileParser> immutable = List.copyOf(parsers);
        if (!immutable.isEmpty()) {
            this.cachedSortedParsers = immutable;
            if (log.isDebugEnabled()) {
                log.debug("[DebitoParserFactory] Parsers ordenados: {}",
                        immutable.stream().map(p -> p.getClass().getSimpleName() + "(" + p.getPrioridad() + ")").collect(Collectors.toList()));
            }
        }
        return immutable;
    }
}
