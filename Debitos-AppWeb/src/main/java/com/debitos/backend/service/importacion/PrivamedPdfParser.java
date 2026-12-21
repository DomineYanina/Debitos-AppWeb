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
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser para documentos en PDF de liquidación de débitos de PRIVAMED (Cobertura 704).
 *
 * <p>Procesa reportes "Informe de Prestaciones Debitadas" / "Liquidación de Prestaciones Médicas",
 * soportando múltiples páginas, distintos prefijos de orden (Ambulatorio, Internación, Guardia, etc.),
 * múltiples prácticas por bono, cualquier concepto (Gastos, Honorarios, Derechos, etc.), montos en
 * formato decimal con punto o coma y motivos de débito multilínea (título + observaciones de auditoría).
 */
@Component
public class PrivamedPdfParser extends AbstractPdfDebitoParser {

    private static final String CODIGO_COBERTURA = "704";
    private static final String NOMBRE_COBERTURA = "PRIVAMED";

    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");

    // Detección segura por nombre de archivo (evita falsos positivos con números de factura como "443 31-704.pdf")
    private static final Pattern PATTERN_COBERTURA_PRIVAMED = Pattern.compile(
            "(?i)(?:^|[a-z][-_\\s]+)704(?=$|[-_\\s.])"
    );
    private static final Pattern PATTERN_OTRA_COBERTURA_PREFIJO = Pattern.compile(
            "^\\s*(?!704\\b)\\d{3}\\s+\\d"
    );

    // Encabezado de comprobante y letra fiscal
    private static final Pattern PATTERN_COMPROBANTE_COMPACTO = Pattern.compile(
            "(?i)Comprobantes?\\s+Presentados?\\s*:\\s*(?:([A-Za-z])\\s*[-]?\\s*)?(\\d{4,5})(\\d{8})\\b"
    );
    private static final Pattern PATTERN_COMPROBANTE_SEPARADO = Pattern.compile(
            "(?i)Comprobantes?\\s+Presentados?\\s*:\\s*(?:([A-Za-z])[-_ ]*)?(\\d{1,5})[-_ ]+(\\d{1,8})\\b"
    );
    private static final Pattern PATTERN_NDI_LETRA = Pattern.compile(
            "(?i)\\bNDI\\s+([A-Za-z])-\\d{4,5}-\\d{6,8}\\b"
    );

    // Cabecera de orden/bono: ej. "Amb-111582 27/08/2026 58070630 -  BANEGAS, MATEO TOMAS 770 CX"
    private static final Pattern PATTERN_ITEM_HEAD = Pattern.compile(
            "^(?:[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,8}[-/]\\d+|\\d{4,12})\\s+(\\d{2}/\\d{2}/\\d{4})\\s+([\\d/.]{4,20}(?:-[\\d]{1,3})?)\\s+-\\s+(.+)$"
    );
    private static final Pattern PATTERN_PLAN_TAIL = Pattern.compile(
            "\\s+(?:PLAN\\s+)?\\d{2,4}(?:\\s+[A-Z0-9]{1,8})*\\s*$",
            Pattern.CASE_INSENSITIVE
    );

    // Línea de práctica: código (con al menos un dígito), descripción, cantidad, concepto, importe, IVA, total
    private static final Pattern PATTERN_PRACT_LINE = Pattern.compile(
            "^\\s*((?=\\S*\\d)[A-Za-z0-9.]{3,14})\\s+(.+)\\s+(\\d+(?:[.,]\\d+)?)\\s+"
                    + "([A-Za-zÁÉÍÓÚÜÑáéíóúüñ./-]+(?:\\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ./-]+){0,2})\\s+"
                    + "((?:-\\s*\\$\\s*|\\$\\s*-\\s*|\\$\\s*|-\\s*)?(?:\\d{1,3}(?:[.,]\\d{3})*[.,]\\d{2}|\\d+[.,]\\d{2}))\\s+"
                    + "((?:-\\s*\\$\\s*|\\$\\s*-\\s*|\\$\\s*|-\\s*)?(?:\\d{1,3}(?:[.,]\\d{3})*[.,]\\d{2}|\\d+[.,]\\d{2}))\\s+"
                    + "((?:-\\s*\\$\\s*|\\$\\s*-\\s*|\\$\\s*|-\\s*)?(?:\\d{1,3}(?:[.,]\\d{3})*[.,]\\d{2}|\\d+[.,]\\d{2}))\\s*$"
    );

