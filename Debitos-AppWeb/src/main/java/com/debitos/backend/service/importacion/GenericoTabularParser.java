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

@Component
public class GenericoTabularParser implements DebitoFileParser {

    private static final Logger log = LoggerFactory.getLogger(GenericoTabularParser.class);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase();
        return lower.endsWith(".xlsx") || lower.endsWith(".xls");
    }

    @Override
    public int getPrioridad() {
        return -100; // Prioridad más baja: solo fallback final
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setOrigenTabular(true);
        doc.setNombreCoberturaDetectada("COBERTURA NO ESPECIFICADA");
        parsearFacturaDesdeNombre(doc, nombreArchivo);

        try (Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getSheetAt(0);

            // Identificar índices de columnas dinámicamente
            int colSocio = -1;
            int colPaciente = -1;
            int colFecha = -1;
            int colCodigo = -1;
            int colFacturado = -1;
            int colDebitado = -1;
            int colMotivo = -1;
            int colObservaciones = -1;
            RefacturaColumnIndices refCols = new RefacturaColumnIndices();
            int startRow = -1;

            for (int r = 0; r <= Math.min(25, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val == null) continue;
                    String up = val.toUpperCase();
                    if (esColumnaMotivoDebitoEstandar(val)) {
                        refCols.colMotivoDebito = c;
                    } else if (esColumnaMotivoRefactura(val)) {
                        if (refCols.colMotivo == -1) refCols.colMotivo = c;
                    } else if (esColumnaComentarioRefactura(val)) {
                        if (refCols.colComentario == -1) refCols.colComentario = c;
                    } else if (esColumnaImporteRefactura(val)) {
                        if (refCols.colImporte == -1) refCols.colImporte = c;
                    } else if (colSocio == -1 && (up.contains("SOCIO") || up.contains("AFILIADO") || up.contains("CARNET") || up.contains("ASOCIADO"))) {
                        colSocio = c;
                    } else if (colPaciente == -1 && (up.contains("PACIENTE") || up.contains("NOMBRE") || up.contains("BENEFICIARIO"))) {
                        colPaciente = c;
                    } else if (colFecha == -1 && (up.contains("FECHA"))) {
                        colFecha = c;
                    } else if (colCodigo == -1 && (up.contains("CODIGO") || up.contains("PRACTICA") || up.contains("PRESTACION") || up.contains("NOMENCLADOR"))) {
                        colCodigo = c;
                    } else if (colFacturado == -1 && (up.contains("FACTURADO") || up.contains("PRESENTADO") || up.contains("SOLICITADO")) && !esColumnaRefactura(val)) {
                        colFacturado = c;
                    } else if (colDebitado == -1 && (up.contains("DEBIT") || up.contains("AJUSTE") || up.contains("DIFERENCIA")) && !esColumnaRefactura(val) && !esColumnaMotivoDebitoEstandar(val)) {
                        colDebitado = c;
                    } else if (colObservaciones == -1 && (up.contains("OBSERVAC") || up.contains("COMENTARIO")) && !esColumnaRefactura(val)) {
                        colObservaciones = c;
                    } else if (colMotivo == -1 && (up.contains("MOTIVO") || up.contains("CONCEPTO")) && !esColumnaRefactura(val) && !esColumnaMotivoDebitoEstandar(val)) {
                        colMotivo = c;
                    }
                }
                if (colFecha != -1 && (colSocio != -1 || colCodigo != -1) && colDebitado != -1) {
                    startRow = r + 1;
                    break;
                }
            }

            if (startRow == -1) startRow = 1;
            registrarColumnasEstandarizadasDetectadas(doc, refCols);

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            for (int r = startRow; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                String socio = colSocio != -1 ? getCellString(row.getCell(colSocio)) : null;
                String paciente = colPaciente != -1 ? getCellString(row.getCell(colPaciente)) : null;
                LocalDate fecha = colFecha != -1 ? getCellDate(row.getCell(colFecha)) : null;
                String codigo = colCodigo != -1 ? getCellString(row.getCell(colCodigo)) : null;
                BigDecimal facturado = colFacturado != -1 ? getCellBigDecimal(row.getCell(colFacturado)) : BigDecimal.ZERO;
                BigDecimal debitado = colDebitado != -1 ? getCellBigDecimal(row.getCell(colDebitado)) : BigDecimal.ZERO;
                String motivo = colMotivo != -1 ? getCellStringCodigoMotivo(row.getCell(colMotivo)) : null;
                String observaciones = colObservaciones != -1 ? getCellString(row.getCell(colObservaciones)) : null;

                if (socio == null && paciente == null && codigo == null && debitado.compareTo(BigDecimal.ZERO) == 0) {
                    continue;
                }

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setSocio(socio);
                item.setPaciente(paciente);
                item.setFecha(fecha);
                item.setCodigo(codigo);
                item.setFacturado(facturado);
                item.setDebitado(debitado);
                item.setMotivoTexto(motivo);
                if (observaciones != null && !observaciones.isBlank()) {
                    item.setObservaciones(observaciones.trim());
                }
                aplicarRefacturaDesdeFilaExcel(item, row, refCols);

                doc.getItems().add(item);
                totalDebitado = totalDebitado.add(debitado);
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
        }

        return doc;
    }

    private void parsearFacturaDesdeNombre(DebitoDocumentoExtraidoDTO doc, String nombre) {
        if (nombre == null) return;
        // Priorizar formato estándar ptovta-numero con guion (ej. "782 31-9487.xls" -> 31-9487)
        Pattern pGuion = Pattern.compile("(\\d{1,5})[-](\\d{1,8})");
        Matcher mGuion = pGuion.matcher(nombre);
        if (mGuion.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(mGuion.group(1)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(mGuion.group(2)));
            doc.setFacturaLetraDetectada("A");
            doc.setFacturaTipoDetectada("FAC");
            return;
        }

        Pattern p = Pattern.compile("(\\d{1,5})[-_ ]+(\\d{1,8})");
        Matcher m = p.matcher(nombre);
        if (m.find()) {
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(1)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaLetraDetectada("B");
            doc.setFacturaTipoDetectada("FAC");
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

    private LocalDate getCellDate(Cell cell) {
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
            try {
                return LocalDate.parse(s, DATE_FMT);
            } catch (Exception ignored) {}
        }
        return null;
    }
}
