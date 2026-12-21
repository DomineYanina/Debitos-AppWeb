package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractPdfDebitoParser;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser para liquidaciones y resúmenes de débito en PDF de MEDIFÉ (Cobertura 573).
 * Extrae comprobante oficial y el detalle de débitos bajo "Detalle de Débitos/Créditos".
 */
@Component
public class MedifePdfParser extends AbstractPdfDebitoParser {

    private static final Pattern PATTERN_COMPROBANTE = Pattern.compile(
            "Comprobante\\s*([A-Za-z])?\\s*(\\d{1,5})[-_ ]+(\\d{1,8})"
    );

    private static final Pattern PATTERN_FILA_DEBITO = Pattern.compile(
            "(?m)^\\s*(\\d+)\\s+(\\d{2}/\\d{2}/\\d{4})\\s+([A-ZÁÉÍÓÚÑ,\\s]+?)\\s+(\\d+-\\s*[A-Z0-9]+)\\s+([A-Za-z0-9]+)\\s+(\\d+[,\\.]\\d{2})\\s+(.+?)\\s+(\\d+[,\\.]\\d{2})\\s+(\\d+[,\\.]\\d{2})"
    );

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        return soporta(nombreArchivo, contenido, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase().trim();
        if (!lower.endsWith(".pdf")) return false;

        if ("573".equals(codigoCoberturaHint)) return true;
        if (lower.contains("573") || lower.contains("medife")) return true;

        if (contenido != null && contenido.length > 50) {
            String s = new String(contenido, 0, Math.min(contenido.length, 2000));
            if (s.contains("MEDIFE")) return true;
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
        doc.setCodigoCoberturaDetectada("573");
        doc.setNombreCoberturaDetectada("MEDIFE");

        byte[] allBytes = inputStream.readAllBytes();
        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String fullText = stripper.getText(pdDoc);

            Matcher compM = PATTERN_COMPROBANTE.matcher(fullText);
            if (compM.find()) {
                String letra = compM.group(1);
                doc.setFacturaLetraDetectada(letra != null && !letra.isBlank() ? letra.trim().toUpperCase() : "A");
                doc.setFacturaPtoVtaDetectado(Integer.parseInt(compM.group(2)));
                doc.setFacturaNumeroDetectado(Integer.parseInt(compM.group(3)));
                doc.setFacturaTipoDetectada("FCE");
            } else {
                parsearFacturaDesdeNombre(doc, nombreArchivo);
            }

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            Matcher m = PATTERN_FILA_DEBITO.matcher(fullText);
            while (m.find()) {
                LocalDate fecha = parseLocalDate(m.group(2));
                String paciente = m.group(3).trim();
                String codigo = m.group(5).trim();
                String motivo = m.group(7).trim();
                BigDecimal debito = parseBigDecimal(m.group(8));

                if (debito.compareTo(BigDecimal.ZERO) > 0) {
                    DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                    item.setNumeroFila(itemIndex++);
                    item.setFecha(fecha);
                    item.setPaciente(paciente);
                    item.setCodigo(codigo);
                    item.setDebitado(debito);
                    item.setMotivoTexto(motivo);
                    doc.getItems().add(item);
                    totalDebitado = totalDebitado.add(debito);
                }
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
        }

        return doc;
    }
}
