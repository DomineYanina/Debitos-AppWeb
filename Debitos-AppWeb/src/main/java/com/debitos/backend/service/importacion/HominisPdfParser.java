package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractPdfDebitoParser;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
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
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser especializado para liquidaciones de débitos en PDF de Medicina Prepaga Hominis S.A. (Cobertura 782).
 *
 * <p>Procesa el reporte "DETALLE DE LIQUIDACIÓN" generado en formato A4 apaisado (JasperReports), utilizando
 * extracción posicional por coordenadas ({@code x} y {@code endX}) a nivel de {@link TextPosition}:
 * <ul>
 *   <li>Las columnas de texto alineadas a la izquierda ({@code Apellido y nombre}, {@code N° de Afiliado},
 *       {@code Fecha}, {@code Cód. Prest.}, {@code Prestación}) se clasifican por borde izquierdo ({@code x}).</li>
 *   <li>Las columnas numéricas alineadas a la derecha ({@code Cant.}, {@code Facturado}, {@code Débito},
 *       {@code Reconocido}) y la columna centrada ({@code Motivo Debito}) se clasifican por borde derecho
 *       ({@code endX}), garantizando precisión exacta incluso con importes de hasta 8 decimales.</li>
 *   <li>Asocia de forma opcional la sub-línea {@code Nota:} a {@code observaciones} y enriquece
 *       {@code motivoTexto} con la tabla catálogo {@code MOTIVO DEBITO} del resumen final.</li>
 * </ul>
 */
@Component
public class HominisPdfParser extends AbstractPdfDebitoParser {

    private static final String CODIGO_COBERTURA = "782";
    private static final String NOMBRE_COBERTURA = "MEDICINA PREPAGA HOMINIS S.A.";

    private static final float BASE_PAGE_WIDTH = 842.0f;
    private static final float ROW_Y_TOLERANCE = 3.0f;
    private static final float SPACE_GAP_FACTOR = 2.0f;

    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");

    // Detección segura por nombre de archivo (evita falsos positivos con facturas como "477 31-3782.pdf" o "443 31-782.pdf")
    private static final Pattern PATTERN_COBERTURA_HOMINIS = Pattern.compile(
            "(?i)(?:^|[a-z][-_\\s]+)782(?=$|[-_\\s.])"
    );
    private static final Pattern PATTERN_OTRA_COBERTURA_PREFIJO = Pattern.compile(
            "^\\s*(?!782\\b)\\d{3}\\s+\\d"
    );

