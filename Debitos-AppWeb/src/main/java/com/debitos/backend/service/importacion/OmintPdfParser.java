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
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser para documentos de liquidación/débitos en formato PDF de OMINT (Cobertura 750).
 * Soporta archivos nombrados con "750" o "omint" (ej. "750 30-2235.pdf").
 * Emplea extracción posicional por coordenadas para reconstruir columnas de forma precisa
 * ante saltos de línea de texto descriptivo y motivos de auditoría médica.
 */
@Component
public class OmintPdfParser implements DebitoFileParser {

    private static final Logger log = LoggerFactory.getLogger(OmintPdfParser.class);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private static final Pattern PATTERN_COMPROBANTE = Pattern.compile("(?i)Comprobante\\s*:\\s*([A-Za-z]+)\\s*-\\s*(\\d{4})(\\d{8})");
    private static final Pattern PATTERN_NOMBRE_FACTURA = Pattern.compile("(?i)(?:750|omint)[-_ ]+(\\d{1,5})[-_ ]+(\\d{1,8})");
    private static final Pattern PATTERN_FECHA = Pattern.compile("^\\d{2}/\\d{2}/\\d{4}$");
    private static final Pattern PATTERN_SOCIO = Pattern.compile("(\\d{6,12}/\\d{1,2})\\s+(.+)");
    private static final Pattern PATTERN_PRESTACION = Pattern.compile("(\\d{2}\\.\\d{2}\\.\\d{2}[A-Za-z0-9]*)-(.*)");
    private static final Pattern PATTERN_MOTIVO = Pattern.compile("\\|([^|]+)\\|(.*)");
    private static final Pattern PATTERN_PIE_PAGINA = Pattern.compile(
            "(?i)(Impreso\\s+el\\s*:|Pagina\\s+Nro\\.?|Sub\\s*Total\\s*:|Totales\\s+del\\s+Proceso|No\\s+Incluye\\s+IVA|CAFT\\s*:|Sistema\\s+Cerrado|Detalle\\s+de\\s+Ajustes|(?:^|\\s)(?:Exento|Gravado)\\s*:)"
    );

    private static class TextChunk {
        final float x;
        final float y;
        final String text;

        TextChunk(float x, float y, String text) {
            this.x = x;
            this.y = y;
            this.text = text;
        }
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase();
        if (lower.endsWith(".pdf") && (lower.contains("750") || lower.contains("omint"))) {
            return true;
        }

        // Si es PDF y el contenido contiene firmas típicas de OMINT
        if (lower.endsWith(".pdf") && contenido != null && contenido.length > 50) {
            try {
                String headerStr = new String(contenido, 0, Math.min(contenido.length, 3000));
                if (headerStr.contains("OMINT") || headerStr.contains("00308X")) {
                    return true;
                }
            } catch (Exception ignored) {}
        }

        return false;
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setCodigoCoberturaDetectada("750");
        doc.setNombreCoberturaDetectada("OMINT S.A. DE SERVICIOS");

        byte[] allBytes = inputStream.readAllBytes();
        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            int totalPages = pdDoc.getNumberOfPages();
            log.info("[OmintPdfParser] Procesando PDF OMINT de {} páginas: {}", totalPages, nombreArchivo);

            // Intentar extraer comprobante desde el texto de la primera página
            PDFTextStripper firstPageStripper = new PDFTextStripper();
            firstPageStripper.setStartPage(1);
            firstPageStripper.setEndPage(1);
            String firstPageText = firstPageStripper.getText(pdDoc);