    // Líneas de encabezado / pie repetidas en cada página (no cierran la orden ni el ítem actual ante salto de página)
    private static final Pattern PATTERN_PAGE_HEADER_OR_FOOTER = Pattern.compile(
            "(?i)^(?:"
                    + "Informe\\s+de\\s+Prestaciones\\s+Debitadas\\b"
                    + "|Expediente\\b"
                    + "|Per[ií]odo\\s*:"
                    + "|Origen\\s+de\\s+Facturaci[oó]n\\s*:"
                    + "|Comprobantes?\\s+Presentados?\\s*:"
                    + "|Nro\\.?\\s*Orden\\b"
                    + "|Pr[aá]ctica\\s+Cant\\.?\\s*Concepto\\b"
                    + "|Motivo\\s+de\\s+D[eé]bito\\s*$"
                    + "|Liquidaci[oó]n\\s+de\\s+Prestaciones\\s+M[eé]dicas\\b"
                    + "|P[aá]gina\\s*:"
                    + "|La\\s+siguiente\\s+liquidac\\S*\\s+tiene\\s+NDI\\b"
                    + ").*"
    );

    // Líneas de corte estructural (cierran el ítem y la orden en curso)
    private static final Pattern PATTERN_SECTION_BOUNDARY = Pattern.compile(
            "(?i)^(?:"
                    + "[AÁ]rea\\s*:"
                    + "|Convenio\\s*:"
                    + "|Prestador\\s*:"
                    + "|(?:Sub)?Total\\s+(?:Bono|Prestador|Convenio|Ambulatorio|Internad[oa]|Internaci[oó]n|Guardia|Origen|General|[AÁ]rea)\\b"
                    + "|(?:Sub)?Total\\b.*(?:\\$\\s*-?\\d|\\d+[.,]\\d{2}\\s+(?:\\$\\s*)?\\d+[.,]\\d{2})"
                    + ").*"
    );

    private static final class OrderContext {
        final LocalDate fecha;
        final String socio;
        final String paciente;

        OrderContext(LocalDate fecha, String socio, String paciente) {
            this.fecha = fecha;
            this.socio = socio;
            this.paciente = paciente;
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
            if (lower.contains("privamed") || PATTERN_COBERTURA_PRIVAMED.matcher(lower).find()) {
                return true;
            }
            if (PATTERN_OTRA_COBERTURA_PREFIJO.matcher(lower).find()) {
                return false;
            }
        }

        if (pdfPage1TextProvider != null) {
            return esPdfPrivamedPorTexto(pdfPage1TextProvider.get());
        }
        return esPdfPrivamedPorContenido(contenido);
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
        try (PDDocument pdDoc = Loader.loadPDF(allBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String fullText = stripper.getText(pdDoc);

            extraerDatosFactura(doc, fullText, nombreArchivo);

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            OrderContext currentOrder = null;
            DebitoItemExtraidoDTO currentItem = null;
            List<String> currentMotiveLines = new ArrayList<>();

            String[] lines = fullText.split("\\r?\\n");
            for (String rawLine : lines) {
                String line = rawLine != null ? rawLine.trim() : "";
                if (line.isEmpty()) {
                    continue;
                }

                if (PATTERN_PAGE_HEADER_OR_FOOTER.matcher(line).matches()) {
                    continue;
                }

                if (PATTERN_SECTION_BOUNDARY.matcher(line).matches()) {
                    finalizarItemActual(currentItem, currentMotiveLines);
                    currentItem = null;
                    currentOrder = null;
                    continue;
                }

                Matcher hm = PATTERN_ITEM_HEAD.matcher(line);
                if (hm.matches()) {
                    finalizarItemActual(currentItem, currentMotiveLines);
                    currentItem = null;

                    LocalDate fecha = parseLocalDate(hm.group(1));
                    String socio = hm.group(2).trim();
                    String paciente = limpiarPaciente(hm.group(3));
                    currentOrder = new OrderContext(fecha, socio, paciente);
                    continue;
                }

                if (currentOrder != null) {
                    Matcher pm = PATTERN_PRACT_LINE.matcher(rawLine);
                    if (pm.matches()) {
                        finalizarItemActual(currentItem, currentMotiveLines);
                        currentItem = null;

                        String codigo = pm.group(1).trim();
                        String desc = normalizarEspacios(pm.group(2));
                        BigDecimal importe = parseBigDecimal(pm.group(5));
                        BigDecimal total = parseBigDecimal(pm.group(7));
                        BigDecimal debito = total.compareTo(BigDecimal.ZERO) > 0 ? total : importe;

                        if (debito.compareTo(BigDecimal.ZERO) > 0) {
                            DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                            item.setNumeroFila(itemIndex++);
                            item.setFecha(currentOrder.fecha);
                            item.setSocio(currentOrder.socio);
                            item.setPaciente(currentOrder.paciente);
                            item.setCodigo(codigo);
                            item.setDescripcion(desc);
                            item.setDebitado(debito);

                            doc.getItems().add(item);
                            totalDebitado = totalDebitado.add(debito);
                            currentItem = item;
                            currentMotiveLines.clear();
                        }
                        continue;
                    }
                }

                if (currentItem != null) {
                    currentMotiveLines.add(normalizarEspacios(line));
                }
            }

            finalizarItemActual(currentItem, currentMotiveLines);
            doc.setTotalDebitadoArchivo(totalDebitado);

            log.info("[PrivamedPdfParser] '{}' ({} páginas): {} ítems debitados, total: {}",
                    nombreArchivo, pdDoc.getNumberOfPages(), doc.getItems().size(), totalDebitado);
        }

        return doc;
    }

