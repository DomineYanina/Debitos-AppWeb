package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractDebitoParser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser para archivos de spool de texto (.txt) emitidos por MEDICUS (Cobertura 461).
 * Soporta codificaciones UTF-16LE, UTF-8 e ISO-8859-1.
 * Extrae comprobantes (facturas o notas de débito) y prestaciones no autorizadas.
 */
@Component
public class MedicusSpoolTextParser extends AbstractDebitoParser {

    private static final Logger log = LoggerFactory.getLogger(MedicusSpoolTextParser.class);

    private static final Pattern PATTERN_COMPROBANTE = Pattern.compile(
            "COMPROBANTE:\\s*([A-Za-z0-9/()\\s]+?)\\s+([A-Za-z])[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})"
    );

    private static final Pattern PATTERN_AJUSTE_SUBTOTAL = Pattern.compile(
            "Ajuste:[\\s\\S]*?\\(\\s*([\\d,\\.]+)\\s*\\)"
    );

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        return soporta(nombreArchivo, contenido, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase().trim();
        if (!lower.endsWith(".txt")) return false;

        if ("461".equals(codigoCoberturaHint)) return true;
        if (lower.contains("461") || lower.contains("medicus")) return true;

        if (contenido != null && contenido.length > 50) {
            String s = decodePreview(contenido);
            if (s.contains("Reporte de Liquidacion") || s.contains("S00108") || s.contains("CLINICA MODELO MORON")) {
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
        doc.setCodigoCoberturaDetectada("461");
        doc.setNombreCoberturaDetectada("MEDICUS");

        byte[] allBytes = inputStream.readAllBytes();
        String text = decodeText(allBytes);

        // 1. Detectar comprobante
        Matcher compM = PATTERN_COMPROBANTE.matcher(text);
        if (compM.find()) {
            String tipoStr = compM.group(1).toUpperCase();
            String letra = compM.group(2).toUpperCase();
            int ptoVta = Integer.parseInt(compM.group(3));
            int numero = Integer.parseInt(compM.group(4));

            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(ptoVta);
            doc.setFacturaNumeroDetectado(numero);

            if (tipoStr.contains("DEBITO") || tipoStr.contains("N/DEBITO")) {
                doc.setFacturaTipoDetectada("NDE");
            } else if (tipoStr.contains("CREDITO") || tipoStr.contains("N/CREDITO")) {
                doc.setFacturaTipoDetectada("NCE");
            } else {
                doc.setFacturaTipoDetectada("FAC");
            }
        } else {
            parsearFacturaDesdeNombre(doc, nombreArchivo);
        }

        // Buscar subtotal de ajuste si existe
        BigDecimal importeAjuste = null;
        Matcher ajM = PATTERN_AJUSTE_SUBTOTAL.matcher(text);
        if (ajM.find()) {
            importeAjuste = parseBigDecimal(ajM.group(1));
        }

        List<DebitoItemExtraidoDTO> items = new ArrayList<>();
        BigDecimal totalDebitado = BigDecimal.ZERO;
        int itemIndex = 1;

        String[] lines = text.split("\r?\n");
        boolean enNoAutorizadas = false;

        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();

            if (line.contains("PRESTACIONES NO AUTORIZADAS")) {
                enNoAutorizadas = true;
                continue;
            }
            if (line.contains("Controles de Auditoria") || line.contains("Totales por Descuentos") || line.contains("Prestaciones Facturadas No Transform")) {
                enNoAutorizadas = false;
                continue;
            }

            if (!enNoAutorizadas) continue;

            // Fila de prestación no autorizada: inicia con fecha dd/MM/yyyy
            // Ej: 24/02/2026           17102424000   BRIZUELA, MATIAS F 3001          AJUSTES        A        1                  / N                      ***********
            if (line.matches("^\\d{2}/\\d{2}/\\d{4}\\s+.*")) {
                try {
                    String[] tokens = line.split("\\s+");
                    LocalDate fecha = parseLocalDate(tokens[0]);
                    String afiliado = tokens.length > 1 ? tokens[1] : null;

                    // El último token suele ser el importe o ***********
                    String ultimoToken = tokens[tokens.length - 1];
                    BigDecimal debito = null;
                    if (!ultimoToken.contains("*")) {
                        debito = parseBigDecimal(ultimoToken);
                    } else if (importeAjuste != null) {
                        debito = importeAjuste;
                    }

                    // Encontrar código de prestación (3001 o similar)
                    String codigo = null;
                    String paciente = null;
                    for (int t = 2; t < tokens.length; t++) {
                        if (tokens[t].matches("^\\d{4,10}$")) {
                            codigo = tokens[t];
                            // Paciente es lo que está entre afiliado y código
                            StringBuilder pacSb = new StringBuilder();
                            for (int p = 2; p < t; p++) {
                                if (pacSb.length() > 0) pacSb.append(" ");
                                pacSb.append(tokens[p]);
                            }
                            paciente = pacSb.toString().replace(",", " ").trim();
                            break;
                        }
                    }

                    // Motivo de rechazo: línea siguiente
                    String motivo = "Prestación no autorizada Medicus";
                    if (i + 1 < lines.length) {
                        String nextLine = lines[i + 1].trim();
                        if (!nextLine.matches("^\\d{2}/\\d{2}/\\d{4}.*") && !nextLine.startsWith("Cantidad") && !nextLine.startsWith("-")) {
                            motivo = nextLine;
                        }
                    }

                    if (debito == null) {
                        debito = BigDecimal.ZERO;
                    }

                    DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                    item.setNumeroFila(itemIndex++);
                    item.setFecha(fecha);
                    item.setSocio(afiliado);
                    item.setPaciente(paciente != null && !paciente.isBlank() ? paciente : null);
                    item.setCodigo(codigo != null ? codigo : "DEBITO");
                    item.setDebitado(debito);
                    item.setMotivoTexto(motivo);
                    items.add(item);
                    totalDebitado = totalDebitado.add(debito);

                } catch (Exception e) {
                    log.warn("Error leyendo fila de debito Medicus TXT: '{}': {}", line, e.getMessage());
                }
            }
        }

        doc.setItems(items);
        doc.setTotalDebitadoArchivo(totalDebitado);
        log.info("MedicusSpoolTextParser procesado: {} items, total debitado: {}", items.size(), totalDebitado);
        return doc;
    }

    private String decodePreview(byte[] bytes) {
        if (bytes == null || bytes.length == 0) return "";
        try {
            if (bytes.length >= 2 && bytes[0] == (byte) 0xFF && bytes[1] == (byte) 0xFE) {
                return new String(bytes, 0, Math.min(bytes.length, 2000), StandardCharsets.UTF_16LE);
            }
            if (bytes.length >= 2 && bytes[0] == (byte) 0xFE && bytes[1] == (byte) 0xFF) {
                return new String(bytes, 0, Math.min(bytes.length, 2000), StandardCharsets.UTF_16BE);
            }
            return new String(bytes, 0, Math.min(bytes.length, 1000), StandardCharsets.ISO_8859_1);
        } catch (Exception e) {
            return "";
        }
    }

    private String decodeText(byte[] bytes) {
        if (bytes == null || bytes.length == 0) return "";
        if (bytes.length >= 2 && bytes[0] == (byte) 0xFF && bytes[1] == (byte) 0xFE) {
            return new String(bytes, StandardCharsets.UTF_16LE);
        }
        if (bytes.length >= 2 && bytes[0] == (byte) 0xFE && bytes[1] == (byte) 0xFF) {
            return new String(bytes, StandardCharsets.UTF_16BE);
        }
        // Fallback UTF-8 / ISO-8859-1
        try {
            return new String(bytes, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return new String(bytes, StandardCharsets.ISO_8859_1);
        }
    }
}
