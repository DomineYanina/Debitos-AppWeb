package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import static com.debitos.backend.service.importacion.base.AbstractDebitoParser.*;
import org.apache.poi.ss.usermodel.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser especializado para archivos de liquidaciones y detalles de débitos de OSDE (Código 443).
 * Soporta archivos en formato CSV (.csv) y planillas de cálculo Excel (.xlsx y .xls).
 * Reconoce archivos cuyo nombre contenga el código "443" o la palabra "osde".
 */
@Component
public class OsdeExcelParser implements DebitoFileParser {

    private static final Logger log = LoggerFactory.getLogger(OsdeExcelParser.class);

    private static final Pattern PATTERN_443 = Pattern.compile("(?:^|\\D)443(?:\\D|$)");
    private static final Pattern FACTURA_NAME_PATTERN = Pattern.compile("(?:^|\\D)(\\d{1,5})[-_](\\d{1,8})(?:\\D|$)");
    private static final Pattern FACTURA_TEXT_PATTERN = Pattern.compile("(?:FACTURA)?\\s*(?:N[°º]|NUMERO)?\\s*[:.]?\\s*([A-Za-z])?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})", Pattern.CASE_INSENSITIVE);

    private static final DateTimeFormatter DATE_FMT_ARG = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATE_FMT_ISO = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter DATE_FMT_YYYYMMDD = DateTimeFormatter.ofPattern("yyyyMMdd");

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        if (nombreArchivo == null && contenido == null) return false;

        String lower = nombreArchivo != null ? nombreArchivo.toLowerCase().trim() : "";
        boolean coincideNombre = PATTERN_443.matcher(lower).find() || lower.contains("osde");

        boolean esExtensionSoportada = lower.endsWith(".csv") || lower.endsWith(".xlsx") || lower.endsWith(".xls");

        if (coincideNombre && (esExtensionSoportada || lower.isEmpty())) {
            return true;
        }

        // Inspección de contenido si el nombre no contiene 443 pero pudiera ser OSDE
        if (contenido != null && contenido.length > 20) {
            if (esCabeceraCsvOsde(contenido)) {
                return true;
            }
        }

