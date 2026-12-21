package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractPdfDebitoParser;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.io.Writer;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser para comprobantes y reportes de prestaciones no autorizadas en PDF de MEDICUS (Cobertura 461).
 * Especializado en el reporte CA372R "Prestaciones No Autorizadas de un Comprobante Ex-Post".
 *
 * <p>Utiliza extracción posicional por coordenadas X/Y a nivel de {@link TextPosition}, lo que permite
 * procesar documentos de cualquier cantidad de páginas y separar columnas exactas en las tres secciones
 * de prestaciones del reporte:
 * <ol>
 *   <li>Prestaciones No Autorizadas</li>
 *   <li>Prestaciones Facturadas No Transformadas</li>
 *   <li>Prestaciones con Importe a Pagar menor que el Presentado</li>
 * </ol>
 * También extrae la tabla de "Controles de Auditoría" para resolver descripciones de códigos,
 * descarta prestaciones en 0.00, netea importes negativos contra su par positivo del mismo
 * (sección, afiliado, fecha, código) y filtra el resultado final por debitado &gt; 0.
 */
@Component
public class MedicusPdfParser extends AbstractPdfDebitoParser {

    private static final Logger log = LoggerFactory.getLogger(MedicusPdfParser.class);

    private static final float BASE_PAGE_WIDTH = 792.0f;
    private static final float ROW_Y_TOLERANCE = 2.5f;
    private static final float SPACE_GAP_THRESHOLD = 1.8f;

    private static final Pattern PATTERN_SUCURSAL = Pattern.compile("Sucursal:\\s*(\\d+)");
    private static final Pattern PATTERN_NUMERO = Pattern.compile("N[uú]mero:\\s*(\\d+)");
    private static final Pattern PATTERN_LETRA = Pattern.compile("Letra:\\s*([A-Za-z])");
    private static final Pattern PATTERN_TIPO = Pattern.compile("Tipo:\\s*([^\\r\\n]+?)(?:\\s+Letra:|$)");
    private static final Pattern PATTERN_FECHA_DDMMYYYY = Pattern.compile("^\\d{2}/\\d{2}/\\d{4}$");
    private static final Pattern PATTERN_MONTO = Pattern.compile("^(?:-\\s*)?(?:[\\d,]+\\.\\d{2}|[\\d.]+,\\d{2})$");
    private static final Pattern PATTERN_CODIGO_CONTROL = Pattern.compile("^[A-Za-z0-9]{1,8}$");
    private static final Pattern PATTERN_OBSERVACIONES = Pattern.compile("(?i)^Observaciones:\\s*(.*)$");

    private enum Seccion {
        NINGUNA,
        NO_AUTORIZADAS,
        FACTURADAS_NO_TRANSFORMADAS,
        IMPORTE_MENOR,
        CONTROLES_AUDITORIA
    }

    private static final class Glyph {
        final float x;
        final float endX;
        final float y;
        final String text;

        Glyph(float x, float endX, float y, String text) {
            this.x = x;
            this.endX = endX;
            this.y = y;
            this.text = text;
        }
    }

    private static final class VisualRow {
        final float y;
        final List<Glyph> glyphs = new ArrayList<>();

        VisualRow(float y) {
            this.y = y;
        }

        String getFullText() {
            return buildText(0.0f, Float.MAX_VALUE);
        }

        String getTextInRange(float xMin, float xMax) {
            return buildText(xMin, xMax);
        }

        private String buildText(float xMin, float xMax) {
            StringBuilder sb = new StringBuilder();
            float prevEndX = Float.NaN;
            for (Glyph g : glyphs) {
                if (g.x < xMin || g.x >= xMax) {
                    continue;
                }
                boolean isBlank = g.text.isBlank();
                if (isBlank) {
                    if (sb.length() > 0 && sb.charAt(sb.length() - 1) != ' ') {
                        sb.append(' ');
                    }
                    prevEndX = g.endX;
                    continue;
                }
                if (!Float.isNaN(prevEndX) && (g.x - prevEndX) > SPACE_GAP_THRESHOLD
                        && sb.length() > 0 && sb.charAt(sb.length() - 1) != ' ') {
                    sb.append(' ');
                }
                sb.append(g.text);
                prevEndX = g.endX;
            }
            return sb.toString().replaceAll("\\s+", " ").trim();
        }
    }

