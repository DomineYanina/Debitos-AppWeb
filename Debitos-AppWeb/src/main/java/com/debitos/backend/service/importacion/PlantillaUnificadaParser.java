package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractCsvDebitoParser;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser único para la plantilla unificada de débitos (Excel .xlsx/.xls y CSV), común a todas las instituciones.
 * Mapea columnas por nombre normalizado (el orden no importa), valida la estructura y entrega los ítems al motor
 * de conciliación existente sin alterarlo.
 */
@Component
public class PlantillaUnificadaParser extends AbstractCsvDebitoParser {

    private static final int MAX_FILAS_BUSQUEDA_ENCABEZADO = 25;
    private static final int MIN_COLUMNAS_PARA_ENCABEZADO = 3;
    private static final Pattern PATTERN_NOMBRE_ESTRICTO = Pattern.compile("^\\s*(\\d{3,4})\\s+(\\d{1,5})[-_ ]+\\s*(\\d{1,8})");
    private static final Pattern PATTERN_FECHA_CON_HORA = Pattern.compile("^(\\d{1,4}[/-]\\d{1,2}[/-]\\d{1,4})[ T].*$");
    private static final Pattern PATTERN_FILA_TOTAL = Pattern.compile("(?i)^\\s*(gran\\s+|sub\\s*)?total(es)?(\\b|:).*");

    /** Valor leído de una celda preservando texto formateado, número exacto y fecha. */
    private static final class CeldaData {
        final String texto;
        final String textoMotivo;
        final BigDecimal numero;
        final LocalDate fecha;
        final LocalDate fechaSerial;

        CeldaData(String texto, String textoMotivo, BigDecimal numero, LocalDate fecha, LocalDate fechaSerial) {
            this.texto = texto;
            this.textoMotivo = textoMotivo;
            this.numero = numero;
            this.fecha = fecha;
            this.fechaSerial = fechaSerial;
        }

        static CeldaData deTexto(String raw) {
            if (raw == null || raw.isBlank()) return null;
            String t = raw.trim();
            return new CeldaData(t, t, null, null, null);
        }
    }

    /** Fila cruda del archivo: número de fila visible (1-based) y celdas leídas. */
    private static final class Fila {
        final int numero;
        final CeldaData[] celdas;

        Fila(int numero, CeldaData[] celdas) {
            this.numero = numero;
            this.celdas = celdas;
        }
    }

    /** Tabla ya ubicada: mapa de columnas detectadas y filas de datos posteriores al encabezado. */
    private static final class Tabla {
        final Map<PlantillaUnificadaColumnas, Integer> columnas;
        final List<Fila> datos;

        Tabla(Map<PlantillaUnificadaColumnas, Integer> columnas, List<Fila> datos) {
            this.columnas = columnas;
            this.datos = datos;
        }
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase(Locale.ROOT);
        return lower.endsWith(".xlsx") || lower.endsWith(".xls") || lower.endsWith(".csv");
    }

