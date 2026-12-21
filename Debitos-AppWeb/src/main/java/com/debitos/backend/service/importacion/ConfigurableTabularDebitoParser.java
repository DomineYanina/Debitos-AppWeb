package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractCsvDebitoParser;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Component;

import java.io.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Motor tabular configurable que procesa tanto archivos CSV como Excel (.xlsx y .xls)
 * para todas las coberturas con formatos tabulares declarados (OSDE, Swiss Medical,
 * OMINT, Medifé, Sancor Salud, Galeno, Hominis, Premedic, Medicus).
 */
@Component
public class ConfigurableTabularDebitoParser extends AbstractCsvDebitoParser {

    private static final Pattern PATTERN_VALOR_FACT = Pattern.compile("(?i)Valor\\s+fact\\.?\\s*=\\s*([\\d.,]+)");
    private static final Pattern PATTERN_VALOR_CONV = Pattern.compile("(?i)convenido\\s*=\\s*([\\d.,]+)");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");

    public static class TabularConfig {
        public final String codigoCobertura;
        public final String nombreCobertura;
        public final List<String> keywords;
        public final String[] colFecha;
        public final String[] colSocio;
        public final String[] colPaciente;
        public final String[] colCodigo;
        public final String[] colDescripcion;
        public final String[] colFacturado;
        public final String[] colLiquidado;
        public final String[] colDebitado;
        public final String[] colMotivo;
        public final boolean esDebitoNegativo;

        public TabularConfig(String codigoCobertura, String nombreCobertura, List<String> keywords,
                             String[] colFecha, String[] colSocio, String[] colPaciente,
                             String[] colCodigo, String[] colDescripcion,
                             String[] colFacturado, String[] colLiquidado, String[] colDebitado,
                             String[] colMotivo, boolean esDebitoNegativo) {
            this.codigoCobertura = codigoCobertura;
            this.nombreCobertura = nombreCobertura;
            this.keywords = keywords;
            this.colFecha = colFecha;
            this.colSocio = colSocio;
            this.colPaciente = colPaciente;
            this.colCodigo = colCodigo;
            this.colDescripcion = colDescripcion;
            this.colFacturado = colFacturado;
            this.colLiquidado = colLiquidado;
            this.colDebitado = colDebitado;
            this.colMotivo = colMotivo;
            this.esDebitoNegativo = esDebitoNegativo;
        }
    }

    private final List<TabularConfig> configuraciones = new ArrayList<>();

    public ConfigurableTabularDebitoParser() {
        registrarConfiguraciones();
    }