    // Patrones de factura en nombre de archivo y encabezado PDF
    private static final Pattern PATTERN_FACTURA_NOMBRE_PREFIJO = Pattern.compile(
            "^\\s*(?:782|hominis)[-_ ]+(?:([A-Za-z])[-_ ]+)?(\\d{1,5})[-_ ]+(\\d{1,8})",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern PATTERN_FACTURA_NOMBRE_GENERICO = Pattern.compile(
            "(?:^|[^A-Za-z0-9])(?:([A-Za-z])[-_ ]+)?(\\d{1,5})[-](\\d{1,8})"
    );
    private static final Pattern PATTERN_NRO_HEADER = Pattern.compile(
            "(?i)N[°º]?\\s*de\\s*(?:Factura|Comprobante)?\\s*[:.]?\\s*(\\d{1,8})\\b"
    );

    // Patrones de contenido de filas
    private static final Pattern PATTERN_FECHA_FILA = Pattern.compile(
            "^(?:\\d{4}-\\d{2}-\\d{2}|\\d{2}/\\d{2}/\\d{4})$"
    );
    private static final Pattern PATTERN_NOTA = Pattern.compile("(?i)^Nota\\s*:\\s*(.*)$");
    private static final Pattern PATTERN_CODIGO_MOTIVO = Pattern.compile("^[A-Za-z0-9]{1,6}$");
    private static final Pattern PATTERN_MONTO_NUMERICO = Pattern.compile("^-?\\d+(?:[.,]\\d+)?$");

    private static final class PositionedChunk {
        final float x;
        final float endX;
        final float y;
        final String text;

        PositionedChunk(float x, float endX, float y, String text) {
            this.x = x;
            this.endX = endX;
            this.y = y;
            this.text = text;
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
            if (lower.contains("hominis") || PATTERN_COBERTURA_HOMINIS.matcher(lower).find()) {
                return true;
            }
            if (PATTERN_OTRA_COBERTURA_PREFIJO.matcher(lower).find()) {
                return false;
            }
        }

        if (pdfPage1TextProvider != null) {
            return esPdfHominisPorTexto(pdfPage1TextProvider.get());
        }
        return esPdfHominisPorContenido(contenido);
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

        detectarFacturaDesdeNombre(doc, nombreArchivo);

        byte[] allBytes = inputStream.readAllBytes();
        Map<String, String> catalogoMotivos = new HashMap<>();
        BigDecimal totalDebitadoExacto = BigDecimal.ZERO;
        BigDecimal totalDebitadoRedondeado = BigDecimal.ZERO;
        BigDecimal totalDebitadoResumen = null;
        int itemIndex = 1;
        boolean inSummarySection = false;

        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            int totalPages = pdDoc.getNumberOfPages();

            for (int page = 1; page <= totalPages; page++) {
                PDRectangle mediaBox = pdDoc.getPage(page - 1).getMediaBox();
                float pageWidth = mediaBox != null && mediaBox.getWidth() > 0 ? mediaBox.getWidth() : BASE_PAGE_WIDTH;
                float scale = pageWidth / BASE_PAGE_WIDTH;

                List<PositionedChunk> chunks = extractPositionedChunks(pdDoc, page);
                if (chunks.isEmpty()) {
                    continue;
                }

                List<List<PositionedChunk>> visualLines = groupIntoVisualLines(chunks, ROW_Y_TOLERANCE);
                DebitoItemExtraidoDTO currentItem = null;

                for (List<PositionedChunk> line : visualLines) {
                    String joined = joinChunks(line);
                    if (joined.isBlank()) {
                        continue;
                    }
                    String norm = normalizarMayusSinAcentos(joined);

                    // Fallback de número de factura desde el encabezado del documento (ej. "N° de 1956")
                    if (doc.getFacturaNumeroDetectado() == null && norm.contains("PROVEEDOR:") && norm.contains("LIQUIDACION:")) {
                        extraerNumeroFacturaDesdeEncabezado(doc, line, scale);
                    }

                    // Detectar ingreso a la sección final de resumen y catálogo de motivos
                    if (!inSummarySection && esInicioSeccionResumen(norm)) {
                        inSummarySection = true;
                        currentItem = null;
                    }

                    if (inSummarySection) {
                        BigDecimal resumenDeb = procesarLineaResumen(line, scale, catalogoMotivos);
                        if (resumenDeb != null) {
                            totalDebitadoResumen = resumenDeb;
                        }
                        continue;
                    }

                    // Omitir encabezados y pies repetidos en cada página de detalle
                    if (esEncabezadoOPieDetalle(norm)) {
                        continue;
                    }

                    // Sub-línea "Nota: ..." perteneciente al último ítem extraído
                    Matcher mNota = PATTERN_NOTA.matcher(joined);
                    if (mNota.matches()) {
                        if (currentItem != null) {
                            String notaTexto = limpiarEspacios(mNota.group(1));
                            if (!notaTexto.isEmpty()) {
                                adjuntarObservacion(currentItem, notaTexto);
                            }
                        }
                        continue;
                    }

                    // Verificar si la línea corresponde a una fila tabular de prestación (contiene fecha en la columna Fecha)
                    if (contieneFechaEnColumnaFecha(line, scale)) {
                        String[] cols = asignarColumnasFila(line, scale);

                        LocalDate fecha = parseLocalDate(cols[2]);
                        BigDecimal facturadoRaw = parseBigDecimal(cols[6]);
                        BigDecimal debitadoRaw = parseBigDecimal(cols[7]);
                        BigDecimal abonadoRaw = parseBigDecimal(cols[9]);

                        if (debitadoRaw.compareTo(BigDecimal.ZERO) <= 0) {
                            currentItem = null;
                            continue;
                        }

                        BigDecimal facturado = facturadoRaw.setScale(2, RoundingMode.HALF_UP);
                        BigDecimal debitado = debitadoRaw.setScale(2, RoundingMode.HALF_UP);
                        BigDecimal abonado = abonadoRaw.setScale(2, RoundingMode.HALF_UP);

                        String paciente = limpiarOpcional(cols[0]);
                        String socio = limpiarOpcional(cols[1]);
                        String codigo = limpiarOpcional(cols[3]);
                        String descripcion = limpiarOpcional(cols[4]);
                        String motivoCodigo = limpiarOpcional(cols[8]);

                        DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                        item.setNumeroFila(itemIndex++);
                        item.setPaciente(paciente);
                        item.setSocio(socio);
                        item.setFecha(fecha);
                        item.setCodigo(codigo);
                        item.setDescripcion(descripcion);
                        item.setFacturado(facturado);
                        item.setDebitado(debitado);
                        item.setAbonado(abonado);
                        item.setMotivoCodigo(motivoCodigo);

                        doc.getItems().add(item);
                        totalDebitadoExacto = totalDebitadoExacto.add(debitadoRaw);
                        totalDebitadoRedondeado = totalDebitadoRedondeado.add(debitado);
                        currentItem = item;
                        continue;
                    }

                    // Continuación multilínea defensiva de una Nota existente
                    if (currentItem != null
                            && currentItem.getObservaciones() != null
                            && !currentItem.getObservaciones().isBlank()
                            && line.get(0).x >= 30.0f * scale
                            && line.get(0).x < 160.0f * scale) {
                        adjuntarObservacion(currentItem, joined);
                    }
                }
            }
        }

        // Segunda pasada en memoria: enriquecer motivoTexto desde el catálogo MOTIVO DEBITO de la página resumen
        for (DebitoItemExtraidoDTO item : doc.getItems()) {
            String cod = item.getMotivoCodigo();
            String descCatalogo = null;
            if (cod != null && !cod.isBlank()) {
                descCatalogo = catalogoMotivos.get(cod.trim().toUpperCase(Locale.ROOT));
            }
            if (descCatalogo != null && !descCatalogo.isBlank()) {
                item.setMotivoTexto(descCatalogo);
            } else if (cod != null && !cod.isBlank()) {
                item.setMotivoTexto("Motivo " + cod.trim());
            } else {
                item.setMotivoTexto("Débito informado");
            }
        }

        BigDecimal totalFinal = totalDebitadoRedondeado.setScale(2, RoundingMode.HALF_UP);
        doc.setTotalDebitadoArchivo(totalFinal);

        if (totalDebitadoResumen != null) {
            BigDecimal diff = totalDebitadoExacto.subtract(totalDebitadoResumen).abs();
            log.info("[HominisPdfParser] '{}': {} ítems extraídos, total={}, sumaExacta={}, totalResumen={}, dif={}, motivosCatalogo={}",
                    nombreArchivo, doc.getItems().size(), totalFinal, totalDebitadoExacto, totalDebitadoResumen, diff, catalogoMotivos.size());
        } else {
            log.info("[HominisPdfParser] '{}': {} ítems extraídos, total={}, motivosCatalogo={}",
                    nombreArchivo, doc.getItems().size(), totalFinal, catalogoMotivos.size());
        }

        return doc;
    }