    @Override
    public int getPrioridad() {
        return 20;
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        byte[] bytes = inputStream.readAllBytes();
        boolean esCsv = nombreArchivo != null && nombreArchivo.toLowerCase(Locale.ROOT).endsWith(".csv");

        Tabla tabla = esCsv ? leerCsv(bytes) : leerExcel(bytes);
        if (tabla == null) {
            throw new PlantillaInvalidaException(PlantillaUnificadaColumnas.titulos(), new ArrayList<>(),
                    "No se encontró la fila de encabezado de la plantilla unificada en las primeras "
                            + MAX_FILAS_BUSQUEDA_ENCABEZADO + " filas del archivo. Descargá la plantilla y completá los datos en ella.");
        }

        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setOrigenTabular(true);
        doc.setEsPlantillaUnificada(true);
        doc.setNombreCoberturaDetectada("COBERTURA NO ESPECIFICADA");
        aplicarDatosDeNombre(doc, nombreArchivo);

        List<String> faltanObligatorias = new ArrayList<>();
        List<String> faltanOpcionales = new ArrayList<>();
        for (PlantillaUnificadaColumnas c : PlantillaUnificadaColumnas.values()) {
            if (!tabla.columnas.containsKey(c)) {
                (c.isObligatoria() ? faltanObligatorias : faltanOpcionales).add(c.getTitulo());
            }
        }
        if (!faltanObligatorias.isEmpty()) {
            throw new PlantillaInvalidaException(faltanObligatorias, faltanOpcionales,
                    "El archivo no cumple la plantilla unificada. Faltan columnas obligatorias: "
                            + String.join(", ", faltanObligatorias) + ". Descargá la plantilla para ver el formato esperado.");
        }
        doc.setColumnasFaltantesObligatorias(faltanObligatorias);
        doc.setColumnasFaltantesOpcionales(faltanOpcionales);
        doc.setColumnaMotivoDebitoDetectada(tabla.columnas.containsKey(PlantillaUnificadaColumnas.MOTIVO_DEBITO));
        doc.setColumnaMotivoRefacturaDetectada(tabla.columnas.containsKey(PlantillaUnificadaColumnas.MOTIVO_REFACTURA));
        doc.setColumnaComentarioRefacturaDetectada(tabla.columnas.containsKey(PlantillaUnificadaColumnas.COMENTARIOS_REFACTURA));
        doc.setColumnaImporteRefacturaDetectada(tabla.columnas.containsKey(PlantillaUnificadaColumnas.IMP_REFACTURA));

        BigDecimal total = BigDecimal.ZERO;
        int seq = 1;
        for (Fila fila : tabla.datos) {
            DebitoItemExtraidoDTO item = leerFila(doc, tabla.columnas, fila);
            if (item == null) continue;
            item.setNumeroFila(seq++);
            doc.getItems().add(item);
            if (item.getDebitado().compareTo(BigDecimal.ZERO) > 0) {
                total = total.add(item.getDebitado());
            }
        }
        doc.setTotalDebitadoArchivo(total);
        log.info("[PlantillaUnificada] '{}': {} ítems, {} filas con error, {} avisos",
                nombreArchivo, doc.getItems().size(), doc.getErroresFilas().size(), doc.getAvisosFilas().size());
        return doc;
    }

    // ------------------------------------------------------------------ nombre de archivo

    /**
     * El nombre ("443 31-1937.xlsx") solo alimenta la advertencia de discrepancia. Se exige el patrón estricto
     * (cobertura + pto.vta-número) para no inventar discrepancias con nombres libres.
     */
    private void aplicarDatosDeNombre(DebitoDocumentoExtraidoDTO doc, String nombreArchivo) {
        if (nombreArchivo == null) return;
        Matcher m = PATTERN_NOMBRE_ESTRICTO.matcher(nombreArchivo.trim());
        if (!m.find()) return;
        doc.setCodigoCoberturaDetectada(m.group(1));
        parsearFacturaDesdeNombre(doc, nombreArchivo);
    }

    // ------------------------------------------------------------------ lectura de filas

