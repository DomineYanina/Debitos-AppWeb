package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractPdfDebitoParser;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.contentstream.operator.color.SetNonStrokingColor;
import org.apache.pdfbox.contentstream.operator.color.SetNonStrokingColorN;
import org.apache.pdfbox.contentstream.operator.color.SetNonStrokingColorSpace;
import org.apache.pdfbox.contentstream.operator.color.SetNonStrokingDeviceCMYKColor;
import org.apache.pdfbox.contentstream.operator.color.SetNonStrokingDeviceGrayColor;
import org.apache.pdfbox.contentstream.operator.color.SetNonStrokingDeviceRGBColor;
import org.apache.pdfbox.contentstream.operator.color.SetStrokingColor;
import org.apache.pdfbox.contentstream.operator.color.SetStrokingColorN;
import org.apache.pdfbox.contentstream.operator.color.SetStrokingColorSpace;
import org.apache.pdfbox.contentstream.operator.color.SetStrokingDeviceCMYKColor;
import org.apache.pdfbox.contentstream.operator.color.SetStrokingDeviceGrayColor;
import org.apache.pdfbox.contentstream.operator.color.SetStrokingDeviceRGBColor;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.graphics.color.PDColor;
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
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser especializado para archivos PDF digitales de "Resumen de débitos para el prestador"
 * de Grupo Premedic S.A. / Grupo DDM S.A. (Cobertura 810).
 *
 * <p>Utiliza extracción posicional por glifos ({@link TextPosition}) con distinción de tipografía
 * (negrita vs regular) y color RGB para:
 * <ul>
 *   <li>Evitar colisiones de columnas por recorte visual (ej. nombres largos de afiliado sobre Origen
 *       o planes largos como {@code PMO BASICO} sobre la fecha de realización).</li>
 *   <li>Ordenar visualmente por coordenada {@code Y} ascendente (resolviendo páginas donde el flujo
 *       interno del PDF emite el resumen antes de los últimos ítems).</li>
 *   <li>Separar motivos estandarizados en rojo ({@code #FF0000} -> {@code motivoTexto}) de las
 *       observaciones libres de auditoría en negro ({@code #000000} -> {@code observaciones}), con
 *       fallback geométrico si el PDF fuese monocromático.</li>
 *   <li>Excluir estrictamente la sección {@code Copagos descontados al prestador} y detener la
 *       lectura de páginas apenas finaliza el detalle de débitos.</li>
 * </ul>
 */
@Component
public class PremedicPdfParser extends AbstractPdfDebitoParser {

    public static final String CODIGO_COBERTURA = "810";
    public static final String NOMBRE_COBERTURA = "GRUPO DDM S.A. ( PREMEDIC )";

    private static final float Y_LINE_TOLERANCE = 2.0f;
    private static final float X_WORD_GAP_THRESHOLD = 1.8f;
    private static final float Y_PARAGRAPH_GAP_THRESHOLD = 10.5f;
    private static final BigDecimal TOLERANCIA_CUADRATURA_RESUMEN = new BigDecimal("1.00");

    // Coordenadas X del reporte apaisado de Grupo Premedic
    private static final float X_ITEM_MIN = 65f;
    private static final float X_ITEM_MAX = 118f;
    private static final float X_CONTRATO_MIN = 118f;
    private static final float X_CONTRATO_MAX = 163f;
    private static final float X_SLASH_MIN = 163f;
    private static final float X_SLASH_MAX = 171f;
    private static final float X_INTEG_MIN = 171f;
    private static final float X_INTEG_MAX = 183f;
    private static final float X_AFILIADO_MIN = 183f;
    private static final float X_AFILIADO_MAX = 460f;
    private static final float X_FECHA_MIN = 392f;
    private static final float X_FECHA_MAX = 450f;

    private static final float X_CODIGO_MIN = 68f;
    private static final float X_CODIGO_MAX = 116f;
    private static final float X_DESC_MIN = 115f;
    private static final float X_DESC_WRAP_MAX = 132f;
    private static final float X_DESC_MAX = 488f;
    private static final float X_MONTO_MIN = 518f;
    private static final float X_MONTO_MAX = 585f;
    private static final float X_SUBTOTAL_MIN = 518f;
    private static final float X_SUBTOTAL_MAX = 625f;
    private static final float X_RESUMEN_MONTO_MIN = 500f;
    private static final float X_RESUMEN_MONTO_MAX = 630f;

    private static final float X_MOTIVO_MIN = 90f;
    private static final float X_MOTIVO_MAX = 108f;

    private static final Pattern PATTERN_COBERTURA_PREMEDIC = Pattern.compile(
            "(?:^|.*(?:^|[\\s_-])(?:debito|debitos|detalle|detalles|liquidacion|resumen)[\\s_-]+)810(?:\\D|$)"
    );
    private static final Pattern PATTERN_OTRA_COBERTURA_PREFIJO = Pattern.compile("^\\s*(?!810\\b)\\d{3}[\\s_-]");
    private static final Pattern PATTERN_DATE_IN_TEXT = Pattern.compile("(\\d{2}/\\d{2}/\\d{4})");
    private static final Pattern PATTERN_ANGLO_AMOUNT = Pattern.compile("^(?:\\d{1,3}(?:,\\d{3})*|\\d*)\\.\\d{2}$");
    private static final Pattern PATTERN_PAGE_NUMBER = Pattern.compile("(?i)^p[aá]g\\.?\\s*\\d+\\s+de\\s+\\d+$");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");
    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_SPACE_BEFORE_COMMA = Pattern.compile("\\s+,");
    private static final Pattern PATTERN_COMMA_SPACE = Pattern.compile(",\\s*");

    private static final class Glyph {
        final float x;
        final float y;
        final float endX;
        final boolean bold;
        final int rgb;
        final String ch;

        Glyph(float x, float y, float endX, boolean bold, int rgb, String ch) {
            this.x = x;
            this.y = y;
            this.endX = endX;
            this.bold = bold;
            this.rgb = rgb;
            this.ch = ch;
        }
    }

    private static final class VisualLine {
        final float y;
        final List<Glyph> glyphs = new ArrayList<>();

        VisualLine(float y) {
            this.y = y;
        }
    }

    private static final class AnnotatedLine {
        final float y;
        final String text;

        AnnotatedLine(float y, String text) {
            this.y = y;
            this.text = text;
        }
    }

    private static final class PracticeAccumulator {
        final LocalDate fecha;
        final String socio;
        final String paciente;
        final String codigo;
        final StringBuilder descripcion;
        final BigDecimal debitado;
        final List<AnnotatedLine> redMotivos = new ArrayList<>();
        final List<AnnotatedLine> blackObs = new ArrayList<>();
        boolean demSeen = false;

        PracticeAccumulator(LocalDate fecha, String socio, String paciente,
                            String codigo, String descripcion, BigDecimal debitado) {
            this.fecha = fecha;
            this.socio = socio;
            this.paciente = paciente;
            this.codigo = codigo;
            this.descripcion = new StringBuilder(descripcion != null ? descripcion : "");
            this.debitado = debitado;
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
            if (lower.contains("premedic") || PATTERN_COBERTURA_PREMEDIC.matcher(lower).find()) {
                return true;
            }
            if (PATTERN_OTRA_COBERTURA_PREFIJO.matcher(lower).find()) {
                return false;
            }
        }

        if (pdfPage1TextProvider != null) {
            return esPdfPremedicPorTexto(pdfPage1TextProvider.get());
        }
        return esPdfPremedicPorContenido(contenido);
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

        byte[] bytes = inputStream.readAllBytes();
        if (bytes.length == 0) {
            parsearFacturaDesdeNombre(doc, nombreArchivo);
            doc.setTotalDebitadoArchivo(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            return doc;
        }

        List<PracticeAccumulator> extracted = new ArrayList<>();
        boolean documentHasRedMotives = false;
        BigDecimal declaredTotalDebito = null;
        int pagesParsed = 0;

        try (PDDocument pdDoc = Loader.loadPDF(bytes)) {
            int totalPages = pdDoc.getNumberOfPages();
            String currentItemNum = null;
            String currentSocio = null;
            String currentPaciente = null;
            LocalDate currentFecha = null;
            BigDecimal currentItemSum = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            PracticeAccumulator currentPractice = null;

            boolean inDetail = false;
            boolean stop = false;
            boolean invoiceFromHeaderParsed = false;

            for (int pageNum = 1; pageNum <= totalPages && !stop; pageNum++) {
                pagesParsed++;
                PDPage pdPage = pdDoc.getPage(pageNum - 1);
                float pageHeight = pdPage.getMediaBox() != null ? pdPage.getMediaBox().getHeight() : 595f;
                float footerMinY = Math.max(535f, pageHeight - 60f);

                List<Glyph> glyphs = extractPageGlyphs(pdDoc, pageNum);
                List<VisualLine> lines = groupIntoVisualLines(glyphs);

                for (VisualLine vl : lines) {
                    String fullLine = textInRange(vl.glyphs, 0f, 1000f, null);
                    if (fullLine.isEmpty()) {
                        continue;
                    }
                    String upperNorm = normalizarSinAcentosMayus(fullLine);

                    // Extraer comprobante del membrete de página 1 (ej. "FC A0003100001976")
                    if (pageNum == 1 && !invoiceFromHeaderParsed && upperNorm.contains("COMPROBANTE")) {
                        if (parsearFacturaDesdeTexto(doc, fullLine)) {
                            invoiceFromHeaderParsed = true;
                        }
                    }

                    // Descartar encabezados repetidos y pie de página institucional
                    if (vl.y > footerMinY || esLineaRuidoEncabezadoOPie(upperNorm)) {
                        continue;
                    }

                    // Corte estricto al comenzar la sección de Copagos descontados al prestador
                    if (upperNorm.contains("COPAGOS DESCONTADOS AL PRESTADOR")) {
                        stop = true;
                        break;
                    }

                    // Bloque de resumen final de la Sección 1
                    if (esLineaResumenFinal(upperNorm)) {
                        if (upperNorm.startsWith("TOTAL DEBITO") && declaredTotalDebito == null) {
                            BigDecimal amt = parseAngloAmount(textInRange(vl.glyphs, X_RESUMEN_MONTO_MIN, X_RESUMEN_MONTO_MAX, null));
                            if (amt != null) {
                                declaredTotalDebito = amt;
                            }
                        }
                        inDetail = false;
                        currentPractice = null;
                        continue;
                    }

                    // Encabezado de columnas de la tabla de detalle
                    if (upperNorm.contains("ITEM") && upperNorm.contains("CONTRATO") && upperNorm.contains("AFILIADO")) {
                        inDetail = true;
                        continue;
                    }

                    if (!inDetail) {
                        continue;
                    }

                    // Subtítulos de área (ej. "Ambulatorio" / "A mbulatorio", "Internacion", "Guardia")
                    if (esSubtituloArea(upperNorm)) {
                        continue;
                    }

                    // 1. Fila de cabecera de ítem/orden (ej. "102 43782874 / 00 CABRERA, CAREN ... 26/08/2026 ...")
                    String maybeSlash = textInRange(vl.glyphs, X_SLASH_MIN, X_SLASH_MAX, true);
                    String maybeDateArea = textInRange(vl.glyphs, X_FECHA_MIN, X_FECHA_MAX, false);
                    Matcher mDate = PATTERN_DATE_IN_TEXT.matcher(maybeDateArea);
                    if ("/".equals(maybeSlash) && mDate.find()) {
                        String itemNum = textInRange(vl.glyphs, X_ITEM_MIN, X_ITEM_MAX, true);
                        String contrato = textInRange(vl.glyphs, X_CONTRATO_MIN, X_CONTRATO_MAX, true);
                        String integ = textInRange(vl.glyphs, X_INTEG_MIN, X_INTEG_MAX, true);
                        String afiliado = textInRange(vl.glyphs, X_AFILIADO_MIN, X_AFILIADO_MAX, true);
                        LocalDate fecha = parseLocalDate(mDate.group(1));

                        if (currentItemNum == null || !currentItemNum.equals(itemNum)) {
                            currentItemSum = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
                        }
                        currentItemNum = itemNum;
                        currentSocio = construirSocio(contrato, integ);
                        currentPaciente = normalizarEspacios(afiliado);
                        currentFecha = fecha;
                        currentPractice = null;
                        continue;
                    }

                    // 2. Fila de subtotal de cierre del bloque de ítem (solo importe en negrita a la derecha)
                    String leftOfAmount = textInRange(vl.glyphs, 0f, X_SUBTOTAL_MIN, null);
                    if (leftOfAmount.isEmpty()) {
                        String rightBold = textInRange(vl.glyphs, X_SUBTOTAL_MIN, X_SUBTOTAL_MAX, true);
                        BigDecimal subtotal = parseAngloAmount(rightBold);
                        if (subtotal != null) {
                            if (currentItemSum.compareTo(subtotal) != 0) {
                                log.debug("[PremedicPdfParser] Desajuste parcial en item={} (pág. {}): suma prácticas={} vs subtotal={}",
                                        currentItemNum, pageNum, currentItemSum, subtotal);
                            }
                            currentItemSum = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
                            currentPractice = null;
                            continue;
                        }
                    }

                    // 3. Fila de práctica debitada: código regular a la izquierda + importe bold en columna "Se debita"
                    String maybeCode = textInRange(vl.glyphs, X_CODIGO_MIN, X_CODIGO_MAX, false);
                    String maybeAmt = textInRange(vl.glyphs, X_MONTO_MIN, X_MONTO_MAX, true);
                    BigDecimal debitado = parseAngloAmount(maybeAmt);
                    if (!maybeCode.isEmpty() && debitado != null) {
                        if (debitado.compareTo(BigDecimal.ZERO) > 0) {
                            String descripcion = textInRange(vl.glyphs, X_DESC_MIN, X_DESC_MAX, false);
                            PracticeAccumulator acc = new PracticeAccumulator(
                                    currentFecha,
                                    currentSocio,
                                    currentPaciente,
                                    maybeCode,
                                    descripcion,
                                    debitado
                            );
                            extracted.add(acc);
                            currentPractice = acc;
                            currentItemSum = currentItemSum.add(debitado);
                        } else {
                            // Omitir prácticas en $0.00 sin contaminar la práctica anterior con sus motivos
                            currentPractice = null;
                        }
                        continue;
                    }

                    if (currentPractice == null) {
                        continue;
                    }

                    // 4. Línea azul "Dem: ..." (efector/demanda), se descarta
                    if (upperNorm.startsWith("DEM:")) {
                        currentPractice.demSeen = true;
                        continue;
                    }

                    float firstGlyphX = firstNonBlankX(vl.glyphs);

                    // 5. Continuación multilínea de la descripción de práctica (alineada en x ≈ 121.1)
                    if (!currentPractice.demSeen
                            && currentPractice.redMotivos.isEmpty()
                            && currentPractice.blackObs.isEmpty()
                            && firstGlyphX >= X_DESC_MIN
                            && firstGlyphX <= X_DESC_WRAP_MAX) {
                        String descWrap = textInRange(vl.glyphs, X_DESC_MIN, X_DESC_MAX, false);
                        if (!descWrap.isEmpty()) {
                            if (currentPractice.descripcion.length() > 0) {
                                currentPractice.descripcion.append(' ');
                            }
                            currentPractice.descripcion.append(descWrap);
                        }
                        continue;
                    }

                    // 6. Líneas de motivo (rojo #FF0000) u observación de auditoría (negro #000000) en x ≈ 97.1
                    if (firstGlyphX >= X_MOTIVO_MIN && firstGlyphX <= X_MOTIVO_MAX) {
                        int rgb = dominantRgb(vl.glyphs, X_MOTIVO_MIN, 700f);
                        if (isRedColor(rgb)) {
                            documentHasRedMotives = true;
                            String cleanedRed = normalizarMotivoEstandarizado(fullLine);
                            if (cleanedRed != null) {
                                currentPractice.redMotivos.add(new AnnotatedLine(vl.y, cleanedRed));
                            }
                        } else {
                            String cleanedObs = normalizarEspacios(fullLine);
                            if (cleanedObs != null) {
                                currentPractice.blackObs.add(new AnnotatedLine(vl.y, cleanedObs));
                            }
                        }
                    }
                }
            }

            if (doc.getFacturaNumeroDetectado() == null) {
                parsearFacturaDesdeNombre(doc, nombreArchivo);
            }
        }

        // Construir DTOs finales y total calculado
        BigDecimal totalCalculado = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        int numeroFila = 1;

        for (PracticeAccumulator acc : extracted) {
            String motivoTexto;
            String observaciones;

            if (!acc.redMotivos.isEmpty()) {
                motivoTexto = unirMotivosRojos(acc.redMotivos);
                observaciones = unirObservacionesNegras(acc.blackObs);
            } else if (!documentHasRedMotives && !acc.blackObs.isEmpty()) {
                // Fallback para PDFs reimpresos en escala de grises: separa primer párrafo como motivo
                String[] split = separarFallbackMonocromatico(acc.blackObs);
                motivoTexto = split[0];
                observaciones = split[1];
            } else {
                motivoTexto = unirObservacionesNegras(acc.blackObs);
                observaciones = null;
            }

            DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
            item.setNumeroFila(numeroFila++);
            item.setFecha(acc.fecha);
            item.setFechaSinAnio(false);
            item.setSocio(acc.socio);
            item.setPaciente(acc.paciente);
            item.setCodigo(acc.codigo);
            item.setDescripcion(normalizarEspacios(acc.descripcion.toString()));
            item.setFacturado(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            item.setDebitado(acc.debitado.setScale(2, RoundingMode.HALF_UP));
            item.setAbonado(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            item.setMotivoTexto(motivoTexto);
            item.setObservaciones(observaciones);

            doc.getItems().add(item);
            totalCalculado = totalCalculado.add(item.getDebitado());
        }

        doc.setTotalDebitadoArchivo(totalCalculado.setScale(2, RoundingMode.HALF_UP));

        if (declaredTotalDebito != null) {
            doc.setTotalDeclaradoResumen(declaredTotalDebito.setScale(2, RoundingMode.HALF_UP));
            BigDecimal diff = doc.getTotalDebitadoArchivo().subtract(declaredTotalDebito).abs();
            if (diff.compareTo(TOLERANCIA_CUADRATURA_RESUMEN) > 0) {
                log.warn("[PremedicPdfParser] Diferencia de cuadratura en '{}': suma ítems={} vs Total Débito resumen={} (diff={})",
                        nombreArchivo, doc.getTotalDebitadoArchivo(), declaredTotalDebito, diff);
            } else {
                log.info("[PremedicPdfParser] Procesado '{}' ({} págs. leídas): {} ítems, suma={}, Total Débito resumen={}",
                        nombreArchivo, pagesParsed, doc.getItems().size(), doc.getTotalDebitadoArchivo(), declaredTotalDebito);
            }
        } else {
            log.info("[PremedicPdfParser] Procesado '{}' ({} págs. leídas): {} ítems, suma={}",
                    nombreArchivo, pagesParsed, doc.getItems().size(), doc.getTotalDebitadoArchivo());
        }

        return doc;
    }

    private List<Glyph> extractPageGlyphs(PDDocument pdDoc, int pageNumber) throws IOException {
        List<Glyph> glyphs = new ArrayList<>();
        PDFTextStripper stripper = new PDFTextStripper() {
            {
                addOperator(new SetStrokingColorSpace(this));
                addOperator(new SetNonStrokingColorSpace(this));
                addOperator(new SetStrokingDeviceCMYKColor(this));
                addOperator(new SetNonStrokingDeviceCMYKColor(this));
                addOperator(new SetNonStrokingDeviceRGBColor(this));
                addOperator(new SetStrokingDeviceRGBColor(this));
                addOperator(new SetNonStrokingDeviceGrayColor(this));
                addOperator(new SetStrokingDeviceGrayColor(this));
                addOperator(new SetStrokingColor(this));
                addOperator(new SetStrokingColorN(this));
                addOperator(new SetNonStrokingColor(this));
                addOperator(new SetNonStrokingColorN(this));
            }

            @Override
            protected void processTextPosition(TextPosition tp) {
                int rgb = 0;
                try {
                    PDColor color = getGraphicsState().getNonStrokingColor();
                    if (color != null) {
                        rgb = color.toRGB() & 0xFFFFFF;
                    }
                } catch (Exception ignored) {
                    // En espacios de color no estándar mantenemos negro (#000000)
                }

                String fontName = tp.getFont() != null && tp.getFont().getName() != null
                        ? tp.getFont().getName()
                        : "";
                boolean bold = fontName.toLowerCase(Locale.ROOT).contains("bold");
                String uni = tp.getUnicode();
                if (uni != null && !uni.isEmpty()) {
                    float x = tp.getXDirAdj();
                    float y = tp.getYDirAdj();
                    float endX = x + tp.getWidthDirAdj();
                    glyphs.add(new Glyph(x, y, endX, bold, rgb, uni));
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

    private List<VisualLine> groupIntoVisualLines(List<Glyph> glyphs) {
        List<Glyph> sorted = new ArrayList<>(glyphs);
        sorted.sort(Comparator.comparingDouble((Glyph g) -> g.y).thenComparingDouble(g -> g.x));

        List<VisualLine> lines = new ArrayList<>();
        for (Glyph g : sorted) {
            if (lines.isEmpty() || Math.abs(g.y - lines.get(lines.size() - 1).y) > Y_LINE_TOLERANCE) {
                VisualLine line = new VisualLine(g.y);
                line.glyphs.add(g);
                lines.add(line);
            } else {
                lines.get(lines.size() - 1).glyphs.add(g);
            }
        }
        return lines;
    }

    private static String textInRange(List<Glyph> glyphs, float minX, float maxX, Boolean boldFilter) {
        List<Glyph> filtered = new ArrayList<>();
        for (Glyph g : glyphs) {
            if (g.x >= minX && g.x < maxX && (boldFilter == null || g.bold == boldFilter)) {
                filtered.add(g);
            }
        }
        if (filtered.isEmpty()) {
            return "";
        }
        filtered.sort(Comparator.comparingDouble(g -> g.x));

        StringBuilder sb = new StringBuilder();
        Glyph prev = null;
        for (Glyph g : filtered) {
            if (prev != null) {
                float gap = g.x - prev.endX;
                if (gap > X_WORD_GAP_THRESHOLD
                        && sb.length() > 0
                        && sb.charAt(sb.length() - 1) != ' '
                        && !" ".equals(g.ch)) {
                    sb.append(' ');
                }
            }
            sb.append(g.ch);
            prev = g;
        }
        return PATTERN_MULTI_SPACE.matcher(sb.toString()).replaceAll(" ").trim();
    }

    private static float firstNonBlankX(List<Glyph> glyphs) {
        float minX = Float.MAX_VALUE;
        for (Glyph g : glyphs) {
            if (!g.ch.isBlank() && g.x < minX) {
                minX = g.x;
            }
        }
        return minX;
    }

    private static int dominantRgb(List<Glyph> glyphs, float minX, float maxX) {
        for (Glyph g : glyphs) {
            if (g.x >= minX && g.x < maxX && !g.ch.isBlank()) {
                return g.rgb;
            }
        }
        return 0;
    }

    private static boolean isRedColor(int rgb) {
        int r = (rgb >> 16) & 0xFF;
        int g = (rgb >> 8) & 0xFF;
        int b = rgb & 0xFF;
        return r > 120 && g < 80 && b < 80;
    }

    private static BigDecimal parseAngloAmount(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        if (!PATTERN_ANGLO_AMOUNT.matcher(trimmed).matches()) {
            return null;
        }
        if (trimmed.startsWith(".")) {
            trimmed = "0" + trimmed;
        }
        try {
            return new BigDecimal(trimmed.replace(",", "")).setScale(2, RoundingMode.HALF_UP);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    private static String construirSocio(String contrato, String integ) {
        String c = normalizarEspacios(contrato);
        String i = normalizarEspacios(integ);
        if (c == null) {
            return null;
        }
        if (i != null) {
            String intePad = i.matches("\\d") ? "0" + i : i;
            return c + "/" + intePad;
        }
        return c;
    }

    private static boolean esLineaRuidoEncabezadoOPie(String upperNorm) {
        return upperNorm.startsWith("GRUPO PREMEDIC")
                || upperNorm.startsWith("JUNIN 1596")
                || upperNorm.contains("RESUMEN DE DEBITOS PARA EL PRESTADOR")
                || upperNorm.startsWith("EXPEDIENTE")
                || PATTERN_PAGE_NUMBER.matcher(upperNorm).matches();
    }

    private static boolean esLineaResumenFinal(String upperNorm) {
        return upperNorm.startsWith("DEBITO GLOBAL")
                || upperNorm.startsWith("IVA DEBITADO")
                || upperNorm.startsWith("DEBITOS EN REVISION")
                || upperNorm.startsWith("TOTAL DEBITO")
                || upperNorm.startsWith("NETO A PAGAR")
                || upperNorm.startsWith("IMPORTE EXENTO")
                || upperNorm.startsWith("IMPORTE GRAVADO")
                || upperNorm.startsWith("IMPORTE IVA")
                || upperNorm.startsWith("SUBTOTAL POR PRESTACIONES");
    }

    private static boolean esSubtituloArea(String upperNorm) {
        String compact = upperNorm.replace(" ", "");
        return "AMBULATORIO".equals(compact)
                || "INTERNACION".equals(compact)
                || "GUARDIA".equals(compact);
    }

    private static String normalizarMotivoEstandarizado(String raw) {
        String norm = normalizarEspacios(raw);
        if (norm == null) {
            return null;
        }
        norm = PATTERN_SPACE_BEFORE_COMMA.matcher(norm).replaceAll(",");
        norm = PATTERN_COMMA_SPACE.matcher(norm).replaceAll(", ");
        return norm.trim();
    }

    private static String unirMotivosRojos(List<AnnotatedLine> lines) {
        if (lines.isEmpty()) {
            return null;
        }
        StringBuilder sb = new StringBuilder();
        for (AnnotatedLine ln : lines) {
            if (ln.text == null || ln.text.isBlank()) {
                continue;
            }
            if (sb.length() > 0) {
                sb.append(' ');
            }
            sb.append(ln.text);
        }
        return normalizarMotivoEstandarizado(sb.toString());
    }

    private static String unirObservacionesNegras(List<AnnotatedLine> lines) {
        if (lines.isEmpty()) {
            return null;
        }
        StringBuilder sb = new StringBuilder();
        for (AnnotatedLine ln : lines) {
            if (ln.text == null || ln.text.isBlank()) {
                continue;
            }
            if (sb.length() > 0) {
                sb.append(' ');
            }
            sb.append(ln.text);
        }
        return normalizarEspacios(sb.toString());
    }

    private static String[] separarFallbackMonocromatico(List<AnnotatedLine> lines) {
        List<AnnotatedLine> firstParagraph = new ArrayList<>();
        List<AnnotatedLine> secondParagraph = new ArrayList<>();
        boolean inSecond = false;
        float prevY = -1f;

        for (AnnotatedLine ln : lines) {
            if (!inSecond && prevY >= 0f && (ln.y - prevY) > Y_PARAGRAPH_GAP_THRESHOLD) {
                inSecond = true;
            }
            if (!inSecond) {
                firstParagraph.add(ln);
            } else {
                secondParagraph.add(ln);
            }
            prevY = ln.y;
        }

        String motivo = unirMotivosRojos(firstParagraph);
        String obs = unirObservacionesNegras(secondParagraph);
        return new String[]{motivo, obs};
    }

    private boolean esPdfPorContenido(byte[] contenido) {
        if (contenido == null || contenido.length < 5) {
            return false;
        }
        String header = new String(contenido, 0, Math.min(contenido.length, 8), StandardCharsets.ISO_8859_1);
        return header.startsWith("%PDF-");
    }

    private boolean esPdfPremedicPorTexto(String page1) {
        if (page1 == null || page1.isBlank()) {
            return false;
        }
        String upperNorm = normalizarSinAcentosMayus(page1);
        if (upperNorm.contains("GRUPO PREMEDIC")) {
            return true;
        }
        return upperNorm.contains("RESUMEN DE DEBITOS PARA EL PRESTADOR")
                && (upperNorm.contains("SE DEBITA") || upperNorm.contains("TOT.RECETA"));
    }

    private boolean esPdfPremedicPorContenido(byte[] contenido) {
        if (!esPdfPorContenido(contenido)) {
            return false;
        }
        try (PDDocument pdDoc = Loader.loadPDF(contenido)) {
            if (pdDoc.getNumberOfPages() == 0) {
                return false;
            }
            return esPdfPremedicPorTexto(extractPageText(pdDoc, 1));
        } catch (Exception e) {
            log.debug("[PremedicPdfParser] No se pudo inspeccionar PDF por contenido: {}", e.getMessage());
            return false;
        }
    }

    private static String normalizarSinAcentosMayus(String texto) {
        if (texto == null || texto.isBlank()) {
            return "";
        }
        String norm = Normalizer.normalize(texto, Normalizer.Form.NFD);
        return PATTERN_DIACRITICS.matcher(norm).replaceAll("").toUpperCase(Locale.ROOT).trim();
    }

    private static String normalizarEspacios(String texto) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        return PATTERN_MULTI_SPACE.matcher(texto).replaceAll(" ").trim();
    }
}
