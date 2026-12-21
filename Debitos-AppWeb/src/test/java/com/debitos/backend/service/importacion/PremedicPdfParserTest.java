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

import java.awt.Color;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PremedicPdfParserTest {

    private static final String REAL_PDF_1976_PATH =
            "D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\Nuevos\\810 31-1976.pdf";
    private static final String REAL_PDF_1978_PATH =
            "D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\Nuevos\\810 31-1978.pdf";

    private static final float PAGE_WIDTH = 842f;
    private static final float PAGE_HEIGHT = 595f;

    private PremedicPdfParser parser;

    @BeforeEach
    void setUp() {
        parser = new PremedicPdfParser();
    }

    @Test
    void testSoportaPorNombreHintContenidoYRechazaOtrosFormatos() throws Exception {
        assertTrue(parser.soporta("810 31-1976.pdf", null));
        assertTrue(parser.soporta("810-31-1976.pdf", null));
        assertTrue(parser.soporta("debito_810_31-1976.pdf", null));
        assertTrue(parser.soporta("premedic_septiembre.pdf", null));
        assertTrue(parser.soporta("liquidacion_generica.pdf", null, "810"));

        // Debe rechazar archivos no-PDF aunque tengan código o hint 810
        assertFalse(parser.soporta("810 31-1976.xlsx", null));
        assertFalse(parser.soporta("810 31-1976.xlsx", null, "810"));
        assertFalse(parser.soporta("810 31-1976.xls", null, "810"));
        assertFalse(parser.soporta("810 31-1976.csv", null, "810"));

        // Debe rechazar otras coberturas incluso cuando el número de factura contiene "810"
        assertFalse(parser.soporta("443 31-810.pdf", null));
        assertFalse(parser.soporta("679 31-1810.pdf", null));
        assertFalse(parser.soporta("704 31-810.pdf", null));
        assertFalse(parser.soporta("1810 30-5420.pdf", null));
        assertFalse(parser.soporta(null, null));

        // Detección por contenido PDF vía PDFBox para archivos renombrados
        byte[] pdfPremedicRenombrado = generarPdfSimple(List.of(
                "Resumen de debitos para el prestador",
                "Habiendo ingresado el dia 13/10/2026 el comprobante FC A0003100001976 Periodo 09/2026",
                "de $ 49,517,054.97 por prestaciones efectuadas a GRUPO PREMEDIC S.A, se observa:"
        ));
        assertTrue(parser.soporta("detalle_renombrado.pdf", pdfPremedicRenombrado));
        assertTrue(parser.soporta(null, pdfPremedicRenombrado));

        // Debe rechazar un PDF ajeno sin firmas de Premedic
        byte[] pdfAjeno = generarPdfSimple(List.of(
                "Liquidacion Mensual de Prestaciones",
                "Factura 0031-00001234",
                "Detalle correspondiente a otra obra social"
        ));
        assertFalse(parser.soporta("otro_documento.pdf", pdfAjeno));
    }

    @Test
    void testFactoryResuelvePremedicPdfYNoAfectaExcelNiOtrasCoberturas() throws Exception {
        DebitoParserFactory factory = new DebitoParserFactory(List.of(
                new OmintPdfParser(),
                new MedicusPdfParser(),
                new MedifePdfParser(),
                new OsdePdfParser(),
                new OspiaPdfParser(),
                new PrivamedPdfParser(),
                new SwissMedicalPdfParser(),
                new PremedicExcelParser(),
                parser
        ));

        byte[] pdfPremedic = generarPdfSinteticoMultiPagina(false);

        assertInstanceOf(PremedicPdfParser.class, factory.obtenerParser("810 31-1976.pdf", pdfPremedic));
        assertInstanceOf(PremedicPdfParser.class, factory.obtenerParser("informe_renombrado.pdf", pdfPremedic));
        assertInstanceOf(PremedicPdfParser.class, factory.obtenerParser("archivo.pdf", null, "810"));

        // Los Excel de 810 deben seguir yendo a PremedicExcelParser
        assertInstanceOf(PremedicExcelParser.class, factory.obtenerParser("810 30-5420.xlsx", null));
        assertInstanceOf(PremedicExcelParser.class, factory.obtenerParser("moron.xlsx", null, "810"));

        // Otras coberturas cuyo número de factura contiene "810" no deben ser capturadas por PremedicPdfParser
        assertInstanceOf(OsdePdfParser.class, factory.obtenerParser("443 31-810.pdf", null));
        assertInstanceOf(SwissMedicalPdfParser.class, factory.obtenerParser("679 31-810.pdf", null));
    }

    @Test
    void testParsearPdfSinteticoMultiPaginaColisionesColoresYExclusionCopagos() throws Exception {
        byte[] pdfBytes = generarPdfSinteticoMultiPagina(false);

        DebitoDocumentoExtraidoDTO doc = parser.parsear("renombrado.pdf", new ByteArrayInputStream(pdfBytes));

        assertNotNull(doc);
        assertEquals("810", doc.getCodigoCoberturaDetectada());
        assertEquals("GRUPO DDM S.A. ( PREMEDIC )", doc.getNombreCoberturaDetectada());
        assertEquals("FC", doc.getFacturaTipoDetectada());
        assertEquals("A", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(9999, doc.getFacturaNumeroDetectado());

        // 3 prácticas debitadas (> 0): omite la práctica en $0.00 y excluye toda la sección Copagos
        assertEquals(3, doc.getItems().size());
        assertEquals(0, new BigDecimal("153814.80").compareTo(doc.getTotalDebitadoArchivo()));

        // Ítem 1: nombre largo superpuesto con DIRECTO, motivo rojo multilínea, obs negra con cifras
        DebitoItemExtraidoDTO it1 = doc.getItems().get(0);
        assertEquals(1, it1.getNumeroFila());
        assertEquals(LocalDate.of(2026, 9, 11), it1.getFecha());
        assertFalse(it1.isFechaSinAnio());
        assertEquals("40004699/01", it1.getSocio());
        assertEquals("RODRIGUEZ TOPPI, JESSICA MAGALI", it1.getPaciente());
        assertEquals("341008", it1.getCodigo());
        assertEquals("T.a.c. completa de abdomen.", it1.getDescripcion());
        assertEquals(0, BigDecimal.ZERO.compareTo(it1.getFacturado()));
        assertEquals(0, BigDecimal.ZERO.compareTo(it1.getAbonado()));
        assertEquals(0, new BigDecimal("148720.40").compareTo(it1.getDebitado()));
        assertEquals("Requiere autorizacion, No coincide lo facturado con convenio, No acusa Comprobante", it1.getMotivoTexto());
        assertEquals("Valor fact.=148,720.40/ convenido=148,640.26 Diferencia valor unitario =80.14", it1.getObservaciones());

        // Ítem 2: plan PMO BASICO superpuesto con fecha y descripción en 2 líneas
        DebitoItemExtraidoDTO it2 = doc.getItems().get(1);
        assertEquals(2, it2.getNumeroFila());
        assertEquals(LocalDate.of(2026, 9, 3), it2.getFecha());
        assertEquals("38527185/00", it2.getSocio());
        assertEquals("NAVARRO, CARLOS FERNANDO", it2.getPaciente());
        assertEquals("000171", it2.getCodigo());
        assertEquals("Coagulograma basico, incluye consumo de protombina kptt, recuento de plaquetas,", it2.getDescripcion());
        assertEquals(0, new BigDecimal("2175.38").compareTo(it2.getDebitado()));
        assertEquals("NO CORRESPONDE FACTURAR", it2.getMotivoTexto());
        assertNull(it2.getObservaciones());

        // Ítem 3: continuación en página 2 con flujo PDF invertido (resumen emitido antes en el stream)
        DebitoItemExtraidoDTO it3 = doc.getItems().get(2);
        assertEquals(3, it3.getNumeroFila());
        assertEquals(LocalDate.of(2026, 9, 3), it3.getFecha());
        assertEquals("38527185/00", it3.getSocio());
        assertEquals("NAVARRO, CARLOS FERNANDO", it3.getPaciente());
        assertEquals("188852", it3.getCodigo());
        assertEquals("Doppler Otros Organos", it3.getDescripcion());
        assertEquals(0, new BigDecimal("2919.02").compareTo(it3.getDebitado()));
        assertEquals("No coincide lo facturado con convenio", it3.getMotivoTexto());
        assertEquals("DIFERENCIA DE VALOR", it3.getObservaciones());
    }

    @Test
    void testParsearPdfSinteticoMonocromaticoFallback() throws Exception {
        byte[] pdfGrises = generarPdfSinteticoMultiPagina(true);

        DebitoDocumentoExtraidoDTO doc = parser.parsear("810 31-9999.pdf", new ByteArrayInputStream(pdfGrises));

        assertEquals(3, doc.getItems().size());
        assertEquals(0, new BigDecimal("153814.80").compareTo(doc.getTotalDebitadoArchivo()));

        DebitoItemExtraidoDTO it1 = doc.getItems().get(0);
        assertEquals("Requiere autorizacion, No coincide lo facturado con convenio, No acusa Comprobante", it1.getMotivoTexto());
        assertEquals("Valor fact.=148,720.40/ convenido=148,640.26 Diferencia valor unitario =80.14", it1.getObservaciones());
    }

    @Test
    void testParsearArchivoReal810_31_1976() throws Exception {
        File file = new File(REAL_PDF_1976_PATH);
        if (!file.exists()) {
            return;
        }

        byte[] realBytes = Files.readAllBytes(file.toPath());
        assertTrue(parser.soporta(file.getName(), realBytes));
        assertTrue(parser.soporta("archivo_renombrado_sin_codigo.pdf", realBytes));

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertNotNull(doc);
            assertEquals("810", doc.getCodigoCoberturaDetectada());
            assertEquals("GRUPO DDM S.A. ( PREMEDIC )", doc.getNombreCoberturaDetectada());
            assertEquals("FC", doc.getFacturaTipoDetectada());
            assertEquals("A", doc.getFacturaLetraDetectada());
            assertEquals(31, doc.getFacturaPtoVtaDetectado());
            assertEquals(1976, doc.getFacturaNumeroDetectado());

            List<DebitoItemExtraidoDTO> items = doc.getItems();
            assertEquals(35, items.size(), "Debe extraer las 35 prácticas debitadas excluyendo los copagos");
            assertEquals(0, new BigDecimal("1625553.95").compareTo(doc.getTotalDebitadoArchivo()));

            // Primer ítem (pág. 1, item 102)
            DebitoItemExtraidoDTO it1 = items.get(0);
            assertEquals(LocalDate.of(2026, 8, 26), it1.getFecha());
            assertFalse(it1.isFechaSinAnio());
            assertEquals("43782874/00", it1.getSocio());
            assertEquals("CABRERA, CAREN ANDREA", it1.getPaciente());
            assertEquals("000035", it1.getCodigo());
            assertEquals("Antibiograma.", it1.getDescripcion());
            assertEquals(0, new BigDecimal("5495.46").compareTo(it1.getDebitado()));
            assertEquals("No coincide lo facturado con convenio", it1.getMotivoTexto());
            assertEquals("DIFERENCIA DE VALOR", it1.getObservaciones());

            // Ítem multi-página con nombre largo superpuesto con DIRECTO (item 636, págs. 2-3)
            DebitoItemExtraidoDTO it10 = items.get(9);
            DebitoItemExtraidoDTO it11 = items.get(10);
            assertEquals("40004699/01", it10.getSocio());
            assertEquals("RODRIGUEZ TOPPI, JESSICA MAGALI", it10.getPaciente());
            assertEquals("180104", it10.getCodigo());
            assertEquals(0, new BigDecimal("17105.09").compareTo(it10.getDebitado()));
            assertEquals("RODRIGUEZ TOPPI, JESSICA MAGALI", it11.getPaciente());
            assertEquals("188852", it11.getCodigo());
            assertEquals(0, new BigDecimal("2919.02").compareTo(it11.getDebitado()));

            // Ítem 674 práctica 341008: motivo rojo en 2 líneas + obs con valores numéricos
            DebitoItemExtraidoDTO it15 = items.get(14);
            assertEquals("35428981/00", it15.getSocio());
            assertEquals("CORIA, CAMILA ALEJANDRA", it15.getPaciente());
            assertEquals("341008", it15.getCodigo());
            assertEquals(0, new BigDecimal("148720.40").compareTo(it15.getDebitado()));
            assertEquals("Requiere autorizacion, No coincide lo facturado con convenio, No acusa Comprobante", it15.getMotivoTexto());
            assertEquals("Valor fact.=148,720.40/ convenido=148,640.26 Diferencia valor unitario =80.14", it15.getObservaciones());

            // Ítem 1134 con nombre largo superpuesto con DIRECTO (pág. 4)
            DebitoItemExtraidoDTO it16 = items.get(15);
            assertEquals("25177388/00", it16.getSocio());
            assertEquals("LABATE, SEBASTIAN FLAVIO ANDRES", it16.getPaciente());
            assertEquals(LocalDate.of(2026, 9, 21), it16.getFecha());
            assertEquals(0, new BigDecimal("6867.54").compareTo(it16.getDebitado()));

            // Último ítem antes del resumen y Copagos (pág. 7, item 1352)
            DebitoItemExtraidoDTO ultimo = items.get(items.size() - 1);
            assertEquals(LocalDate.of(2026, 9, 17), ultimo.getFecha());
            assertEquals("92770820/01", ultimo.getSocio());
            assertEquals("DEL PUERTO RIOS, RODE ISABEL", ultimo.getPaciente());
            assertEquals("016347", ultimo.getCodigo());
            assertEquals("APB", ultimo.getDescripcion());
            assertEquals(0, new BigDecimal("50000.00").compareTo(ultimo.getDebitado()));
        }
    }

    @Test
    void testParsearArchivoReal810_31_1978() throws Exception {
        File file = new File(REAL_PDF_1978_PATH);
        if (!file.exists()) {
            return;
        }

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertNotNull(doc);
            assertEquals("810", doc.getCodigoCoberturaDetectada());
            assertEquals("FC", doc.getFacturaTipoDetectada());
            assertEquals("A", doc.getFacturaLetraDetectada());
            assertEquals(31, doc.getFacturaPtoVtaDetectado());
            assertEquals(1978, doc.getFacturaNumeroDetectado());

            List<DebitoItemExtraidoDTO> items = doc.getItems();
            assertEquals(249, items.size(), "Debe extraer las 249 prácticas debitadas excluyendo las 165 páginas de copagos");
            assertEquals(0, new BigDecimal("7932457.37").compareTo(doc.getTotalDebitadoArchivo()));

            // Verificar que los ítems con plan PMO BASICO (NAVARRO, CARLOS FERNANDO) se parsearon con fecha y socio exactos
            long navarroCount = items.stream()
                    .filter(it -> "38527185/00".equals(it.getSocio())
                            && "NAVARRO, CARLOS FERNANDO".equals(it.getPaciente())
                            && LocalDate.of(2026, 9, 3).equals(it.getFecha()))
                    .count();
            assertEquals(2, navarroCount, "Los 2 ítems con plan PMO BASICO deben extraer fecha 03/09/2026 sin corrupción");

            // Verificar descripción multilínea (código 000171 ... plaquetas,)
            boolean tieneDescMultilinea = items.stream()
                    .anyMatch(it -> "000171".equals(it.getCodigo())
                            && it.getDescripcion() != null
                            && it.getDescripcion().contains("plaquetas"));
            assertTrue(tieneDescMultilinea, "Debe concatenar la segunda línea de la descripción del código 000171");
        }
    }

    private byte[] generarPdfSimple(List<String> lines) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(page);
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                float y = 60f;
                for (String line : lines) {
                    drawText(cs, font, 9f, Color.BLACK, 78f, y, line);
                    y += 16f;
                }
            }
            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private byte[] generarPdfSinteticoMultiPagina(boolean monochrome) throws IOException {
        PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
        PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        Color redColor = monochrome ? Color.BLACK : Color.RED;
        Color blueColor = monochrome ? Color.BLACK : Color.BLUE;

        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            // --- PÁGINA 1 ---
            PDPage p1 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p1);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p1)) {
                drawText(cs, regular, 7f, Color.BLACK, 733.8f, 36.0f, "Pag 1 de 3");
                drawText(cs, bold, 11f, Color.BLACK, 336.8f, 52.3f, "Resumen de debitos para el prestador");
                drawText(cs, bold, 11f, Color.BLACK, 383.2f, 75.6f, "Expediente 76542");
                drawText(cs, regular, 7f, Color.BLACK, 185.9f, 146.2f,
                        "Habiendo ingresado el dia 13/10/2026 el comprobante FC A0003100009999");
                drawText(cs, regular, 7f, Color.BLACK, 308.8f, 158.2f,
                        "efectuadas a GRUPO PREMEDIC S.A, se observa:");
                drawText(cs, bold, 7f, Color.BLACK, 78.8f, 173.0f, "A mbulatorio");
                drawTableHeader(cs, regular, bold, 185.0f);

                // Item 102: nombre largo superpuesto con DIRECTO
                drawText(cs, bold, 7f, Color.BLACK, 87.7f, 197.5f, "102");
                drawText(cs, bold, 7f, Color.BLACK, 130.4f, 197.5f, "40004699");
                drawText(cs, bold, 7f, Color.BLACK, 165.5f, 197.8f, "/");
                drawText(cs, bold, 7f, Color.BLACK, 172.7f, 197.5f, "01");
                drawText(cs, bold, 7f, Color.BLACK, 184.7f, 197.5f, "RODRIGUEZ TOPPI, JESSICA MAGALI");
                drawText(cs, regular, 7f, Color.BLACK, 308.0f, 197.3f, "DIRECTO");
                drawText(cs, regular, 7f, Color.BLACK, 352.4f, 197.3f, "300");
                drawText(cs, regular, 7f, Color.BLACK, 395.9f, 197.3f, "11/09/2026");
                drawText(cs, regular, 7f, Color.BLACK, 460.0f, 197.3f, "148,720.40");

                // Práctica 1 del item 102
                drawText(cs, regular, 7f, Color.BLACK, 79.6f, 208.6f, "341008");
                drawText(cs, regular, 7f, Color.BLACK, 121.1f, 208.3f, "T.a.c. completa de abdomen.");
                drawText(cs, regular, 7f, Color.BLACK, 499.1f, 208.6f, "1");
                drawText(cs, bold, 7f, Color.BLACK, 546.6f, 208.8f, "148,720.40");
                drawText(cs, regular, 7f, blueColor, 300.1f, 229.4f, "Dem: -FUNDACION DR. DANIE");
                drawText(cs, regular, 7f, redColor, 97.1f, 242.2f,
                        "Requiere autorizacion            , No coincide lo facturado con convenio            , No acusa");
                drawText(cs, regular, 7f, redColor, 97.1f, 250.9f, "Comprobante");
                drawText(cs, regular, 7f, Color.BLACK, 97.1f, 263.1f, "Valor fact.=148,720.40/ convenido=148,640.26");
                drawText(cs, regular, 7f, Color.BLACK, 97.1f, 271.8f, "Diferencia valor unitario =80.14");
                // Subtotal item 102
                drawText(cs, bold, 7f, Color.BLACK, 556.4f, 283.5f, "148,720.40");

                // Item 200 (cruza a página 2): plan PMO BASICO superpuesto con fecha + desc multilínea
                drawText(cs, bold, 7f, Color.BLACK, 87.7f, 296.0f, "200");
                drawText(cs, bold, 7f, Color.BLACK, 130.4f, 296.0f, "38527185");
                drawText(cs, bold, 7f, Color.BLACK, 165.5f, 296.2f, "/");
                drawText(cs, bold, 7f, Color.BLACK, 172.7f, 296.0f, "00");
                drawText(cs, bold, 7f, Color.BLACK, 184.7f, 296.0f, "NAVARRO, CARLOS FERNANDO");
                drawText(cs, regular, 7f, Color.BLACK, 308.0f, 295.8f, "DESREGULADO");
                drawText(cs, regular, 7f, Color.BLACK, 352.4f, 295.8f, "PMO BASICO");
                drawText(cs, regular, 7f, Color.BLACK, 395.9f, 295.8f, "03/09/2026");
                drawText(cs, regular, 7f, Color.BLACK, 468.8f, 295.8f, "5,094.40");

                drawText(cs, regular, 7f, Color.BLACK, 79.6f, 307.0f, "000171");
                drawText(cs, regular, 7f, Color.BLACK, 121.1f, 306.8f,
                        "Coagulograma basico, incluye consumo de protombina kptt, recuento de");
                drawText(cs, regular, 7f, Color.BLACK, 499.1f, 307.0f, "1");
                drawText(cs, bold, 7f, Color.BLACK, 554.8f, 307.2f, "2,175.38");
                drawText(cs, regular, 7f, Color.BLACK, 121.1f, 315.4f, "plaquetas,");
                drawText(cs, regular, 7f, blueColor, 300.1f, 328.0f, "Dem: -FUNDACION DR. DANIE");
                drawText(cs, regular, 7f, redColor, 97.1f, 340.7f, "NO CORRESPONDE FACTURAR");

                drawFooter(cs, regular, bold);
            }

            // --- PÁGINA 2 (emite resumen y Copagos ANTES en el stream para probar ordenamiento visual por Y) ---
            PDPage p2 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p2);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p2)) {
                drawText(cs, regular, 7f, Color.BLACK, 733.8f, 36.0f, "Pag 2 de 3");
                drawText(cs, bold, 11f, Color.BLACK, 336.8f, 52.3f, "Resumen de debitos para el prestador");

                // Escribir primero el resumen inferior y Copagos en el stream (Y mayor)
                drawText(cs, bold, 7f, Color.BLACK, 444.4f, 320.0f, "Debito global");
                drawText(cs, bold, 7f, Color.BLACK, 559.3f, 320.0f, "0.00");
                drawText(cs, bold, 7f, Color.BLACK, 448.7f, 343.0f, "Total Debito");
                drawText(cs, bold, 7f, Color.BLACK, 530.5f, 343.7f, "153,814.80");
                drawText(cs, bold, 7f, Color.BLACK, 263.6f, 400.0f, "Copagos descontados al prestador");
                drawText(cs, regular, 7f, Color.BLACK, 122.5f, 420.0f, "29982574");
                drawText(cs, regular, 7f, Color.BLACK, 188.0f, 420.0f, "MIRANDA, CARLA LORENA");
                drawText(cs, regular, 7f, Color.BLACK, 460.2f, 420.0f, "280101");
                drawText(cs, regular, 7f, Color.BLACK, 576.6f, 420.0f, "2,620.47");

                // Escribir después la parte superior de la página (Y menor)
                drawText(cs, bold, 7f, Color.BLACK, 78.8f, 97.4f, "Ambulatorio");
                drawTableHeader(cs, regular, bold, 109.4f);

                // Continuación item 200
                drawText(cs, bold, 7f, Color.BLACK, 87.7f, 122.6f, "200");
                drawText(cs, bold, 7f, Color.BLACK, 130.4f, 122.6f, "38527185");
                drawText(cs, bold, 7f, Color.BLACK, 165.5f, 122.9f, "/");
                drawText(cs, bold, 7f, Color.BLACK, 172.7f, 122.6f, "00");
                drawText(cs, bold, 7f, Color.BLACK, 184.7f, 122.6f, "NAVARRO, CARLOS FERNANDO");
                drawText(cs, regular, 7f, Color.BLACK, 308.0f, 122.4f, "DESREGULADO");
                drawText(cs, regular, 7f, Color.BLACK, 352.4f, 122.4f, "PMO BASICO");
                drawText(cs, regular, 7f, Color.BLACK, 395.9f, 122.4f, "03/09/2026");

                drawText(cs, regular, 7f, Color.BLACK, 79.6f, 133.7f, "188852");
                drawText(cs, regular, 7f, Color.BLACK, 121.1f, 133.4f, "Doppler Otros Organos");
                drawText(cs, regular, 7f, Color.BLACK, 499.1f, 133.7f, "1");
                drawText(cs, bold, 7f, Color.BLACK, 554.8f, 133.9f, "2,919.02");
                drawText(cs, bold, 7f, Color.BLACK, 586.4f, 133.9f, "*");
                drawText(cs, regular, 7f, blueColor, 300.1f, 154.6f, "Dem: -FUNDACION DR. DANIE");
                drawText(cs, regular, 7f, redColor, 97.1f, 167.3f, "No coincide lo facturado con convenio");
                drawText(cs, regular, 7f, Color.BLACK, 97.1f, 179.5f, "DIFERENCIA DE VALOR");

                // Práctica en $0.00 (debe ignorarse sin contaminar la práctica anterior)
                drawText(cs, regular, 7f, Color.BLACK, 79.6f, 195.0f, "999999");
                drawText(cs, regular, 7f, Color.BLACK, 121.1f, 195.0f, "Practica informativa en cero");
                drawText(cs, regular, 7f, Color.BLACK, 499.1f, 195.0f, "1");
                drawText(cs, bold, 7f, Color.BLACK, 561.0f, 195.0f, ".00");
                drawText(cs, regular, 7f, redColor, 97.1f, 210.0f, "MOTIVO QUE NO DEBE CONTAMINAR");

                // Subtotal item 200
                drawText(cs, bold, 7f, Color.BLACK, 566.8f, 225.0f, "5,094.40");

                drawFooter(cs, regular, bold);
            }

            // --- PÁGINA 3 (solo Copagos: nunca debe leerse tras el corte en página 2) ---
            PDPage p3 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p3);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p3)) {
                drawText(cs, bold, 7f, Color.BLACK, 263.6f, 97.9f, "Copagos descontados al prestador");
                drawText(cs, regular, 7f, Color.BLACK, 79.6f, 133.7f, "280101");
                drawText(cs, regular, 7f, Color.BLACK, 121.1f, 133.4f, "Copago que nunca debe importarse");
                drawText(cs, bold, 7f, Color.BLACK, 554.8f, 133.9f, "9,999.99");
                drawFooter(cs, regular, bold);
            }

            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private void drawTableHeader(PDPageContentStream cs, PDType1Font regular, PDType1Font bold, float yTop) throws IOException {
        drawText(cs, regular, 7f, Color.BLACK, 81.7f, yTop, "Item");
        drawText(cs, regular, 7f, Color.BLACK, 126.8f, yTop, "Contrato");
        drawText(cs, regular, 7f, Color.BLACK, 191.6f, yTop, "Afiliado");
        drawText(cs, regular, 7f, Color.BLACK, 312.6f, yTop, "Origen");
        drawText(cs, regular, 7f, Color.BLACK, 362.0f, yTop, "Plan Realiz.");
        drawText(cs, regular, 7f, Color.BLACK, 440.3f, yTop, "Tot.Receta");
        drawText(cs, regular, 7f, Color.BLACK, 497.4f, yTop, "Cant");
        drawText(cs, bold, 7f, Color.BLACK, 541.3f, yTop, "Se debita");
        drawText(cs, regular, 7f, Color.BLACK, 580.7f, yTop, "Iva");
    }

    private void drawFooter(PDPageContentStream cs, PDType1Font regular, PDType1Font bold) throws IOException {
        drawText(cs, bold, 7f, Color.BLACK, 139.6f, 542.4f, "GRUPO PREMEDIC S.A");
        drawText(cs, regular, 7f, Color.BLACK, 139.6f, 554.4f, "JUNIN 1596 PISO 5, 0810-222-5522");
    }

    private void drawText(PDPageContentStream cs, PDType1Font font, float fontSize,
                          Color color, float x, float yFromTop, String text) throws IOException {
        cs.beginText();
        cs.setFont(font, fontSize);
        cs.setNonStrokingColor(color);
        cs.newLineAtOffset(x, PAGE_HEIGHT - yFromTop);
        cs.showText(text);
        cs.endText();
    }
}
