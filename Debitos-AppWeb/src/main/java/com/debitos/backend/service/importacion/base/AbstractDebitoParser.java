package com.debitos.backend.service.importacion.base;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.DebitoFileParser;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.MonthDay;
import java.time.Year;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.temporal.ChronoField;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Clase base con utilidades comunes para todos los parsers de débitos médicos.
 */
public abstract class AbstractDebitoParser implements DebitoFileParser {

    protected final Logger log = LoggerFactory.getLogger(getClass());

    public static final DateTimeFormatter DATE_FMT_ARG = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    public static final DateTimeFormatter DATE_FMT_ARG_DASH = DateTimeFormatter.ofPattern("dd-MM-yyyy");
    public static final DateTimeFormatter DATE_FMT_ISO = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private static final DateTimeFormatter DATE_FMT_ARG_FLEX = DateTimeFormatter.ofPattern("d/M/yyyy");
    private static final DateTimeFormatter DATE_FMT_ARG_DASH_FLEX = DateTimeFormatter.ofPattern("d-M-yyyy");
    private static final DateTimeFormatter DATE_FMT_ISO_SLASH = DateTimeFormatter.ofPattern("yyyy/M/d");
    private static final DateTimeFormatter DATE_FMT_ARG_YY = new DateTimeFormatterBuilder()
            .appendPattern("d/M/")
            .appendValueReduced(ChronoField.YEAR, 2, 2, 2000)
            .toFormatter();
    private static final DateTimeFormatter DATE_FMT_ARG_DASH_YY = new DateTimeFormatterBuilder()
            .appendPattern("d-M-")
            .appendValueReduced(ChronoField.YEAR, 2, 2, 2000)
            .toFormatter();
    private static final DateTimeFormatter[] FULL_DATE_FORMATTERS = new DateTimeFormatter[]{
            DATE_FMT_ARG, DATE_FMT_ARG_DASH, DATE_FMT_ISO,
            DATE_FMT_ARG_FLEX, DATE_FMT_ARG_DASH_FLEX, DATE_FMT_ISO_SLASH,
            DATE_FMT_ARG_YY, DATE_FMT_ARG_DASH_YY
    };
    private static final Pattern PATTERN_DAY_MONTH = Pattern.compile("^(\\d{1,2})[/-](\\d{1,2})$");

    private static final Pattern PATTERN_COMPROBANTE_COMPLETO = Pattern.compile(
            "(?i)\\b(FAC|FCE|FC|FCA|FCB|FR|ND|NDE|NC|NCE|EH)\\s*([A-Za-z])?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})\\b"
    );

    private static final Pattern PATTERN_COMPROBANTE_CONCATENADO = Pattern.compile(
            "(?i)\\b(FAC|FCE|FC|FCA|FCB|FR|ND|NDE|NC|NCE|EH)\\s*([A-Za-z])[-_ ]*(\\d{5})(\\d{8})\\b"
    );

    private static final Pattern PATTERN_FACTURA_NOMBRE = Pattern.compile(
            "(?i)(?:\\d{3,4})?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})"
    );