    private static final class ParsedRow {
        final Seccion seccion;
        final int pageNumber;
        final LocalDate fecha;
        final String socio;
        final String paciente;
        final String medico;
        final String codigo;
        final String codigoPrestador;
        BigDecimal facturado;
        BigDecimal abonado;
        BigDecimal debitado;
        String motivoCodigo;
        String motivoTexto;
        String observaciones;

        ParsedRow(Seccion seccion, int pageNumber, LocalDate fecha, String socio, String paciente,
                  String medico, String codigo, String codigoPrestador, BigDecimal facturado,
                  BigDecimal abonado, BigDecimal debitado, String motivoCodigo, String motivoTexto) {
            this.seccion = seccion;
            this.pageNumber = pageNumber;
            this.fecha = fecha;
            this.socio = socio;
            this.paciente = paciente;
            this.medico = medico;
            this.codigo = codigo;
            this.codigoPrestador = codigoPrestador;
            this.facturado = facturado;
            this.abonado = abonado;
            this.debitado = debitado;
            this.motivoCodigo = motivoCodigo;
            this.motivoTexto = motivoTexto;
        }

        String buildNettingKey() {
            return seccion.name() + "|" + normKey(socio) + "|" + (fecha != null ? fecha : "") + "|" + normKey(codigo);
        }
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

        if ("461".equals(codigoCoberturaHint)) return true;
        if (lower.contains("461") || lower.contains("medicus")) return true;

