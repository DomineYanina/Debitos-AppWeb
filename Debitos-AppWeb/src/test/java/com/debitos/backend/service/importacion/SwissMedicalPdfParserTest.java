package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SwissMedicalPdfParserTest {

    private static final String REAL_DIR = "D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos";

    private SwissMedicalPdfParser parser;

    @BeforeEach
    void setUp() {
        parser = new SwissMedicalPdfParser();
    }

    @Test
    void testSoportaPorNombreYHintYRechazaOtrosFormatos() throws Exception {
        assertTrue(parser.soporta("679 31-1943.pdf", null));
        assertTrue(parser.soporta("679 31-1943 motivo débito.pdf", null));
        assertTrue(parser.soporta("679 31-9441.pdf", null));
        assertTrue(parser.soporta("679 31- 9441 motivo débito.pdf", null));
        assertTrue(parser.soporta("679-31-1943.pdf", null));
        assertTrue(parser.soporta("debito_679_31-1943.pdf", null));
        assertTrue(parser.soporta("779 30-2235.pdf", null));
        assertTrue(parser.soporta("smg_liquidacion.pdf", null));
        assertTrue(parser.soporta("swiss_medical.pdf", null));

        // Hint de cobertura 679 con nombre genérico
        assertTrue(parser.soporta("liquidacion_agosto.pdf", null, "679"));

        // Debe rechazar no-PDF incluso con código 679 o hint 679
        assertFalse(parser.soporta("679 31-1943.csv", null));
        assertFalse(parser.soporta("679 31-1943.csv", null, "679"));
        assertFalse(parser.soporta("679 31-1943.xlsx", null, "679"));

        // Debe rechazar otras coberturas (incluso si el nro de factura contiene 679)
        assertFalse(parser.soporta("443 31-1937.pdf", null));
        assertFalse(parser.soporta("443 31-679.pdf", null));
        assertFalse(parser.soporta("461 30-1679.pdf", null));
        assertFalse(parser.soporta("750 30-2235.pdf", null));
        assertFalse(parser.soporta(null, null));

        // Detección por contenido PDF si fue renombrado sin 679/smg/swiss
        byte[] syntheticPdf = buildSyntheticDetalleExpedientePdf();
        assertTrue(parser.soporta("expediente_renombrado.pdf", syntheticPdf));
    }

    @Test
    void testFactoryResuelveSwissMedicalParaPdf679YTabularParaCsv679() {
        DebitoParserFactory factory = new DebitoParserFactory(List.of(
                parser,
                new OsdePdfParser(),
                new MedicusPdfParser(),
                new OmintPdfParser(),
                new ConfigurableTabularDebitoParser(),
                new GenericoTabularParser()
        ));

        assertInstanceOf(SwissMedicalPdfParser.class, factory.obtenerParser("679 31-1943.pdf", null));
        assertInstanceOf(SwissMedicalPdfParser.class, factory.obtenerParser("679 31-1943.pdf", null, "679"));
        assertInstanceOf(SwissMedicalPdfParser.class, factory.obtenerParser("679 31-1943 motivo débito.pdf", null));
        assertInstanceOf(SwissMedicalPdfParser.class, factory.obtenerParser("liquidacion.pdf", null, "679"));
        assertInstanceOf(ConfigurableTabularDebitoParser.class, factory.obtenerParser("679 31-1943.csv", null, "679"));
        assertInstanceOf(OsdePdfParser.class, factory.obtenerParser("443 31-679.pdf", null));
    }

    @Test
    void testParsearDetalleExpedienteSinteticoConCirugiasYCambioAnio() throws Exception {
        byte[] pdfBytes = buildSyntheticDetalleExpedientePdf();

        DebitoDocumentoExtraidoDTO doc = parser.parsear("679 31-1943.pdf", new ByteArrayInputStream(pdfBytes));

        assertEquals("679", doc.getCodigoCoberturaDetectada());
        assertEquals("SWISS MEDICAL GROUP", doc.getNombreCoberturaDetectada());
        assertEquals("FCE", doc.getFacturaTipoDetectada());
        assertEquals("A", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(1943, doc.getFacturaNumeroDetectado());

        // 1 fila sin débito omitida + 2 filas debitadas (1 en Consultas y 1 en Cirugías con monto partido)
        assertEquals(2, doc.getItems().size());
        assertEquals(new BigDecimal("52600.39"), doc.getTotalDebitadoArchivo());

        DebitoItemExtraidoDTO i1 = doc.getItems().get(0);
        assertEquals("3591437/3", i1.getSocio());
        assertEquals("AGAPITO, LUCAS", i1.getPaciente());
        // Período 01/2026 + fecha 28/12 -> 2025-12-28
        assertEquals(LocalDate.of(2025, 12, 28), i1.getFecha());
        assertTrue(i1.isFechaSinAnio());
        assertEquals("42040100", i1.getCodigo());
        assertEquals("Consulta Guardia", i1.getDescripcion());
        assertEquals(new BigDecimal("22130.68"), i1.getFacturado());
        assertEquals(new BigDecimal("150.84"), i1.getDebitado());
        assertEquals(new BigDecimal("21979.84"), i1.getAbonado());
        assertEquals("Debito por diferencia de valores.", i1.getObservaciones());

        DebitoItemExtraidoDTO i2 = doc.getItems().get(1);
        assertEquals("1997897/1", i2.getSocio());
        assertEquals("GENSSLER, GRISELDA SOLEDAD", i2.getPaciente());
        assertEquals(LocalDate.of(2026, 1, 10), i2.getFecha());
        assertEquals("130104", i2.getCodigo());
        assertEquals("Escision local", i2.getDescripcion());
        assertEquals(new BigDecimal("81240.82"), i2.getFacturado());
        assertEquals(new BigDecimal("52449.55"), i2.getDebitado());
        assertEquals(new BigDecimal("28791.27"), i2.getAbonado());
    }

    @Test
    void testParsearItemsObservadosSinteticoConDosGruposYValoresConvenidos() throws Exception {
        byte[] pdfBytes = buildSyntheticItemsObservadosPdf();

        DebitoDocumentoExtraidoDTO doc = parser.parsear("679 31-9441 motivo débito.pdf", new ByteArrayInputStream(pdfBytes));

        assertEquals("679", doc.getCodigoCoberturaDetectada());
        assertEquals("FAC", doc.getFacturaTipoDetectada());
        assertEquals("A", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(9441, doc.getFacturaNumeroDetectado());

        assertEquals(2, doc.getItems().size());
        assertEquals(new BigDecimal("4804.41"), doc.getTotalDebitadoArchivo());

        DebitoItemExtraidoDTO i1 = doc.getItems().get(0);
        assertEquals("1829667/1", i1.getSocio());
        assertEquals("BARRIOS, RAFAEL ALFREDO", i1.getPaciente());
        assertEquals(LocalDate.of(2026, 8, 22), i1.getFecha());
        assertEquals("43150124", i1.getCodigo());
        assertEquals("Modulo Gastos Quirurgicos", i1.getDescripcion());
        assertEquals("No coincide lo facturado con convenio", i1.getMotivoTexto());
        assertEquals("Valor fact.=608867.29/ convenido=604213.72", i1.getObservaciones());
        assertEquals(new BigDecimal("608867.29"), i1.getFacturado());
        assertEquals(new BigDecimal("4653.57"), i1.getDebitado());
        assertEquals(new BigDecimal("604213.72"), i1.getAbonado());

        DebitoItemExtraidoDTO i2 = doc.getItems().get(1);
        assertEquals("2194819/1", i2.getSocio());
        assertEquals("PEREZ, MARIO", i2.getPaciente());
        assertEquals(LocalDate.of(2026, 8, 1), i2.getFecha());
        assertEquals("42040100", i2.getCodigo());
        assertEquals("Consulta Guardia", i2.getDescripcion());
        assertEquals("No coincide lo facturado con convenio", i2.getMotivoTexto());
        assertEquals(new BigDecimal("22130.68"), i2.getFacturado());
        assertEquals(new BigDecimal("150.84"), i2.getDebitado());
        assertEquals(new BigDecimal("21979.84"), i2.getAbonado());
    }

    @Test
    void testParsearReal679_31_1943_DetalleExpediente() throws Exception {
        File file = new File(REAL_DIR, "679 31-1943.pdf");
        if (!file.exists()) {
            return;
        }

        byte[] bytes = Files.readAllBytes(file.toPath());
        assertTrue(parser.soporta(file.getName(), bytes));

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertEquals("679", doc.getCodigoCoberturaDetectada());
            assertEquals("SWISS MEDICAL GROUP", doc.getNombreCoberturaDetectada());
            assertEquals("FCE", doc.getFacturaTipoDetectada());
            assertEquals("A", doc.getFacturaLetraDetectada());
            assertEquals(31, doc.getFacturaPtoVtaDetectado());
            assertEquals(1943, doc.getFacturaNumeroDetectado());

            assertEquals(263, doc.getItems().size(), "Debe extraer exactamente los 263 ítems debitados");
            assertEquals(new BigDecimal("1695154.55"), doc.getTotalDebitadoArchivo());

            // Verificar primer ítem debitado (Consultas y Prácticas)
            DebitoItemExtraidoDTO first = doc.getItems().get(0);
            assertEquals("3591437/3", first.getSocio());
            assertEquals("AGAPITO, LUCAS", first.getPaciente());
            assertEquals(LocalDate.of(2026, 8, 11), first.getFecha());
            assertEquals("42040100", first.getCodigo());
            assertEquals("Consulta Guardia", first.getDescripcion());
            assertEquals(new BigDecimal("22130.68"), first.getFacturado());
            assertEquals(new BigDecimal("150.84"), first.getDebitado());
            assertEquals(new BigDecimal("21979.84"), first.getAbonado());

            // Verificar ítems de Cirugías con montos partidos en 2 líneas y nombres multilínea
            DebitoItemExtraidoDTO genssler1 = doc.getItems().stream()
                    .filter(it -> "1997897/1".equals(it.getSocio()) && new BigDecimal("52449.55").compareTo(it.getDebitado()) == 0)
                    .findFirst()
                    .orElseThrow(() -> new AssertionError("Debe existir ítem Cirugías GENSSLER $52.449,55"));
            assertEquals("GENSSLER, GRISELDA SOLEDAD", genssler1.getPaciente());
            assertEquals(LocalDate.of(2026, 7, 31), genssler1.getFecha());
            assertEquals("130104", genssler1.getCodigo());
            assertEquals(new BigDecimal("81240.82"), genssler1.getFacturado());
            assertEquals(new BigDecimal("28791.27"), genssler1.getAbonado());

            DebitoItemExtraidoDTO sapaya1 = doc.getItems().stream()
                    .filter(it -> "3059110/1".equals(it.getSocio()) && new BigDecimal("168350.57").compareTo(it.getDebitado()) == 0)
                    .findFirst()
                    .orElseThrow(() -> new AssertionError("Debe existir ítem Cirugías SAPAYA $168.350,57"));
            assertEquals("SAPAYA, PABLO OSCAR", sapaya1.getPaciente());
            assertEquals(LocalDate.of(2026, 5, 8), sapaya1.getFecha());
            assertEquals("13020102", sapaya1.getCodigo());
            assertEquals(new BigDecimal("168350.57"), sapaya1.getFacturado());
            assertEquals(new BigDecimal("0.00"), sapaya1.getAbonado());

            // Verificar consolidación de renglones partidos 1/3 aprobado + 2/3 debitado (BASUALDO 1770/1 + 1770/2)
            DebitoItemExtraidoDTO basualdoSalbuden = doc.getItems().stream()
                    .filter(it -> "1921347/1".equals(it.getSocio()) && new BigDecimal("13633.28").compareTo(it.getDebitado()) == 0)
                    .findFirst()
                    .orElseThrow(() -> new AssertionError("Debe existir ítem BASUALDO 43120100 $13.633,28"));
            assertEquals("43120100", basualdoSalbuden.getCodigo());
            assertEquals(new BigDecimal("20449.92"), basualdoSalbuden.getFacturado());
            assertEquals(new BigDecimal("6816.64"), basualdoSalbuden.getAbonado());

            DebitoItemExtraidoDTO basualdoAerovent = doc.getItems().stream()
                    .filter(it -> "1921347/1".equals(it.getSocio()) && new BigDecimal("8866.66").compareTo(it.getDebitado()) == 0)
                    .findFirst()
                    .orElseThrow(() -> new AssertionError("Debe existir ítem BASUALDO 43120100 $8.866,66"));
            assertEquals(new BigDecimal("13299.99"), basualdoAerovent.getFacturado());
            assertEquals(new BigDecimal("4433.33"), basualdoAerovent.getAbonado());
        }
    }

    @Test
    void testParsearReal679_31_1943_MotivoDebito() throws Exception {
        File file = new File(REAL_DIR, "679 31-1943 motivo débito.pdf");
        if (!file.exists()) {
            return;
        }

        byte[] bytes = Files.readAllBytes(file.toPath());
        assertTrue(parser.soporta(file.getName(), bytes));

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertEquals("679", doc.getCodigoCoberturaDetectada());
            assertEquals("FCE", doc.getFacturaTipoDetectada());
            assertEquals("A", doc.getFacturaLetraDetectada());
            assertEquals(31, doc.getFacturaPtoVtaDetectado());
            assertEquals(1943, doc.getFacturaNumeroDetectado());

            assertEquals(263, doc.getItems().size(), "Debe extraer los 263 ítems de ambos grupos de efectores");
            assertEquals(new BigDecimal("1695154.55"), doc.getTotalDebitadoArchivo());

            DebitoItemExtraidoDTO first = doc.getItems().get(0);
            assertEquals("2274128/1", first.getSocio());
            assertEquals("BENTIVEGNA, SILVANA KARINA", first.getPaciente());
            assertEquals(LocalDate.of(2026, 8, 5), first.getFecha());
            assertEquals("18011208", first.getCodigo());
            assertEquals(new BigDecimal("64399.82"), first.getDebitado());
            assertEquals("Prestación Y incluída en prestación X", first.getMotivoTexto());
            assertEquals("No corresponde 18011208, incluida en 180112", first.getObservaciones());

            DebitoItemExtraidoDTO second = doc.getItems().get(1);
            assertEquals("3355575/2", second.getSocio());
            assertEquals("DE OLIVEIRA, GABRIEL SEBASTIAN", second.getPaciente());
            assertEquals(new BigDecimal("145723.55"), second.getFacturado());
            assertEquals(new BigDecimal("13.93"), second.getDebitado());
            assertEquals(new BigDecimal("145709.62"), second.getAbonado());
            assertEquals("No coincide lo facturado con convenio", second.getMotivoTexto());
        }
    }

    @Test
    void testParsearReal679_31_9441_DetalleYMotivoYContenidoRenombrado() throws Exception {
        File detalle = new File(REAL_DIR, "679 31-9441.pdf");
        File motivo = new File(REAL_DIR, "679 31- 9441 motivo débito.pdf");
        if (!detalle.exists() || !motivo.exists()) {
            return;
        }

        byte[] detalleBytes = Files.readAllBytes(detalle.toPath());
        assertTrue(parser.soporta("expediente_6054176.pdf", detalleBytes),
                "Debe reconocer un PDF de Swiss Medical renombrado por contenido");

        DebitoDocumentoExtraidoDTO docDet = parser.parsear(detalle.getName(), new ByteArrayInputStream(detalleBytes));
        assertEquals("679", docDet.getCodigoCoberturaDetectada());
        assertEquals("FAC", docDet.getFacturaTipoDetectada());
        assertEquals("A", docDet.getFacturaLetraDetectada());
        assertEquals(31, docDet.getFacturaPtoVtaDetectado());
        assertEquals(9441, docDet.getFacturaNumeroDetectado());
        assertEquals(5, docDet.getItems().size());
        assertEquals(new BigDecimal("599235.76"), docDet.getTotalDebitadoArchivo());
        assertTrue(docDet.getItems().get(0).getObservaciones().contains("diferencia de valores"));

        try (FileInputStream fis = new FileInputStream(motivo)) {
            DebitoDocumentoExtraidoDTO docMot = parser.parsear(motivo.getName(), fis);
            assertEquals(5, docMot.getItems().size());
            assertEquals(new BigDecimal("599235.76"), docMot.getTotalDebitadoArchivo());
            DebitoItemExtraidoDTO barrios = docMot.getItems().get(0);
            assertEquals("BARRIOS, RAFAEL ALFREDO", barrios.getPaciente());
            assertEquals(new BigDecimal("608867.29"), barrios.getFacturado());
            assertEquals(new BigDecimal("4653.57"), barrios.getDebitado());
            assertEquals(new BigDecimal("604213.72"), barrios.getAbonado());
            assertEquals("No coincide lo facturado con convenio", barrios.getMotivoTexto());
        }
    }

    private static byte[] buildSyntheticDetalleExpedientePdf() throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(new PDRectangle(841.89f, 595.28f));
            doc.addPage(page);
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                draw(cs, font, 9, 370, 560, "DETALLE EXPEDIENTE");
                draw(cs, font, 8, 7, 540, "Prestador: Clinica Modelo de Moron (Cod: 1173)");
                draw(cs, font, 8, 7, 528, "Periodo: 01/2026");
                draw(cs, font, 8, 7, 516, "Fecha Recepcion: 12/01/2026");
                draw(cs, font, 8, 7, 500, "Comprobante presentado por Prestador");
                draw(cs, font, 8, 7, 488, "Tipo Comprobante: FE");
                draw(cs, font, 8, 7, 476, "N° Comprobante: A0003100001943");
                draw(cs, font, 8, 7, 460, "Comprobantes emitidos por SMG");
                draw(cs, font, 8, 7, 448, "Tipo Comprobante: NC");
                draw(cs, font, 8, 7, 436, "N° Comprobante: X814100032064");

                // Sección Consultas y Prácticas (encabezados centrados en sus columnas)
                draw(cs, font, 8, 338, 416, "Tipo Prestacion: Consultas y Practicas");
                drawCentered(cs, font, 6, 7, 41, 396, "Item /");
                drawCentered(cs, font, 6, 41, 91, 396, "Contrato");
                drawCentered(cs, font, 6, 91, 180, 396, "Afiliado");
                drawCentered(cs, font, 6, 180, 250, 396, "Fecha");
                drawCentered(cs, font, 6, 250, 620, 396, "Prestacion");
                drawCentered(cs, font, 6, 620, 700, 396, "Total");
                drawCentered(cs, font, 6, 700, 770, 396, "Total");
                drawCentered(cs, font, 6, 770, 835, 396, "Total a");

                drawCentered(cs, font, 6, 7, 41, 388, "Orden");
                drawCentered(cs, font, 6, 180, 250, 388, "Realiz");
                drawCentered(cs, font, 6, 620, 700, 388, "Ingresado");
                drawCentered(cs, font, 6, 700, 770, 388, "Debito");
                drawCentered(cs, font, 6, 770, 835, 388, "Pagar");

                // Fila sin débito (debe omitirse)
                draw(cs, font, 6, 9, 370, "1176/1");
                draw(cs, font, 6, 43, 370, "1343800/2");
                draw(cs, font, 6, 93, 370, "ABATE, MABEL");
                draw(cs, font, 6, 190, 370, "10/01");
                draw(cs, font, 6, 260, 370, "42011902 - Consulta");
                draw(cs, font, 6, 645, 370, "18.010,35");
                draw(cs, font, 6, 735, 370, "0,00");
                draw(cs, font, 6, 790, 370, "18.010,35");

                // Fila debitada (fecha 28/12 en período 01/2026 -> 2025-12-28)
                draw(cs, font, 6, 9, 350, "2803/1");
                draw(cs, font, 6, 43, 350, "3591437/3");
                draw(cs, font, 6, 93, 350, "AGAPITO, ");
                draw(cs, font, 6, 190, 350, "28/12");
                draw(cs, font, 6, 260, 350, "42040100 - ");
                draw(cs, font, 6, 645, 350, "22.130,68");
                draw(cs, font, 6, 730, 350, "150,84");
                draw(cs, font, 6, 790, 350, "21.979,84");
                draw(cs, font, 6, 93, 342, "LUCAS");
                draw(cs, font, 6, 260, 342, "Consulta Guardia");

                // Sección Cirugías con montos partidos en 2 líneas y nombre partido sin espacio
                draw(cs, font, 8, 366, 315, "Tipo Prestacion: Cirugias");
                drawCentered(cs, font, 6, 7, 41, 295, "Item /");
                drawCentered(cs, font, 6, 41, 81, 295, "Contrato");
                drawCentered(cs, font, 6, 81, 160, 295, "Afiliado");
                drawCentered(cs, font, 6, 160, 230, 295, "Fecha");
                drawCentered(cs, font, 6, 230, 695, 295, "Prestacion");
                drawCentered(cs, font, 6, 695, 740, 295, "Total In");
                drawCentered(cs, font, 6, 740, 785, 295, "Total");
                drawCentered(cs, font, 6, 785, 835, 295, "Total a");

                drawCentered(cs, font, 6, 7, 41, 287, "Orden");
                drawCentered(cs, font, 6, 160, 230, 287, "Realiz");
                drawCentered(cs, font, 6, 695, 740, 287, "gresad");
                drawCentered(cs, font, 6, 740, 785, 287, "Debito");
                drawCentered(cs, font, 6, 785, 835, 287, "Pagar");

                drawCentered(cs, font, 6, 695, 740, 279, "o");

                draw(cs, font, 6, 9, 260, "2284/1");
                draw(cs, font, 6, 43, 260, "1997897/1");
                draw(cs, font, 6, 83, 260, "GENSSLE");
                draw(cs, font, 6, 175, 260, "10/01");
                draw(cs, font, 6, 240, 260, "130104 - Escision ");
                draw(cs, font, 6, 700, 260, "81.240,8");
                draw(cs, font, 6, 745, 260, "52.449,5");
                draw(cs, font, 6, 792, 260, "28.791,2");

                draw(cs, font, 6, 83, 252, "R, GRISEL");
                draw(cs, font, 6, 240, 252, "local");
                draw(cs, font, 6, 725, 252, "2");
                draw(cs, font, 6, 770, 252, "5");
                draw(cs, font, 6, 818, 252, "7");

                draw(cs, font, 6, 83, 244, "DA ");
                draw(cs, font, 6, 83, 236, "SOLEDAD");

                // Subtotal y pie
                draw(cs, font, 6, 9, 215, "Subt.");
                draw(cs, font, 6, 700, 215, "121.381,");
                draw(cs, font, 6, 745, 215, "52.600,3");
                draw(cs, font, 6, 725, 207, "85");
                draw(cs, font, 6, 770, 207, "9");

                draw(cs, font, 8, 7, 180, "Observaciones al Prestador:");
                draw(cs, font, 8, 7, 168, "Debito por diferencia");
                draw(cs, font, 8, 7, 156, "de valores.");
            }

            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private static byte[] buildSyntheticItemsObservadosPdf() throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(new PDRectangle(841.89f, 595.28f));
            doc.addPage(page);
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                draw(cs, font, 9, 374, 560, "ITEMS OBSERVADOS");
                draw(cs, font, 8, 7, 540, "Prestador: Clinica Modelo de Moron (Cod: 1173)");
                draw(cs, font, 8, 7, 528, "Periodo: 08/2026");
                draw(cs, font, 8, 7, 512, "Comprobante presentado por Prestador");
                draw(cs, font, 8, 7, 500, "Tipo Comprobante: FC");
                draw(cs, font, 8, 7, 488, "N° Comprobante: A0003100009441");
                draw(cs, font, 8, 7, 472, "Comprobantes emitidos por SMG");
                draw(cs, font, 8, 7, 460, "Tipo Comprobante: ND");
                draw(cs, font, 8, 7, 448, "N° Comprobante: X814100341147");

                // Tabla 1
                drawItemsObservadosHeader(cs, font, 420);
                draw(cs, font, 6, 9, 395, "2185/1");
                draw(cs, font, 6, 45, 395, "1829667/1");
                draw(cs, font, 6, 95, 395, "BARRIOS, RAFAEL ALFREDO");
                draw(cs, font, 6, 205, 395, "SB02");
                draw(cs, font, 6, 249, 395, "43150124 - Modulo Gastos Quirurgicos");
                draw(cs, font, 6, 449, 395, "No coincide lo facturado ");
                draw(cs, font, 6, 533, 395, "Valor fact.=608867.29/ ");
                draw(cs, font, 6, 643, 395, "22/08");
                draw(cs, font, 6, 715, 395, "1");
                draw(cs, font, 6, 745, 395, "4.653,57");
                draw(cs, font, 6, 800, 395, "4.653,57");
                draw(cs, font, 6, 449, 386, "con convenio");
                draw(cs, font, 6, 533, 386, "convenido=604213.72");

                draw(cs, font, 6, 750, 365, "Total 4.653,57");
                draw(cs, font, 6, 7, 350, "(Cod: 0);");

                // Tabla 2
                drawItemsObservadosHeader(cs, font, 330);
                draw(cs, font, 6, 9, 305, "2306/1");
                draw(cs, font, 6, 45, 305, "2194819/1");
                draw(cs, font, 6, 95, 305, "PEREZ, MARIO");
                draw(cs, font, 6, 205, 305, "SMG30");
                draw(cs, font, 6, 249, 305, "42040100 - Consulta Guardia");
                draw(cs, font, 6, 449, 305, "No coincide lo facturado ");
                draw(cs, font, 6, 533, 305, "Valor fact.=22130.68/ ");
                draw(cs, font, 6, 643, 305, "01/08");
                draw(cs, font, 6, 715, 305, "1");
                draw(cs, font, 6, 750, 305, "150,84");
                draw(cs, font, 6, 805, 305, "150,84");
                draw(cs, font, 6, 449, 296, "con convenio");
                draw(cs, font, 6, 533, 296, "convenido=21979.84");

                draw(cs, font, 6, 750, 275, "Total 150,84");
                draw(cs, font, 6, 700, 260, "IVA Debitado 100,00");
                draw(cs, font, 6, 700, 248, "Total Debitos 4.904,41");
            }

            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private static void drawItemsObservadosHeader(PDPageContentStream cs, PDType1Font font, float y) throws Exception {
        drawCentered(cs, font, 6, 7, 43, y, "Item /");
        drawCentered(cs, font, 6, 43, 93, y, "Contrato");
        drawCentered(cs, font, 6, 93, 203, y, "Afiliado");
        drawCentered(cs, font, 6, 203, 247, y, "Plan");
        drawCentered(cs, font, 6, 247, 447, y, "Prestacion");
        drawCentered(cs, font, 6, 447, 531, y, "Error");
        drawCentered(cs, font, 6, 531, 641, y, "Observacion");
        drawCentered(cs, font, 6, 641, 689, y, "Fecha");
        drawCentered(cs, font, 6, 689, 727, y, "Cant.");
        drawCentered(cs, font, 6, 727, 783, y, "Valor Unit.");
        drawCentered(cs, font, 6, 783, 835, y, "Total Ord.");

        drawCentered(cs, font, 6, 7, 43, y - 9, "Orden");
        drawCentered(cs, font, 6, 641, 689, y - 9, "Realizac.");
        drawCentered(cs, font, 6, 689, 727, y - 9, "Prestac.");
    }

    private static void drawCentered(PDPageContentStream cs, PDType1Font font, float size, float colLeft, float colRight, float y, String text) throws Exception {
        float textWidth = font.getStringWidth(text) / 1000.0f * size;
        float x = (colLeft + colRight - textWidth) / 2.0f;
        draw(cs, font, size, x, y, text);
    }

    private static void draw(PDPageContentStream cs, PDType1Font font, float size, float x, float y, String text) throws Exception {
        cs.beginText();
        cs.setFont(font, size);
        cs.newLineAtOffset(x, y);
        cs.showText(text);
        cs.endText();
    }
}
