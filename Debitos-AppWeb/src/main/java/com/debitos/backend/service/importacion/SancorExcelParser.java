package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractExcelDebitoParser;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class SancorExcelParser extends AbstractExcelDebitoParser {

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase();
        if (!lower.endsWith(".xlsx") && !lower.endsWith(".xls")) return false;
        // Si el nombre contiene 405 aislado o sancor
        return contieneCodigoCoberturaAislado(lower, "405") || lower.contains("sancor");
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
        doc.setCodigoCoberturaDetectada("405");
        doc.setNombreCoberturaDetectada("ASOCIACION MUTUAL SANCOR SALUD");

        try (Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getSheet("planillaDebito");
            if (sheet == null) {
                sheet = workbook.getSheetAt(0);
            }

            // 1. Extraer metadatos de cabecera (Factura, etc.)
            for (int r = 0; r <= Math.min(15, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val != null && val.toUpperCase().contains("FACTURA NRO")) {
                        // Buscar el valor en las celdas adyacentes
                        for (int k = c + 1; k < Math.min(c + 8, row.getLastCellNum()); k++) {
                            String fVal = getCellString(row.getCell(k));
                            if (fVal != null && !fVal.isBlank()) {
                                parsearFacturaDetectada(doc, fVal);
                                break;
                            }
                        }
                    }
                }
            }

            // 2. Detectar fila de encabezados y resolver columnas dinámicamente
            int headerRowIdx = -1;
            Row headerRow = null;
            RefacturaColumnIndices refCols = new RefacturaColumnIndices();
            for (int r = 0; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val != null && (val.toUpperCase().contains("PRESTACIÓN SANCOR") || val.toUpperCase().contains("PRESTACION SANCOR"))) {
                        headerRowIdx = r;
                        headerRow = row;
                        refCols = detectarColumnasRefacturaExcel(row);
                        break;
                    }
                }
                if (headerRowIdx != -1) break;
            }

            int startRow;
            SancorColumnIndices cols;
            if (headerRowIdx == -1) {
                startRow = 16; // default en planilla Sancor sin fila de encabezados detectable
                cols = SancorColumnIndices.legacyDefaults();
            } else {
                startRow = headerRowIdx + 1;
                Row groupHeaderRow = headerRowIdx > 0 ? sheet.getRow(headerRowIdx - 1) : null;
                cols = resolverColumnas(headerRow, groupHeaderRow);
                if (!refCols.hasAny() && startRow >= 2) {
                    // Fallback por si los encabezados de refactura estuvieran en la fila previa
                    RefacturaColumnIndices prevCols = detectarColumnasRefacturaExcel(sheet.getRow(startRow - 2));
                    if (prevCols.hasAny()) refCols = prevCols;
                }
            }
            registrarColumnasEstandarizadasDetectadas(doc, refCols);

            BigDecimal totalDebitado = BigDecimal.ZERO;

            for (int r = startRow; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;
                if (esFilaInicioResumenPie(row)) {
                    break;
                }

                String medico = getCellStringAt(row, cols.medico);
                String socio = getCellStringAt(row, cols.socio);
                String paciente = getCellStringAt(row, cols.paciente);
                LocalDate fecha = getCellDateAt(row, cols.fecha);
                String codSancor = getCellStringAt(row, cols.codSancor);
                String codPrestador = getCellStringAt(row, cols.codPrestador);
                String descripcion = getCellStringAt(row, cols.descripcion);
                BigDecimal facturado = getCellBigDecimalAt(row, cols.facturado);
                BigDecimal debitado = getCellBigDecimalAt(row, cols.debitado);
                BigDecimal abonado = getCellBigDecimalAt(row, cols.abonado);
                String motivoCod = getCellStringCodigoMotivoAt(row, cols.motivoCod);
                String motivoDesc = getCellStringCodigoMotivoAt(row, cols.motivoDesc);
                String observaciones = getCellStringAt(row, cols.observaciones);

                if (socio == null && paciente == null && codSancor == null && codPrestador == null) {
                    continue;
                }

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(r + 1);
                item.setSocio(socio);
                item.setPaciente(paciente);
                item.setFecha(fecha);
                item.setCodigo(codSancor);
                item.setCodigoPrestador(codPrestador);
                item.setDescripcion(descripcion);
                item.setFacturado(facturado);
                item.setDebitado(debitado);
                item.setAbonado(abonado);
                item.setMotivoCodigo(motivoCod);
                item.setMotivoTexto(motivoDesc);
                item.setObservaciones(observaciones);
                item.setMedico(medico);
                aplicarRefacturaDesdeFilaExcel(item, row, refCols);

                doc.getItems().add(item);
                totalDebitado = totalDebitado.add(debitado);
            }

            doc.setTotalDebitadoArchivo(totalDebitado);
        }

        return doc;
    }

    private SancorColumnIndices resolverColumnas(Row headerRow, Row groupHeaderRow) {
        SancorColumnIndices cols = new SancorColumnIndices();
        List<Integer> nroCols = new ArrayList<>();
        List<Integer> descCols = new ArrayList<>();
        int socioExplicit = -1;
        int socioGroupCol = findGroupColumnIndex(groupHeaderRow, "socio");

        short lastCell = headerRow.getLastCellNum();
        for (int c = 0; c < lastCell; c++) {
            String raw = getCellString(headerRow.getCell(c));
            if (raw == null || raw.isBlank()) continue;
            if (esColumnaMotivoDebitoEstandar(raw) || esColumnaRefactura(raw) || esColumnaComentarioRefactura(raw)) {
                continue;
            }
            String k = normalizarClaveEncabezado(raw);
            if (cols.medico == -1 && (k.equals("nombremedicoefector") || k.equals("medicoefector") || k.equals("medico"))) {
                cols.medico = c;
            } else if (socioExplicit == -1 && (k.equals("socio") || k.equals("afiliado") || k.equals("carnet")
                    || k.equals("nrosocio") || k.equals("nroafiliado"))) {
                socioExplicit = c;
            } else if (k.equals("nro")) {
                nroCols.add(c);
            } else if (cols.paciente == -1 && (k.equals("nombre") || k.equals("paciente")
                    || k.equals("apellidoynombre") || k.equals("apellidoynombres"))) {
                cols.paciente = c;
            } else if (cols.fecha == -1 && (k.equals("fecha") || k.equals("fechaprestacion") || k.equals("fechaprestac"))) {
                cols.fecha = c;
            } else if (cols.codSancor == -1 && (k.equals("prestacionsancor") || k.equals("codigosancor"))) {
                cols.codSancor = c;
            } else if (cols.codPrestador == -1 && (k.equals("prestacionprestador") || k.equals("codigoprestador"))) {
                cols.codPrestador = c;
            } else if (k.equals("descripcion")) {
                descCols.add(c);
            } else if (cols.facturado == -1 && (k.equals("facturado") || k.equals("importefacturado"))) {
                cols.facturado = c;
            } else if (cols.debitado == -1 && (k.equals("debitado") || k.equals("importedebitado") || k.equals("debito"))) {
                cols.debitado = c;
            } else if (cols.abonado == -1 && (k.equals("abonado") || k.equals("importeabonado") || k.equals("liquidado"))) {
                cols.abonado = c;
            } else if (cols.motivoCod == -1 && (k.equals("motivo") || k.equals("motivocodigo") || k.equals("motivocod"))) {
                cols.motivoCod = c;
            } else if (cols.motivoDesc == -1 && (k.equals("motivodescripcion") || k.equals("descripcionmotivo") || k.equals("motivodesc"))) {
                cols.motivoDesc = c;
            } else if (cols.observaciones == -1 && (k.equals("observaciones") || k.equals("observacion"))) {
                cols.observaciones = c;
            }
        }

        if (socioExplicit != -1) {
            cols.socio = socioExplicit;
        } else if (!nroCols.isEmpty()) {
            if (socioGroupCol != -1) {
                for (int c : nroCols) {
                    if (c >= socioGroupCol) {
                        cols.socio = c;
                        break;
                    }
                }
            }
            if (cols.socio == -1) {
                // En planilla Sancor, el primer "Nro." corresponde a Autorización (junto a Tipo) y el segundo a Socio.
                cols.socio = nroCols.size() >= 2 ? nroCols.get(1) : nroCols.get(0);
            }
        }

        for (int c : descCols) {
            if (cols.motivoCod != -1 && c > cols.motivoCod) {
                if (cols.motivoDesc == -1) cols.motivoDesc = c;
            } else if (cols.descripcion == -1) {
                cols.descripcion = c;
            }
        }

        // Si la fila de encabezados es parcial (solo marca "Prestación Sancor" sin encabezados de Fecha/Debitado),
        // completar las columnas faltantes con las posiciones legacy estándar de Sancor.
        if (cols.fecha == -1 && cols.debitado == -1) {
            cols.fillMissingFrom(SancorColumnIndices.legacyDefaults());
        }

        // Compatibilidad con planillas sintéticas de prueba que conservan columnas legacy 26/27/28 sin encabezado
        if (cols.motivoCod == -1 && cols.debitado == 24) {
            cols.motivoCod = 26;
            if (cols.motivoDesc == -1) cols.motivoDesc = 27;
            if (cols.observaciones == -1) cols.observaciones = 28;
        }

        return cols;
    }

    private int findGroupColumnIndex(Row groupHeaderRow, String targetKey) {
        if (groupHeaderRow == null) return -1;
        short lastCell = groupHeaderRow.getLastCellNum();
        for (int c = 0; c < lastCell; c++) {
            String val = getCellString(groupHeaderRow.getCell(c));
            if (val != null && normalizarClaveEncabezado(val).equals(targetKey)) {
                return c;
            }
        }
        return -1;
    }

    private boolean esFilaInicioResumenPie(Row row) {
        for (int c = 0; c < Math.min(3, Math.max(0, (int) row.getLastCellNum())); c++) {
            String val = getCellString(row.getCell(c));
            if (val != null && normalizarClaveEncabezado(val).equals("debitosindicados")) {
                return true;
            }
        }
        return false;
    }

    private String getCellStringAt(Row row, int col) {
        return col >= 0 && col < row.getLastCellNum() ? getCellString(row.getCell(col)) : null;
    }

    private LocalDate getCellDateAt(Row row, int col) {
        return col >= 0 && col < row.getLastCellNum() ? getCellDate(row.getCell(col)) : null;
    }

    private BigDecimal getCellBigDecimalAt(Row row, int col) {
        return col >= 0 && col < row.getLastCellNum() ? getCellBigDecimal(row.getCell(col)) : BigDecimal.ZERO;
    }

    private String getCellStringCodigoMotivoAt(Row row, int col) {
        return col >= 0 && col < row.getLastCellNum() ? getCellStringCodigoMotivo(row.getCell(col)) : null;
    }

    private static final class SancorColumnIndices {
        int medico = -1;
        int socio = -1;
        int paciente = -1;
        int fecha = -1;
        int codSancor = -1;
        int codPrestador = -1;
        int descripcion = -1;
        int facturado = -1;
        int debitado = -1;
        int abonado = -1;
        int motivoCod = -1;
        int motivoDesc = -1;
        int observaciones = -1;

        static SancorColumnIndices legacyDefaults() {
            SancorColumnIndices d = new SancorColumnIndices();
            d.medico = 2;
            d.socio = 8;
            d.paciente = 13;
            d.fecha = 14;
            d.codSancor = 16;
            d.codPrestador = 17;
            d.descripcion = 19;
            d.facturado = 23;
            d.debitado = 24;
            d.abonado = 25;
            d.motivoCod = 26;
            d.motivoDesc = 27;
            d.observaciones = 28;
            return d;
        }

        void fillMissingFrom(SancorColumnIndices defaults) {
            if (medico == -1) medico = defaults.medico;
            if (socio == -1) socio = defaults.socio;
            if (paciente == -1) paciente = defaults.paciente;
            if (fecha == -1) fecha = defaults.fecha;
            if (codSancor == -1) codSancor = defaults.codSancor;
            if (codPrestador == -1) codPrestador = defaults.codPrestador;
            if (descripcion == -1) descripcion = defaults.descripcion;
            if (facturado == -1) facturado = defaults.facturado;
            if (debitado == -1) debitado = defaults.debitado;
            if (abonado == -1) abonado = defaults.abonado;
            if (motivoCod == -1) motivoCod = defaults.motivoCod;
            if (motivoDesc == -1) motivoDesc = defaults.motivoDesc;
            if (observaciones == -1) observaciones = defaults.observaciones;
        }
    }

    private void parsearFacturaDetectada(DebitoDocumentoExtraidoDTO doc, String raw) {
        if (raw == null) return;
        // Formato típico: B00031-00003799 o A-0032-00001093 o 31-3799
        Pattern p = Pattern.compile("([A-Za-z]+)?\\s*([A-Za-z])?[-_ ]*(\\d{1,5})[-_ ]+(\\d{1,8})");
        Matcher m = p.matcher(raw.trim());
        if (m.find()) {
            String letra = m.group(2) != null ? m.group(2).toUpperCase() : (m.group(1) != null && m.group(1).length() == 1 ? m.group(1).toUpperCase() : "B");
            doc.setFacturaLetraDetectada(letra);
            doc.setFacturaPtoVtaDetectado(Integer.parseInt(m.group(3)));
            doc.setFacturaNumeroDetectado(Integer.parseInt(m.group(4)));
            doc.setFacturaTipoDetectada("FAC");
        }
    }
}