        if (contenido != null && contenido.length > 50) {
            String s = new String(contenido, 0, Math.min(contenido.length, 2000));
            if (s.contains("MEDICUS") || s.contains("CA372R")) return true;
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
        doc.setCodigoCoberturaDetectada("461");
        doc.setNombreCoberturaDetectada("MEDICUS");

        byte[] allBytes = inputStream.readAllBytes();
        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            int totalPages = pdDoc.getNumberOfPages();

            List<ParsedRow> parsedRows = new ArrayList<>();
            Map<String, String> controlesAuditoria = new LinkedHashMap<>();

            Seccion seccionActual = Seccion.NINGUNA;
            ParsedRow lastRow = null;
            String lastControlCode = null;
            boolean headerDetectado = false;

            for (int pageNum = 1; pageNum <= totalPages; pageNum++) {
                List<VisualRow> rows = extractVisualRows(pdDoc, pageNum);
                if (rows.isEmpty()) {
                    continue;
                }

                // 1. Extraer datos de comprobante desde las primeras páginas que tengan cabecera
                if (!headerDetectado) {
                    headerDetectado = detectarEncabezadoComprobante(doc, rows);
                }

                // 2. Recorrer filas visuales de la página respetando cambios de sección
                for (VisualRow row : rows) {
                    String fullText = row.getFullText();
                    if (fullText.isBlank()) {
                        continue;
                    }

                    // Ignorar membrete repetido superior del reporte
                    if (esLineaMembretePagina(fullText)) {
                        continue;
                    }

                    // Detectar cambios explícitos de sección (independiente del número de página)
                    Seccion nuevaSeccion = detectarCambioSeccion(fullText);
                    if (nuevaSeccion != null) {
                        seccionActual = nuevaSeccion;
                        lastRow = null;
                        lastControlCode = null;
                        continue;
                    }

                    // Detectar línea de resumen final (corta tablas de prestaciones)
                    if (fullText.startsWith("Cantidad de Prestaciones:")) {
                        seccionActual = Seccion.NINGUNA;
                        lastRow = null;
                        continue;
                    }

                    // Ignorar encabezados de columna repetidos
                    if (esEncabezadoColumnas(fullText)) {
                        continue;
                    }

                    // Procesar según sección activa
                    switch (seccionActual) {
                        case NO_AUTORIZADAS -> {
                            Matcher obsM = PATTERN_OBSERVACIONES.matcher(fullText);
                            if (obsM.matches()) {
                                adjuntarObservacion(lastRow, obsM.group(1));
                                continue;
                            }
                            ParsedRow parsed = parsearFilaNoAutorizada(row, pageNum);
                            if (parsed != null) {
                                lastRow = parsed;
                                if (parsed.debitado.compareTo(BigDecimal.ZERO) != 0) {
                                    parsedRows.add(parsed);
                                }
                            }
                        }
                        case FACTURADAS_NO_TRANSFORMADAS -> {
                            ParsedRow parsed = parsearFilaNoTransformada(row, pageNum);
                            if (parsed != null) {
                                lastRow = parsed;
                                if (parsed.debitado.compareTo(BigDecimal.ZERO) != 0) {
                                    parsedRows.add(parsed);
                                }
                            } else if (lastRow != null && lastRow.seccion == Seccion.FACTURADAS_NO_TRANSFORMADAS) {
                                // Soporte para continuación de columna Texto en segunda línea
                                String leftText = row.getTextInRange(0.0f, 540.0f);
                                String rightText = row.getTextInRange(540.0f, Float.MAX_VALUE);
                                if (leftText.isBlank() && !rightText.isBlank()) {
                                    lastRow.motivoTexto = (lastRow.motivoTexto == null || lastRow.motivoTexto.isBlank())
                                            ? rightText
                                            : lastRow.motivoTexto + " " + rightText;
                                }
                            }
                        }
                        case IMPORTE_MENOR -> {
                            Matcher obsM = PATTERN_OBSERVACIONES.matcher(fullText);
                            if (obsM.matches()) {
                                adjuntarObservacion(lastRow, obsM.group(1));
                                continue;
                            }
                            ParsedRow parsed = parsearFilaImporteMenor(row, pageNum);
                            if (parsed != null) {
                                lastRow = parsed;
                                if (parsed.debitado.compareTo(BigDecimal.ZERO) != 0) {
                                    parsedRows.add(parsed);
                                }
                            }
                        }
                        case CONTROLES_AUDITORIA -> {
                            lastControlCode = parsearFilaControlAuditoria(row, controlesAuditoria, lastControlCode);
                        }
                        case NINGUNA -> {
                            // Carátula o bloque fuera de tablas
                        }
                    }
                }
            }

            if (doc.getFacturaNumeroDetectado() == null) {
                parsearFacturaDesdeNombre(doc, nombreArchivo);
            }
            if (doc.getFacturaLetraDetectada() == null) {
                doc.setFacturaLetraDetectada("A");
            }
            if (doc.getFacturaTipoDetectada() == null) {
                doc.setFacturaTipoDetectada("FCE");
            }

            // 3. Aplicar neteo global de importes negativos contra su par positivo y filtrar debitado > 0
            List<ParsedRow> filasFinales = netearYFiltrarPositivos(parsedRows);

            // 4. Enriquecer motivos con el catálogo de Controles de Auditoría y construir DTOs finales
            List<DebitoItemExtraidoDTO> items = new ArrayList<>(filasFinales.size());
            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            for (ParsedRow r : filasFinales) {
                String motivoTextoFinal = resolverMotivoTexto(r, controlesAuditoria);

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setFecha(r.fecha);
                item.setSocio(blankToNull(r.socio));
                item.setPaciente(blankToNull(r.paciente));
                item.setMedico(blankToNull(r.medico));
                item.setCodigo(blankToNull(r.codigo));
                item.setCodigoPrestador(blankToNull(r.codigoPrestador));
                item.setFacturado(scale2(r.facturado));
                item.setAbonado(scale2(r.abonado));
                item.setDebitado(scale2(r.debitado));
                item.setMotivoCodigo(blankToNull(r.motivoCodigo));
                item.setMotivoTexto(blankToNull(motivoTextoFinal));
                item.setObservaciones(blankToNull(r.observaciones));

                items.add(item);
                totalDebitado = totalDebitado.add(item.getDebitado());
            }

            doc.setItems(items);
            doc.setTotalDebitadoArchivo(scale2(totalDebitado));
            log.info("MedicusPdfParser finalizado ({} páginas): {} items finales (debitado > 0 tras neteo), total debitado: {}",
                    totalPages, items.size(), doc.getTotalDebitadoArchivo());
        }

