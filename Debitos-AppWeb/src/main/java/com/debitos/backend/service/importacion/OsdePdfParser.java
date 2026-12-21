package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.temporal.ChronoField;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser especializado para procesar resúmenes y liquidaciones de débitos de OSDE (Código 443) en formato PDF.
 * Procesa reportes oficiales ("Detalle Liquidación - Resumen") emitidos por OSDE.
 * Soporta documentos de gran volumen (cientos o miles de páginas) mediante extracción posicional fila por fila
 * (coordenadas X/Y), manejando códigos numéricos y alfanuméricos, diferencias negativas con espacios ("- 0.01"),
 * motivos con o sin código numérico y saltos de página entre la línea principal y la sub-línea del afiliado.
 */
@Component
public class OsdePdfParser implements DebitoFileParser {

    private static final Logger log = LoggerFactory.getLogger(OsdePdfParser.class);

    private static final Pattern PATTERN_443 = Pattern.compile("(?:^|\\D)443(?:\\D|$)");
    private static final Pattern FACTURA_NAME_PATTERN = Pattern.compile("(?:^|\\D)(\\d{1,5})[-_](\\d{1,8})(?:\\D|$)");
    private static final Pattern ROW_START_PATTERN = Pattern.compile(
        "^(\\d{6,12})\\s+(\\d{8,14})\\s+(\\d{2}/\\d{2}/\\d{2,4})\\s+(.+)$"
    );
    private static final Pattern AMOUNTS_TAIL_PATTERN = Pattern.compile(
        "\\s+(\\d+)\\s+(-?\\s*[\\d,]+\\.\\d{2})\\s+(-?\\s*[\\d,]+\\.\\d{2})\\s+(-?\\s*[\\d,]+\\.\\d{2})(?:\\s+(-?\\s*[\\d,]+\\.\\d{2}))?(?:\\s+([\\dA-Za-z-]+))?\\s*$"
    );
    private static final Pattern PRESTACION_CODE_PATTERN = Pattern.compile("^([^-]+?)\\s*-\\s*([^-]*?)\\s*-");
    private static final Pattern ESTADO_TAIL_PATTERN = Pattern.compile(
        "(NO\\s+VERIFICAD[O]?|RECHAZADO|DEBITADO|APROBADO|OBSERVADO|PARCIAL)\\s*$",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern MOTIVO_COD_PATTERN = Pattern.compile("^(\\d{2,4})\\s*-\\s*(.+)");
    private static final Pattern WHITESPACE_PATTERN = Pattern.compile("\\s+");

    private static final float DEFAULT_DESC_COL_X = 235.0f;
    private static final float Y_TOLERANCE = 3.0f;

    private static final DateTimeFormatter DATE_FMT_YY = new DateTimeFormatterBuilder()
        .appendPattern("dd/MM/")
        .appendValueReduced(ChronoField.YEAR_OF_ERA, 2, 2, 2000)
        .toFormatter();

    private static final DateTimeFormatter DATE_FMT_YYYY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private static final class VisualRow {
        float y;
        final StringBuilder full = new StringBuilder();
        final StringBuilder left = new StringBuilder();
        final StringBuilder right = new StringBuilder();
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        if (nombreArchivo == null && contenido == null) return false;

        String lower = nombreArchivo != null ? nombreArchivo.toLowerCase().trim() : "";
        boolean esPdf = lower.endsWith(".pdf");
        boolean coincideNombre = PATTERN_443.matcher(lower).find() || lower.contains("osde");

        if (esPdf && coincideNombre) {
            return true;
        }

        // Inspección de contenido si no tiene nombre o extensión clara
        if (contenido != null && contenido.length > 50) {
            String header = new String(contenido, 0, Math.min(contenido.length, 512), StandardCharsets.ISO_8859_1);
            if (header.startsWith("%PDF-") && coincideNombre) {
                return true;
            }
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
        doc.setCodigoCoberturaDetectada("443");
        doc.setNombreCoberturaDetectada("OSDE");

        detectarFacturaDesdeNombre(doc, nombreArchivo);

        byte[] allBytes = inputStream.readAllBytes();
        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            int totalPages = pdDoc.getNumberOfPages();
            log.info("[OsdePdfParser] Procesando PDF de {} páginas: {}", totalPages, nombreArchivo);

            List<VisualRow> pageRows = new ArrayList<>(64);
            float[] descColXHolder = new float[]{DEFAULT_DESC_COL_X};

            PDFTextStripper stripper = new PDFTextStripper() {
                @Override
                protected void writeString(String text, List<TextPosition> textPositions) throws IOException {
                    if (textPositions == null || textPositions.isEmpty()) {
                        return;
                    }
                    // Detectar dinámicamente la coordenada X de la columna Prestación/Medicamento
                    if (text.contains("Prestaci") && text.contains("Medicamento")) {
                        float headerX = textPositions.get(0).getXDirAdj();
                        if (headerX > 150.0f && headerX < 350.0f) {
                            descColXHolder[0] = headerX - 3.5f;
                        }
                    }

                    float y = textPositions.get(0).getYDirAdj();
                    VisualRow target = null;
                    for (int i = pageRows.size() - 1; i >= Math.max(0, pageRows.size() - 8); i--) {
                        if (Math.abs(pageRows.get(i).y - y) <= Y_TOLERANCE) {
                            target = pageRows.get(i);
                            break;
                        }
                    }
                    if (target == null) {
                        target = new VisualRow();
                        target.y = y;
                        pageRows.add(target);
                    }

                    if (target.full.length() > 0) {
                        target.full.append(' ');
                    }
                    target.full.append(text);

                    float splitX = descColXHolder[0];
                    StringBuilder sbLeft = new StringBuilder();
                    StringBuilder sbRight = new StringBuilder();
                    for (TextPosition tp : textPositions) {
                        if (tp.getXDirAdj() < splitX) {
                            sbLeft.append(tp.getUnicode());
                        } else {
                            sbRight.append(tp.getUnicode());
                        }
                    }
                    String l = sbLeft.toString().trim();
                    String r = sbRight.toString().trim();
                    if (!l.isEmpty()) {
                        if (target.left.length() > 0) target.left.append(' ');
                        target.left.append(l);
                    }
                    if (!r.isEmpty()) {
                        if (target.right.length() > 0) target.right.append(' ');
                        target.right.append(r);
                    }
                }
            };
            stripper.setSortByPosition(true);

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int nroFilaGlobal = 1;
            DebitoItemExtraidoDTO currentItem = null;
            String currentEstado = null;
            int subLineIndex = 0;

            for (int p = 1; p <= totalPages; p++) {
                pageRows.clear();
                stripper.setStartPage(p);
                stripper.setEndPage(p);
                stripper.getText(pdDoc);

                if (pageRows.isEmpty()) continue;
                pageRows.sort(Comparator.comparingDouble(r -> r.y));

                boolean inTable = false;
                for (VisualRow row : pageRows) {
                    String line = WHITESPACE_PATTERN.matcher(row.full.toString().trim()).replaceAll(" ");
                    if (line.isEmpty()) continue;

                    if (line.startsWith("ID Osde Afiliado")) {
                        inTable = true;
                        continue;
                    }
                    if (!inTable) {
                        continue;
                    }
                    if (line.startsWith("Subtotal Efector:") || line.startsWith("Total Prestador:")) {
                        inTable = false;
                        continue;
                    }

                    Matcher rowMatcher = ROW_START_PATTERN.matcher(line);
                    if (rowMatcher.matches()) {
                        String rest = rowMatcher.group(4);
                        Matcher amtMatcher = AMOUNTS_TAIL_PATTERN.matcher(rest);
                        if (amtMatcher.find()) {
                            String afiliado = rowMatcher.group(2);
                            String fechaStr = rowMatcher.group(3);
                            String beforeAmt = rest.substring(0, amtMatcher.start()).trim();

                            BigDecimal facturado = parsearMonto(amtMatcher.group(2));
                            BigDecimal liquidado = parsearMonto(amtMatcher.group(3));
                            BigDecimal diferencia = parsearMonto(amtMatcher.group(4));

                            String estado = extraerEstado(beforeAmt);

                            BigDecimal debitado = BigDecimal.ZERO;
                            if (diferencia.compareTo(BigDecimal.ZERO) > 0) {
                                debitado = diferencia;
                            } else if (facturado.compareTo(BigDecimal.ZERO) > 0
                                    && liquidado.compareTo(BigDecimal.ZERO) >= 0
                                    && facturado.compareTo(liquidado) > 0) {
                                debitado = facturado.subtract(liquidado);
                            } else if ((estado.equalsIgnoreCase("RECHAZADO")
                                    || estado.equalsIgnoreCase("DEBITADO")
                                    || estado.toUpperCase().startsWith("NO VERIFICAD"))
                                    && liquidado.compareTo(BigDecimal.ZERO) == 0) {
                                debitado = facturado;
                            }

                            DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                            item.setNumeroFila(nroFilaGlobal++);
                            item.setSocio(afiliado);
                            item.setFecha(parsearFecha(fechaStr));
                            extraerCodigosPrestacion(item, beforeAmt);
                            item.setFacturado(facturado);
                            item.setAbonado(liquidado);
                            item.setDebitado(debitado);

                            if (!estado.equalsIgnoreCase("APROBADO") && !estado.isBlank()) {
                                item.setMotivoTexto(estado);
                            }

                            doc.getItems().add(item);
                            if (debitado.compareTo(BigDecimal.ZERO) > 0) {
                                totalDebitado = totalDebitado.add(debitado);
                            }

                            currentItem = item;
                            currentEstado = estado;
                            subLineIndex = 0;
                            continue;
                        }
                    }

                    // Sub-líneas asociadas al último ítem (incluso si saltaron a la página siguiente)
                    if (currentItem != null) {
                        subLineIndex++;
                        String left = WHITESPACE_PATTERN.matcher(row.left.toString().trim()).replaceAll(" ");
                        String right = WHITESPACE_PATTERN.matcher(row.right.toString().trim()).replaceAll(" ");

                        if (subLineIndex == 1) {
                            if (!left.isEmpty()) {
                                currentItem.setPaciente(left);
                            }
                            if (!right.isEmpty()) {
                                currentItem.setDescripcion(right);
                            }
                        } else {
                            // Línea de motivo de rechazo / no verificado
                            String motivoLine = line;
                            Matcher mm = MOTIVO_COD_PATTERN.matcher(motivoLine);
                            if (subLineIndex == 2) {
                                if (mm.find()) {
                                    currentItem.setMotivoCodigo(mm.group(1));
                                    currentItem.setMotivoTexto(mm.group(2).trim());
                                } else {
                                    currentItem.setMotivoTexto(motivoLine);
                                }
                            } else if (currentItem.getMotivoTexto() != null && !currentItem.getMotivoTexto().equals(currentEstado)) {
                                currentItem.setMotivoTexto(currentItem.getMotivoTexto() + " " + motivoLine);
                            } else {
                                currentItem.setMotivoTexto(motivoLine);
                            }
                        }
                    }
                }

                if (p % 200 == 0 || p == totalPages) {
                    log.info("[OsdePdfParser] Progreso: {}/{} páginas procesadas ({} ítems acumulados)",
                        p, totalPages, doc.getItems().size());
                }
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
            log.info("[OsdePdfParser] Procesamiento finalizado para '{}': {} ítems extraídos, total debitado: ${}",
                nombreArchivo, doc.getItems().size(), totalDebitado);
        }

        return doc;
    }

    private String extraerEstado(String beforeAmt) {
        Matcher m = ESTADO_TAIL_PATTERN.matcher(beforeAmt);
        if (m.find()) {
            return WHITESPACE_PATTERN.matcher(m.group(1).trim().toUpperCase()).replaceAll(" ");
        }
        return "APROBADO";
    }

    private void extraerCodigosPrestacion(DebitoItemExtraidoDTO item, String beforeAmt) {
        Matcher pm = PRESTACION_CODE_PATTERN.matcher(beforeAmt);
        if (pm.find()) {
            String cod1 = pm.group(1).trim();
            String cod2 = pm.group(2).trim();
            if (!cod1.isEmpty()) {
                item.setCodigo(cod1);
                if (!cod2.isEmpty() && !cod2.equalsIgnoreCase(cod1)) {
                    item.setCodigoPrestador(cod2);
                }
            } else if (!cod2.isEmpty()) {
                item.setCodigo(cod2);
            }
        }
    }

    private void detectarFacturaDesdeNombre(DebitoDocumentoExtraidoDTO doc, String nombreArchivo) {
        if (nombreArchivo == null) return;
        Matcher m = FACTURA_NAME_PATTERN.matcher(nombreArchivo);
        if (m.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(1)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(2)));
            if (doc.getFacturaTipoDetectada() == null) {
                doc.setFacturaTipoDetectada("FAC");
            }
            if (doc.getFacturaLetraDetectada() == null) {
                doc.setFacturaLetraDetectada("A");
            }
            log.info("[OsdePdfParser] Factura detectada desde nombre: Tipo={}, Letra={}, PtoVta={}, Numero={}",
                doc.getFacturaTipoDetectada(), doc.getFacturaLetraDetectada(), doc.getFacturaPtoVtaDetectado(), doc.getFacturaNumeroDetectado());
        }
    }

    private BigDecimal parsearMonto(String raw) {
        if (raw == null || raw.isBlank()) return BigDecimal.ZERO;
        try {
            // Remueve comas de miles y espacios: "2,936.36" -> "2936.36", "- 0.01" -> "-0.01"
            String s = raw.trim().replace(",", "").replace(" ", "").replace("$", "");
            if (s.startsWith(".")) {
                s = "0" + s;
            } else if (s.startsWith("-.")) {
                s = "-0." + s.substring(2);
            }
            return new BigDecimal(s);
        } catch (Exception e) {
            return BigDecimal.ZERO;
        }
    }

    private LocalDate parsearFecha(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String s = raw.trim();
        try {
            if (s.length() == 8 && s.contains("/")) {
                // dd/MM/yy (ej: 14/08/26)
                return LocalDate.parse(s, DATE_FMT_YY);
            } else if (s.length() == 10 && s.contains("/")) {
                // dd/MM/yyyy
                return LocalDate.parse(s, DATE_FMT_YYYY);
            }
        } catch (Exception ignored) {}
        return null;
    }
}
