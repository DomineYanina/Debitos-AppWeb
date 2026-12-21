package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.File;
import java.io.FileInputStream;
import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class OmintPdfParserTest {

    private OmintPdfParser parser;
    private SwissMedicalPdfParser swissParser;

    @BeforeEach
    void setUp() {
        parser = new OmintPdfParser();
        swissParser = new SwissMedicalPdfParser();
    }

    @Test
    void testSoportaArchivosOmintYRechazaOtros() {
        assertTrue(parser.soporta("750 30-2235.pdf", null));
        assertTrue(parser.soporta("750 31-1988.pdf", null));
        assertTrue(parser.soporta("liquidacion_omint.pdf", null));
        assertTrue(parser.soporta("750_detalle_debitos.pdf", null));

        assertFalse(parser.soporta("779 30-2235.pdf", null));
        assertFalse(parser.soporta("swiss_medical.pdf", null));
        assertFalse(parser.soporta("osde_1234.xlsx", null));
        assertFalse(parser.soporta(null, null));
    }

    @Test
    void testSwissMedicalReconoce779YRechaza750() {
        assertTrue(swissParser.soporta("779 30-2235.pdf", null));
        assertTrue(swissParser.soporta("smg_liquidacion.pdf", null));
        assertTrue(swissParser.soporta("swiss_medical.pdf", null));

        assertFalse(swissParser.soporta("750 30-2235.pdf", null));
    }

    @Test
    void testFactoryResuelveParsersCorrectamente() {
        DebitoParserFactory factory = new DebitoParserFactory();
        org.springframework.test.util.ReflectionTestUtils.setField(factory, "swissMedicalPdfParser", swissParser);
        org.springframework.test.util.ReflectionTestUtils.setField(factory, "omintPdfParser", parser);
        org.springframework.test.util.ReflectionTestUtils.setField(factory, "genericoTabularParser", new GenericoTabularParser());

        DebitoFileParser omintParserResuelto = factory.obtenerParser("750 30-2235.pdf", null);
        assertNotNull(omintParserResuelto);
        assertTrue(omintParserResuelto instanceof OmintPdfParser);

        DebitoFileParser swissParserResuelto = factory.obtenerParser("779 30-2235.pdf", null);
        assertNotNull(swissParserResuelto);
        assertTrue(swissParserResuelto instanceof SwissMedicalPdfParser);
    }

    @Test
    void testParsearDocumentoOmintReal() throws Exception {
        File file = new File("D:\\yanina.domine\\Escritorio\\detalles de debitos\\750 30-2235.pdf");
        if (!file.exists()) {
            return; // En caso de ejecutarse en CI/entorno sin el archivo físico
        }

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertNotNull(doc);
            assertEquals("750", doc.getCodigoCoberturaDetectada());
            assertEquals("OMINT S.A. DE SERVICIOS", doc.getNombreCoberturaDetectada());
            assertEquals("EH", doc.getFacturaTipoDetectada());
            assertNull(doc.getFacturaLetraDetectada(), "OMINT no informa letra fiscal en EH-..., no debe forzarse B");
            assertEquals(30, doc.getFacturaPtoVtaDetectado());
            assertEquals(2235, doc.getFacturaNumeroDetectado());

            // En este documento hay exactamente 3 prestaciones debitadas
            assertEquals(3, doc.getItems().size());
            assertEquals(new BigDecimal("1625667.69"), doc.getTotalDebitadoArchivo());

            // Validar Item 1 (CABRERA, JULIETA)
            DebitoItemExtraidoDTO item1 = doc.getItems().get(0);
            assertEquals("20383774/01", item1.getSocio());
            assertEquals("CABRERA,JULIETA", item1.getPaciente());
            assertEquals("60.01.05", item1.getCodigo());
            assertTrue(item1.getDescripcion().contains("Prácticas de diagnóstico"));
            assertEquals(new BigDecimal("76197.00"), item1.getFacturado());
            assertEquals(new BigDecimal("0.00"), item1.getAbonado());
            assertEquals(new BigDecimal("76197.00"), item1.getDebitado());
            assertEquals("Gravado", item1.getMotivoCodigo());
            assertEquals("Falta documentación respaldatoria. falta de presupuesto autorizado", item1.getMotivoTexto());
            assertEquals("Falta documentación respaldatoria. falta de presupuesto autorizado", item1.getObservaciones());

            // Validar Item 2 (CANCELLERI, DELIA FRANCISCA)
            DebitoItemExtraidoDTO item2 = doc.getItems().get(1);
            assertEquals("42655080/00", item2.getSocio());
            assertEquals("CANCELLERI,DELIA FRANCISCA", item2.getPaciente());
            assertEquals("43.80.01A", item2.getCodigo());
            assertEquals(new BigDecimal("1630241.20"), item2.getFacturado());
            assertEquals(new BigDecimal("543413.75"), item2.getAbonado());
            assertEquals(new BigDecimal("1086827.45"), item2.getDebitado());
            assertEquals("Gravado", item2.getMotivoCodigo());
            assertEquals(
                    "Según criterio de Auditoría Médica. Pte.cursando pop alejado de reemplazo total de cadera izq. que acude a control ambulatorio por traumat.quienes por mal manejo de dolor indican internación. El día 22/09 se encuentra recibiendo medic.VOcon buen cont",
                    item2.getMotivoTexto());
            assertEquals(item2.getMotivoTexto(), item2.getObservaciones());

            // Validar Item 3 (PAGAN, RICARDO ANIBAL)
            DebitoItemExtraidoDTO item3 = doc.getItems().get(2);
            assertEquals("11871316/00", item3.getSocio());
            assertEquals("PAGAN,RICARDO ANIBAL", item3.getPaciente());
            assertEquals("43.90.02", item3.getCodigo());
            assertEquals(new BigDecimal("552108.37"), item3.getFacturado());
            assertEquals(new BigDecimal("89465.13"), item3.getAbonado());
            assertEquals(new BigDecimal("462643.24"), item3.getDebitado());
            assertEquals("Gravado", item3.getMotivoCodigo());
            assertEquals(
                    "Según criterio de Auditoría Médica. Pte, que consulta por TEC sin pérdida de conocimiento con TAC encéfalo sp. Es evaluado por cardiol.sin conducta activa por especialidad. Se acepta intern,breve en lugar de mod día cama adulto (se ajusta diferencia)",
                    item3.getMotivoTexto());
            assertEquals(item3.getMotivoTexto(), item3.getObservaciones());
        }
    }

    @Test
    void testParsearDocumentoOmint311988SinContaminacionFooter() throws Exception {
        File file = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\750 31-1988.pdf");
        if (!file.exists()) {
            file = new File("D:\\yanina.domine\\Escritorio\\detalles de debitos\\750 31-1988.pdf");
        }
        if (!file.exists()) {
            return;
        }

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertNotNull(doc);
            assertEquals("750", doc.getCodigoCoberturaDetectada());
            assertNull(doc.getFacturaLetraDetectada());
            assertEquals(31, doc.getFacturaPtoVtaDetectado());
            assertEquals(1988, doc.getFacturaNumeroDetectado());
            assertTrue(doc.getItems().size() >= 474);
            long cantDebitados = doc.getItems().stream()
                    .filter(i -> i.getDebitado() != null && i.getDebitado().compareTo(BigDecimal.ZERO) > 0)
                    .count();
            assertEquals(474, cantDebitados);

            for (DebitoItemExtraidoDTO it : doc.getItems()) {
                String pac = it.getPaciente() != null ? it.getPaciente().toUpperCase() : "";
                String desc = it.getDescripcion() != null ? it.getDescripcion().toUpperCase() : "";
                String mot = it.getMotivoTexto() != null ? it.getMotivoTexto().toUpperCase() : "";
                assertFalse(pac.contains("IMPRESO EL") || pac.contains("PAGINA NRO"),
                        "Paciente contaminado con pie de página: " + it.getPaciente());
                assertFalse(desc.contains("IMPRESO EL") || desc.contains("PAGINA NRO") || desc.contains("SUB TOTAL"),
                        "Descripción contaminada con pie de página: " + it.getDescripcion());
                assertFalse(mot.contains("IMPRESO EL") || mot.contains("PAGINA NRO") || mot.contains("SUB TOTAL"),
                        "Motivo contaminado con pie de página: " + it.getMotivoTexto());
                assertEquals(it.getMotivoTexto(), it.getObservaciones(),
                        "El comentario de débito debe coincidir con el motivo textual limpio sin |Gravado|/|Exento|");
            }
        }
    }
}