        return doc;
    }

    private List<VisualRow> extractVisualRows(PDDocument pdDoc, int pageNum) throws IOException {
        PDPage pdPage = pdDoc.getPage(pageNum - 1);
        PDRectangle box = pdPage.getCropBox() != null ? pdPage.getCropBox() : pdPage.getMediaBox();
        int rotation = ((pdPage.getRotation() % 360) + 360) % 360;
        float pageWidth = (rotation == 90 || rotation == 270) ? box.getHeight() : box.getWidth();
        float xScale = (pageWidth > 0.0f) ? (BASE_PAGE_WIDTH / pageWidth) : 1.0f;

        List<Glyph> glyphs = new ArrayList<>(512);
        PDFTextStripper stripper = new PDFTextStripper() {
            @Override
            protected void writeString(String text, List<TextPosition> textPositions) throws IOException {
                if (textPositions != null) {
                    for (TextPosition tp : textPositions) {
                        String unicode = tp.getUnicode();
                        if (unicode != null && !unicode.isEmpty()) {
                            float xNorm = tp.getXDirAdj() * xScale;
                            float endXNorm = (tp.getXDirAdj() + tp.getWidthDirAdj()) * xScale;
                            glyphs.add(new Glyph(xNorm, endXNorm, tp.getYDirAdj(), unicode));
                        }
                    }
                }
            }
        };
        stripper.setSortByPosition(false);
        stripper.setStartPage(pageNum);
        stripper.setEndPage(pageNum);
        stripper.writeText(pdDoc, Writer.nullWriter());

        if (glyphs.isEmpty()) {
            return List.of();
        }

        glyphs.sort(Comparator.comparingDouble((Glyph g) -> g.y).thenComparingDouble(g -> g.x));

        List<VisualRow> rows = new ArrayList<>();
        VisualRow current = null;
        for (Glyph g : glyphs) {
            if (current == null || Math.abs(g.y - current.y) > ROW_Y_TOLERANCE) {
                current = new VisualRow(g.y);
                rows.add(current);
            }
            current.glyphs.add(g);
        }

        for (VisualRow row : rows) {
            row.glyphs.sort(Comparator.comparingDouble(g -> g.x));
        }

        return rows;
    }

    private boolean detectarEncabezadoComprobante(DebitoDocumentoExtraidoDTO doc, List<VisualRow> rows) {
        StringBuilder sb = new StringBuilder();
        for (VisualRow r : rows) {
            if (r.y > 180.0f) {
                break;
            }
            sb.append(r.getFullText()).append('\n');
        }
        String headerText = sb.toString();

        Matcher mSuc = PATTERN_SUCURSAL.matcher(headerText);
        Matcher mNum = PATTERN_NUMERO.matcher(headerText);
        if (!mSuc.find() || !mNum.find()) {
            return false;
        }

        doc.setFacturaPtoVtaDetectado(Integer.parseInt(mSuc.group(1)));
        doc.setFacturaNumeroDetectado(Integer.parseInt(mNum.group(1)));

        Matcher mLet = PATTERN_LETRA.matcher(headerText);
        if (mLet.find()) {
            doc.setFacturaLetraDetectada(mLet.group(1).toUpperCase(Locale.ROOT));
        } else {
            doc.setFacturaLetraDetectada("A");
        }

        Matcher mTip = PATTERN_TIPO.matcher(headerText);
        if (mTip.find()) {
            String tipoStr = mTip.group(1).toUpperCase(Locale.ROOT);
            if (tipoStr.contains("FACTURA")) {
                doc.setFacturaTipoDetectada("FCE");
            } else if (tipoStr.contains("DEBITO") || tipoStr.contains("DÉBITO")) {
                doc.setFacturaTipoDetectada("NDE");
            } else if (tipoStr.contains("CREDITO") || tipoStr.contains("CRÉDITO")) {
                doc.setFacturaTipoDetectada("NCE");
            } else {
                doc.setFacturaTipoDetectada("FCE");
            }
        } else {
            doc.setFacturaTipoDetectada("FCE");
        }
        return true;
    }

