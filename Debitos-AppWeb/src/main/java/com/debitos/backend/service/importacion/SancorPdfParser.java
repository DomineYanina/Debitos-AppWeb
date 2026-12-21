package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractPdfDebitoParser;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.contentstream.PDFGraphicsStreamEngine;
import org.apache.pdfbox.cos.COSName;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.graphics.image.PDImage;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;
import org.springframework.stereotype.Component;

import java.awt.geom.Point2D;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser para documentos en PDF de planillas de débitos de SANCOR SALUD (Cobertura 405).
 *
 * <p>Procesa reportes "PLANILLA DE DÉBITO PRESENTACIÓN NRO." (formato apaisado con tabla
 * "DÉBITOS PRESTACIONES" de 17 columnas + sub-fila apilada "Motivo Débito" de 4 celdas).
 *
 * <p>Utiliza extracción combinada de grilla vectorial ({@link PDFGraphicsStreamEngine}) y
 * reconstrucción por glifos ({@link TextPosition} con {@code setSortByPosition(false)}) para
 * manejar con exactitud:
 * <ul>
 *   <li>Rotación de página (90° apaisado), filas con cebra blanca/gris y alturas variables.</li>
 *   <li>Fragmentación fuera de orden X introducida por PDFBox en importes y fechas.</li>
 *   <li>Importes largos envueltos en 2 líneas dentro de columnas estrechas.</li>
 *   <li>Formatos numéricos mixtos en la misma fila (US en Facturado/Debitado y AR en Abonado).</li>
 * </ul>
 */
@Component
public class SancorPdfParser extends AbstractPdfDebitoParser {

    private static final String CODIGO_COBERTURA = "405";
    private static final String NOMBRE_COBERTURA = "ASOCIACION MUTUAL SANCOR SALUD";

    private static final int COLUMN_BORDERS_EXPECTED = 18;
    private static final float MIN_HORIZONTAL_SEG_LEN = 15f;
    private static final float MIN_HORIZONTAL_SPAN = 400f;
    private static final float MIN_BAND_HEIGHT = 8f;
    private static final float MIN_DATA_BAND_HEIGHT = 10f;
    private static final float CLUSTER_TOLERANCE = 2.0f;
    private static final float LINE_Y_TOLERANCE = 2.2f;
    private static final float STANDARD_VISUAL_WIDTH = 1008f;

