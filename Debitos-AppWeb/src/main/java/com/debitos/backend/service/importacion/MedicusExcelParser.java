package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractExcelDebitoParser;
import org.apache.poi.ss.usermodel.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser especializado para archivos de débitos y liquidaciones de MEDICUS (Código de cobertura 461).
 * Procesa archivos .xls y .xlsx generados por el reporte de liquidación de comprobantes de Medicus.
 * Soporta tanto celdas tabulares estándar como celdas agrupadas delimitadas por punto y coma (;).
 */
@Component
public class MedicusExcelParser extends AbstractExcelDebitoParser {

    private static final Logger log = LoggerFactory.getLogger(MedicusExcelParser.class);
    private static final DateTimeFormatter YYYYMMDD = DateTimeFormatter.ofPattern("yyyyMMdd");

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        return soporta(nombreArchivo, contenido, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase().trim();
        boolean esExcel = lower.endsWith(".xlsx") || lower.endsWith(".xls");
        if (!esExcel) return false;

        if ("461".equals(codigoCoberturaHint)) return true;
        return contieneCodigoCoberturaAislado(lower, "461") || lower.contains("medicus");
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
        doc.setCodigoCoberturaDetectada("461");
        doc.setNombreCoberturaDetectada("MEDICUS");

        // Intentar detectar punto de venta y número de factura desde el nombre del archivo
        parsearFacturaDesdeNombre(doc, nombreArchivo);

        try (Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getSheetAt(0);

            // 1. Extraer factura desde las primeras filas del encabezado
            for (int r = 0; r <= Math.min(10, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                String[] tokens = getRowTokens(row);
                for (String val : tokens) {
                    if (val != null && val.toUpperCase().contains("FACTURA")) {
                        parsearFacturaDetectada(doc, val);
                    }
                }
            }

            // 2. Localizar cabecera de grilla dinámicamente
            int startRow = -1;
            int colAfiliado = 7;
            int colFecha = 5;
            int colNomenclador = 9;
            int colGrupoPrestacion = 11;
            int colNombre = 8;
            int colDescripcion = 12; // En Medicus grupo prestac es 11 y nombre es 12
            int colFacturado = 20;
            int colDebitado = 22;
            int colObservaciones = 24;
            RefacturaColumnIndices refCols = new RefacturaColumnIndices();

            for (int r = 0; r <= Math.min(15, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                String[] tokens = getRowTokens(row);
                if (tokens == null || tokens.length == 0) continue;

                boolean esEncabezado = false;
                for (int c = 0; c < tokens.length; c++) {
                    String val = tokens[c];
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
                    } else if (up.contains("FECHA PRESTAC") || up.equals("FECHA")) {
                        colFecha = c;
                        esEncabezado = true;
                    } else if (up.contains("AFILIADO") || up.contains("ASOCIADO") || up.contains("CARNET")) {
                        colAfiliado = c;
                        esEncabezado = true;
                    } else if (up.contains("NOMENCLADOR PRESTADOR") || up.contains("NOMENCLADOR")) {
                        colNomenclador = c;
                    } else if (up.contains("GRUPO O PRESTAC")) {
                        colGrupoPrestacion = c;
                    } else if (up.contains("APELLIDO Y NOMBRE") || up.contains("PACIENTE")) {
                        colNombre = c;
                    } else if (up.contains("NOMBRE PRESTACION") || up.contains("DESCRIPCION")) {
                        colDescripcion = c;
                    } else if ((up.contains("IMP.PRESENTADO") || up.contains("PRESENTADO") || up.contains("FACTURADO")) && !esColumnaRefactura(val)) {
                        colFacturado = c;
                    } else if ((up.contains("DIFERENCIA") || up.contains("DEBITADO") || up.contains("IMP.DEBITADO")) && !esColumnaRefactura(val)) {
                        colDebitado = c;
                    } else if ((up.contains("OBSERVACIONES") || up.contains("MOTIVO")) && !esColumnaRefactura(val)) {
                        colObservaciones = c;
                    }
                }

                if (esEncabezado) {
                    startRow = r + 1;
                    break;
                }
            }

            if (startRow == -1) {
                startRow = 5;
            }
            registrarColumnasEstandarizadasDetectadas(doc, refCols);

            List<DebitoItemExtraidoDTO> items = new ArrayList<>();
            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            for (int r = startRow; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                String[] tokens = getRowTokens(row);
                if (tokens == null || tokens.length == 0) continue;

                // Detectar pie de totales
                String firstVal = tokens.length > 0 && tokens[0] != null ? tokens[0].toUpperCase() : "";
                if (firstVal.contains("TOTAL MONTO") || firstVal.contains("TOTAL GENERAL") || firstVal.contains("TOTAL DEBITADO")) {
                    break;
                }

                String afiliado = getToken(tokens, colAfiliado);
                String rawFecha = getToken(tokens, colFecha);
                LocalDate fecha = parseFechaMedicus(row, colFecha, rawFecha);
                String nomenclador = getToken(tokens, colNomenclador);
                String grupoPrestacion = getToken(tokens, colGrupoPrestacion);
                String paciente = getToken(tokens, colNombre);
                String descripcion = getToken(tokens, colDescripcion);
                BigDecimal facturado = parseBigDecimalToken(row, tokens, colFacturado);
                BigDecimal debitado = parseBigDecimalToken(row, tokens, colDebitado);
                String observaciones = (row.getLastCellNum() > 1 && colObservaciones >= 0 && colObservaciones < row.getLastCellNum())
                        ? getCellStringCodigoMotivo(row.getCell(colObservaciones))
                        : getToken(tokens, colObservaciones);

                // Si aún no se detectó factura del encabezado, buscar en columna 2
                if (doc.getFacturaNumeroDetectado() == null && tokens.length > 2) {
                    String facVal = tokens[2];
                    if (facVal != null && !facVal.isBlank()) {
                        parsearFacturaDetectada(doc, facVal);
                    }
                }

                // Código principal: preferir nomenclador, si está vacío usar grupoPrestacion.
                // Código secundario (codigoPrestador): conservar grupoPrestacion cuando difiere de nomenclador
                // (ej. Medicus trunca códigos de 10 dígitos como 1234200100 a 9 dígitos 123420010 en NOMENCLADOR PRESTADOR).
                String nomencladorTrim = (nomenclador != null && !nomenclador.isBlank()) ? nomenclador.trim() : null;
                String grupoTrim = (grupoPrestacion != null && !grupoPrestacion.isBlank()) ? grupoPrestacion.trim() : null;
                String codigoFinal = nomencladorTrim != null ? nomencladorTrim : grupoTrim;
                String codigoSecundario = (nomencladorTrim != null && grupoTrim != null
                        && !nomencladorTrim.equalsIgnoreCase(grupoTrim)) ? grupoTrim : null;

                // Excluir prestaciones sin débito
                if (debitado == null || debitado.compareTo(BigDecimal.ZERO) <= 0) {
                    continue;
                }

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setSocio(afiliado != null ? afiliado.trim() : null);
                item.setPaciente(paciente != null && !paciente.isBlank() ? paciente.trim() : null);
                item.setFecha(fecha);
                item.setCodigo(codigoFinal);
                item.setCodigoPrestador(codigoSecundario);
                item.setDescripcion(descripcion != null ? descripcion.trim() : null);
                item.setFacturado(facturado);
                item.setDebitado(debitado);
                item.setMotivoTexto(observaciones != null && !observaciones.isBlank() ? observaciones.trim() : null);
                item.setObservaciones(observaciones != null && !observaciones.isBlank() ? observaciones.trim() : null);
                if (row.getLastCellNum() > 1) {
                    aplicarRefacturaDesdeFilaExcel(item, row, refCols);
                } else {
                    aplicarRefacturaDesdeLista(item, Arrays.asList(tokens), refCols);
                }

                items.add(item);
                totalDebitado = totalDebitado.add(debitado);
            }

            doc.setItems(items);
            doc.setTotalDebitadoArchivo(totalDebitado);
            log.info("MedicusExcelParser procesado con éxito: {} items, total debitado: {}", items.size(), totalDebitado);
        }

        return doc;
    }

    private String[] getRowTokens(Row row) {
        if (row == null) return new String[0];
        if (row.getLastCellNum() == 1) {
            String cell0 = getCellString(row.getCell(0));
            if (cell0 != null && cell0.contains(";")) {
                return cell0.split(";", -1);
            }
        }
        String[] tokens = new String[row.getLastCellNum()];
        for (int c = 0; c < row.getLastCellNum(); c++) {
            tokens[c] = getCellString(row.getCell(c));
        }
        return tokens;
    }

    private String getToken(String[] tokens, int idx) {
        if (tokens == null || idx < 0 || idx >= tokens.length) return null;
        String val = tokens[idx];
        return val != null ? val.trim() : null;
    }

    private BigDecimal parseBigDecimalToken(Row row, String[] tokens, int idx) {
        if (row.getLastCellNum() > 1 && idx < row.getLastCellNum()) {
            Cell cell = row.getCell(idx);
            if (cell != null && cell.getCellType() == CellType.NUMERIC) {
                return BigDecimal.valueOf(cell.getNumericCellValue());
            }
        }
        String s = getToken(tokens, idx);
        return parseBigDecimal(s);
    }

    private LocalDate parseFechaMedicus(Row row, int colIdx, String rawFecha) {
        if (row.getLastCellNum() > 1 && colIdx < row.getLastCellNum()) {
            LocalDate d = getCellDate(row.getCell(colIdx));
            if (d != null) return d;
        }
        if (rawFecha == null || rawFecha.isBlank()) return null;
        String s = rawFecha.replaceAll("\\D", "");
        if (s.length() == 8) {
            try {
                return LocalDate.parse(s, YYYYMMDD);
            } catch (Exception ignored) {}
        }
        return parseLocalDate(rawFecha);
    }

    private void parsearFacturaDetectada(DebitoDocumentoExtraidoDTO doc, String raw) {
        if (raw == null) return;
        Pattern p = Pattern.compile("(?:FCE|FAC|FC|NDE|ND)?\\s*([A-Za-z])?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})", Pattern.CASE_INSENSITIVE);
        Matcher m = p.matcher(raw.trim());
        if (m.find()) {
            String letra = m.group(1) != null ? m.group(1).toUpperCase() : "A";
            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(2)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(3)));
            if (raw.toUpperCase().contains("NDE") || raw.toUpperCase().contains("DEBITO")) {
                doc.setFacturaTipoDetectada("NDE");
            } else {
                doc.setFacturaTipoDetectada("FAC");
            }
        }
    }
}
