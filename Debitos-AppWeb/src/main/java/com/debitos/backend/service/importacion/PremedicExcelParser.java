package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractExcelDebitoParser;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser especializado para archivos Excel (.xlsx y .xls) de débitos de Premedic / Grupo DDM S.A. (Código 810).
 * Lee el importe debitado desde la columna {@code ingre_valor} y el comentario del débito desde {@code exten_deno},
 * además de mapear contrato/integrante ({@code contra}/{@code inte}), paciente ({@code afi}), fecha ({@code fecha})
 * y prestación ({@code prestac}).
 */
@Component
public class PremedicExcelParser extends AbstractExcelDebitoParser {

    public static final String CODIGO_COBERTURA = "810";
    public static final String NOMBRE_COBERTURA = "GRUPO DDM S.A. ( PREMEDIC )";

    private static final Pattern PATTERN_810 = Pattern.compile("(?:^|\\D)810(?:\\D|$)");
    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_NON_ALNUM = Pattern.compile("[^a-z0-9]");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");
    private static final Pattern PATTERN_CODIGO_DESC = Pattern.compile("^([A-Za-z0-9.]*\\d[A-Za-z0-9.]*)\\s*-\\s*(.+)$");

    private static final String[] COLS_DEBITADO = {"ingrevalor", "debito", "importedebito", "importedebitado", "diferencia"};
    private static final String[] COLS_COMENTARIO = {"extendeno", "comentario", "comentarios", "observacion", "observaciones"};
    private static final String[] COLS_MOTIVO = {"motivo", "motivodebito", "extendeno", "observacion", "observaciones"};
    private static final String[] COLS_CONTRA = {"contra", "contrato"};
    private static final String[] COLS_INTE = {"inte", "integrante"};
    private static final String[] COLS_CREDEN = {"creden", "credencial", "afiliado", "socio", "carnet"};
    private static final String[] COLS_PACIENTE = {"afi", "paciente", "apellidoynombre", "apellidoynombres", "nombre"};
    private static final String[] COLS_FECHA = {"fecha", "fechaprestacion", "fechaprestac", "fecharealiz"};
    private static final String[] COLS_PRESTAC = {"prestac", "prestacion"};
    private static final String[] COLS_CODIGO = {"codigo", "codigopractica", "practica"};
    private static final String[] COLS_DESCRIPCION = {"descripcion", "detalle"};
    private static final String[] COLS_FACTURADO = {"facturado", "importefacturado", "importepresentado"};
    private static final String[] COLS_LIQUIDADO = {"liquidado", "importeliquidado", "reconocido", "importereconocido"};

    private final PremedicResumenExcelHelper resumenHelper = new PremedicResumenExcelHelper();

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        return soporta(nombreArchivo, contenido, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase(Locale.ROOT).trim();
        boolean esExcel = lower.endsWith(".xlsx") || lower.endsWith(".xls");
        if (!esExcel) return false;

        if (codigoCoberturaHint != null && CODIGO_COBERTURA.equals(codigoCoberturaHint.trim())) {
            return true;
        }
        return PATTERN_810.matcher(lower).find() || lower.contains("premedic");
    }