    private void registrarConfiguraciones() {
        // 1. OMINT (750) - Excel y CSV
        configuraciones.add(new TabularConfig(
                "750", "OMINT S.A. DE SERVICIOS",
                List.of("750", "omint"),
                new String[]{"fecha", "fechaprestacion", "fec"},
                new String[]{"socio", "afiliado", "carnet"},
                new String[]{"paciente", "nombre", "apellido"},
                new String[]{"prestacion", "codigo", "cod"},
                new String[]{"prestacion", "descripcion", "desc"},
                new String[]{"facturado", "importesfacturado"},
                new String[]{"liquidado", "importesliquidado"},
                new String[]{"ajustado", "importesajustado", "debito"},
                new String[]{"motivo", "observacion"},
                true // en OMINT débito es importe ajustado negativo
        ));

        // 2. MEDIFÉ (573) - Excel y CSV
        configuraciones.add(new TabularConfig(
                "573", "MEDIFE",
                List.of("573", "medife"),
                new String[]{"fecha", "fechaprestacion", "fecharealiz"},
                new String[]{"afiliado", "socio", "carnet", "beneficiario"},
                new String[]{"paciente", "nombre", "apellidoynombre"},
                new String[]{"codigoprestador", "codigopractica", "codigo", "prestacion"},
                new String[]{"descripcion", "prestacion", "detalle"},
                new String[]{"importepresentado", "facturado", "importefacturado"},
                new String[]{"importeliquidado", "liquidado", "reconocido"},
                new String[]{"importedebitado", "debito", "diferencia"},
                new String[]{"motivodebito", "motivo", "observacion", "causa"},
                false
        ));

        // 3. OSDE (443) - CSV
        configuraciones.add(new TabularConfig(
                "443", "OSDE",
                List.of("443", "osde"),
                new String[]{"fechaconsumo", "fechaderecepcion", "fechacierre", "fecha"},
                new String[]{"afiliado", "idosde", "carnet"},
                new String[]{"nombreafiliado", "afiliado", "paciente"},
                new String[]{"prestacionmedicamentopah", "prestacionmedicamentopdh", "codigo"},
                new String[]{"nombre", "descripcion"},
                new String[]{"importefacturado", "totafacturado", "totalcomprobante"},
                new String[]{"importeliquidado", "totalliquidado"},
                new String[]{"diferencia", "debito", "importedebitado"},
                new String[]{"motivo", "estadoitem"},
                false
        ));

        // 4. SWISS MEDICAL (679 / 779) - CSV
        configuraciones.add(new TabularConfig(
                "679", "SWISS MEDICAL GROUP",
                List.of("679", "779", "swiss", "smg"),
                new String[]{"fecharealiz", "fechaorden", "fecha"},
                new String[]{"contrato", "afiliado", "carnet"},
                new String[]{"afiliado", "paciente", "nombre"},
                new String[]{"prestacion", "codigo"},
                new String[]{"prestacion", "descripcion"},
                new String[]{"totalingresado", "importefacturado"},
                new String[]{"totalapagar", "totalliquidar"},
                new String[]{"totaldebito", "totalord", "debito", "valorunit"},
                new String[]{"error", "observacion", "motivo"},
                false
        ));

        // 5. SANCOR SALUD (405) - Excel
        configuraciones.add(new TabularConfig(
                "405", "ASOCIACION MUTUAL SANCOR SALUD",
                List.of("405", "sancor"),
                new String[]{"fecha", "fechaprestacion"},
                new String[]{"afiliado", "socio", "carnet"},
                new String[]{"paciente", "nombre", "apellido"},
                new String[]{"codigo", "prestacion", "practica"},
                new String[]{"descripcion", "detalle"},
                new String[]{"facturado", "importefacturado"},
                new String[]{"liquidado", "importeliquidado"},
                new String[]{"debito", "importedebitado", "ajustado"},
                new String[]{"motivo", "motivodebito", "observacion"},
                false
        ));

        // 6. GALENO (770) - Excel
        configuraciones.add(new TabularConfig(
                "770", "GALENO ARGENTINA S.A.",
                List.of("770", "galeno"),
                new String[]{"fecha", "fechaprestacion"},
                new String[]{"asociado", "afiliado", "socio"},
                new String[]{"apellidoynombres", "paciente"},
                new String[]{"practica", "codigo"},
                new String[]{"descripcion", "practica"},
                new String[]{"importefacturado", "facturado"},
                new String[]{"importeliquidado", "liquidado"},
                new String[]{"importedebitado", "debito"},
                new String[]{"observacion", "motivo"},
                false
        ));

        // 7. HOMINIS (782) - Excel
        configuraciones.add(new TabularConfig(
                "782", "MEDICINA PREPAGA HOMINIS S.A.",
                List.of("782", "hominis"),
                new String[]{"fechaprestacion", "fecha"},
                new String[]{"afiliado", "socio", "carnet"},
                new String[]{"paciente", "nombre"},
                new String[]{"codigogrp", "codigo", "practica"},
                new String[]{"descripgrp", "descripcion"},
                new String[]{"importesolicitado", "facturado"},
                new String[]{"importereconocido", "liquidado"},
                new String[]{"debito", "importedebitado"},
                new String[]{"motivo", "observacion"},
                false
        ));

        // 8. PREMEDIC (810) - CSV / Excel respaldo
        configuraciones.add(new TabularConfig(
                "810", "GRUPO DDM S.A. ( PREMEDIC )",
                List.of("810", "premedic"),
                new String[]{"fecha", "fechaprestacion"},
                new String[]{"contra", "creden", "afiliado"},
                new String[]{"afi", "paciente", "nombre"},
                new String[]{"prestac", "codigo", "practica"},
                new String[]{"prestac", "descripcion", "detalle"},
                new String[]{"facturado", "importefacturado"},
                new String[]{"liquidado", "reconocido"},
                new String[]{"ingrevalor", "debito", "importedebito", "diferencia"},
                new String[]{"extendeno", "motivo", "observacion"},
                false
        ));

        // 9. MEDICUS (461) - Excel
        configuraciones.add(new TabularConfig(
                "461", "MEDICUS",
                List.of("461", "medicus"),
                new String[]{"fechaprestac", "fechaprestacion", "fecha"},
                new String[]{"afiliado", "carnet"},
                new String[]{"paciente", "nombre"},
                new String[]{"prestacion", "codprestador", "codigo"},
                new String[]{"descripcion", "prestacion"},
                new String[]{"factura", "importe", "facturado"},
                new String[]{"liquidado", "reconocido"},
                new String[]{"debito", "diferencia"},
                new String[]{"motivo", "observacion", "estado"},
                false
        ));
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido) {
        return soporta(nombreArchivo, contenido, null);
    }

