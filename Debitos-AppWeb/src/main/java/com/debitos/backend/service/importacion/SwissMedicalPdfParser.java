package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractPdfDebitoParser;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser especializado para liquidaciones PDF de Swiss Medical Group (código 679).
 * Soporta ambos reportes oficiales emitidos por SMG:
 * <ul>
 *   <li><b>DETALLE EXPEDIENTE</b>: secciones multi-layout (Consultas y Prácticas, Cirugías, etc.)
 *       con extracción posicional dinámica por encabezados y reconstrucción de celdas multilínea
 *       (incluyendo importes partidos en dos líneas en la sección Cirugías).</li>
 *   <li><b>ITEMS OBSERVADOS</b> (motivo de débito): tablas agrupadas por efector con columnas
 *       Error y Observación, extrayendo además valores facturado/convenido cuando se informan.</li>
 * </ul>
 */
@Component
public class SwissMedicalPdfParser extends AbstractPdfDebitoParser {

    private static final String CODIGO_COBERTURA = "679";
    private static final String NOMBRE_COBERTURA = "SWISS MEDICAL GROUP";

    private static final float DEFAULT_LEFT_MARGIN = 7.0f;
    private static final float LINE_Y_TOLERANCE = 1.5f;
    private static final float HEADER_RUN_GAP = 3.2f;
    private static final float HEADER_CONT_MAX_DY = 11.5f;
    private static final float SPACE_GAP_THRESHOLD = 1.2f;

    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_NON_ALNUM = Pattern.compile("[^a-z0-9]");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");

    // Detección segura por nombre de archivo (evita falsos positivos con números de factura como "443 31-679.pdf")
    private static final Pattern PATTERN_COBERTURA_SWISS = Pattern.compile("(?i)(?:^|[a-z][-_\\s]+)(?:679|779)(?=$|[-_\\s.])");
    private static final Pattern PATTERN_SMG = Pattern.compile("(?i)(?:^|[^a-z0-9])smg(?:[^a-z0-9]|$)");
    private static final Pattern PATTERN_OTRA_COBERTURA_PREFIJO = Pattern.compile("^\\s*(?!(?:679|779)\\b)\\d{3}\\s+\\d");

    // Encabezado y metadatos de página 1
    private static final Pattern PATTERN_PERIODO = Pattern.compile("(?i)Per[ií]odo\\s*:\\s*(\\d{1,2})/(\\d{4})");
    private static final Pattern PATTERN_FECHA_RECEPCION = Pattern.compile("(?i)Fecha\\s+Recepci[oó]n\\s*:\\s*(\\d{1,2}/\\d{1,2}/\\d{4})");
    private static final Pattern PATTERN_FECHA_IMPRESION = Pattern.compile("^(\\d{2}/\\d{2}/\\d{4})$");
    private static final Pattern PATTERN_TIPO_COMPROBANTE = Pattern.compile("(?i)Tipo\\s+Comprobante\\s*:\\s*([A-Za-z]+)");
    private static final Pattern PATTERN_NRO_COMPROBANTE_COMPACTO = Pattern.compile("(?i)N[°ºo.]?\\s*Comprobante\\s*:\\s*([A-Za-z])(\\d{4,5})(\\d{8})");
    private static final Pattern PATTERN_NRO_COMPROBANTE_GUION = Pattern.compile("(?i)N[°ºo.]?\\s*Comprobante\\s*:\\s*([A-Za-z])[-\\s]?(\\d{1,5})[-\\s]+(\\d{1,8})");

    // Filas y campos de detalle
    private static final Pattern PATTERN_ITEM_ORDEN = Pattern.compile("^\\d+/\\d+$");
    private static final Pattern PATTERN_PAGINA = Pattern.compile("(?i)^P[aá]gina\\s+\\d+\\s+de\\s+\\d+.*");
    private static final Pattern PATTERN_EFECTOR_COD = Pattern.compile("(?i)^\\(C[oó]d:\\s*\\d+\\);?$");
    private static final Pattern PATTERN_BANNER_SECCION = Pattern.compile("(?i)^(?:Tipo\\s+Prestaci[oó]n|Lugar\\s+de\\s+Atenci[oó]n|Efector)\\s*:.*");
    private static final Pattern PATTERN_TOTAL_LINEA = Pattern.compile("(?i)^Total\\s+[\\d.,]+$");
    private static final Pattern PATTERN_RESUMEN_IGUAL = Pattern.compile("(?i)^(?:Exento|Gravado|IVA|Total)\\s*=\\s*[-\\d.,]+$");
    private static final Pattern PATTERN_PRESTACION_SPLIT = Pattern.compile("^([A-Za-z0-9.]+)(?:\\s*-\\s*(.*))?$");
    private static final Pattern PATTERN_VALOR_FACT = Pattern.compile("(?i)Valor\\s+fact\\.?\\s*=\\s*([\\d.,]+)");
    private static final Pattern PATTERN_VALOR_CONV = Pattern.compile("(?i)convenido\\s*=\\s*([\\d.,]+)");

