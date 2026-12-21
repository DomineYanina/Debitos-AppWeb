package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractDebitoParser;
import org.apache.poi.openxml4j.opc.OPCPackage;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.util.XMLHelper;
import org.apache.poi.xssf.eventusermodel.ReadOnlySharedStringsTable;
import org.apache.poi.xssf.eventusermodel.XSSFReader;
import org.apache.poi.xssf.eventusermodel.XSSFSheetXMLHandler;
import org.apache.poi.xssf.model.SharedStrings;
import org.apache.poi.xssf.model.StylesTable;
import org.apache.poi.xssf.usermodel.XSSFComment;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.xml.sax.InputSource;
import org.xml.sax.XMLReader;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Helper especializado para el Formato B de Premedic (810): archivos Excel provenientes
 * de la conversión de su reporte PDF "Resumen de débitos para el prestador" (Ambulatorio).
 *
 * <p>Utiliza lectura streaming SAX de Apache POI para archivos .xlsx a fin de evitar
 * materializar en heap decenas de miles de celdas combinadas e imágenes embebidas,
 * cortando inmediatamente la lectura al alcanzar el cuadro resumen ("Total Débito")
 * o el anexo informativo "Copagos descontados al prestador".</p>
 */
final class PremedicResumenExcelHelper {