    @Override
    public int getPrioridad() {
        return 20;
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setCodigoCoberturaDetectada(CODIGO_COBERTURA);
        doc.setNombreCoberturaDetectada(NOMBRE_COBERTURA);

        parsearFacturaDesdeNombre(doc, nombreArchivo);

        byte[] bytes = inputStream.readAllBytes();
        if (bytes.length == 0) {
            return doc;
        }

        // Formato B (PDF convertido a XLSX "Resumen de débitos para el prestador"):
        // Solo se activa si la inspección streaming confirma ausencia de encabezados Formato A
        // y presencia de la firma del reporte resumen, evitando cargar DOM para archivos masivos.
        boolean esXlsx = nombreArchivo != null && nombreArchivo.toLowerCase(Locale.ROOT).trim().endsWith(".xlsx");
        if (esXlsx && resumenHelper.esFormatoResumenXlsx(bytes)) {
            resumenHelper.parsearXlsx(doc, nombreArchivo, bytes, this);
            return doc;
        }

        // Formato A (tabular clásico ingre_valor / exten_deno): flujo original intacto
        try (Workbook workbook = WorkbookFactory.create(new ByteArrayInputStream(bytes))) {
            if (workbook.getNumberOfSheets() == 0) {
                return doc;
            }
            Sheet sheet = workbook.getSheetAt(0);
            if (doc.getFacturaNumeroDetectado() == null && sheet.getSheetName() != null) {
                parsearFacturaDesdeTexto(doc, sheet.getSheetName());
            }

            int headerRowIdx = -1;
            Map<String, Integer> headerMap = new HashMap<>();

            int maxScan = Math.min(25, sheet.getLastRowNum());
            for (int r = 0; r <= maxScan; r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                Map<String, Integer> tempMap = new HashMap<>();
                short lastCell = row.getLastCellNum();
                for (int c = 0; c < lastCell; c++) {
                    String val = getCellString(row.getCell(c));
                    if (val == null || val.isBlank()) continue;

                    if (doc.getFacturaNumeroDetectado() == null) {
                        parsearFacturaDesdeTexto(doc, val);
                    }
                    if (!esColumnaMotivoDebitoEstandar(val) && !esColumnaRefactura(val)) {
                        String key = normalizeHeaderKey(val);
                        if (!key.isEmpty()) {
                            tempMap.putIfAbsent(key, c);
                        }
                    }
                }

                boolean tieneDebito = hasAnyHeader(tempMap, COLS_DEBITADO);
                boolean tieneIdentificador = hasAnyHeader(tempMap, COLS_COMENTARIO)
                        || hasAnyHeader(tempMap, COLS_PRESTAC)
                        || hasAnyHeader(tempMap, COLS_CONTRA)
                        || hasAnyHeader(tempMap, COLS_PACIENTE)
                        || hasAnyHeader(tempMap, COLS_FECHA)
                        || hasAnyHeader(tempMap, COLS_CODIGO);

                if (tieneDebito && tieneIdentificador) {
                    headerRowIdx = r;
                    headerMap = tempMap;
                    break;
                }
            }

            if (headerRowIdx == -1) {
                if (resumenHelper.esFormatoResumenSheet(sheet, this::getCellString)) {
                    resumenHelper.parsearSheet(doc, nombreArchivo, sheet, this::getCellString, this);
                    return doc;
                }
                log.warn("[PremedicExcelParser] No se encontró fila de encabezados tabular en '{}'", nombreArchivo);
                return doc;
            }

            doc.setOrigenTabular(true);
            RefacturaColumnIndices refCols = detectarColumnasRefacturaExcel(sheet.getRow(headerRowIdx));
            registrarColumnasEstandarizadasDetectadas(doc, refCols);

            Integer colDebitado = findFirstColumnIndex(headerMap, COLS_DEBITADO);
            Integer colComentario = findFirstColumnIndex(headerMap, COLS_COMENTARIO);
            Integer colMotivo = findFirstColumnIndex(headerMap, COLS_MOTIVO);
            Integer colContra = findFirstColumnIndex(headerMap, COLS_CONTRA);
            Integer colInte = findFirstColumnIndex(headerMap, COLS_INTE);
            Integer colCreden = findFirstColumnIndex(headerMap, COLS_CREDEN);
            Integer colPaciente = findFirstColumnIndex(headerMap, COLS_PACIENTE);
            Integer colFecha = findFirstColumnIndex(headerMap, COLS_FECHA);
            Integer colPrestac = findFirstColumnIndex(headerMap, COLS_PRESTAC);
            Integer colCodigo = findFirstColumnIndex(headerMap, COLS_CODIGO);
            Integer colDescripcion = findFirstColumnIndex(headerMap, COLS_DESCRIPCION);
            Integer colFacturado = findFirstColumnIndex(headerMap, COLS_FACTURADO);
            Integer colLiquidado = findFirstColumnIndex(headerMap, COLS_LIQUIDADO);

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            for (int r = headerRowIdx + 1; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                BigDecimal debitado = colDebitado != null
                        ? getCellBigDecimal(row.getCell(colDebitado)).setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

                if (debitado.compareTo(BigDecimal.ZERO) <= 0) {
                    continue;
                }

                String contra = normalizarEspacios(getCellStringByIdx(row, colContra));
                String inte = normalizarEspacios(getCellStringByIdx(row, colInte));
                String creden = normalizarEspacios(getCellStringByIdx(row, colCreden));
                String socio = construirSocio(contra, inte, creden);

                String paciente = normalizarEspacios(getCellStringByIdx(row, colPaciente));
                LocalDate fecha = colFecha != null ? getCellDateFlexible(row.getCell(colFecha)) : null;
                String prestacRaw = normalizarEspacios(getCellStringByIdx(row, colPrestac));
                String codigoCol = normalizarEspacios(getCellStringByIdx(row, colCodigo));
                String descCol = normalizarEspacios(getCellStringByIdx(row, colDescripcion));

                // Omitir filas de totales al pie (ej. SUM en ingre_valor) o filas sin datos identificatorios
                if (fecha == null && socio == null && paciente == null && prestacRaw == null && codigoCol == null && descCol == null) {
                    continue;
                }
                if (fecha == null && socio == null && esTextoTotal(paciente, prestacRaw, codigoCol)) {
                    continue;
                }

                String codigo = null;
                String descripcion = null;
                if (prestacRaw != null) {
                    Matcher m = PATTERN_CODIGO_DESC.matcher(prestacRaw);
                    if (m.matches()) {
                        codigo = m.group(1).trim();
                        descripcion = normalizarEspacios(m.group(2));
                    } else {
                        descripcion = prestacRaw;
                    }
                }
                if (codigo == null && codigoCol != null) {
                    codigo = codigoCol;
                }
                if (descripcion == null && descCol != null) {
                    descripcion = descCol;
                }

                String comentario = normalizarEspacios(getCellStringByIdx(row, colComentario));
                String motivoTexto = normalizarEspacios(
                        colMotivo != null && colMotivo >= 0 && colMotivo < row.getLastCellNum()
                                ? getCellStringCodigoMotivo(row.getCell(colMotivo))
                                : null
                );
                if (motivoTexto == null) {
                    motivoTexto = comentario;
                }

                BigDecimal facturado = colFacturado != null
                        ? getCellBigDecimal(row.getCell(colFacturado)).setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
                BigDecimal abonado = colLiquidado != null
                        ? getCellBigDecimal(row.getCell(colLiquidado)).setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setSocio(socio);
                item.setPaciente(paciente);
                item.setFecha(fecha);
                item.setCodigo(codigo);
                item.setDescripcion(descripcion);
                item.setFacturado(facturado);
                item.setDebitado(debitado);
                item.setAbonado(abonado);
                item.setMotivoTexto(motivoTexto);
                item.setObservaciones(comentario);
                aplicarRefacturaDesdeFilaExcel(item, row, refCols);

                doc.getItems().add(item);
                totalDebitado = totalDebitado.add(debitado);
            }

            doc.setTotalDebitadoArchivo(totalDebitado.setScale(2, RoundingMode.HALF_UP));
            log.info("[PremedicExcelParser] Procesado '{}': {} ítems, total debitado: {}",
                    nombreArchivo, doc.getItems().size(), doc.getTotalDebitadoArchivo());
        }

        return doc;
    }