    private enum ColRole {
        ITEM,
        CONTRATO,
        AFILIADO,
        FECHA_REALIZ,
        PRESTACION,
        ERROR,
        OBSERVACION,
        FACTURADO,
        DEBITO,
        ABONADO,
        VALOR_UNIT,
        NONE
    }

    private static final class Glyph {
        final float x;
        final float endX;
        final float y;
        final String ch;

        Glyph(float x, float endX, float y, String ch) {
            this.x = x;
            this.endX = endX;
            this.y = y;
            this.ch = ch;
        }
    }

    private static final class TextRun {
        final float x0;
        final float x1;
        final String text;

        TextRun(float x0, float x1, String text) {
            this.x0 = x0;
            this.x1 = x1;
            this.text = text;
        }

        float center() {
            return (x0 + x1) / 2.0f;
        }
    }

    private static final class ColumnDef {
        final float x0;
        final float x1;
        final StringBuilder rawHeader = new StringBuilder();
        String normalizedKey = "";
        ColRole role = ColRole.NONE;

        ColumnDef(float x0, float x1, String initialHeader) {
            this.x0 = x0;
            this.x1 = x1;
            this.rawHeader.append(initialHeader);
        }

        void finalizeDefinition() {
            this.normalizedKey = normalizeKey(rawHeader.toString());
            this.role = mapColumnRole(this.normalizedKey);
        }
    }

    private static final class RowAccumulator {
        final Map<ColRole, List<String>> partsByRole = new EnumMap<>(ColRole.class);
        final Map<ColRole, List<Boolean>> trailingSpaceByRole = new EnumMap<>(ColRole.class);

        void append(ColRole role, String rawText, boolean hadTrailingSpace) {
            if (role == ColRole.NONE || rawText == null || rawText.trim().isEmpty()) {
                return;
            }
            partsByRole.computeIfAbsent(role, k -> new ArrayList<>()).add(rawText);
            trailingSpaceByRole.computeIfAbsent(role, k -> new ArrayList<>()).add(hadTrailingSpace);
        }

        String getText(ColRole role) {
            List<String> parts = partsByRole.get(role);
            if (parts == null || parts.isEmpty()) {
                return "";
            }
            List<Boolean> trails = trailingSpaceByRole.get(role);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < parts.size(); i++) {
                String p = parts.get(i).trim();
                if (p.isEmpty()) {
                    continue;
                }
                if (sb.length() > 0) {
                    boolean prevHadSpace = Boolean.TRUE.equals(trails.get(i - 1));
                    if (prevHadSpace) {
                        sb.append(' ');
                    } else if (!p.startsWith(",") && !p.startsWith(".")) {
                        char last = sb.charAt(sb.length() - 1);
                        boolean endedWithSeparatorDash = last == '-' && sb.length() >= 2 && sb.charAt(sb.length() - 2) == ' ';
                        if (last == ',' || last == '.' || last == '/' || last == ':' || endedWithSeparatorDash) {
                            sb.append(' ');
                        }
                    }
                }
                sb.append(p);
            }
            return PATTERN_MULTI_SPACE.matcher(sb.toString()).replaceAll(" ").trim();
        }

