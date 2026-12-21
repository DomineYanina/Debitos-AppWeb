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

class PrivamedPdfParserTest {

    private static final String REAL_PDF_PATH = "D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\704 31-9541.pdf";

    private PrivamedPdfParser parser;

    @BeforeEach
    void setUp() {
        parser = new PrivamedPdfParser();
    }

    @Test
    void testSoportaPorNombreHintContenidoYRechazaOtrosFormatos() throws Exception {
        assertTrue(parser.soporta("704 31-9541.pdf", null));
        assertTrue(parser.soporta("704-31-9541.pdf", null));
        assertTrue(parser.soporta("debito_704_31-9541.pdf", null));
        assertTrue(parser.soporta("privamed_octubre.pdf", null));
        assertTrue(parser.soporta("liquidacion_generica.pdf", null, "704"));

        // Debe rechazar archivos no-PDF aunque tengan código o hint 704
        assertFalse(parser.soporta("704 31-9541.xlsx", null));
        assertFalse(parser.soporta("704 31-9541.xlsx", null, "704"));
        assertFalse(parser.soporta("704 31-9541.csv", null, "704"));

        // Debe rechazar otras coberturas incluso cuando el número de factura contiene "704"
        assertFalse(parser.soporta("443 31-704.pdf", null));
        assertFalse(parser.soporta("679 31-704.pdf", null));
        assertFalse(parser.soporta("461 30-1704.pdf", null));
        assertFalse(parser.soporta("750 30-2235.pdf", null));
        assertFalse(parser.soporta(null, null));

        // Detección por contenido PDF vía PDFBox (incluso si se renombra y no aparece la palabra "PRIVAMED")
        byte[] pdfSinPalabraPrivamed = generarPdfConPaginas(List.of(List.of(
                "Informe de Prestaciones Debitadas Fecha 19/11/2026",
                "Expediente 8417 Periodo : 202610",
                "Origen de Facturacion : 1204 CLINICA MODELO DE MORON",
                "Comprobantes Presentados : 003100009541"
        )));
        assertTrue(parser.soporta("detalle_renombrado.pdf", pdfSinPalabraPrivamed));
        assertTrue(parser.soporta(null, pdfSinPalabraPrivamed));

        // Debe rechazar un PDF de otro formato sin firmas de PRIVAMED
        byte[] pdfAjeno = generarPdfConPaginas(List.of(List.of(
                "Resumen General de Facturacion",
                "Factura 0031-00001234",
                "Detalle correspondiente a otra obra social"
        )));
        assertFalse(parser.soporta("otro_documento.pdf", pdfAjeno));
    }

    @Test
    void testFactoryResuelvePrivamedInclusoRenombradoYNoRobaOtrasCoberturas() throws Exception {
        DebitoParserFactory factory = new DebitoParserFactory(List.of(
                new OmintPdfParser(),
                new MedicusPdfParser(),
                new MedifePdfParser(),
                new OsdePdfParser(),
                new OspiaPdfParser(),
                parser,
                new SwissMedicalPdfParser()
        ));

        byte[] pdfPrivamed = generarPdfMultiPaginaSintetico();

        assertInstanceOf(PrivamedPdfParser.class, factory.obtenerParser("704 31-9541.pdf", pdfPrivamed));
        assertInstanceOf(PrivamedPdfParser.class, factory.obtenerParser("informe_renombrado.pdf", pdfPrivamed));
        assertInstanceOf(PrivamedPdfParser.class, factory.obtenerParser("archivo.pdf", null, "704"));

        // Otras coberturas cuyo número de factura contiene "704" no deben ser capturadas por PrivamedPdfParser
        assertInstanceOf(OsdePdfParser.class, factory.obtenerParser("443 31-704.pdf", null));
        assertInstanceOf(SwissMedicalPdfParser.class, factory.obtenerParser("679 31-704.pdf", null));
    }