    private String construirSocio(String contra, String inte, String creden) {
        if (contra != null && !contra.isBlank()) {
            if (inte != null && !inte.isBlank()) {
                String intePad = inte.matches("\\d") ? "0" + inte : inte;
                return contra + "/" + intePad;
            }
            return contra;
        }
        return creden;
    }

    private LocalDate getCellDateFlexible(Cell cell) {
        LocalDate fecha = getCellDate(cell);
        if (fecha != null) {
            return fecha;
        }
        if (cell != null && cell.getCellType() == CellType.NUMERIC) {
            double d = cell.getNumericCellValue();
            if (d > 30000 && d < 70000) {
                Date dateFromSerial = DateUtil.getJavaDate(d);
                if (dateFromSerial != null) {
                    return dateFromSerial.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                }
            }
        }
        return null;
    }

    private String getCellStringByIdx(Row row, Integer idx) {
        if (idx == null || idx < 0 || idx >= row.getLastCellNum()) {
            return null;
        }
        return getCellString(row.getCell(idx));
    }

    private boolean hasAnyHeader(Map<String, Integer> map, String... names) {
        for (String n : names) {
            if (map.containsKey(normalizeHeaderKey(n))) {
                return true;
            }
        }
        return false;
    }

    private Integer findFirstColumnIndex(Map<String, Integer> headerMap, String... colNames) {
        for (String name : colNames) {
            Integer idx = headerMap.get(normalizeHeaderKey(name));
            if (idx != null) {
                return idx;
            }
        }
        return null;
    }

    private static String normalizeHeaderKey(String header) {
        if (header == null) return "";
        String norm = Normalizer.normalize(header, Normalizer.Form.NFD);
        norm = PATTERN_DIACRITICS.matcher(norm).replaceAll("");
        return PATTERN_NON_ALNUM.matcher(norm.toLowerCase(Locale.ROOT)).replaceAll("");
    }

    private static String normalizarEspacios(String texto) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        return PATTERN_MULTI_SPACE.matcher(texto).replaceAll(" ").trim();
    }

    private static boolean esTextoTotal(String... valores) {
        for (String v : valores) {
            if (v != null && v.toUpperCase(Locale.ROOT).startsWith("TOTAL")) {
                return true;
            }
        }
        return false;
    }
}