        String getNumeric(ColRole role) {
            List<String> parts = partsByRole.get(role);
            if (parts == null || parts.isEmpty()) {
                return "";
            }
            StringBuilder sb = new StringBuilder();
            for (String p : parts) {
                sb.append(p.trim());
            }
            return sb.toString().replace(" ", "");
        }
    }

    private static final class HeaderMetadata {
        LocalDate fechaReferencia;
        float leftMargin = DEFAULT_LEFT_MARGIN;
        boolean formatoItemsObservados;
        StringBuilder observacionesAlPrestador = new StringBuilder();
        final Map<String, BigDecimal[]> aprobadosPorGrupo = new HashMap<>();
        final Map<String, List<DebitoItemExtraidoDTO>> debitadosPorGrupo = new HashMap<>();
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

        if (codigoCoberturaHint != null) {
            String hint = codigoCoberturaHint.trim();
            if (CODIGO_COBERTURA.equals(hint) || "779".equals(hint)) {
                return true;
            }
        }

        if (!lower.isEmpty()) {
            if (lower.contains("swiss")
                    || PATTERN_SMG.matcher(lower).find()
                    || PATTERN_COBERTURA_SWISS.matcher(lower).find()) {
                return true;
            }
            if (PATTERN_OTRA_COBERTURA_PREFIJO.matcher(lower).find()) {
                return false;
            }
        }

        if (pdfPage1TextProvider != null) {
            return esPdfSwissMedicalPorTexto(pdfPage1TextProvider.get());
        }
        return esPdfSwissMedicalPorContenido(contenido);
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

        parsearFacturaDesdeNombre(doc, nombreArchivo);

        byte[] allBytes = inputStream.readAllBytes();
        long t0 = System.currentTimeMillis();

        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            int totalPages = pdDoc.getNumberOfPages();
            log.info("[SwissMedicalPdfParser] Procesando PDF de {} páginas: {}", totalPages, nombreArchivo);

            HeaderMetadata meta = new HeaderMetadata();
            List<Glyph> pageGlyphs = new ArrayList<>(1024);
            PDFTextStripper stripper = createGlyphStripper(pageGlyphs);

            List<ColumnDef> currentColumns = null;
            RowAccumulator currentRow = null;
            List<DebitoItemExtraidoDTO> items = new ArrayList<>();
            boolean inSummary = false;
            boolean inObservacionesPrestador = false;

            for (int page = 1; page <= totalPages; page++) {
                pageGlyphs.clear();
                stripper.setStartPage(page);
                stripper.setEndPage(page);
                stripper.getText(pdDoc);

                List<List<Glyph>> lines = groupGlyphsIntoLines(pageGlyphs);
                if (page == 1) {
                    extraerMetadatosPaginaUno(doc, lines, meta);
                }

                for (int i = 0; i < lines.size(); ) {
                    List<Glyph> line = lines.get(i);
                    String fullText = buildLineText(line);
                    if (fullText.isEmpty()) {
                        i++;
                        continue;
                    }

                    String normFull = normalizeKey(fullText);

                    if (PATTERN_PAGINA.matcher(fullText).matches()) {
                        i++;
                        continue;
                    }

                    if (inObservacionesPrestador) {
                        if (normFull.startsWith("tipoprestacion")
                                || (normFull.contains("contrato") && normFull.contains("afiliado") && normFull.contains("prestacion"))) {
                            inObservacionesPrestador = false;
                        } else {
                            if (meta.observacionesAlPrestador.length() > 0) {
                                meta.observacionesAlPrestador.append(' ');
                            }
                            meta.observacionesAlPrestador.append(fullText);
                            i++;
                            continue;
                        }
                    }

                    if (normFull.startsWith("observacionesalprestador")) {
                        currentRow = flushRow(currentRow, items, meta);
                        inSummary = true;
                        inObservacionesPrestador = true;
                        int colon = fullText.indexOf(':');
                        if (colon >= 0 && colon + 1 < fullText.length()) {
                            String resto = fullText.substring(colon + 1).trim();
                            if (!resto.isEmpty()) {
                                meta.observacionesAlPrestador.append(resto);
                            }
                        }
                        i++;
                        continue;
                    }

                    if (esBannerSeccion(fullText, normFull)) {
                        currentRow = flushRow(currentRow, items, meta);
                        i++;
                        continue;
                    }

                    if (esLineaResumen(fullText, normFull)) {
                        currentRow = flushRow(currentRow, items, meta);
                        inSummary = true;
                        i++;
                        continue;
                    }

                    if (esEncabezadoTabla(normFull)) {
                        currentRow = flushRow(currentRow, items, meta);
                        int[] nextIndex = new int[1];
                        currentColumns = buildColumns(lines, i, meta.leftMargin, nextIndex);
                        inSummary = false;
                        i = nextIndex[0];
                        continue;
                    }

                    if (inSummary || currentColumns == null) {
                        i++;
                        continue;
                    }

                    Map<ColRole, StringBuilder> colText = new EnumMap<>(ColRole.class);
                    Map<ColRole, Boolean> colTrailingSpace = new EnumMap<>(ColRole.class);
                    Map<ColRole, Float> colLastEndX = new EnumMap<>(ColRole.class);

                    for (Glyph g : line) {
                        float gx = (g.x + g.endX) / 2.0f;
                        ColumnDef col = findColumn(currentColumns, gx);
                        if (col == null || col.role == ColRole.NONE) {
                            continue;
                        }
                        StringBuilder sb = colText.computeIfAbsent(col.role, k -> new StringBuilder());
                        Float prevEnd = colLastEndX.get(col.role);
                        if (prevEnd != null && g.x - prevEnd > SPACE_GAP_THRESHOLD
                                && sb.length() > 0 && sb.charAt(sb.length() - 1) != ' ' && !" ".equals(g.ch)) {
                            sb.append(' ');
                        }
                        sb.append(g.ch);
                        colLastEndX.put(col.role, prevEnd != null ? Math.max(prevEnd, g.endX) : g.endX);
                        colTrailingSpace.put(col.role, " ".equals(g.ch));
                    }

                    String itemCell = colText.containsKey(ColRole.ITEM) ? colText.get(ColRole.ITEM).toString().trim() : "";
                    if (PATTERN_ITEM_ORDEN.matcher(itemCell).matches()) {
                        flushRow(currentRow, items, meta);
                        currentRow = new RowAccumulator();
                    }

                    if (currentRow != null) {
                        for (Map.Entry<ColRole, StringBuilder> entry : colText.entrySet()) {
                            ColRole role = entry.getKey();
                            String raw = entry.getValue().toString();
                            boolean trail = Boolean.TRUE.equals(colTrailingSpace.get(role)) || raw.endsWith(" ");
                            currentRow.append(role, raw, trail);
                        }
                    }

                    i++;
                }

                currentRow = flushRow(currentRow, items, meta);
            }

            // Consolidar renglones partidos de una misma orden en DETALLE EXPEDIENTE
            // (ej. 1770/1 aprobado 1/3 + 1770/2 debitado 2/3 con mismo contrato, fecha y código)
            if (!meta.formatoItemsObservados && !meta.aprobadosPorGrupo.isEmpty()) {
                for (Map.Entry<String, List<DebitoItemExtraidoDTO>> entry : meta.debitadosPorGrupo.entrySet()) {
                    List<DebitoItemExtraidoDTO> debsGrupo = entry.getValue();
                    if (debsGrupo.size() != 1) {
                        continue;
                    }
                    BigDecimal[] aprob = meta.aprobadosPorGrupo.get(entry.getKey());
                    if (aprob != null && aprob[0].compareTo(BigDecimal.ZERO) > 0) {
                        DebitoItemExtraidoDTO item = debsGrupo.get(0);
                        item.setFacturado(item.getFacturado().add(aprob[0]).setScale(2, RoundingMode.HALF_UP));
                        item.setAbonado(item.getAbonado().add(aprob[1]).setScale(2, RoundingMode.HALF_UP));
                    }
                }
            }

            // Si el documento tenía "Observaciones al Prestador:" generales y los ítems no tenían observación propia, adjuntarlas
            String obsGeneral = PATTERN_MULTI_SPACE.matcher(meta.observacionesAlPrestador.toString()).replaceAll(" ").trim();
            BigDecimal totalDebitado = BigDecimal.ZERO;
            int fila = 1;
            for (DebitoItemExtraidoDTO item : items) {
                item.setNumeroFila(fila++);
                if (!obsGeneral.isEmpty() && (item.getObservaciones() == null || item.getObservaciones().isBlank())) {
                    item.setObservaciones(obsGeneral);
                }
                totalDebitado = totalDebitado.add(item.getDebitado());
            }

            doc.setItems(items);
            doc.setTotalDebitadoArchivo(totalDebitado.setScale(2, RoundingMode.HALF_UP));

            log.info("[SwissMedicalPdfParser] Finalizado '{}' ({} págs, formato={}) en {} ms: {} ítems debitados, total=${}",
                    nombreArchivo, totalPages,
                    meta.formatoItemsObservados ? "ITEMS_OBSERVADOS" : "DETALLE_EXPEDIENTE",
                    (System.currentTimeMillis() - t0),
                    items.size(), doc.getTotalDebitadoArchivo().toPlainString());
        }

        return doc;
    }

    private PDFTextStripper createGlyphStripper(List<Glyph> target) throws IOException {
        PDFTextStripper stripper = new PDFTextStripper() {
            @Override
            protected void writeString(String text, List<TextPosition> textPositions) throws IOException {
                if (textPositions == null || textPositions.isEmpty()) {
                    return;
                }
                for (TextPosition tp : textPositions) {
                    String unicode = tp.getUnicode();
                    if (unicode != null && !unicode.isEmpty()) {
                        target.add(new Glyph(tp.getXDirAdj(), tp.getEndX(), tp.getYDirAdj(), unicode));
                    }
                }
            }
        };
        stripper.setSortByPosition(true);
        return stripper;
    }

    private List<List<Glyph>> groupGlyphsIntoLines(List<Glyph> glyphs) {
        if (glyphs.isEmpty()) {
            return List.of();
        }
        glyphs.sort((a, b) -> {
            if (Math.abs(a.y - b.y) > LINE_Y_TOLERANCE) {
                return Float.compare(a.y, b.y);
            }
            return Float.compare(a.x, b.x);
        });

        List<List<Glyph>> lines = new ArrayList<>();
        for (Glyph g : glyphs) {
            if (lines.isEmpty() || Math.abs(lines.get(lines.size() - 1).get(0).y - g.y) > LINE_Y_TOLERANCE) {
                List<Glyph> newLine = new ArrayList<>();
                newLine.add(g);
                lines.add(newLine);
            } else {
                lines.get(lines.size() - 1).add(g);
            }
        }
        for (List<Glyph> line : lines) {
            line.sort(Comparator.comparingDouble(g -> g.x));
        }
        return lines;
    }

    private void extraerMetadatosPaginaUno(DebitoDocumentoExtraidoDTO doc, List<List<Glyph>> lines, HeaderMetadata meta) {
        boolean enBloquePrestador = false;
        LocalDate fechaPeriodo = null;
        LocalDate fechaRecepcion = null;
        LocalDate fechaImpresion = null;

        for (List<Glyph> line : lines) {
            String text = buildLineText(line);
            if (text.isEmpty()) {
                continue;
            }
            String norm = normalizeKey(text);

            if (esEncabezadoTabla(norm)) {
                break;
            }

            if (norm.equals("itemsobservados")) {
                meta.formatoItemsObservados = true;
            }

            if (norm.startsWith("prestador") && !line.isEmpty()) {
                float x = line.get(0).x;
                if (x >= 0.0f && x <= 40.0f) {
                    meta.leftMargin = x;
                }
            }

            if (fechaPeriodo == null) {
                Matcher mp = PATTERN_PERIODO.matcher(text);
                if (mp.find()) {
                    try {
                        int mes = Integer.parseInt(mp.group(1));
                        int anio = Integer.parseInt(mp.group(2));
                        fechaPeriodo = YearMonth.of(anio, mes).atEndOfMonth();
                    } catch (Exception ignored) {
                    }
                }
            }

            if (fechaRecepcion == null) {
                Matcher mr = PATTERN_FECHA_RECEPCION.matcher(text);
                if (mr.find()) {
                    fechaRecepcion = parseLocalDate(mr.group(1));
                }
            }

            if (fechaImpresion == null) {
                Matcher mi = PATTERN_FECHA_IMPRESION.matcher(text);
                if (mi.matches()) {
                    fechaImpresion = parseLocalDate(mi.group(1));
                }
            }

            if (norm.contains("comprobantepresentadoporprestador")) {
                enBloquePrestador = true;
                continue;
            }
            if (norm.contains("comprobantesemitidosporsmg") || norm.startsWith("tipoprestacion")) {
                enBloquePrestador = false;
                continue;
            }

            if (enBloquePrestador) {
                Matcher mt = PATTERN_TIPO_COMPROBANTE.matcher(text);
                if (mt.find()) {
                    doc.setFacturaTipoDetectada(normalizarTipoComprobante(mt.group(1)));
                }
                Matcher mc = PATTERN_NRO_COMPROBANTE_COMPACTO.matcher(text);
                if (mc.find()) {
                    doc.setFacturaLetraDetectada(mc.group(1).toUpperCase(Locale.ROOT));
                    doc.setFacturaPtoVtaDetectado(Integer.parseInt(mc.group(2)));
                    doc.setFacturaNumeroDetectado(Integer.parseInt(mc.group(3)));
                } else {
                    Matcher mg = PATTERN_NRO_COMPROBANTE_GUION.matcher(text);
                    if (mg.find()) {
                        doc.setFacturaLetraDetectada(mg.group(1).toUpperCase(Locale.ROOT));
                        doc.setFacturaPtoVtaDetectado(Integer.parseInt(mg.group(2)));
                        doc.setFacturaNumeroDetectado(Integer.parseInt(mg.group(3)));
                    }
                }
            }
        }

        if (fechaPeriodo != null) {
            meta.fechaReferencia = fechaPeriodo;
        } else if (fechaRecepcion != null) {
            meta.fechaReferencia = fechaRecepcion;
        } else if (fechaImpresion != null) {
            meta.fechaReferencia = fechaImpresion;
        } else {
            meta.fechaReferencia = LocalDate.now();
        }
    }

    private String normalizarTipoComprobante(String raw) {
        if (raw == null || raw.isBlank()) {
            return "FAC";
        }
        String up = raw.trim().toUpperCase(Locale.ROOT);
        return switch (up) {
            case "FE", "FCE" -> "FCE";
            case "FC", "FAC" -> "FAC";
            case "ND", "NDE" -> "ND";
            case "NC", "NCE" -> "NC";
            default -> up;
        };
    }

    private List<ColumnDef> buildColumns(List<List<Glyph>> lines, int headerIndex, float leftMargin, int[] nextIndexOut) {
        List<TextRun> runs = splitRuns(lines.get(headerIndex), HEADER_RUN_GAP);
        List<ColumnDef> cols = new ArrayList<>(runs.size());

        float currentLeft = leftMargin;
        for (int i = 0; i < runs.size(); i++) {
            TextRun run = runs.get(i);
            float right = 2.0f * run.center() - currentLeft;
            if (i + 1 < runs.size()) {
                TextRun next = runs.get(i + 1);
                if (right < run.x1 - 0.5f || right > next.x0 + 0.5f) {
                    right = (run.x1 + next.x0) / 2.0f;
                }
            } else {
                right = Float.MAX_VALUE;
            }
            cols.add(new ColumnDef(i == 0 ? 0.0f : currentLeft, right, run.text));
            currentLeft = right;
        }

        int idx = headerIndex + 1;
        float prevY = lines.get(headerIndex).get(0).y;
        int contCount = 0;
        while (idx < lines.size() && contCount < 2) {
            List<Glyph> nextLine = lines.get(idx);
            float y = nextLine.get(0).y;
            if (y - prevY > HEADER_CONT_MAX_DY) {
                break;
            }
            String ft = buildLineText(nextLine);
            if (ft.isEmpty() || ft.matches("^\\d+/\\d+.*") || ft.startsWith("Subt.") || PATTERN_TOTAL_LINEA.matcher(ft).matches()) {
                break;
            }
            List<TextRun> subRuns = splitRuns(nextLine, HEADER_RUN_GAP);
            for (TextRun sr : subRuns) {
                ColumnDef col = findColumn(cols, sr.center());
                if (col != null) {
                    col.rawHeader.append(' ').append(sr.text);
                }
            }
            prevY = y;
            idx++;
            contCount++;
        }

        boolean hasFechaRealiz = false;
        for (ColumnDef col : cols) {
            col.finalizeDefinition();
            if (col.role == ColRole.FECHA_REALIZ) {
                hasFechaRealiz = true;
            }
        }
        if (!hasFechaRealiz) {
            for (ColumnDef col : cols) {
                if ("fecha".equals(col.normalizedKey)) {
                    col.role = ColRole.FECHA_REALIZ;
                    break;
                }
            }
        }

        nextIndexOut[0] = idx;
        return cols;
    }

    private RowAccumulator flushRow(RowAccumulator row, List<DebitoItemExtraidoDTO> items, HeaderMetadata meta) {
        if (row == null) {
            return null;
        }

        String rawDebito = row.getNumeric(ColRole.DEBITO);
        if (rawDebito.isEmpty()) {
            rawDebito = row.getNumeric(ColRole.VALOR_UNIT);
        }
        BigDecimal debitado = parseBigDecimal(rawDebito).setScale(2, RoundingMode.HALF_UP);
        BigDecimal facturado = parseBigDecimal(row.getNumeric(ColRole.FACTURADO)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal abonado = parseBigDecimal(row.getNumeric(ColRole.ABONADO)).setScale(2, RoundingMode.HALF_UP);

        String itemOrdenRaw = row.getText(ColRole.ITEM);
        String socio = emptyToNull(row.getText(ColRole.CONTRATO));
        String fechaRaw = row.getText(ColRole.FECHA_REALIZ);
        String prestacionRaw = row.getText(ColRole.PRESTACION);
        String codigo = null;
        String descripcion = null;
        if (!prestacionRaw.isEmpty()) {
            Matcher mPrest = PATTERN_PRESTACION_SPLIT.matcher(prestacionRaw);
            if (mPrest.matches()) {
                codigo = emptyToNull(mPrest.group(1));
                descripcion = emptyToNull(mPrest.group(2));
            } else {
                descripcion = prestacionRaw;
            }
        }

        String groupKey = buildSiblingGroupKey(itemOrdenRaw, socio, fechaRaw, codigo);

        if (debitado.compareTo(BigDecimal.ZERO) <= 0) {
            if (!meta.formatoItemsObservados && groupKey != null && facturado.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal[] acc = meta.aprobadosPorGrupo.computeIfAbsent(
                        groupKey, k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
                acc[0] = acc[0].add(facturado);
                acc[1] = acc[1].add(abonado);
            }
            return null;
        }

        DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
        item.setSocio(socio);
        item.setPaciente(emptyToNull(row.getText(ColRole.AFILIADO)));

        if (!fechaRaw.isEmpty()) {
            item.setFecha(parseLocalDate(fechaRaw, meta.fechaReferencia));
            item.setFechaSinAnio(esFechaSinAnio(fechaRaw));
        }

        item.setCodigo(codigo);
        item.setDescripcion(descripcion);

        String errorText = emptyToNull(row.getText(ColRole.ERROR));
        String obsText = emptyToNull(row.getText(ColRole.OBSERVACION));

        // En ITEMS OBSERVADOS, si Observación informa "Valor fact.=X / convenido=Y", recuperar facturado y abonado
        if (obsText != null) {
            if (facturado.compareTo(BigDecimal.ZERO) == 0) {
                Matcher mf = PATTERN_VALOR_FACT.matcher(obsText);
                if (mf.find()) {
                    facturado = parseBigDecimal(mf.group(1)).setScale(2, RoundingMode.HALF_UP);
                }
            }
            if (abonado.compareTo(BigDecimal.ZERO) == 0) {
                Matcher mc = PATTERN_VALOR_CONV.matcher(obsText);
                if (mc.find()) {
                    abonado = parseBigDecimal(mc.group(1)).setScale(2, RoundingMode.HALF_UP);
                }
            }
        }

        item.setFacturado(facturado);
        item.setDebitado(debitado);
        item.setAbonado(abonado);
        item.setMotivoTexto(errorText);
        item.setObservaciones(obsText);

        items.add(item);
        if (!meta.formatoItemsObservados && groupKey != null) {
            meta.debitadosPorGrupo.computeIfAbsent(groupKey, k -> new ArrayList<>()).add(item);
        }
        return null;
    }

    private static String buildSiblingGroupKey(String itemOrden, String socio, String fechaRaw, String codigo) {
        if (itemOrden == null || socio == null || fechaRaw == null || fechaRaw.isBlank() || codigo == null) {
            return null;
        }
        int slash = itemOrden.indexOf('/');
        if (slash <= 0) {
            return null;
        }
        String itemBase = itemOrden.substring(0, slash).trim();
        if (itemBase.isEmpty()) {
            return null;
        }
        return itemBase + "|" + socio.trim() + "|" + fechaRaw.trim() + "|" + codigo.trim();
    }

    private static ColRole mapColumnRole(String key) {
        if (key.isEmpty()) {
            return ColRole.NONE;
        }
        if (key.startsWith("item")) {
            return ColRole.ITEM;
        }
        if (key.contains("contrato")) {
            return ColRole.CONTRATO;
        }
        if (key.contains("afiliado")) {
            return ColRole.AFILIADO;
        }
        if (key.contains("fecharealiz")) {
            return ColRole.FECHA_REALIZ;
        }
        if (key.contains("prestacion") && !key.contains("cant")) {
            return ColRole.PRESTACION;
        }
        if ("error".equals(key)) {
            return ColRole.ERROR;
        }
        if (key.contains("observacion")) {
            return ColRole.OBSERVACION;
        }
        if (key.contains("totalingres") || key.contains("totalingre")) {
            return ColRole.FACTURADO;
        }
        if (key.contains("totaldebito") || key.contains("totalord")) {
            return ColRole.DEBITO;
        }
        if (key.contains("totalapagar")) {
            return ColRole.ABONADO;
        }
        if (key.contains("valorunit")) {
            return ColRole.VALOR_UNIT;
        }
        return ColRole.NONE;
    }

    private static boolean esEncabezadoTabla(String normFull) {
        return normFull.contains("contrato") && normFull.contains("afiliado") && normFull.contains("prestacion");
    }

    private static boolean esBannerSeccion(String fullText, String normFull) {
        return PATTERN_BANNER_SECCION.matcher(fullText).matches()
                || "-".equals(fullText)
                || PATTERN_EFECTOR_COD.matcher(fullText).matches();
    }

    private static boolean esLineaResumen(String fullText, String normFull) {
        return fullText.startsWith("Subt.")
                || normFull.startsWith("subtotal")
                || PATTERN_TOTAL_LINEA.matcher(fullText).matches()
                || PATTERN_RESUMEN_IGUAL.matcher(fullText).matches()
                || normFull.startsWith("otrosdebitos")
                || normFull.startsWith("debitodecopagos")
                || normFull.startsWith("debitopercepcioniva")
                || normFull.startsWith("ivadebitado")
                || normFull.startsWith("debitosprestaciones")
                || normFull.startsWith("debitoseninternacion")
                || normFull.startsWith("totaldebitos")
                || normFull.startsWith("importebruto")
                || normFull.startsWith("totalimpuestos")
                || normFull.startsWith("totalcomprobante")
                || normFull.startsWith("netoapagar");
    }

    private static ColumnDef findColumn(List<ColumnDef> cols, float x) {
        for (ColumnDef col : cols) {
            if (x >= col.x0 && x < col.x1) {
                return col;
            }
        }
        return null;
    }

    private static List<TextRun> splitRuns(List<Glyph> line, float gapThreshold) {
        List<TextRun> runs = new ArrayList<>();
        if (line.isEmpty()) {
            return runs;
        }
        float startX = line.get(0).x;
        float prevEnd = line.get(0).endX;
        StringBuilder sb = new StringBuilder(line.get(0).ch);

        for (int i = 1; i < line.size(); i++) {
            Glyph g = line.get(i);
            float gap = g.x - prevEnd;
            if (gap > gapThreshold) {
                String t = sb.toString().trim();
                if (!t.isEmpty()) {
                    runs.add(new TextRun(startX, prevEnd, t));
                }
                startX = g.x;
                sb.setLength(0);
                sb.append(g.ch);
            } else {
                if (gap > 1.0f && sb.length() > 0 && sb.charAt(sb.length() - 1) != ' ' && !" ".equals(g.ch)) {
                    sb.append(' ');
                }
                sb.append(g.ch);
            }
            prevEnd = Math.max(prevEnd, g.endX);
        }
        String t = sb.toString().trim();
        if (!t.isEmpty()) {
            runs.add(new TextRun(startX, prevEnd, t));
        }
        return runs;
    }

    private static String buildLineText(List<Glyph> line) {
        StringBuilder sb = new StringBuilder();
        float prevEnd = -1.0f;
        for (Glyph g : line) {
            if (prevEnd >= 0.0f && g.x - prevEnd > SPACE_GAP_THRESHOLD
                    && sb.length() > 0 && sb.charAt(sb.length() - 1) != ' ' && !" ".equals(g.ch)) {
                sb.append(' ');
            }
            sb.append(g.ch);
            prevEnd = Math.max(prevEnd, g.endX);
        }
        return sb.toString().trim();
    }

    private static String normalizeKey(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String n = Normalizer.normalize(raw, Normalizer.Form.NFD);
        n = PATTERN_DIACRITICS.matcher(n).replaceAll("").toLowerCase(Locale.ROOT);
        return PATTERN_NON_ALNUM.matcher(n).replaceAll("");
    }

    private static String emptyToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private static boolean esPdfPorContenido(byte[] contenido) {
        if (contenido == null || contenido.length < 5) {
            return false;
        }
        String magic = new String(contenido, 0, Math.min(contenido.length, 16), StandardCharsets.ISO_8859_1);
        return magic.startsWith("%PDF-");
    }

    private boolean esPdfSwissMedicalPorTexto(String page1) {
        if (page1 == null || page1.isBlank()) {
            return false;
        }
        String upper = Normalizer.normalize(page1, Normalizer.Form.NFD);
        upper = PATTERN_DIACRITICS.matcher(upper).replaceAll("").toUpperCase(Locale.ROOT);

        if (upper.contains("COMPROBANTES EMITIDOS POR SMG") || upper.contains("SWISS MEDICAL")) {
            return true;
        }
        boolean esReporteSmg = upper.contains("DETALLE EXPEDIENTE") || upper.contains("ITEMS OBSERVADOS");
        return esReporteSmg && upper.contains("COMPROBANTE PRESENTADO POR PRESTADOR");
    }

    private boolean esPdfSwissMedicalPorContenido(byte[] contenido) {
        if (!esPdfPorContenido(contenido)) {
            return false;
        }
        try (PDDocument pdDoc = Loader.loadPDF(contenido)) {
            if (pdDoc.getNumberOfPages() < 1) {
                return false;
            }
            return esPdfSwissMedicalPorTexto(extractPageText(pdDoc, 1));
        } catch (Exception e) {
            log.debug("[SwissMedicalPdfParser] Error inspeccionando contenido PDF en soporta(): {}", e.getMessage());
            return false;
        }
    }
}