    private DebitoItemExtraidoDTO leerFila(DebitoDocumentoExtraidoDTO doc,
                                           Map<PlantillaUnificadaColumnas, Integer> cols, Fila fila) {
        String carnet = texto(celda(fila, cols, PlantillaUnificadaColumnas.CARNET));
        String paciente = texto(celda(fila, cols, PlantillaUnificadaColumnas.PACIENTE));
        String plan = texto(celda(fila, cols, PlantillaUnificadaColumnas.PLAN));
        CeldaData fechaCelda = celda(fila, cols, PlantillaUnificadaColumnas.FECHA);
        String codigo = texto(celda(fila, cols, PlantillaUnificadaColumnas.CODIGO));
        String descripcion = texto(celda(fila, cols, PlantillaUnificadaColumnas.DESCRIPCION));
        CeldaData cantCelda = celda(fila, cols, PlantillaUnificadaColumnas.CANTIDAD);
        String motivoDebito = textoMotivo(celda(fila, cols, PlantillaUnificadaColumnas.MOTIVO_DEBITO));
        String comentarioDebito = texto(celda(fila, cols, PlantillaUnificadaColumnas.COMENTARIO_DEBITO));
        CeldaData impDebCelda = celda(fila, cols, PlantillaUnificadaColumnas.IMP_DEBITADO);
        CeldaData impRefCelda = celda(fila, cols, PlantillaUnificadaColumnas.IMP_REFACTURA);
        String motivoRefactura = textoMotivo(celda(fila, cols, PlantillaUnificadaColumnas.MOTIVO_REFACTURA));
        String comentarioRefactura = texto(celda(fila, cols, PlantillaUnificadaColumnas.COMENTARIOS_REFACTURA));

        // Fila vacía o de notas sin identificadores de prestación
        if (carnet == null && paciente == null && fechaCelda == null && codigo == null) {
            return null;
        }
        // Fila de totales (ej. "TOTAL" en Carnet/Paciente/Descripción con Fecha y Código vacíos)
        if (fechaCelda == null && codigo == null && esFilaDeTotales(carnet, paciente, descripcion)) {
            return null;
        }

        // Importe debitado
        BigDecimal debitado;
        try {
            debitado = importe(impDebCelda);
        } catch (NumberFormatException e) {
            error(doc, fila, "Imp. Debitado inválido: '" + texto(impDebCelda) + "'");
            return null;
        }
        if (debitado == null) {
            error(doc, fila, "Imp. Debitado vacío");
            return null;
        }
        if (debitado.compareTo(BigDecimal.ZERO) < 0) {
            error(doc, fila, "Imp. Debitado negativo ('" + debitado.toPlainString() + "'): ingresá importe positivo");
            return null;
        }

        // Fecha
        LocalDate fecha = null;
        boolean fechaSinAnio = false;
        if (fechaCelda == null) {
            error(doc, fila, "Fecha vacía");
            return null;
        }
        if (fechaCelda.fecha != null) {
            fecha = fechaCelda.fecha;
        } else if (fechaCelda.fechaSerial != null) {
            fecha = fechaCelda.fechaSerial;
        } else {
            String s = texto(fechaCelda);
            if (s == null) {
                error(doc, fila, "Fecha vacía");
                return null;
            }
            Matcher mh = PATTERN_FECHA_CON_HORA.matcher(s);
            if (mh.matches()) s = mh.group(1);
            fechaSinAnio = esFechaSinAnio(s);
            fecha = parseLocalDate(s);
            if (fecha == null) {
                error(doc, fila, "Fecha inválida: '" + s + "'");
                return null;
            }
        }

        // Los importes en 0 se conservan como ítem: el servicio los omite y los cuenta (cantidadSinDebitoOmitidas).
        if (debitado.compareTo(BigDecimal.ZERO) > 0) {
            if (carnet == null) {
                error(doc, fila, "Carnet vacío");
                return null;
            }
            if (codigo == null) {
                error(doc, fila, "Código vacío");
                return null;
            }
        }

        // Avisos por celdas vacías en columnas obligatorias (no bloquean)
        if (debitado.compareTo(BigDecimal.ZERO) > 0) {
            avisoSiVacio(doc, fila, paciente, "Paciente");
            avisoSiVacio(doc, fila, plan, "Plan");
            avisoSiVacio(doc, fila, descripcion, "Descripción");
            avisoSiVacio(doc, fila, cantCelda == null ? null : "ok", "Cant.");
            avisoSiVacio(doc, fila, motivoDebito, "MOTIVO DEBITO");
        }

        BigDecimal cantidad = null;
        try {
            cantidad = importe(cantCelda);
        } catch (NumberFormatException e) {
            doc.getAvisosFilas().add("Fila " + fila.numero + ": Cant. inválida ('" + texto(cantCelda) + "'), se ignora");
        }
        BigDecimal impRefactura = null;
        try {
            impRefactura = importe(impRefCelda);
        } catch (NumberFormatException e) {
            doc.getAvisosFilas().add("Fila " + fila.numero + ": Imp. Refactura inválido ('" + texto(impRefCelda) + "'), se ignora");
        }

        DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
        item.setFilaOrigen(fila.numero);
        item.setSocio(carnet);
        item.setPaciente(paciente);
        item.setPlan(plan);
        item.setFecha(fecha);
        item.setFechaSinAnio(fechaSinAnio);
        item.setCodigo(codigo);
        item.setDescripcion(descripcion);
        item.setCantidad(cantidad);
        item.setDebitado(debitado);
        item.setMotivoDebitoCodigoOperador(motivoDebito);
        item.setObservaciones(comentarioDebito);
        item.setImporteRefactura(impRefactura);
        item.setMotivoRefacturaTexto(motivoRefactura);
        item.setComentarioRefactura(comentarioRefactura);
        return item;
    }

