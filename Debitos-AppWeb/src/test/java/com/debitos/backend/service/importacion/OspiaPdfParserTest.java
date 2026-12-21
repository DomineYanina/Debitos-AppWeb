package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.ocr.PdfOcrService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class OspiaPdfParserTest {

    private OspiaPdfParser parser;

    @BeforeEach
    void setUp() {
        parser = new OspiaPdfParser(new PdfOcrService());
    }

    @Test
    void testSoportaArchivosOspiaYRechazaOtros() {
        assertTrue(parser.soporta("477 31-3782.pdf", null));
        assertTrue(parser.soporta("ospia_detalle_31-3782.pdf", null));
        assertTrue(parser.soporta("planilla.pdf", null, "477"));
        assertTrue(parser.soporta("liquidacion.pdf", "Cabecera OSPIA ajuste facturacion de prestador 001234567890".getBytes()));

        assertFalse(parser.soporta("443 31-1477.pdf", null));
        assertFalse(parser.soporta("477 31-3782.xlsx", null));
        assertFalse(parser.soporta("750 30-2235.pdf", null));
        assertFalse(parser.soporta(null, null));
    }

    @Test
    void testParsearPdfDigitalFormatoRealOspia() throws Exception {
        byte[] pdfBytes = generarPdfDigitalOspiaDePrueba();

        DebitoDocumentoExtraidoDTO doc = parser.parsear("detalle_ospia_31-3782.pdf", new ByteArrayInputStream(pdfBytes));

        assertNotNull(doc);
        assertEquals("477", doc.getCodigoCoberturaDetectada());
        assertEquals("OSPIA PROVINCIA DE BUENOS AIRES", doc.getNombreCoberturaDetectada());
        assertEquals("FAC", doc.getFacturaTipoDetectada());
        assertEquals("B", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(3782, doc.getFacturaNumeroDetectado());

        // Debe extraer los 3 ítems y excluir TRANSPORTE y TOTAL, tomando la columna Importe Debitado (penúltima)
        assertEquals(3, doc.getItems().size());
        assertEquals(0, new BigDecimal("40933.27").compareTo(doc.getTotalDebitadoArchivo()));

        DebitoItemExtraidoDTO it0 = doc.getItems().get(0);
        assertEquals("57523494", it0.getSocio());
        assertTrue(it0.getPaciente().toUpperCase().contains("MARINERO"));
        assertEquals(LocalDate.of(2026, 8, 27), it0.getFecha());
        assertEquals(0, new BigDecimal("26673.27").compareTo(it0.getDebitado()));
        assertEquals(0, BigDecimal.ZERO.compareTo(it0.getAbonado()));
        assertTrue(it0.getMotivoTexto().toLowerCase().contains("delegaci"));

        DebitoItemExtraidoDTO it1 = doc.getItems().get(1);
        assertEquals("26148793", it1.getSocio());
        assertTrue(it1.getPaciente().toUpperCase().contains("BRUNO"));
        assertEquals(0, new BigDecimal("10000.00").compareTo(it1.getDebitado()));
        assertEquals(0, BigDecimal.ZERO.compareTo(it1.getAbonado()));
        assertTrue(it1.getMotivoTexto().toLowerCase().contains("coseguro"));

        DebitoItemExtraidoDTO it2 = doc.getItems().get(2);
        assertEquals("23937659", it2.getSocio());
        assertTrue(it2.getPaciente().toUpperCase().contains("SEIRA"));
        assertEquals(LocalDate.of(2026, 8, 29), it2.getFecha());
        assertEquals(0, new BigDecimal("4260.00").compareTo(it2.getDebitado()));
    }

    @Test
    void testParsearPdfEscaneadoConOcrNoDisponibleLanzaErrorClaro() throws Exception {
        byte[] pdfEscaneado = generarPdfSoloImagenEnBlanco();
        PdfOcrService ocrNoDisponible = new PdfOcrService() {
            @Override
            public String ocrTextBlock(BufferedImage image) {
                throw new OcrUnavailableException("libtesseract no instalada");
            }
        };
        OspiaPdfParser parserSinOcr = new OspiaPdfParser(ocrNoDisponible);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> parserSinOcr.parsear("477 31-3782.pdf", new ByteArrayInputStream(pdfEscaneado))
        );
        assertTrue(ex.getMessage().contains("escaneado"));
        assertTrue(ex.getMessage().contains("OCR"));
    }

    @Test
    void testParsearPdfEscaneadoIlegibleLanzaErrorClaro() throws Exception {
        byte[] pdfEscaneado = generarPdfSoloImagenEnBlanco();
        PdfOcrService ocrVacio = new PdfOcrService() {
            @Override
            public String ocrTextBlock(BufferedImage image) { return ""; }
            @Override
            public String ocrSingleLineText(BufferedImage image) { return ""; }
            @Override
            public String ocrNumericLine(BufferedImage image) { return ""; }
            @Override
            public String ocrAutoPage(BufferedImage image) { return ""; }
        };
        OspiaPdfParser parserVacio = new OspiaPdfParser(ocrVacio);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> parserVacio.parsear("477 31-3782.pdf", new ByteArrayInputStream(pdfEscaneado))
        );
        assertTrue(ex.getMessage().contains("no contiene texto digital ni pudo interpretarse"));
    }

    @Test
    void testParsearPdfEscaneadoSinGrillaFallbackTextoPlano() throws Exception {
        byte[] pdfEscaneado = generarPdfSoloImagenEnBlanco();
        String textoOcrSimulado = """
                OSPIA AJUSTE DE FACTURACION
                Prestador: CLINICA MODELO DE MORON
                Periodo facturado: Septiembre 2026  Factura N°: B-0031-00003782  Fecha: 18/11/2026
                electrocardiograma en consultorio   BRUNO, NATALIA YANINA   Deben descontar coseguro   26218181.49   10000.00   0.00
                D.N.I. 26148793
                consulta en guardia   RIOS, LUCAS SANTIAGO   Deben descontar coseguro   26218181.49   12000.00   0.00
                D.N.I. 59507366
                TRANSPORTE   22000.00   0.00
                TOTAL   22000.00   0.00
                """;

        PdfOcrService ocrStub = new PdfOcrService() {
            @Override
            public String ocrTextBlock(BufferedImage image) {
                return "OSPIA Prestador Factura N°: B-0031-00003782 Periodo facturado: Septiembre 2026";
            }
            @Override
            public String ocrAutoPage(BufferedImage image) {
                return textoOcrSimulado;
            }
        };

        OspiaPdfParser parserFallback = new OspiaPdfParser(ocrStub);
        DebitoDocumentoExtraidoDTO doc = parserFallback.parsear("477 31-3782.pdf", new ByteArrayInputStream(pdfEscaneado));

        assertEquals(2, doc.getItems().size());
        assertEquals(0, new BigDecimal("22000.00").compareTo(doc.getTotalDebitadoArchivo()));
        assertEquals("26148793", doc.getItems().get(0).getSocio());
        assertEquals("59507366", doc.getItems().get(1).getSocio());
    }

    @Test
    void testParsearDocumentoOspiaEscaneadoReal477_31_3782() throws Exception {
        File file = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\477 31-3782.pdf");
        if (!file.exists()) {
            return; // En CI/entorno sin el PDF físico real se omite este test de integración
        }

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertNotNull(doc);
            assertEquals("477", doc.getCodigoCoberturaDetectada());
            assertEquals("OSPIA PROVINCIA DE BUENOS AIRES", doc.getNombreCoberturaDetectada());
            assertEquals("FAC", doc.getFacturaTipoDetectada());
            assertEquals("B", doc.getFacturaLetraDetectada());
            assertEquals(31, doc.getFacturaPtoVtaDetectado());
            assertEquals(3782, doc.getFacturaNumeroDetectado());

            List<DebitoItemExtraidoDTO> items = doc.getItems();
            System.out.println("=== RESULTADO OCR REAL OSPIA 477 31-3782.pdf ===");
            for (DebitoItemExtraidoDTO it : items) {
                System.out.printf("  #%2d | DNI=%-10s | Pac=%-32s | Fecha=%-10s | Deb=%10s | Motivo=%-28s | Desc=%s%n",
                        it.getNumeroFila(), it.getSocio(), it.getPaciente(), it.getFecha(),
                        it.getDebitado(), it.getMotivoTexto(), it.getDescripcion());
            }
            System.out.println("  TOTAL DEBITADO: " + doc.getTotalDebitadoArchivo());

            assertEquals(14, items.size(), "Deben extraerse los 14 ítems debitados (sin TRANSPORTE ni TOTAL)");
            assertEquals(0, new BigDecimal("1373814.95").compareTo(doc.getTotalDebitadoArchivo()),
                    "La suma total debitada debe coincidir exactamente con el TOTAL de la planilla ($1.373.814,95)");

            // Validar importes exactos de los 14 ítems en orden
            String[] expectedDebitos = {
                    "26673.27", "10000.00", "26673.27", "12000.00", "4260.00",
                    "17500.00", "34963.75", "34963.75", "42925.61", "80934.83",
                    "346265.75", "102746.72", "118085.00", "515823.00"
            };
            String[] expectedDnis = {
                    "57523494", "26148793", "57523494", "59507366", "23937659",
                    "24437798", "47030740", "46629320", "22129687", "46011863",
                    "36262519", "28923044", "34463437", "36262519"
            };

            for (int i = 0; i < expectedDebitos.length; i++) {
                DebitoItemExtraidoDTO it = items.get(i);
                assertEquals(0, new BigDecimal(expectedDebitos[i]).compareTo(it.getDebitado()),
                        "Importe debitado fila " + (i + 1));
                assertEquals(expectedDnis[i], it.getSocio(), "DNI fila " + (i + 1));
                assertNotNull(it.getPaciente(), "Paciente no nulo en fila " + (i + 1));
                assertFalse(it.getPaciente().isBlank(), "Paciente no vacío en fila " + (i + 1));
                assertNotNull(it.getMotivoTexto(), "Motivo no nulo en fila " + (i + 1));
            }

            // Validar fechas extraídas de las descripciones con año del período (2026)
            assertEquals(LocalDate.of(2026, 8, 27), items.get(0).getFecha());
            assertEquals(LocalDate.of(2026, 8, 29), items.get(2).getFecha());
            assertEquals(LocalDate.of(2026, 8, 29), items.get(4).getFecha());
            assertEquals(LocalDate.of(2026, 9, 5), items.get(5).getFecha());
        }
    }

    private byte[] generarPdfDigitalOspiaDePrueba() throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDRectangle landscape = new PDRectangle(PDRectangle.A4.getHeight(), PDRectangle.A4.getWidth());
            PDPage page = new PDPage(landscape);
            doc.addPage(page);

            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                drawText(cs, bold, 12, 320, 560, "AJUSTE DE FACTURACION - OSPIA");
                drawText(cs, bold, 10, 40, 530, "Prestador: CLINICA MODELO DE MORON");
                drawText(cs, bold, 10, 40, 510, "Periodo facturado: Septiembre 2026   Factura N°: B-0031-00003782   Fecha: 18/11/2026");

                // Encabezado de tabla
                drawText(cs, bold, 9, 250, 480, "Beneficiario");
                drawText(cs, bold, 9, 430, 480, "Motivo del debito");
                drawText(cs, bold, 9, 600, 480, "Facturado");
                drawText(cs, bold, 9, 680, 480, "Debitado");
                drawText(cs, bold, 9, 755, 480, "Acreditado");

                // Fila 1 (Marinero: sin beneficiario, DNI y fecha en práctica)
                drawText(cs, font, 8, 40, 450, "Marinero Joaquin 27/8(Dni 57523494)");
                drawText(cs, font, 8, 420, 450, "No pertenece a la delegacion");
                drawText(cs, font, 8, 595, 450, "26218181,49");
                drawText(cs, font, 8, 675, 450, "26673,27");
                drawText(cs, font, 8, 755, 450, "0,00");
                drawText(cs, font, 8, 40, 438, "Pertenece a Deleg. Capital Federal");

                // Fila 2 (Bruno: beneficiario en 2 líneas)
                drawText(cs, font, 8, 40, 415, "electrocardiograma en consultorio");
                drawText(cs, font, 8, 225, 415, "BRUNO, NATALIA YANINA");
                drawText(cs, font, 8, 420, 415, "Deben descontar coseguro");
                drawText(cs, font, 8, 595, 415, "26218181.49");
                drawText(cs, font, 8, 675, 415, "10000.00");
                drawText(cs, font, 8, 755, 415, "0.00");
                drawText(cs, font, 8, 225, 403, "D.N.I. 26148793");

                // Fila 3 (Seira: fecha 29/8 en práctica + beneficiario en 2 líneas)
                drawText(cs, font, 8, 40, 380, "laboratorio 29/8 debitar coseguro completo");
                drawText(cs, font, 8, 225, 380, "SEIRA, CARLOS EDUARDO");
                drawText(cs, font, 8, 420, 380, "Deben descontar coseguro");
                drawText(cs, font, 8, 595, 380, "26218181.49");
                drawText(cs, font, 8, 675, 380, "4260.00");
                drawText(cs, font, 8, 755, 380, "0.00");
                drawText(cs, font, 8, 225, 368, "D.N.I. 23937659");

                // Filas de resumen que deben ignorarse
                drawText(cs, bold, 9, 595, 340, "TRANSPORTE");
                drawText(cs, bold, 9, 675, 340, "40933.27");
                drawText(cs, bold, 9, 755, 340, "0.00");

                drawText(cs, bold, 9, 595, 320, "TOTAL");
                drawText(cs, bold, 9, 675, 320, "40933.27");
                drawText(cs, bold, 9, 755, 320, "0.00");
            }

            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private void drawText(PDPageContentStream cs, PDType1Font font, float size, float x, float y, String text) throws Exception {
        cs.beginText();
        cs.setFont(font, size);
        cs.newLineAtOffset(x, y);
        cs.showText(text);
        cs.endText();
    }

    private byte[] generarPdfSoloImagenEnBlanco() throws Exception {
        BufferedImage img = new BufferedImage(400, 300, BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 400, 300);
        g.dispose();

        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            PDImageXObject pdImg = LosslessFactory.createFromImage(doc, img);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.drawImage(pdImg, 0, 0, PDRectangle.A4.getWidth(), PDRectangle.A4.getHeight());
            }
            doc.save(baos);
            return baos.toByteArray();
        }
    }
}