    private boolean esLineaMembretePagina(String fullText) {
        String lower = fullText.toLowerCase(Locale.ROOT);
        return lower.contains("prestaciones no autorizadas de un comprobante")
                || lower.startsWith("usuario:")
                || lower.startsWith("página ")
                || lower.startsWith("pagina ")
                || lower.startsWith("comprobante:")
                || lower.contains("comprobante:") && lower.contains("fecha emisión:")
                || lower.contains("comprobante:") && lower.contains("fecha emision:")
                || lower.startsWith("tipo:")
                || lower.startsWith("consultorio:")
                || lower.startsWith("presentación:")
                || lower.startsWith("presentacion:")
                || lower.startsWith("total:")
                || lower.startsWith("sucursal:")
                || lower.startsWith("número:")
                || lower.startsWith("numero:")
                || lower.startsWith("letra:");
    }

    private Seccion detectarCambioSeccion(String fullText) {
        String normalized = fullText.trim();
        String lower = normalized.toLowerCase(Locale.ROOT);

        if (lower.equals("prestaciones no autorizadas")
                || (lower.startsWith("prestaciones no autorizadas") && !lower.contains("comprobante"))) {
            return Seccion.NO_AUTORIZADAS;
        }
        if (lower.startsWith("prestaciones facturadas no transformadas")) {
            return Seccion.FACTURADAS_NO_TRANSFORMADAS;
        }
        if (lower.startsWith("prestaciones con importe a pagar menor que el presentado")) {
            return Seccion.IMPORTE_MENOR;
        }
        if (lower.startsWith("controles de auditoría") || lower.startsWith("controles de auditoria")) {
            return Seccion.CONTROLES_AUDITORIA;
        }
        return null;
    }

    private boolean esEncabezadoColumnas(String fullText) {
        String lower = fullText.toLowerCase(Locale.ROOT);
        return (lower.contains("afiliado") && lower.contains("nombre"))
                || (lower.contains("homologar") && lower.contains("homologación"))
                || (lower.contains("homologar") && lower.contains("homologacion"))
                || (lower.contains("código") && lower.contains("mensaje de alerta"))
                || (lower.contains("codigo") && lower.contains("mensaje de alerta"))
                || lower.equals("prestación")
                || lower.equals("prestacion")
                || (lower.contains("presentado") && lower.contains("sistema"));
    }

    /**
     * Sección 1: Prestaciones No Autorizadas
     * Columnas (base 792 pt):
     * Prestación [0,58) | Fecha [58,109) | Evento [109,145) | Afiliado [145,200) | Nombre [200,282) |
     * Profesional [282,360) | Prestación a Homologar [360,438) | Grupo Homologación [438,518) |
     * Concepto [518,592) | Importe [592,656) | Códigos Auditoría [656,∞)
     */
    private ParsedRow parsearFilaNoAutorizada(VisualRow row, int pageNum) {
        String fechaStr = row.getTextInRange(58.0f, 109.0f);
        if (!PATTERN_FECHA_DDMMYYYY.matcher(fechaStr).matches()) {
            return null;
        }
        LocalDate fecha = parseLocalDate(fechaStr);
        String afiliado = row.getTextInRange(145.0f, 200.0f);
        String nombre = row.getTextInRange(200.0f, 282.0f);
        String profesional = row.getTextInRange(282.0f, 360.0f);
        String prestHomologar = row.getTextInRange(360.0f, 438.0f);
        String grupoHomologacion = row.getTextInRange(438.0f, 518.0f);
        String importeStr = row.getTextInRange(592.0f, 656.0f);
        String codigosAuditoria = row.getTextInRange(656.0f, Float.MAX_VALUE);

        BigDecimal importe = parseMontoEstricto(importeStr);
        if (importe == null) {
            return null;
        }

        String codigoPrincipal = !prestHomologar.isBlank() ? prestHomologar : grupoHomologacion;
        String codigoSecundario = (!prestHomologar.isBlank() && !grupoHomologacion.isBlank()
                && !prestHomologar.equalsIgnoreCase(grupoHomologacion)) ? grupoHomologacion : null;
        BigDecimal facturado = importe.compareTo(BigDecimal.ZERO) > 0 ? importe : BigDecimal.ZERO;

        return new ParsedRow(
                Seccion.NO_AUTORIZADAS,
                pageNum,
                fecha,
                afiliado,
                nombre,
                profesional,
                codigoPrincipal,
                codigoSecundario,
                facturado,
                BigDecimal.ZERO,
                importe,
                codigosAuditoria,
                null
        );
    }