    private List<PositionedChunk> extractPositionedChunks(PDDocument pdDoc, int pageNumber) throws IOException {
        List<PositionedChunk> chunks = new ArrayList<>();
        PDFTextStripper stripper = new PDFTextStripper() {
            @Override
            protected void writeString(String text, List<TextPosition> textPositions) throws IOException {
                if (textPositions != null && !textPositions.isEmpty()) {
                    StringBuilder cur = new StringBuilder();
                    float startX = textPositions.get(0).getXDirAdj();
                    float startY = textPositions.get(0).getYDirAdj();
                    float endX = startX + textPositions.get(0).getWidthDirAdj();
                    TextPosition prev = null;

                    for (TextPosition tp : textPositions) {
                        if (prev != null) {
                            float gap = tp.getXDirAdj() - (prev.getXDirAdj() + prev.getWidthDirAdj());
                            float spaceW = Math.max(prev.getWidthOfSpace(), 2.5f);
                            if (gap > spaceW * SPACE_GAP_FACTOR || Math.abs(tp.getYDirAdj() - startY) > ROW_Y_TOLERANCE) {
                                String s = cur.toString().trim();
                                if (!s.isEmpty()) {
                                    chunks.add(new PositionedChunk(startX, endX, startY, s));
                                }
                                cur.setLength(0);
                                startX = tp.getXDirAdj();
                                startY = tp.getYDirAdj();
                            }
                        }
                        cur.append(tp.getUnicode());
                        endX = tp.getXDirAdj() + tp.getWidthDirAdj();
                        prev = tp;
                    }

                    String s = cur.toString().trim();
                    if (!s.isEmpty()) {
                        chunks.add(new PositionedChunk(startX, endX, startY, s));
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

    private List<List<PositionedChunk>> groupIntoVisualLines(List<PositionedChunk> chunks, float yTolerance) {
        List<PositionedChunk> sorted = new ArrayList<>(chunks);
        sorted.sort(Comparator.comparingDouble((PositionedChunk c) -> c.y).thenComparingDouble(c -> c.x));

        List<List<PositionedChunk>> lines = new ArrayList<>();
        for (PositionedChunk c : sorted) {
            if (lines.isEmpty() || Math.abs(c.y - lines.get(lines.size() - 1).get(0).y) > yTolerance) {
                List<PositionedChunk> newLine = new ArrayList<>();
                newLine.add(c);
                lines.add(newLine);
            } else {
                lines.get(lines.size() - 1).add(c);
            }
        }
        for (List<PositionedChunk> line : lines) {
            line.sort(Comparator.comparingDouble(c -> c.x));
        }
        return lines;
    }

    private boolean contieneFechaEnColumnaFecha(List<PositionedChunk> line, float scale) {
        float xMin = 220.0f * scale;
        float xMax = 295.0f * scale;
        for (PositionedChunk c : line) {
            if (c.x >= xMin && c.x <= xMax && PATTERN_FECHA_FILA.matcher(c.text.trim()).matches()) {
                return true;
            }
        }
        return false;
    }

    private String[] asignarColumnasFila(List<PositionedChunk> line, float scale) {
        StringBuilder[] builders = new StringBuilder[10];
        for (int i = 0; i < 10; i++) {
            builders[i] = new StringBuilder();
        }

        for (PositionedChunk c : line) {
            int col;
            if (c.x < 162.0f * scale) {
                col = 0; // Apellido y nombre
            } else if (c.x < 230.0f * scale) {
                col = 1; // N° de Afiliado
            } else if (c.x < 290.0f * scale) {
                col = 2; // Fecha
            } else if (c.x < 358.0f * scale) {
                col = 3; // Cód. Prest.
            } else if (c.x < 525.0f * scale) {
                col = 4; // Prestación
            } else if (c.endX <= 565.0f * scale) {
                col = 5; // Cant.
            } else if (c.endX <= 626.0f * scale) {
                col = 6; // Facturado
            } else if (c.endX <= 695.0f * scale) {
                col = 7; // Débito
            } else if (c.endX <= 740.0f * scale) {
                col = 8; // Motivo Debito
            } else {
                col = 9; // Reconocido
            }

            if (builders[col].length() > 0) {
                builders[col].append(' ');
            }
            builders[col].append(c.text);
        }

        String[] result = new String[10];
        for (int i = 0; i < 10; i++) {
            result[i] = limpiarEspacios(builders[i].toString());
        }
        return result;
    }

    private BigDecimal procesarLineaResumen(List<PositionedChunk> line, float scale, Map<String, String> catalogoMotivos) {
        // 1. Parte izquierda (x < 395): filas del catálogo MOTIVO DEBITO ("Código" | "Descripción")
        List<PositionedChunk> leftChunks = new ArrayList<>();
        List<PositionedChunk> rightChunks = new ArrayList<>();

        for (PositionedChunk c : line) {
            if (c.x < 395.0f * scale) {
                leftChunks.add(c);
            } else {
                rightChunks.add(c);
            }
        }

        if (!leftChunks.isEmpty()) {
            PositionedChunk first = leftChunks.get(0);
            String codCandidate = first.text.trim();
            String codNorm = normalizarMayusSinAcentos(codCandidate);
            if (first.x < 75.0f * scale
                    && PATTERN_CODIGO_MOTIVO.matcher(codCandidate).matches()
                    && !"CODIGO".equals(codNorm)) {
                StringBuilder desc = new StringBuilder();
                for (int i = 1; i < leftChunks.size(); i++) {
                    PositionedChunk dc = leftChunks.get(i);
                    if (dc.x >= 75.0f * scale) {
                        if (desc.length() > 0) {
                            desc.append(' ');
                        }
                        desc.append(dc.text);
                    }
                }
                String descClean = limpiarEspacios(desc.toString());
                if (!descClean.isEmpty()) {
                    catalogoMotivos.put(codCandidate.toUpperCase(Locale.ROOT), descClean);
                }
            }
        }

        // 2. Parte derecha (x >= 395): cuadro de totales ("Importe Debitado:" -> columna Total)
        if (!rightChunks.isEmpty()) {
            String rightNorm = normalizarMayusSinAcentos(joinChunks(rightChunks));
            if (rightNorm.contains("IMPORTE DEBITADO")) {
                for (int i = rightChunks.size() - 1; i >= 0; i--) {
                    String tok = rightChunks.get(i).text.trim();
                    if (PATTERN_MONTO_NUMERICO.matcher(tok).matches()) {
                        return parseBigDecimal(tok);
                    }
                }
            }
        }

        return null;
    }

    private void detectarFacturaDesdeNombre(DebitoDocumentoExtraidoDTO doc, String nombreArchivo) {
        if (nombreArchivo == null || nombreArchivo.isBlank()) {
            return;
        }
        String clean = nombreArchivo.trim();

        Matcher mPref = PATTERN_FACTURA_NOMBRE_PREFIJO.matcher(clean);
        if (mPref.find()) {
            String letra = mPref.group(1);
            doc.setFacturaLetraDetectada(letra != null && !letra.isBlank() ? letra.toUpperCase(Locale.ROOT) : "A");
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(mPref.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(mPref.group(3)));
            doc.setFacturaTipoDetectada("FAC");
            return;
        }

        Matcher mGen = PATTERN_FACTURA_NOMBRE_GENERICO.matcher(clean);
        if (mGen.find()) {
            String letra = mGen.group(1);
            doc.setFacturaLetraDetectada(letra != null && !letra.isBlank() ? letra.toUpperCase(Locale.ROOT) : "A");
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(mGen.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(mGen.group(3)));
            doc.setFacturaTipoDetectada("FAC");
        }
    }

    private void extraerNumeroFacturaDesdeEncabezado(DebitoDocumentoExtraidoDTO doc, List<PositionedChunk> line, float scale) {
        // En el encabezado Hominis: "Proveedor: 1865  CUIT: 30545849212  N° de  1956  N° de Liquidación: 126279 ..."
        // Primero probar patrón directo en la franja entre CUIT y Liquidación
        StringBuilder franja = new StringBuilder();
        for (PositionedChunk c : line) {
            if (c.x >= 270.0f * scale && c.x < 415.0f * scale) {
                if (franja.length() > 0) {
                    franja.append(' ');
                }
                franja.append(c.text);
            }
        }
        Matcher m = PATTERN_NRO_HEADER.matcher(franja.toString());
        if (m.find()) {
            try {
                doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(1)));
                if (doc.getFacturaLetraDetectada() == null) {
                    doc.setFacturaLetraDetectada("A");
                }
                if (doc.getFacturaTipoDetectada() == null) {
                    doc.setFacturaTipoDetectada("FAC");
                }
            } catch (NumberFormatException ignored) {
                // Ignorar si no es un entero válido
            }
        }
    }

    private boolean esInicioSeccionResumen(String norm) {
        return norm.equals("MOTIVO DEBITO")
                || norm.startsWith("OBSERVACIONES AL PRESTADOR")
                || norm.startsWith("IMPORTE FACTURADO:")
                || norm.startsWith("IMPORTE DEBITADO:")
                || norm.startsWith("TOTAL A LIQUIDAR:")
                || norm.startsWith("DEBITOS POR AREA:");
    }

    private boolean esEncabezadoOPieDetalle(String norm) {
        return norm.startsWith("DETALLE DE LIQUIDACION")
                || norm.startsWith("PRESTADOR:")
                || norm.startsWith("PROVEEDOR:")
                || norm.startsWith("APELLIDO Y NOMBRE")
                || (norm.contains("AFILIADO") && norm.contains("MOTIVO DEBITO"))
                || norm.startsWith("FECHA EMISION")
                || norm.startsWith("PAGINA:")
                || norm.startsWith("FIRMA RESPONSABLE");
    }

    private boolean esPdfHominisPorTexto(String page1Text) {
        if (page1Text == null || page1Text.isBlank()) {
            return false;
        }
        String norm = normalizarMayusSinAcentos(page1Text);
        if (norm.contains("HOMINIS")) {
            return true;
        }
        return norm.contains("DETALLE DE LIQUIDACION")
                && norm.contains("LIQUIDACION:")
                && norm.contains("APELLIDO Y NOMBRE")
                && norm.contains("MOTIVO DEBITO")
                && norm.contains("RECONOCIDO");
    }

    private boolean esPdfHominisPorContenido(byte[] contenido) {
        if (!esPdfPorContenido(contenido)) {
            return false;
        }
        try (PDDocument pdDoc = Loader.loadPDF(contenido)) {
            if (pdDoc.getNumberOfPages() < 1) {
                return false;
            }
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            stripper.setStartPage(1);
            stripper.setEndPage(1);
            return esPdfHominisPorTexto(stripper.getText(pdDoc));
        } catch (Exception e) {
            log.debug("[HominisPdfParser] Error inspeccionando contenido PDF en soporta(): {}", e.getMessage());
            return false;
        }
    }

    private static boolean esPdfPorContenido(byte[] contenido) {
        if (contenido == null || contenido.length < 5) {
            return false;
        }
        String header = new String(contenido, 0, Math.min(contenido.length, 16), StandardCharsets.ISO_8859_1);
        return header.contains("%PDF-");
    }

    private static void adjuntarObservacion(DebitoItemExtraidoDTO item, String texto) {
        String limpio = limpiarEspacios(texto);
        if (limpio.isEmpty()) {
            return;
        }
        if (item.getObservaciones() == null || item.getObservaciones().isBlank()) {
            item.setObservaciones(limpio);
        } else {
            item.setObservaciones(item.getObservaciones() + " " + limpio);
        }
    }

    private static String joinChunks(List<PositionedChunk> chunks) {
        StringBuilder sb = new StringBuilder();
        for (PositionedChunk c : chunks) {
            if (c.text != null && !c.text.isBlank()) {
                if (sb.length() > 0) {
                    sb.append(' ');
                }
                sb.append(c.text.trim());
            }
        }
        return sb.toString();
    }

    private static String limpiarOpcional(String val) {
        String s = limpiarEspacios(val);
        return s.isEmpty() ? null : s;
    }

    private static String limpiarEspacios(String val) {
        if (val == null) {
            return "";
        }
        return PATTERN_MULTI_SPACE.matcher(val.trim()).replaceAll(" ");
    }

    private static String normalizarMayusSinAcentos(String s) {
        if (s == null) {
            return "";
        }
        String nfd = Normalizer.normalize(s, Normalizer.Form.NFD);
        return PATTERN_DIACRITICS.matcher(nfd).replaceAll("").toUpperCase(Locale.ROOT).trim();
    }
}
