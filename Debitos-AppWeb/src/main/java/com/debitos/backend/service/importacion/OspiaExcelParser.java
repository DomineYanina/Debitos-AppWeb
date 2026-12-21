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
 * Parser especializado para archivos de débitos de OSPIA (Obra Social del Personal de la Industria de la Alimentación, Código 477).
 * Procesa archivos .xls y .xlsx generados o exportados de planillas de Ajuste de Facturación de OSPIA.
 */
@Component
public class OspiaExcelParser implements DebitoFileParser {

    private static final Logger log = LoggerFactory.getLogger(OspiaExcelParser.class);
    private static final DateTimeFormatter DATE_FMT_ARG = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATE_FMT_ISO = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private static final Pattern PATTERN_477 = Pattern.compile("(?:^|\\D)477(?:\\D|$)");
    private static final Pattern DNI_PATTERN = Pattern.compile("(?:D\\.?N\\.?I\\.?|DOCUMENTO)?\\s*[:.]?\\s*(\\d{7,10})", Pattern.CASE_INSENSITIVE);
    private static final Pattern DATE_DAY_MONTH_PATTERN = Pattern.compile("\\b(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?\\b");
    private static final Pattern FACTURA_NAME_PATTERN = Pattern.compile("(?:([A-Za-z])[-_ ]+)?(\\d{1,5})[-_ ]+(\\d{1,8})");
    private static final Pattern FACTURA_CELL_PATTERN = Pattern.compile("(?:FACTURA)?\\s*(?:N[°º]|NUMERO)?\\s*[:.]?\\s*([A-Za-z])?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})", Pattern.CASE_INSENSITIVE);

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase().trim();
        boolean esExcel = lower.endsWith(".xls") || lower.endsWith(".xlsx");
        if (!esExcel) return false;
        // Reconoce archivos cuyo nombre contenga el código 477 aislado o ospia
        return PATTERN_477.matcher(lower).find() || lower.contains("ospia");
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
        doc.setCodigoCoberturaDetectada("477");
        doc.setNombreCoberturaDetectada("OSPIA PROVINCIA DE BUENOS AIRES");

        // Intentar detectar punto de venta y número de factura desde el nombre del archivo (ej. "477 31-3782.xlsx")
        detectarFacturaDesdeNombre(doc, nombreArchivo);

        try (Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getSheetAt(0);

            Integer anioPeriodoDetectado = null;

            // 1. Escanear primeras filas para metadatos (Factura, Período, etc.)
            for (int r = 0; r < Math.min(15, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val == null) continue;
                    String up = val.toUpperCase().trim();

                    if (up.contains("FACTURA N") || up.contains("FACTURA:") || up.contains("FACTURA N°")) {
                        parsearFacturaDesdeCelda(doc, val);
                        // También revisar celda contigua si existe
                        if (doc.getFacturaNumeroDetectado() == null && c + 1 < row.getLastCellNum()) {
                            String nextVal = getCellString(row.getCell(c + 1));
                            parsearFacturaDesdeCelda(doc, nextVal);
                        }
                    }

                    // Intentar extraer año del período si aparece (ej: "Septiembre 2026")
                    Matcher my = Pattern.compile("\\b(20\\d{2})\\b").matcher(val);
                    if (my.find()) {
                        anioPeriodoDetectado = Integer.parseInt(my.group(1));
                    }
                }
            }

            // 2. Mapeo dinámico de columnas por encabezado
            int colPractica = -1;
            int colBeneficiario = -1;
            int colDni = -1;
            int colMotivo = -1;
            int colComentario = -1;
            int colFacturado = -1;
            int colDebitado = -1;
            int colAcreditado = -1;
            int colFecha = -1;
            int colCodigo = -1;
            RefacturaColumnIndices refCols = new RefacturaColumnIndices();
            int startRow = -1;

            for (int r = 0; r <= Math.min(25, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                // Evitar filas de metadatos superiores que contengan Factura o Prestador
                boolean esFilaMetadatos = false;
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String v = getCellString(row.getCell(c));
                    if (v != null && (v.toUpperCase().contains("FACTURA N") || v.toUpperCase().contains("PRESTADOR:"))) {
                        esFilaMetadatos = true;
                        break;
                    }
                }
                if (esFilaMetadatos) continue;

                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val == null) continue;
                    String up = normalizarTexto(val);