    /**
     * Sección 2: Prestaciones Facturadas No Transformadas
     * Columnas (base 792 pt):
     * Fecha [0,53) | Afiliado [53,106) | Nombre [106,197) | Profesional [197,280) |
     * Prestación a Homologar [280,339) | Grupo Homologación [339,413) | Proceso [413,476) |
     * Importe [476,544.5) | Texto [544.5,∞)
     */
    private ParsedRow parsearFilaNoTransformada(VisualRow row, int pageNum) {
        String fechaStr = row.getTextInRange(0.0f, 53.0f);
        if (!PATTERN_FECHA_DDMMYYYY.matcher(fechaStr).matches()) {
            return null;
        }
        LocalDate fecha = parseLocalDate(fechaStr);
        String afiliado = row.getTextInRange(53.0f, 106.0f);
        String nombre = row.getTextInRange(106.0f, 197.0f);
        String profesional = row.getTextInRange(197.0f, 280.0f);
        String prestHomologar = row.getTextInRange(280.0f, 339.0f);
        String grupoHomologacion = row.getTextInRange(339.0f, 413.0f);
        String importeStr = row.getTextInRange(476.0f, 544.5f);
        String texto = row.getTextInRange(544.5f, Float.MAX_VALUE);

        BigDecimal importe = parseMontoEstricto(importeStr);
        if (importe == null) {
            return null;
        }

        String codigoPrincipal = !prestHomologar.isBlank() ? prestHomologar : grupoHomologacion;
        String codigoSecundario = (!prestHomologar.isBlank() && !grupoHomologacion.isBlank()
                && !prestHomologar.equalsIgnoreCase(grupoHomologacion)) ? grupoHomologacion : null;
        BigDecimal facturado = importe.compareTo(BigDecimal.ZERO) > 0 ? importe : BigDecimal.ZERO;

        return new ParsedRow(
                Seccion.FACTURADAS_NO_TRANSFORMADAS,
                pageNum,
                fecha,
                afiliado,
                nombre,
                profesional,
                codigoPrincipal,
                codigoSecundario,
                facturado,
                BigDecimal.ZERO,
                importe,
                null,
                texto
        );
    }

    /**
     * Sección 3: Prestaciones con Importe a Pagar menor que el Presentado (sin columna Evento)
     * Columnas (base 792 pt):
     * Prestación [0,56) | Fecha [56,102) | Afiliado [102,156) | Nombre [156,243) | Profesional [243,322) |
     * Prestación a Homologar [322,373) | Grupo Homologación [373,444) | Concepto [444,494) |
     * Importe Presentado [494,560) | Importe del Sistema [560,622) | Diferencia [622,686) | Códigos Auditoría [686,∞)
     */
    private ParsedRow parsearFilaImporteMenor(VisualRow row, int pageNum) {
        String fechaStr = row.getTextInRange(56.0f, 102.0f);
        if (!PATTERN_FECHA_DDMMYYYY.matcher(fechaStr).matches()) {
            return null;
        }
        LocalDate fecha = parseLocalDate(fechaStr);
        String afiliado = row.getTextInRange(102.0f, 156.0f);
        String nombre = row.getTextInRange(156.0f, 243.0f);
        String profesional = row.getTextInRange(243.0f, 322.0f);
        String prestHomologar = row.getTextInRange(322.0f, 373.0f);
        String grupoHomologacion = row.getTextInRange(373.0f, 444.0f);
        String impPresentadoStr = row.getTextInRange(494.0f, 560.0f);
        String impSistemaStr = row.getTextInRange(560.0f, 622.0f);
        String diferenciaStr = row.getTextInRange(622.0f, 686.0f);
        String codigosAuditoria = row.getTextInRange(686.0f, Float.MAX_VALUE);

        BigDecimal impPresentado = parseMontoEstricto(impPresentadoStr);
        BigDecimal impSistema = parseMontoEstricto(impSistemaStr);
        BigDecimal diferencia = parseMontoEstricto(diferenciaStr);
        if (diferencia == null) {
            if (impPresentado != null && impSistema != null) {
                diferencia = impPresentado.subtract(impSistema);
            } else {
                return null;
            }
        }

        String codigoPrincipal = !prestHomologar.isBlank() ? prestHomologar : grupoHomologacion;
        String codigoSecundario = (!prestHomologar.isBlank() && !grupoHomologacion.isBlank()
                && !prestHomologar.equalsIgnoreCase(grupoHomologacion)) ? grupoHomologacion : null;

        return new ParsedRow(
                Seccion.IMPORTE_MENOR,
                pageNum,
                fecha,
                afiliado,
                nombre,
                profesional,
                codigoPrincipal,
                codigoSecundario,
                impPresentado != null ? impPresentado : BigDecimal.ZERO,
                impSistema != null ? impSistema : BigDecimal.ZERO,
                diferencia,
                codigosAuditoria,
                null
        );
    }