    private static boolean esFilaDeTotales(String carnet, String paciente, String descripcion) {
        return esTextoTotal(carnet) || esTextoTotal(paciente) || esTextoTotal(descripcion);
    }

    private static boolean esTextoTotal(String valor) {
        return valor != null && PATTERN_FILA_TOTAL.matcher(valor).matches();
    }

    private static void error(DebitoDocumentoExtraidoDTO doc, Fila fila, String motivo) {
        doc.getErroresFilas().add("Fila " + fila.numero + ": " + motivo);
    }

    private static void avisoSiVacio(DebitoDocumentoExtraidoDTO doc, Fila fila, String valor, String columna) {
        if (valor == null) doc.getAvisosFilas().add("Fila " + fila.numero + ": " + columna + " vacío");
    }

    private static CeldaData celda(Fila fila, Map<PlantillaUnificadaColumnas, Integer> cols, PlantillaUnificadaColumnas c) {
        Integer idx = cols.get(c);
        if (idx == null || idx >= fila.celdas.length) return null;
        return fila.celdas[idx];
    }

    private static String texto(CeldaData c) {
        return c != null ? c.texto : null;
    }

    private static String textoMotivo(CeldaData c) {
        if (c == null) return null;
        return c.textoMotivo != null ? c.textoMotivo : c.texto;
    }

    /** Devuelve null si la celda está vacía; lanza NumberFormatException si hay texto que no es un importe. */
    private static BigDecimal importe(CeldaData c) {
        if (c == null) return null;
        if (c.numero != null) return c.numero.setScale(2, RoundingMode.HALF_UP);
        String s = c.texto;
        if (s == null || "-".equals(s)) return null;
        BigDecimal r = parseBigDecimalNullable(s);
        if (r == null) throw new NumberFormatException(s);
        return r;
    }

    // ------------------------------------------------------------------ Excel

    private Tabla leerExcel(byte[] bytes) throws Exception {
        DataFormatter formatter = new DataFormatter(Locale.US);
        try (Workbook wb = WorkbookFactory.create(new ByteArrayInputStream(bytes))) {
            Tabla mejor = null;
            int mejorPuntaje = 0;
            for (int s = 0; s < wb.getNumberOfSheets(); s++) {
                Sheet sheet = wb.getSheetAt(s);
                if (sheet == null || wb.isSheetHidden(s)) continue;
                int lastRow = sheet.getLastRowNum();
                List<Fila> filas = new ArrayList<>();
                for (int r = 0; r <= lastRow; r++) {
                    Row row = sheet.getRow(r);
                    if (row == null || row.getLastCellNum() <= 0) {
                        filas.add(new Fila(r + 1, new CeldaData[0]));
                        continue;
                    }
                    int n = row.getLastCellNum();
                    CeldaData[] celdas = new CeldaData[n];
                    for (int c = 0; c < n; c++) celdas[c] = leerCeldaExcel(row.getCell(c), formatter);
                    filas.add(new Fila(r + 1, celdas));
                }
                int[] puntaje = new int[1];
                Tabla t = ubicarEncabezado(filas, puntaje);
                if (t != null && puntaje[0] > mejorPuntaje) {
                    mejor = t;
                    mejorPuntaje = puntaje[0];
                }
            }
            return mejor;
        }
    }

