package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.*;

class DebitoParserFactoryTest {

    @Test
    @SuppressWarnings("unchecked")
    void soportaPdfUsaProveedorCompartidoDePaginaUno() throws Exception {
        byte[] pdfBytes;
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                cs.newLineAtOffset(50, 700);
                cs.showText("LIQUIDACION TEST PRIVAMED 0001-00001234");
                cs.endText();
            }
            doc.save(baos);
            pdfBytes = baos.toByteArray();
        }

        AtomicInteger llamadasSoporta = new AtomicInteger(0);
        AtomicInteger ordenSegundo = new AtomicInteger(0);

        DebitoFileParser noCoincide = new DebitoFileParser() {
            @Override
            public int getPrioridad() {
                return 200;
            }

            @Override
            public boolean soporta(String nombreArchivo, byte[] contenido) {
                return false;
            }

            @Override
            public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint,
                                   Supplier<String> pdfPage1TextProvider) {
                llamadasSoporta.incrementAndGet();
                String txt = pdfPage1TextProvider.get();
                return txt != null && txt.contains("OTRA_OBRA_SOCIAL");
            }

            @Override
            public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) {
                return null;
            }
        };

        DebitoFileParser coincide = new DebitoFileParser() {
            @Override
            public int getPrioridad() {
                return 100;
            }

            @Override
            public boolean soporta(String nombreArchivo, byte[] contenido) {
                return false;
            }

            @Override
            public boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint,
                                   Supplier<String> pdfPage1TextProvider) {
                llamadasSoporta.incrementAndGet();
                ordenSegundo.incrementAndGet();
                String txt = pdfPage1TextProvider.get();
                return txt != null && txt.contains("PRIVAMED");
            }

            @Override
            public DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) {
                return null;
            }
        };

        DebitoParserFactory factory = new DebitoParserFactory();
        ReflectionTestUtils.setField(factory, "registeredParsers", List.of(coincide, noCoincide));

        DebitoFileParser seleccionado = factory.obtenerParser("liquidacion.pdf", pdfBytes, null);

        assertSame(coincide, seleccionado);
        assertEquals(2, llamadasSoporta.get());
        assertEquals(1, ordenSegundo.get());

        Supplier<String> lazyNonPdf = ReflectionTestUtils.invokeMethod(
                factory, "createLazyPdfPage1TextProvider", "no es un pdf".getBytes(StandardCharsets.UTF_8));
        assertNotNull(lazyNonPdf);
        assertNull(lazyNonPdf.get());
    }

    @Test
    void interruptorFalseElijeLaPlantillaUnificadaParaExcelYCsvYMantienePdf() {
        PlantillaUnificadaParser unificado = new PlantillaUnificadaParser();
        ConfigurableTabularDebitoParser viejo = new ConfigurableTabularDebitoParser();
        DebitoParserFactory factory = new DebitoParserFactory(
                new java.util.ArrayList<>(List.of(unificado, viejo, new GenericoTabularParser())));

        byte[] vacio = new byte[]{1, 2, 3, 4, 5, 6};
        assertSame(unificado, factory.obtenerParser("443 31-1937.xlsx", vacio, "443"));
        assertSame(unificado, factory.obtenerParser("405 12-100.xls", vacio, "405"));
        assertSame(unificado, factory.obtenerParser("sin_cobertura.csv", vacio, null));
        assertThrows(IllegalArgumentException.class, () -> factory.obtenerParser("x.pdf", vacio, null));
    }

    @Test
    void interruptorTrueReactivaLosParsersTabularesViejos() {
        PlantillaUnificadaParser unificado = new PlantillaUnificadaParser();
        GenericoTabularParser generico = new GenericoTabularParser();
        SancorExcelParser sancor = new SancorExcelParser();
        DebitoParserFactory factory = new DebitoParserFactory(
                new java.util.ArrayList<>(List.of(unificado, sancor, generico)));
        factory.setParsersLegacyTabulares(true);

        DebitoFileParser elegido = factory.obtenerParser("raro.xlsx", new byte[]{1, 2, 3, 4, 5, 6}, null);
        assertSame(generico, elegido);
        assertNotSame(unificado, elegido);

        // "405" dentro de "31-4050.xlsx" no debe activar SancorExcelParser
        assertSame(generico, factory.obtenerParser("31-4050.xlsx", new byte[]{1, 2, 3, 4, 5, 6}, null));
        assertSame(sancor, factory.obtenerParser("405 31-1937.xlsx", new byte[]{1, 2, 3, 4, 5, 6}, null));
    }

    @Test
    void interruptorFalseDejaPdfYTxtIntactos() {
        PlantillaUnificadaParser unificado = new PlantillaUnificadaParser();
        MedicusSpoolTextParser txtParser = new MedicusSpoolTextParser();
        OsdePdfParser pdfParser = new OsdePdfParser();
        DebitoParserFactory factory = new DebitoParserFactory(
                new java.util.ArrayList<>(List.of(unificado, txtParser, pdfParser, new SancorExcelParser())));

        byte[] txt = "Reporte de Liquidacion CLINICA MODELO MORON".getBytes(StandardCharsets.UTF_8);
        assertSame(txtParser, factory.obtenerParser("461 32-1093.txt", txt, "461"));
        assertSame(pdfParser, factory.obtenerParser("443 31-1937.pdf", new byte[]{0}, "443"));
        assertSame(unificado, factory.obtenerParser("443 31-1937.xlsx", new byte[]{0}, "443"));
    }
}
