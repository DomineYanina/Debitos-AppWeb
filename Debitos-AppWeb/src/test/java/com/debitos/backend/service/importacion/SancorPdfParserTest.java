package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.util.Matrix;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;

import java.awt.Color;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SancorPdfParserTest {

    private static final float[] COL_X = new float[]{
            20f, 100f, 210f, 240f, 299f, 356f, 401f, 480f, 538f, 598f,
            658f, 720f, 766f, 806f, 846f, 894f, 942f, 988f
    };

    private final SancorPdfParser parser = new SancorPdfParser();

    @Test
    void testSoportaNombreHintYContenido() throws Exception {
        byte[] sancorPdf = crearPdfSinteticoSancor(true);
        byte[] pdfGenerico = crearPdfGenerico("OTRA OBRA SOCIAL - RESUMEN DE CUENTA");

        // Detección por nombre
        assertTrue(parser.soporta("405 30-4484.pdf", pdfGenerico));
        assertTrue(parser.soporta("sancor_debitos_2026.pdf", pdfGenerico));

        // Detección por hint de cobertura
        assertTrue(parser.soporta("planilla.pdf", pdfGenerico, "405"));
        assertTrue(parser.soporta(null, pdfGenerico, "405"));

        // Detección por contenido cuando el archivo fue renombrado
        assertTrue(parser.soporta("archivo_renombrado.pdf", sancorPdf));
        assertTrue(parser.soporta(null, sancorPdf));

        // Rechazo de archivos no PDF (Excel queda para SancorExcelParser)
        assertFalse(parser.soporta("405 30-4484.xlsx", sancorPdf));
        assertFalse(parser.soporta("405 31-3799.xls", sancorPdf));

        // Prevención de falsos positivos con otras coberturas
        assertFalse(parser.soporta("443 31-405.pdf", pdfGenerico));
        assertFalse(parser.soporta("704 30-405.pdf", pdfGenerico));
        assertFalse(parser.soporta("401 30-1234.pdf", pdfGenerico));
        assertFalse(parser.soporta("desconocido.pdf", pdfGenerico));
    }

    @Test
    void testDebitoParserFactorySeleccionaSancorPdfParserSinColisiones() throws Exception {
        byte[] sancorPdf = crearPdfSinteticoSancor(true);
        byte[] osdePdf = crearPdfGenerico("OSDE - DETALLE DE DEBITOS");

        DebitoParserFactory factory = new DebitoParserFactory(List.of(
                new SancorPdfParser(),
                new SancorExcelParser(),
                new PrivamedPdfParser(),
                new OsdePdfParser()
        ));

        DebitoFileParser pPdf = factory.obtenerParser("405 30-4484.pdf", sancorPdf);
        assertInstanceOf(SancorPdfParser.class, pPdf);

        DebitoFileParser pPdfRenombrado = factory.obtenerParser("planilla_sancor_sin_codigo.pdf", sancorPdf);
        assertInstanceOf(SancorPdfParser.class, pPdfRenombrado);

        DebitoFileParser pExcel = factory.obtenerParser("405 31-3799.xlsx", new byte[]{0x50, 0x4B, 0x03, 0x04});
        assertInstanceOf(SancorExcelParser.class, pExcel);

        DebitoFileParser pOsde = factory.obtenerParser("443 31-405.pdf", osdePdf);
        assertInstanceOf(OsdePdfParser.class, pOsde);
    }

    @Test
    void testParseoSinteticoMultipaginaConRotacionCebraYMontosMixtos() throws Exception {
        byte[] pdfBytes = crearPdfSinteticoSancor(true);

        DebitoDocumentoExtraidoDTO doc = parser.parsear("405 30-4484.pdf", new ByteArrayInputStream(pdfBytes));

        assertEquals("405", doc.getCodigoCoberturaDetectada());
        assertEquals("ASOCIACION MUTUAL SANCOR SALUD", doc.getNombreCoberturaDetectada());
        assertEquals("FAC", doc.getFacturaTipoDetectada());
        assertEquals("B", doc.getFacturaLetraDetectada());
        assertEquals(30, doc.getFacturaPtoVtaDetectado());
        assertEquals(4484, doc.getFacturaNumeroDetectado());
        assertEquals(3, doc.getItems().size());
        assertEquals(0, new BigDecimal("5439049.52").compareTo(doc.getTotalDebitadoArchivo()));

        // Ítem 1: fila blanca, importe US partido en 2 líneas, prestador "-", observaciones multilínea
        DebitoItemExtraidoDTO i1 = doc.getItems().get(0);
        assertEquals(1, i1.getNumeroFila());
        assertEquals("CL. MODELO DE MORON", i1.getMedico());
        assertEquals("384133/0", i1.getSocio());
        assertEquals("HERRERA, NORMA GRACIELA", i1.getPaciente());
        assertEquals(LocalDate.of(2026, 9, 15), i1.getFecha());
        assertEquals("00059889 - ME", i1.getCodigo());
        assertNull(i1.getCodigoPrestador());
        assertEquals("PIPERACILINA TAZOBACTAM 4.5 g", i1.getDescripcion());
        assertEquals(0, new BigDecimal("133721.58").compareTo(i1.getFacturado()));
        assertEquals(0, new BigDecimal("133721.58").compareTo(i1.getDebitado()));
        assertEquals(0, BigDecimal.ZERO.compareTo(i1.getAbonado()));
        assertEquals("81424", i1.getMotivoCodigo());
        assertEquals("DEBITAMOS SEGUN AUDITORIA MEDICA", i1.getMotivoTexto());
        assertEquals("se indica comenzar luego de estudio realizado el dia 17/09", i1.getObservaciones());

        // Ítem 2: fila gris cebra, montos mixtos US/AR partidos en 2 líneas, altura expandida, codPrestador real
        DebitoItemExtraidoDTO i2 = doc.getItems().get(1);
        assertEquals(2, i2.getNumeroFila());
        assertEquals("MURAL, MIGUEL", i2.getMedico());
        assertEquals("2071426/0", i2.getSocio());
        assertEquals("BUCCOLINI, MATIAS", i2.getPaciente());
        assertEquals(LocalDate.of(2026, 9, 11), i2.getFecha());
        assertEquals("010211 - NM", i2.getCodigo());
        assertEquals("019901 - NM", i2.getCodigoPrestador());
        assertEquals(0, new BigDecimal("10610641.40").compareTo(i2.getFacturado()));
        assertEquals(0, new BigDecimal("5305320.70").compareTo(i2.getDebitado()));
        assertEquals(0, new BigDecimal("5305320.70").compareTo(i2.getAbonado()));
        assertEquals("81424", i2.getMotivoCodigo());
        assertEquals("Debitamos segun auditoria medica", i2.getMotivoTexto());
        assertEquals("se reconoce MOD.NEUROQUIRURGICO x 1 y no x2", i2.getObservaciones());

        // Ítem 3: página 2, débito parcial pequeño, "OBSERVACIONES: -" normalizado a null, sección INDICADOS vacía ignorada
        DebitoItemExtraidoDTO i3 = doc.getItems().get(2);
        assertEquals(3, i3.getNumeroFila());
        assertEquals("ROSSINI, GUILLERMO JULIAN", i3.getMedico());
        assertEquals("2112716/0", i3.getSocio());
        assertEquals("GUERRIERI, MARTIN", i3.getPaciente());
        assertEquals(LocalDate.of(2026, 10, 22), i3.getFecha());
        assertEquals("080602 - NM", i3.getCodigo());
        assertNull(i3.getCodigoPrestador());
        assertEquals(0, new BigDecimal("303360.22").compareTo(i3.getFacturado()));
        assertEquals(0, new BigDecimal("7.24").compareTo(i3.getDebitado()));
        assertEquals(0, new BigDecimal("303352.98").compareTo(i3.getAbonado()));
        assertEquals("80315", i3.getMotivoCodigo());
        assertNull(i3.getObservaciones());
    }

    @Test
    void testParseoFallbackSinGrillaVectorial() throws Exception {
        byte[] pdfSinLineas = crearPdfSinteticoSancor(false);

        DebitoDocumentoExtraidoDTO doc = parser.parsear("405 30-4484.pdf", new ByteArrayInputStream(pdfSinLineas));

        assertEquals(3, doc.getItems().size());
        assertEquals(0, new BigDecimal("5439049.52").compareTo(doc.getTotalDebitadoArchivo()));
        assertEquals("384133/0", doc.getItems().get(0).getSocio());
        assertEquals("019901 - NM", doc.getItems().get(1).getCodigoPrestador());
        assertEquals(0, new BigDecimal("7.24").compareTo(doc.getItems().get(2).getDebitado()));
    }

    @Test
    void testParseoArchivoReal405_30_4484() throws Exception {
        Path pdfPath = Path.of("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\Nuevos\\405 30-4484.pdf");
        Assumptions.assumeTrue(Files.exists(pdfPath), "Archivo real 405 30-4484.pdf no disponible en este entorno");

        byte[] bytes = Files.readAllBytes(pdfPath);
        assertTrue(parser.soporta(pdfPath.getFileName().toString(), bytes));

        DebitoDocumentoExtraidoDTO doc = parser.parsear(pdfPath.getFileName().toString(), new ByteArrayInputStream(bytes));

        assertEquals("405", doc.getCodigoCoberturaDetectada());
        assertEquals("ASOCIACION MUTUAL SANCOR SALUD", doc.getNombreCoberturaDetectada());
        assertEquals("FAC", doc.getFacturaTipoDetectada());
        assertEquals("B", doc.getFacturaLetraDetectada());
        assertEquals(30, doc.getFacturaPtoVtaDetectado());
        assertEquals(4484, doc.getFacturaNumeroDetectado());
        assertEquals(104, doc.getItems().size());
        assertEquals(0, new BigDecimal("34611061.97").compareTo(doc.getTotalDebitadoArchivo()));

        BigDecimal sumFact = BigDecimal.ZERO;
        BigDecimal sumDeb = BigDecimal.ZERO;
        BigDecimal sumAbon = BigDecimal.ZERO;
        for (DebitoItemExtraidoDTO item : doc.getItems()) {
            assertNotNull(item.getFecha(), "Fecha nula en fila " + item.getNumeroFila());
            assertNotNull(item.getCodigo(), "Código nulo en fila " + item.getNumeroFila());
            assertNotNull(item.getPaciente(), "Paciente nulo en fila " + item.getNumeroFila());
            assertNotNull(item.getMotivoCodigo(), "Motivo código nulo en fila " + item.getNumeroFila());
            assertNotEquals("-", item.getCodigoPrestador(), "Guion sin normalizar en codigoPrestador fila " + item.getNumeroFila());
            assertNotEquals("-", item.getObservaciones(), "Guion sin normalizar en observaciones fila " + item.getNumeroFila());

            BigDecimal diff = item.getFacturado().subtract(item.getDebitado()).subtract(item.getAbonado()).abs();
            assertTrue(diff.compareTo(new BigDecimal("0.01")) <= 0,
                    "Descuadre aritmético en fila " + item.getNumeroFila() + ": F=" + item.getFacturado()
                            + " D=" + item.getDebitado() + " A=" + item.getAbonado());

            sumFact = sumFact.add(item.getFacturado());
            sumDeb = sumDeb.add(item.getDebitado());
            sumAbon = sumAbon.add(item.getAbonado());
        }

        assertEquals(0, new BigDecimal("58384820.18").compareTo(sumFact));
        assertEquals(0, new BigDecimal("34611061.97").compareTo(sumDeb));
        assertEquals(0, new BigDecimal("23773758.21").compareTo(sumAbon));

        // Validar casos borde críticos de 405 30-4484.pdf
        DebitoItemExtraidoDTO first = doc.getItems().get(0);
        assertEquals("HERRERA, NORMA GRACIELA", first.getPaciente());
        assertEquals("00059889 - ME", first.getCodigo());
        assertNull(first.getCodigoPrestador());
        assertEquals(0, new BigDecimal("133721.58").compareTo(first.getDebitado()));

        // Pág. 16: ítem #102 tenía "$2,150,052.67" fragmentado fuera de orden X por PDFBox
        DebitoItemExtraidoDTO item102 = doc.getItems().get(101);
        assertEquals("BUCCOLINI, MATIAS", item102.getPaciente());
        assertEquals("010212 - NM", item102.getCodigo());
        assertEquals(0, new BigDecimal("2150052.67").compareTo(item102.getDebitado()));

        // Pág. 16: ítem #103 con importes > $10M y mezcla US/AR
        DebitoItemExtraidoDTO item103 = doc.getItems().get(102);
        assertEquals("010211 - NM", item103.getCodigo());
        assertEquals("019901 - NM", item103.getCodigoPrestador());
        assertEquals(0, new BigDecimal("10610641.40").compareTo(item103.getFacturado()));
        assertEquals(0, new BigDecimal("5305320.70").compareTo(item103.getDebitado()));
        assertEquals(0, new BigDecimal("5305320.70").compareTo(item103.getAbonado()));

        // Pág. 16: ítem #104 con OBSERVACIONES: -
        DebitoItemExtraidoDTO item104 = doc.getItems().get(103);
        assertEquals("GUERRIERI, MARTIN", item104.getPaciente());
        assertEquals(0, new BigDecimal("7.24").compareTo(item104.getDebitado()));
        assertNull(item104.getObservaciones());
    }

    @Test
    void testParseoArchivoReal405_31_3799() throws Exception {
        Path pdfPath = Path.of("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\Nuevos\\405 31-3799.pdf");
        Assumptions.assumeTrue(Files.exists(pdfPath), "Archivo real 405 31-3799.pdf no disponible en este entorno");

        byte[] bytes = Files.readAllBytes(pdfPath);
        assertTrue(parser.soporta(pdfPath.getFileName().toString(), bytes));

        DebitoDocumentoExtraidoDTO doc = parser.parsear(pdfPath.getFileName().toString(), new ByteArrayInputStream(bytes));

        assertEquals("405", doc.getCodigoCoberturaDetectada());
        assertEquals("FAC", doc.getFacturaTipoDetectada());
        assertEquals("B", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(3799, doc.getFacturaNumeroDetectado());
        assertEquals(1322, doc.getItems().size());
        assertEquals(0, new BigDecimal("7834982.17").compareTo(doc.getTotalDebitadoArchivo()));

        for (DebitoItemExtraidoDTO item : doc.getItems()) {
            assertNotNull(item.getFecha(), "Fecha nula en fila " + item.getNumeroFila());
            assertNotNull(item.getCodigo(), "Código nulo en fila " + item.getNumeroFila());
            BigDecimal diff = item.getFacturado().subtract(item.getDebitado()).subtract(item.getAbonado()).abs();
            assertTrue(diff.compareTo(new BigDecimal("0.01")) <= 0,
                    "Descuadre aritmético en fila " + item.getNumeroFila());
        }
    }

    // ---------- Helpers para generar PDFs sintéticos en memoria ----------

    private static byte[] crearPdfGenerico(String texto) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(font, 10);
                cs.newLineAtOffset(50, 750);
                cs.showText(texto);
                cs.endText();
            }
            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private static byte[] crearPdfSinteticoSancor(boolean withVectorGrid) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

            // --- Página 1: cabecera + cursograma vacío + encabezado + 2 ítems (blanco y gris) ---
            PDPage p1 = new PDPage(new PDRectangle(612f, 1008f));
            p1.setRotation(90);
            doc.addPage(p1);

            try (PDPageContentStream cs = new PDPageContentStream(doc, p1)) {
                drawVisualText(cs, font, 10, 260, 40, "PLANILLA DE DEBITO PRESENTACION NRO. 9400729");
                drawVisualText(cs, font, 8, 260, 56, "30168 - INSTITUTOS MEDICOS S A");
                drawVisualText(cs, font, 8, 260, 72, "FACTURA NRO. : B00030-00004484");
                drawVisualText(cs, font, 8, 260, 88, "TOTAL DEBITOS: $5.439.049,52");
                drawVisualText(cs, font, 8, 20, 120, "DEBITOS A NIVEL DE CURSOGRAMA");
                drawVisualText(cs, font, 8, 20, 165, "DEBITOS PRESTACIONES");

                // Banda encabezado: y = 180..210
                drawHeaderBand(cs, font, 180f, 210f, withVectorGrid);

                // Ítem 1 (fila impar blanca, bordes dibujados celda por celda sin rectángulo de fondo)
                drawItemPair(cs, font, 210f, 240f, 270f, false, withVectorGrid,
                        "30168", "CL. MODELO DE MORON", "384133/0",
                        new String[]{"HERRERA, NORMA", "GRACIELA"}, "15/09/2026",
                        "00059889 - ME", "-",
                        new String[]{"PIPERACILINA", "TAZOBACTAM 4.5 g"},
                        new String[]{"$133,721.5", "8"}, new String[]{"$133,721.5", "8"}, new String[]{"$0,00"},
                        "81424", "DEBITAMOS SEGUN AUDITORIA MEDICA",
                        new String[]{"OBSERVACIONES: se indica comenzar luego de", "estudio realizado el dia 17/09"});

                // Ítem 2 (fila par gris cebra con altura expandida en observaciones)
                drawItemPair(cs, font, 270f, 300f, 355f, true, withVectorGrid,
                        "732224", "MURAL, MIGUEL", "2071426/0",
                        new String[]{"BUCCOLINI, MATIAS"}, "11/09/2026",
                        "010211 - NM", "019901 - NM",
                        new String[]{"MODULO DE", "NEUROCIRUGIA A1"},
                        new String[]{"$10,610,64", "1.40"}, new String[]{"$5,305,320.", "70"}, new String[]{"$5.305.320", ",70"},
                        "81424", "Debitamos segun auditoria medica",
                        new String[]{"OBSERVACIONES: se reconoce MOD.NEUROQUIRURGICO", "x 1 y no x2"});
            }

            // --- Página 2: encabezado + 1 ítem + sección DEBITOS INDICADOS vacía ---
            PDPage p2 = new PDPage(new PDRectangle(612f, 1008f));
            p2.setRotation(90);
            doc.addPage(p2);

            try (PDPageContentStream cs = new PDPageContentStream(doc, p2)) {
                drawHeaderBand(cs, font, 30f, 60f, withVectorGrid);
                drawItemPair(cs, font, 60f, 90f, 120f, false, withVectorGrid,
                        "633633", "ROSSINI, GUILLERMO JULIAN", "2112716/0",
                        new String[]{"GUERRIERI, MARTIN"}, "22/10/2026",
                        "080602 - NM", "-",
                        new String[]{"ANOPLASTIA", "POR ESTENOSIS"},
                        new String[]{"$303,360.22"}, new String[]{"$7.24"}, new String[]{"$303.352,98"},
                        "80315", "DEBITAMOS- DIFERENCIA CON EL FACTURADO",
                        new String[]{"OBSERVACIONES: -"});

                if (withVectorGrid) {
                    drawVisualLine(cs, 20f, 150f, 988f, 150f);
                    drawVisualLine(cs, 20f, 180f, 988f, 180f);
                }
                drawVisualText(cs, font, 8, 24, 165, "DEBITOS INDICADOS");
                drawVisualText(cs, font, 8, 24, 195, "TOTAL DEBITO INDICADO $0,00");
            }

            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private static void drawHeaderBand(PDPageContentStream cs, PDType1Font font, float y1, float y2, boolean withGrid) throws IOException {
        if (withGrid) {
            drawCellRowLines(cs, y1, y2, COL_X);
        }
        drawVisualText(cs, font, 7, COL_X[0] + 4, y1 + 18, "Nro. AC");
        drawVisualText(cs, font, 7, COL_X[1] + 4, y1 + 18, "Nombre Medico");
        drawVisualText(cs, font, 7, COL_X[4] + 4, y1 + 18, "Nro.");
        drawVisualText(cs, font, 7, COL_X[6] + 4, y1 + 18, "Nombre");
        drawVisualText(cs, font, 7, COL_X[7] + 4, y1 + 18, "Fecha");
        drawVisualText(cs, font, 7, COL_X[8] + 4, y1 + 18, "Sancor");
        drawVisualText(cs, font, 7, COL_X[9] + 4, y1 + 18, "Prestador");
        drawVisualText(cs, font, 7, COL_X[14] + 4, y1 + 18, "Facturado");
        drawVisualText(cs, font, 7, COL_X[15] + 4, y1 + 18, "Debitado");
        drawVisualText(cs, font, 7, COL_X[16] + 4, y1 + 18, "Abonado");
    }

    private static void drawItemPair(
            PDPageContentStream cs,
            PDType1Font font,
            float ty1,
            float ty2,
            float by2,
            boolean grayZebra,
            boolean withGrid,
            String nroAc,
            String medico,
            String socio,
            String[] pacienteLines,
            String fecha,
            String codSancor,
            String codPrest,
            String[] descLines,
            String[] factLines,
            String[] debLines,
            String[] abonLines,
            String motCod,
            String motDesc,
            String[] obsLines) throws IOException {

        if (withGrid) {
            if (grayZebra) {
                cs.saveGraphicsState();
                cs.setNonStrokingColor(new Color(238, 238, 238));
                // Visual rect [20..988] x [ty1..by2] -> user-space rect [x=ty1..by2, y=20..988]
                cs.addRect(ty1, 20f, by2 - ty1, 968f);
                cs.fill();
                cs.restoreGraphicsState();
            }
            drawCellRowLines(cs, ty1, ty2, COL_X);
            drawCellRowLines(cs, ty2, by2, new float[]{COL_X[0], COL_X[1], COL_X[2], COL_X[6], COL_X[17]});
        }

        drawVisualText(cs, font, 6.5f, COL_X[0] + 4, ty1 + 16, nroAc);
        drawVisualText(cs, font, 6.5f, COL_X[1] + 4, ty1 + 16, medico);
        drawVisualText(cs, font, 6.5f, COL_X[4] + 4, ty1 + 16, socio);
        drawMultilineCell(cs, font, 6.0f, COL_X[6] + 3, ty1 + 13, 9f, pacienteLines);
        drawVisualText(cs, font, 6.5f, COL_X[7] + 4, ty1 + 16, fecha);
        drawVisualText(cs, font, 6.5f, COL_X[8] + 4, ty1 + 16, codSancor);
        drawVisualText(cs, font, 6.5f, COL_X[9] + 4, ty1 + 16, codPrest);
        drawMultilineCell(cs, font, 5.2f, COL_X[10] + 3, ty1 + 13, 9f, descLines);

        drawMultilineCell(cs, font, 6.5f, COL_X[14] + 3, ty1 + 13, 9f, factLines);
        drawMultilineCell(cs, font, 6.5f, COL_X[15] + 3, ty1 + 13, 9f, debLines);
        drawMultilineCell(cs, font, 6.5f, COL_X[16] + 3, ty1 + 13, 9f, abonLines);

        drawVisualText(cs, font, 6.5f, COL_X[0] + 4, ty2 + 16, "Motivo Debito");
        drawVisualText(cs, font, 6.5f, COL_X[1] + 4, ty2 + 16, motCod);
        drawVisualText(cs, font, 6.5f, COL_X[2] + 4, ty2 + 16, motDesc);
        drawMultilineCell(cs, font, 6.5f, COL_X[6] + 4, ty2 + 14, 10f, obsLines);
    }

    private static void drawMultilineCell(
            PDPageContentStream cs,
            PDType1Font font,
            float fontSize,
            float vx,
            float startVy,
            float stepY,
            String[] lines) throws IOException {
        for (int i = 0; i < lines.length; i++) {
            drawVisualText(cs, font, fontSize, vx, startVy + i * stepY, lines[i]);
        }
    }

    private static void drawCellRowLines(PDPageContentStream cs, float y1, float y2, float[] xs) throws IOException {
        cs.setLineWidth(0.5f);
        // Dibuja segmentos horizontales por celda (replica la cebra blanca real de Sancor)
        for (int i = 0; i < xs.length - 1; i++) {
            drawVisualLine(cs, xs[i], y1, xs[i + 1], y1);
            drawVisualLine(cs, xs[i], y2, xs[i + 1], y2);
        }
        for (float x : xs) {
            drawVisualLine(cs, x, y1, x, y2);
        }
    }

    private static void drawVisualLine(PDPageContentStream cs, float vx1, float vy1, float vx2, float vy2) throws IOException {
        // En rotación 90°: (ux, uy) = (vy, vx)
        cs.moveTo(vy1, vx1);
        cs.lineTo(vy2, vx2);
        cs.stroke();
    }

    private static void drawVisualText(PDPageContentStream cs, PDType1Font font, float size, float vx, float vy, String text) throws IOException {
        cs.beginText();
        cs.setFont(font, size);
        cs.setTextMatrix(new Matrix(0f, 1f, -1f, 0f, vy, vx));
        cs.showText(text);
        cs.endText();
    }
}
