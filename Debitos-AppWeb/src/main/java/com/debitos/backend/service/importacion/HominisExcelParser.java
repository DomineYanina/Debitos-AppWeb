package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import static com.debitos.backend.service.importacion.base.AbstractDebitoParser.*;
import org.apache.poi.ss.usermodel.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser especializado para archivos de débitos de Medicina Prepaga Hominis S.A. (Código de cobertura 782).
 * Procesa archivos .xls y .xlsx con la estructura tabular de Hominis.
 */
@Component
public class HominisExcelParser implements DebitoFileParser {

    private static final Logger log = LoggerFactory.getLogger(HominisExcelParser.class);
    private static final DateTimeFormatter DATE_FMT_ISO = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter DATE_FMT_ARG = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Pattern PATTERN_782 = Pattern.compile("(?:^|\\D)782(?:\\D|$)");

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase();
        boolean esExcel = lower.endsWith(".xls") || lower.endsWith(".xlsx");
        if (!esExcel) return false;
        // Reconoce archivos cuyo nombre contenga el código 782 aislado o hominis
        return PATTERN_782.matcher(lower).find() || lower.contains("hominis");
    }

    @Override
    public int getPrioridad() {
        return 20;
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setOrigenTabular(true);
        doc.setCodigoCoberturaDetectada("782");
        doc.setNombreCoberturaDetectada("MEDICINA PREPAGA HOMINIS S.A.");

        // Intentar detectar punto de venta y número de factura desde el nombre del archivo (ej. "782 31-9487.xls")
        detectarFacturaDesdeNombre(doc, nombreArchivo);

        try (Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getSheetAt(0);

            // Mapeo dinámico de columnas por encabezado
            int colTipo = -1;
            int colCodigoPrestacion = -1;
            int colDescripcionPrestacion = -1;
            int colNombres = -1;
            int colApellidos = -1;
            int colAfiliado = -1;
            int colFecha = -1;
            int colImporteSolicitado = -1;
            int colDebito = -1;
            int colImporteReconocido = -1;
            int colNroFactura = -1;
            int colCodigoDebito = -1;
            int colMotivoDebito = -1;
            int colNota = -1;
            int colEmpresa = -1;
            RefacturaColumnIndices refCols = new RefacturaColumnIndices();
            int startRow = -1;

            for (int r = 0; r <= Math.min(10, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val == null) continue;
                    String up = val.toUpperCase().trim();

                    if (esColumnaMotivoDebitoEstandar(val)) {
                        refCols.colMotivoDebito = c;
                    } else if (esColumnaMotivoRefactura(val)) {
                        if (refCols.colMotivo == -1) refCols.colMotivo = c;
                    } else if (esColumnaComentarioRefactura(val)) {
                        if (refCols.colComentario == -1) refCols.colComentario = c;
                    } else if (esColumnaImporteRefactura(val)) {
                        if (refCols.colImporte == -1) refCols.colImporte = c;
                    } else if (up.equals("CODIGO_PRESTACION") || up.equals("COD_PRESTACION")) {
                        colCodigoPrestacion = c;
                    } else if (up.equals("DESCRIPCION_PRESTACION") || up.equals("DESC_PRESTACION")) {
                        colDescripcionPrestacion = c;
                    } else if (up.equals("NOMBRES")) {
                        colNombres = c;
                    } else if (up.equals("APELLIDOS")) {
                        colApellidos = c;
                    } else if (up.equals("AFILIADO") || up.equals("NRO_AFILIADO")) {
                        colAfiliado = c;
                    } else if (up.equals("FECHA_PRESTACION")) {
                        colFecha = c;
                    } else if (colFecha == -1 && up.equals("FECHA")) {
                        colFecha = c;
                    } else if (up.equals("IMPORTE_SOLICITADO")) {
                        colImporteSolicitado = c;
                    } else if (colImporteSolicitado == -1 && up.equals("TOTAL_SOLICITADO")) {
                        colImporteSolicitado = c;
                    } else if (up.equals("DEBITO")) {
                        colDebito = c;
                    } else if (colDebito == -1 && (up.equals("IMPORTE_DEBITO") || up.equals("TOTAL_DEBITO"))) {
                        colDebito = c;
                    } else if (up.equals("IMPORTE_RECONOCIDO")) {
                        colImporteReconocido = c;
                    } else if (colImporteReconocido == -1 && up.equals("TOTAL_RECONOCIDO")) {
                        colImporteReconocido = c;
                    } else if (up.equals("NRO_FACTURA") || up.equals("NUMERO_FACTURA") || up.equals("FACTURA")) {
                        colNroFactura = c;
                    } else if (up.equals("CODIGO_DEBITO") || up.equals("COD_DEBITO")) {
                        colCodigoDebito = c;
                    } else if (up.equals("CN_MOTIVO_DEBITO") || up.equals("MOTIVO_DEBITO") || up.equals("DESCRIPCION_DEBITO")) {
                        colMotivoDebito = c;
                    } else if (up.equals("NOTA") || up.equals("OBSERVACIONES")) {
                        colNota = c;
                    } else if (up.equals("EMPRESA")) {
                        colEmpresa = c;
                    } else if (up.equals("TIPO")) {
                        colTipo = c;
                    }
                }

                if (colCodigoPrestacion != -1 && colAfiliado != -1 && colDebito != -1) {
                    startRow = r + 1;
                    break;
                }
            }

            if (startRow == -1) {
                // Fallback a fila 1
                startRow = 1;
            }
            registrarColumnasEstandarizadasDetectadas(doc, refCols);

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            for (int r = startRow; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                String codigo = colCodigoPrestacion != -1 ? getCellString(row.getCell(colCodigoPrestacion)) : null;
                String descripcion = colDescripcionPrestacion != -1 ? getCellString(row.getCell(colDescripcionPrestacion)) : null;
                String nombres = colNombres != -1 ? getCellString(row.getCell(colNombres)) : null;
                String apellidos = colApellidos != -1 ? getCellString(row.getCell(colApellidos)) : null;
                String afiliado = colAfiliado != -1 ? getCellString(row.getCell(colAfiliado)) : null;
                LocalDate fecha = colFecha != -1 ? parsearFechaHominis(row.getCell(colFecha)) : null;
                BigDecimal facturado = colImporteSolicitado != -1 ? getCellBigDecimal(row.getCell(colImporteSolicitado)) : BigDecimal.ZERO;
                BigDecimal debitado = colDebito != -1 ? getCellBigDecimal(row.getCell(colDebito)) : BigDecimal.ZERO;
                BigDecimal abonado = colImporteReconocido != -1 ? getCellBigDecimal(row.getCell(colImporteReconocido)) : BigDecimal.ZERO;
                String nroFactura = colNroFactura != -1 ? getCellString(row.getCell(colNroFactura)) : null;
                String codDebito = colCodigoDebito != -1 ? getCellStringCodigoMotivo(row.getCell(colCodigoDebito)) : null;
                String motivoTexto = colMotivoDebito != -1 ? getCellStringCodigoMotivo(row.getCell(colMotivoDebito)) : null;
                String nota = colNota != -1 ? getCellString(row.getCell(colNota)) : null;

                // Si falta la factura en la cabecera del documento, tomarla del registro
                if (doc.getFacturaNumeroDetectado() == null && nroFactura != null && !nroFactura.isBlank()) {
                    try {
                        doc.setFacturaNumeroDetectado(Integer.parseInt(nroFactura.replaceAll("[^0-9]", "")));
                        if (doc.getFacturaLetraDetectada() == null) doc.setFacturaLetraDetectada("A");
                        if (doc.getFacturaTipoDetectada() == null) doc.setFacturaTipoDetectada("FAC");
                    } catch (Exception ignored) {}
                }

                // Omitir filas completamente vacías o sin importes
                if (afiliado == null && codigo == null && debitado.compareTo(BigDecimal.ZERO) == 0) {
                    continue;
                }

                // Armar paciente con formato "APELLIDOS, NOMBRES"
                String paciente;
                if (apellidos != null && !apellidos.isBlank() && nombres != null && !nombres.isBlank()) {
                    paciente = apellidos.trim() + ", " + nombres.trim();
                } else if (apellidos != null && !apellidos.isBlank()) {
                    paciente = apellidos.trim();
                } else if (nombres != null && !nombres.isBlank()) {
                    paciente = nombres.trim();
                } else {
                    paciente = null;
                }

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setSocio(afiliado);
                item.setPaciente(paciente);
                item.setFecha(fecha);
                item.setCodigo(codigo);
                item.setDescripcion(descripcion);
                item.setFacturado(facturado);
                item.setDebitado(debitado);
                item.setAbonado(abonado);
                item.setMotivoCodigo(codDebito);
                item.setMotivoTexto(motivoTexto != null ? motivoTexto : (codDebito != null ? "Motivo " + codDebito : null));
                item.setObservaciones(nota);
                aplicarRefacturaDesdeFilaExcel(item, row, refCols);

                doc.getItems().add(item);
                totalDebitado = totalDebitado.add(debitado);
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
        }

        return doc;
    }

    private void detectarFacturaDesdeNombre(DebitoDocumentoExtraidoDTO doc, String nombre) {
        if (nombre == null) return;
        // En nombres tipo "782 31-9487.xls", el patrón ptovta-numero está separado por guion
        Pattern p = Pattern.compile("(\\d{1,5})[-](\\d{1,8})");
        Matcher m = p.matcher(nombre);
        if (m.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(1)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaLetraDetectada("A");
            doc.setFacturaTipoDetectada("FAC");
        }
    }

    private LocalDate parsearFechaHominis(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.NUMERIC) {
            if (DateUtil.isCellDateFormatted(cell)) {
                Date d = cell.getDateCellValue();
                return d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
            } else {
                double d = cell.getNumericCellValue();
                if (d > 30000 && d < 70000) {
                    Date dateFromSerial = DateUtil.getJavaDate(d);
                    return dateFromSerial.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                }
            }
        } else if (cell.getCellType() == CellType.STRING) {
            String s = cell.getStringCellValue().trim();
            if (s.isEmpty()) return null;
            // 1. Probar ISO yyyy-MM-dd
            try {
                return LocalDate.parse(s, DATE_FMT_ISO);
            } catch (Exception ignored) {}
            // 2. Probar dd/MM/yyyy
            try {
                return LocalDate.parse(s, DATE_FMT_ARG);
            } catch (Exception ignored) {}
            // 3. Probar reemplazo / por -
            try {
                return LocalDate.parse(s.replace('/', '-'), DATE_FMT_ISO);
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
            double d = cell.getNumericCellValue();
            if (d == (long) d) return String.valueOf((long) d);
            return String.valueOf(d);
        }
        return null;
    }

    private BigDecimal getCellBigDecimal(Cell cell) {
        if (cell == null) return BigDecimal.ZERO;
        if (cell.getCellType() == CellType.NUMERIC) {
            return BigDecimal.valueOf(cell.getNumericCellValue());
        } else if (cell.getCellType() == CellType.STRING) {
            try {
                String s = cell.getStringCellValue().trim().replace("$", "").replace(" ", "").replace(".", "").replace(",", ".");
                return new BigDecimal(s);
            } catch (Exception ignored) {}
        }
        return BigDecimal.ZERO;
    }
}