    private static CeldaData leerCeldaExcel(Cell cell, DataFormatter formatter) {
        if (cell == null) return null;
        CellType tipo = cell.getCellType();
        if (tipo == CellType.FORMULA) tipo = cell.getCachedFormulaResultType();
        switch (tipo) {
            case STRING: {
                String s = cell.getStringCellValue();
                return CeldaData.deTexto(s);
            }
            case NUMERIC: {
                if (DateUtil.isCellDateFormatted(cell)) {
                    Date d = cell.getDateCellValue();
                    LocalDate ld = d != null ? d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate() : null;
                    return ld != null ? new CeldaData(ld.toString(), null, null, ld, null) : null;
                }
                double d = cell.getNumericCellValue();
                BigDecimal num = BigDecimal.valueOf(d);
                String plain = num.signum() == 0 ? "0" : num.stripTrailingZeros().toPlainString();

                String formatted = "";
                try {
                    CellStyle st = cell.getCellStyle();
                    if (st != null && st.getDataFormatString() != null) {
                        formatted = formatter.formatRawCellContents(d, st.getDataFormat(), st.getDataFormatString()).trim();
                    } else {
                        formatted = formatter.formatCellValue(cell).trim();
                    }
                } catch (Exception ignored) {}

                boolean esCientifica = formatted.contains("E") || formatted.contains("e");
                String texto = (!formatted.isEmpty() && !esCientifica) ? formatted : plain;
                String textoMotivo = !formatted.isEmpty() ? formatted : plain;
                LocalDate fechaSerial = null;
                if (d > 30000 && d < 70000) {
                    try {
                        fechaSerial = DateUtil.getJavaDate(d).toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                    } catch (Exception ignored) {}
                }
                return new CeldaData(texto, textoMotivo, num, null, fechaSerial);
            }
            case BOOLEAN:
                return CeldaData.deTexto(String.valueOf(cell.getBooleanCellValue()));
            default:
                return null;
        }
    }

    // ------------------------------------------------------------------ CSV

    private Tabla leerCsv(byte[] bytes) throws Exception {
        List<String> lineas = new ArrayList<>();
        try (BufferedReader br = createBufferedReader(bytes)) {
            String l;
            while ((l = br.readLine()) != null) lineas.add(l);
        }
        if (!lineas.isEmpty() && lineas.get(0).startsWith("\uFEFF")) {
            lineas.set(0, lineas.get(0).substring(1));
        }

        int mejorFila = -1;
        int mejorPuntaje = 0;
        char mejorDelim = ',';
        int limite = Math.min(lineas.size(), MAX_FILAS_BUSQUEDA_ENCABEZADO);
        for (int i = 0; i < limite; i++) {
            String linea = lineas.get(i);
            if (linea.isBlank()) continue;
            char delim = detectDelimiter(linea);
            List<String> celdas = parseCsvLine(linea, delim);
            int puntaje = contarColumnas(celdas);
            if (puntaje >= MIN_COLUMNAS_PARA_ENCABEZADO && puntaje > mejorPuntaje) {
                mejorPuntaje = puntaje;
                mejorFila = i;
                mejorDelim = delim;
            }
        }
        if (mejorFila < 0) return null;

        List<String> enc = parseCsvLine(lineas.get(mejorFila), mejorDelim);
        Map<PlantillaUnificadaColumnas, Integer> cols = mapearColumnas(enc);
        List<Fila> datos = new ArrayList<>();
        for (int j = mejorFila + 1; j < lineas.size(); j++) {
            String linea = lineas.get(j);
            if (linea.isBlank()) {
                datos.add(new Fila(j + 1, new CeldaData[0]));
            } else {
                List<String> vals = parseCsvLine(linea, mejorDelim);
                CeldaData[] celdas = new CeldaData[vals.size()];
                for (int c = 0; c < vals.size(); c++) celdas[c] = CeldaData.deTexto(vals.get(c));
                datos.add(new Fila(j + 1, celdas));
            }
        }
        return new Tabla(cols, datos);
    }