    private String parsearFilaControlAuditoria(VisualRow row, Map<String, String> mapa, String lastCode) {
        String codigo = row.getTextInRange(0.0f, 52.0f);
        String mensaje = row.getTextInRange(52.0f, Float.MAX_VALUE);
        if (!codigo.isBlank() && PATTERN_CODIGO_CONTROL.matcher(codigo).matches() && !mensaje.isBlank()) {
            mapa.put(codigo.trim().toUpperCase(Locale.ROOT), mensaje.trim());
            return codigo.trim().toUpperCase(Locale.ROOT);
        }
        if (codigo.isBlank() && !mensaje.isBlank() && lastCode != null && mapa.containsKey(lastCode)) {
            mapa.put(lastCode, mapa.get(lastCode) + " " + mensaje.trim());
            return lastCode;
        }
        return lastCode;
    }

    private void adjuntarObservacion(ParsedRow row, String obsRaw) {
        if (row == null || obsRaw == null || obsRaw.isBlank()) {
            return;
        }
        String obs = obsRaw.trim();
        if (row.observaciones == null || row.observaciones.isBlank()) {
            row.observaciones = obs;
        } else {
            row.observaciones = row.observaciones + " | " + obs;
        }
    }

    /**
     * Netea los ítems negativos contra su par positivo del mismo (sección, afiliado, fecha, código):
     * - Si el negativo anula exactamente a un positivo (neto 0.00), se eliminan ambos.
     * - Si el negativo compensa parcialmente a un positivo, se reduce el debitado del positivo al remanente neto
     *   conservando su {@code facturado} original para permitir el match contra la fila positiva de la liquidación.
     * - Los ítems positivos sin negativo asociado se preservan individuales sin fusionarse.
     * - Finalmente solo se conservan ítems con {@code debitado > 0}.
     */
    private List<ParsedRow> netearYFiltrarPositivos(List<ParsedRow> allRows) {
        List<ParsedRow> positivos = new ArrayList<>();
        List<ParsedRow> negativos = new ArrayList<>();
        Map<String, List<ParsedRow>> positivosPorClave = new HashMap<>();

        for (ParsedRow r : allRows) {
            int cmp = r.debitado.compareTo(BigDecimal.ZERO);
            if (cmp > 0) {
                positivos.add(r);
                positivosPorClave.computeIfAbsent(r.buildNettingKey(), k -> new ArrayList<>()).add(r);
            } else if (cmp < 0) {
                negativos.add(r);
            }
        }

        for (ParsedRow neg : negativos) {
            BigDecimal pendiente = neg.debitado.abs().setScale(2, RoundingMode.HALF_UP);
            List<ParsedRow> candidatos = positivosPorClave.get(neg.buildNettingKey());
            if (candidatos == null || candidatos.isEmpty()) {
                log.warn("MedicusPdfParser: importe negativo sin par positivo (pág {}, afiliado {}, fecha {}, código {}, importe {})",
                        neg.pageNumber, neg.socio, neg.fecha, neg.codigo, neg.debitado);
                continue;
            }

            // Paso 1: anulación exacta 1 a 1
            boolean anuladoExacto = false;
            for (ParsedRow cand : candidatos) {
                if (cand.debitado.compareTo(BigDecimal.ZERO) > 0
                        && cand.debitado.setScale(2, RoundingMode.HALF_UP).compareTo(pendiente) == 0) {
                    cand.debitado = BigDecimal.ZERO;
                    pendiente = BigDecimal.ZERO;
                    anuladoExacto = true;
                    break;
                }
            }
            if (anuladoExacto) {
                continue;
            }

            // Paso 2: compensación parcial preferentemente sobre un único positivo >= pendiente
            for (ParsedRow cand : candidatos) {
                if (cand.debitado.compareTo(pendiente) >= 0) {
                    cand.debitado = cand.debitado.subtract(pendiente).setScale(2, RoundingMode.HALF_UP);
                    pendiente = BigDecimal.ZERO;
                    break;
                }
            }

            // Paso 3: si el negativo supera a cada positivo individual, descontar progresivamente
            if (pendiente.compareTo(BigDecimal.ZERO) > 0) {
                for (ParsedRow cand : candidatos) {
                    if (cand.debitado.compareTo(BigDecimal.ZERO) <= 0) {
                        continue;
                    }
                    if (cand.debitado.compareTo(pendiente) >= 0) {
                        cand.debitado = cand.debitado.subtract(pendiente).setScale(2, RoundingMode.HALF_UP);
                        pendiente = BigDecimal.ZERO;
                        break;
                    } else {
                        pendiente = pendiente.subtract(cand.debitado).setScale(2, RoundingMode.HALF_UP);
                        cand.debitado = BigDecimal.ZERO;
                    }
                }
            }

            if (pendiente.compareTo(BigDecimal.ZERO) > 0) {
                log.warn("MedicusPdfParser: remanente negativo sin compensar {} (pág {}, afiliado {}, fecha {}, código {})",
                        pendiente.negate(), neg.pageNumber, neg.socio, neg.fecha, neg.codigo);
            }
        }

        List<ParsedRow> resultado = new ArrayList<>();
        for (ParsedRow pos : positivos) {
            if (pos.debitado.compareTo(BigDecimal.ZERO) > 0) {
                resultado.add(pos);
            }
        }
        return resultado;
    }