    private void extraerDatosFactura(DebitoDocumentoExtraidoDTO doc, String fullText, String nombreArchivo) {
        String letraDetectada = null;

        Matcher mCompacto = PATTERN_COMPROBANTE_COMPACTO.matcher(fullText);
        if (mCompacto.find()) {
            letraDetectada = mCompacto.group(1);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(mCompacto.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(mCompacto.group(3)));
        } else {
            Matcher mSeparado = PATTERN_COMPROBANTE_SEPARADO.matcher(fullText);
            if (mSeparado.find()) {
                letraDetectada = mSeparado.group(1);
                doc.setFacturaPtoVtaDetectado(Integer.parseInt(mSeparado.group(2)));
                doc.setFacturaNumeroDetectado(Integer.parseInt(mSeparado.group(3)));
            } else {
                parsearFacturaDesdeNombre(doc, nombreArchivo);
            }
        }

        if ((letraDetectada == null || letraDetectada.isBlank()) && doc.getFacturaLetraDetectada() == null) {
            Matcher mNdi = PATTERN_NDI_LETRA.matcher(fullText);
            if (mNdi.find()) {
                letraDetectada = mNdi.group(1);
            }
        }

        if (letraDetectada != null && !letraDetectada.isBlank()) {
            doc.setFacturaLetraDetectada(letraDetectada.trim().toUpperCase(Locale.ROOT));
        } else if (doc.getFacturaLetraDetectada() == null) {
            doc.setFacturaLetraDetectada("A");
        }

        if (doc.getFacturaTipoDetectada() == null) {
            doc.setFacturaTipoDetectada("FAC");
        }
    }

    private static void finalizarItemActual(DebitoItemExtraidoDTO item, List<String> motiveLines) {
        if (item == null || motiveLines.isEmpty()) {
            motiveLines.clear();
            return;
        }
        item.setMotivoTexto(motiveLines.get(0));
        if (motiveLines.size() > 1) {
            StringBuilder obs = new StringBuilder();
            for (int i = 1; i < motiveLines.size(); i++) {
                String parte = motiveLines.get(i);
                if (!parte.isBlank()) {
                    if (obs.length() > 0) {
                        obs.append(' ');
                    }
                    obs.append(parte);
                }
            }
            if (obs.length() > 0) {
                item.setObservaciones(obs.toString());
            }
        }
        motiveLines.clear();
    }

    private static String limpiarPaciente(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String sinPlan = PATTERN_PLAN_TAIL.matcher(raw.trim()).replaceFirst("");
        return normalizarEspacios(sinPlan);
    }

    private static String normalizarEspacios(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        return PATTERN_MULTI_SPACE.matcher(raw.trim()).replaceAll(" ");
    }

    private static boolean esPdfPorContenido(byte[] contenido) {
        if (contenido == null || contenido.length < 5) {
            return false;
        }
        String magic = new String(contenido, 0, Math.min(contenido.length, 16), StandardCharsets.ISO_8859_1);
        return magic.startsWith("%PDF-");
    }

    private boolean esPdfPrivamedPorTexto(String page1) {
        if (page1 == null || page1.isBlank()) {
            return false;
        }
        String upper = Normalizer.normalize(page1, Normalizer.Form.NFD);
        upper = PATTERN_DIACRITICS.matcher(upper).replaceAll("").toUpperCase(Locale.ROOT);

        if (upper.contains("INFORME DE PRESTACIONES DEBITADAS")
                && (upper.contains("ORIGEN DE FACTURACION")
                        || upper.contains("COMPROBANTES PRESENTADOS")
                        || upper.contains("LIQUIDACION DE PRESTACIONES MEDICAS")
                        || upper.contains("PRIVAMED"))) {
            return true;
        }
        return upper.contains("PRIVAMED")
                && (upper.contains("PRESTACIONES") || upper.contains("DEBITO") || upper.contains("LIQUIDACION"));
    }

    private boolean esPdfPrivamedPorContenido(byte[] contenido) {
        if (!esPdfPorContenido(contenido)) {
            return false;
        }
        try (PDDocument pdDoc = Loader.loadPDF(contenido)) {
            if (pdDoc.getNumberOfPages() < 1) {
                return false;
            }
            return esPdfPrivamedPorTexto(extractPageText(pdDoc, 1));
        } catch (Exception e) {
            log.debug("[PrivamedPdfParser] Error inspeccionando contenido PDF en soporta(): {}", e.getMessage());
            return false;
        }
    }
}