        return false;
    }

    @Override
    public int getPrioridad() {
        return 20;
    }

    private boolean esCabeceraCsvOsde(byte[] contenido) {
        try {
            int len = Math.min(contenido.length, 1024);
            String headerSample = new String(contenido, 0, len, StandardCharsets.UTF_8).toUpperCase();
            return headerSample.contains("ID OSDE") ||
                   (headerSample.contains("TRAMITE") && headerSample.contains("AFILIADO") && headerSample.contains("PRESTACION MEDICAMENTO"));
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setOrigenTabular(true);
        doc.setCodigoCoberturaDetectada("443");
        doc.setNombreCoberturaDetectada("OSDE");

        detectarFacturaDesdeNombre(doc, nombreArchivo);

        byte[] bytes = inputStream.readAllBytes();
        boolean esExcel = esFormatoExcel(nombreArchivo, bytes);

        if (esExcel) {
            log.info("[OsdeExcelParser] Procesando como archivo Excel: {}", nombreArchivo);
            parsearExcel(doc, bytes);
        } else {
            log.info("[OsdeExcelParser] Procesando como archivo CSV: {}", nombreArchivo);
            parsearCsv(doc, bytes);
        }

        return doc;
    }

    private boolean esFormatoExcel(String nombreArchivo, byte[] bytes) {
        if (nombreArchivo != null) {
            String lower = nombreArchivo.toLowerCase().trim();
            if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
                return true;
            }
            if (lower.endsWith(".csv")) {
                return false;
            }
        }
        if (bytes != null && bytes.length >= 8) {
            // Magic bytes ZIP / XLSX: PK\u0003\u0004
            if (bytes[0] == 0x50 && bytes[1] == 0x4B && bytes[2] == 0x03 && bytes[3] == 0x04) {
                return true;
            }
            // Magic bytes OLE2 / XLS: 0xD0, 0xCF, 0x11, 0xE0
            if ((bytes[0] & 0xFF) == 0xD0 && (bytes[1] & 0xFF) == 0xCF && (bytes[2] & 0xFF) == 0x11 && (bytes[3] & 0xFF) == 0xE0) {
                return true;
            }
        }
        return false;
    }

    // =========================================================================
    // PARSING CSV (delimitado por coma o punto y coma)
    // =========================================================================

    private void parsearCsv(DebitoDocumentoExtraidoDTO doc, byte[] bytes) throws Exception {
        Charset charset = detectarCharset(bytes);
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(new ByteArrayInputStream(bytes), charset))) {
            String headerLine = reader.readLine();
            if (headerLine == null || headerLine.isBlank()) {
                log.warn("[OsdeExcelParser] Archivo CSV vacío");
                return;
            }

            char separador = headerLine.chars().filter(ch -> ch == ';').count() > headerLine.chars().filter(ch -> ch == ',').count() ? ';' : ',';
            List<String> headers = parsearFilaCsv(headerLine, separador);
            Map<String, Integer> colMap = construirMapaColumnas(headers);
            registrarColumnasEstandarizadasOsde(doc, colMap);

            BigDecimal totalDebitado = BigDecimal.ZERO;
            String line;
            int nroFila = 1;

            while ((line = reader.readLine()) != null) {
                nroFila++;
                if (line.isBlank()) continue;

                List<String> values = parsearFilaCsv(line, separador);
                if (values.isEmpty()) continue;

                String primeraCol = values.get(0).trim().toUpperCase();
                if (primeraCol.startsWith("TOTAL") || primeraCol.startsWith("RESUMEN") || primeraCol.startsWith("TRANSPORTE")) {
                    continue;
                }

                DebitoItemExtraidoDTO item = procesarFilaValores(nroFila, values, colMap, doc);
                if (item != null) {
                    doc.getItems().add(item);
                    if (item.getDebitado() != null && item.getDebitado().compareTo(BigDecimal.ZERO) > 0) {
                        totalDebitado = totalDebitado.add(item.getDebitado());
                    }
                }
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
            log.info("[OsdeExcelParser] CSV procesado. Items extraídos: {}, Total debitado: ${}", doc.getItems().size(), totalDebitado);
        }
    }

    private DebitoItemExtraidoDTO procesarFilaValores(int nroFila, List<String> values, Map<String, Integer> colMap, DebitoDocumentoExtraidoDTO doc) {
        String afiliado = getValorColumna(values, colMap, "AFILIADO");
        String nombreAfiliado = getValorColumna(values, colMap, "NOMBRE_AFILIADO");
        String fechaStr = getValorColumna(values, colMap, "FECHA");
        String codCirugia = getValorColumna(values, colMap, "COD_CIRUGIA");
        String codPah = getValorColumna(values, colMap, "PRESTACION_PAH");
        String nombrePrestacion = getValorColumna(values, colMap, "NOMBRE_PRESTACION");
        String facturadoStr = getValorColumna(values, colMap, "FACTURADO");
        String liquidadoStr = getValorColumna(values, colMap, "LIQUIDADO");
        String diferenciaStr = getValorColumna(values, colMap, "DIFERENCIA");
        String motivo = getValorColumna(values, colMap, "MOTIVO");
        String motivoDebitoOp = getValorColumna(values, colMap, "MOTIVO_DEBITO_OP");
        String estadoItem = getValorColumna(values, colMap, "ESTADO_ITEM");
        String nroFactura = getValorColumna(values, colMap, "FACTURA");
        String comentarioDebito = getValorColumna(values, colMap, "COMENTARIO_DEBITO");
        String motivoRefactura = getValorColumna(values, colMap, "MOTIVO_REFACTURA");
        String comentarioRefactura = getValorColumna(values, colMap, "COMENTARIO_REFACTURA");
        BigDecimal importeRefactura = parseBigDecimalNullable(getValorColumna(values, colMap, "IMPORTE_REFACTURA"));

        if (nroFactura != null && !nroFactura.isBlank() && doc.getFacturaNumeroDetectado() == null) {
            parsearFacturaDesdeTexto(doc, nroFactura);
        }

        BigDecimal facturado = parsearBigDecimal(facturadoStr);
        BigDecimal liquidado = parsearBigDecimal(liquidadoStr);
        BigDecimal diferencia = parsearBigDecimal(diferenciaStr);

        // Si la fila no tiene afiliado, código ni importe, se descarta
        if ((afiliado == null || afiliado.isBlank()) &&
            (codCirugia == null || codCirugia.isBlank()) &&
            (codPah == null || codPah.isBlank()) &&
            facturado.compareTo(BigDecimal.ZERO) == 0 &&
            liquidado.compareTo(BigDecimal.ZERO) == 0) {
            return null;
        }

        // Lógica de cálculo de débito en OSDE:
        // En OSDE, DIFERENCIA = FACTURADO - LIQUIDADO (o LIQUIDADO - FACTURADO con signo).
        // Si DIFERENCIA > 0, es un débito real retenido por OSDE.
        // Si DIFERENCIA <= 0 (ej. -.01 por centavos de redondeo o liquidado exacto), el débito es $0.00.
        // Si el estado es DEBITADO o RECHAZADO y liquidado es 0, el débito es el 100% de lo facturado.
        BigDecimal debitado = BigDecimal.ZERO;
        if (diferencia.compareTo(BigDecimal.ZERO) > 0) {
            debitado = diferencia;
        } else if (facturado.compareTo(BigDecimal.ZERO) > 0 && liquidado.compareTo(BigDecimal.ZERO) >= 0 && facturado.compareTo(liquidado) > 0) {
            debitado = facturado.subtract(liquidado);
        } else if (estadoItem != null && (estadoItem.equalsIgnoreCase("DEBITADO") || estadoItem.equalsIgnoreCase("RECHAZADO")) && liquidado.compareTo(BigDecimal.ZERO) == 0) {
            debitado = facturado;
        }

        LocalDate fecha = parsearLocalDate(fechaStr);

        DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
        item.setNumeroFila(nroFila);
        item.setSocio(afiliado != null ? afiliado.trim() : null);
        item.setPaciente(nombreAfiliado != null ? nombreAfiliado.trim() : null);
        item.setFecha(fecha);

        // Código: Asignar Nomenclador puro (341063) a codigo y PAH de OSDE (1341063) a codigoPrestador
        if (codCirugia != null && !codCirugia.isBlank()) {
            item.setCodigo(codCirugia.trim());
            if (codPah != null && !codPah.isBlank() && !codPah.trim().equalsIgnoreCase(codCirugia.trim())) {
                item.setCodigoPrestador(codPah.trim());
            }
        } else if (codPah != null && !codPah.isBlank()) {
            item.setCodigo(codPah.trim());
        }

        item.setDescripcion(nombrePrestacion != null ? nombrePrestacion.trim() : null);
        item.setFacturado(facturado);
        item.setAbonado(liquidado);
        item.setDebitado(debitado);

        if (motivoDebitoOp != null && !motivoDebitoOp.isBlank()) {
            item.setMotivoDebitoCodigoOperador(motivoDebitoOp.trim());
        }

        // Motivo original del financiador (para referencia/tooltip)
        if (motivo != null && !motivo.isBlank()) {
            item.setMotivoTexto(motivo.trim());
        } else if (estadoItem != null && !estadoItem.equalsIgnoreCase("APROBADO") && !estadoItem.isBlank()) {
            item.setMotivoTexto(estadoItem.trim());
        }

        // Comentario del débito: solo si el archivo incluye explícitamente una columna destinada a comentarios
        if (comentarioDebito != null && !comentarioDebito.isBlank()) {
            item.setObservaciones(comentarioDebito.trim());
        }
        if (motivoRefactura != null && !motivoRefactura.isBlank()) {
            item.setMotivoRefacturaTexto(motivoRefactura.trim());
        }
        if (comentarioRefactura != null && !comentarioRefactura.isBlank()) {
            item.setComentarioRefactura(comentarioRefactura.trim());
        }
        if (importeRefactura != null) {
            item.setImporteRefactura(importeRefactura);
        }

        return item;
    }

    private List<String> parsearFilaCsv(String line, char sep) {
        List<String> tokens = new ArrayList<>();
        StringBuilder sb = new StringBuilder();
        boolean insideQuotes = false;

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (insideQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    sb.append('"');
                    i++;
                } else {
                    insideQuotes = !insideQuotes;
                }
            } else if (c == sep && !insideQuotes) {
                tokens.add(sb.toString().trim());
                sb.setLength(0);
            } else {
                sb.append(c);
            }
        }
        tokens.add(sb.toString().trim());
        return tokens;
    }

    private Map<String, Integer> construirMapaColumnas(List<String> headers) {
        Map<String, Integer> map = new HashMap<>();
        for (int i = 0; i < headers.size(); i++) {
            String h = normalizarCabecera(headers.get(i));

            if (esColumnaMotivoDebitoEstandar(headers.get(i))) {
                map.put("MOTIVO_DEBITO_OP", i);
            } else if (esColumnaMotivoRefactura(headers.get(i))) {
                map.putIfAbsent("MOTIVO_REFACTURA", i);
            } else if (esColumnaComentarioRefactura(headers.get(i))) {
                map.putIfAbsent("COMENTARIO_REFACTURA", i);
            } else if (esColumnaImporteRefactura(headers.get(i))) {
                map.putIfAbsent("IMPORTE_REFACTURA", i);
            } else if (h.equals("AFILIADO") || h.equals("SOCIO") || h.equals("BENEFICIARIO") || h.equals("NRO AFILIADO") || h.equals("CARNET")) {
                map.putIfAbsent("AFILIADO", i);
            } else if (h.equals("NOMBRE AFILIADO") || h.equals("APELLIDO Y NOMBRE") || h.equals("PACIENTE") || h.equals("NOMBRE PACIENTE")) {
                map.putIfAbsent("NOMBRE_AFILIADO", i);
            } else if (h.contains("FECHA CONSUMO") || h.contains("FECHA PRESTAC") || h.equals("FECHA") || h.equals("FECHA DE PRESTACION")) {
                map.putIfAbsent("FECHA", i);
            } else if (h.contains("CIRUGIA") || h.contains("NOMENCLADOR") || h.equals("CODIGO") || h.equals("PRACTICA")) {
                map.putIfAbsent("COD_CIRUGIA", i);
            } else if (h.contains("PAH") || h.contains("PDH") || h.contains("PRESTACION MEDICAMENTO") || h.contains("COD PRESTADOR")) {
                map.putIfAbsent("PRESTACION_PAH", i);
            } else if (h.equals("NOMBRE") || h.equals("DESCRIPCION") || h.equals("NOMBRE PRESTACION") || h.equals("DETALLE")) {
                map.putIfAbsent("NOMBRE_PRESTACION", i);
            } else if (h.equals("TOTAL COMPROBANTE") || h.equals("TOTAL COMPROB") || h.equals("COMPROBANTE TOTAL")) {
                map.putIfAbsent("TOTAL_COMPROBANTE", i);
            } else if (h.equals("TOTA FACTURADO") || h.equals("TOTAL FACTURADO")) {
                map.putIfAbsent("TOTAL_FACTURADO", i);
            } else if (h.equals("TOTAL LIQUIDADO") || h.equals("TOTAL PAGADO") || h.equals("TOTAL ACREDITADO")) {
                map.putIfAbsent("TOTAL_LIQUIDADO", i);
            } else if (h.equals("IMPORTE FACTURADO") || h.equals("IMP.PRESENTADO") || h.equals("IMP PRESENTADO")
                    || h.equals("IMPORTE PRESENTADO") || h.equals("VALOR FACTURADO")
                    || ((h.contains("FACTURADO") || h.contains("PRESENTADO")) && !h.contains("TOTAL") && !h.contains("TOTA"))) {
                // Máxima prioridad a "IMPORTE FACTURADO", evitando columnas globales como "TOTA FACTURADO"
                if (h.equals("IMPORTE FACTURADO") || !map.containsKey("FACTURADO")) {
                    map.put("FACTURADO", i);
                }
            } else if (h.equals("IMPORTE LIQUIDADO") || h.equals("IMP.LIQUIDADO") || h.equals("IMP LIQUIDADO")
                    || h.equals("IMPORTE PAGADO") || h.equals("VALOR LIQUIDADO")
                    || ((h.contains("LIQUIDADO") || h.contains("ACREDITADO")) && !h.contains("TOTAL") && !h.contains("TOTA"))) {
                // Máxima prioridad a "IMPORTE LIQUIDADO", evitando columnas globales como "TOTAL LIQUIDADO"
                if (h.equals("IMPORTE LIQUIDADO") || !map.containsKey("LIQUIDADO")) {
                    map.put("LIQUIDADO", i);
                }
            } else if (h.equals("COMENTARIO DEBITO") || h.equals("COMENTARIOS DEBITO") || h.equals("COMENTARIO") || h.equals("COMENTARIOS") || h.equals("OBSERVACION") || h.equals("OBSERVACIONES")) {
                map.putIfAbsent("COMENTARIO_DEBITO", i);
            } else if (h.contains("DIFERENCIA") || h.contains("DEBITADO") || h.contains("DEBITO") || h.contains("AJUSTE")) {
                map.putIfAbsent("DIFERENCIA", i);
            } else if (h.equals("MOTIVO") || h.contains("CAUSAL")) {
                map.putIfAbsent("MOTIVO", i);
            } else if (h.contains("ESTADO ITEM") || h.equals("ESTADO")) {
                map.putIfAbsent("ESTADO_ITEM", i);
            } else if ((h.contains("FACTURA") || h.contains("COMPROBANTE")) && !h.contains("TOTAL") && !h.contains("TOTA")) {
                map.putIfAbsent("FACTURA", i);
            } else if (h.contains("TRANSACCION") || h.contains("AUTORIZACION")) {
                map.putIfAbsent("TRANSACCION", i);
            } else if (h.contains("ID OSDE")) {
                map.putIfAbsent("ID_OSDE", i);
            } else if (h.contains("ID CARGA")) {
                map.putIfAbsent("ID_CARGA", i);
            }
        }
        return map;
    }

    private String getValorColumna(List<String> values, Map<String, Integer> colMap, String key) {
        Integer idx = colMap.get(key);
        if (idx != null && idx >= 0 && idx < values.size()) {
            String v = values.get(idx);
            return (v != null && !v.isBlank()) ? v.trim() : null;
        }
        return null;
    }

    private String normalizarCabecera(String raw) {
        if (raw == null) return "";
        return raw.trim().toUpperCase()
            .replace("Á", "A").replace("É", "E").replace("Í", "I").replace("Ó", "O").replace("Ú", "U")
            .replaceAll("[^A-Z0-9 ./_-]", "")
            .trim();
    }

    private Charset detectarCharset(byte[] bytes) {
        // Chequeo de UTF-8 válido
        try {
            StandardCharsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(bytes));
            return StandardCharsets.UTF_8;
        } catch (Exception e) {
            return StandardCharsets.ISO_8859_1;
        }
    }

    // =========================================================================
    // PARSING EXCEL (.xlsx / .xls)
    // =========================================================================

    private void parsearExcel(DebitoDocumentoExtraidoDTO doc, byte[] bytes) throws Exception {
        try (Workbook workbook = WorkbookFactory.create(new ByteArrayInputStream(bytes))) {
            Sheet sheet = workbook.getSheetAt(0);

            // 1. Escanear primeras filas para detectar comprobante
            for (int r = 0; r < Math.min(15, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val != null) {
                        String up = val.toUpperCase().trim();
                        if (up.contains("FACTURA N") || up.contains("FACTURA:") || up.contains("COMPROBANTE")) {
                            parsearFacturaDesdeTexto(doc, val);
                            if (doc.getFacturaNumeroDetectado() == null && c + 1 < row.getLastCellNum()) {
                                parsearFacturaDesdeTexto(doc, getCellString(row.getCell(c + 1)));
                            }
                        }
                    }
                }
            }

            // 2. Localizar cabecera de grilla
            int startRow = -1;
            Map<String, Integer> colMap = new HashMap<>();

            for (int r = 0; r <= Math.min(25, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                List<String> cellValues = new ArrayList<>();
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    cellValues.add(getCellString(row.getCell(c)));
                }

                Map<String, Integer> mapCandidate = construirMapaColumnas(cellValues);
                if (mapCandidate.containsKey("AFILIADO") || mapCandidate.containsKey("FECHA") || mapCandidate.containsKey("COD_CIRUGIA")) {
                    colMap = mapCandidate;
                    registrarColumnasEstandarizadasOsde(doc, colMap);
                    startRow = r + 1;
                    break;
                }
            }

            if (startRow == -1) {
                startRow = 1;
            }

            BigDecimal totalDebitado = BigDecimal.ZERO;

            for (int r = startRow; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                List<String> values = new ArrayList<>();
                for (int c = 0; c < Math.max(row.getLastCellNum(), 45); c++) {
                    values.add(getCellString(row.getCell(c)));
                }

                DebitoItemExtraidoDTO item = procesarFilaValores(r + 1, values, colMap, doc);
                if (item != null) {
                    Integer colMotivoDebOpIdx = colMap.get("MOTIVO_DEBITO_OP");
                    if (colMotivoDebOpIdx != null && colMotivoDebOpIdx < row.getLastCellNum()) {
                        String codMotivoOp = getCellStringCodigoMotivo(row.getCell(colMotivoDebOpIdx));
                        if (codMotivoOp != null) item.setMotivoDebitoCodigoOperador(codMotivoOp);
                    }
                    Integer colMotivoIdx = colMap.get("MOTIVO");
                    if (colMotivoIdx != null && colMotivoIdx < row.getLastCellNum()) {
                        String codMotivo = getCellStringCodigoMotivo(row.getCell(colMotivoIdx));
                        if (codMotivo != null) item.setMotivoTexto(codMotivo);
                    }
                    Integer colMotivoRefIdx = colMap.get("MOTIVO_REFACTURA");
                    if (colMotivoRefIdx != null && colMotivoRefIdx < row.getLastCellNum()) {
                        String codMotivoRef = getCellStringCodigoMotivo(row.getCell(colMotivoRefIdx));
                        if (codMotivoRef != null) item.setMotivoRefacturaTexto(codMotivoRef);
                    }
                    Integer colImpRefIdx = colMap.get("IMPORTE_REFACTURA");
                    if (colImpRefIdx != null && colImpRefIdx < row.getLastCellNum()) {
                        item.setImporteRefactura(getCellBigDecimalNullable(row.getCell(colImpRefIdx)));
                    }
                    // Si la celda de fecha es de tipo numérico/fecha de POI
                    Integer colFechaIdx = colMap.get("FECHA");
                    if (colFechaIdx != null && colFechaIdx < row.getLastCellNum()) {
                        LocalDate excelDate = getCellDate(row.getCell(colFechaIdx));
                        if (excelDate != null) {
                            item.setFecha(excelDate);
                        }
                    }

                    doc.getItems().add(item);
                    if (item.getDebitado() != null && item.getDebitado().compareTo(BigDecimal.ZERO) > 0) {
                        totalDebitado = totalDebitado.add(item.getDebitado());
                    }
                }
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
            log.info("[OsdeExcelParser] Excel procesado. Items extraídos: {}, Total debitado: ${}", doc.getItems().size(), totalDebitado);
        }
    }

    // =========================================================================
    // UTILIDADES DE FORMATEO Y DETECCION
    // =========================================================================

    private void registrarColumnasEstandarizadasOsde(DebitoDocumentoExtraidoDTO doc, Map<String, Integer> colMap) {
        if (doc == null || colMap == null) return;
        if (colMap.containsKey("MOTIVO_DEBITO_OP")) doc.setColumnaMotivoDebitoDetectada(true);
        if (colMap.containsKey("MOTIVO_REFACTURA")) doc.setColumnaMotivoRefacturaDetectada(true);
        if (colMap.containsKey("COMENTARIO_REFACTURA")) doc.setColumnaComentarioRefacturaDetectada(true);
        if (colMap.containsKey("IMPORTE_REFACTURA")) doc.setColumnaImporteRefacturaDetectada(true);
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
            log.info("[OsdeExcelParser] Factura detectada desde nombre: Tipo={}, Letra={}, PtoVta={}, Numero={}",
                doc.getFacturaTipoDetectada(), doc.getFacturaLetraDetectada(), doc.getFacturaPtoVtaDetectado(), doc.getFacturaNumeroDetectado());
        }
    }

    private void parsearFacturaDesdeTexto(DebitoDocumentoExtraidoDTO doc, String raw) {
        if (raw == null || raw.isBlank()) return;
        Matcher m = FACTURA_TEXT_PATTERN.matcher(raw.trim());
        if (m.find()) {
            String letra = m.group(1) != null ? m.group(1).toUpperCase() : "A";
            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(3)));
            doc.setFacturaTipoDetectada("FAC");
            log.info("[OsdeExcelParser] Factura detectada desde texto: {}-000{}-0000{}",
                letra, doc.getFacturaPtoVtaDetectado(), doc.getFacturaNumeroDetectado());
        }
    }

    private BigDecimal parsearBigDecimal(String raw) {
        if (raw == null || raw.isBlank()) return BigDecimal.ZERO;
        try {
            String s = raw.trim().replace("$", "").replace(" ", "");
            // Manejar notaciones con coma decimal o formato europeo
            if (s.contains(",") && !s.contains(".")) {
                s = s.replace(",", ".");
            } else if (s.contains(".") && s.contains(",")) {
                if (s.indexOf(".") < s.indexOf(",")) {
                    s = s.replace(".", "").replace(",", ".");
                } else {
                    s = s.replace(",", "");
                }
            }
            // Manejo de decimales sin cero a la izquierda: ".00" -> "0.00", "-.01" -> "-0.01"
            if (s.startsWith(".")) {
                s = "0" + s;
            } else if (s.startsWith("-.")) {
                s = "-0." + s.substring(2);
            } else if (s.startsWith("+.")) {
                s = "0." + s.substring(2);
            }
            return new BigDecimal(s);
        } catch (Exception e) {
            return BigDecimal.ZERO;
        }
    }

    private LocalDate parsearLocalDate(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String s = raw.trim();
        if (s.contains("/")) {
            try {
                return LocalDate.parse(s, DATE_FMT_ARG);
            } catch (Exception ignored) {}
        } else if (s.contains("-")) {
            try {
                return LocalDate.parse(s, DATE_FMT_ISO);
            } catch (Exception ignored) {}
        } else if (s.length() == 8 && s.chars().allMatch(Character::isDigit)) {
            try {
                return LocalDate.parse(s, DATE_FMT_YYYYMMDD);
            } catch (Exception ignored) {}
        }
        return null;
    }

    private String getCellString(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.STRING) {
            String s = cell.getStringCellValue().trim();
            return s.isEmpty() ? null : s;
        } else if (cell.getCellType() == CellType.NUMERIC) {
            if (DateUtil.isCellDateFormatted(cell)) {
                Date d = cell.getDateCellValue();
                if (d != null) {
                    return d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate().format(DATE_FMT_ARG);
                }
            }
            double d = cell.getNumericCellValue();
            if (d == (long) d) return String.valueOf((long) d);
            return String.valueOf(d);
        } else if (cell.getCellType() == CellType.FORMULA) {
            try {
                return cell.getStringCellValue();
            } catch (Exception e) {
                return String.valueOf(cell.getNumericCellValue());
            }
        }
        return null;
    }

    private LocalDate getCellDate(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            Date d = cell.getDateCellValue();
            if (d != null) {
                return d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
            }
        }
        return parsearLocalDate(getCellString(cell));
    }
}
