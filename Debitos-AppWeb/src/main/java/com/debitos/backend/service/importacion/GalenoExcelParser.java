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
 * Parser especializado para archivos de débitos de Galeno Argentina S.A. (Código de cobertura 770).
 * Procesa archivos .xls y .xlsx con el formato de liquidación de Galeno.
 */
@Component
public class GalenoExcelParser implements DebitoFileParser {

    private static final Logger log = LoggerFactory.getLogger(GalenoExcelParser.class);
    private static final DateTimeFormatter DATE_FMT_ARG = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATE_FMT_ISO = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        return soporta(nombreArchivo, contenido, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase().trim();
        boolean esExcel = lower.endsWith(".xls") || lower.endsWith(".xlsx");
        if (!esExcel) return false;
        if (codigoCoberturaHint != null && "770".equals(codigoCoberturaHint.trim())) {
            return true;
        }
        // Reconoce archivos cuyo nombre contenga 770 aislado o galeno
        return com.debitos.backend.service.importacion.base.AbstractDebitoParser.contieneCodigoCoberturaAislado(lower, "770")
                || lower.contains("galeno");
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
        doc.setCodigoCoberturaDetectada("770");
        doc.setNombreCoberturaDetectada("GALENO ARGENTINA S.A.");

        // Intentar detectar punto de venta y número de factura desde el nombre del archivo (ej. "770 31-1945 6510816.xls")
        detectarFacturaDesdeNombre(doc, nombreArchivo);

        try (Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getSheetAt(0);

            // 1. Extraer factura de las primeras filas (ej. "Referencia: FCE A-0031-00001945")
            for (int r = 0; r < Math.min(6, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val != null && val.toUpperCase().contains("REFERENCIA:")) {
                        parsearFacturaDetectada(doc, val);
                        break;
                    }
                }
            }

            // Si el nombre de la hoja tiene la factura (ej: "A-0031-00001945")
            if (doc.getFacturaNumeroDetectado() == null) {
                parsearFacturaDetectada(doc, sheet.getSheetName());
            }

            // 2. Localizar cabecera de grilla dinámicamente
            int colFecha = 0;
            int colAsociado = 1;
            int colPaciente = 2;
            int colObservacion = -1;
            int colMotivo = -1;
            int colComentario = -1;
            int colPractica = 6;
            int colDescripcion = 8;
            int colCantidad = 10;
            int colImporte = 11;
            RefacturaColumnIndices refCols = new RefacturaColumnIndices();
            int startRow = -1;

            for (int r = 0; r <= Math.min(10, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                boolean esFilaEncabezado = false;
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
                    } else if (up.contains("ASOCIADO") || up.contains("AFILIADO")) {
                        colAsociado = c;
                        esFilaEncabezado = true;
                    } else if (up.contains("APELLIDO") || up.contains("PACIENTE")) {
                        colPaciente = c;
                        esFilaEncabezado = true;
                    } else if (up.equals("FECHA")) {
                        colFecha = c;
                    } else if (up.contains("OBSERVAC") && !esColumnaRefactura(val)) {
                        colObservacion = c;
                    } else if (colMotivo == -1 && up.contains("MOTIVO") && !esColumnaRefactura(val)) {
                        colMotivo = c;
                    } else if (colComentario == -1 && up.contains("COMENTARIO") && !esColumnaRefactura(val)) {
                        colComentario = c;
                    } else if (up.equals("PRACTICA") || up.equals("CODIGO")) {
                        colPractica = c;
                    } else if (up.equals("DESCRIPCIÓN") || up.equals("DESCRIPCION")) {
                        colDescripcion = c;
                    } else if (up.equals("CANTIDAD")) {
                        colCantidad = c;
                    } else if ((up.equals("IMPORTE") || up.equals("DEBITO") || up.contains("IMPORTE") || up.contains("DEBITADO")) && !esColumnaRefactura(val)) {
                        colImporte = c;
                    }
                }

                if (esFilaEncabezado) {
                    startRow = r + 1;
                    break;
                }
            }

            if (startRow == -1) {
                startRow = 5; // Default observado en plantilla Galeno
            }
            if (colObservacion == -1 && colMotivo == -1) {
                colObservacion = 3; // Posición estándar de Observación en plantilla Galeno
            }
            registrarColumnasEstandarizadasDetectadas(doc, refCols);

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            for (int r = startRow; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                // Detectar si llegamos a las filas de totales del pie (ej: "Total Monto Exento:", "Total Debitado:")
                boolean esPieDeTotales = false;
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String cellVal = getCellString(row.getCell(c));
                    if (cellVal != null && (cellVal.toUpperCase().contains("TOTAL MONTO") || cellVal.toUpperCase().contains("TOTAL DEBITADO"))) {
                        esPieDeTotales = true;
                        break;
                    }
                }
                if (esPieDeTotales) {
                    // Fin de los débitos de la liquidación
                    break;
                }

                String asociado = getCellString(row.getCell(colAsociado));
                String paciente = getCellString(row.getCell(colPaciente));
                String practica = getCellString(row.getCell(colPractica));

                // Si no hay asociado, paciente ni práctica, es fila vacía o de separación
                if ((asociado == null || asociado.isBlank()) &&
                    (paciente == null || paciente.isBlank()) &&
                    (practica == null || practica.isBlank())) {
                    continue;
                }