    private static final Logger log = LoggerFactory.getLogger(PremedicResumenExcelHelper.class);

    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_NON_ALNUM = Pattern.compile("[^a-z0-9]");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");
    private static final Pattern PATTERN_PAGINA = Pattern.compile("^\\s*Pag\\s+\\d+\\s+de\\s+\\d+\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern PATTERN_PERIODO = Pattern.compile("(?i)Per[ií]odo\\s*:?\\s*(\\d{1,2})/(\\d{4})");
    private static final Pattern PATTERN_CONTRATO_INTE = Pattern.compile("\\b(\\d{6,9})\\s*/\\s*(\\d{1,2})\\b");
    private static final Pattern PATTERN_ITEM_INICIO = Pattern.compile("^\\s*(\\d+)\\b");
    private static final Pattern PATTERN_ORIGEN_PLAN = Pattern.compile(
            "\\s+(?:DESREGUL|DIRECTO|MONOTRIB|OBRA|CONVENIO|AUTONOM\\w*|EMP\\w*|PLAN|PMO|BASICO)\\b.*$",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern PATTERN_FECHA_PARTIDA = Pattern.compile("(\\d{2}/\\d{2}/)\\s*(20)\\s*(2\\d?)");
    private static final Pattern PATTERN_FECHA_COMPLETA = Pattern.compile("\\b(\\d{2})/(\\d{2})/(\\d{4})\\b");
    private static final Pattern PATTERN_FECHA_TRUNCADA = Pattern.compile("\\b(\\d{2})/(\\d{2})/20\\d?\\b");
    private static final Pattern PATTERN_MONTO = Pattern.compile("(?<!\\d)(\\d{1,3}(?:,\\d{3})*\\.\\d{2})(?!\\d)");
    private static final Pattern PATTERN_MONTO_PURO = Pattern.compile("^\\s*(\\d{1,3}(?:,\\d{3})*\\.\\d{2})(?:\\s*\\*)?\\s*$");
    private static final Pattern PATTERN_CODIGO_SOLO = Pattern.compile("^\\s*(\\d{2}\\.\\d{2}\\.\\d{2}|\\d{3,8})\\s*$");
    private static final Pattern PATTERN_CODIGO_LINEA = Pattern.compile("^\\s*(\\d{2}\\.\\d{2}\\.\\d{2}|\\d{3,8})\\s+(.+)$");
    private static final Pattern PATTERN_CANT_FINAL = Pattern.compile("\\s{3,}\\d{1,3}\\s*$");
    private static final Pattern PATTERN_DEM_CONOCIDO = Pattern.compile(
            "(?i)\\bDem:\\s*-\\s*[A-ZÁÉÍÓÚÑ0-9.\\s]{3,35}?(?=\\s+(?:No\\s+coincide|Requiere|Corresponde|Prestaci|El\\s+afiliado|El\\s+valor|NO\\s+CORRESPONDE|Comprobante|COPAGO|DIF|PRACTICA\\s+INCLUIDA|INCLUIDO|NO\\s+POSEE|PRESTACION)|$)"
    );
    private static final Pattern PATTERN_DEM_SOLO = Pattern.compile("(?i)^\\s*Dem:\\s*-.*$");
    private static final Pattern PATTERN_INICIO_MOTIVO = Pattern.compile(
            "(?i)^(?:No\\s+coincide|Requiere\\s+autorizaci|Corresponde\\s+facturar|Prestaci[oó]n\\s+(?:sin\\s+convenio|agrupada)|El\\s+afiliado\\s+alcanz|El\\s+valor\\s+facturado|NO\\s+CORRESPONDE|Comprobante\\s+vencido|COPAGO\\s+NO\\s+DESCONTADO|DIF(?:ERENCIA)?\\s+(?:POR|DE)\\s+(?:VALOR|CO\\s*PAGO)|PRACTICA\\s+INCLUIDA|INCLUIDO\\s+EN|NO\\s+POSEE\\s+VALIDACI|PREST\\w*\\s+DUPLICADA)"
    );

    private static final String[] TABULAR_DEBITO_KEYS = {"ingrevalor", "debito", "importedebito", "importedebitado", "diferencia"};
    private static final String[] TABULAR_ID_KEYS = {
            "extendeno", "comentario", "comentarios", "observacion", "observaciones", "motivo", "motivodebito",
            "prestac", "prestacion", "contra", "contrato", "afi", "paciente", "apellidoynombre", "apellidoynombres",
            "nombre", "fecha", "fechaprestacion", "fechaprestac", "fecharealiz", "codigo", "codigopractica", "practica"
    };

    private static final class StopParsingException extends RuntimeException {
        private static final long serialVersionUID = 1L;
    }

    static final class CellEntry {
        final int col;
        final String text;

        CellEntry(int col, String text) {
            this.col = col;
            this.text = text;
        }
    }

    static final class RowEntry {
        final int rowNum;
        final List<CellEntry> cells;

        RowEntry(int rowNum, List<CellEntry> cells) {
            this.rowNum = rowNum;
            this.cells = cells;
        }
    }

    private static final class ItemBlock {
        final int itemNum;
        final String socioKey;
        final List<RowEntry> rows = new ArrayList<>();
        BigDecimal leakedSubtotal;

        ItemBlock(int itemNum, String socioKey, RowEntry headerRow) {
            this.itemNum = itemNum;
            this.socioKey = socioKey;
            this.rows.add(headerRow);
        }
    }

    private static final class PracticeAccumulator {
        final String codigo;
        final StringBuilder descripcion = new StringBuilder();
        final List<String> motivoLines = new ArrayList<>();
        boolean inMotivo = false;

        PracticeAccumulator(String codigo, String initialDesc) {
            this.codigo = codigo;
            if (initialDesc != null && !initialDesc.isBlank()) {
                this.descripcion.append(initialDesc.trim());
            }
        }
    }

    /**
     * Inspecciona de forma liviana (streaming SAX sobre las primeras ~25 filas no vacías)
     * si un archivo .xlsx corresponde al Formato B ("Resumen de débitos para el prestador").
     * Devuelve {@code false} si detecta encabezados del Formato A (tabular clásico) para
     * garantizar cero regresión en los archivos tabulares de Premedic.
     */
    boolean esFormatoResumenXlsx(byte[] bytes) {
        if (bytes == null || bytes.length == 0) return false;
        List<RowEntry> primerasFilas = new ArrayList<>();
        try {
            streamFirstSheetRows(bytes, row -> {
                primerasFilas.add(row);
                return primerasFilas.size() < 25;
            });
        } catch (Exception e) {
            log.debug("[PremedicResumenExcelHelper] No se pudo inspeccionar .xlsx en streaming: {}", e.getMessage());
            return false;
        }
        return esFormatoResumen(primerasFilas);
    }

    /**
     * Inspecciona las primeras 25 filas de una {@link Sheet} (fallback para .xls antiguos).
     */
    boolean esFormatoResumenSheet(Sheet sheet, Function<Cell, String> cellReader) {
        if (sheet == null) return false;
        List<RowEntry> primerasFilas = extraerFilasDeSheet(sheet, cellReader, 25);
        return esFormatoResumen(primerasFilas);
    }

    private boolean esFormatoResumen(List<RowEntry> filas) {
        if (filas.isEmpty()) return false;

        boolean firmaResumen = false;
        for (RowEntry row : filas) {
            // Prioridad absoluta: si hay encabezados del Formato A (tabular clásico), NO es Formato B.
            if (esFilaEncabezadoTabularClasico(row)) {
                return false;
            }
            String joined = unirCeldas(row.cells);
            String norm = normalizeKey(joined);
            if (norm.contains("resumendedebitosparaelprestador")
                    || (norm.contains("ambulatorio") && norm.contains("sedebita"))
                    || (norm.contains("contrato") && norm.contains("afiliado") && norm.contains("sedebita"))) {
                firmaResumen = true;
            }
        }
        return firmaResumen;
    }

    private boolean esFilaEncabezadoTabularClasico(RowEntry row) {
        Set<String> keys = new HashSet<>();
        for (CellEntry cell : row.cells) {
            String key = normalizeKey(cell.text);
            if (!key.isEmpty()) {
                keys.add(key);
            }
        }
        boolean tieneDebito = false;
        for (String k : TABULAR_DEBITO_KEYS) {
            if (keys.contains(k)) {
                tieneDebito = true;
                break;
            }
        }
        if (!tieneDebito) return false;

        for (String k : TABULAR_ID_KEYS) {
            if (keys.contains(k)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Parsea un archivo .xlsx en Formato B vía streaming SAX, deteniendo la lectura al llegar
     * al cuadro resumen ("Total Débito") o a la sección informativa "Copagos descontados al prestador".
     */
    void parsearXlsx(DebitoDocumentoExtraidoDTO doc, String nombreArchivo, byte[] bytes,
                     AbstractDebitoParser parentParser) throws Exception {
        List<RowEntry> filasSeccion1 = new ArrayList<>();
        final BigDecimal[] totalDeclaradoResumen = {null};
        final boolean[] esperandoTotalDebito = {false};

        streamFirstSheetRows(bytes, row -> {
            String joined = unirCeldas(row.cells);
            String lower = joined.toLowerCase(Locale.ROOT);

            // Corte estricto antes del anexo informativo de copagos
            if (lower.contains("copagos descontados al prestador")
                    || lower.contains("totales copagos")
                    || lower.contains("neto a pagar")) {
                return false;
            }

            // Capturar cuadro resumen de cierre de Sección 1 y cortar luego de leer Total Débito
            if (lower.contains("débitos en revisión ambulatorio")
                    || lower.contains("debitos en revision ambulatorio")
                    || lower.contains("total débito")
                    || lower.contains("total debito")) {
                BigDecimal ultimo = extraerUltimoMonto(joined);
                if (ultimo != null) {
                    totalDeclaradoResumen[0] = ultimo;
                }
                esperandoTotalDebito[0] = true;
                return false;
            }

            if (esperandoTotalDebito[0]) {
                return false;
            }

            filasSeccion1.add(row);
            return true;
        });

        procesarFilasSeccion1(doc, nombreArchivo, filasSeccion1, totalDeclaradoResumen[0], parentParser);
    }

    /**
     * Fallback para libros .xls en Formato B ya abiertos en memoria.
     */
    void parsearSheet(DebitoDocumentoExtraidoDTO doc, String nombreArchivo, Sheet sheet,
                      Function<Cell, String> cellReader, AbstractDebitoParser parentParser) {
        List<RowEntry> todas = extraerFilasDeSheet(sheet, cellReader, Integer.MAX_VALUE);
        List<RowEntry> filasSeccion1 = new ArrayList<>();
        BigDecimal totalDeclarado = null;

        for (RowEntry row : todas) {
            String joined = unirCeldas(row.cells);
            String lower = joined.toLowerCase(Locale.ROOT);
            if (lower.contains("copagos descontados al prestador")
                    || lower.contains("totales copagos")
                    || lower.contains("neto a pagar")) {
                break;
            }
            if (lower.contains("débitos en revisión ambulatorio")
                    || lower.contains("debitos en revision ambulatorio")
                    || lower.contains("total débito")
                    || lower.contains("total debito")) {
                totalDeclarado = extraerUltimoMonto(joined);
                break;
            }
            filasSeccion1.add(row);
        }

        procesarFilasSeccion1(doc, nombreArchivo, filasSeccion1, totalDeclarado, parentParser);
    }

    private void procesarFilasSeccion1(DebitoDocumentoExtraidoDTO doc, String nombreArchivo,
                                       List<RowEntry> filasSeccion1, BigDecimal totalDeclaradoResumen,
                                       AbstractDebitoParser parentParser) {
        LocalDate fechaRefPeriodo = null;
        List<RowEntry> filasDatos = new ArrayList<>();

        for (RowEntry row : filasSeccion1) {
            String joined = unirCeldas(row.cells);

            if (doc.getFacturaNumeroDetectado() == null) {
                for (CellEntry cell : row.cells) {
                    if (parentParser.parsearFacturaDesdeTexto(doc, cell.text)) {
                        break;
                    }
                }
            }

            if (fechaRefPeriodo == null) {
                Matcher mp = PATTERN_PERIODO.matcher(joined);
                if (mp.find()) {
                    try {
                        int mes = Integer.parseInt(mp.group(1));
                        int anio = Integer.parseInt(mp.group(2));
                        if (mes >= 1 && mes <= 12 && anio >= 2000 && anio <= 2100) {
                            fechaRefPeriodo = YearMonth.of(anio, mes).atEndOfMonth();
                        }
                    } catch (Exception ignored) {
                    }
                }
            }

            if (esFilaRuidoEncabezadoOPie(joined)) {
                continue;
            }
            filasDatos.add(row);
        }

        // Agrupar filas en bloques por cabecera de afiliado/ítem, unificando continuaciones entre páginas
        List<ItemBlock> bloques = construirBloques(filasDatos);

        BigDecimal totalCalculado = BigDecimal.ZERO;
        int itemSeq = 1;

        for (ItemBlock bloque : bloques) {
            List<DebitoItemExtraidoDTO> itemsBloque = parsearBloque(bloque, fechaRefPeriodo, itemSeq);
            for (DebitoItemExtraidoDTO it : itemsBloque) {
                doc.getItems().add(it);
                totalCalculado = totalCalculado.add(it.getDebitado());
                itemSeq++;
            }
        }

        doc.setTotalDebitadoArchivo(totalCalculado.setScale(2, RoundingMode.HALF_UP));

        if (totalDeclaradoResumen != null) {
            BigDecimal diff = doc.getTotalDebitadoArchivo().subtract(totalDeclaradoResumen).abs();
            if (diff.compareTo(new BigDecimal("1.00")) > 0) {
                log.warn("[PremedicResumenExcelHelper] Diferencia de cuadratura en '{}': suma ítems={} vs Total Débito resumen={} (diff={})",
                        nombreArchivo, doc.getTotalDebitadoArchivo(), totalDeclaradoResumen, diff);
            } else {
                log.info("[PremedicResumenExcelHelper] Procesado '{}' (Formato Resumen): {} ítems en {} bloques, suma={}, Total Débito resumen={}",
                        nombreArchivo, doc.getItems().size(), bloques.size(), doc.getTotalDebitadoArchivo(), totalDeclaradoResumen);
            }
        } else {
            log.info("[PremedicResumenExcelHelper] Procesado '{}' (Formato Resumen): {} ítems en {} bloques, suma={}",
                    nombreArchivo, doc.getItems().size(), bloques.size(), doc.getTotalDebitadoArchivo());
        }
    }

    private List<ItemBlock> construirBloques(List<RowEntry> filasDatos) {
        List<ItemBlock> rawBlocks = new ArrayList<>();
        ItemBlock current = null;

        for (RowEntry row : filasDatos) {
            String joined = unirCeldas(row.cells);
            Matcher mContrato = PATTERN_CONTRATO_INTE.matcher(joined);
            if (mContrato.find()) {
                int itemNum = -1;
                Matcher mItem = PATTERN_ITEM_INICIO.matcher(joined);
                if (mItem.find()) {
                    try {
                        itemNum = Integer.parseInt(mItem.group(1));
                    } catch (NumberFormatException ignored) {
                    }
                }

                // Verificar si alguna celda de esta nueva cabecera arrastra en su línea 0 el subtotal del bloque anterior
                BigDecimal leaked = extraerSubtotalFiltradoEnCabecera(row);
                if (leaked != null && current != null) {
                    current.leakedSubtotal = leaked;
                }

                String socioKey = construirSocio(mContrato.group(1), mContrato.group(2));
                ItemBlock nuevo = new ItemBlock(itemNum, socioKey, row);
                rawBlocks.add(nuevo);
                current = nuevo;
            } else if (current != null) {
                current.rows.add(row);
            }
        }

        // Unificar bloques consecutivos que continúan el mismo ítem tras un salto de página (ej. ítems 270 y 757)
        List<ItemBlock> merged = new ArrayList<>();
        for (ItemBlock blk : rawBlocks) {
            if (!merged.isEmpty()) {
                ItemBlock prev = merged.get(merged.size() - 1);
                if (blk.itemNum > 0 && blk.itemNum == prev.itemNum
                        && Objects.equals(blk.socioKey, prev.socioKey)) {
                    for (int i = 1; i < blk.rows.size(); i++) {
                        prev.rows.add(blk.rows.get(i));
                    }
                    if (blk.leakedSubtotal != null) {
                        prev.leakedSubtotal = blk.leakedSubtotal;
                    }
                    continue;
                }
            }
            merged.add(blk);
        }

        return merged;
    }

    private List<DebitoItemExtraidoDTO> parsearBloque(ItemBlock bloque, LocalDate fechaRefPeriodo, int startSeq) {
        List<DebitoItemExtraidoDTO> result = new ArrayList<>();
        if (bloque.rows.size() < 2) {
            return result;
        }

        // 1. Parsear cabecera del bloque (limpiando eventual subtotal filtrado en la primera línea de una celda)
        String hdrLimpio = reconstruirTextoCabecera(bloque.rows.get(0));
        String hdrFechaNorm = PATTERN_FECHA_PARTIDA.matcher(hdrLimpio).replaceAll("$1$2$3");

        String socio = bloque.socioKey;
        String paciente = extraerPacienteDeCabecera(hdrFechaNorm);

        LocalDate fecha = null;
        boolean fechaSinAnio = false;
        Matcher mFull = PATTERN_FECHA_COMPLETA.matcher(hdrFechaNorm);
        if (mFull.find()) {
            try {
                fecha = LocalDate.of(
                        Integer.parseInt(mFull.group(3)),
                        Integer.parseInt(mFull.group(2)),
                        Integer.parseInt(mFull.group(1))
                );
            } catch (Exception ignored) {
            }
        } else {
            Matcher mTrunc = PATTERN_FECHA_TRUNCADA.matcher(hdrFechaNorm);
            if (mTrunc.find()) {
                int dia = Integer.parseInt(mTrunc.group(1));
                int mes = Integer.parseInt(mTrunc.group(2));
                fecha = AbstractDebitoParser.resolverFechaSinAnio(dia, mes, fechaRefPeriodo);
                fechaSinAnio = (fecha != null);
            }
        }

        // 2. Extraer prácticas y montos del cuerpo (bloque.rows[1..n-1])
        List<PracticeAccumulator> practices = new ArrayList<>();
        List<BigDecimal> bodyAmounts = new ArrayList<>();

        for (int i = 1; i < bloque.rows.size(); i++) {
            RowEntry row = bloque.rows.get(i);
            List<CellEntry> cells = row.cells;
            if (cells.isEmpty()) continue;

            // Caso A: Fila con columnas separadas (col 0 = solo código, col 2/3 = descripción, col derecha = cant/importe)
            if (cells.size() >= 2 && cells.get(0).col == 0 && PATTERN_CODIGO_SOLO.matcher(cells.get(0).text).matches()) {
                String codigo = cells.get(0).text.trim();
                String desc = limpiarCantidadFinal(cells.get(1).text);
                practices.add(new PracticeAccumulator(codigo, desc));

                for (int cIdx = 2; cIdx < cells.size(); cIdx++) {
                    extraerMontosDeTexto(cells.get(cIdx).text, bodyAmounts);
                }
                continue;
            }

            // Caso B: Filas multilínea o filas de motivo/subtotal
            for (CellEntry cell : cells) {
                if (cell.col == 0) {
                    procesarCeldaColumnaPrincipal(cell.text, practices, bodyAmounts);
                } else {
                    // Celdas a la derecha: pueden contener "Dem: -...", importes, o "Sucur: ..."
                    if (PATTERN_DEM_SOLO.matcher(cell.text.trim()).matches()) {
                        continue;
                    }
                    extraerMontosDeTexto(cell.text, bodyAmounts);
                }
            }
        }

        if (practices.isEmpty() || bodyAmounts.isEmpty()) {
            log.warn("[PremedicResumenExcelHelper] Bloque item={} ({}) omitido: prácticas={}, importes={}",
                    bloque.itemNum, socio, practices.size(), bodyAmounts.size());
            return result;
        }

        // 3. Separar importes de prácticas del subtotal de cierre del bloque
        List<BigDecimal> practiceAmounts;
        BigDecimal subtotalBloque;
        if (bloque.leakedSubtotal != null) {
            subtotalBloque = bloque.leakedSubtotal;
            practiceAmounts = new ArrayList<>(bodyAmounts);
        } else if (bodyAmounts.size() > practices.size()) {
            subtotalBloque = bodyAmounts.get(bodyAmounts.size() - 1);
            practiceAmounts = new ArrayList<>(bodyAmounts.subList(0, bodyAmounts.size() - 1));
        } else {
            practiceAmounts = new ArrayList<>(bodyAmounts);
            subtotalBloque = bodyAmounts.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        if (practiceAmounts.size() != practices.size()) {
            log.warn("[PremedicResumenExcelHelper] Desajuste prácticas vs importes en item={} ({}): prácticas={}, importes={}, subtotal={}",
                    bloque.itemNum, socio, practices.size(), practiceAmounts.size(), subtotalBloque);
        }

        int count = Math.min(practices.size(), practiceAmounts.size());
        int seq = startSeq;
        for (int i = 0; i < count; i++) {
            PracticeAccumulator p = practices.get(i);
            BigDecimal debitado = practiceAmounts.get(i).setScale(2, RoundingMode.HALF_UP);
            if (debitado.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            String descripcion = normalizarEspacios(p.descripcion.toString());
            String motivoLimpio = construirMotivoLimpio(p.motivoLines);

            DebitoItemExtraidoDTO item = new DebitoItemExtraidoDTO();
            item.setNumeroFila(seq++);
            item.setSocio(socio);
            item.setPaciente(paciente);
            item.setFecha(fecha);
            item.setFechaSinAnio(fechaSinAnio);
            item.setCodigo(p.codigo);
            item.setDescripcion(descripcion);
            item.setFacturado(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            item.setDebitado(debitado);
            item.setAbonado(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            item.setMotivoTexto(motivoLimpio);
            item.setObservaciones(motivoLimpio);

            result.add(item);
        }

        return result;
    }

    private void procesarCeldaColumnaPrincipal(String text, List<PracticeAccumulator> practices,
                                               List<BigDecimal> bodyAmounts) {
        String[] lines = text.split("\\r?\\n");
        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) continue;

            // Descartar líneas de sucursal/autorización sueltas
            if (line.regionMatches(true, 0, "Sucur:", 0, 6)
                    || line.regionMatches(true, 0, "Auto:", 0, 5)) {
                continue;
            }

            // Importe puro en col 0 -> corresponde al subtotal de cierre del bloque
            Matcher mMontoPuro = PATTERN_MONTO_PURO.matcher(line);
            if (mMontoPuro.matches()) {
                bodyAmounts.add(parsearMontoAnglosajon(mMontoPuro.group(1)));
                continue;
            }

            // Inicio de una nueva práctica: "<código>   <descripción>"
            Matcher mCode = PATTERN_CODIGO_LINEA.matcher(line);
            if (mCode.matches() && !esFechaOMontoAlInicio(line)) {
                String codigo = mCode.group(1).trim();
                String desc = limpiarCantidadFinal(mCode.group(2));
                practices.add(new PracticeAccumulator(codigo, desc));
                continue;
            }

            if (practices.isEmpty()) {
                continue;
            }

            PracticeAccumulator current = practices.get(practices.size() - 1);
            if (line.contains("Dem:") || line.contains("DEM:")) {
                current.inMotivo = true;
                String sinDem = limpiarPrefijoDem(line);
                if (sinDem != null && !sinDem.isBlank()) {
                    current.motivoLines.add(sinDem);
                }
                continue;
            }

            if (!current.inMotivo) {
                if (PATTERN_INICIO_MOTIVO.matcher(line).find()) {
                    current.inMotivo = true;
                    current.motivoLines.add(line);
                } else {
                    if (current.descripcion.length() > 0) {
                        current.descripcion.append(' ');
                    }
                    current.descripcion.append(limpiarCantidadFinal(line));
                }
            } else {
                current.motivoLines.add(line);
            }
        }
    }

    private String limpiarPrefijoDem(String line) {
        if (line == null) return null;
        String cleaned = PATTERN_DEM_CONOCIDO.matcher(line).replaceFirst("").trim();
        if (cleaned.regionMatches(true, 0, "Dem:", 0, 4)) {
            return null;
        }
        return cleaned;
    }

    private String construirMotivoLimpio(List<String> lines) {
        if (lines == null || lines.isEmpty()) return null;
        StringBuilder sb = new StringBuilder();
        for (String ln : lines) {
            String clean = normalizarEspacios(ln);
            if (clean == null) continue;
            if (sb.length() > 0) {
                sb.append(' ');
            }
            sb.append(clean);
        }
        String joined = normalizarEspacios(sb.toString());
        if (joined == null) return null;
        // Normalizar espacios antes de comas generados por columnas de ancho fijo del PDF
        joined = joined.replaceAll("\\s+,", ",");
        return joined.trim();
    }

    private String reconstruirTextoCabecera(RowEntry headerRow) {
        StringBuilder sb = new StringBuilder();
        for (CellEntry cell : headerRow.cells) {
            String[] lines = cell.text.split("\\r?\\n");
            List<String> nonEmpty = new ArrayList<>();
            for (String ln : lines) {
                String t = ln.trim();
                if (!t.isEmpty()) {
                    nonEmpty.add(t);
                }
            }
            int startIdx = 0;
            if (nonEmpty.size() >= 2 && PATTERN_MONTO_PURO.matcher(nonEmpty.get(0)).matches()) {
                startIdx = 1;
            }
            for (int i = startIdx; i < nonEmpty.size(); i++) {
                if (sb.length() > 0) sb.append(' ');
                sb.append(nonEmpty.get(i));
            }
        }
        return sb.toString();
    }

    private BigDecimal extraerSubtotalFiltradoEnCabecera(RowEntry headerRow) {
        for (CellEntry cell : headerRow.cells) {
            String[] lines = cell.text.split("\\r?\\n");
            List<String> nonEmpty = new ArrayList<>();
            for (String ln : lines) {
                String t = ln.trim();
                if (!t.isEmpty()) nonEmpty.add(t);
            }
            if (nonEmpty.size() >= 2) {
                Matcher m = PATTERN_MONTO_PURO.matcher(nonEmpty.get(0));
                if (m.matches()) {
                    return parsearMontoAnglosajon(m.group(1));
                }
            }
        }
        return null;
    }

    private String extraerPacienteDeCabecera(String hdrNorm) {
        Matcher mContrato = PATTERN_CONTRATO_INTE.matcher(hdrNorm);
        if (!mContrato.find()) return null;

        String after = hdrNorm.substring(mContrato.end()).trim();
        // Cortar antes del bloque de Origen/Plan o fecha
        String sinOrigen = PATTERN_ORIGEN_PLAN.matcher(after).replaceFirst("").trim();
        sinOrigen = PATTERN_FECHA_COMPLETA.matcher(sinOrigen).replaceFirst("").trim();
        sinOrigen = PATTERN_FECHA_TRUNCADA.matcher(sinOrigen).replaceFirst("").trim();
        return normalizarEspacios(sinOrigen);
    }

    private void extraerMontosDeTexto(String text, List<BigDecimal> target) {
        if (text == null || text.isBlank()) return;
        Matcher m = PATTERN_MONTO.matcher(text);
        while (m.find()) {
            target.add(parsearMontoAnglosajon(m.group(1)));
        }
    }

    private BigDecimal extraerUltimoMonto(String text) {
        if (text == null || text.isBlank()) return null;
        BigDecimal last = null;
        Matcher m = PATTERN_MONTO.matcher(text);
        while (m.find()) {
            last = parsearMontoAnglosajon(m.group(1));
        }
        return last;
    }

    private BigDecimal parsearMontoAnglosajon(String raw) {
        if (raw == null || raw.isBlank()) return BigDecimal.ZERO;
        try {
            return new BigDecimal(raw.replace(",", "").trim()).setScale(2, RoundingMode.HALF_UP);
        } catch (NumberFormatException ex) {
            return BigDecimal.ZERO;
        }
    }

    private boolean esFilaRuidoEncabezadoOPie(String joined) {
        if (joined == null || joined.isBlank()) return true;
        String trimmed = joined.trim();
        if (PATTERN_PAGINA.matcher(trimmed).find()) return true;
        String upper = trimmed.toUpperCase(Locale.ROOT);
        return upper.startsWith("GRUPO PREMEDIC")
                || upper.startsWith("AMBULATORIO")
                || upper.startsWith("SRES.")
                || upper.startsWith("DE NUESTRA MAYOR")
                || upper.startsWith("DE $");
    }

    private boolean esFechaOMontoAlInicio(String line) {
        return line.matches("^\\d{2}/\\d{2}.*") || line.matches("^\\d+\\.\\d{2}(?:\\s+.*|$)");
    }

    private String limpiarCantidadFinal(String desc) {
        if (desc == null) return "";
        return PATTERN_CANT_FINAL.matcher(desc).replaceFirst("").trim();
    }

    private String construirSocio(String contra, String inte) {
        String c = contra != null ? contra.trim() : "";
        String i = inte != null ? inte.trim() : "";
        if (c.isEmpty()) return null;
        if (!i.isEmpty()) {
            String intePad = i.matches("\\d") ? "0" + i : i;
            return c + "/" + intePad;
        }
        return c;
    }

    private String unirCeldas(List<CellEntry> cells) {
        StringBuilder sb = new StringBuilder();
        for (CellEntry c : cells) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(c.text);
        }
        return sb.toString();
    }

    private static String normalizeKey(String text) {
        if (text == null) return "";
        String norm = Normalizer.normalize(text, Normalizer.Form.NFD);
        norm = PATTERN_DIACRITICS.matcher(norm).replaceAll("");
        return PATTERN_NON_ALNUM.matcher(norm.toLowerCase(Locale.ROOT)).replaceAll("");
    }

    private static String normalizarEspacios(String texto) {
        if (texto == null || texto.isBlank()) return null;
        return PATTERN_MULTI_SPACE.matcher(texto).replaceAll(" ").trim();
    }

    private List<RowEntry> extraerFilasDeSheet(Sheet sheet, Function<Cell, String> cellReader, int maxNonEmptyRows) {
        List<RowEntry> result = new ArrayList<>();
        if (sheet == null) return result;
        for (int r = 0; r <= sheet.getLastRowNum(); r++) {
            Row row = sheet.getRow(r);
            if (row == null) continue;
            short lastCell = row.getLastCellNum();
            if (lastCell <= 0) continue;
            List<CellEntry> cells = new ArrayList<>();
            for (int c = 0; c < lastCell; c++) {
                String val = cellReader.apply(row.getCell(c));
                if (val != null && !val.isBlank()) {
                    cells.add(new CellEntry(c, val));
                }
            }
            if (!cells.isEmpty()) {
                result.add(new RowEntry(r, cells));
                if (result.size() >= maxNonEmptyRows) {
                    break;
                }
            }
        }
        return result;
    }

    /**
     * Lee en streaming SAX la primera hoja de un archivo .xlsx.
     * {@code rowConsumer} recibe cada fila no vacía y devuelve {@code false} para abortar la lectura.
     */
    private void streamFirstSheetRows(byte[] bytes, Predicate<RowEntry> rowConsumer) throws Exception {
        try (OPCPackage pkg = OPCPackage.open(new ByteArrayInputStream(bytes))) {
            XSSFReader reader = new XSSFReader(pkg);
            SharedStrings sst = null;
            try {
                sst = new ReadOnlySharedStringsTable(pkg);
            } catch (Exception ignored) {
                try {
                    sst = reader.getSharedStringsTable();
                } catch (Exception ignored2) {
                }
            }
            StylesTable styles = null;
            try {
                styles = reader.getStylesTable();
            } catch (Exception ignored) {
            }

            XSSFReader.SheetIterator sheets = (XSSFReader.SheetIterator) reader.getSheetsData();
            if (!sheets.hasNext()) {
                return;
            }

            try (InputStream sheetStream = sheets.next()) {
                XMLReader xmlReader = XMLHelper.newXMLReader();
                DataFormatter formatter = new DataFormatter(Locale.US);
                XSSFSheetXMLHandler.SheetContentsHandler handler = new XSSFSheetXMLHandler.SheetContentsHandler() {
                    private int currentRow = -1;
                    private List<CellEntry> currentCells = new ArrayList<>();

                    @Override
                    public void startRow(int rowNum) {
                        currentRow = rowNum;
                        currentCells = new ArrayList<>();
                    }

                    @Override
                    public void endRow(int rowNum) {
                        if (!currentCells.isEmpty()) {
                            boolean continuar = rowConsumer.test(new RowEntry(currentRow, currentCells));
                            if (!continuar) {
                                throw new StopParsingException();
                            }
                        }
                    }

                    @Override
                    public void cell(String cellReference, String formattedValue, XSSFComment comment) {
                        if (formattedValue == null || formattedValue.isBlank()) {
                            return;
                        }
                        int colIdx = cellReference != null ? new CellReference(cellReference).getCol() : currentCells.size();
                        currentCells.add(new CellEntry(colIdx, formattedValue));
                    }
                };

                xmlReader.setContentHandler(new XSSFSheetXMLHandler(styles, null, sst, handler, formatter, false));
                try {
                    xmlReader.parse(new InputSource(sheetStream));
                } catch (StopParsingException ignored) {
                    // Corte controlado exitoso (ej. fin de inspección o inicio de sección Copagos)
                }
            }
        }
    }
}
