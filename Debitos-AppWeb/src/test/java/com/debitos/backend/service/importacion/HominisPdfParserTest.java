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
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class HominisPdfParserTest {

    private static final String REAL_PDF_PATH = "D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\Nuevos\\782 31-1956.pdf";
    private static final float PAGE_WIDTH = 842.0f;
    private static final float PAGE_HEIGHT = 595.0f;

    private HominisPdfParser parser;

    @BeforeEach
    void setUp() {
        parser = new HominisPdfParser();
    }

    @Test
    void testSoportaPorNombreHintContenidoYRechazaOtrosFormatos() throws Exception {
        assertTrue(parser.soporta("782 31-1956.pdf", null));
        assertTrue(parser.soporta("782-31-1956.pdf", null));
        assertTrue(parser.soporta("debito_782_31-1956.pdf", null));
        assertTrue(parser.soporta("hominis_septiembre.pdf", null));
        assertTrue(parser.soporta("liquidacion_generica.pdf", null, "782"));

        // Debe rechazar archivos no-PDF aunque tengan código o hint 782
        assertFalse(parser.soporta("782 31-1956.xls", null));
        assertFalse(parser.soporta("782 31-1956.xlsx", null, "782"));
        assertFalse(parser.soporta("782 31-1956.csv", null, "782"));

        // Debe rechazar otras coberturas incluso cuando el número de factura contiene "782"
        assertFalse(parser.soporta("477 31-3782.pdf", null));
        assertFalse(parser.soporta("443 31-782.pdf", null));
        assertFalse(parser.soporta("461 30-1782.pdf", null));
        assertFalse(parser.soporta("704 31-9541.pdf", null));
        assertFalse(parser.soporta(null, null));

        // Detección por contenido PDF vía PDFBox (incluso si se renombra y el logo HOMINIS es imagen sin texto)
        byte[] pdfHominisSinPalabra = generarPdfHominisSintetico();
        assertTrue(parser.soporta("detalle_renombrado.pdf", pdfHominisSinPalabra));
        assertTrue(parser.soporta(null, pdfHominisSinPalabra));

        // Debe rechazar un PDF ajeno sin firmas de Hominis
        byte[] pdfAjeno = generarPdfTextoSimple(List.of(
                "Resumen General de Facturacion",
                "Factura 0031-00001234",
                "Detalle correspondiente a otra obra social"
        ));
        assertFalse(parser.soporta("otro_documento.pdf", pdfAjeno));
    }

    @Test
    void testFactoryResuelveHominisPdfSinColisionConExcelNiOtrasCoberturas() throws Exception {
        DebitoParserFactory factory = new DebitoParserFactory(List.of(
                new OmintPdfParser(),
                new MedicusPdfParser(),
                new MedifePdfParser(),
                new OsdePdfParser(),
                new OspiaPdfParser(),
                new PrivamedPdfParser(),
                new SwissMedicalPdfParser(),
                new HominisExcelParser(),
                parser
        ));

        byte[] pdfHominis = generarPdfHominisSintetico();

        assertInstanceOf(HominisPdfParser.class, factory.obtenerParser("782 31-1956.pdf", pdfHominis));
        assertInstanceOf(HominisPdfParser.class, factory.obtenerParser("liquidacion_renombrada.pdf", pdfHominis));
        assertInstanceOf(HominisPdfParser.class, factory.obtenerParser("archivo.pdf", null, "782"));

        // Los Excel de 782 deben seguir resolviéndose por HominisExcelParser
        assertInstanceOf(HominisExcelParser.class, factory.obtenerParser("782 31-1947.xls", null));
        assertInstanceOf(HominisExcelParser.class, factory.obtenerParser("782 31-1865.xlsx", null));

        // Otras coberturas cuyo número de factura contiene "782" no deben ser capturadas por HominisPdfParser
        assertInstanceOf(OspiaPdfParser.class, factory.obtenerParser("477 31-3782.pdf", null));
        assertInstanceOf(OsdePdfParser.class, factory.obtenerParser("443 31-782.pdf", null));
    }

    @Test
    void testParsearPdfSinteticoConDecimalesLargosSinNotaYCatalogoMotivos() throws Exception {
        byte[] pdfBytes = generarPdfHominisSintetico();

        // 1. Con nombre renombrado: extrae número de factura desde el encabezado "N° de 1956"
        DebitoDocumentoExtraidoDTO docRenombrado = parser.parsear("liquidacion_renombrada.pdf", new ByteArrayInputStream(pdfBytes));
        assertEquals("782", docRenombrado.getCodigoCoberturaDetectada());
        assertEquals("MEDICINA PREPAGA HOMINIS S.A.", docRenombrado.getNombreCoberturaDetectada());
        assertEquals("FAC", docRenombrado.getFacturaTipoDetectada());
        assertEquals("A", docRenombrado.getFacturaLetraDetectada());
        assertNull(docRenombrado.getFacturaPtoVtaDetectado());
        assertEquals(1956, docRenombrado.getFacturaNumeroDetectado());

        // 2. Con nombre estándar: extrae punto de venta 31 y número 1956
        DebitoDocumentoExtraidoDTO doc = parser.parsear("782 31-1956.pdf", new ByteArrayInputStream(pdfBytes));
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(1956, doc.getFacturaNumeroDetectado());

        // 4 ítems debitados (> 0); la fila con débito 0 debe omitirse sin contaminar las demás
        assertEquals(4, doc.getItems().size());
        assertEquals(0, new BigDecimal("57148.69").compareTo(doc.getTotalDebitadoArchivo()));

        // Ítem 1: normal con Nota y catálogo 33I
        DebitoItemExtraidoDTO it1 = doc.getItems().get(0);
        assertEquals(1, it1.getNumeroFila());
        assertEquals("ROMERO JUAN MARCELO", it1.getPaciente());
        assertEquals("2080066-00", it1.getSocio());
        assertEquals(LocalDate.of(2026, 9, 18), it1.getFecha());
        assertEquals("DJAAGUJL001", it1.getCodigo());
        assertEquals("AGUJA LARGA INTR 20 G", it1.getDescripcion());
        assertEquals(0, new BigDecimal("27.55").compareTo(it1.getFacturado()));
        assertEquals(0, new BigDecimal("27.55").compareTo(it1.getDebitado()));
        assertEquals(0, new BigDecimal("0.00").compareTo(it1.getAbonado()));
        assertEquals("33I", it1.getMotivoCodigo());
        assertEquals("Material descartable incluido en modulo o en codigo quirurgico segun normas", it1.getMotivoTexto());
        assertEquals("Se debita material descartable", it1.getObservaciones());

        // Ítem 2: 8 decimales en Débito y Reconocido + código "9" en la misma línea Y que "Importe Debitado:"
        DebitoItemExtraidoDTO it2 = doc.getItems().get(1);
        assertEquals(2, it2.getNumeroFila());
        assertEquals("CHAVEZ SONIA MARIBEL", it2.getPaciente());
        assertEquals("2211025-00", it2.getSocio());
        assertEquals(LocalDate.of(2026, 8, 12), it2.getFecha());
        assertEquals("420101", it2.getCodigo());
        assertEquals(0, new BigDecimal("28223.92").compareTo(it2.getFacturado()));
        assertEquals(0, new BigDecimal("4031.98").compareTo(it2.getDebitado()));
        assertEquals(0, new BigDecimal("24191.94").compareTo(it2.getAbonado()));
        assertEquals("9", it2.getMotivoCodigo());
        assertEquals("Diferencia en valores convenidos", it2.getMotivoTexto());
        assertEquals("Se ajusta valor segun codigo autorizado.", it2.getObservaciones());

        // Ítem 3: sin línea Nota (observaciones null, motivoTexto resuelto por catálogo 104)
        DebitoItemExtraidoDTO it3 = doc.getItems().get(2);
        assertEquals(3, it3.getNumeroFila());
        assertEquals("PUCHETA SOFIA BELEN", it3.getPaciente());
        assertEquals("0856193-03", it3.getSocio());
        assertEquals("180112", it3.getCodigo());
        assertEquals(0, new BigDecimal("28897.23").compareTo(it3.getDebitado()));
        assertEquals("104", it3.getMotivoCodigo());
        assertEquals("Error de facturacion, Prestacion repetida", it3.getMotivoTexto());
        assertNull(it3.getObservaciones());

        // Ítem 4: código no catalogado -> fallback "Motivo Z99" y su propia Nota preservada
        DebitoItemExtraidoDTO it4 = doc.getItems().get(3);
        assertEquals(4, it4.getNumeroFila());
        assertEquals("GARCIA LUIS ALBERTO", it4.getPaciente());
        assertEquals("Z99", it4.getMotivoCodigo());
        assertEquals("Motivo Z99", it4.getMotivoTexto());
        assertEquals("Motivo extraordinario", it4.getObservaciones());
    }

    @Test
    void testParsearArchivoReal782_31_1956() throws Exception {
        File file = new File(REAL_PDF_PATH);
        if (!file.exists()) {
            return;
        }

        byte[] bytes = Files.readAllBytes(file.toPath());
        assertTrue(parser.soporta(file.getName(), bytes));
        assertTrue(parser.soporta("detalle_renombrado.pdf", bytes));

        DebitoDocumentoExtraidoDTO doc;
        try (FileInputStream fis = new FileInputStream(file)) {
            doc = parser.parsear(file.getName(), fis);
        }

        assertNotNull(doc);
        assertEquals("782", doc.getCodigoCoberturaDetectada());
        assertEquals("MEDICINA PREPAGA HOMINIS S.A.", doc.getNombreCoberturaDetectada());
        assertEquals("FAC", doc.getFacturaTipoDetectada());
        assertEquals("A", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(1956, doc.getFacturaNumeroDetectado());

        assertEquals(2349, doc.getItems().size(), "Deben extraerse exactamente las 2.349 prestaciones debitadas");
        assertEquals(0, new BigDecimal("34155756.79").compareTo(doc.getTotalDebitadoArchivo()),
                "El total debitado debe coincidir exactamente con el resumen de página 148 redondeado a 2 decimales");

        BigDecimal sumaItems = BigDecimal.ZERO;
        for (DebitoItemExtraidoDTO item : doc.getItems()) {
            assertNotNull(item.getPaciente(), "Paciente faltante en fila " + item.getNumeroFila());
            assertNotNull(item.getSocio(), "Socio faltante en fila " + item.getNumeroFila());
            assertNotNull(item.getFecha(), "Fecha faltante en fila " + item.getNumeroFila());
            assertNotNull(item.getCodigo(), "Código faltante en fila " + item.getNumeroFila());
            assertNotNull(item.getDebitado());
            assertTrue(item.getDebitado().compareTo(BigDecimal.ZERO) > 0);
            assertNotNull(item.getMotivoCodigo(), "Motivo código faltante en fila " + item.getNumeroFila());
            assertNotNull(item.getMotivoTexto(), "Motivo texto faltante en fila " + item.getNumeroFila());
            assertFalse(item.getMotivoTexto().startsWith("Motivo "),
                    "El motivo " + item.getMotivoCodigo() + " debió enriquecerse desde el catálogo de página 148");
            sumaItems = sumaItems.add(item.getDebitado());
        }
        assertEquals(0, doc.getTotalDebitadoArchivo().compareTo(sumaItems));

        // Verificar fila 1
        DebitoItemExtraidoDTO primero = doc.getItems().get(0);
        assertEquals("ROMERO JUAN MARCELO", primero.getPaciente());
        assertEquals("2080066-00", primero.getSocio());
        assertEquals(LocalDate.of(2026, 9, 18), primero.getFecha());
        assertEquals("DJAAGUJL001", primero.getCodigo());
        assertEquals(0, new BigDecimal("27.55").compareTo(primero.getDebitado()));
        assertEquals("33I", primero.getMotivoCodigo());
        assertNotNull(primero.getObservaciones());

        // Verificar caso borde real 1: fila con 8 decimales (pág. 29 - CHAVEZ SONIA MARIBEL)
        DebitoItemExtraidoDTO chavez = doc.getItems().stream()
                .filter(i -> "CHAVEZ SONIA MARIBEL".equals(i.getPaciente()) && "420101".equals(i.getCodigo()))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Debe existir el débito de CHAVEZ SONIA MARIBEL (420101)"));
        assertEquals(0, new BigDecimal("28223.92").compareTo(chavez.getFacturado()));
        assertEquals(0, new BigDecimal("4031.98").compareTo(chavez.getDebitado()));
        assertEquals(0, new BigDecimal("24191.94").compareTo(chavez.getAbonado()));
        assertEquals("9", chavez.getMotivoCodigo());
        assertEquals("Diferencia en valores convenidos", chavez.getMotivoTexto());

        // Verificar caso borde real 2: fila sin línea Nota (pág. 27 - PUCHETA SOFIA BELEN 180112)
        DebitoItemExtraidoDTO pucheta = doc.getItems().stream()
                .filter(i -> "PUCHETA SOFIA BELEN".equals(i.getPaciente()) && "180112".equals(i.getCodigo()))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Debe existir el débito de PUCHETA SOFIA BELEN (180112)"));
        assertEquals(0, new BigDecimal("28897.23").compareTo(pucheta.getDebitado()));
        assertEquals("104", pucheta.getMotivoCodigo());
        assertNull(pucheta.getObservaciones());
    }

    // =========================================================================
    // HELPERS PARA GENERACIÓN DE PDFs SINTÉTICOS CON COORDENADAS HOMINIS
    // =========================================================================

    private static byte[] generarPdfHominisSintetico() throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

            // Página 1: detalle con 5 filas (incluyendo 8 decimales, fila sin Nota y fila con Débito = 0)
            PDPage page1 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(page1);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page1)) {
                drawLeft(cs, bold, 12, 335.4f, 84.8f, "DETALLE DE LIQUIDACION");
                drawLeft(cs, bold, 9, 23.0f, 99.5f, "Prestador:");
                drawLeft(cs, regular, 9, 90.0f, 99.5f, "CLINICA MODELO DE MORON");
                drawLeft(cs, bold, 9, 24.0f, 113.5f, "Proveedor:");
                drawLeft(cs, regular, 9, 87.0f, 113.5f, "1865");
                drawLeft(cs, bold, 9, 157.0f, 113.5f, "CUIT:");
                drawLeft(cs, regular, 9, 198.0f, 113.5f, "30545849212");
                drawLeft(cs, bold, 9, 286.0f, 113.5f, "N de");
                drawLeft(cs, regular, 9, 359.0f, 113.5f, "1956");
                drawLeft(cs, bold, 9, 420.0f, 113.5f, "N de Liquidacion:");
                drawLeft(cs, regular, 9, 512.0f, 113.5f, "126279");
                drawLeft(cs, bold, 9, 575.0f, 113.5f, "Fecha de Liquidacion:");
                drawLeft(cs, regular, 9, 692.0f, 113.5f, "2026-09-30");

                // Encabezado tabular en 2 alturas Y como en JasperReports
                drawLeft(cs, bold, 8, 172.3f, 148.3f, "N de Afiliado");
                drawLeft(cs, bold, 8, 686.9f, 148.3f, "Motivo Debito");
                drawLeft(cs, bold, 8, 60.2f, 154.0f, "Apellido y nombre");
                drawLeft(cs, bold, 8, 252.1f, 154.0f, "Fecha");
                drawLeft(cs, bold, 8, 307.9f, 154.0f, "Cod. Prest.");
                drawLeft(cs, bold, 8, 393.2f, 154.0f, "Prestacion");
                drawLeft(cs, bold, 8, 530.3f, 154.0f, "Cant.");
                drawLeft(cs, bold, 8, 568.5f, 154.0f, "Facturado");
                drawLeft(cs, bold, 8, 638.4f, 154.0f, "Debito");
                drawLeft(cs, bold, 8, 760.1f, 154.0f, "Reconocido");

                // Fila 1
                drawDataRow(cs, regular, 180.4f, "ROMERO JUAN MARCELO", "2080066-00", "2026-09-18",
                        "DJAAGUJL001", "AGUJA LARGA INTR 20 G", "1", "27.55", "27.55", "33I", "0");
                drawLeft(cs, regular, 8, 35.0f, 190.4f, "Nota:  Se debita material descartable");

                // Fila 2 (8 decimales en Débito y Reconocido)
                drawDataRow(cs, regular, 206.4f, "CHAVEZ SONIA MARIBEL", "2211025-00", "2026-08-12",
                        "420101", "CONSULTA MEDICA EN", "1", "28223.92", "4031.98292391", "9", "24191.937076");
                drawLeft(cs, regular, 8, 35.0f, 216.4f, "Nota:  Se ajusta valor segun codigo autorizado.");

                // Fila 3 (sin Nota)
                drawDataRow(cs, regular, 232.4f, "PUCHETA SOFIA BELEN", "0856193-03", "2026-09-01",
                        "180112", "ECOGRAFIA COMPLETA DE ABDOMEN", "1", "28897.23", "28897.23", "104", "0");

                // Fila 4 (sin débito -> debe omitirse junto con su Nota)
                drawDataRow(cs, regular, 258.4f, "APROBADO TEST", "1111111-00", "2026-09-02",
                        "420101", "CONSULTA MEDICA EN", "1", "10000", "0", "0", "10000");
                drawLeft(cs, regular, 8, 35.0f, 268.4f, "Nota:  Sin debito");

                // Fila 5 (código no catalogado)
                drawDataRow(cs, regular, 284.4f, "GARCIA LUIS ALBERTO", "2022136-00", "2026-08-28",
                        "420101", "CONSULTA MEDICA EN", "1", "24191.93", "24191.93", "Z99", "0");
                drawLeft(cs, regular, 8, 35.0f, 294.4f, "Nota:  Motivo extraordinario");

                // Pie de página
                drawLeft(cs, regular, 8, 24.0f, 555.3f, "Fecha emision");
                drawLeft(cs, regular, 8, 110.0f, 555.3f, "04/12/26 17:28");
                drawLeft(cs, regular, 8, 600.0f, 555.3f, "Pagina: 1");
            }

            // Página 2: resumen y tabla MOTIVO DEBITO (con código 9 en la misma Y que Importe Debitado:)
            PDPage page2 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(page2);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page2)) {
                drawLeft(cs, bold, 9, 23.0f, 29.5f, "Prestador:");
                drawLeft(cs, regular, 9, 90.0f, 29.5f, "CLINICA MODELO DE MORON");
                drawLeft(cs, bold, 9, 29.0f, 87.5f, "Observaciones al prestador:");
                drawLeft(cs, bold, 8, 39.0f, 133.0f, "MOTIVO DEBITO");
                drawLeft(cs, bold, 8, 46.2f, 147.1f, "Codigo");
                drawLeft(cs, bold, 8, 87.0f, 147.1f, "Descripcion");
                drawLeft(cs, bold, 8, 543.9f, 147.1f, "Exento");
                drawLeft(cs, bold, 8, 645.3f, 147.1f, "Gravado");
                drawLeft(cs, bold, 8, 760.4f, 147.1f, "Total");

                drawLeft(cs, regular, 8, 46.0f, 160.0f, "33I");
                drawLeft(cs, regular, 8, 87.0f, 160.0f, "Material descartable incluido en modulo o en codigo quirurgico segun normas");

                drawLeft(cs, bold, 8, 406.0f, 167.3f, "Importe Facturado:");
                drawRight(cs, regular, 8, 821.0f, 167.3f, "91340.63");

                // Misma coordenada Y para código 9 y fila Importe Debitado: (caso real de pág. 148)
                drawLeft(cs, regular, 8, 46.0f, 186.0f, "9");
                drawLeft(cs, regular, 8, 87.0f, 186.0f, "Diferencia en valores convenidos");
                drawLeft(cs, bold, 8, 406.0f, 186.0f, "Importe Debitado:");
                drawRight(cs, regular, 8, 609.0f, 186.0f, "57148.69292391");
                drawRight(cs, regular, 8, 714.0f, 186.0f, "0");
                drawRight(cs, regular, 8, 821.0f, 186.0f, "57148.69292391");

                drawLeft(cs, regular, 8, 46.0f, 199.0f, "104");
                drawLeft(cs, regular, 8, 87.0f, 199.0f, "Error de facturacion, Prestacion repetida");

                drawLeft(cs, regular, 8, 46.0f, 212.0f, "0");
            }

            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private static void drawDataRow(PDPageContentStream cs, PDType1Font font, float topY,
                                    String paciente, String afiliado, String fecha, String codPrest,
                                    String prestacion, String cant, String facturado, String debito,
                                    String motivo, String reconocido) throws IOException {
        drawLeft(cs, font, 8, 21.0f, topY, paciente);
        drawLeft(cs, font, 8, 169.0f, topY, afiliado);
        drawLeft(cs, font, 8, 241.5f, topY, fecha);
        drawLeft(cs, font, 8, 294.0f, topY, codPrest);
        drawLeft(cs, font, 8, 363.0f, topY, prestacion);
        drawRight(cs, font, 8, 557.0f, topY, cant);
        drawRight(cs, font, 8, 622.0f, topY, facturado);
        drawRight(cs, font, 8, 686.0f, topY, debito);
        drawLeft(cs, font, 8, 712.0f, topY, motivo);
        drawRight(cs, font, 8, 814.0f, topY, reconocido);
    }

    private static void drawLeft(PDPageContentStream cs, PDType1Font font, float fontSize,
                                 float x, float topY, String text) throws IOException {
        cs.beginText();
        cs.setFont(font, fontSize);
        cs.newLineAtOffset(x, PAGE_HEIGHT - topY);
        cs.showText(text);
        cs.endText();
    }

    private static void drawRight(PDPageContentStream cs, PDType1Font font, float fontSize,
                                  float endX, float topY, String text) throws IOException {
        float width = (font.getStringWidth(text) / 1000.0f) * fontSize;
        drawLeft(cs, font, fontSize, endX - width, topY, text);
    }

    private static byte[] generarPdfTextoSimple(List<String> lines) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                float y = 780.0f;
                for (String line : lines) {
                    cs.beginText();
                    cs.setFont(font, 10);
                    cs.newLineAtOffset(40, y);
                    cs.showText(line);
                    cs.endText();
                    y -= 16.0f;
                }
            }
            doc.save(baos);
            return baos.toByteArray();
        }
    }
}