                LocalDate fecha = getCellDate(row.getCell(colFecha));
                String observacion = colObservacion != -1 ? getCellStringCodigoMotivo(row.getCell(colObservacion)) : null;
                String motivoCol = colMotivo != -1 ? getCellStringCodigoMotivo(row.getCell(colMotivo)) : null;
                String descripcion = getCellString(row.getCell(colDescripcion));
                // Columna 11 es el importe debitado real (Columna 10 es cantidad)
                BigDecimal debitado = getCellBigDecimal(row.getCell(colImporte));

                if (practica != null) {
                    practica = practica.trim();
                }
                if (descripcion != null) {
                    descripcion = descripcion.trim();
                }

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setSocio(asociado);
                item.setPaciente(paciente);
                item.setFecha(fecha);
                item.setCodigo(practica);
                item.setDescripcion(descripcion);
                item.setFacturado(BigDecimal.ZERO); // Galeno informa el importe debitado
                item.setDebitado(debitado);
                String observacionLimpia = observacion != null && !observacion.isBlank() ? observacion.trim() : null;
                String motivoLimpio = motivoCol != null && !motivoCol.isBlank() ? motivoCol.trim() : observacionLimpia;
                String comentario = colComentario != -1 ? getCellString(row.getCell(colComentario)) : null;
                String comentarioLimpio = comentario != null && !comentario.isBlank() ? comentario.trim() : null;
                String comentarioDebito = comentarioLimpio != null ? comentarioLimpio : observacionLimpia;
                item.setMotivoTexto(motivoLimpio);
                if (comentarioDebito != null) {
                    item.setObservaciones(comentarioDebito);
                }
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
        // En nombres tipo "770 31-1945 6510816.xls", buscar patrón ptovta-numero con guión
        Pattern p = Pattern.compile("(\\d{1,5})[-](\\d{1,8})");
        Matcher m = p.matcher(nombre);
        if (m.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(1)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaLetraDetectada("A");
            doc.setFacturaTipoDetectada("FCE");
        }
    }

    private void parsearFacturaDetectada(DebitoDocumentoExtraidoDTO doc, String raw) {
        if (raw == null) return;
        Pattern p = Pattern.compile("(?:FCE|FAC|FC)?\\s*([A-Za-z])?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})", Pattern.CASE_INSENSITIVE);
        Matcher m = p.matcher(raw.trim());
        if (m.find()) {
            String letra = m.group(1) != null ? m.group(1).toUpperCase() : "A";
            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(3)));
            doc.setFacturaTipoDetectada("FCE");
        }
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
        } else if (cell.getCellType() == CellType.FORMULA) {
            try {
                String s = cell.getStringCellValue().trim();
                return s.isEmpty() ? null : s;
            } catch (Exception e) {
                try {
                    double d = cell.getNumericCellValue();
                    if (d == (long) d) return String.valueOf((long) d);
                    return String.valueOf(d);
                } catch (Exception ignored) {}
            }
        }
        return null;
    }

    private BigDecimal getCellBigDecimal(Cell cell) {
        if (cell == null) return BigDecimal.ZERO;
        if (cell.getCellType() == CellType.NUMERIC) {
            return BigDecimal.valueOf(cell.getNumericCellValue());
        } else if (cell.getCellType() == CellType.FORMULA) {
            try {
                return BigDecimal.valueOf(cell.getNumericCellValue());
            } catch (Exception e) {
                try {
                    return parsearBigDecimalString(cell.getStringCellValue());
                } catch (Exception ignored) {}
            }
        } else if (cell.getCellType() == CellType.STRING) {
            return parsearBigDecimalString(cell.getStringCellValue());
        }
        return BigDecimal.ZERO;
    }

    private BigDecimal parsearBigDecimalString(String raw) {
        if (raw == null || raw.isBlank()) return BigDecimal.ZERO;
        try {
            String s = raw.trim().replace("$", "").replace(" ", "");
            if (s.contains(",") && s.contains(".")) {
                s = s.replace(".", "").replace(",", ".");
            } else if (s.contains(",")) {
                s = s.replace(",", ".");
            }
            return new BigDecimal(s);
        } catch (Exception ignored) {}
        return BigDecimal.ZERO;
    }

    private LocalDate getCellDate(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.NUMERIC) {
            if (DateUtil.isCellDateFormatted(cell)) {
                Date d = cell.getDateCellValue();
                return d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
            } else {
                // Serial de Excel (ej: 46245.0 -> 2026-08-11)
                double d = cell.getNumericCellValue();
                if (d > 30000 && d < 70000) {
                    Date dateFromSerial = DateUtil.getJavaDate(d);
                    return dateFromSerial.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                }
            }
        } else if (cell.getCellType() == CellType.STRING) {
            String s = cell.getStringCellValue().trim();
            if (s.isEmpty()) return null;
            try {
                return LocalDate.parse(s, DATE_FMT_ARG);
            } catch (Exception ignored) {}
            try {
                return LocalDate.parse(s, DATE_FMT_ISO);
            } catch (Exception ignored) {}
        }
        return null;
    }
}