    /**
     * Intenta extraer tipo, letra, punto de venta y número de factura desde un texto (membrete, encabezado, etc.).
     */
    public boolean parsearFacturaDesdeTexto(DebitoDocumentoExtraidoDTO doc, String texto) {
        if (texto == null || texto.isBlank()) return false;
        Matcher m = PATTERN_COMPROBANTE_COMPLETO.matcher(texto);
        if (m.find()) {
            doc.setFacturaTipoDetectada(m.group(1).toUpperCase());
            String letra = m.group(2);
            doc.setFacturaLetraDetectada(letra != null && !letra.isBlank() ? letra.toUpperCase() : "A");
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(3)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(4)));
            return true;
        }
        Matcher mConcat = PATTERN_COMPROBANTE_CONCATENADO.matcher(texto);
        if (mConcat.find()) {
            doc.setFacturaTipoDetectada(mConcat.group(1).toUpperCase());
            doc.setFacturaLetraDetectada(mConcat.group(2).toUpperCase());
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(mConcat.group(3)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(mConcat.group(4)));
            return true;
        }
        return false;
    }

    /**
     * Extrae punto de venta y número de factura desde el nombre del archivo (ej: "750 30-2235.pdf", "443 31-1937.csv").
     */
    public boolean parsearFacturaDesdeNombre(DebitoDocumentoExtraidoDTO doc, String nombreArchivo) {
        if (nombreArchivo == null || nombreArchivo.isBlank()) return false;

        // Primero probar si tiene el patrón con código de cobertura al inicio: "443 31-1937"
        Pattern pConCob = Pattern.compile("^\\s*(\\d{3,4})\\s+(\\d{1,5})[-_ ]+\\s*(\\d{1,8})");
        Matcher mCob = pConCob.matcher(nombreArchivo.trim());
        if (mCob.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(mCob.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(mCob.group(3)));
            if (doc.getFacturaTipoDetectada() == null) doc.setFacturaTipoDetectada("FAC");
            if (doc.getFacturaLetraDetectada() == null) doc.setFacturaLetraDetectada("A");
            return true;
        }

        // Fallback general
        Matcher m = PATTERN_FACTURA_NOMBRE.matcher(nombreArchivo);
        if (m.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(1)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(2)));
            if (doc.getFacturaTipoDetectada() == null) doc.setFacturaTipoDetectada("FAC");
            if (doc.getFacturaLetraDetectada() == null) doc.setFacturaLetraDetectada("A");
            return true;
        }
        return false;
    }

    /**
     * Convierte de forma robusta strings de montos con formatos argentinos o internacionales a BigDecimal.
     */
    public BigDecimal parseBigDecimal(String val) {
        if (val == null || val.isBlank()) return BigDecimal.ZERO;
        String s = val.trim()
                .replace("$", "")
                .replace(" ", "");

        // Si contiene coma y punto: ej "18.010,35" o "18,010.35"
        if (s.contains(",") && s.contains(".")) {
            if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
                // Formato latino: 18.010,35 -> 18010.35
                s = s.replace(".", "").replace(",", ".");
            } else {
                // Formato anglosajón: 18,010.35 -> 18010.35
                s = s.replace(",", "");
            }
        } else if (s.contains(",")) {
            // Solo coma: "18010,35" -> "18010.35"
            s = s.replace(",", ".");
        }

        try {
            return new BigDecimal(s);
        } catch (Exception ex) {
            return BigDecimal.ZERO;
        }
    }

    /**
     * Convierte strings de montos a BigDecimal, retornando null si la celda/texto está vacía o sin número válido.
     */
    public static BigDecimal parseBigDecimalNullable(String val) {
        if (val == null || val.isBlank()) return null;
        String s = val.trim().replace("$", "").replace(" ", "");
        if (s.isEmpty() || "-".equals(s)) return null;

        if (s.contains(",") && s.contains(".")) {
            if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
                s = s.replace(".", "").replace(",", ".");
            } else {
                s = s.replace(",", "");
            }
        } else if (s.contains(",")) {
            s = s.replace(",", ".");
        }

        try {
            return new BigDecimal(s).setScale(2, RoundingMode.HALF_UP);
        } catch (Exception ex) {
            return null;
        }
    }

    public static String normalizarClaveEncabezado(String header) {
        if (header == null) return "";
        String norm = Normalizer.normalize(header, Normalizer.Form.NFD);
        return norm.replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");
    }

    public static boolean esColumnaMotivoDebitoEstandar(String header) {
        if (header == null) return false;
        String norm = Normalizer.normalize(header, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", " ")
                .trim();
        return "MOTIVO DE DEBITO".equals(norm) || "MOTIVO DE DEBITOS".equals(norm);
    }

    /**
     * Verifica que un código numérico de cobertura (ej. "405") aparezca aislado en el nombre del archivo
     * y no como parte de otro número (ej. "31-4050.xlsx").
     */
    public static boolean contieneCodigoCoberturaAislado(String nombreArchivo, String codigoCobertura) {
        if (nombreArchivo == null || codigoCobertura == null || codigoCobertura.isBlank()) {
            return false;
        }
        String trimmed = codigoCobertura.trim();
        if (trimmed.chars().allMatch(Character::isDigit)) {
            return Pattern.compile("(?<!\\d)" + Pattern.quote(trimmed) + "(?!\\d)").matcher(nombreArchivo).find();
        }
        return nombreArchivo.toLowerCase(Locale.ROOT).contains(trimmed.toLowerCase(Locale.ROOT));
    }

    public static boolean esColumnaRefactura(String header) {
        String k = normalizarClaveEncabezado(header);
        return k.contains("refactur") || k.equals("comentariorefactua");
    }

    public static boolean esColumnaMotivoRefactura(String header) {
        String k = normalizarClaveEncabezado(header);
        return k.equals("motivoderefactura") || k.equals("motivorefactura");
    }

    public static boolean esColumnaComentarioRefactura(String header) {
        String k = normalizarClaveEncabezado(header);
        return k.equals("comentariorefactura") || k.equals("comentariosrefactura")
                || k.equals("comentarioderefactura") || k.equals("comentariosderefactura")
                || k.equals("comentariorefactua");
    }

    public static boolean esColumnaImporteRefactura(String header) {
        String k = normalizarClaveEncabezado(header);
        return k.equals("importerefactura") || k.equals("importederefactura") || k.equals("imprefactura");
    }

    public static final class RefacturaColumnIndices {
        public int colMotivoDebito = -1;
        public int colMotivo = -1;
        public int colComentario = -1;
        public int colImporte = -1;

        public boolean hasAny() {
            return colMotivoDebito != -1 || colMotivo != -1 || colComentario != -1 || colImporte != -1;
        }
    }

    public static void registrarColumnasEstandarizadasDetectadas(com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO doc,
                                                                 RefacturaColumnIndices cols) {
        if (doc == null || cols == null) return;
        if (cols.colMotivoDebito != -1) doc.setColumnaMotivoDebitoDetectada(true);
        if (cols.colMotivo != -1) doc.setColumnaMotivoRefacturaDetectada(true);
        if (cols.colComentario != -1) doc.setColumnaComentarioRefacturaDetectada(true);
        if (cols.colImporte != -1) doc.setColumnaImporteRefacturaDetectada(true);
    }

    public static RefacturaColumnIndices detectarColumnasRefacturaExcel(Row row) {
        RefacturaColumnIndices cols = new RefacturaColumnIndices();
        if (row == null) return cols;
        short lastCell = row.getLastCellNum();
        for (int c = 0; c < lastCell; c++) {
            String val = getCellStringCodigoMotivo(row.getCell(c));
            if (val == null || val.isBlank()) continue;
            if (esColumnaMotivoDebitoEstandar(val)) {
                cols.colMotivoDebito = c;
            } else if (esColumnaMotivoRefactura(val)) {
                cols.colMotivo = c;
            } else if (esColumnaComentarioRefactura(val)) {
                cols.colComentario = c;
            } else if (esColumnaImporteRefactura(val)) {
                cols.colImporte = c;
            }
        }
        return cols;
    }

    public static RefacturaColumnIndices detectarColumnasRefacturaLista(List<String> headers) {
        RefacturaColumnIndices cols = new RefacturaColumnIndices();
        if (headers == null) return cols;
        for (int c = 0; c < headers.size(); c++) {
            String val = headers.get(c);
            if (val == null || val.isBlank()) continue;
            if (esColumnaMotivoDebitoEstandar(val)) {
                cols.colMotivoDebito = c;
            } else if (esColumnaMotivoRefactura(val)) {
                cols.colMotivo = c;
            } else if (esColumnaComentarioRefactura(val)) {
                cols.colComentario = c;
            } else if (esColumnaImporteRefactura(val)) {
                cols.colImporte = c;
            }
        }
        return cols;
    }

    public static String getCellStringCodigoMotivo(Cell cell) {
        if (cell == null || cell.getCellType() == CellType.BLANK) return null;
        if (cell.getCellType() == CellType.STRING) {
            String s = cell.getStringCellValue().trim();
            return s.isEmpty() ? null : s;
        }
        if (cell.getCellType() == CellType.NUMERIC) {
            if (DateUtil.isCellDateFormatted(cell)) {
                return null;
            }
            DataFormatter formatter = new DataFormatter(Locale.US);
            String formatted = formatter.formatCellValue(cell).trim();
            return formatted.isEmpty() ? null : formatted;
        }
        if (cell.getCellType() == CellType.FORMULA) {
            try {
                String s = cell.getStringCellValue().trim();
                return s.isEmpty() ? null : s;
            } catch (Exception ex) {
                try {
                    DataFormatter formatter = new DataFormatter(Locale.US);
                    String formatted = formatter.formatCellValue(cell).trim();
                    return formatted.isEmpty() ? null : formatted;
                } catch (Exception ignored) {}
            }
        }
        if (cell.getCellType() == CellType.BOOLEAN) {
            return String.valueOf(cell.getBooleanCellValue());
        }
        return null;
    }

    public static BigDecimal getCellBigDecimalNullable(Cell cell) {
        if (cell == null || cell.getCellType() == CellType.BLANK) return null;
        if (cell.getCellType() == CellType.NUMERIC) {
            return BigDecimal.valueOf(cell.getNumericCellValue()).setScale(2, RoundingMode.HALF_UP);
        }
        if (cell.getCellType() == CellType.STRING) {
            return parseBigDecimalNullable(cell.getStringCellValue());
        }
        if (cell.getCellType() == CellType.FORMULA) {
            try {
                return BigDecimal.valueOf(cell.getNumericCellValue()).setScale(2, RoundingMode.HALF_UP);
            } catch (Exception ex) {
                try {
                    return parseBigDecimalNullable(cell.getStringCellValue());
                } catch (Exception ignored) {}
            }
        }
        return null;
    }

    public static void aplicarRefacturaDesdeFilaExcel(DebitoItemExtraidoDTO item, Row row, RefacturaColumnIndices cols) {
        if (item == null || row == null || cols == null) return;
        if (cols.colMotivoDebito != -1 && cols.colMotivoDebito < row.getLastCellNum()) {
            String motDeb = getCellStringCodigoMotivo(row.getCell(cols.colMotivoDebito));
            if (motDeb != null) item.setMotivoDebitoCodigoOperador(motDeb);
        }
        if (cols.colMotivo != -1 && cols.colMotivo < row.getLastCellNum()) {
            String mot = getCellStringCodigoMotivo(row.getCell(cols.colMotivo));
            if (mot != null) item.setMotivoRefacturaTexto(mot);
        }
        if (cols.colComentario != -1 && cols.colComentario < row.getLastCellNum()) {
            String com = getCellStringCodigoMotivo(row.getCell(cols.colComentario));
            if (com != null) item.setComentarioRefactura(com);
        }
        if (cols.colImporte != -1 && cols.colImporte < row.getLastCellNum()) {
            BigDecimal imp = getCellBigDecimalNullable(row.getCell(cols.colImporte));
            if (imp != null) item.setImporteRefactura(imp);
        }
    }

    public static void aplicarRefacturaDesdeLista(DebitoItemExtraidoDTO item, List<String> row, RefacturaColumnIndices cols) {
        if (item == null || row == null || cols == null) return;
        if (cols.colMotivoDebito != -1 && cols.colMotivoDebito < row.size()) {
            String motDeb = row.get(cols.colMotivoDebito);
            if (motDeb != null && !motDeb.isBlank()) item.setMotivoDebitoCodigoOperador(motDeb.trim());
        }
        if (cols.colMotivo != -1 && cols.colMotivo < row.size()) {
            String mot = row.get(cols.colMotivo);
            if (mot != null && !mot.isBlank()) item.setMotivoRefacturaTexto(mot.trim());
        }
        if (cols.colComentario != -1 && cols.colComentario < row.size()) {
            String com = row.get(cols.colComentario);
            if (com != null && !com.isBlank()) item.setComentarioRefactura(com.trim());
        }
        if (cols.colImporte != -1 && cols.colImporte < row.size()) {
            BigDecimal imp = parseBigDecimalNullable(row.get(cols.colImporte));
            if (imp != null) item.setImporteRefactura(imp);
        }
    }

    /**
     * Indica si el texto representa una fecha de día/mes sin año explícito (ej: "11/08", "5-8").
     */
    public boolean esFechaSinAnio(String val) {
        if (val == null || val.isBlank()) return false;
        Matcher m = PATTERN_DAY_MONTH.matcher(val.trim());
        if (!m.matches()) return false;
        try {
            int dia = Integer.parseInt(m.group(1));
            int mes = Integer.parseInt(m.group(2));
            MonthDay.of(mes, dia);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    /**
     * Parsea fechas en distintos formatos comunes, incluyendo día/mes sin año (ej: "11/08").
     */
    public LocalDate parseLocalDate(String val) {
        return parseLocalDate(val, LocalDate.now());
    }

    /**
     * Parsea fechas en distintos formatos comunes resolviendo fechas sin año respecto a una fecha de referencia.
     */
    public LocalDate parseLocalDate(String val, LocalDate fechaReferencia) {
        if (val == null || val.isBlank()) return null;
        String s = val.trim();
        for (DateTimeFormatter fmt : FULL_DATE_FORMATTERS) {
            try {
                return LocalDate.parse(s, fmt);
            } catch (Exception ignored) {}
        }
        Matcher m = PATTERN_DAY_MONTH.matcher(s);
        if (m.matches()) {
            try {
                int dia = Integer.parseInt(m.group(1));
                int mes = Integer.parseInt(m.group(2));
                return resolverFechaSinAnio(dia, mes, fechaReferencia);
            } catch (Exception ignored) {}
        }
        return null;
    }

    /**
     * Resuelve una fecha de día/mes sin año usando una fecha de referencia (por ejemplo, fecha de factura o actual).
     * Si la fecha resultante en el año de referencia queda más de 31 días en el futuro (ej. prestación de diciembre
     * facturada en enero), ajusta automáticamente al año anterior.
     */
    public static LocalDate resolverFechaSinAnio(int dia, int mes, LocalDate fechaReferencia) {
        if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
        LocalDate ref = fechaReferencia != null ? fechaReferencia : LocalDate.now();
        int anio = ref.getYear();
        LocalDate limite = ref.plusDays(31);

        if (mes == 2 && dia == 29) {
            int y = anio;
            while (!Year.isLeap(y)) {
                y--;
            }
            LocalDate cand = LocalDate.of(y, 2, 29);
            if (cand.isAfter(limite)) {
                y -= 4;
                while (!Year.isLeap(y)) {
                    y--;
                }
                cand = LocalDate.of(y, 2, 29);
            }
            return cand;
        }

        try {
            LocalDate cand = LocalDate.of(anio, mes, dia);
            if (cand.isAfter(limite)) {
                cand = LocalDate.of(anio - 1, mes, dia);
            }
            return cand;
        } catch (Exception ignored) {
            return null;
        }
    }
}