    @Test
    void testParsearPdfSinteticoMultiplesPracticasConceptosAreasYPaginas() throws Exception {
        byte[] pdfBytes = generarPdfMultiPaginaSintetico();

        DebitoDocumentoExtraidoDTO doc = parser.parsear("renombrado.pdf", new ByteArrayInputStream(pdfBytes));

        assertNotNull(doc);
        assertEquals("704", doc.getCodigoCoberturaDetectada());
        assertEquals("PRIVAMED", doc.getNombreCoberturaDetectada());
        assertEquals("FAC", doc.getFacturaTipoDetectada());
        assertEquals("B", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(1234, doc.getFacturaNumeroDetectado());

        // 4 ítems debitados (> 0); el ítem en $0.00 debe omitirse sin contaminar el anterior
        assertEquals(4, doc.getItems().size());
        assertEquals(0, new BigDecimal("86943.05").compareTo(doc.getTotalDebitadoArchivo()));

        // Ítem 1: primera práctica del bono Amb-1001 (concepto Gastos, motivo multilínea de 3 líneas)
        DebitoItemExtraidoDTO it1 = doc.getItems().get(0);
        assertEquals(1, it1.getNumeroFila());
        assertEquals(LocalDate.of(2026, 9, 2), it1.getFecha());
        assertEquals("58070630/01", it1.getSocio());
        assertEquals("BANEGAS, MATEO TOMAS", it1.getPaciente());
        assertEquals("180601", it1.getCodigo());
        assertEquals("ECOGRAFIA PARTES BLANDAS", it1.getDescripcion());
        assertEquals(0, new BigDecimal("10000.00").compareTo(it1.getDebitado()));
        assertEquals("Practica no autorizada", it1.getMotivoTexto());
        assertEquals("REQUIERE AUTORIZACION PREVIA DE AUDITORIA MEDICA. ADJUNTAR ORDEN ORIGINAL.", it1.getObservaciones());

        // Ítem 2: segunda práctica del MISMO bono Amb-1001 tras salto de página (concepto Honorarios + formato latino)
        DebitoItemExtraidoDTO it2 = doc.getItems().get(1);
        assertEquals(2, it2.getNumeroFila());
        assertEquals(LocalDate.of(2026, 9, 2), it2.getFecha());
        assertEquals("58070630/01", it2.getSocio());
        assertEquals("BANEGAS, MATEO TOMAS", it2.getPaciente());
        assertEquals("420101", it2.getCodigo());
        assertEquals("CONSULTA EN CONSULTORIO", it2.getDescripcion());
        assertEquals(0, new BigDecimal("20443.05").compareTo(it2.getDebitado()));
        assertEquals("DIFERENCIA DE ARANCEL", it2.getMotivoTexto());
        assertNull(it2.getObservaciones());

        // Ítem 3: orden de Internación (Int-2002) con concepto Derechos y apóstrofe en apellido
        DebitoItemExtraidoDTO it3 = doc.getItems().get(2);
        assertEquals(3, it3.getNumeroFila());
        assertEquals(LocalDate.of(2026, 9, 10), it3.getFecha());
        assertEquals("30111222", it3.getSocio());
        assertEquals("D'ANGELO, MARIA DEL CARMEN", it3.getPaciente());
        assertEquals("430101", it3.getCodigo());
        assertEquals("MODULO INTERNACION CLINICA", it3.getDescripcion());
        assertEquals(0, new BigDecimal("45000.00").compareTo(it3.getDebitado()));
        assertEquals("FALTA HISTORIA CLINICA", it3.getMotivoTexto());
        assertEquals("REMITIR EPICRISIS FIRMADA", it3.getObservaciones());

        // Ítem 4: orden de Guardia (Gua-3003) con concepto compuesto y formato anglosajón con coma de miles
        DebitoItemExtraidoDTO it4 = doc.getItems().get(3);
        assertEquals(4, it4.getNumeroFila());
        assertEquals(LocalDate.of(2026, 9, 14), it4.getFecha());
        assertEquals("28708317", it4.getSocio());
        assertEquals("PEREZ, SILVANA SOLEDAD", it4.getPaciente());
        assertEquals("660101", it4.getCodigo());
        assertEquals("DOSAJE VITAMINA B 12", it4.getDescripcion());
        assertEquals(0, new BigDecimal("11500.00").compareTo(it4.getDebitado()));
        assertEquals("DIFERENCIA POR COSEGURO", it4.getMotivoTexto());
        assertNull(it4.getObservaciones());
    }

    @Test
    void testParsearArchivoReal704_31_9541() throws Exception {
        File file = new File(REAL_PDF_PATH);
        if (!file.exists()) {
            return; // En entornos sin el PDF físico real se omite este test de integración
        }

        byte[] realBytes = Files.readAllBytes(file.toPath());
        assertTrue(parser.soporta(file.getName(), realBytes));
        assertTrue(parser.soporta("archivo_renombrado_sin_codigo.pdf", realBytes));

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertNotNull(doc);
            assertEquals("704", doc.getCodigoCoberturaDetectada());
            assertEquals("PRIVAMED", doc.getNombreCoberturaDetectada());
            assertEquals("FAC", doc.getFacturaTipoDetectada());
            assertEquals("A", doc.getFacturaLetraDetectada());
            assertEquals(31, doc.getFacturaPtoVtaDetectado());
            assertEquals(9541, doc.getFacturaNumeroDetectado());
            assertEquals(0, new BigDecimal("72816.41").compareTo(doc.getTotalDebitadoArchivo()));

            List<DebitoItemExtraidoDTO> items = doc.getItems();
            assertEquals(3, items.size());

            DebitoItemExtraidoDTO it1 = items.get(0);
            assertEquals(LocalDate.of(2026, 8, 27), it1.getFecha());
            assertEquals("58070630", it1.getSocio());
            assertEquals("BANEGAS, MATEO TOMAS", it1.getPaciente());
            assertEquals("180601", it1.getCodigo());
            assertEquals("ECOGRAFIA PARTES BLANDAS", it1.getDescripcion());
            assertEquals(0, new BigDecimal("10000.00").compareTo(it1.getDebitado()));
            assertEquals("DIFERENCIA POR COSEGURO", it1.getMotivoTexto());
            assertNull(it1.getObservaciones());

            DebitoItemExtraidoDTO it2 = items.get(1);
            assertEquals(LocalDate.of(2026, 9, 1), it2.getFecha());
            assertEquals("52120907", it2.getSocio());
            assertEquals("WILMS, TOMAS NATAN", it2.getPaciente());
            assertEquals("340225", it2.getCodigo());
            assertEquals("RX ESPINOGRAMA", it2.getDescripcion());
            assertEquals(0, new BigDecimal("42816.41").compareTo(it2.getDebitado()));
            assertEquals("Práctica no autorizada", it2.getMotivoTexto());
            assertEquals(
                    "PRACTICA QUE REQUIERE EXPRESA AUTORIZACION DE PRIVAMED- ESPINOGRAMA DIGITALIZADO.",
                    it2.getObservaciones()
            );

            DebitoItemExtraidoDTO it3 = items.get(2);
            assertEquals(LocalDate.of(2026, 9, 15), it3.getFecha());
            assertEquals("28708317", it3.getSocio());
            assertEquals("PEREZ, SILVANA SOLEDAD", it3.getPaciente());
            assertEquals("180601", it3.getCodigo());
            assertEquals("ECOGRAFIA PARTES BLANDAS", it3.getDescripcion());
            assertEquals(0, new BigDecimal("20000.00").compareTo(it3.getDebitado()));
            assertEquals("DIFERENCIA POR COSEGURO", it3.getMotivoTexto());
            assertNull(it3.getObservaciones());
        }
    }