    @Override
    public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        if (nombreArchivo == null) return false;
        String lower = nombreArchivo.toLowerCase().trim();
        boolean esTabular = lower.endsWith(".csv") || lower.endsWith(".xlsx") || lower.endsWith(".xls");
        if (!esTabular) return false;

        // 1. Si tenemos hint de cobertura
        if (codigoCoberturaHint != null && !codigoCoberturaHint.isBlank()) {
            for (TabularConfig cfg : configuraciones) {
                if (cfg.codigoCobertura.equalsIgnoreCase(codigoCoberturaHint.trim())) {
                    return true;
                }
            }
        }

        // 2. Si el nombre contiene alguna keyword de cobertura registrada
        for (TabularConfig cfg : configuraciones) {
            for (String kw : cfg.keywords) {
                if (contieneCodigoCoberturaAislado(lower, kw)) {
                    return true;
                }
            }
        }

        return false;
    }

    @Override
    public int getPrioridad() {
        return 10; // Motor tabular configurable: ejecuta antes de GenericoTabularParser (0) pero después de parsers específicos (20 y 30)
    }

    @Override
    public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception {
        byte[] bytes = inputStream.readAllBytes();
        String lower = nombreArchivo.toLowerCase().trim();

        TabularConfig config = resolverConfiguracion(nombreArchivo);

        DebitoDocumentoExtraidoDTO doc = new DebitoDocumentoExtraidoDTO();
        doc.setNombreArchivo(nombreArchivo);
        doc.setOrigenTabular(true);
        doc.setCodigoCoberturaDetectada(config != null ? config.codigoCobertura : null);
        doc.setNombreCoberturaDetectada(config != null ? config.nombreCobertura : "COBERTURA DETECTADA");

        // Intentar parsear número de factura desde el nombre
        parsearFacturaDesdeNombre(doc, nombreArchivo);

        if (lower.endsWith(".csv")) {
            parsearCsv(doc, bytes, config);
        } else {
            parsearExcel(doc, bytes, config);
        }

        return doc;
    }

    private TabularConfig resolverConfiguracion(String nombreArchivo) {
        String lower = nombreArchivo.toLowerCase().trim();
        for (TabularConfig cfg : configuraciones) {
            for (String kw : cfg.keywords) {
                if (lower.contains(kw)) {
                    return cfg;
                }
            }
        }
        return null;
    }

    private void parsearCsv(DebitoDocumentoExtraidoDTO doc, byte[] bytes, TabularConfig config) throws Exception {
        try (BufferedReader reader = createBufferedReader(bytes)) {
            String headerLine = reader.readLine();
            if (headerLine == null) return;

            char delimiter = detectDelimiter(headerLine);
            List<String> headerCols = parseCsvLine(headerLine, delimiter);
            Map<String, Integer> headerMap = createHeaderMap(headerCols);
            RefacturaColumnIndices refCols = detectarColumnasRefacturaLista(headerCols);
            registrarColumnasEstandarizadasDetectadas(doc, refCols);

            // Intentar detectar comprobante desde las columnas del CSV si viniera adentro
            String nroFactura = getColumnValue(headerCols, headerMap, "nrofactura", "factura", "comprobante");
            if (nroFactura != null) {
                parsearFacturaDesdeTexto(doc, nroFactura);
            }

            String[] colsFecha = config != null ? config.colFecha : new String[]{"fecharealiz", "fechaorden", "fechaprestacion", "fechaprestac", "fechaconsumo", "fecha"};
            String[] colsSocio = config != null ? config.colSocio : new String[]{"contrato", "afiliado", "socio", "carnet"};
            String[] colsPaciente = config != null ? config.colPaciente : new String[]{"paciente", "nombreafiliado", "afiliado"};
            String[] colsCodigo = config != null ? config.colCodigo : new String[]{"prestacionmedicamentopah", "codigo", "prestacion"};
            String[] colsDescripcion = config != null ? config.colDescripcion : new String[]{"nombre", "descripcion"};
            String[] colsFacturado = config != null ? config.colFacturado : new String[]{"importefacturado", "totalingresado"};
            String[] colsLiquidado = config != null ? config.colLiquidado : new String[]{"importeliquidado", "totalapagar"};
            String[] colsDebitado = config != null ? config.colDebitado : new String[]{"debito", "diferencia", "totaldebito", "totalord"};
            String[] colsMotivo = config != null ? config.colMotivo : new String[]{"motivo", "error", "observacion"};

            boolean tieneItemOrden = headerMap.containsKey("itemorden");
            Integer motivoColIdx = findFirstColumnIndex(headerMap, colsMotivo);
            Integer obsColIdx = findFirstColumnIndex(headerMap, "observacion", "observaciones");
            boolean tieneObservacionSeparada = obsColIdx != null && (!obsColIdx.equals(motivoColIdx) || refCols.colMotivoDebito != -1);

            Map<String, BigDecimal[]> aprobadosPorGrupo = new HashMap<>();
            Map<String, List<DebitoItemExtraidoDTO>> debitadosPorGrupo = new HashMap<>();

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                List<String> row = parseCsvLine(line, delimiter);
                if (headerCols.size() > 1 && row.size() == 1 && line.trim().startsWith("\"") && row.get(0).indexOf(delimiter) >= 0) {
                    // Algunos exportadores (ej. Swiss Medical ITEMS OBSERVADOS con efector "(Cód: 0);")
                    // envuelven la línea CSV completa entre comillas escapando las comillas internas como "".
                    row = parseCsvLine(row.get(0), delimiter);
                }
                if (row.isEmpty()) continue;

                BigDecimal debito = extraerMonto(row, headerMap, colsDebitado);
                if (config != null && config.esDebitoNegativo) {
                    if (debito.compareTo(BigDecimal.ZERO) < 0) {
                        debito = debito.abs();
                    } else {
                        debito = BigDecimal.ZERO; // No fue débito
                    }
                }
                debito = debito.setScale(2, RoundingMode.HALF_UP);

                String itemOrden = tieneItemOrden ? getColumnValue(row, headerMap, "itemorden") : null;
                String fechaStr = getColumnValue(row, headerMap, colsFecha);
                String socio = getColumnValue(row, headerMap, colsSocio);
                String rawCodigo = getColumnValue(row, headerMap, colsCodigo);
                String rawDesc = getColumnValue(row, headerMap, colsDescripcion);
                String codigoExtraido = extraerCodigo(rawCodigo, rawDesc);
                String groupKey = tieneItemOrden ? buildSiblingGroupKey(itemOrden, socio, fechaStr, codigoExtraido) : null;

                if (debito.compareTo(BigDecimal.ZERO) <= 0) {
                    if (groupKey != null) {
                        BigDecimal facturadoAprob = extraerMonto(row, headerMap, colsFacturado).setScale(2, RoundingMode.HALF_UP);
                        if (facturadoAprob.compareTo(BigDecimal.ZERO) > 0) {
                            BigDecimal abonadoAprob = extraerMonto(row, headerMap, colsLiquidado).setScale(2, RoundingMode.HALF_UP);
                            BigDecimal[] acc = aprobadosPorGrupo.computeIfAbsent(
                                    groupKey, k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
                            acc[0] = acc[0].add(facturadoAprob);
                            acc[1] = acc[1].add(abonadoAprob);
                        }
                    }
                    continue;
                }

                String paciente = getColumnValue(row, headerMap, colsPaciente);

                // Omitir filas de totales/resumen al pie o intermedios del CSV sin datos identificatorios de prestación
                if (fechaStr == null && socio == null && paciente == null && rawCodigo == null) {
                    continue;
                }

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setDebitado(debito);

                item.setFecha(parseLocalDate(fechaStr));
                item.setFechaSinAnio(esFechaSinAnio(fechaStr));

                item.setSocio(socio);
                item.setPaciente(paciente);

                // Separar si el código y descripción vienen juntos (ej: "42011902 - Consulta Diabetología")
                if (rawCodigo != null && rawCodigo.contains(" - ") && (rawDesc == null || rawDesc.isBlank() || rawDesc.equals(rawCodigo))) {
                    String[] parts = rawCodigo.split(" - ", 2);
                    item.setCodigo(parts[0].trim());
                    item.setDescripcion(parts[1].trim());
                } else {
                    item.setCodigo(rawCodigo);
                    item.setDescripcion(rawDesc);
                }

                BigDecimal facturado = extraerMonto(row, headerMap, colsFacturado).setScale(2, RoundingMode.HALF_UP);
                BigDecimal abonado = extraerMonto(row, headerMap, colsLiquidado).setScale(2, RoundingMode.HALF_UP);
                String motivoTexto = getColumnValue(row, headerMap, colsMotivo);
                String obsTexto = normalizarEspacios(getColumnValue(row, headerMap, "observacion", "observaciones"));

                aplicarMontosYObservacion(item, facturado, abonado, motivoTexto, obsTexto, tieneObservacionSeparada);
                aplicarRefacturaDesdeLista(item, row, refCols);

                doc.getItems().add(item);
                if (groupKey != null) {
                    debitadosPorGrupo.computeIfAbsent(groupKey, k -> new ArrayList<>()).add(item);
                }
                totalDebitado = totalDebitado.add(debito);
            }

            consolidarRenglonesPartidos(aprobadosPorGrupo, debitadosPorGrupo);
            doc.setTotalDebitadoArchivo(totalDebitado.setScale(2, RoundingMode.HALF_UP));
        }
    }

    private void parsearExcel(DebitoDocumentoExtraidoDTO doc, byte[] bytes, TabularConfig config) throws Exception {
        try (InputStream is = new ByteArrayInputStream(bytes);
             Workbook workbook = WorkbookFactory.create(is)) {

            Sheet sheet = workbook.getSheet("planillaDebito");
            if (sheet == null) {
                // Si tiene hojas con nombres específicos como LIQ_...
                for (int s = 0; s < workbook.getNumberOfSheets(); s++) {
                    Sheet cur = workbook.getSheetAt(s);
                    if (cur.getSheetName().toUpperCase().startsWith("LIQ_")) {
                        sheet = cur;
                        break;
                    }
                }
            }
            if (sheet == null) {
                sheet = workbook.getSheetAt(0);
            }

            // Buscar fila de encabezados en las primeras 25 filas
            int headerRowIdx = -1;
            Map<String, Integer> headerMap = new HashMap<>();

            for (int r = 0; r <= Math.min(25, sheet.getLastRowNum()); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                // Chequear si en esta fila está la referencia de la factura
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val != null) {
                        parsearFacturaDesdeTexto(doc, val);
                    }
                }

                Map<String, Integer> tempMap = new HashMap<>();
                for (int c = 0; c < row.getLastCellNum(); c++) {
                    String val = getCellString(row.getCell(c));
                    if (val != null && !val.isBlank() && !esColumnaMotivoDebitoEstandar(val) && !esColumnaRefactura(val)) {
                        tempMap.put(normalizeHeaderKey(val), c);
                    }
                }

                // Evaluar si coincide con encabezados de fecha o débito o afiliado
                boolean tieneFecha = hasAnyHeader(tempMap, config != null ? config.colFecha : new String[]{"fecha"});
                boolean tieneDebito = hasAnyHeader(tempMap, config != null ? config.colDebitado : new String[]{"debito", "diferencia", "ajustado"});
                boolean tieneSocio = hasAnyHeader(tempMap, config != null ? config.colSocio : new String[]{"afiliado", "socio", "asociado"});

                if ((tieneFecha && tieneDebito) || (tieneSocio && tieneDebito) || tempMap.size() >= 5) {
                    headerRowIdx = r;
                    headerMap = tempMap;
                    break;
                }
            }

            if (headerRowIdx == -1) {
                return;
            }

            String[] colsFecha = config != null ? config.colFecha : new String[]{"fecharealiz", "fechaorden", "fechaprestacion", "fechaprestac", "fecha"};
            String[] colsSocio = config != null ? config.colSocio : new String[]{"afiliado", "socio", "asociado"};
            String[] colsPaciente = config != null ? config.colPaciente : new String[]{"paciente", "apellidoynombres"};
            String[] colsCodigo = config != null ? config.colCodigo : new String[]{"practica", "codigo"};
            String[] colsDescripcion = config != null ? config.colDescripcion : new String[]{"descripcion", "detalle"};
            String[] colsFacturado = config != null ? config.colFacturado : new String[]{"facturado", "importefacturado"};
            String[] colsLiquidado = config != null ? config.colLiquidado : new String[]{"liquidado", "importeliquidado"};
            String[] colsDebitado = config != null ? config.colDebitado : new String[]{"debito", "diferencia", "ajustado"};
            String[] colsMotivo = config != null ? config.colMotivo : new String[]{"motivo", "observacion"};

            boolean tieneItemOrden = headerMap.containsKey("itemorden");
            RefacturaColumnIndices refCols = detectarColumnasRefacturaExcel(sheet.getRow(headerRowIdx));
            registrarColumnasEstandarizadasDetectadas(doc, refCols);
            Integer motivoColIdx = findFirstColumnIndex(headerMap, colsMotivo);
            Integer obsColIdx = findFirstColumnIndex(headerMap, "observacion", "observaciones");
            boolean tieneObservacionSeparada = obsColIdx != null && (!obsColIdx.equals(motivoColIdx) || refCols.colMotivoDebito != -1);

            Map<String, BigDecimal[]> aprobadosPorGrupo = new HashMap<>();
            Map<String, List<DebitoItemExtraidoDTO>> debitadosPorGrupo = new HashMap<>();

            BigDecimal totalDebitado = BigDecimal.ZERO;
            int itemIndex = 1;

            for (int r = headerRowIdx + 1; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                BigDecimal debito = extraerMontoExcel(row, headerMap, colsDebitado);
                if (config != null && config.esDebitoNegativo) {
                    if (debito.compareTo(BigDecimal.ZERO) < 0) {
                        debito = debito.abs();
                    } else {
                        debito = BigDecimal.ZERO;
                    }
                }
                debito = debito.setScale(2, RoundingMode.HALF_UP);

                String itemOrden = tieneItemOrden ? extraerStringExcel(row, headerMap, "itemorden") : null;
                LocalDate fecha = extraerFechaExcel(row, headerMap, colsFecha);
                String socio = extraerStringExcel(row, headerMap, colsSocio);
                String rawCodigo = extraerStringExcel(row, headerMap, colsCodigo);
                String rawDesc = extraerStringExcel(row, headerMap, colsDescripcion);
                String codigoExtraido = extraerCodigo(rawCodigo, rawDesc);
                String groupKey = tieneItemOrden
                        ? buildSiblingGroupKey(itemOrden, socio, fecha != null ? fecha.toString() : null, codigoExtraido)
                        : null;

                if (debito.compareTo(BigDecimal.ZERO) <= 0) {
                    if (groupKey != null) {
                        BigDecimal facturadoAprob = extraerMontoExcel(row, headerMap, colsFacturado).setScale(2, RoundingMode.HALF_UP);
                        if (facturadoAprob.compareTo(BigDecimal.ZERO) > 0) {
                            BigDecimal abonadoAprob = extraerMontoExcel(row, headerMap, colsLiquidado).setScale(2, RoundingMode.HALF_UP);
                            BigDecimal[] acc = aprobadosPorGrupo.computeIfAbsent(
                                    groupKey, k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
                            acc[0] = acc[0].add(facturadoAprob);
                            acc[1] = acc[1].add(abonadoAprob);
                        }
                    }
                    continue;
                }

                String paciente = extraerStringExcel(row, headerMap, colsPaciente);

                if (fecha == null && socio == null && paciente == null && rawCodigo == null) {
                    continue;
                }

                DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
                item.setNumeroFila(itemIndex++);
                item.setDebitado(debito);

                item.setFecha(fecha);
                item.setFechaSinAnio(esCeldaFechaSinAnioExcel(row, headerMap, colsFecha));
                item.setSocio(socio);
                item.setPaciente(paciente);

                if (rawCodigo != null && rawCodigo.contains(" - ") && (rawDesc == null || rawDesc.isBlank() || rawDesc.equals(rawCodigo))) {
                    String[] parts = rawCodigo.split(" - ", 2);
                    item.setCodigo(parts[0].trim());
                    item.setDescripcion(parts[1].trim());
                } else {
                    item.setCodigo(rawCodigo);
                    item.setDescripcion(rawDesc);
                }

                BigDecimal facturado = extraerMontoExcel(row, headerMap, colsFacturado).setScale(2, RoundingMode.HALF_UP);
                BigDecimal abonado = extraerMontoExcel(row, headerMap, colsLiquidado).setScale(2, RoundingMode.HALF_UP);
                String motivoTexto = extraerCodigoMotivoExcel(row, headerMap, colsMotivo);
                String obsTexto = normalizarEspacios(extraerStringExcel(row, headerMap, "observacion", "observaciones"));

                aplicarMontosYObservacion(item, facturado, abonado, motivoTexto, obsTexto, tieneObservacionSeparada);
                aplicarRefacturaDesdeFilaExcel(item, row, refCols);

                doc.getItems().add(item);
                if (groupKey != null) {
                    debitadosPorGrupo.computeIfAbsent(groupKey, k -> new ArrayList<>()).add(item);
                }
                totalDebitado = totalDebitado.add(debito);
            }

            consolidarRenglonesPartidos(aprobadosPorGrupo, debitadosPorGrupo);
            doc.setTotalDebitadoArchivo(totalDebitado.setScale(2, RoundingMode.HALF_UP));
        }
    }

    private void aplicarMontosYObservacion(DebitoItemExtraidoDTO item,
                                           BigDecimal facturado,
                                           BigDecimal abonado,
                                           String motivoTexto,
                                           String obsTexto,
                                           boolean tieneObservacionSeparada) {
        String textoMontos = obsTexto != null ? obsTexto : motivoTexto;
        if (textoMontos != null) {
            if (facturado.compareTo(BigDecimal.ZERO) == 0) {
                BigDecimal factObs = extraerMontoDesdePatron(textoMontos, PATTERN_VALOR_FACT);
                if (factObs != null) {
                    facturado = factObs;
                }
            }
            if (abonado.compareTo(BigDecimal.ZERO) == 0) {
                BigDecimal convObs = extraerMontoDesdePatron(textoMontos, PATTERN_VALOR_CONV);
                if (convObs != null) {
                    abonado = convObs;
                }
            }
        }
        item.setFacturado(facturado);
        item.setAbonado(abonado);
        item.setMotivoTexto(motivoTexto);
        if (tieneObservacionSeparada && obsTexto != null) {
            item.setObservaciones(obsTexto);
        }
    }

    private BigDecimal extraerMontoDesdePatron(String texto, Pattern pattern) {
        Matcher m = pattern.matcher(texto);
        if (m.find()) {
            return parseBigDecimal(m.group(1)).setScale(2, RoundingMode.HALF_UP);
        }
        return null;
    }

    private static void consolidarRenglonesPartidos(Map<String, BigDecimal[]> aprobadosPorGrupo,
                                                    Map<String, List<DebitoItemExtraidoDTO>> debitadosPorGrupo) {
        if (aprobadosPorGrupo.isEmpty() || debitadosPorGrupo.isEmpty()) {
            return;
        }
        for (Map.Entry<String, List<DebitoItemExtraidoDTO>> entry : debitadosPorGrupo.entrySet()) {
            List<DebitoItemExtraidoDTO> debsGrupo = entry.getValue();
            if (debsGrupo.size() != 1) {
                continue;
            }
            BigDecimal[] aprob = aprobadosPorGrupo.get(entry.getKey());
            if (aprob != null && aprob[0].compareTo(BigDecimal.ZERO) > 0) {
                DebitoItemExtraidoDTO item = debsGrupo.get(0);
                item.setFacturado(item.getFacturado().add(aprob[0]).setScale(2, RoundingMode.HALF_UP));
                item.setAbonado(item.getAbonado().add(aprob[1]).setScale(2, RoundingMode.HALF_UP));
            }
        }
    }

    private static String buildSiblingGroupKey(String itemOrden, String socio, String fechaRaw, String codigo) {
        if (itemOrden == null || socio == null || fechaRaw == null || fechaRaw.isBlank() || codigo == null || codigo.isBlank()) {
            return null;
        }
        int slash = itemOrden.indexOf('/');
        if (slash <= 0) {
            return null;
        }
        String itemBase = itemOrden.substring(0, slash).trim();
        if (itemBase.isEmpty()) {
            return null;
        }
        return itemBase + "|" + socio.trim() + "|" + fechaRaw.trim() + "|" + codigo.trim();
    }

    private static String extraerCodigo(String rawCodigo, String rawDesc) {
        if (rawCodigo != null && rawCodigo.contains(" - ") && (rawDesc == null || rawDesc.isBlank() || rawDesc.equals(rawCodigo))) {
            return rawCodigo.split(" - ", 2)[0].trim();
        }
        return rawCodigo != null ? rawCodigo.trim() : null;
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

    private static String normalizarEspacios(String texto) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        return PATTERN_MULTI_SPACE.matcher(texto).replaceAll(" ").trim();
    }

    private boolean hasAnyHeader(Map<String, Integer> map, String... names) {
        for (String n : names) {
            if (map.containsKey(normalizeHeaderKey(n))) return true;
        }
        return false;
    }

    private BigDecimal extraerMonto(List<String> row, Map<String, Integer> headerMap, String... colNames) {
        String val = getColumnValue(row, headerMap, colNames);
        return parseBigDecimal(val);
    }

    private String getCellString(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.STRING) {
            String s = cell.getStringCellValue().trim();
            return s.isEmpty() ? null : s;
        } else if (cell.getCellType() == CellType.NUMERIC) {
            if (DateUtil.isCellDateFormatted(cell)) {
                LocalDate ld = getCellDate(cell);
                return ld != null ? ld.format(DATE_FMT_ARG) : null;
            }
            double d = cell.getNumericCellValue();
            if (d == (long) d) return String.valueOf((long) d);
            return String.valueOf(d);
        } else if (cell.getCellType() == CellType.BOOLEAN) {
            return String.valueOf(cell.getBooleanCellValue());
        }
        return null;
    }

    private LocalDate getCellDate(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            try {
                Date d = cell.getDateCellValue();
                if (d != null) {
                    return d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                }
            } catch (Exception ignored) {}
        } else if (cell.getCellType() == CellType.STRING) {
            return parseLocalDate(cell.getStringCellValue());
        }
        return null;
    }

    private String extraerStringExcel(Row row, Map<String, Integer> headerMap, String... colNames) {
        for (String name : colNames) {
            Integer idx = headerMap.get(normalizeHeaderKey(name));
            if (idx != null && idx < row.getLastCellNum()) {
                String val = getCellString(row.getCell(idx));
                if (val != null && !val.isBlank()) {
                    return val.trim();
                }
            }
        }
        return null;
    }

    private String extraerCodigoMotivoExcel(Row row, Map<String, Integer> headerMap, String... colNames) {
        for (String name : colNames) {
            Integer idx = headerMap.get(normalizeHeaderKey(name));
            if (idx != null && idx < row.getLastCellNum()) {
                String val = getCellStringCodigoMotivo(row.getCell(idx));
                if (val != null && !val.isBlank()) {
                    return val.trim();
                }
            }
        }
        return null;
    }

    private BigDecimal extraerMontoExcel(Row row, Map<String, Integer> headerMap, String... colNames) {
        for (String name : colNames) {
            Integer idx = headerMap.get(normalizeHeaderKey(name));
            if (idx != null && idx < row.getLastCellNum()) {
                Cell cell = row.getCell(idx);
                if (cell != null) {
                    if (cell.getCellType() == CellType.NUMERIC) {
                        return BigDecimal.valueOf(cell.getNumericCellValue());
                    } else if (cell.getCellType() == CellType.STRING) {
                        return parseBigDecimal(cell.getStringCellValue());
                    }
                }
            }
        }
        return BigDecimal.ZERO;
    }

    private LocalDate extraerFechaExcel(Row row, Map<String, Integer> headerMap, String... colNames) {
        for (String name : colNames) {
            Integer idx = headerMap.get(normalizeHeaderKey(name));
            if (idx != null && idx < row.getLastCellNum()) {
                Cell cell = row.getCell(idx);
                if (cell != null) {
                    LocalDate fecha = getCellDate(cell);
                    if (fecha != null) {
                        return fecha;
                    }
                }
            }
        }
        return null;
    }

    private boolean esCeldaFechaSinAnioExcel(Row row, Map<String, Integer> headerMap, String... colNames) {
        for (String name : colNames) {
            Integer idx = headerMap.get(normalizeHeaderKey(name));
            if (idx != null && idx < row.getLastCellNum()) {
                Cell cell = row.getCell(idx);
                if (cell != null) {
                    if (cell.getCellType() == CellType.STRING) {
                        String val = cell.getStringCellValue();
                        if (val != null && !val.isBlank()) {
                            return esFechaSinAnio(val);
                        }
                    } else if (getCellDate(cell) != null) {
                        return false;
                    }
                }
            }
        }
        return false;
    }
}