                    if (esColumnaMotivoDebitoEstandar(val)) {
                        refCols.colMotivoDebito = c;
                    } else if (esColumnaMotivoRefactura(val)) {
                        if (refCols.colMotivo == -1) refCols.colMotivo = c;
                    } else if (esColumnaComentarioRefactura(val)) {
                        if (refCols.colComentario == -1) refCols.colComentario = c;
                    } else if (esColumnaImporteRefactura(val)) {
                        if (refCols.colImporte == -1) refCols.colImporte = c;
                    } else if (colPractica == -1 && (up.equals("PRACTICA") || up.equals("DETALLE") || up.equals("CONCEPTO") || up.contains("DESCRIPCION"))) {
                        colPractica = c;
                    } else if (colBeneficiario == -1 && (up.equals("BENEFICIARIO") || up.equals("PACIENTE") || up.equals("AFILIADO") || up.contains("APELLIDO"))) {
                        colBeneficiario = c;
                    } else if (colDni == -1 && (up.equals("DNI") || up.equals("DOCUMENTO") || up.contains("NRO DOC"))) {
                        colDni = c;
                    } else if (colMotivo == -1 && up.contains("MOTIVO") && !esColumnaRefactura(val)) {
                        colMotivo = c;
                    } else if (colComentario == -1 && (up.contains("COMENTARIO") || up.contains("OBSERVAC")) && !esColumnaRefactura(val)) {
                        colComentario = c;
                    } else if (colFacturado == -1 && (up.contains("FACTURADO") || up.contains("PRESENTADO") || up.contains("SOLICITADO")) && !esColumnaRefactura(val)) {
                        colFacturado = c;
                    } else if (colDebitado == -1 && (up.contains("DEBITADO") || up.contains("DEBITO") || up.contains("AJUSTE") || up.contains("DIFERENCIA")) && !esColumnaRefactura(val)) {
                        colDebitado = c;
                    } else if (colAcreditado == -1 && (up.contains("ACREDITADO") || up.contains("PAGADO") || up.contains("LIQUIDADO") || up.contains("RECONOCIDO")) && !esColumnaRefactura(val)) {
                        colAcreditado = c;
                    } else if (colFecha == -1 && up.contains("FECHA")) {
                        colFecha = c;
                    } else if (colCodigo == -1 && (up.equals("CODIGO") || up.equals("COD_PRESTACION"))) {
                        colCodigo = c;
                    }
                }

                // Si encontramos al menos la columna de debitado y una columna descriptiva
                if (colDebitado != -1 && (colPractica != -1 || colBeneficiario != -1)) {
                    startRow = r + 1;
                    break;
                }
            }

            // Fallback por posición si no se identificaron encabezados
            if (startRow == -1) {
                startRow = 1;
                colPractica = 0;
                colBeneficiario = 1;
                colMotivo = 2;
                colFacturado = 3;
                colDebitado = 4;
                colAcreditado = 5;
            }
            registrarColumnasEstandarizadasDetectadas(doc, refCols);

            log.info("[OspiaExcelParser] Mapeo de columnas: Practica={}, Beneficiario={}, DNI={}, Motivo={}, Facturado={}, Debitado={}, Acreditado={}, startRow={}",
                colPractica, colBeneficiario, colDni, colMotivo, colFacturado, colDebitado, colAcreditado, startRow);

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            // 3. Procesamiento de filas
            for (int r = startRow; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                String practica = colPractica != -1 ? getCellString(row.getCell(colPractica)) : null;
                String beneficiarioRaw = colBeneficiario != -1 ? getCellString(row.getCell(colBeneficiario)) : null;
                String dniRaw = colDni != -1 ? getCellString(row.getCell(colDni)) : null;
                String motivoRaw = colMotivo != -1 ? getCellStringCodigoMotivo(row.getCell(colMotivo)) : null;
                String codigo = colCodigo != -1 ? getCellString(row.getCell(colCodigo)) : null;

                BigDecimal facturado = colFacturado != -1 ? getCellBigDecimal(row.getCell(colFacturado)) : BigDecimal.ZERO;
                BigDecimal debitado = colDebitado != -1 ? getCellBigDecimal(row.getCell(colDebitado)) : BigDecimal.ZERO;
                BigDecimal acreditado = colAcreditado != -1 ? getCellBigDecimal(row.getCell(colAcreditado)) : BigDecimal.ZERO;

                // Verificar si es fila de resumen (TRANSPORTE o TOTAL)
                if (esFilaResumen(practica, beneficiarioRaw, motivoRaw)) {
                    continue;
                }

                // Omitir si la fila está vacía o el importe debitado es cero sin práctica
                if (debitado.compareTo(BigDecimal.ZERO) == 0 && (practica == null || practica.isBlank()) && (beneficiarioRaw == null || beneficiarioRaw.isBlank())) {
                    continue;
                }

                // Extracción inteligente de DNI y Nombre del paciente
                String dni = dniRaw != null && !dniRaw.isBlank() ? extraerSoloDigitos(dniRaw) : null;
                String paciente = null;

                if (beneficiarioRaw != null && !beneficiarioRaw.isBlank()) {
                    Matcher dm = DNI_PATTERN.matcher(beneficiarioRaw);
                    if (dm.find()) {
                        if (dni == null) {
                            dni = dm.group(1);
                        }
                        // Limpiar el DNI del nombre del paciente
                        paciente = beneficiarioRaw.substring(0, dm.start()) + beneficiarioRaw.substring(dm.end());
                        paciente = paciente.replace("D.N.I.", "").replace("DNI", "").replace(":", "").trim();
                    } else {
                        paciente = beneficiarioRaw.trim();
                    }
                }

                // Fallback: si no vino beneficiario en su columna, buscar en la práctica (ej: "Marinero Joaquin 27/8(Dni 57523494)...")
                if ((dni == null || paciente == null || paciente.isBlank()) && practica != null) {
                    Matcher dm = DNI_PATTERN.matcher(practica);
                    if (dm.find()) {
                        if (dni == null) {
                            dni = dm.group(1);
                        }
                        if (paciente == null || paciente.isBlank()) {
                            // Extraer el nombre antes de la fecha o del DNI
                            String preDni = practica.substring(0, dm.start()).trim();
                            // Quitar paréntesis residuales o fechas (ej: "Marinero Joaquin 27/8(")
                            preDni = preDni.replaceAll("\\s*\\d{1,2}/\\d{1,2}\\s*\\(?$", "").trim();
                            if (!preDni.isBlank()) {
                                paciente = preDni;
                            }
                        }
                    }
                }

                // Extracción de Fecha de la prestación
                LocalDate fecha = colFecha != -1 ? getCellDate(row.getCell(colFecha)) : null;
                if (fecha == null && practica != null) {
                    fecha = extraerFechaDeTexto(practica, anioPeriodoDetectado);
                }

                String motivo = motivoRaw != null && !motivoRaw.isBlank() ? motivoRaw.trim() : null;
                String comentarioRaw = colComentario != -1 ? getCellString(row.getCell(colComentario)) : null;

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setSocio(dni);
                item.setPaciente(paciente);
                item.setFecha(fecha);
                item.setCodigo(codigo);
                item.setDescripcion(practica != null ? practica.trim() : null);
                item.setFacturado(facturado);
                item.setDebitado(debitado);
                item.setAbonado(acreditado);
                item.setMotivoTexto(motivo);
                if (comentarioRaw != null && !comentarioRaw.isBlank()) {
                    item.setObservaciones(comentarioRaw.trim());
                }
                aplicarRefacturaDesdeFilaExcel(item, row, refCols);

                doc.getItems().add(item);
                totalDebitado = totalDebitado.add(debitado);
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
            log.info("[OspiaExcelParser] Procesamiento finalizado para '{}': {} ítems extraídos, total debitado: {}",
                nombreArchivo, doc.getItems().size(), totalDebitado);
        }

        return doc;
    }

    private String normalizarTexto(String s) {
        if (s == null) return "";
        String norm = java.text.Normalizer.normalize(s.trim().toUpperCase(), java.text.Normalizer.Form.NFD);
        return norm.replaceAll("\\p{M}", "");
    }

    private boolean esFilaResumen(String practica, String beneficiario, String motivo) {
        String p = (practica != null ? practica : "").toUpperCase();
        String b = (beneficiario != null ? beneficiario : "").toUpperCase();
        String m = (motivo != null ? motivo : "").toUpperCase();

        return p.contains("TRANSPORTE") || b.contains("TRANSPORTE") || m.contains("TRANSPORTE") ||
               p.startsWith("TOTAL") || b.startsWith("TOTAL") || m.startsWith("TOTAL") ||
               p.equals("TOTAL") || b.equals("TOTAL");
    }

    private LocalDate extraerFechaDeTexto(String texto, Integer anioReferencia) {
        if (texto == null) return null;
        Matcher m = DATE_DAY_MONTH_PATTERN.matcher(texto);
        if (m.find()) {
            try {
                int dia = Integer.parseInt(m.group(1));
                int mes = Integer.parseInt(m.group(2));
                int anio = anioReferencia != null ? anioReferencia : LocalDate.now().getYear();
                if (m.group(3) != null) {
                    int a = Integer.parseInt(m.group(3));
                    anio = a < 100 ? 2000 + a : a;
                }
                return LocalDate.of(anio, mes, dia);
            } catch (Exception ignored) {}
        }
        return null;
    }

    private String extraerSoloDigitos(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("[^0-9]", "");
        return digits.isEmpty() ? null : digits;
    }

    private void detectarFacturaDesdeNombre(DebitoDocumentoExtraidoDTO doc, String nombre) {
        if (nombre == null) return;
        Matcher m = FACTURA_NAME_PATTERN.matcher(nombre);
        if (m.find()) {
            String letra = m.group(1) != null ? m.group(1).toUpperCase() : "B";
            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(3)));
            doc.setFacturaTipoDetectada("FAC");
        }
    }

    private void parsearFacturaDesdeCelda(DebitoDocumentoExtraidoDTO doc, String raw) {
        if (raw == null) return;
        Matcher m = FACTURA_CELL_PATTERN.matcher(raw.trim());
        if (m.find()) {
            String letra = m.group(1) != null ? m.group(1).toUpperCase() : "B";
            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(3)));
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
        } else if (cell.getCellType() == CellType.FORMULA) {
            try {
                return cell.getStringCellValue().trim();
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