    // Coordenadas X de referencia sobre ancho visual 1008 pt (fallback si un PDF carece de bordes vectoriales)
    private static final float[] DEFAULT_COL_BORDERS = new float[]{
            20f, 100f, 210f, 240f, 299f, 356f, 401f, 480f, 538f, 598f,
            658f, 720f, 766f, 806f, 846f, 894f, 942f, 988f
    };

    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");
    private static final Pattern PATTERN_CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}]");

    // Detección segura por nombre de archivo (evita falsos positivos como "443 31-405.pdf")
    private static final Pattern PATTERN_COBERTURA_SANCOR = Pattern.compile(
            "(?i)(?:^|[a-z][-_\\s]+)405(?=$|[-_\\s.])"
    );
    private static final Pattern PATTERN_OTRA_COBERTURA_PREFIJO = Pattern.compile(
            "^\\s*(?!405\\b)\\d{3}\\s+\\d"
    );

    // Metadatos de cabecera en página 1
    private static final Pattern PATTERN_FACTURA_CABECERA = Pattern.compile(
            "(?i)FACTURA\\s+NRO\\.?\\s*:\\s*([A-Za-z])?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})\\b"
    );
    private static final Pattern PATTERN_TOTAL_DEBITOS_CABECERA = Pattern.compile(
            "(?i)(?:TOTAL\\s+D[EÉ]BITOS|MONTO\\s+DE\\s+NOTA\\s+DE\\s+CR[EÉ]DITO)\\s*:\\s*\\$?\\s*([\\d.,]+)"
    );
    private static final Pattern PATTERN_TOTAL_INDICADO = Pattern.compile(
            "(?i)TOTAL\\s+D[EÉ]BITO\\s+INDICADO\\s*\\$?\\s*([\\d.,]+)"
    );
    private static final Pattern PATTERN_PREFIJO_OBSERVACIONES = Pattern.compile(
            "(?i)^OBSERVACIONES\\s*:\\s*"
    );

    private static final class Glyph {
        final float x;
        final float endX;
        final float y;
        final float spaceWidth;
        final String text;

        Glyph(float x, float endX, float y, float spaceWidth, String text) {
            this.x = x;
            this.endX = endX;
            this.y = y;
            this.spaceWidth = spaceWidth;
            this.text = text;
        }
    }

    private static final class LineSegment {
        final float x1;
        final float y1;
        final float x2;
        final float y2;

        LineSegment(float x1, float y1, float x2, float y2) {
            this.x1 = x1;
            this.y1 = y1;
            this.x2 = x2;
            this.y2 = y2;
        }
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        return soporta(nombreArchivo, contenido, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        return soporta(nombreArchivo, contenido, codigoCoberturaHint, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint,
                           java.util.function.Supplier<String> pdfPage1TextProvider) {
        String lower = nombreArchivo != null ? nombreArchivo.toLowerCase(Locale.ROOT).trim() : "";

        if (!lower.isEmpty()) {
            if (!lower.endsWith(".pdf")) {
                return false;
            }
        } else if (!esPdfPorContenido(contenido)) {
            return false;
        }

        if (codigoCoberturaHint != null && CODIGO_COBERTURA.equals(codigoCoberturaHint.trim())) {
            return true;
        }

        if (!lower.isEmpty()) {
            if (lower.contains("sancor") || PATTERN_COBERTURA_SANCOR.matcher(lower).find()) {
                return true;
            }
            if (PATTERN_OTRA_COBERTURA_PREFIJO.matcher(lower).find()) {
                return false;
            }
        }

        if (pdfPage1TextProvider != null) {
            return esPdfSancorPorTexto(pdfPage1TextProvider.get());
        }
        return esPdfSancorPorContenido(contenido);
    }

    @Override
    public int getPrioridad() {
        return 30;
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setCodigoCoberturaDetectada(CODIGO_COBERTURA);
        doc.setNombreCoberturaDetectada(NOMBRE_COBERTURA);

        byte[] allBytes = inputStream.readAllBytes();
        BigDecimal totalDebitado = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalEsperadoCabecera = null;
        int nextRowNumber = 1;
        int totalGlyphsDoc = 0;

        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            int totalPages = pdDoc.getNumberOfPages();
            if (totalPages == 0) {
                doc.setTotalDebitadoArchivo(totalDebitado);
                return doc;
            }

            for (int pageNum = 1; pageNum <= totalPages; pageNum++) {
                PDPage page = pdDoc.getPage(pageNum - 1);
                List<Glyph> glyphs = extractGlyphs(pdDoc, pageNum);
                totalGlyphsDoc += glyphs.size();

                if (pageNum == 1) {
                    String headerText = reconstructRegion(glyphs, 0f, 0f, Float.MAX_VALUE, 300f, true);
                    extraerDatosFactura(doc, headerText, nombreArchivo);
                    totalEsperadoCabecera = extraerTotalCabecera(headerText);
                }

                if (glyphs.isEmpty()) {
                    continue;
                }

                List<LineSegment> segments = extractSegments(page);
                List<Float> hLines = extractHorizontalLines(segments);

                int headerBandIdx = findPrestacionesHeaderBand(glyphs, hLines);
                List<Float> colBorders = null;
                if (headerBandIdx >= 0) {
                    colBorders = extractVerticalLinesInYBand(segments, hLines.get(headerBandIdx), hLines.get(headerBandIdx + 1));
                }

                List<DebitoItemExtraidoDTO> pageItems;
                if (headerBandIdx >= 0 && colBorders != null && colBorders.size() == COLUMN_BORDERS_EXPECTED) {
                    pageItems = extractPageItemsWithGrid(glyphs, hLines, headerBandIdx, colBorders, pageNum);
                } else {
                    pageItems = extractPageItemsFallback(page, glyphs, pageNum);
                }

                for (DebitoItemExtraidoDTO item : pageItems) {
                    item.setNumeroFila(nextRowNumber++);
                    doc.getItems().add(item);
                    if (item.getDebitado() != null) {
                        totalDebitado = totalDebitado.add(item.getDebitado());
                    }
                }
            }

            if (totalGlyphsDoc == 0) {
                log.warn("[SancorPdfParser] El archivo '{}' ({} páginas) no contiene texto seleccionable (posible PDF escaneado).",
                        nombreArchivo, totalPages);
            }

            totalDebitado = totalDebitado.setScale(2, RoundingMode.HALF_UP);
            doc.setTotalDebitadoArchivo(totalDebitado);

            if (totalEsperadoCabecera != null
                    && totalDebitado.subtract(totalEsperadoCabecera).abs().compareTo(new BigDecimal("0.01")) > 0) {
                log.warn("[SancorPdfParser] '{}' diferencia entre total debitado extraído ({}) y total de cabecera ({}).",
                        nombreArchivo, totalDebitado, totalEsperadoCabecera);
            }

            log.info("[SancorPdfParser] '{}' ({} páginas): {} ítems debitados, total: {}",
                    nombreArchivo, totalPages, doc.getItems().size(), totalDebitado);
        }

        return doc;
    }

    private List<DebitoItemExtraidoDTO> extractPageItemsWithGrid(
            List<Glyph> glyphs,
            List<Float> hLines,
            int headerBandIdx,
            List<Float> colBorders,
            int pageNum) {

        List<DebitoItemExtraidoDTO> items = new ArrayList<>();

        for (int i = headerBandIdx + 1; i < hLines.size() - 1; i++) {
            float by1 = hLines.get(i);
            float by2 = hLines.get(i + 1);
            if (by2 - by1 < MIN_DATA_BAND_HEIGHT) {
                continue;
            }

            String fullBandNorm = normalizeAsciiUpper(reconstructCell(glyphs, colBorders.get(0), by1, colBorders.get(17), by2, true));
            if (fullBandNorm.contains("DEBITOS INDICADOS") || fullBandNorm.contains("TOTAL DEBITO INDICADO")) {
                verificarTotalDebitoIndicado(glyphs, by1, pageNum);
                break;
            }

            String col0 = normalizeAsciiUpper(reconstructCell(glyphs, colBorders.get(0), by1, colBorders.get(1), by2, true));
            if (!"MOTIVO DEBITO".equals(col0)) {
                continue;
            }

            if (i - 1 <= headerBandIdx) {
                log.warn("[SancorPdfParser] Pág. {}: banda 'Motivo Débito' sin fila superior de prestación (y={}..{}).",
                        pageNum, by1, by2);
                continue;
            }

            float ty1 = hLines.get(i - 1);
            float ty2 = hLines.get(i);

            DebitoItemExtraidoDTO item = buildItemFromBands(glyphs, colBorders, ty1, ty2, by1, by2);
            if (item != null) {
                items.add(item);
            }
        }

        return items;
    }

    /**
     * Fallback defensivo cuando una página contiene filas de "Motivo Débito" pero carece de
     * bordes vectoriales completos (por ejemplo, PDF re-impreso).
     */
    private List<DebitoItemExtraidoDTO> extractPageItemsFallback(PDPage page, List<Glyph> glyphs, int pageNum) {
        List<Float> colBorders = buildScaledDefaultColBorders(page);
        float c0x1 = colBorders.get(0);
        float c0x2 = colBorders.get(1);

        List<Glyph> col0Glyphs = new ArrayList<>();
        for (Glyph g : glyphs) {
            float cx = (g.x + g.endX) / 2f;
            if (cx >= c0x1 - 2f && cx <= c0x2 + 2f) {
                col0Glyphs.add(g);
            }
        }
        if (col0Glyphs.isEmpty()) {
            return Collections.emptyList();
        }

        // Agrupar líneas visuales en columna 0 para localizar encabezados y anclas "Motivo Débito"
        List<List<Glyph>> col0Lines = groupGlyphsIntoLines(col0Glyphs);
        float headerBottomY = 0f;
        List<Float> motivoAnchorYs = new ArrayList<>();
        float indicadosTopY = Float.MAX_VALUE;

        for (List<Glyph> line : col0Lines) {
            String textNorm = normalizeAsciiUpper(joinLineGlyphs(line));
            float lineY = line.get(0).y;
            if (textNorm.contains("NRO. AC")) {
                headerBottomY = Math.max(headerBottomY, lineY + 12f);
            } else if (textNorm.contains("DEBITOS INDICADOS")) {
                indicadosTopY = Math.min(indicadosTopY, lineY - 5f);
            } else if ("MOTIVO DEBITO".equals(textNorm)) {
                motivoAnchorYs.add(lineY);
            }
        }

        if (motivoAnchorYs.isEmpty()) {
            return Collections.emptyList();
        }

        log.debug("[SancorPdfParser] Pág. {}: usando extracción fallback sin grilla vectorial ({} anclas).",
                pageNum, motivoAnchorYs.size());

        List<DebitoItemExtraidoDTO> items = new ArrayList<>();
        float prevBottom = headerBottomY;
        for (int idx = 0; idx < motivoAnchorYs.size(); idx++) {
            float anchorY = motivoAnchorYs.get(idx);
            if (anchorY >= indicadosTopY) {
                break;
            }
            float by1 = anchorY - 14f;
            float nextLimit = (idx + 1 < motivoAnchorYs.size())
                    ? Math.min(motivoAnchorYs.get(idx + 1) - 44f, indicadosTopY)
                    : indicadosTopY;
            float by2 = Math.min(nextLimit, anchorY + 20f);
            if (by2 <= by1) {
                by2 = anchorY + 18f;
            }
            float ty1 = Math.max(prevBottom, by1 - 32f);
            float ty2 = by1;

            if (ty2 - ty1 >= MIN_DATA_BAND_HEIGHT) {
                DebitoItemExtraidoDTO item = buildItemFromBands(glyphs, colBorders, ty1, ty2, by1, by2);
                if (item != null) {
                    items.add(item);
                }
            }
            prevBottom = by2;
        }

        return items;
    }

    private DebitoItemExtraidoDTO buildItemFromBands(
            List<Glyph> glyphs,
            List<Float> colBorders,
            float ty1,
            float ty2,
            float by1,
            float by2) {

        String medico = emptyToNull(reconstructCell(glyphs, colBorders.get(1), ty1, colBorders.get(2), ty2, true));
        String socio = emptyToNull(reconstructCell(glyphs, colBorders.get(4), ty1, colBorders.get(5), ty2, false));
        String paciente = emptyToNull(reconstructCell(glyphs, colBorders.get(6), ty1, colBorders.get(7), ty2, true));
        String fechaRaw = reconstructCell(glyphs, colBorders.get(7), ty1, colBorders.get(8), ty2, false);
        String codSancor = emptyToNull(reconstructCell(glyphs, colBorders.get(8), ty1, colBorders.get(9), ty2, true));
        String codPrestador = normalizarGuionANull(reconstructCell(glyphs, colBorders.get(9), ty1, colBorders.get(10), ty2, true));
        String descripcion = emptyToNull(reconstructCell(glyphs, colBorders.get(10), ty1, colBorders.get(11), ty2, true));

        String rawFacturado = reconstructCell(glyphs, colBorders.get(14), ty1, colBorders.get(15), ty2, false);
        String rawDebitado = reconstructCell(glyphs, colBorders.get(15), ty1, colBorders.get(16), ty2, false);
        String rawAbonado = reconstructCell(glyphs, colBorders.get(16), ty1, colBorders.get(17), ty2, false);

        String motivoCod = emptyToNull(reconstructCell(glyphs, colBorders.get(1), by1, colBorders.get(2), by2, false));
        String motivoDesc = emptyToNull(reconstructCell(glyphs, colBorders.get(2), by1, colBorders.get(6), by2, true));
        String obsRaw = reconstructCell(glyphs, colBorders.get(6), by1, colBorders.get(17), by2, true);
        String observaciones = limpiarObservaciones(obsRaw);

        if (socio == null && paciente == null && codSancor == null && codPrestador == null) {
            return null;
        }

        LocalDate fecha = parseLocalDate(fechaRaw);
        BigDecimal facturado = parseBigDecimalScaled(rawFacturado);
        BigDecimal debitado = parseBigDecimalScaled(rawDebitado);
        BigDecimal abonado = parseBigDecimalScaled(rawAbonado);

        DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
        item.setMedico(medico);
        item.setSocio(socio);
        item.setPaciente(paciente);
        item.setFecha(fecha);
        item.setCodigo(codSancor);
        item.setCodigoPrestador(codPrestador);
        item.setDescripcion(descripcion);
        item.setFacturado(facturado);
        item.setDebitado(debitado);
        item.setAbonado(abonado);
        item.setMotivoCodigo(motivoCod);
        item.setMotivoTexto(motivoDesc);
        item.setObservaciones(observaciones);
        return item;
    }

    private void verificarTotalDebitoIndicado(List<Glyph> glyphs, float fromY, int pageNum) {
        String tail = reconstructRegion(glyphs, 0f, fromY, Float.MAX_VALUE, Float.MAX_VALUE, true);
        Matcher m = PATTERN_TOTAL_INDICADO.matcher(tail);
        if (m.find()) {
            BigDecimal totalIndicado = parseBigDecimalScaled(m.group(1));
            if (totalIndicado.compareTo(BigDecimal.ZERO) > 0) {
                log.warn("[SancorPdfParser] Pág. {}: sección 'DÉBITOS INDICADOS' contiene monto > 0 ({}).",
                        pageNum, totalIndicado);
            }
        }
    }

    private void extraerDatosFactura(DebitoDocumentoExtraidoDTO doc, String headerText, String nombreArchivo) {
        if (headerText != null && !headerText.isBlank()) {
            Matcher m = PATTERN_FACTURA_CABECERA.matcher(headerText);
            if (m.find()) {
                String letra = m.group(1);
                doc.setFacturaTipoDetectada("FAC");
                doc.setFacturaLetraDetectada(letra != null && !letra.isBlank() ? letra.toUpperCase(Locale.ROOT) : "B");
                doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(2)));
                doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(3)));
                return;
            }
        }

        parsearFacturaDesdeNombre(doc, nombreArchivo);
        if (doc.getFacturaTipoDetectada() == null) {
            doc.setFacturaTipoDetectada("FAC");
        }
        if (doc.getFacturaLetraDetectada() == null) {
            doc.setFacturaLetraDetectada("B");
        }
    }

    private BigDecimal extraerTotalCabecera(String headerText) {
        if (headerText == null || headerText.isBlank()) {
            return null;
        }
        Matcher m = PATTERN_TOTAL_DEBITOS_CABECERA.matcher(headerText);
        if (m.find()) {
            return parseBigDecimalScaled(m.group(1));
        }
        return null;
    }

    private BigDecimal parseBigDecimalScaled(String raw) {
        return parseBigDecimal(raw).setScale(2, RoundingMode.HALF_UP);
    }

    private int findPrestacionesHeaderBand(List<Glyph> glyphs, List<Float> hLines) {
        for (int i = 0; i < hLines.size() - 1; i++) {
            float y1 = hLines.get(i);
            float y2 = hLines.get(i + 1);
            if (y2 - y1 < MIN_BAND_HEIGHT) {
                continue;
            }
            String rowNorm = normalizeAsciiUpper(reconstructRegion(glyphs, 0f, y1, Float.MAX_VALUE, y2, true));
            if (rowNorm.contains("NRO. AC") && rowNorm.contains("FACTURADO") && rowNorm.contains("DEBITADO")) {
                return i;
            }
        }
        return -1;
    }

    private List<Float> buildScaledDefaultColBorders(PDPage page) {
        PDRectangle mb = page.getMediaBox();
        int rot = normalizeRotation(page.getRotation());
        float visualWidth = (rot == 90 || rot == 270) ? mb.getHeight() : mb.getWidth();
        float scale = visualWidth > 0f ? (visualWidth / STANDARD_VISUAL_WIDTH) : 1f;
        List<Float> borders = new ArrayList<>(DEFAULT_COL_BORDERS.length);
        for (float x : DEFAULT_COL_BORDERS) {
            borders.add(x * scale);
        }
        return borders;
    }

    private static int normalizeRotation(int rotation) {
        int r = rotation % 360;
        return r < 0 ? r + 360 : r;
    }

    private static Point2D.Float toVisual(PDPage page, float ux, float uy) {
        PDRectangle mb = page.getMediaBox();
        float rx = ux - mb.getLowerLeftX();
        float ry = uy - mb.getLowerLeftY();
        float mbW = mb.getWidth();
        float mbH = mb.getHeight();
        int rot = normalizeRotation(page.getRotation());
        if (rot == 90) {
            return new Point2D.Float(ry, rx);
        }
        if (rot == 270) {
            return new Point2D.Float(mbH - ry, mbW - rx);
        }
        if (rot == 180) {
            return new Point2D.Float(mbW - rx, ry);
        }
        return new Point2D.Float(rx, mbH - ry);
    }

    private List<LineSegment> extractSegments(PDPage page) throws IOException {
        List<LineSegment> segments = new ArrayList<>();
        PDFGraphicsStreamEngine engine = new PDFGraphicsStreamEngine(page) {
            private float cx;
            private float cy;

            @Override
            public void moveTo(float x, float y) {
                cx = x;
                cy = y;
            }

            @Override
            public void lineTo(float x, float y) {
                Point2D.Float a = toVisual(page, cx, cy);
                Point2D.Float b = toVisual(page, x, y);
                segments.add(new LineSegment(a.x, a.y, b.x, b.y));
                cx = x;
                cy = y;
            }

            @Override
            public void appendRectangle(Point2D p0, Point2D p1, Point2D p2, Point2D p3) {
                Point2D.Float a = toVisual(page, (float) p0.getX(), (float) p0.getY());
                Point2D.Float b = toVisual(page, (float) p1.getX(), (float) p1.getY());
                Point2D.Float c = toVisual(page, (float) p2.getX(), (float) p2.getY());
                Point2D.Float d = toVisual(page, (float) p3.getX(), (float) p3.getY());
                segments.add(new LineSegment(a.x, a.y, b.x, b.y));
                segments.add(new LineSegment(b.x, b.y, c.x, c.y));
                segments.add(new LineSegment(c.x, c.y, d.x, d.y));
                segments.add(new LineSegment(d.x, d.y, a.x, a.y));
            }

            @Override
            public void drawImage(PDImage pdImage) {
                // No requerido para extracción de grilla vectorial
            }

            @Override
            public void clip(int windingRule) {
                // No requerido
            }

            @Override
            public void curveTo(float x1, float y1, float x2, float y2, float x3, float y3) {
                cx = x3;
                cy = y3;
            }

            @Override
            public Point2D getCurrentPoint() {
                return new Point2D.Float(cx, cy);
            }

            @Override
            public void closePath() {
                // No requerido
            }

            @Override
            public void endPath() {
                // No requerido
            }

            @Override
            public void strokePath() {
                // No requerido
            }

            @Override
            public void fillPath(int windingRule) {
                // No requerido
            }

            @Override
            public void fillAndStrokePath(int windingRule) {
                // No requerido
            }

            @Override
            public void shadingFill(COSName shadingName) {
                // No requerido
            }
        };
        engine.processPage(page);
        return segments;
    }

    private List<Float> extractHorizontalLines(List<LineSegment> segments) {
        List<LineSegment> hSegs = new ArrayList<>();
        for (LineSegment s : segments) {
            if (Math.abs(s.y1 - s.y2) <= 1.0f && Math.abs(s.x2 - s.x1) >= MIN_HORIZONTAL_SEG_LEN) {
                hSegs.add(s);
            }
        }
        hSegs.sort(Comparator.comparingDouble(s -> (s.y1 + s.y2) / 2f));

        List<Float> result = new ArrayList<>();
        int i = 0;
        while (i < hSegs.size()) {
            float yRef = (hSegs.get(i).y1 + hSegs.get(i).y2) / 2f;
            float sumY = yRef;
            int cnt = 1;
            float minX = Math.min(hSegs.get(i).x1, hSegs.get(i).x2);
            float maxX = Math.max(hSegs.get(i).x1, hSegs.get(i).x2);
            int j = i + 1;
            while (j < hSegs.size()) {
                float yj = (hSegs.get(j).y1 + hSegs.get(j).y2) / 2f;
                if (yj - yRef <= CLUSTER_TOLERANCE) {
                    sumY += yj;
                    cnt++;
                    minX = Math.min(minX, Math.min(hSegs.get(j).x1, hSegs.get(j).x2));
                    maxX = Math.max(maxX, Math.max(hSegs.get(j).x1, hSegs.get(j).x2));
                    j++;
                } else {
                    break;
                }
            }
            if (maxX - minX >= MIN_HORIZONTAL_SPAN) {
                result.add(sumY / cnt);
            }
            i = j;
        }
        return result;
    }

    private List<Float> extractVerticalLinesInYBand(List<LineSegment> segments, float y1, float y2) {
        List<Float> xs = new ArrayList<>();
        float midY = (y1 + y2) / 2f;
        for (LineSegment s : segments) {
            if (Math.abs(s.x1 - s.x2) <= 1.0f) {
                float syMin = Math.min(s.y1, s.y2);
                float syMax = Math.max(s.y1, s.y2);
                if (syMin <= midY + 2f && syMax >= midY - 2f && (syMax - syMin) >= MIN_DATA_BAND_HEIGHT) {
                    xs.add((s.x1 + s.x2) / 2f);
                }
            }
        }
        return clusterValues(xs, CLUSTER_TOLERANCE);
    }

    private static List<Float> clusterValues(List<Float> values, float tolerance) {
        if (values.isEmpty()) {
            return Collections.emptyList();
        }
        Collections.sort(values);
        List<Float> result = new ArrayList<>();
        float sum = values.get(0);
        int cnt = 1;
        float prev = values.get(0);
        for (int i = 1; i < values.size(); i++) {
            float v = values.get(i);
            if (v - prev <= tolerance) {
                sum += v;
                cnt++;
            } else {
                result.add(sum / cnt);
                sum = v;
                cnt = 1;
            }
            prev = v;
        }
        result.add(sum / cnt);
        return result;
    }

    private List<Glyph> extractGlyphs(PDDocument pdDoc, int pageNumber) throws IOException {
        List<Glyph> glyphs = new ArrayList<>();
        PDFTextStripper stripper = new PDFTextStripper() {
            @Override
            protected void processTextPosition(TextPosition tp) {
                String unicode = tp.getUnicode();
                if (unicode != null && !unicode.isEmpty()) {
                    String cleaned = PATTERN_CONTROL_CHARS.matcher(unicode).replaceAll("");
                    if (!cleaned.isEmpty()) {
                        glyphs.add(new Glyph(
                                tp.getXDirAdj(),
                                tp.getXDirAdj() + tp.getWidthDirAdj(),
                                tp.getYDirAdj(),
                                tp.getWidthOfSpace(),
                                cleaned
                        ));
                    }
                }
                super.processTextPosition(tp);
            }
        };
        stripper.setSortByPosition(false);
        stripper.setStartPage(pageNumber);
        stripper.setEndPage(pageNumber);
        stripper.getText(pdDoc);
        return glyphs;
    }

    private String reconstructCell(
            List<Glyph> glyphs,
            float x1,
            float y1,
            float x2,
            float y2,
            boolean spaceBetweenLines) {
        return reconstructRegion(glyphs, x1 - 0.5f, y1 - 1.0f, x2 + 0.5f, y2 + 2.0f, spaceBetweenLines);
    }

    private String reconstructRegion(
            List<Glyph> glyphs,
            float x1,
            float y1,
            float x2,
            float y2,
            boolean spaceBetweenLines) {

        List<Glyph> inRegion = new ArrayList<>();
        for (Glyph g : glyphs) {
            float cx = (g.x + g.endX) / 2f;
            if (cx >= x1 && cx <= x2 && g.y >= y1 && g.y <= y2) {
                inRegion.add(g);
            }
        }
        if (inRegion.isEmpty()) {
            return "";
        }

        List<List<Glyph>> lines = groupGlyphsIntoLines(inRegion);
        StringBuilder out = new StringBuilder();
        for (List<Glyph> line : lines) {
            String lineText = joinLineGlyphs(line);
            if (!lineText.isEmpty()) {
                if (out.length() > 0 && spaceBetweenLines) {
                    out.append(' ');
                }
                out.append(lineText);
            }
        }
        return PATTERN_MULTI_SPACE.matcher(out.toString().trim()).replaceAll(" ");
    }

    private static List<List<Glyph>> groupGlyphsIntoLines(List<Glyph> glyphs) {
        glyphs.sort(Comparator.comparingDouble((Glyph g) -> g.y).thenComparingDouble(g -> g.x));
        List<List<Glyph>> lines = new ArrayList<>();
        for (Glyph g : glyphs) {
            if (lines.isEmpty() || Math.abs(g.y - lines.get(lines.size() - 1).get(0).y) > LINE_Y_TOLERANCE) {
                List<Glyph> newLine = new ArrayList<>();
                newLine.add(g);
                lines.add(newLine);
            } else {
                lines.get(lines.size() - 1).add(g);
            }
        }
        return lines;
    }

    private static String joinLineGlyphs(List<Glyph> line) {
        line.sort(Comparator.comparingDouble(g -> g.x));
        StringBuilder sb = new StringBuilder();
        Glyph prev = null;
        for (Glyph g : line) {
            if (prev != null) {
                float gap = g.x - prev.endX;
                float spaceThreshold = Math.max(prev.spaceWidth, 1.5f) * 0.45f;
                if (gap > spaceThreshold && !" ".equals(prev.text) && !" ".equals(g.text)) {
                    sb.append(' ');
                }
            }
            sb.append(g.text);
            prev = g;
        }
        return sb.toString().trim();
    }

    private static String limpiarObservaciones(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String sinPrefijo = PATTERN_PREFIJO_OBSERVACIONES.matcher(raw.trim()).replaceFirst("").trim();
        return normalizarGuionANull(sinPrefijo);
    }

    private static String normalizarGuionANull(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.isEmpty() || "-".equals(trimmed)) {
            return null;
        }
        return trimmed;
    }

    private static String emptyToNull(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String normalizeAsciiUpper(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String normalized = Normalizer.normalize(raw, Normalizer.Form.NFD);
        normalized = PATTERN_DIACRITICS.matcher(normalized).replaceAll("");
        return PATTERN_MULTI_SPACE.matcher(normalized.trim()).replaceAll(" ").toUpperCase(Locale.ROOT);
    }

    private static boolean esPdfPorContenido(byte[] contenido) {
        if (contenido == null || contenido.length < 5) {
            return false;
        }
        String magic = new String(contenido, 0, Math.min(contenido.length, 16), StandardCharsets.ISO_8859_1);
        return magic.startsWith("%PDF-");
    }

    private boolean esPdfSancorPorTexto(String page1) {
        if (page1 == null || page1.isBlank()) {
            return false;
        }
        String upper = normalizeAsciiUpper(page1);
        if (upper.contains("PLANILLA DE DEBITO PRESENTACION NRO")
                && (upper.contains("DEBITOS PRESTACIONES")
                        || upper.contains("PRESTACION SANCOR")
                        || upper.contains("DEBITOS A NIVEL DE CURSOGRAMA"))) {
            return true;
        }
        return upper.contains("SANCOR")
                && (upper.contains("PLANILLA DE DEBITO") || upper.contains("PRESTACION SANCOR"));
    }

    private boolean esPdfSancorPorContenido(byte[] contenido) {
        if (!esPdfPorContenido(contenido)) {
            return false;
        }
        try (PDDocument pdDoc = Loader.loadPDF(contenido)) {
            if (pdDoc.getNumberOfPages() < 1) {
                return false;
            }
            return esPdfSancorPorTexto(extractPageText(pdDoc, 1));
        } catch (Exception e) {
            log.debug("[SancorPdfParser] Error inspeccionando contenido PDF en soporta(): {}", e.getMessage());
            return false;
        }
    }
}
