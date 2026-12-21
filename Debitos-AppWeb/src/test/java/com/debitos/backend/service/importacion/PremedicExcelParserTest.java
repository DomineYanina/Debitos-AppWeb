package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PremedicExcelParserTest {

    private final PremedicExcelParser parser = new PremedicExcelParser();

    @Test
    void soportaReconocePorNombreYHintDeCobertura810() {
        assertTrue(parser.soporta("810 30-5420.xlsx", null));
        assertTrue(parser.soporta("premedic_abril.xls", null));
        assertTrue(parser.soporta("moron fc 5420.xlsx", null, "810"));
        assertFalse(parser.soporta("moron fc 5420.xlsx", null));
        assertFalse(parser.soporta("810 30-5420.pdf", null, "810"));
        assertFalse(parser.soporta("1810 30-5420.xlsx", null));
    }

    @Test
    void parserFactorySeleccionaPremedicExcelParserAntesDeConfigurableTabular() {
        DebitoParserFactory factory = new DebitoParserFactory(List.of(
                new ConfigurableTabularDebitoParser(),
                parser,
                new GenericoTabularParser()
        ));

        assertInstanceOf(PremedicExcelParser.class, factory.obtenerParser("810 30-5420.xlsx", null));
        assertInstanceOf(PremedicExcelParser.class, factory.obtenerParser("moron fc 5420.xlsx", null, "810"));
    }

    @Test
    void parsearExcelPremedicExtraeIngreValorExtenDenoYOmitiendoFilaTotal() throws Exception {
        byte[] xlsxBytes = crearExcelPremedicSintetico();

        DebitoDocumentoExtraidoDTO doc = parser.parsear("810 30-5420.xlsx", new ByteArrayInputStream(xlsxBytes));

        assertNotNull(doc);
        assertEquals("810", doc.getCodigoCoberturaDetectada());
        assertEquals("GRUPO DDM S.A. ( PREMEDIC )", doc.getNombreCoberturaDetectada());
        assertEquals(30, doc.getFacturaPtoVtaDetectado());
        assertEquals(5420, doc.getFacturaNumeroDetectado());
        assertEquals(4, doc.getItems().size(), "Debe omitir la fila de totales SUM y filas con ingre_valor <= 0");
        assertEquals(0, new BigDecimal("2784100.05").compareTo(doc.getTotalDebitadoArchivo()));

        // Fila 1: Mat.descartable sin código
        DebitoItemExtraidoDTO it1 = doc.getItems().get(0);
        assertEquals("24625393/00", it1.getSocio());
        assertEquals("BARRIENTOS, LIDIA ROSANA", it1.getPaciente());
        assertEquals(LocalDate.of(2026, 6, 17), it1.getFecha());
        assertNull(it1.getCodigo());
        assertEquals("Mat.descartable", it1.getDescripcion());
        assertEquals(0, BigDecimal.ZERO.compareTo(it1.getFacturado()));
        assertEquals(0, new BigDecimal("470150.00").compareTo(it1.getDebitado()));
        assertEquals("NO ENVIAN AUTORIZACION", it1.getObservaciones());
        assertEquals("NO ENVIAN AUTORIZACION", it1.getMotivoTexto());

        // Fila 2: Código + doble espacio + guion sin espacio posterior
        DebitoItemExtraidoDTO it2 = doc.getItems().get(1);
        assertEquals("38428605/00", it2.getSocio());
        assertEquals("MARTIN, EVELYN DAIANA", it2.getPaciente());
        assertEquals(LocalDate.of(2026, 6, 4), it2.getFecha());
        assertEquals("43010007", it2.getCodigo());
        assertEquals("Modulo Dia Clinico Habitacion Compartida", it2.getDescripcion());
        assertEquals(0, new BigDecimal("1973238.00").compareTo(it2.getDebitado()));
        assertEquals("SE DEBITAN 4 DIAS POR DEMORA EN RESOLUCION QUIEURGICA", it2.getObservaciones());
        assertEquals("SE DEBITAN 4 DIAS POR DEMORA EN RESOLUCION QUIEURGICA", it2.getMotivoTexto());

        // Fila 3: Mat.descartable con decimales en ingre_valor e inte=01
        DebitoItemExtraidoDTO it3 = doc.getItems().get(2);
        assertEquals("12785368/01", it3.getSocio());
        assertEquals("PURITA, JORGE EDUARDO", it3.getPaciente());
        assertEquals(LocalDate.of(2026, 4, 16), it3.getFecha());
        assertNull(it3.getCodigo());
        assertEquals("Mat.descartable", it3.getDescripcion());
        assertEquals(0, new BigDecimal("60998.05").compareTo(it3.getDebitado()));
        assertEquals("MATERIAL NO AUTORIZADO", it3.getObservaciones());

        // Fila 4: prestac con salto de línea final y dobles espacios en nombre del paciente
        DebitoItemExtraidoDTO it4 = doc.getItems().get(3);
        assertEquals("38059134/00", it4.getSocio());
        assertEquals("GALVAN, MAIRA AYELEN", it4.getPaciente());
        assertEquals(LocalDate.of(2026, 7, 2), it4.getFecha());
        assertEquals("43015020", it4.getCodigo());
        assertEquals("Ventilacion Minimamente Invasiva", it4.getDescripcion());
        assertEquals(0, new BigDecimal("279714.00").compareTo(it4.getDebitado()));
        assertEquals("SE ABONA LO SUMINISTRADO", it4.getObservaciones());
    }

    @Test
    void parsearArchivosRealesPremedic810() throws Exception {
        File f5420 = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\810 30-5420.xlsx");
        if (f5420.exists()) {
            try (FileInputStream fis = new FileInputStream(f5420)) {
                DebitoDocumentoExtraidoDTO doc = parser.parsear(f5420.getName(), fis);
                assertEquals("810", doc.getCodigoCoberturaDetectada());
                assertEquals(30, doc.getFacturaPtoVtaDetectado());
                assertEquals(5420, doc.getFacturaNumeroDetectado());
                assertEquals(5, doc.getItems().size(), "Debe extraer los 5 débitos reales omitiendo el total SUM");
                assertEquals(0, new BigDecimal("3277652.61").compareTo(doc.getTotalDebitadoArchivo()));

                DebitoItemExtraidoDTO primero = doc.getItems().get(0);
                assertEquals("24625393/00", primero.getSocio());
                assertEquals("BARRIENTOS, LIDIA ROSANA", primero.getPaciente());
                assertNull(primero.getCodigo());
                assertEquals("Mat.descartable", primero.getDescripcion());
                assertEquals(0, new BigDecimal("470150.00").compareTo(primero.getDebitado()));
                assertEquals("NO ENVIAN AUTORIZACION", primero.getObservaciones());
                assertEquals("NO ENVIAN AUTORIZACION", primero.getMotivoTexto());

                DebitoItemExtraidoDTO segundo = doc.getItems().get(1);
                assertEquals("43010007", segundo.getCodigo());
                assertEquals("Modulo Dia Clinico Habitacion Compartida", segundo.getDescripcion());
                assertEquals(0, new BigDecimal("1973238.00").compareTo(segundo.getDebitado()));
                assertEquals("SE DEBITAN 4 DIAS POR DEMORA EN RESOLUCION QUIEURGICA Y DOS DIAS PARA REALIZACION", segundo.getObservaciones());

                DebitoItemExtraidoDTO quinto = doc.getItems().get(4);
                assertEquals("GALVAN, MAIRA AYELEN", quinto.getPaciente());
                assertEquals("43015020", quinto.getCodigo());
                assertEquals("Ventilacion Minimamente Invasiva", quinto.getDescripcion());
                assertEquals(0, new BigDecimal("279714.00").compareTo(quinto.getDebitado()));
                assertEquals("SE ABONA LO SUMINISTRADO", quinto.getObservaciones());
            }
        }

        File f5422 = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\810 30-5422.xlsx");
        if (f5422.exists()) {
            try (FileInputStream fis = new FileInputStream(f5422)) {
                DebitoDocumentoExtraidoDTO doc = parser.parsear(f5422.getName(), fis);
                assertEquals("810", doc.getCodigoCoberturaDetectada());
                assertEquals(30, doc.getFacturaPtoVtaDetectado());
                assertEquals(5422, doc.getFacturaNumeroDetectado());
                assertEquals(1, doc.getItems().size());
                assertEquals(0, new BigDecimal("12715.89").compareTo(doc.getTotalDebitadoArchivo()));

                DebitoItemExtraidoDTO item = doc.getItems().get(0);
                assertEquals("22577460/00", item.getSocio());
                assertEquals("VILLARREAL, RAUL ROLANDO", item.getPaciente());
                assertNull(item.getCodigo());
                assertEquals("Mat.descartable", item.getDescripcion());
                assertEquals(0, new BigDecimal("12715.89").compareTo(item.getDebitado()));
                assertEquals("SE AJUSTA MALLA $ 166000.00 SEGUN AUTORIZACIO", item.getObservaciones());
                assertEquals("SE AJUSTA MALLA $ 166000.00 SEGUN AUTORIZACIO", item.getMotivoTexto());
            }
        }
    }

    @Test
    void parsearExcelPremedicFormatoResumenSinteticoYExcluirCopagos() throws Exception {
        byte[] xlsxBytes = crearExcelPremedicFormatoResumenSintetico();

        // Sin número de factura ni "810" en el nombre: detecta FC A0003100009166 desde el membrete
        DebitoDocumentoExtraidoDTO doc = parser.parsear("premedic_resumen_abril.xlsx", new ByteArrayInputStream(xlsxBytes));

        assertNotNull(doc);
        assertEquals("810", doc.getCodigoCoberturaDetectada());
        assertEquals("FC", doc.getFacturaTipoDetectada());
        assertEquals("A", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(9166, doc.getFacturaNumeroDetectado());
        assertEquals(10, doc.getItems().size(), "Debe extraer 10 prestaciones y omitir por completo la sección de Copagos");
        assertEquals(0, new BigDecimal("216001.14").compareTo(doc.getTotalDebitadoArchivo()));

        // 1. Item simple con descripción en 2 líneas y fecha truncada 22/04/202
        DebitoItemExtraidoDTO it0 = doc.getItems().get(0);
        assertEquals("30846890/00", it0.getSocio());
        assertEquals("ACUÑA, PABLO ANDRES", it0.getPaciente());
        assertEquals(LocalDate.of(2026, 4, 22), it0.getFecha());
        assertTrue(it0.isFechaSinAnio());
        assertEquals("121304", it0.getCodigo());
        assertEquals("Metacarpo o metatarso-falangicas miembro-, tem", it0.getDescripcion());
        assertEquals(0, BigDecimal.ZERO.compareTo(it0.getFacturado()));
        assertEquals(0, new BigDecimal("121119.40").compareTo(it0.getDebitado()));
        assertTrue(it0.getMotivoTexto().contains("Requiere autorizacion"));
        assertFalse(it0.getMotivoTexto().contains("FUNDACION DR. DANIE"));

        // 2-5. Item multi-práctica (4 prácticas apiladas con \n)
        DebitoItemExtraidoDTO it1 = doc.getItems().get(1);
        DebitoItemExtraidoDTO it2 = doc.getItems().get(2);
        DebitoItemExtraidoDTO it3 = doc.getItems().get(3);
        DebitoItemExtraidoDTO it4 = doc.getItems().get(4);
        assertEquals("29503653/00", it1.getSocio());
        assertEquals("CEJAS, MARIA LAURA", it1.getPaciente());
        assertEquals("180106", it1.getCodigo());
        assertEquals(0, new BigDecimal("5463.38").compareTo(it1.getDebitado()));
        assertTrue(it1.getMotivoTexto().contains("COPAGO NO DESCONTADO"));

        assertEquals("188801", it2.getCodigo());
        assertEquals(0, new BigDecimal("18849.82").compareTo(it2.getDebitado()));
        assertTrue(it2.getMotivoTexto().contains("DIFERENCIA DE VALOR CO PAGO"));

        assertEquals("180110", it3.getCodigo());
        assertEquals("Ecografia tiroidea.", it3.getDescripcion());
        assertEquals(0, new BigDecimal("3642.25").compareTo(it3.getDebitado()));

        assertEquals("18.01.12", it4.getCodigo());
        assertEquals("Ecografia completa de abdomen", it4.getDescripcion());
        assertEquals(0, new BigDecimal("7601.22").compareTo(it4.getDebitado()));

        // 6-7. Item 270 partido entre dos páginas (unificado sin duplicar)
        DebitoItemExtraidoDTO it5 = doc.getItems().get(5);
        DebitoItemExtraidoDTO it6 = doc.getItems().get(6);
        assertEquals("17623497/00", it5.getSocio());
        assertEquals("180114", it5.getCodigo());
        assertEquals(0, new BigDecimal("4961.70").compareTo(it5.getDebitado()));
        assertEquals("17623497/00", it6.getSocio());
        assertEquals("180116", it6.getCodigo());
        assertEquals(0, new BigDecimal("6221.35").compareTo(it6.getDebitado()));

        // 8. Fecha partida en dos celdas ("28/03/" + "202") y subtotal filtrado en el siguiente ítem
        DebitoItemExtraidoDTO it7 = doc.getItems().get(7);
        assertEquals("32642581/03", it7.getSocio());
        assertEquals("MAMBRIN, FRANCESCA UMA VAL", it7.getPaciente());
        assertEquals(LocalDate.of(2026, 3, 28), it7.getFecha());
        assertTrue(it7.isFechaSinAnio());
        assertEquals("170101", it7.getCodigo());
        assertEquals(0, new BigDecimal("4127.44").compareTo(it7.getDebitado()));

        // 9. Fecha partida ("05/04/20" + "2") + importe con asterisco "*" + subtotal filtrado de ítem anterior
        DebitoItemExtraidoDTO it8 = doc.getItems().get(8);
        assertEquals("26891009/01", it8.getSocio());
        assertEquals("JUAREZ, HORACIO JAVIER", it8.getPaciente());
        assertEquals(LocalDate.of(2026, 4, 5), it8.getFecha());
        assertTrue(it8.isFechaSinAnio());
        assertEquals("180111", it8.getCodigo());
        assertEquals(0, new BigDecimal("7125.11").compareTo(it8.getDebitado()));

        // 10. Fecha de diciembre (16/12/202) resuelta a 2025 por Período 04/2026
        DebitoItemExtraidoDTO it9 = doc.getItems().get(9);
        assertEquals("24124595/00", it9.getSocio());
        assertEquals(LocalDate.of(2025, 12, 16), it9.getFecha());
        assertTrue(it9.isFechaSinAnio());
        assertEquals("420101", it9.getCodigo());
        assertEquals(0, new BigDecimal("36889.47").compareTo(it9.getDebitado()));
    }

    @Test
    void parsearArchivoRealPremedic810FormatoResumen31_9166() throws Exception {
        File f9166 = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\810 31-9166.xlsx");
        if (f9166.exists()) {
            try (FileInputStream fis = new FileInputStream(f9166)) {
                DebitoDocumentoExtraidoDTO doc = parser.parsear(f9166.getName(), fis);
                assertEquals("810", doc.getCodigoCoberturaDetectada());
                assertEquals(31, doc.getFacturaPtoVtaDetectado());
                assertEquals(9166, doc.getFacturaNumeroDetectado());
                assertEquals(180, doc.getItems().size(), "Debe extraer exactamente las 180 prestaciones de Sección 1 excluyendo Copagos");
                assertEquals(0, new BigDecimal("2534612.33").compareTo(doc.getTotalDebitadoArchivo()));

                DebitoItemExtraidoDTO primero = doc.getItems().get(0);
                assertEquals("30846890/00", primero.getSocio());
                assertEquals("ACUÑA, PABLO ANDRES", primero.getPaciente());
                assertEquals("121304", primero.getCodigo());
                assertTrue(primero.isFechaSinAnio());
                assertEquals(0, new BigDecimal("121119.40").compareTo(primero.getDebitado()));

                // Verificar ítem de diciembre 2025 (MORENO, CARLOS ALBERTO)
                List<DebitoItemExtraidoDTO> moreno = doc.getItems().stream()
                        .filter(i -> "24124595/00".equals(i.getSocio()))
                        .toList();
                assertEquals(3, moreno.size());
                assertTrue(moreno.stream().allMatch(i -> LocalDate.of(2025, 12, 16).equals(i.getFecha()) && i.isFechaSinAnio()));

                // Verificar último ítem de Sección 1 (FROY GOMEZ) y que no entró ningún copago de Sección 2 (ej. LACAZE)
                DebitoItemExtraidoDTO ultimo = doc.getItems().get(doc.getItems().size() - 1);
                assertEquals("31966343/00", ultimo.getSocio());
                assertEquals("42010117", ultimo.getCodigo());
                assertEquals(0, new BigDecimal("7500.00").compareTo(ultimo.getDebitado()));
                assertTrue(doc.getItems().stream().noneMatch(i -> "22974401/03".equals(i.getSocio())),
                        "No deben importarse filas de la sección 'Copagos descontados al prestador'");
            }
        }

        File f9166SinMembrete = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\810 31-9166..xlsx");
        if (f9166SinMembrete.exists()) {
            try (FileInputStream fis = new FileInputStream(f9166SinMembrete)) {
                DebitoDocumentoExtraidoDTO doc = parser.parsear(f9166SinMembrete.getName(), fis);
                assertEquals(180, doc.getItems().size());
                assertEquals(0, new BigDecimal("2534612.33").compareTo(doc.getTotalDebitadoArchivo()));
            }
        }
    }

    private byte[] crearExcelPremedicFormatoResumenSintetico() throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("page 1");

            // Membrete Página 1
            sheet.createRow(1).createCell(0).setCellValue("Pag 1 de 3\nResumen de débitos para el prestador   24/06/2026\n\nExpediente 68130");
            sheet.createRow(2).createCell(0).setCellValue("Sres.\n(916) FUNDACION DR. DANIEL F. GOMEZ - CLINICA MODELO MORON");
            Row rComprobante = sheet.createRow(3);
            rComprobante.createCell(0).setCellValue("De nuestra mayor consideración:");
            rComprobante.createCell(16).setCellValue("Habiendo ingresado el día 05/05/2026 el comprobante FC A0003100009166");
            rComprobante.createCell(56).setCellValue("Período 04/2026");

            Row rHdr = sheet.createRow(7);
            rHdr.createCell(0).setCellValue("Ambulatorio\nItem");
            rHdr.createCell(10).setCellValue("Contrato                 Afiliado");
            rHdr.createCell(25).setCellValue("Origen");
            rHdr.createCell(40).setCellValue("Plan        Realiz.           Tot.Receta");
            rHdr.createCell(60).setCellValue("Cant");
            rHdr.createCell(68).setCellValue("Se debita");
            rHdr.createCell(73).setCellValue("Iva");

            // Item 7 simple
            Row r12 = sheet.createRow(11);
            r12.createCell(0).setCellValue("7              30846890 /  00 ACUÑA, PABLO ANDRES");
            r12.createCell(30).setCellValue("DESREGUL PMO");
            r12.createCell(44).setCellValue("22/04/202               121,119.40                                               Sucur: CASA C");
            Row r15 = sheet.createRow(14);
            r15.createCell(0).setCellValue("121304        Metacarpo o metatarso-falangicas\nmiembro-, tem\nDem:          -FUNDACION DR. DANIE\nRequiere autorizacion , No coincide lo facturado con convenio , NO CORRESPONDE FACTURAR");
            r15.createCell(67).setCellValue("1                     121,119.40\n\n\n121,119.40");

            // Item 84 multi-práctica (4 prácticas)
            Row r20 = sheet.createRow(19);
            r20.createCell(0).setCellValue("84              29503653 /  00 CEJAS, MARIA LAURA");
            r20.createCell(29).setCellValue("DESREGUL PMO");
            r20.createCell(44).setCellValue("23/04/202               100,645.29");
            Row r22 = sheet.createRow(21);
            r22.createCell(0).setCellValue("180106        Ecografia mamaria uni o bilateral.\n\nDem:          -FUNDACION DR. DANIE No coincide lo facturado con convenio                       , COPAGO NO DESCONTADO\n188801        Ecografìa de Partes Blandas");
            r22.createCell(61).setCellValue("1                        5,463.38\n\n\n2                      18,849.82");
            Row r24 = sheet.createRow(23);
            r24.createCell(0).setCellValue("El afiliado alcanzo el tope , No coincide lo facturado con convenio , DIFERENCIA DE\nVALOR CO PAGO\n180110        Ecografia tiroidea.                                                                 1\n\nNo coincide lo facturado con convenio , COPAGO NO DESCONTADO\n18.01.12     Ecografia completa de abdomen                                                        1\n\nNo coincide lo facturado con convenio , COPAGO NO DESCONTADO");
            r24.createCell(67).setCellValue("3,642.25\n\n\n7,601.22");
            sheet.createRow(25).createCell(0).setCellValue("35,556.67");

            // Item 270 parte 1 (antes de salto de página)
            Row r28 = sheet.createRow(27);
            r28.createCell(0).setCellValue(270);
            r28.createCell(8).setCellValue("17623497 /  00 CEJAS, SERGIO");
            r28.createCell(27).setCellValue("DESREGUL PMO");
            r28.createCell(44).setCellValue("28/03/202                 28,049.94");
            Row r30 = sheet.createRow(29);
            r30.createCell(0).setCellValue("180114        Ecografia de vejiga o prostata");
            r30.createCell(45).setCellValue("1                        4,961.70");
            Row r31 = sheet.createRow(30);
            r31.createCell(0).setCellValue("No coincide lo facturado con convenio\nDIF POR COPAGO");
            r31.createCell(24).setCellValue("Dem:          -FUNDACION DR. DANIE");

            // Salto de página
            sheet.createRow(33).createCell(0).setCellValue("GRUPO PREMEDIC S.A\nJUNÍN 1596 PISO 5");
            sheet.createRow(35).createCell(0).setCellValue("Pag 2 de 3\nResumen de débitos para el prestador   24/06/2026");
            Row rHdr2 = sheet.createRow(36);
            rHdr2.createCell(0).setCellValue("Ambulatorio\nItem");
            rHdr2.createCell(68).setCellValue("Se debita");

            // Item 270 parte 2 (continuación)
            Row r38 = sheet.createRow(37);
            r38.createCell(0).setCellValue(270);
            r38.createCell(8).setCellValue("17623497 /  00 CEJAS, SERGIO");
            r38.createCell(27).setCellValue("DESREGUL PMO");
            r38.createCell(44).setCellValue("28/03/202                 28,049.94");
            Row r40 = sheet.createRow(39);
            r40.createCell(0).setCellValue("180116        Ecografia renal bilateral.");
            r40.createCell(43).setCellValue("1                        6,221.35");
            Row r41 = sheet.createRow(40);
            r41.createCell(0).setCellValue("No coincide lo facturado con convenio\nDIF POR COPAGO");
            r41.createCell(24).setCellValue("Dem:          -FUNDACION DR. DANIE");
            r41.createCell(62).setCellValue("11,183.05\nSucur: CASA C");

            // Item 856: fecha partida en dos celdas ("28/03/" + "202") y subtotal filtrado al ítem siguiente
            Row r44 = sheet.createRow(43);
            r44.createCell(0).setCellValue(856);
            r44.createCell(3).setCellValue("32642581 /  03 MAMBRIN, FRANCESCA UMA VAL  DESREGUL PMO            28/03/");
            r44.createCell(41).setCellValue("202                 10,349.78");
            Row r45 = sheet.createRow(44);
            r45.createCell(0).setCellValue(170101);
            r45.createCell(3).setCellValue("Electrocardiograma en consultorio.");
            r45.createCell(41).setCellValue(1);
            r45.createCell(59).setCellValue("4,127.44");
            sheet.createRow(45).createCell(0).setCellValue("Dem:          -FUNDACION DR. DANIE\nNo coincide lo facturado con convenio , COPAGO NO DESCONTADO");

            // Item 5703: arrastra subtotal 4,127.44 en línea 0, fecha partida ("05/04/20" + "2"), importe con "*"
            Row r48 = sheet.createRow(47);
            r48.createCell(0).setCellValue("5703");
            r48.createCell(8).setCellValue("26891009 /  01 JUAREZ, HORACIO JAVIER   DESREGUL 300   05/04/20");
            r48.createCell(44).setCellValue("4,127.44\n2                 119,732.06");
            Row r50 = sheet.createRow(49);
            r50.createCell(0).setCellValue("180111        Ecografia de testiculos.\n\nDem:          -FUNDACION DR. DANIE Corresponde facturar el IVA. , NO CORRESPONDE FACTURAR\nPRACTICA INCLUIDA EN DOPPLER TESTICULAR");
            r50.createCell(61).setCellValue("1                         7,125.11 *\n\n\n7,125.11");

            // Item 4859: fecha de diciembre (16/12/202 -> 2025)
            Row r53 = sheet.createRow(52);
            r53.createCell(0).setCellValue(4859);
            r53.createCell(2).setCellValue("24124595 /  00 MORENO, CARLOS ALBERTO   DESREGUL 300");
            r53.createCell(36).setCellValue("16/12/202");
            r53.createCell(46).setCellValue("36,889.47");
            Row r54 = sheet.createRow(53);
            r54.createCell(0).setCellValue(420101);
            r54.createCell(2).setCellValue("Consulta Guardia");
            r54.createCell(55).setCellValue(1);
            r54.createCell(58).setCellValue("36,889.47");
            sheet.createRow(54).createCell(0).setCellValue("Dem:          -FUNDACION DR. DANIE\nComprobante vencido");
            sheet.createRow(55).createCell(0).setCellValue("36,889.47");

            // Cuadro resumen cierre de Sección 1
            Row rRes = sheet.createRow(58);
            rRes.createCell(0).setCellValue("Iva Debitado\nDébitos en revisión ambulatorio\n\nTotal Débito");
            rRes.createCell(65).setCellValue(".00\n216,001.14\n\n216,001.14");
            sheet.createRow(59).createCell(0).setCellValue("Neto a pagar               157,712,708.98");

            // Sección 2: Copagos descontados al prestador (DEBE ser ignorada)
            Row rCopHdr = sheet.createRow(61);
            rCopHdr.createCell(0).setCellValue("item");
            rCopHdr.createCell(18).setCellValue("Copagos descontados al prestador\nApellido y nombre   Nomenclador   Prestación   Cantidad   Tot.Copago");
            Row rCop1 = sheet.createRow(62);
            rCop1.createCell(0).setCellValue(3);
            rCop1.createCell(4).setCellValue(1);
            rCop1.createCell(6).setCellValue(22974401);
            rCop1.createCell(12).setCellValue(3);
            rCop1.createCell(14).setCellValue("LACAZE, GIANNA AGOSTINA");
            rCop1.createCell(35).setCellValue("Prácticas Bioquimicas");
            rCop1.createCell(57).setCellValue(677);
            rCop1.createCell(63).setCellValue(1);
            rCop1.createCell(70).setCellValue("185.79");

            wb.write(baos);
            return baos.toByteArray();
        }
    }

    private byte[] crearExcelPremedicSintetico() throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("moron fc 5420");
            CellStyle dateStyle = wb.createCellStyle();
            dateStyle.setDataFormat(wb.getCreationHelper().createDataFormat().getFormat("dd/mm/yyyy"));

            Row hdr = sheet.createRow(0);
            String[] cols = {"item", "sucur", "auto", "contra", "inte", "afi", "plan_codi", "fecha", "total",
                    "factu_total", "audi_vis", "prestac", "exten_deno", "canti", "ingre_valor"};
            for (int i = 0; i < cols.length; i++) {
                hdr.createCell(i).setCellValue(cols[i]);
            }

            agregarFila(sheet, 1, dateStyle, 2, "24625393", "00", "BARRIENTOS, LIDIA ROSANA",
                    LocalDate.of(2026, 6, 17), 8970632.98, "Mat.descartable",
                    "NO ENVIAN AUTORIZACION", 470150.00);
            agregarFila(sheet, 2, dateStyle, 13, "38428605", "00", "MARTIN, EVELYN DAIANA",
                    LocalDate.of(2026, 6, 4), 5903515.57, "43010007  -Modulo Dia Clinico Habitacion Compartida",
                    "SE DEBITAN 4 DIAS POR DEMORA EN RESOLUCION QUIEURGICA", 1973238.00);
            agregarFila(sheet, 3, dateStyle, 16, "12785368", "01", "PURITA, JORGE EDUARDO",
                    LocalDate.of(2026, 4, 16), 493552.56, "Mat.descartable",
                    "MATERIAL NO AUTORIZADO", 60998.05);
            agregarFila(sheet, 4, dateStyle, 19, "38059134", "00", "GALVAN,  MAIRA  AYELEN",
                    LocalDate.of(2026, 7, 2), 1320637.33, "43015020  -Ventilacion  Minimamente Invasiva\n",
                    "SE ABONA LO SUMINISTRADO", 279714.00);
            // Fila sin débito (ingre_valor = 0) que debe omitirse
            agregarFila(sheet, 5, dateStyle, 20, "99999999", "00", "SIN DEBITO",
                    LocalDate.of(2026, 7, 2), 1000.00, "420101  -Consulta",
                    "APROBADO", 0.00);

            // Fila de total al pie con fórmula SUM
            Row totalRow = sheet.createRow(6);
            Cell sumCell = totalRow.createCell(14);
            sumCell.setCellFormula("SUM(O2:O6)");

            wb.write(baos);
            return baos.toByteArray();
        }
    }

    private void agregarFila(Sheet sheet, int rowIdx, CellStyle dateStyle,
                             int item, String contra, String inte, String afi,
                             LocalDate fecha, double total, String prestac,
                             String extenDeno, double ingreValor) {
        Row r = sheet.createRow(rowIdx);
        r.createCell(0).setCellValue(item);
        r.createCell(1).setCellValue(1);
        r.createCell(2).setCellValue(1259642);
        r.createCell(3).setCellValue(contra);
        r.createCell(4).setCellValue(inte);
        r.createCell(5).setCellValue(afi);
        r.createCell(6).setCellValue("200");
        Cell cFecha = r.createCell(7);
        cFecha.setCellValue(Date.from(fecha.atStartOfDay(ZoneId.systemDefault()).toInstant()));
        cFecha.setCellStyle(dateStyle);
        r.createCell(8).setCellValue(total);
        r.createCell(9).setCellValue("F");
        r.createCell(10).setCellValue("S");
        r.createCell(11).setCellValue(prestac);
        r.createCell(12).setCellValue(extenDeno);
        r.createCell(14).setCellValue(ingreValor);
    }
}