            Matcher compMatcher = PATTERN_COMPROBANTE.matcher(firstPageText);
            if (compMatcher.find()) {
                doc.setFacturaTipoDetectada(compMatcher.group(1).trim().toUpperCase());
                doc.setFacturaPtoVtaDetectado(Integer.parseInt(compMatcher.group(2)));
                doc.setFacturaNumeroDetectado(Integer.parseInt(compMatcher.group(3)));
                // OMINT imprime "EH - 003000002235" sin letra fiscal (la factura puede ser FCE A, FAC B, etc.)
                doc.setFacturaLetraDetectada(null);
            } else {
                parsearFacturaDesdeNombre(doc, nombreArchivo);
            }

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            for (int p = 1; p <= totalPages; p++) {
                List<TextChunk> chunks = new ArrayList<>();
                PDFTextStripper stripper = new PDFTextStripper() {
                    @Override
                    protected void writeString(String text, List<TextPosition> textPositions) throws IOException {
                        if (!textPositions.isEmpty()) {
                            TextPosition first = textPositions.get(0);
                            chunks.add(new TextChunk(first.getXDirAdj(), first.getYDirAdj(), text.trim()));
                        }
                        super.writeString(text, textPositions);
                    }
                };
                stripper.setStartPage(p);
                stripper.setEndPage(p);
                stripper.getText(pdDoc);

                // Detectar inicios de fila por fecha en columna 1 (X < 50)
                List<Float> rowYPositions = new ArrayList<>();
                for (TextChunk tc : chunks) {
                    if (tc.x < 50 && PATTERN_FECHA.matcher(tc.text).matches()) {
                        rowYPositions.add(tc.y);
                    }
                }

                if (rowYPositions.isEmpty()) {
                    continue; // Página sin renglones tabulares (ej. páginas pares de impresión dúplex)
                }

                for (int r = 0; r < rowYPositions.size(); r++) {
                    float yStart = rowYPositions.get(r);
                    float yEnd = (r + 1 < rowYPositions.size()) ? rowYPositions.get(r + 1) : yStart + 250;
                    // Detectar límite vertical de pie de página o subtotal inmediatamente debajo del renglón
                    for (TextChunk tc : chunks) {
                        if (tc.y > yStart + 2 && tc.y < yEnd && PATTERN_PIE_PAGINA.matcher(tc.text).find()) {
                            yEnd = tc.y;
                        }
                    }

                    // Recolectar y ordenar los fragmentos del renglón en orden de lectura (Y ascendente, X ascendente)
                    List<TextChunk> rowChunks = new ArrayList<>();
                    for (TextChunk tc : chunks) {
                        if (tc.y >= yStart - 2 && tc.y < yEnd - 2 && !PATTERN_PIE_PAGINA.matcher(tc.text).find()) {
                            rowChunks.add(tc);
                        }
                    }
                    rowChunks.sort((a, b) -> {
                        int cmpY = Integer.compare(Math.round(a.y * 2f), Math.round(b.y * 2f));
                        return cmpY != 0 ? cmpY : Float.compare(a.x, b.x);
                    });

                    LocalDate fecha = null;
                    StringBuilder socioSb = new StringBuilder();
                    StringBuilder prestacionSb = new StringBuilder();
                    StringBuilder motivoSb = new StringBuilder();
                    BigDecimal facturado = BigDecimal.ZERO;
                    BigDecimal liquidado = BigDecimal.ZERO;
                    BigDecimal ajustado = BigDecimal.ZERO;

                    for (TextChunk tc : rowChunks) {
                        if (tc.x < 50 && PATTERN_FECHA.matcher(tc.text).matches()) {
                            try {
                                fecha = LocalDate.parse(tc.text, DATE_FMT);
                            } catch (Exception ignored) {}
                        } else if (tc.x >= 50 && tc.x < 230) {
                            socioSb.append(" ").append(tc.text);
                        } else if (tc.x >= 240 && tc.x < 445) {
                            prestacionSb.append(" ").append(tc.text);
                        } else if (tc.x >= 495 && tc.x < 560) {
                            try {
                                facturado = new BigDecimal(tc.text.replace(",", ""));
                            } catch (Exception ignored) {}
                        } else if (tc.x >= 560 && tc.x < 620) {
                            try {
                                liquidado = new BigDecimal(tc.text.replace(",", ""));
                            } catch (Exception ignored) {}
                        } else if (tc.x >= 620 && tc.x < 675) {
                            try {
                                ajustado = new BigDecimal(tc.text.replace(",", ""));
                            } catch (Exception ignored) {}
                        } else if (tc.x >= 675) {
                            motivoSb.append(" ").append(tc.text);
                        }
                    }

                    // En OMINT, los débitos se indican como importes ajustados negativos
                    if (ajustado.compareTo(BigDecimal.ZERO) < 0) {
                        DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                        item.setNumeroFila(itemIndex++);
                        item.setFecha(fecha);

                        // Parsear socio y paciente
                        String socioFull = socioSb.toString().trim();
                        Matcher sm = PATTERN_SOCIO.matcher(socioFull);
                        if (sm.find()) {
                            item.setSocio(sm.group(1));
                            String pac = sm.group(2).trim();
                            // Limpiar posible letra de plan residual (1 o 2 caracteres aislados al final)
                            pac = pac.replaceAll("(?i)\\s+[A-Z0-9]{1,2}$", "").trim();
                            item.setPaciente(pac);
                        } else {
                            item.setSocio(socioFull);
                            item.setPaciente(socioFull);
                        }

                        // Parsear código de práctica y descripción
                        String prestFull = prestacionSb.toString().trim();
                        Matcher pm = PATTERN_PRESTACION.matcher(prestFull);
                        if (pm.find()) {
                            item.setCodigo(pm.group(1).trim());
                            item.setDescripcion(pm.group(2).trim());
                        } else {
                            item.setDescripcion(prestFull);
                        }

                        item.setFacturado(facturado);
                        item.setAbonado(liquidado);
                        BigDecimal debito = ajustado.abs();
                        item.setDebitado(debito);

                        // Parsear condición de IVA y motivo / comentario textual del débito
                        String motFull = motivoSb.toString().replaceAll("\\s+", " ").trim();
                        Matcher mm = PATTERN_MOTIVO.matcher(motFull);
                        String motivoTexto;
                        if (mm.find()) {
                            item.setMotivoCodigo(mm.group(1).trim());
                            motivoTexto = mm.group(2).trim();
                        } else {
                            motivoTexto = motFull;
                        }
                        if (!motivoTexto.isEmpty()) {
                            item.setMotivoTexto(motivoTexto);
                            item.setObservaciones(motivoTexto);
                        }

                        doc.getItems().add(item);
                        totalDebitado = totalDebitado.add(debito);
                    }
                }
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
            log.info("[OmintPdfParser] Procesamiento finalizado. Ítems debitados: {}, Total debitado: ${}",
                    doc.getItems().size(), totalDebitado);
        }

        return doc;
    }

    private void parsearFacturaDesdeNombre(DebitoDocumentoExtraidoDTO doc, String nombre) {
        if (nombre == null) return;
        Matcher m = PATTERN_NOMBRE_FACTURA.matcher(nombre);
        if (m.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(1)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaLetraDetectada(null);
            doc.setFacturaTipoDetectada("EH");
            return;
        }

        // Fallback genérico a dos grupos numéricos
        Pattern p = Pattern.compile("(\\d{1,5})[-_ ]+(\\d{1,8})");
        Matcher m2 = p.matcher(nombre);
        if (m2.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m2.group(1)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m2.group(2)));
            doc.setFacturaLetraDetectada(null);
            doc.setFacturaTipoDetectada("FAC");
        }
    }
}
