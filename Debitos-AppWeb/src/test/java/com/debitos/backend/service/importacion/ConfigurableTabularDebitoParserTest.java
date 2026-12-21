package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractDebitoParser;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class ConfigurableTabularDebitoParserTest {

    private final ConfigurableTabularDebitoParser parser = new ConfigurableTabularDebitoParser();

    @Test
    void parsearCsvSwissMedicalReconoceFechaRealizSinAnioYOmiteFilaTotal() throws Exception {
        String csv = String.join("\n",
                "Tipo Prestación,Lugar de Atención,Efector,Item / Orden,Contrato,Afiliado,Plan,Cond. Iva,Fecha Realiz,Fecha Orden,Insu.,Urgen.,Auto.,Categ. Efector,Prestación,% Espec.,% Gastos.,Cant. Ayud.,Cant. Prest.,Copago,Total Ingresado,Total a Liquidar,Total Débito,Total a Pagar",
                "Consultas y Prácticas,REP ORIENTAL DEL URUGUAY 224,,1176/1,1343800/2,\"ABATE, MABEL IRENE\",SMG20,Grav.,13/07,13/07,0,No,,-,42011902 - Consulta Diabetología,,,,1,\"0,00\",\"18.010,35\",\"18.010,35\",\"0,00\",\"18.010,35\"",
                "Consultas y Prácticas,REP ORIENTAL DEL URUGUAY 224,,2803/1,3591437/3,\"AGAPITO, LUCAS\",CL,Grav.,11/08,11/08,0,No,,-,42040100 - Consulta Guardia,,,,1,\"0,00\",\"22.130,68\",\"22.130,68\",\"150,84\",\"21.979,84\"",
                "Cirugías,REP ORIENTAL DEL URUGUAY 224,,2281/1,3059110/1,\"SAPAYA, PABLO OSCAR\",SMG02,Grav.,08/05,08/05,0,No,,,13020102 - Cierre Plástico - Resección,50,50,0,1,\"0,00\",\"84.175,29\",\"84.175,29\",\"84.175,29\",\"0,00\"",
                ",,,,,,,,,,,,,,,,,,,,\"124.316,32\",\"124.316,32\",\"84.326,13\",\"39.990,19\""
        );

        DebitoDocumentoExtraidoDTO doc = parser.parsear(
                "679 31-1943.csv",
                new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8))
        );

        assertNotNull(doc);
        assertEquals("679", doc.getCodigoCoberturaDetectada());
        assertEquals("SWISS MEDICAL GROUP", doc.getNombreCoberturaDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(1943, doc.getFacturaNumeroDetectado());
        assertEquals(2, doc.getItems().size(), "Debe incluir solo los 2 débitos reales y omitir la fila de totales");
        assertEquals(0, new BigDecimal("84326.13").compareTo(doc.getTotalDebitadoArchivo()));

        DebitoItemExtraidoDTO agapito = doc.getItems().get(0);
        assertEquals("3591437/3", agapito.getSocio());
        assertEquals("AGAPITO, LUCAS", agapito.getPaciente());
        assertNotNull(agapito.getFecha(), "Debe reconocer la fecha desde la columna Fecha Realiz (11/08)");
        assertEquals(11, agapito.getFecha().getDayOfMonth());
        assertEquals(8, agapito.getFecha().getMonthValue());
        assertTrue(agapito.isFechaSinAnio(), "Debe marcar que la fecha del CSV no incluía año explícito");
        assertEquals("42040100", agapito.getCodigo());
        assertEquals("Consulta Guardia", agapito.getDescripcion());
        assertEquals(0, new BigDecimal("22130.68").compareTo(agapito.getFacturado()));
        assertEquals(0, new BigDecimal("150.84").compareTo(agapito.getDebitado()));

        DebitoItemExtraidoDTO sapaya = doc.getItems().get(1);
        assertNotNull(sapaya.getFecha());
        assertEquals(8, sapaya.getFecha().getDayOfMonth());
        assertEquals(5, sapaya.getFecha().getMonthValue());
        assertTrue(sapaya.isFechaSinAnio());
        assertEquals("13020102", sapaya.getCodigo());
        assertEquals("Cierre Plástico - Resección", sapaya.getDescripcion());
    }

    @Test
    void parsearArchivoReal679_31_1943ReconoceTodasLasFechasRealiz() throws Exception {
        File file = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\679 31-1943.csv");
        if (!file.exists()) {
            return;
        }

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertNotNull(doc);
            assertEquals("679", doc.getCodigoCoberturaDetectada());
            assertEquals(263, doc.getItems().size(), "Debe extraer los 263 débitos reales sin duplicar la fila Total");
            assertEquals(0, new BigDecimal("1695154.55").compareTo(doc.getTotalDebitadoArchivo()));

            for (DebitoItemExtraidoDTO item : doc.getItems()) {
                assertNotNull(item.getFecha(), "Ninguna prestación debitada debe quedar sin fecha (fila " + item.getNumeroFila() + ")");
                assertTrue(item.isFechaSinAnio());
            }

            DebitoItemExtraidoDTO primero = doc.getItems().get(0);
            assertEquals("3591437/3", primero.getSocio());
            assertEquals("AGAPITO, LUCAS", primero.getPaciente());
            assertEquals(11, primero.getFecha().getDayOfMonth());
            assertEquals(8, primero.getFecha().getMonthValue());
            assertEquals("42040100", primero.getCodigo());
            assertEquals("Consulta Guardia", primero.getDescripcion());

            // Verificar consolidación de renglones partidos (1770/1 + 1770/2 y 1771/1 + 1771/2)
            DebitoItemExtraidoDTO basualdoSalbuden = doc.getItems().stream()
                    .filter(i -> "1921347/1".equals(i.getSocio())
                            && "43120100".equals(i.getCodigo())
                            && new BigDecimal("13633.28").compareTo(i.getDebitado()) == 0)
                    .findFirst()
                    .orElseThrow();
            assertEquals(0, new BigDecimal("20449.92").compareTo(basualdoSalbuden.getFacturado()));
            assertEquals(0, new BigDecimal("6816.64").compareTo(basualdoSalbuden.getAbonado()));

            DebitoItemExtraidoDTO basualdoAerovent = doc.getItems().stream()
                    .filter(i -> "1921347/1".equals(i.getSocio())
                            && "43120100".equals(i.getCodigo())
                            && new BigDecimal("8866.66").compareTo(i.getDebitado()) == 0)
                    .findFirst()
                    .orElseThrow();
            assertEquals(0, new BigDecimal("13299.99").compareTo(basualdoAerovent.getFacturado()));
            assertEquals(0, new BigDecimal("4433.33").compareTo(basualdoAerovent.getAbonado()));
        }
    }

    @Test
    void parsearCsvSwissMedicalConsolidaRenglonesPartidosDeMismaOrden() throws Exception {
        String csv = String.join("\n",
                "Tipo Prestación,Lugar de Atención,Efector,Item / Orden,Contrato,Afiliado,Plan,Cond. Iva,Fecha Realiz,Fecha Orden,Insu.,Urgen.,Auto.,Categ. Efector,Prestación,% Espec.,% Gastos.,Cant. Ayud.,Cant. Prest.,Copago,Total Ingresado,Total a Liquidar,Total Débito,Total a Pagar",
                "Consultas y Prácticas,SEDE,,1770/1,1921347/1,\"BASUALDO, FLORENCIA MARIA\",SMG30,Grav.,21/08,21/08,0,No,,-,43120100 - Medicamentos en ambulatorio,,,,1,\"0,00\",\"6.816,64\",\"6.816,64\",\"0,00\",\"6.816,64\"",
                "Consultas y Prácticas,SEDE,,1770/2,1921347/1,\"BASUALDO, FLORENCIA MARIA\",SMG30,Grav.,21/08,21/08,0,No,,-,43120100 - Medicamentos en ambulatorio,,,,1,\"0,00\",\"13.633,28\",\"13.633,28\",\"13.633,28\",\"0,00\"",
                "Consultas y Prácticas,SEDE,,1771/1,1921347/1,\"BASUALDO, FLORENCIA MARIA\",SMG30,Grav.,21/08,21/08,0,No,,-,43120100 - Medicamentos en ambulatorio,,,,1,\"0,00\",\"4.433,33\",\"4.433,33\",\"0,00\",\"4.433,33\"",
                "Consultas y Prácticas,SEDE,,1771/2,1921347/1,\"BASUALDO, FLORENCIA MARIA\",SMG30,Grav.,21/08,21/08,0,No,,-,43120100 - Medicamentos en ambulatorio,,,,1,\"0,00\",\"8.866,66\",\"8.866,66\",\"8.866,66\",\"0,00\"",
                ",,,,,,,,,,,,,,,,,,,,\"33.749,91\",\"33.749,91\",\"22.499,94\",\"11.249,97\""
        );

        DebitoDocumentoExtraidoDTO doc = parser.parsear(
                "679 31-1943.csv",
                new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8))
        );

        assertEquals(2, doc.getItems().size());
        assertEquals(0, new BigDecimal("22499.94").compareTo(doc.getTotalDebitadoArchivo()));

        DebitoItemExtraidoDTO primero = doc.getItems().get(0);
        assertEquals("43120100", primero.getCodigo());
        assertEquals(0, new BigDecimal("20449.92").compareTo(primero.getFacturado()));
        assertEquals(0, new BigDecimal("13633.28").compareTo(primero.getDebitado()));
        assertEquals(0, new BigDecimal("6816.64").compareTo(primero.getAbonado()));

        DebitoItemExtraidoDTO segundo = doc.getItems().get(1);
        assertEquals("43120100", segundo.getCodigo());
        assertEquals(0, new BigDecimal("13299.99").compareTo(segundo.getFacturado()));
        assertEquals(0, new BigDecimal("8866.66").compareTo(segundo.getDebitado()));
        assertEquals(0, new BigDecimal("4433.33").compareTo(segundo.getAbonado()));
    }

    @Test
    void parsearCsvSwissMedicalMotivoDebitoDesenvuelveBloqueEfectorYExtraeMontos() throws Exception {
        String csv = String.join("\n",
                "Efector,Item / Orden,Contrato,Afiliado,Plan,Prestación,Error,Observación,Fecha Realiz,Cant. Prestac.,Valor Unit.,Total Ord.",
                ",1770/2,1921347/1,\"BASUALDO, FLORENCIA MARIA\",SMG30,43120100 - Medicamentos en ambulatorio,\"Conven<>fact.(visual), No informa valor de IVA\",Se reconoce 1/3 Salbuden. Se debita el resto por exceso,21/08,1,\"13.633,28\",\"13.633,28\"",
                ",91/1,3355575/2,\"DE OLIVEIRA, GABRIEL SEBASTIAN\",CL,34101429 - RMN Multiparamétrica de Próstata.,No coincide lo facturado con convenio,Valor fact.=145723.55/ convenido=145709.62,12/08,1,\"13,93\",\"13,93\"",
                ",,,,,,,,,,Total,\"13.647,21\"",
                "\"(Cód: 0);,2306/1,2194819/1,\"\"PÉREZ, MARIO FEDERICO\"\",SMG30,42040100 - Consulta Guardia,\"\"No coincide lo facturado con convenio, No informa valor de IVA\"\",Valor fact.=22130.68          / convenido=21979.84,01/08,1,\"\"150,84\"\",\"\"150,84\"\"\"",
                "\"(Cód: 0);,2331/18,1137927/1,\"\"ECHEZARRAGA, MARCELO DANIEL\"\",PLUS,\"\"19084 - Vitamina D3, 25 OH\"\",No coincide lo facturado con convenio,Valor fact.=33135.58/ convenido=31068.94,03/08,1,\"\"2.066,64\"\",\"\"2.066,64\"\"\"",
                ",,,,,,,,,,Total,\"2.217,48\""
        );

        DebitoDocumentoExtraidoDTO doc = parser.parsear(
                "679 31-1943 motivo débito.csv",
                new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8))
        );

        assertEquals("679", doc.getCodigoCoberturaDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(1943, doc.getFacturaNumeroDetectado());
        assertEquals(4, doc.getItems().size(), "Debe leer ambos bloques de efector y omitir las 2 filas Total");
        assertEquals(0, new BigDecimal("15864.69").compareTo(doc.getTotalDebitadoArchivo()));

        DebitoItemExtraidoDTO salbuden = doc.getItems().get(0);
        assertEquals("1921347/1", salbuden.getSocio());
        assertEquals("43120100", salbuden.getCodigo());
        assertEquals("Conven<>fact.(visual), No informa valor de IVA", salbuden.getMotivoTexto());
        assertEquals("Se reconoce 1/3 Salbuden. Se debita el resto por exceso", salbuden.getObservaciones());
        assertEquals(0, new BigDecimal("13633.28").compareTo(salbuden.getDebitado()));
        assertEquals(0, BigDecimal.ZERO.compareTo(salbuden.getFacturado()));

        DebitoItemExtraidoDTO deOliveira = doc.getItems().get(1);
        assertEquals(0, new BigDecimal("145723.55").compareTo(deOliveira.getFacturado()));
        assertEquals(0, new BigDecimal("145709.62").compareTo(deOliveira.getAbonado()));
        assertEquals(0, new BigDecimal("13.93").compareTo(deOliveira.getDebitado()));
        assertEquals("No coincide lo facturado con convenio", deOliveira.getMotivoTexto());
        assertEquals("Valor fact.=145723.55/ convenido=145709.62", deOliveira.getObservaciones());

        DebitoItemExtraidoDTO perez = doc.getItems().get(2);
        assertEquals("2194819/1", perez.getSocio());
        assertEquals("PÉREZ, MARIO FEDERICO", perez.getPaciente());
        assertEquals("42040100", perez.getCodigo());
        assertEquals("Consulta Guardia", perez.getDescripcion());
        assertEquals("No coincide lo facturado con convenio, No informa valor de IVA", perez.getMotivoTexto());
        assertEquals("Valor fact.=22130.68 / convenido=21979.84", perez.getObservaciones());
        assertEquals(0, new BigDecimal("22130.68").compareTo(perez.getFacturado()));
        assertEquals(0, new BigDecimal("21979.84").compareTo(perez.getAbonado()));
        assertEquals(0, new BigDecimal("150.84").compareTo(perez.getDebitado()));

        DebitoItemExtraidoDTO echezarraga = doc.getItems().get(3);
        assertEquals("1137927/1", echezarraga.getSocio());
        assertEquals("ECHEZARRAGA, MARCELO DANIEL", echezarraga.getPaciente());
        assertEquals("19084", echezarraga.getCodigo());
        assertEquals("Vitamina D3, 25 OH", echezarraga.getDescripcion());
        assertEquals(0, new BigDecimal("33135.58").compareTo(echezarraga.getFacturado()));
        assertEquals(0, new BigDecimal("31068.94").compareTo(echezarraga.getAbonado()));
        assertEquals(0, new BigDecimal("2066.64").compareTo(echezarraga.getDebitado()));
    }

    @Test
    void parsearArchivosRealesSwissMedicalMotivoDebitoY9441() throws Exception {
        File motivo1943 = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\679 31-1943 motivo débito.csv");
        if (motivo1943.exists()) {
            try (FileInputStream fis = new FileInputStream(motivo1943)) {
                DebitoDocumentoExtraidoDTO doc = parser.parsear(motivo1943.getName(), fis);
                assertEquals("679", doc.getCodigoCoberturaDetectada());
                assertEquals(263, doc.getItems().size(), "Debe incluir ambos bloques de efector (123 + 140 = 263)");
                assertEquals(0, new BigDecimal("1695154.55").compareTo(doc.getTotalDebitadoArchivo()));

                for (DebitoItemExtraidoDTO item : doc.getItems()) {
                    assertNotNull(item.getFecha(), "Fecha requerida en fila " + item.getNumeroFila());
                    assertNotNull(item.getMotivoTexto(), "Error/motivo requerido en fila " + item.getNumeroFila());
                    assertNotNull(item.getObservaciones(), "Observación requerida en fila " + item.getNumeroFila());
                }

                DebitoItemExtraidoDTO perez = doc.getItems().stream()
                        .filter(i -> "2194819/1".equals(i.getSocio()) && "42040100".equals(i.getCodigo()))
                        .findFirst()
                        .orElseThrow();
                assertEquals(0, new BigDecimal("22130.68").compareTo(perez.getFacturado()));
                assertEquals(0, new BigDecimal("21979.84").compareTo(perez.getAbonado()));
                assertEquals(0, new BigDecimal("150.84").compareTo(perez.getDebitado()));
            }
        }

        File detalle9441 = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\679 31-9441.csv");
        if (detalle9441.exists()) {
            try (FileInputStream fis = new FileInputStream(detalle9441)) {
                DebitoDocumentoExtraidoDTO doc = parser.parsear(detalle9441.getName(), fis);
                assertEquals(5, doc.getItems().size());
                assertEquals(0, new BigDecimal("599235.76").compareTo(doc.getTotalDebitadoArchivo()));

                DebitoItemExtraidoDTO barrios = doc.getItems().stream()
                        .filter(i -> "1829667/1".equals(i.getSocio()) && "070612".equals(i.getCodigo()))
                        .findFirst()
                        .orElseThrow();
                assertEquals(0, new BigDecimal("375186.18").compareTo(barrios.getFacturado()));
                assertEquals(0, new BigDecimal("198858.84").compareTo(barrios.getDebitado()));
                assertEquals(0, new BigDecimal("176327.34").compareTo(barrios.getAbonado()));
            }
        }

        File motivo9441 = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\679 31-9441 motivo débito.csv");
        if (motivo9441.exists()) {
            try (FileInputStream fis = new FileInputStream(motivo9441)) {
                DebitoDocumentoExtraidoDTO doc = parser.parsear(motivo9441.getName(), fis);
                assertEquals(5, doc.getItems().size());
                assertEquals(0, new BigDecimal("599235.76").compareTo(doc.getTotalDebitadoArchivo()));
                for (DebitoItemExtraidoDTO item : doc.getItems()) {
                    assertNotNull(item.getMotivoTexto());
                    assertNotNull(item.getObservaciones());
                }
            }
        }
    }

    @Test
    void parseLocalDateYResolucionDeAnioSinAnioExplicito() {
        LocalDate refEnero2026 = LocalDate.of(2026, 1, 10);
        assertEquals(LocalDate.of(2025, 12, 28), parser.parseLocalDate("28/12", refEnero2026));
        assertEquals(LocalDate.of(2026, 1, 3), parser.parseLocalDate("03/01", refEnero2026));
        assertEquals(LocalDate.of(2025, 11, 15), parser.parseLocalDate("15-11", refEnero2026));
        assertEquals(LocalDate.of(2026, 8, 5), parser.parseLocalDate("5/8", LocalDate.of(2026, 9, 2)));

        // Formatos completos con año
        assertEquals(LocalDate.of(2026, 8, 11), parser.parseLocalDate("11/08/2026", refEnero2026));
        assertEquals(LocalDate.of(2026, 8, 5), parser.parseLocalDate("5/8/2026", refEnero2026));
        assertEquals(LocalDate.of(2025, 8, 11), parser.parseLocalDate("11-08-2025", refEnero2026));
        assertEquals(LocalDate.of(2025, 8, 11), parser.parseLocalDate("2025-08-11", refEnero2026));
        assertEquals(LocalDate.of(2026, 8, 11), parser.parseLocalDate("11/08/26", refEnero2026));

        // Bisiesto 29/02
        assertEquals(LocalDate.of(2024, 2, 29), AbstractDebitoParser.resolverFechaSinAnio(29, 2, LocalDate.of(2024, 3, 10)));
        assertEquals(LocalDate.of(2024, 2, 29), AbstractDebitoParser.resolverFechaSinAnio(29, 2, LocalDate.of(2026, 5, 1)));

        // Validación de esFechaSinAnio e inválidas
        assertTrue(parser.esFechaSinAnio("11/08"));
        assertTrue(parser.esFechaSinAnio("5-8"));
        assertFalse(parser.esFechaSinAnio("11/08/2026"));
        assertFalse(parser.esFechaSinAnio("31/02"));
        assertFalse(parser.esFechaSinAnio("99/99"));
        assertNull(parser.parseLocalDate("31/02", refEnero2026));
        assertNull(parser.parseLocalDate("99/99", refEnero2026));
        assertNull(parser.parseLocalDate("", refEnero2026));
    }

    @Test
    void parsearExcelConFechaRealizSinAnioMarcaFechaSinAnio() throws Exception {
        byte[] xlsxBytes;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Debitos");
            Row hdr = sheet.createRow(0);
            String[] cols = {"Contrato", "Afiliado", "Fecha Realiz", "Prestación", "Total Ingresado", "Total Débito"};
            for (int i = 0; i < cols.length; i++) {
                hdr.createCell(i).setCellValue(cols[i]);
            }
            Row data = sheet.createRow(1);
            data.createCell(0).setCellValue("3591437/3");
            data.createCell(1).setCellValue("AGAPITO, LUCAS");
            data.createCell(2).setCellValue("11/08");
            data.createCell(3).setCellValue("42040100 - Consulta Guardia");
            data.createCell(4).setCellValue(22130.68);
            data.createCell(5).setCellValue(150.84);
            wb.write(baos);
            xlsxBytes = baos.toByteArray();
        }

        DebitoDocumentoExtraidoDTO doc = parser.parsear("679 31-1943.xlsx", new ByteArrayInputStream(xlsxBytes));
        assertEquals(1, doc.getItems().size());
        DebitoItemExtraidoDTO item = doc.getItems().get(0);
        assertNotNull(item.getFecha());
        assertEquals(11, item.getFecha().getDayOfMonth());
        assertEquals(8, item.getFecha().getMonthValue());
        assertTrue(item.isFechaSinAnio());
        assertEquals("42040100", item.getCodigo());
        assertEquals("Consulta Guardia", item.getDescripcion());
    }
}
