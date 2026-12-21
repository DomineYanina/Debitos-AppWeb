package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractPdfDebitoParser;
import com.debitos.backend.service.importacion.ocr.PdfOcrService;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser completo para planillas de "AJUSTE DE FACTURACIÓN" en PDF de OSPIA (Cobertura 477).
 * Soporta tanto:
 * 1) PDFs digitales con capa de texto (extracción posicional por columnas o fallback por líneas), como
 * 2) PDFs escaneados / rasterizados sin capa de texto (auto-rotación 0°/90°/180°/270°, corrección de
 *    inclinación/cizallamiento del escáner, detección de grilla tabular y OCR celda por celda con Tess4J).
 */
@Component
public class OspiaPdfParser extends AbstractPdfDebitoParser {

    private static final Logger log = LoggerFactory.getLogger(OspiaPdfParser.class);

    private static final int RENDER_DPI = 300;
    private static final int MIN_DIGITAL_ALNUM_CHARS = 30;

    @org.springframework.beans.factory.annotation.Value("${app.ocr.render-dpi:300}")
    private int renderDpi = RENDER_DPI;

    private static final Pattern PATTERN_477 = Pattern.compile("(?:^|\\D)477(?:\\D|$)");
    private static final Pattern PATTERN_FACTURA_NOMBRE_PREFIJO = Pattern.compile(
            "^\\s*(?:477|ospia)[-_ ]+(?:([A-Za-z])[-_ ]+)?(\\d{1,5})[-_ ]+(\\d{1,8})",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern PATTERN_FACTURA_NOMBRE = Pattern.compile(
            "(?:^|[^A-Za-z0-9])(?:([A-Za-z])[-_ ]+)?(\\d{1,5})[-_ ]+(\\d{1,8})",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern PATTERN_FACTURA_HEADER = Pattern.compile(
            "(?:FACTURA|COMPROBANTE)\\s*(?:N[°º*'\".:\\-]?|NUMERO)?\\s*[:.\\-]?\\s*([A-Za-z])?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern PATTERN_ANIO = Pattern.compile("\\b(20\\d{2})\\b");
    private static final Pattern PATTERN_DNI_LINE = Pattern.compile(
            "(?:[DB][.,:;\\s]*[ANMH][.,:;\\s]*[IL1l|kA\\]¡][.,:;]?|D\\.?N\\.?I\\.?|DNI|DOCUMENTO)\\s*[:.,;\\-]?\\s*(\\d{7,10})",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern PATTERN_DNI_DIGITS = Pattern.compile("\\b(\\d{7,10})\\b");
    private static final Pattern PATTERN_DATE_DAY_MONTH = Pattern.compile("\\b(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?\\b");
    private static final Pattern PATTERN_MONTO_TOKEN = Pattern.compile("(\\d{1,3}(?:\\.\\d{3})*,\\d{1,2}|\\d+(?:[.,]\\d{1,2})?)");
    private static final Pattern PATTERN_TRES_MONTOS_FINAL = Pattern.compile(
            "(.*?)\\s+(\\d+(?:[.,]\\d{1,2})?)\\s+(\\d+(?:[.,]\\d{1,2})?)\\s+(\\d+(?:[.,]\\d{1,2})?)\\s*$"
    );

    private static final List<String> ORIENTATION_KEYWORDS = List.of(
            "OSPIA", "FACTURA", "PRESTADOR", "PERIODO", "AJUSTE", "BENEFICIARIO",
            "MOTIVO", "DEBITADO", "FACTURADO", "ACREDITADO", "CLINICA", "TRANSPORTE", "TOTAL", "FECHA"
    );

    private PdfOcrService pdfOcrService;

    public OspiaPdfParser() {
    }

    @Autowired(required = false)
    public OspiaPdfParser(PdfOcrService pdfOcrService) {
        this.pdfOcrService = pdfOcrService;
    }

    private PdfOcrService getOcrService() {
        if (this.pdfOcrService == null) {
            this.pdfOcrService = new PdfOcrService();
        }
        return this.pdfOcrService;
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        return soporta(nombreArchivo, contenido, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase(Locale.ROOT).trim();
        if (!lower.endsWith(".pdf")) return false;

        if ("477".equals(codigoCoberturaHint)) return true;
        if (PATTERN_477.matcher(lower).find() || lower.contains("ospia")) return true;

        if (contenido != null && contenido.length > 50) {
            String s = new String(contenido, 0, Math.min(contenido.length, 2000));
            if (s.toUpperCase(Locale.ROOT).contains("OSPIA")) return true;
        }
        return false;
    }

    @Override
    public int getPrioridad() {
        return 30;
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setCodigoCoberturaDetectada("477");
        doc.setNombreCoberturaDetectada("OSPIA PROVINCIA DE BUENOS AIRES");

        parsearFacturaDesdeNombreOspia(doc, nombreArchivo);

        byte[] allBytes = inputStream.readAllBytes();
        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String fullText = stripper.getText(pdDoc).trim();
            int alnumCount = contarAlfanumericos(fullText);

            if (alnumCount >= MIN_DIGITAL_ALNUM_CHARS) {
                log.info("[OspiaPdfParser] '{}' detectado como PDF digital ({} caracteres). Ejecutando extracción de texto.",
                        nombreArchivo, alnumCount);
                parsearPdfDigital(pdDoc, fullText, doc);
            } else {
                log.info("[OspiaPdfParser] '{}' sin capa de texto digital ({} caracteres en {} páginas). Ejecutando OCR.",
                        nombreArchivo, alnumCount, pdDoc.getNumberOfPages());
                parsearPdfEscaneado(pdDoc, nombreArchivo, doc);
            }
        }

        return doc;
    }

    // =========================================================================
    // MODO 1: EXTRACCIÓN DESDE PDF DIGITAL (CON CAPA DE TEXTO)
    // =========================================================================

    private void parsearPdfDigital(PDDocument pdDoc, String fullText, DebitoDocumentoExtraidoDTO doc) throws Exception {
        Integer anioPeriodo = extraerMetadatosDesdeTexto(doc, fullText);
        List<RawOspiaRow> filas = extraerFilasDigitalPosicional(pdDoc);

        if (filas.isEmpty()) {
            filas = extraerFilasDesdeTextoPlano(fullText);
        }

        poblarItemsEnDocumento(doc, filas, anioPeriodo);
        log.info("[OspiaPdfParser] PDF digital '{}': {} ítems extraídos, total debitado: {}",
                doc.getNombreArchivo(), doc.getItems().size(), doc.getTotalDebitadoArchivo());
    }

    private List<RawOspiaRow> extraerFilasDigitalPosicional(PDDocument pdDoc) throws Exception {
        List<RawOspiaRow> resultado = new ArrayList<>();
        float[] colXPersistido = null;

        for (int page = 1; page <= pdDoc.getNumberOfPages(); page++) {
            List<PdfTextChunk> chunks = extractCellChunksDigital(pdDoc, page);
            if (chunks.isEmpty()) continue;

            List<List<PdfTextChunk>> visualLines = agruparChunksEnLineasVisuales(chunks, 4.0f);
            float[] colX = detectarColumnasHeaderDigital(visualLines);
            int startLine = 0;

            if (colX != null) {
                colXPersistido = colX;
                startLine = encontrarIndiceLineaHeaderDigital(visualLines) + 1;
            } else if (colXPersistido != null) {
                colX = colXPersistido;
            } else {
                continue;
            }

            RawOspiaRow actual = null;
            StringBuilder pendingPractica = new StringBuilder();
            StringBuilder pendingBeneficiario = new StringBuilder();
            StringBuilder pendingMotivo = new StringBuilder();

            for (int i = startLine; i < visualLines.size(); i++) {
                List<PdfTextChunk> line = visualLines.get(i);
                String[] cols = asignarChunksAColumnas(line, colX);
                String joinedAll = String.join(" ", cols).trim();
                if (joinedAll.isBlank()) continue;

                if (esLineaRuidoOEncabezadoOspia(joinedAll)) {
                    continue;
                }
                if (esFilaResumen(cols[0], cols[1], cols[2]) || esFilaResumen(joinedAll, null, null)) {
                    if (actual != null) {
                        resultado.add(actual);
                        actual = null;
                    }
                    pendingPractica.setLength(0);
                    pendingBeneficiario.setLength(0);
                    pendingMotivo.setLength(0);
                    continue;
                }

                boolean tieneMontos = !cols[3].isBlank() || !cols[4].isBlank() || !cols[5].isBlank();
                if (tieneMontos) {
                    if (actual != null) {
                        resultado.add(actual);
                    }
                    actual = new RawOspiaRow(
                            unirTexto(pendingPractica.toString(), cols[0], "\n"),
                            unirTexto(pendingBeneficiario.toString(), cols[1], "\n"),
                            unirTexto(pendingMotivo.toString(), cols[2], " "),
                            cols[3],
                            cols[4],
                            cols[5]
                    );
                    pendingPractica.setLength(0);
                    pendingBeneficiario.setLength(0);
                    pendingMotivo.setLength(0);
                } else {
                    // Línea multilínea sin importes: puede ser continuación de la fila anterior (ej. "D.N.I. ...", "Pertenece a ...")
                    // o la primera línea visual de la siguiente fila cuando los importes están centrados verticalmente.
                    if (actual != null && esContinuacionDeFilaAnterior(cols[0], cols[1], cols[2], actual)) {
                        actual.practica = unirTexto(actual.practica, cols[0], "\n");
                        actual.beneficiario = unirTexto(actual.beneficiario, cols[1], "\n");
                        actual.motivo = unirTexto(actual.motivo, cols[2], " ");
                    } else {
                        if (actual != null) {
                            resultado.add(actual);
                            actual = null;
                        }
                        if (!cols[0].isBlank()) appendWithSep(pendingPractica, cols[0], "\n");
                        if (!cols[1].isBlank()) appendWithSep(pendingBeneficiario, cols[1], "\n");
                        if (!cols[2].isBlank()) appendWithSep(pendingMotivo, cols[2], " ");
                    }
                }
            }

            if (actual != null) {
                resultado.add(actual);
            }
        }

        return resultado;
    }

    /**
     * Extrae fragmentos de texto respetando separaciones horizontales entre celdas dentro de una misma línea,
     * evitando que PDFBox agrupe toda una fila de encabezados o importes en una única coordenada X.
     */
    private List<PdfTextChunk> extractCellChunksDigital(PDDocument pdDoc, int pageNumber) throws Exception {
        List<PdfTextChunk> chunks = new ArrayList<>();
        PDFTextStripper stripper = new PDFTextStripper() {
            @Override
            protected void writeString(String text, List<org.apache.pdfbox.text.TextPosition> textPositions) throws java.io.IOException {
                if (textPositions != null && !textPositions.isEmpty()) {
                    StringBuilder cur = new StringBuilder();
                    float startX = textPositions.get(0).getXDirAdj();
                    float startY = textPositions.get(0).getYDirAdj();
                    org.apache.pdfbox.text.TextPosition prev = null;

                    for (org.apache.pdfbox.text.TextPosition tp : textPositions) {
                        if (prev != null) {
                            float gap = tp.getXDirAdj() - (prev.getXDirAdj() + prev.getWidthDirAdj());
                            float spaceW = Math.max(prev.getWidthOfSpace(), 2.5f);
                            // Un salto horizontal >= 2.2x ancho de espacio indica cambio de celda/columna
                            if (gap > spaceW * 2.2f || Math.abs(tp.getYDirAdj() - startY) > 4.0f) {
                                String s = cur.toString().trim();
                                if (!s.isEmpty()) {
                                    chunks.add(new PdfTextChunk(startX, startY, s));
                                }
                                cur.setLength(0);
                                startX = tp.getXDirAdj();
                                startY = tp.getYDirAdj();
                            }
                        }
                        cur.append(tp.getUnicode());
                        prev = tp;
                    }
                    String s = cur.toString().trim();
                    if (!s.isEmpty()) {
                        chunks.add(new PdfTextChunk(startX, startY, s));
                    }
                }
                super.writeString(text, textPositions);
            }
        };
        stripper.setSortByPosition(true);
        stripper.setStartPage(pageNumber);
        stripper.setEndPage(pageNumber);
        stripper.getText(pdDoc);
        return chunks;
    }

    private List<List<PdfTextChunk>> agruparChunksEnLineasVisuales(List<PdfTextChunk> chunks, float yTolerance) {
        List<PdfTextChunk> sorted = new ArrayList<>();
        for (PdfTextChunk c : chunks) {
            if (c.text != null && !c.text.isBlank()) {
                sorted.add(c);
            }
        }
        sorted.sort(Comparator.comparingDouble((PdfTextChunk c) -> c.y).thenComparingDouble(c -> c.x));

        List<List<PdfTextChunk>> lines = new ArrayList<>();
        for (PdfTextChunk chunk : sorted) {
            if (lines.isEmpty()) {
                List<PdfTextChunk> newLine = new ArrayList<>();
                newLine.add(chunk);
                lines.add(newLine);
            } else {
                List<PdfTextChunk> last = lines.get(lines.size() - 1);
                float refY = last.get(0).y;
                if (Math.abs(chunk.y - refY) <= yTolerance) {
                    last.add(chunk);
                } else {
                    List<PdfTextChunk> newLine = new ArrayList<>();
                    newLine.add(chunk);
                    lines.add(newLine);
                }
            }
        }
        for (List<PdfTextChunk> line : lines) {
            line.sort(Comparator.comparingDouble(c -> c.x));
        }
        return lines;
    }

    private int encontrarIndiceLineaHeaderDigital(List<List<PdfTextChunk>> visualLines) {
        for (int i = 0; i < Math.min(25, visualLines.size()); i++) {
            String rowTxt = normalizarMayusSinAcentos(concatChunks(visualLines.get(i)));
            if ((rowTxt.contains("BENEFICIARIO") || rowTxt.contains("MOTIVO"))
                    && (rowTxt.contains("DEBITADO") || rowTxt.contains("FACTURADO") || rowTxt.contains("ACREDITADO"))) {
                // Si el encabezado de montos ocupa 2-3 líneas ("Importe" / "Facturado" / "($)"), avanzar hasta la última línea del header
                int lastHeader = i;
                for (int k = i + 1; k < Math.min(visualLines.size(), i + 4); k++) {
                    String nextTxt = normalizarMayusSinAcentos(concatChunks(visualLines.get(k)));
                    if (nextTxt.contains("FACTURADO") || nextTxt.contains("DEBITADO")
                            || nextTxt.contains("ACREDITADO") || nextTxt.equals("($) ($) ($)")
                            || nextTxt.matches("^[\\($\\)\\s]+$")) {
                        lastHeader = k;
                    } else {
                        break;
                    }
                }
                return lastHeader;
            }
        }
        return -1;
    }

    private float[] detectarColumnasHeaderDigital(List<List<PdfTextChunk>> visualLines) {
        Float xBenef = null, xMotivo = null, xFact = null, xDeb = null, xAcred = null;
        int headerStart = -1;

        for (int i = 0; i < Math.min(25, visualLines.size()); i++) {
            String rowTxt = normalizarMayusSinAcentos(concatChunks(visualLines.get(i)));
            if (rowTxt.contains("PERIODO") || rowTxt.contains("PRESTADOR") || rowTxt.contains("FACTURA N")) {
                continue;
            }
            if (rowTxt.contains("BENEFICIARIO") || rowTxt.contains("MOTIVO DEL DEBITO") || rowTxt.contains("DEBITADO")) {
                if (headerStart == -1) headerStart = i;
                for (int k = i; k < Math.min(visualLines.size(), i + 4); k++) {
                    String kTxt = normalizarMayusSinAcentos(concatChunks(visualLines.get(k)));
                    if (kTxt.contains("PERIODO") || kTxt.contains("PRESTADOR")) continue;
                    for (PdfTextChunk c : visualLines.get(k)) {
                        String u = normalizarMayusSinAcentos(c.text);
                        if (xBenef == null && u.contains("BENEFICIARIO")) xBenef = c.x;
                        if (xMotivo == null && u.contains("MOTIVO")) xMotivo = c.x;
                        if (xFact == null && u.contains("FACTURADO") && !u.contains("PERIODO")) xFact = c.x;
                        if (xDeb == null && u.contains("DEBITADO") && !u.contains("MOTIVO")) xDeb = c.x;
                        if (xAcred == null && u.contains("ACREDITADO")) xAcred = c.x;
                    }
                }
                if (xBenef != null && xDeb != null) {
                    break;
                }
            }
        }

        if (xBenef == null || xDeb == null) {
            return null;
        }
        if (xMotivo == null) xMotivo = xBenef + 140f;
        if (xFact == null) xFact = xDeb - 65f;
        if (xAcred == null) xAcred = xDeb + 65f;

        // Los encabezados "Beneficiario" y "Motivo del débito" suelen estar centrados en su columna:
        // ajustamos los límites por punto medio / desplazamiento conservador para asignación limpia.
        float b1 = Math.max(20f, xBenef - 45f);
        float b2 = Math.max(b1 + 50f, xMotivo - 45f);
        float b3 = Math.max(b2 + 50f, xFact - 25f);
        float b4 = (xFact + xDeb) / 2f;
        float b5 = (xDeb + xAcred) / 2f;
        return new float[]{0f, b1, b2, b3, b4, b5};
    }

    private String[] asignarChunksAColumnas(List<PdfTextChunk> line, float[] colBounds) {
        StringBuilder[] cols = new StringBuilder[6];
        for (int i = 0; i < 6; i++) cols[i] = new StringBuilder();

        for (PdfTextChunk c : line) {
            int col = 0;
            for (int b = 5; b >= 1; b--) {
                if (c.x >= colBounds[b]) {
                    col = b;
                    break;
                }
            }
            appendWithSep(cols[col], c.text, " ");
        }

        String[] res = new String[6];
        for (int i = 0; i < 6; i++) res[i] = cols[i].toString().trim();
        return res;
    }

    private boolean esContinuacionDeFilaAnterior(String practica, String beneficiario, String motivo, RawOspiaRow anterior) {
        String bNorm = normalizarMayusSinAcentos(beneficiario);
        String pNorm = normalizarMayusSinAcentos(practica);
        if (bNorm.contains("D.N.I") || bNorm.contains("DNI") || PATTERN_DNI_LINE.matcher(beneficiario).find()) {
            return true;
        }
        if (pNorm.startsWith("PERTENECE A")) {
            return true;
        }
        // Si la fila anterior aún no tenía DNI en beneficiario y esta línea solo trae texto de continuación en práctica/motivo
        return anterior.practica != null && !anterior.practica.isBlank() && beneficiario.isBlank() && !practica.isBlank()
                && anterior.beneficiario.isBlank() && !pNorm.matches(".*\\d{1,2}/\\d{1,2}.*");
    }

    /**
     * Fallback por texto plano (sirve tanto para PDFs digitales sin encabezados claros como para OCR sin grilla).
     * Soporta el formato real OSPIA con 3 importes al final (Facturado, Debitado, Acreditado -> toma el PENÚLTIMO como Debitado)
     * y también un formato tabular estándar que empiece con fecha dd/MM/yyyy.
     */
    List<RawOspiaRow> extraerFilasDesdeTextoPlano(String fullText) {
        List<RawOspiaRow> filas = new ArrayList<>();
        if (fullText == null || fullText.isBlank()) {
            return filas;
        }

        String[] lines = fullText.split("\\r?\\n");
        RawOspiaRow ultima = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty() || esLineaRuidoOEncabezadoOspia(line)) {
                continue;
            }
            if (esFilaResumen(line, null, null)) {
                ultima = null;
                continue;
            }

            // 1. Formato OSPIA estándar: texto descriptivo + 3 importes al final (Facturado, Debitado, Acreditado)
            Matcher m3 = PATTERN_TRES_MONTOS_FINAL.matcher(line);
            if (m3.matches()) {
                String textoIzq = m3.group(1).trim();
                String factStr = m3.group(2);
                String debStr = m3.group(3);
                String acredStr = m3.group(4);

                if (esFilaResumen(textoIzq, null, null)) {
                    ultima = null;
                    continue;
                }

                // Separar en Práctica / Beneficiario / Motivo cuando vienen separados por 2+ espacios o pipe
                String[] partes = textoIzq.split("\\s{2,}|\\t+");
                String practica = partes.length >= 1 ? partes[0].trim() : textoIzq;
                String beneficiario = partes.length >= 3 ? partes[1].trim() : "";
                String motivo = partes.length >= 3 ? partes[2].trim() : (partes.length == 2 ? partes[1].trim() : "");

                RawOspiaRow row = new RawOspiaRow(practica, beneficiario, motivo, factStr, debStr, acredStr);
                filas.add(row);
                ultima = row;
                continue;
            }

            // 2. Continuación de DNI / segunda línea perteneciente a la fila anterior
            if (ultima != null && (PATTERN_DNI_LINE.matcher(line).find()
                    || normalizarMayusSinAcentos(line).startsWith("PERTENECE A"))) {
                if (PATTERN_DNI_LINE.matcher(line).find()) {
                    ultima.beneficiario = unirTexto(ultima.beneficiario, line, "\n");
                } else {
                    ultima.practica = unirTexto(ultima.practica, line, "\n");
                }
                continue;
            }

            // 3. Compatibilidad retroactiva con liquidaciones digitales tabulares iniciadas por dd/MM/yyyy
            if (line.matches("^\\d{2}/\\d{2}/\\d{4}\\s+.*")) {
                String[] tokens = line.split("\\s+");
                if (tokens.length >= 5) {
                    String fechaTok = tokens[0];
                    String codigo = tokens[1];
                    String debTok = tokens[tokens.length - 1];
                    // Si los últimos 3 tokens son numéricos y el último es 0.00/0,00, el debitado es el penúltimo
                    if (tokens.length >= 6 && esTokenNumerico(tokens[tokens.length - 1])
                            && esTokenNumerico(tokens[tokens.length - 2])
                            && esTokenNumerico(tokens[tokens.length - 3])
                            && parsearImporteOcr(tokens[tokens.length - 1]).compareTo(BigDecimal.ZERO) == 0
                            && parsearImporteOcr(tokens[tokens.length - 2]).compareTo(BigDecimal.ZERO) > 0) {
                        debTok = tokens[tokens.length - 2];
                    }
                    RawOspiaRow row = new RawOspiaRow(fechaTok + " " + codigo, "", "Débito OSPIA", "", debTok, "");
                    row.codigoExplicito = codigo;
                    filas.add(row);
                    ultima = row;
                }
            }
        }

        return filas;
    }

    // =========================================================================
    // MODO 2: EXTRACCIÓN DESDE PDF ESCANEADO (IMAGEN + AUTO-ROTACIÓN + GRILLA + OCR)
    // =========================================================================

    private void parsearPdfEscaneado(PDDocument pdDoc, String nombreArchivo, DebitoDocumentoExtraidoDTO doc) throws Exception {
        PdfOcrService ocr = getOcrService();
        PDFRenderer renderer = new PDFRenderer(pdDoc);

        Integer anioPeriodo = null;
        Integer rotacionConfirmada = null;
        List<RawOspiaRow> filasExtraidas = new ArrayList<>();
        boolean reconocioEstructuraOspia = false;
        BigDecimal totalLeidoEnPlanilla = null;

        try {
            for (int pageIdx = 0; pageIdx < pdDoc.getNumberOfPages(); pageIdx++) {
                long tPage = System.currentTimeMillis();
                int dpi = renderDpi > 0 ? renderDpi : RENDER_DPI;
                BufferedImage rawPage = renderer.renderImageWithDPI(pageIdx, dpi, ImageType.GRAY);

                OrientedPage oriented = orientarYDerecharPagina(rawPage, rotacionConfirmada, ocr);
                if (oriented.rotationConfirmed) {
                    rotacionConfirmada = oriented.rotationDeg;
                }

                BufferedImage img = oriented.image;
                List<Integer> hLines = oriented.hLines;

                // Procesar metadatos ya extraídos del encabezado durante la detección de orientación
                if (!oriented.headerOcrText.isBlank()) {
                    Integer y = extraerMetadatosDesdeTexto(doc, oriented.headerOcrText);
                    if (y != null && anioPeriodo == null) {
                        anioPeriodo = y;
                    }
                    if (contarKeywordsOspia(oriented.headerOcrText) >= 2) {
                        reconocioEstructuraOspia = true;
                    }
                }

                ColumnGridModel grid = null;
                int headerRowIdx = -1;
                if (hLines.size() >= 4) {
                    headerRowIdx = detectarFilaEncabezadoGrilla(img, hLines, ocr);
                    grid = fitColumnGrid(img, hLines, headerRowIdx);
                }

                if (grid != null) {
                    reconocioEstructuraOspia = true;

                    // Extraer metadatos adicionales de las filas por encima del encabezado si aún falta factura o año
                    if (doc.getFacturaNumeroDetectado() == null || anioPeriodo == null) {
                        for (int r = 0; r < headerRowIdx; r++) {
                            int[] mb = grid.boundsAt((hLines.get(r) + hLines.get(r + 1)) / 2.0, img.getWidth());
                            BufferedImage metaCrop = cropCleanCell(img, mb[0], hLines.get(r), mb[6], hLines.get(r + 1), false, 24);
                            if (metaCrop != null) {
                                String metaTxt = ocr.ocrTextBlock(metaCrop);
                                Integer y = extraerMetadatosDesdeTexto(doc, metaTxt);
                                if (y != null && anioPeriodo == null) {
                                    anioPeriodo = y;
                                }
                            }
                        }
                    }

                    int filasPagina = 0;
                    for (int r = headerRowIdx + 1; r < hLines.size() - 1; r++) {
                        int y1 = hLines.get(r);
                        int y2 = hLines.get(r + 1);
                        int[] cBounds = grid.boundsAt((y1 + y2) / 2.0, img.getWidth());

                        List<Integer> rowV = findRowVerticalLines(img, y1, y2);
                        boolean esFilaCombinada = rowV.size() <= 4;
                        if (esFilaCombinada) {
                            // Fila combinada típica de TRANSPORTE o TOTAL
                            log.debug("[OspiaPdfParser] Página {} fila {} omitida por ser fila combinada de resumen (divisores={}).",
                                    pageIdx + 1, r, rowV.size());
                            continue;
                        }

                        BufferedImage cPractica = cropCleanCell(img, cBounds[0], y1, cBounds[1], y2, false, 24);
                        BufferedImage cBenef = cropCleanCell(img, cBounds[1], y1, cBounds[2], y2, false, 24);
                        BufferedImage cMotivo = cropCleanCell(img, cBounds[2], y1, cBounds[3], y2, false, 24);
                        BufferedImage cFact = cropCleanCell(img, cBounds[3], y1, cBounds[4], y2, true, 24);
                        BufferedImage cDeb = cropCleanCell(img, cBounds[4], y1, cBounds[5], y2, true, 24);
                        BufferedImage cAcred = cropCleanCell(img, cBounds[5], y1, cBounds[6], y2, true, 24);

                        String practica = cPractica != null ? ocr.ocrTextBlock(cPractica).trim() : "";
                        String beneficiario = cBenef != null ? ocr.ocrTextBlock(cBenef).trim() : "";
                        String motivo = cMotivo != null ? ocr.ocrTextBlock(cMotivo).trim() : "";
                        String factStr = cFact != null ? ocr.ocrNumericLine(cFact).trim() : "";
                        String debStr = cDeb != null ? ocr.ocrNumericLine(cDeb).trim() : "";
                        String acredStr = cAcred != null ? ocr.ocrNumericLine(cAcred).trim() : "";

                        // Recuperación inteligente de la línea superior del Beneficiario (ej. nombre largo pegado al borde superior)
                        if (necesitaRecuperarNombreBeneficiario(beneficiario)) {
                            int yMid = y1 + (int) Math.round((y2 - y1) * 0.56);
                            BufferedImage topNameCrop = cropCleanCell(img, cBounds[1], y1, cBounds[2], yMid, false, 24);
                            if (topNameCrop != null) {
                                String nombreRecup = ocr.ocrSingleLineText(topNameCrop).trim();
                                if (contarLetras(nombreRecup) >= 4 && !PATTERN_DNI_LINE.matcher(nombreRecup).find()) {
                                    beneficiario = nombreRecup + "\n" + beneficiario;
                                }
                            }
                        }

                        if (esFilaResumen(practica, beneficiario, motivo)) {
                            continue;
                        }
                        if (practica.isBlank() && beneficiario.isBlank() && debStr.isBlank()) {
                            continue;
                        }

                        filasExtraidas.add(new RawOspiaRow(practica, beneficiario, motivo, factStr, debStr, acredStr));
                        filasPagina++;
                    }

                    // Lectura opcional del recuadro TOTAL debajo de la última línea horizontal (para auditoría en logs)
                    BigDecimal totPag = intentarLeerTotalDebajoTabla(img, hLines.get(hLines.size() - 1), grid, ocr);
                    if (totPag != null && totPag.compareTo(BigDecimal.ZERO) > 0) {
                        totalLeidoEnPlanilla = totPag;
                    }

                    log.info("[OspiaPdfParser] Página {} escaneada procesada por grilla: {} filas ({} ms).",
                            pageIdx + 1, filasPagina, (System.currentTimeMillis() - tPage));
                } else {
                    // Fallback para PDFs escaneados sin líneas de grilla detectables
                    log.info("[OspiaPdfParser] Página {} sin grilla tabular detectable; ejecutando OCR de página completa.",
                            pageIdx + 1);
                    String pageOcr = ocr.ocrAutoPage(img);
                    Integer y = extraerMetadatosDesdeTexto(doc, pageOcr);
                    if (y != null && anioPeriodo == null) {
                        anioPeriodo = y;
                    }
                    if (contarKeywordsOspia(pageOcr) >= 2) {
                        reconocioEstructuraOspia = true;
                    }
                    filasExtraidas.addAll(extraerFilasDesdeTextoPlano(pageOcr));
                }
            }
        } catch (PdfOcrService.OcrUnavailableException ex) {
            log.error("[OspiaPdfParser] Motor OCR no disponible para '{}': {}", nombreArchivo, ex.getMessage());
            throw new IllegalArgumentException(
                    "El archivo PDF '" + nombreArchivo + "' es un documento escaneado (sin capa de texto) "
                            + "y el motor OCR (Tesseract) no se encuentra disponible en el servidor. "
                            + "Verificá la instalación de tesseract-ocr o importá el detalle en formato Excel (.xlsx/.xls).",
                    ex
            );
        }

        poblarItemsEnDocumento(doc, filasExtraidas, anioPeriodo);

        if (doc.getItems().isEmpty() && !reconocioEstructuraOspia) {
            throw new IllegalArgumentException(
                    "El archivo PDF escaneado '" + nombreArchivo + "' no contiene texto digital ni pudo interpretarse "
                            + "como una planilla de débitos de OSPIA mediante OCR. Verificá la calidad del escaneo "
                            + "o importá el detalle en formato Excel (.xlsx/.xls)."
            );
        }

        if (totalLeidoEnPlanilla != null) {
            BigDecimal diff = doc.getTotalDebitadoArchivo().subtract(totalLeidoEnPlanilla).abs();
            log.info("[OspiaPdfParser] Validación TOTAL OCR '{}': suma ítems={} vs TOTAL planilla={} (dif={}).",
                    nombreArchivo, doc.getTotalDebitadoArchivo(), totalLeidoEnPlanilla, diff);
        }

        log.info("[OspiaPdfParser] PDF escaneado '{}' procesado por OCR: {} ítems extraídos, total debitado: {}",
                nombreArchivo, doc.getItems().size(), doc.getTotalDebitadoArchivo());
    }

    // =========================================================================
    // CONVERSIÓN DE FILAS OSPIA -> DebitoItemExtraidoDTO (ALINEADO CON OspiaExcelParser)
    // =========================================================================

    private void poblarItemsEnDocumento(DebitoDocumentoExtraidoDTO doc, List<RawOspiaRow> filas, Integer anioPeriodo) {
        List<DebitoItemExtraidoDTO> items = new ArrayList<>();
        BigDecimal totalDebitado = BigDecimal.ZERO;
        int itemIndex = 1;

        for (RawOspiaRow row : filas) {
            String practicaLimpia = limpiarTextoPractica(row.practica);
            String beneficiarioRaw = row.beneficiario != null ? row.beneficiario.trim() : "";
            String motivoLimpio = limpiarTextoMotivo(row.motivo);

            // Omitir filas de encabezado tabular que pudieran reaparecer entre páginas
            String benefUpper = normalizarMayusSinAcentos(beneficiarioRaw);
            String motUpper = normalizarMayusSinAcentos(motivoLimpio);
            if ("BENEFICIARIO".equals(benefUpper) || motUpper.contains("MOTIVO DEL DEBITO")) {
                continue;
            }
            if (esFilaResumen(practicaLimpia, beneficiarioRaw, motivoLimpio)) {
                continue;
            }

            BigDecimal facturado = parsearImporteOcr(row.facturadoStr);
            BigDecimal debitado = parsearImporteOcr(row.debitadoStr);
            BigDecimal acreditado = parsearImporteOcr(row.acreditadoStr);

            if (debitado.compareTo(BigDecimal.ZERO) == 0 && practicaLimpia.isBlank() && beneficiarioRaw.isBlank()) {
                continue;
            }

            String dni = null;
            String paciente = null;

            if (!beneficiarioRaw.isBlank()) {
                Matcher dm = PATTERN_DNI_LINE.matcher(beneficiarioRaw);
                if (dm.find()) {
                    dni = dm.group(1);
                    String sinDni = beneficiarioRaw.substring(0, dm.start()) + " " + beneficiarioRaw.substring(dm.end());
                    paciente = limpiarNombrePaciente(sinDni);
                } else {
                    Matcher fallbackDigits = PATTERN_DNI_DIGITS.matcher(beneficiarioRaw);
                    if (fallbackDigits.find()) {
                        dni = fallbackDigits.group(1);
                        String sinDni = beneficiarioRaw.substring(0, fallbackDigits.start()) + " " + beneficiarioRaw.substring(fallbackDigits.end());
                        paciente = limpiarNombrePaciente(sinDni);
                    } else {
                        paciente = limpiarNombrePaciente(beneficiarioRaw);
                    }
                }
            }

            // Fallback: si Beneficiario vino vacío, buscar DNI y paciente en Práctica (ej. "Marinero Joaquin 27/8(Dni 57523494)...")
            if ((dni == null || paciente == null || paciente.isBlank()) && !practicaLimpia.isBlank()) {
                Matcher dm = PATTERN_DNI_LINE.matcher(practicaLimpia);
                if (!dm.find()) {
                    dm = Pattern.compile("(?:D\\.?N\\.?I\\.?|DNI)\\s*[:.]?\\s*(\\d{7,10})", Pattern.CASE_INSENSITIVE).matcher(practicaLimpia);
                    if (!dm.find()) dm = null;
                }
                if (dm != null) {
                    if (dni == null) {
                        dni = dm.group(1);
                    }
                    if (paciente == null || paciente.isBlank()) {
                        String preDni = practicaLimpia.substring(0, dm.start()).trim();
                        preDni = preDni.replaceAll("\\s*\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\s*\\(?$", "").trim();
                        String cand = limpiarNombrePaciente(preDni);
                        if (!cand.isBlank()) {
                            paciente = cand;
                        }
                    }
                }
            }

            LocalDate fecha = extraerFechaDeTexto(practicaLimpia, anioPeriodo);

            DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
            item.setNumeroFila(itemIndex++);
            item.setSocio(dni);
            item.setPaciente(paciente != null && !paciente.isBlank() ? paciente : null);
            item.setFecha(fecha);
            if (row.codigoExplicito != null && !row.codigoExplicito.isBlank()) {
                item.setCodigo(row.codigoExplicito);
            }
            item.setDescripcion(!practicaLimpia.isBlank() ? practicaLimpia : null);
            item.setFacturado(facturado);
            item.setDebitado(debitado);
            item.setAbonado(acreditado);
            item.setMotivoTexto(!motivoLimpio.isBlank() ? motivoLimpio : "Débito OSPIA");

            items.add(item);
            totalDebitado = totalDebitado.add(debitado);
        }

        // Consistencia intra-documento por DNI: si el mismo DNI aparece en otra fila con nombre completo
        // y en alguna fila el OCR perdió el nombre por interferencia de firma/sello, completar el paciente.
        java.util.Map<String, String> mejorNombrePorDni = new java.util.HashMap<>();
        for (DebitoItemExtraidoDTO it : items) {
            if (it.getSocio() != null && it.getPaciente() != null && tienePalabraReal(it.getPaciente())) {
                mejorNombrePorDni.merge(it.getSocio(), it.getPaciente(),
                        (a, b) -> b.length() > a.length() ? b : a);
            }
        }
        for (DebitoItemExtraidoDTO it : items) {
            if (it.getSocio() != null && (it.getPaciente() == null || !tienePalabraReal(it.getPaciente()))) {
                String refNombre = mejorNombrePorDni.get(it.getSocio());
                if (refNombre != null) {
                    it.setPaciente(refNombre);
                }
            }
        }

        doc.setItems(items);
        doc.setTotalDebitadoArchivo(totalDebitado);
    }

    // =========================================================================
    // ORIENTACIÓN, DESKEW Y DETECCIÓN DE GRILLA TABULAR (PURE JAVA AWT)
    // =========================================================================

    private static class OrientedPage {
        final BufferedImage image;
        final int rotationDeg;
        final boolean rotationConfirmed;
        final List<Integer> hLines;
        final String headerOcrText;

        OrientedPage(BufferedImage image, int rotationDeg, boolean rotationConfirmed, List<Integer> hLines, String headerOcrText) {
            this.image = image;
            this.rotationDeg = rotationDeg;
            this.rotationConfirmed = rotationConfirmed;
            this.hLines = hLines;
            this.headerOcrText = headerOcrText != null ? headerOcrText : "";
        }
    }

    private OrientedPage orientarYDerecharPagina(BufferedImage rawPage, Integer preferredRotation, PdfOcrService ocr) {
        List<Integer> candidates = new ArrayList<>();
        if (preferredRotation != null) {
            candidates.add(preferredRotation);
        }
        int[] defaults = (rawPage.getHeight() > rawPage.getWidth())
                ? new int[]{270, 90, 0, 180}
                : new int[]{0, 180, 270, 90};
        for (int deg : defaults) {
            if (!candidates.contains(deg)) {
                candidates.add(deg);
            }
        }

        OrientedPage best = null;
        int bestScore = -1;

        for (int deg : candidates) {
            BufferedImage rotated = rotateRightAngleCW(rawPage, deg);
            double deskewAngle = findExactDeskewAngle(rotated);
            BufferedImage upright = Math.abs(deskewAngle) >= 0.03 ? rotateByDegrees(rotated, deskewAngle) : rotated;
            List<Integer> hLines = findHorizontalLines(upright);

            String headerText = ocrHeaderSample(upright, hLines, ocr);
            int score = contarKeywordsOspia(headerText);

            if (score > bestScore) {
                bestScore = score;
                best = new OrientedPage(upright, deg, score >= 2, hLines, headerText);
            }
            if (score >= 2) {
                log.debug("[OspiaPdfParser] Orientación confirmada: {}° CW (deskew={}°, keywords={}, hLines={})",
                        deg, String.format(Locale.ROOT, "%.2f", deskewAngle), score, hLines.size());
                return best;
            }
        }

        return best != null ? best : new OrientedPage(rawPage, 0, false, Collections.emptyList(), "");
    }

    private String ocrHeaderSample(BufferedImage img, List<Integer> hLines, PdfOcrService ocr) {
        StringBuilder sb = new StringBuilder();
        if (hLines.size() >= 3) {
            int maxMetaRows = Math.min(2, hLines.size() - 1);
            int x1 = (int) (img.getWidth() * 0.02);
            int x2 = (int) (img.getWidth() * 0.94);
            for (int r = 0; r < maxMetaRows; r++) {
                BufferedImage strip = cropCleanCell(img, x1, hLines.get(r), x2, hLines.get(r + 1), false, 24);
                if (strip != null) {
                    appendWithSep(sb, ocr.ocrTextBlock(strip), "\n");
                }
            }
        } else {
            // Sin líneas horizontales detectadas: leer el tercio superior de la página
            int h = Math.max(100, (int) (img.getHeight() * 0.35));
            BufferedImage topStrip = img.getSubimage(0, 0, img.getWidth(), Math.min(h, img.getHeight()));
            sb.append(ocr.ocrTextBlock(topStrip));
        }
        return sb.toString();
    }

    private int detectarFilaEncabezadoGrilla(BufferedImage img, List<Integer> hLines, PdfOcrService ocr) {
        int maxIdx = Math.min(4, hLines.size() - 2);
        int x1 = (int) (img.getWidth() * 0.02);
        int x2 = (int) (img.getWidth() * 0.94);

        for (int r = 0; r <= maxIdx; r++) {
            int y1 = hLines.get(r);
            int y2 = hLines.get(r + 1);
            List<Integer> v = findRowVerticalLines(img, y1, y2);
            if (v.size() >= 5) {
                BufferedImage band = cropCleanCell(img, x1, y1, x2, y2, false, 20);
                if (band != null) {
                    String u = normalizarMayusSinAcentos(ocr.ocrTextBlock(band));
                    // Descartar filas de metadatos superiores ("Prestador:", "Período facturado:", "Factura N°:")
                    if (u.contains("PERIODO") || u.contains("PRESTADOR") || u.contains("FACTURA N")) {
                        continue;
                    }
                    if (u.contains("BENEFICIARIO") || u.contains("MOTIVO") || u.contains("DEBITADO") || u.contains("ACREDITADO")) {
                        return r;
                    }
                }
            }
        }
        // Fallback estándar de la planilla OSPIA: fila 0 = Prestador, fila 1 = Período/Factura, fila 2 = encabezados
        return Math.min(2, hLines.size() - 2);
    }

    private BigDecimal intentarLeerTotalDebajoTabla(BufferedImage img, int lastY, ColumnGridModel grid, PdfOcrService ocr) {
        int approxH = (int) Math.round(90 * (img.getWidth() / 3500.0));
        if (lastY + approxH >= img.getHeight()) {
            return null;
        }
        int[] tb = grid.boundsAt(lastY + approxH / 2.0, img.getWidth());
        BufferedImage totLbl = cropCleanCell(img, tb[3], lastY, tb[4], lastY + approxH, false, 24);
        if (totLbl == null) {
            return null;
        }
        String lbl = normalizarMayusSinAcentos(ocr.ocrSingleLineText(totLbl));
        if (!lbl.contains("TOTAL")) {
            return null;
        }
        BufferedImage totVal = cropCleanCell(img, tb[4], lastY, tb[5], lastY + approxH, true, 24);
        if (totVal == null) {
            return null;
        }
        return parsearImporteOcr(ocr.ocrNumericLine(totVal));
    }

    static BufferedImage rotateRightAngleCW(BufferedImage src, int degreesCW) {
        int deg = ((degreesCW % 360) + 360) % 360;
        if (deg == 0) {
            return src;
        }
        int w = src.getWidth();
        int h = src.getHeight();
        boolean swap = (deg == 90 || deg == 270);
        int dstW = swap ? h : w;
        int dstH = swap ? w : h;

        BufferedImage dst = new BufferedImage(dstW, dstH, BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g = dst.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, dstW, dstH);

        AffineTransform at = new AffineTransform();
        if (deg == 90) {
            at.translate(h, 0);
            at.rotate(Math.PI / 2);
        } else if (deg == 180) {
            at.translate(w, h);
            at.rotate(Math.PI);
        } else if (deg == 270) {
            at.translate(0, w);
            at.rotate(-Math.PI / 2);
        }
        g.drawImage(src, at, null);
        g.dispose();
        return dst;
    }

    static BufferedImage rotateByDegrees(BufferedImage img, double deg) {
        int w = img.getWidth();
        int h = img.getHeight();
        BufferedImage dst = new BufferedImage(w, h, BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g = dst.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, w, h);
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        AffineTransform at = AffineTransform.getRotateInstance(Math.toRadians(deg), w / 2.0, h / 2.0);
        g.drawImage(img, at, null);
        g.dispose();
        return dst;
    }

    private static int gray(BufferedImage img, int x, int y) {
        return (img.getRGB(x, y) >> 16) & 0xFF;
    }

    private static double findExactDeskewAngle(BufferedImage img) {
        int w = img.getWidth();
        int h = img.getHeight();
        int maxPts = 140_000;
        int[] px = new int[maxPts];
        int[] py = new int[maxPts];
        int count = 0;
        double cx = w / 2.0;
        double cy = h / 2.0;
        int stepX = Math.max(8, w / 350);

        for (int y = h / 12; y < h * 11 / 12 && count < maxPts; y++) {
            for (int x = w / 20; x < w * 19 / 20 && count < maxPts; x += stepX) {
                if (gray(img, x, y) < 150) {
                    px[count] = x;
                    py[count] = y;
                    count++;
                }
            }
        }
        if (count < 200) {
            return 0.0;
        }

        int[] hist = new int[h];
        double bestAngle = 0.0;
        double bestScore = -1.0;

        for (double deg = -3.5; deg <= 3.501; deg += 0.25) {
            double s = projectionScore(px, py, count, cx, cy, deg, hist, h);
            if (s > bestScore) {
                bestScore = s;
                bestAngle = deg;
            }
        }
        double base = bestAngle;
        for (double deg = base - 0.30; deg <= base + 0.301; deg += 0.03) {
            double s = projectionScore(px, py, count, cx, cy, deg, hist, h);
            if (s > bestScore) {
                bestScore = s;
                bestAngle = deg;
            }
        }
        return bestAngle;
    }

    private static double projectionScore(int[] px, int[] py, int count, double cx, double cy, double deg, int[] hist, int h) {
        Arrays.fill(hist, 0);
        double rad = Math.toRadians(deg);
        double sin = Math.sin(rad);
        double cos = Math.cos(rad);
        for (int i = 0; i < count; i++) {
            double dx = px[i] - cx;
            double dy = py[i] - cy;
            int ry = (int) Math.round(dx * sin + dy * cos + cy);
            if (ry >= 0 && ry < h) {
                hist[ry]++;
            }
        }
        double score = 0;
        for (int y = 0; y < h; y++) {
            double v = hist[y];
            score += v * v;
        }
        return score;
    }

    private static List<Integer> findHorizontalLines(BufferedImage img) {
        int w = img.getWidth();
        int h = img.getHeight();
        int marginX = (int) (w * 0.02);
        int marginY = (int) (h * 0.02);
        int spanX = w - 2 * marginX;
        if (spanX <= 50 || h <= 2 * marginY + 10) {
            return Collections.emptyList();
        }

        boolean[] isLineRow = new boolean[h];
        for (int y = Math.max(1, marginY); y < h - marginY - 1; y++) {
            int darkCols = 0;
            for (int x = marginX; x < w - marginX; x++) {
                if (gray(img, x, y) < 195 || gray(img, x, y - 1) < 195 || gray(img, x, y + 1) < 195) {
                    darkCols++;
                }
            }
            if (darkCols > spanX * 0.48) {
                isLineRow[y] = true;
            }
        }

        List<Integer> lines = new ArrayList<>();
        int minGap = Math.max(25, h / 80);
        int y = marginY;
        while (y < h - marginY) {
            if (isLineRow[y]) {
                int start = y;
                while (y < h - marginY && isLineRow[y]) y++;
                int center = (start + y - 1) / 2;
                if (lines.isEmpty() || center - lines.get(lines.size() - 1) > minGap) {
                    lines.add(center);
                }
            } else {
                y++;
            }
        }
        return lines;
    }

    private static List<Integer> findRowVerticalLines(BufferedImage img, int y1, int y2) {
        int w = img.getWidth();
        int marginX = (int) (w * 0.02);
        int rightLimit = (int) (w * 0.94);
        int top = y1 + 4;
        int bot = y2 - 4;
        int rowH = bot - top;
        if (rowH < 20 || rightLimit <= marginX + 10) {
            return Collections.emptyList();
        }

        double[] ratio = new double[w];
        for (int x = Math.max(1, marginX); x < rightLimit - 1; x++) {
            int dark = 0;
            for (int y = top; y < bot; y++) {
                if (gray(img, x, y) < 205 || gray(img, x - 1, y) < 205 || gray(img, x + 1, y) < 205) {
                    dark++;
                }
            }
            ratio[x] = (double) dark / rowH;
        }

        int minColGap = Math.max(60, w / 30);
        List<Integer> lines = new ArrayList<>();
        int x = marginX;
        while (x < rightLimit) {
            if (ratio[x] >= 0.78) {
                int bestX = x;
                while (x < rightLimit && ratio[x] >= 0.78) {
                    if (ratio[x] > ratio[bestX]) bestX = x;
                    x++;
                }
                if (lines.isEmpty() || bestX - lines.get(lines.size() - 1) > minColGap) {
                    lines.add(bestX);
                }
            } else {
                x++;
            }
        }
        return lines;
    }

    private static class ColumnGridModel {
        final double yRef;
        final double slope;
        final double[] xRef; // 7 divisores verticales para 6 columnas

        ColumnGridModel(double yRef, double slope, double[] xRef) {
            this.yRef = yRef;
            this.slope = slope;
            this.xRef = xRef;
        }

        int[] boundsAt(double y, int imgW) {
            int[] b = new int[7];
            for (int i = 0; i < 7; i++) {
                b[i] = Math.max(0, Math.min(imgW - 1, (int) Math.round(xRef[i] + slope * (y - yRef))));
            }
            return b;
        }
    }

    private static ColumnGridModel fitColumnGrid(BufferedImage img, List<Integer> hLines, int tableStartIdx) {
        List<Double> ys = new ArrayList<>();
        List<int[]> rows6 = new ArrayList<>();
        int imgW = img.getWidth();

        for (int r = tableStartIdx; r < hLines.size() - 1; r++) {
            int y1 = hLines.get(r);
            int y2 = hLines.get(r + 1);
            List<Integer> v = findRowVerticalLines(img, y1, y2);
            if (v.size() == 6 || v.size() == 7) {
                int[] arr = new int[7];
                for (int i = 0; i < 6; i++) arr[i] = v.get(i);
                arr[6] = (v.size() == 7) ? v.get(6) : Math.min(imgW - 10, arr[5] + (arr[5] - arr[4]));
                ys.add((y1 + y2) / 2.0);
                rows6.add(arr);
            }
        }
        if (rows6.isEmpty()) {
            return null;
        }

        List<Double> slopes = new ArrayList<>();
        for (int i = 0; i < rows6.size(); i++) {
            for (int j = i + 1; j < rows6.size(); j++) {
                double dy = ys.get(j) - ys.get(i);
                if (Math.abs(dy) < 50) continue;
                for (int c = 0; c < 6; c++) {
                    slopes.add((rows6.get(j)[c] - rows6.get(i)[c]) / dy);
                }
            }
        }
        double slope = 0.0;
        if (!slopes.isEmpty()) {
            Collections.sort(slopes);
            slope = slopes.get(slopes.size() / 2);
        }

        double yRef = ys.get(0);
        double[] xRef = new double[7];
        for (int c = 0; c < 7; c++) {
            List<Double> vals = new ArrayList<>();
            for (int i = 0; i < rows6.size(); i++) {
                vals.add(rows6.get(i)[c] - slope * (ys.get(i) - yRef));
            }
            Collections.sort(vals);
            xRef[c] = vals.get(vals.size() / 2);
        }
        return new ColumnGridModel(yRef, slope, xRef);
    }

    private static BufferedImage cropCleanCell(BufferedImage img, int x1, int y1, int x2, int y2, boolean isNum, int margin) {
        int insetLeft = isNum ? 12 : 5;
        int insetRight = isNum ? 4 : 5;
        int insetY = isNum ? 10 : 5;

        int cx1 = Math.max(0, x1 + insetLeft);
        int cy1 = Math.max(0, y1 + insetY);
        int cx2 = Math.min(img.getWidth(), x2 - insetRight);
        int cy2 = Math.min(img.getHeight(), y2 - insetY);
        if (cx2 - cx1 < 12 || cy2 - cy1 < 12) {
            return null;
        }

        int cw = cx2 - cx1;
        int ch = cy2 - cy1;
        int[][] buf = new int[ch][cw];
        for (int y = 0; y < ch; y++) {
            for (int x = 0; x < cw; x++) {
                int v = gray(img, cx1 + x, cy1 + y);
                buf[y][x] = (v > 200) ? 255 : v;
            }
        }

        int edgeBand = 4;
        for (int y = 0; y < Math.min(edgeBand, ch / 6); y++) {
            clearSolidHLine(buf, y, cw);
            clearSolidHLine(buf, ch - 1 - y, cw);
        }
        for (int x = 0; x < Math.min(edgeBand, cw / 10); x++) {
            clearSolidVLine(buf, x, ch);
            clearSolidVLine(buf, cw - 1 - x, ch);
        }

        int darkCount = 0;
        int minX = cw, maxX = -1, minY = ch, maxY = -1;
        for (int y = 0; y < ch; y++) {
            for (int x = 0; x < cw; x++) {
                if (buf[y][x] < 175) {
                    darkCount++;
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }
        if (darkCount < 16 || maxX <= minX || maxY <= minY) {
            return null;
        }

        int bx1 = isNum ? minX : 0;
        int by1 = isNum ? minY : 0;
        int bw = isNum ? (maxX - minX + 1) : cw;
        int bh = isNum ? (maxY - minY + 1) : ch;

        BufferedImage out = new BufferedImage(bw + 2 * margin, bh + 2 * margin, BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g = out.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, out.getWidth(), out.getHeight());
        g.dispose();

        for (int y = 0; y < bh; y++) {
            for (int x = 0; x < bw; x++) {
                int v = buf[by1 + y][bx1 + x];
                int rgb = (0xFF << 24) | (v << 16) | (v << 8) | v;
                out.setRGB(x + margin, y + margin, rgb);
            }
        }
        return out;
    }

    private static void clearSolidHLine(int[][] buf, int y, int cw) {
        int maxRun = 0, cur = 0, gap = 0;
        for (int x = 0; x < cw; x++) {
            if (buf[y][x] < 200) {
                cur += 1 + gap;
                gap = 0;
                if (cur > maxRun) maxRun = cur;
            } else {
                gap++;
                if (gap > 1) {
                    cur = 0;
                    gap = 0;
                }
            }
        }
        if (maxRun >= Math.max(60, cw * 0.40)) {
            Arrays.fill(buf[y], 255);
        }
    }

    private static void clearSolidVLine(int[][] buf, int x, int ch) {
        int maxRun = 0, cur = 0, gap = 0;
        for (int y = 0; y < ch; y++) {
            if (buf[y][x] < 200) {
                cur += 1 + gap;
                gap = 0;
                if (cur > maxRun) maxRun = cur;
            } else {
                gap++;
                if (gap > 1) {
                    cur = 0;
                    gap = 0;
                }
            }
        }
        if (maxRun >= ch * 0.55) {
            for (int y = 0; y < ch; y++) {
                buf[y][x] = 255;
            }
        }
    }

    // =========================================================================
    // UTILIDADES DE PARSEO Y LIMPIEZA DE TEXTO / MONTOS
    // =========================================================================

    private void parsearFacturaDesdeNombreOspia(DebitoDocumentoExtraidoDTO doc, String nombre) {
        if (nombre == null || nombre.isBlank()) return;
        String trimmed = nombre.trim();
        Matcher mPref = PATTERN_FACTURA_NOMBRE_PREFIJO.matcher(trimmed);
        Matcher m = mPref.find() ? mPref : PATTERN_FACTURA_NOMBRE.matcher(trimmed);
        if (m == mPref || m.find()) {
            String letra = m.group(1) != null ? m.group(1).toUpperCase(Locale.ROOT) : "B";
            doc.setFacturaTipoDetectada("FAC");
            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(3)));
        } else {
            parsearFacturaDesdeNombre(doc, nombre);
        }
    }

    private Integer extraerMetadatosDesdeTexto(DebitoDocumentoExtraidoDTO doc, String text) {
        if (text == null || text.isBlank()) return null;

        Matcher fm = PATTERN_FACTURA_HEADER.matcher(text);
        if (fm.find()) {
            String letra = fm.group(1) != null ? fm.group(1).toUpperCase(Locale.ROOT) : (doc.getFacturaLetraDetectada() != null ? doc.getFacturaLetraDetectada() : "B");
            doc.setFacturaTipoDetectada("FAC");
            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(fm.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(fm.group(3)));
        }

        Matcher ym = PATTERN_ANIO.matcher(text);
        if (ym.find()) {
            return Integer.parseInt(ym.group(1));
        }
        return null;
    }

    private boolean necesitaRecuperarNombreBeneficiario(String beneficiarioOcr) {
        if (beneficiarioOcr == null || beneficiarioOcr.isBlank()) {
            return false;
        }
        Matcher dm = PATTERN_DNI_LINE.matcher(beneficiarioOcr);
        if (!dm.find()) {
            dm = PATTERN_DNI_DIGITS.matcher(beneficiarioOcr);
            if (!dm.find()) {
                return false;
            }
        }
        String resto = beneficiarioOcr.substring(0, dm.start()) + " " + beneficiarioOcr.substring(dm.end());
        return !tienePalabraReal(limpiarNombrePaciente(resto));
    }

    static BigDecimal parsearImporteOcr(String raw) {
        if (raw == null || raw.isBlank()) {
            return BigDecimal.ZERO;
        }
        String cleaned = raw.trim()
                .replace("$", "")
                .replace(" ", "")
                .replaceAll("[.,]{2,}", ".");

        Matcher m = PATTERN_MONTO_TOKEN.matcher(cleaned);
        String best = null;
        while (m.find()) {
            String cand = m.group(1);
            if (best == null || cand.length() > best.length()) {
                best = cand;
            }
        }
        if (best == null) {
            return BigDecimal.ZERO;
        }

        if (best.contains(",") && best.contains(".")) {
            if (best.lastIndexOf(',') > best.lastIndexOf('.')) {
                best = best.replace(".", "").replace(",", ".");
            } else {
                best = best.replace(",", "");
            }
        } else if (best.contains(",")) {
            best = best.replace(",", ".");
        }

        try {
            return new BigDecimal(best);
        } catch (Exception ex) {
            return BigDecimal.ZERO;
        }
    }

    private LocalDate extraerFechaDeTexto(String texto, Integer anioReferencia) {
        if (texto == null || texto.isBlank()) return null;
        Matcher m = PATTERN_DATE_DAY_MONTH.matcher(texto);
        if (m.find()) {
            try {
                int dia = Integer.parseInt(m.group(1));
                int mes = Integer.parseInt(m.group(2));
                int anio = anioReferencia != null ? anioReferencia : LocalDate.now().getYear();
                if (m.group(3) != null) {
                    int a = Integer.parseInt(m.group(3));
                    anio = a < 100 ? 2000 + a : a;
                }
                return LocalDate.of(anio, mes, dia);
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    private String limpiarTextoPractica(String raw) {
        if (raw == null) return "";
        String[] lines = raw.split("\\r?\\n");
        StringBuilder sb = new StringBuilder();
        for (String line : lines) {
            String t = line.trim()
                    .replaceAll("^[|!¡'\".,:;\\s]+", "")
                    .replaceAll("[|!¡'\"\\s]+$", "")
                    .replaceAll("\\s+", " ");
            if (contarLetras(t) >= 2) {
                appendWithSep(sb, t, " ");
            }
        }
        return sb.toString().trim();
    }

    private String limpiarTextoMotivo(String raw) {
        if (raw == null) return "";
        String[] lines = raw.split("\\r?\\n");
        StringBuilder sb = new StringBuilder();
        for (String line : lines) {
            String t = line.trim()
                    .replaceAll("(?<=\\p{L}):(?=\\p{L})", " ")
                    .replaceAll("^[|!¡'\".,:;\\s]+", "")
                    .replaceAll("[|!¡'\".,:;\\s]+$", "")
                    // Eliminar artefactos de sellos/firmas de 1 letra suelta al inicio o final
                    .replaceAll("^\\p{L}\\s+(?=[A-ZÁÉÍÓÚÑ])", "")
                    .replaceAll("\\s+[A-Za-z]$", "")
                    .replaceAll("\\s+", " ")
                    .trim();
            if (contarLetras(t) >= 4) {
                appendWithSep(sb, t, " ");
            }
        }
        return sb.toString().trim();
    }

    private String limpiarNombrePaciente(String raw) {
        if (raw == null) return "";
        String cleaned = raw
                .replaceAll("\\r?\\n", " ")
                .replaceAll("(?i)\\b(?:D[.,:]\\s*[NMHA][.,:]?\\s*[IL1l|kA\\]¡]?|D[AN][NM]?[.,:]\\S?|DNI)(?=\\s|$|[,.;:])[.,:;]?", " ")
                .replaceAll("[|!¡'\"\\(\\)\\[\\]]", " ")
                .replaceAll("(?<=\\p{L}):(?=\\s|\\p{L})", " ")
                .replaceAll("\\s+[,.;:]+", " ")
                .replaceAll("^[,.;:\\-\\s]+", "")
                .replaceAll("[,.;:\\-\\s]+$", "")
                .replaceAll("\\s+[a-zA-Z]$", "")
                .replaceAll("\\s+", " ")
                .trim();
        return tienePalabraReal(cleaned) ? cleaned : "";
    }

    private static boolean tienePalabraReal(String s) {
        if (s == null || s.isBlank()) return false;
        for (String tok : s.split("[\\s,.;:/\\-]+")) {
            if (contarLetras(tok) >= 3) {
                return true;
            }
        }
        return false;
    }

    private boolean esFilaResumen(String practica, String beneficiario, String motivo) {
        String p = normalizarMayusSinAcentos(practica);
        String b = normalizarMayusSinAcentos(beneficiario);
        String m = normalizarMayusSinAcentos(motivo);
        return p.contains("TRANSPORTE") || b.contains("TRANSPORTE") || m.contains("TRANSPORTE")
                || p.equals("TOTAL") || b.equals("TOTAL") || m.equals("TOTAL")
                || p.startsWith("TOTAL ") || b.startsWith("TOTAL ") || m.startsWith("TOTAL ");
    }

    private boolean esLineaRuidoOEncabezadoOspia(String texto) {
        String u = normalizarMayusSinAcentos(texto);
        return u.startsWith("HOJA ")
                || u.contains("AJUSTE DE FACTURACION")
                || u.contains("PRESTADOR:")
                || u.contains("PERIODO FACTURADO")
                || u.contains("FACTURA N")
                || u.contains("SELLO Y FIRMA")
                || u.contains("ASISTENTE DE AUDITORIA")
                || u.contains("CONTROL DE FACTURACION")
                || u.contains("OSPIAPBA.ORG.AR")
                || u.contains("OBRA SOCIAL DEL PERSONAL")
                || u.contains("O.S.P.I.A.")
                || u.startsWith("PLANILLA")
                || u.matches("^\\d{1,2}/\\d{1,2}/\\d{2,4},?\\s+\\d{1,2}:\\d{2}.*");
    }

    private boolean esTokenNumerico(String token) {
        return token != null && token.matches("^[0-9.,]+$");
    }

    private int contarKeywordsOspia(String text) {
        if (text == null || text.isBlank()) return 0;
        String u = normalizarMayusSinAcentos(text);
        int count = 0;
        for (String kw : ORIENTATION_KEYWORDS) {
            if (u.contains(kw)) count++;
        }
        return count;
    }

    private static int contarAlfanumericos(String s) {
        if (s == null || s.isEmpty()) return 0;
        int c = 0;
        for (int i = 0; i < s.length(); i++) {
            if (Character.isLetterOrDigit(s.charAt(i))) c++;
        }
        return c;
    }

    private static int contarLetras(String s) {
        if (s == null || s.isEmpty()) return 0;
        int c = 0;
        for (int i = 0; i < s.length(); i++) {
            if (Character.isLetter(s.charAt(i))) c++;
        }
        return c;
    }

    private static String normalizarMayusSinAcentos(String s) {
        if (s == null) return "";
        String norm = Normalizer.normalize(s.trim().toUpperCase(Locale.ROOT), Normalizer.Form.NFD);
        return norm.replaceAll("\\p{M}", "");
    }

    private static String concatChunks(List<PdfTextChunk> line) {
        StringBuilder sb = new StringBuilder();
        for (PdfTextChunk c : line) {
            appendWithSep(sb, c.text, " ");
        }
        return sb.toString();
    }

    private static String unirTexto(String a, String b, String sep) {
        if (a == null || a.isBlank()) return b != null ? b.trim() : "";
        if (b == null || b.isBlank()) return a.trim();
        return a.trim() + sep + b.trim();
    }

    private static void appendWithSep(StringBuilder sb, String text, String sep) {
        if (text == null || text.isBlank()) return;
        if (sb.length() > 0) sb.append(sep);
        sb.append(text.trim());
    }

    static class RawOspiaRow {
        String practica;
        String beneficiario;
        String motivo;
        String facturadoStr;
        String debitadoStr;
        String acreditadoStr;
        String codigoExplicito;

        RawOspiaRow(String practica, String beneficiario, String motivo,
                    String facturadoStr, String debitadoStr, String acreditadoStr) {
            this.practica = practica != null ? practica : "";
            this.beneficiario = beneficiario != null ? beneficiario : "";
            this.motivo = motivo != null ? motivo : "";
            this.facturadoStr = facturadoStr != null ? facturadoStr : "";
            this.debitadoStr = debitadoStr != null ? debitadoStr : "";
            this.acreditadoStr = acreditadoStr != null ? acreditadoStr : "";
        }
    }
}