    private String resolverMotivoTexto(ParsedRow row, Map<String, String> controlesAuditoria) {
        if (row.motivoTexto != null && !row.motivoTexto.isBlank()) {
            return row.motivoTexto.trim();
        }
        if (row.observaciones != null && !row.observaciones.isBlank()) {
            return row.observaciones.trim();
        }
        if (row.motivoCodigo != null && !row.motivoCodigo.isBlank() && !controlesAuditoria.isEmpty()) {
            String[] codigos = row.motivoCodigo.split("[\\s,;/]+");
            List<String> mensajes = new ArrayList<>();
            for (String c : codigos) {
                String msg = controlesAuditoria.get(c.trim().toUpperCase(Locale.ROOT));
                if (msg != null && !msg.isBlank() && !mensajes.contains(msg)) {
                    mensajes.add(msg);
                }
            }
            if (!mensajes.isEmpty()) {
                return String.join(" | ", mensajes);
            }
        }
        if (row.seccion == Seccion.IMPORTE_MENOR) {
            return "Importe a pagar menor que el presentado";
        }
        if (row.seccion == Seccion.NO_AUTORIZADAS) {
            return "Prestación no autorizada";
        }
        return null;
    }

    private BigDecimal parseMontoEstricto(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String cleaned = raw.replace('\u00A0', ' ').trim();
        if (!PATTERN_MONTO.matcher(cleaned).matches()) {
            return null;
        }
        String compact = cleaned.replaceAll("\\s+", "");
        return parseBigDecimal(compact).setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal scale2(BigDecimal val) {
        return (val != null ? val : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    private static String normKey(String s) {
        if (s == null) return "";
        return s.trim().toUpperCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