    // ------------------------------------------------------------------ encabezado

    private static int contarColumnas(List<String> celdas) {
        Set<PlantillaUnificadaColumnas> vistas = new HashSet<>();
        for (String s : celdas) {
            PlantillaUnificadaColumnas c = PlantillaUnificadaColumnas.desdeEncabezado(s);
            if (c != null) vistas.add(c);
        }
        return vistas.size();
    }

    private static int contarColumnas(CeldaData[] celdas) {
        Set<PlantillaUnificadaColumnas> vistas = new HashSet<>();
        for (CeldaData cd : celdas) {
            if (cd != null && cd.texto != null) {
                PlantillaUnificadaColumnas c = PlantillaUnificadaColumnas.desdeEncabezado(cd.texto);
                if (c != null) vistas.add(c);
            }
        }
        return vistas.size();
    }

    private static Map<PlantillaUnificadaColumnas, Integer> mapearColumnas(List<String> enc) {
        Map<PlantillaUnificadaColumnas, Integer> cols = new EnumMap<>(PlantillaUnificadaColumnas.class);
        for (int c = 0; c < enc.size(); c++) {
            PlantillaUnificadaColumnas col = PlantillaUnificadaColumnas.desdeEncabezado(enc.get(c));
            if (col != null) cols.putIfAbsent(col, c);
        }
        return cols;
    }

    /**
     * Busca en las primeras 25 filas la fila con más columnas de la plantilla reconocidas (mínimo 3).
     * Devuelve las filas siguientes como datos, o null si no hay encabezado.
     */
    private Tabla ubicarEncabezado(List<Fila> filas, int[] puntajeOut) {
        int mejorIdx = -1;
        int mejorPuntaje = 0;
        for (int i = 0; i < Math.min(filas.size(), MAX_FILAS_BUSQUEDA_ENCABEZADO); i++) {
            int p = contarColumnas(filas.get(i).celdas);
            if (p >= MIN_COLUMNAS_PARA_ENCABEZADO && p > mejorPuntaje) {
                mejorPuntaje = p;
                mejorIdx = i;
            }
        }
        if (mejorIdx < 0) return null;
        Map<PlantillaUnificadaColumnas, Integer> cols = new EnumMap<>(PlantillaUnificadaColumnas.class);
        CeldaData[] enc = filas.get(mejorIdx).celdas;
        for (int c = 0; c < enc.length; c++) {
            if (enc[c] != null && enc[c].texto != null) {
                PlantillaUnificadaColumnas col = PlantillaUnificadaColumnas.desdeEncabezado(enc[c].texto);
                if (col != null) cols.putIfAbsent(col, c);
            }
        }
        puntajeOut[0] = mejorPuntaje;
        return new Tabla(cols, new ArrayList<>(filas.subList(mejorIdx + 1, filas.size())));
    }

    /** Estructura inválida: informa las columnas faltantes para mostrarlas al usuario. */
    public static class PlantillaInvalidaException extends IllegalArgumentException {
        private final List<String> faltantesObligatorias;
        private final List<String> faltantesOpcionales;

        public PlantillaInvalidaException(List<String> obligatorias, List<String> opcionales, String mensaje) {
            super(mensaje);
            this.faltantesObligatorias = obligatorias;
            this.faltantesOpcionales = opcionales;
        }

        public List<String> getFaltantesObligatorias() {
            return faltantesObligatorias;
        }

        public List<String> getFaltantesOpcionales() {
            return faltantesOpcionales;
        }
    }
}