    private byte[] generarPdfMultiPaginaSintetico() throws Exception {
        List<String> pagina1 = List.of(
                "Informe de Prestaciones Debitadas Fecha 19/11/2026",
                "Expediente 9102 Periodo : 202610",
                "Origen de Facturacion : 1204 CLINICA MODELO DE MORON",
                "Comprobante Presentado : B 0031-00001234",
                "Nro. Orden Fecha Beneficiario Plan",
                "Practica Cant.Concepto Importe IVA Total",
                "Motivo de Debito",
                "Area: Ambulatorio",
                "Convenio : DIRECTO",
                "Prestador: 1204 CLINICA MODELO DE MORON",
                "Amb-1001 02/09/2026 58070630/01 -  BANEGAS, MATEO TOMAS 770 CX",
                "  180601 ECOGRAFIA PARTES BLANDAS 1 Gastos $ 10000.00 $ 0.00 $ 10000.00",
                "Practica no autorizada",
                "REQUIERE AUTORIZACION PREVIA DE AUDITORIA MEDICA.",
                "ADJUNTAR ORDEN ORIGINAL.",
                "Liquidacion de Prestaciones Medicas Pagina : 1"
        );

        List<String> pagina2 = List.of(
                "Informe de Prestaciones Debitadas Fecha 19/11/2026",
                "Expediente 9102 Periodo : 202610",
                "Origen de Facturacion : 1204 CLINICA MODELO DE MORON",
                "Comprobante Presentado : B 0031-00001234",
                "Nro. Orden Fecha Beneficiario Plan",
                "Practica Cant.Concepto Importe IVA Total",
                "Motivo de Debito",
                "  420101 CONSULTA EN CONSULTORIO 1 Honorarios $ 18.500,50 $ 1.942,55 $ 20.443,05",
                "DIFERENCIA DE ARANCEL",
                "  420102 CONSULTA SIN DEBITO 1 Honorarios $ 0.00 $ 0.00 $ 0.00",
                "ESTA OBSERVACION EN CERO NO DEBE ASIGNARSE",
                "Total Bono : $ 30443.05 $ 1942.55 $ 30443.05",
                "Area: Internacion",
                "Convenio : OSEN",
                "Prestador: 1204 CLINICA MODELO DE MORON",
                "Int-2002 10/09/2026 30111222 -  D'ANGELO, MARIA DEL CARMEN 500 PLUS",
                "  430101 MODULO INTERNACION CLINICA 1 Derechos $ 45000.00 $ 0.00 $ 45000.00",
                "FALTA HISTORIA CLINICA",
                "REMITIR EPICRISIS FIRMADA",
                "Total Bono : $ 45000.00 $ 0.00 $ 45000.00",
                "Gua-3003 14/09/2026 28708317 -  PEREZ, SILVANA SOLEDAD 770",
                "  660101 DOSAJE VITAMINA B 12 2 Hon. Medicos $ 11,500.00 $ 0.00 $ 11,500.00",
                "DIFERENCIA POR COSEGURO",
                "Total Bono : $ 11500.00 $ 0.00 $ 11500.00",
                "Total Origen de Facturacion: $ 86943.05 $ 1942.55 $ 86943.05",
                "La siguiente liquidacion tiene NDI B-09999-00002099 - Neto: 86943.05 - IVA: 1942.55 - Total: 88885.60",
                "Liquidacion de Prestaciones Medicas Pagina : 2"
        );

        return generarPdfConPaginas(List.of(pagina1, pagina2));
    }

    private byte[] generarPdfConPaginas(List<List<String>> paginas) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            for (List<String> lines : paginas) {
                PDPage page = new PDPage(PDRectangle.A4);
                doc.addPage(page);
                try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                    float y = 800f;
                    for (String line : lines) {
                        cs.beginText();
                        cs.setFont(font, 9f);
                        cs.newLineAtOffset(30f, y);
                        cs.showText(line);
                        cs.endText();
                        y -= 14f;
                    }
                }
            }
            doc.save(baos);
            return baos.toByteArray();
        }
    }
}
