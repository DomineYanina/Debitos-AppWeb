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
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class MedicusPdfParserTest {

    private static final float PAGE_WIDTH = 792.0f;
    private static final float PAGE_HEIGHT = 595.0f;

    private MedicusPdfParser parser;

    @BeforeEach
    void setUp() {
        parser = new MedicusPdfParser();
    }

    @Test
    void testSoportaArchivosMedicusYRechazaOtros() {
        assertTrue(parser.soporta("461 30-2196.pdf", null));
        assertTrue(parser.soporta("liquidacion_medicus.pdf", null));
        assertTrue(parser.soporta("archivo_generico.pdf", null, "461"));

        assertFalse(parser.soporta("461 30-2196.xlsx", null));
        assertFalse(parser.soporta("750 30-2235.pdf", null));
        assertFalse(parser.soporta(null, null));
    }

    @Test
    void testParsearPdfSinteticoMultipaginaConTresSeccionesYNeteo() throws Exception {
        byte[] pdfBytes = generarPdfCa372rSinteticoMultipagina();

        DebitoDocumentoExtraidoDTO doc = parser.parsear("461 30-9999.pdf", new ByteArrayInputStream(pdfBytes));

        assertNotNull(doc);
        assertEquals("461", doc.getCodigoCoberturaDetectada());
        assertEquals("MEDICUS", doc.getNombreCoberturaDetectada());
        assertEquals("FCE", doc.getFacturaTipoDetectada());
        assertEquals("A", doc.getFacturaLetraDetectada());
        assertEquals(30, doc.getFacturaPtoVtaDetectado());
        assertEquals(9999, doc.getFacturaNumeroDetectado());

        // Esperados:
        // - Sec 1 (No Autorizadas): 1 ítem (2,358.72)
        // - Sec 2 (Facturadas No Transformadas):
        //     * 0.00 -> descartado
        //     * CEJAS -135,327.80 (pág 2) + 541,311.20 (pág 3) -> 1 ítem neto 405,983.40 con facturado 541,311.20
        //     * DIAZ 07/08 -769,506.44 + 769,506.44 -> neteado a 0.00 (no se importa)
        //     * DIAZ 02/08 384,753.22 y 384,753.22 (sin negativo) -> se mantienen 2 ítems separados
        // - Sec 3 (Importe a Pagar menor): 2 ítems (0.08 sin código auditoría, y 536.76 con cód 146 + Observaciones)
        // Total: 6 ítems
        List<DebitoItemExtraidoDTO> items = doc.getItems();
        assertEquals(6, items.size(), "Debe devolver exactamente 6 ítems tras descartar ceros y netear negativos");

        BigDecimal totalEsperado = new BigDecimal("2358.72")
                .add(new BigDecimal("405983.40"))
                .add(new BigDecimal("384753.22"))
                .add(new BigDecimal("384753.22"))
                .add(new BigDecimal("0.08"))
                .add(new BigDecimal("536.76"));
        assertEquals(totalEsperado, doc.getTotalDebitadoArchivo());

        // 1) No Autorizadas (código con espacio "SCHPA1 LV" no debe contaminar paciente)
        DebitoItemExtraidoDTO it0 = items.get(0);
        assertEquals("17234856001", it0.getSocio());
        assertEquals("BRAMBILLA, ULISES", it0.getPaciente());
        assertEquals("DR PEREZ", it0.getMedico());
        assertEquals(LocalDate.of(2026, 7, 28), it0.getFecha());
        assertEquals("SCHPA1 LV", it0.getCodigo());
        assertEquals("2559085", it0.getCodigoPrestador());
        assertEquals(new BigDecimal("2358.72"), it0.getFacturado());
        assertEquals(new BigDecimal("2358.72"), it0.getDebitado());
        assertEquals("146", it0.getMotivoCodigo());
        assertEquals("MEDICAMENTO DISCONTINUADO", it0.getMotivoTexto());

        // 2) CEJAS neteado parcialmente entre páginas 2 y 3: facturado original 541,311.20 y debitado neto 405,983.40
        DebitoItemExtraidoDTO itCejas = items.get(1);
        assertEquals("12677544002", itCejas.getSocio());
        assertEquals("CEJAS, CLAUDIO ALBE", itCejas.getPaciente());
        assertEquals(LocalDate.of(2026, 7, 29), itCejas.getFecha());
        assertEquals("M0226340", itCejas.getCodigo());
        assertEquals(new BigDecimal("541311.20"), itCejas.getFacturado());
        assertEquals(new BigDecimal("405983.40"), itCejas.getDebitado());
        assertEquals("Prestacion no Homologada", itCejas.getMotivoTexto());

        // 3 y 4) Positivos múltiples sin negativo permanecen separados
        assertEquals(new BigDecimal("384753.22"), items.get(2).getDebitado());
        assertEquals(new BigDecimal("384753.22"), items.get(3).getDebitado());

        // 5) Sección 3 sin código de auditoría: Afiliado en socio, Nombre en paciente, Diferencia en debitado
        DebitoItemExtraidoDTO itMenor1 = items.get(4);
        assertEquals("17234856001", itMenor1.getSocio());
        assertEquals("BRAMBILLA, ULISES D", itMenor1.getPaciente());
        assertEquals("DRA LOPEZ", itMenor1.getMedico());
        assertEquals("170101", itMenor1.getCodigo());
        assertEquals("02170101", itMenor1.getCodigoPrestador());
        assertEquals(new BigDecimal("10571.48"), itMenor1.getFacturado());
        assertEquals(new BigDecimal("10571.40"), itMenor1.getAbonado());
        assertEquals(new BigDecimal("0.08"), itMenor1.getDebitado());
        assertEquals("Importe a pagar menor que el presentado", itMenor1.getMotivoTexto());

        // 6) Sección 3 con código de auditoría 250 resuelto desde Controles de Auditoría
        DebitoItemExtraidoDTO itMenor2 = items.get(5);
        assertEquals("18710722000", itMenor2.getSocio());
        assertEquals("MULLER VERRYT, ALE", itMenor2.getPaciente());
        assertEquals("MARLVRA L", itMenor2.getCodigo());
        assertEquals("2560004", itMenor2.getCodigoPrestador());
        assertEquals(new BigDecimal("536.76"), itMenor2.getFacturado());
        assertEquals(new BigDecimal("0.00"), itMenor2.getAbonado());
        assertEquals(new BigDecimal("536.76"), itMenor2.getDebitado());
        assertEquals("250", itMenor2.getMotivoCodigo());
        assertEquals("Prestacion incluida en modulo", itMenor2.getMotivoTexto());
    }

    @Test
    void testParsearPdfSinteticoDosHojasSinSeccionIntermediaYNegativoHuerfano() throws Exception {
        byte[] pdfBytes;
        try (PDDocument doc = new PDDocument()) {
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

            // Hoja 1: sin carátula, encabezado + Sección 3 directamente + un negativo huérfano en Sección 2
            PDPage p1 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p1);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p1)) {
                dibujarMembretePagina(cs, font, 1, 2);

                drawText(cs, font, 8, 7, 178, "Prestaciones Facturadas No Transformadas");
                drawText(cs, font, 7, 11, 210, "10/08/2026");
                drawText(cs, font, 7, 56, 210, "99999999000");
                drawText(cs, font, 7, 110, 210, "PEREZ, JUAN");
                drawText(cs, font, 7, 283, 210, "M0100001");
                drawText(cs, font, 7, 417, 210, "VERIFICACION");
                drawText(cs, font, 7, 490, 210, "-    10,000.00");
                drawText(cs, font, 7, 546, 210, "Prestacion no Homologada");

                drawText(cs, font, 8, 7, 250, "Prestaciones con Importe a Pagar menor que el Presentado:");
                drawText(cs, font, 7, 12, 285, "289238900");
                drawText(cs, font, 7, 60, 285, "11/08/2026");
                drawText(cs, font, 7, 105, 285, "10454323004");
                drawText(cs, font, 7, 160, 285, "BARRERA, GLADYS E");
                drawText(cs, font, 7, 325, 285, "900707600");
                drawText(cs, font, 7, 375, 285, "9007076000");
                drawText(cs, font, 7, 509, 285, "790,522.17");
                drawText(cs, font, 7, 567, 285, "790,521.93");
                drawText(cs, font, 7, 641, 285, "0.24");
                drawText(cs, font, 7, 691, 285, "402");
            }

            // Hoja 2: continuación Sección 3 sin repetir subtítulo + Controles de Auditoría multilínea
            PDPage p2 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p2);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p2)) {
                dibujarMembretePagina(cs, font, 2, 2);

                drawText(cs, font, 7, 12, 210, "289238901");
                drawText(cs, font, 7, 60, 210, "12/08/2026");
                drawText(cs, font, 7, 105, 210, "12423000001");
                drawText(cs, font, 7, 160, 210, "MILLIER, ARIEL JOSE");
                drawText(cs, font, 7, 325, 210, "900807090");
                drawText(cs, font, 7, 375, 210, "9008070902");
                drawText(cs, font, 7, 507, 210, "1,244,712.09");
                drawText(cs, font, 7, 565, 210, "1,244,711.73");
                drawText(cs, font, 7, 641, 210, "0.36");

                drawText(cs, font, 8, 9, 270, "Cantidad de Prestaciones: 3   Importe Total: 0.60");
                drawText(cs, font, 8, 7, 300, "Controles de Auditoria");
                drawText(cs, font, 7, 9, 325, "402");
                drawText(cs, font, 7, 58, 325, "No hay segmentos de tiempo vigentes");
                drawText(cs, font, 7, 58, 338, "para el evento medico");
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            pdfBytes = baos.toByteArray();
        }

        DebitoDocumentoExtraidoDTO doc = parser.parsear("461 30-9999.pdf", new ByteArrayInputStream(pdfBytes));
        assertEquals(2, doc.getItems().size(), "El negativo huérfano debe descartarse y deben quedar las 2 filas de Sección 3");
        assertEquals(new BigDecimal("0.60"), doc.getTotalDebitadoArchivo());

        assertEquals("10454323004", doc.getItems().get(0).getSocio());
        assertEquals("BARRERA, GLADYS E", doc.getItems().get(0).getPaciente());
        assertEquals("No hay segmentos de tiempo vigentes para el evento medico", doc.getItems().get(0).getMotivoTexto());

        assertEquals("12423000001", doc.getItems().get(1).getSocio());
        assertEquals("MILLIER, ARIEL JOSE", doc.getItems().get(1).getPaciente());
        assertEquals(new BigDecimal("0.36"), doc.getItems().get(1).getDebitado());
    }

    @Test
    void testParsearArchivoReal461_30_2196() throws Exception {
        File file = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\461 30-2196.pdf");
        if (!file.exists()) {
            return; // En CI/entornos sin el archivo físico se omite sin fallar
        }

        try (FileInputStream fis = new FileInputStream(file)) {
            DebitoDocumentoExtraidoDTO doc = parser.parsear(file.getName(), fis);

            assertNotNull(doc);
            assertEquals("461", doc.getCodigoCoberturaDetectada());
            assertEquals("MEDICUS", doc.getNombreCoberturaDetectada());
            assertEquals("FCE", doc.getFacturaTipoDetectada());
            assertEquals("A", doc.getFacturaLetraDetectada());
            assertEquals(30, doc.getFacturaPtoVtaDetectado());
            assertEquals(2196, doc.getFacturaNumeroDetectado());

            List<DebitoItemExtraidoDTO> items = doc.getItems();
            // 2 No Autorizadas + 17 Facturadas No Transformadas (19 pos - 2 anuladas exactas) + 20 Importe menor = 39
            assertEquals(39, items.size(), "Deben importarse exactamente 39 ítems positivos tras neteo");
            assertEquals(new BigDecimal("16204714.92"), doc.getTotalDebitadoArchivo(),
                    "El total debitado debe coincidir al centavo con el pie de la página 150");

            // Validaciones transversales de integridad sobre los 39 ítems
            for (DebitoItemExtraidoDTO it : items) {
                assertNotNull(it.getDebitado());
                assertTrue(it.getDebitado().compareTo(BigDecimal.ZERO) > 0,
                        "Ningún ítem importado puede tener debitado <= 0: " + it.getCodigo());
                assertNotNull(it.getSocio(), "Todo ítem debe tener Afiliado en socio");
                assertTrue(it.getSocio().matches("^\\d{6,15}$"),
                        "Socio debe ser el número de Afiliado y no parte del Nombre: " + it.getSocio());
                assertNotNull(it.getPaciente(), "Todo ítem debe tener Nombre en paciente");
                assertFalse(it.getPaciente().matches(".*\\d{5,}.*"),
                        "Paciente no debe contener códigos de prestación pegados: " + it.getPaciente());
                assertNotNull(it.getCodigo(), "Todo ítem debe tener código de práctica");
                assertFalse(it.getCodigo().matches("^[\\d,]+\\.\\d{2}$"),
                        "Código de práctica no debe ser un importe monetario: " + it.getCodigo());
            }

            // Verificar que los pares neteados a 0.00 NO fueron importados
            boolean existeDiazAnulada = items.stream().anyMatch(it ->
                    "18497637000".equals(it.getSocio())
                            && LocalDate.of(2026, 8, 7).equals(it.getFecha())
                            && "M0128216".equals(it.getCodigo()));
            assertFalse(existeDiazAnulada, "DIAZ 07/08/2026 M0128216 (+/-769,506.44) debe excluirse al netearse a 0.00");

            boolean existeMullerAnulada = items.stream().anyMatch(it ->
                    "18710722000".equals(it.getSocio())
                            && LocalDate.of(2026, 8, 18).equals(it.getFecha())
                            && "M0128820".equals(it.getCodigo()));
            assertFalse(existeMullerAnulada, "MÜLLER VERRYT 18/08/2026 M0128820 (+/-51,860.75) debe excluirse al netearse a 0.00");

            // Verificar caso CEJAS 29/07/2026 M0226340: remanente 405,983.40 con facturado original 541,311.20
            List<DebitoItemExtraidoDTO> cejas29 = items.stream().filter(it ->
                    "12677544002".equals(it.getSocio())
                            && LocalDate.of(2026, 7, 29).equals(it.getFecha())
                            && "M0226340".equals(it.getCodigo())).toList();
            assertEquals(1, cejas29.size());
            assertEquals(new BigDecimal("541311.20"), cejas29.get(0).getFacturado());
            assertEquals(new BigDecimal("405983.40"), cejas29.get(0).getDebitado());
            assertEquals("Prestación no Homologada", cejas29.get(0).getMotivoTexto());

            // Verificar que DIAZ 02/08/2026 M0128216 mantiene sus 3 filas positivas separadas
            long diaz02Count = items.stream().filter(it ->
                    "18497637000".equals(it.getSocio())
                            && LocalDate.of(2026, 8, 2).equals(it.getFecha())
                            && "M0128216".equals(it.getCodigo())).count();
            assertEquals(3, diaz02Count);

            // Verificar pág. 2 (No Autorizadas): código con espacio "SCHPA1 LV" no contamina paciente
            DebitoItemExtraidoDTO firstNa = items.get(0);
            assertEquals("17234856001", firstNa.getSocio());
            assertEquals("BRAMBILLA, ULISES", firstNa.getPaciente());
            assertEquals("SCHPA1 LV", firstNa.getCodigo());
            assertEquals("2559085", firstNa.getCodigoPrestador());
            assertEquals(new BigDecimal("2358.72"), firstNa.getDebitado());
            assertEquals("146", firstNa.getMotivoCodigo());
            assertEquals("MEDICAMENTO DISCONTINUADO", firstNa.getMotivoTexto());

            // Verificar pág. 149 (Importe a Pagar menor): primera fila (BRAMBILLA, ULISES D / 170101)
            DebitoItemExtraidoDTO menorBrambilla = items.stream().filter(it ->
                    "17234856001".equals(it.getSocio())
                            && "170101".equals(it.getCodigo())).findFirst().orElseThrow();
            assertEquals("BRAMBILLA, ULISES D", menorBrambilla.getPaciente());
            assertEquals(LocalDate.of(2026, 7, 28), menorBrambilla.getFecha());
            assertEquals("02170101", menorBrambilla.getCodigoPrestador());
            assertEquals(new BigDecimal("10571.48"), menorBrambilla.getFacturado());
            assertEquals(new BigDecimal("10571.40"), menorBrambilla.getAbonado());
            assertEquals(new BigDecimal("0.08"), menorBrambilla.getDebitado());
            assertEquals("Importe a pagar menor que el presentado", menorBrambilla.getMotivoTexto());

            // Verificar pág. 149 con código de auditoría 250 resuelto desde Controles de Auditoría
            DebitoItemExtraidoDTO menorGordillo = items.stream().filter(it ->
                    "11440938003".equals(it.getSocio())
                            && "188862".equals(it.getCodigo())).findFirst().orElseThrow();
            assertEquals("GORDILLO, ZULMA BE", menorGordillo.getPaciente());
            assertEquals(new BigDecimal("0.10"), menorGordillo.getDebitado());
            assertEquals("250", menorGordillo.getMotivoCodigo());
            assertEquals("Cantidad de practicas presentadas no valida o prestación incluida en modulo",
                    menorGordillo.getMotivoTexto());

            // Verificar pág. 149 con Observaciones y código 146 (MÜLLER VERRYT / MARLVRA L)
            DebitoItemExtraidoDTO menorMuller = items.stream().filter(it ->
                    "18710722000".equals(it.getSocio())
                            && "MARLVRA L".equals(it.getCodigo())).findFirst().orElseThrow();
            assertEquals("MÜLLER VERRYT, ALE", menorMuller.getPaciente());
            assertEquals("2560004", menorMuller.getCodigoPrestador());
            assertEquals(new BigDecimal("536.76"), menorMuller.getFacturado());
            assertEquals(new BigDecimal("0.00"), menorMuller.getAbonado());
            assertEquals(new BigDecimal("536.76"), menorMuller.getDebitado());
            assertEquals("146", menorMuller.getMotivoCodigo());
            assertEquals("MEDICAMENTO DISCONTINUADO", menorMuller.getObservaciones());
            assertEquals("MEDICAMENTO DISCONTINUADO", menorMuller.getMotivoTexto());
        }
    }

    private byte[] generarPdfCa372rSinteticoMultipagina() throws IOException {
        try (PDDocument doc = new PDDocument()) {
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

            // Página 1: Carátula
            PDPage p1 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p1);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p1)) {
                drawText(cs, font, 10, 50, 80, "Prestaciones No Autorizadas de un Comprobante Ex-Post");
                drawText(cs, font, 9, 50, 120, "Reporte CA372R");
            }

            // Página 2: Encabezado + Sección 1 (No Autorizadas) + inicio Sección 2 (Facturadas No Transformadas)
            PDPage p2 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p2);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p2)) {
                dibujarMembretePagina(cs, font, 2, 4);

                drawText(cs, font, 8, 7, 178, "Prestaciones No Autorizadas");
                drawText(cs, font, 7, 16, 217, "289238780");
                drawText(cs, font, 7, 66, 217, "28/07/2026");
                drawText(cs, font, 7, 113, 217, "1972078");
                drawText(cs, font, 7, 149, 217, "17234856001");
                drawText(cs, font, 7, 207, 217, "BRAMBILLA, ULISES");
                drawText(cs, font, 7, 285, 217, "DR PEREZ");
                drawText(cs, font, 7, 365, 217, "SCHPA1 LV");
                drawText(cs, font, 7, 443, 217, "2559085");
                drawText(cs, font, 7, 611, 217, "2,358.72");
                drawText(cs, font, 7, 661, 217, "146");
                drawText(cs, font, 7, 14, 231, "Observaciones: MEDICAMENTO DISCONTINUADO");

                drawText(cs, font, 8, 7, 298, "Prestaciones Facturadas No Transformadas");
                // Fila en 0.00 (debe excluirse)
                drawText(cs, font, 7, 11, 340, "13/07/2026");
                drawText(cs, font, 7, 56, 340, "17533934000");
                drawText(cs, font, 7, 110, 340, "PONCE, LUCA");
                drawText(cs, font, 7, 283, 340, "02430101");
                drawText(cs, font, 7, 417, 340, "VERIFICACION");
                drawText(cs, font, 7, 504, 340, "0.00");
                drawText(cs, font, 7, 546, 340, "Importes presentados Honorarios no pueden ser igual a cero");

                // Negativo de CEJAS en página 2 (su positivo está en página 3)
                drawText(cs, font, 7, 11, 370, "29/07/2026");
                drawText(cs, font, 7, 56, 370, "12677544002");
                drawText(cs, font, 7, 110, 370, "CEJAS, CLAUDIO ALBE");
                drawText(cs, font, 7, 283, 370, "M0226340");
                drawText(cs, font, 7, 417, 370, "VERIFICACION");
                drawText(cs, font, 7, 490, 370, "-   135,327.80");
                drawText(cs, font, 7, 546, 370, "Prestacion no Homologada");
            }

            // Página 3: Continuación de Sección 2 SIN repetir subtítulo
            PDPage p3 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p3);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p3)) {
                dibujarMembretePagina(cs, font, 3, 4);

                // Positivo de CEJAS (541,311.20 - 135,327.80 = 405,983.40)
                drawText(cs, font, 7, 11, 210, "29/07/2026");
                drawText(cs, font, 7, 56, 210, "12677544002");
                drawText(cs, font, 7, 110, 210, "CEJAS, CLAUDIO ALBE");
                drawText(cs, font, 7, 283, 210, "M0226340");
                drawText(cs, font, 7, 417, 210, "VERIFICACION");
                drawText(cs, font, 7, 493, 210, "541,311.20");
                drawText(cs, font, 7, 546, 210, "Prestacion no Homologada");

                // Par que se netea a 0.00 (DIAZ 07/08)
                drawText(cs, font, 7, 11, 240, "07/08/2026");
                drawText(cs, font, 7, 56, 240, "18497637000");
                drawText(cs, font, 7, 110, 240, "DIAZ, MARIA JOSE");
                drawText(cs, font, 7, 283, 240, "M0128216");
                drawText(cs, font, 7, 417, 240, "VERIFICACION");
                drawText(cs, font, 7, 490, 240, "-   769,506.44");
                drawText(cs, font, 7, 546, 240, "Prestacion no Homologada");

                drawText(cs, font, 7, 11, 270, "07/08/2026");
                drawText(cs, font, 7, 56, 270, "18497637000");
                drawText(cs, font, 7, 110, 270, "DIAZ, MARIA JOSE");
                drawText(cs, font, 7, 283, 270, "M0128216");
                drawText(cs, font, 7, 417, 270, "VERIFICACION");
                drawText(cs, font, 7, 493, 270, "769,506.44");
                drawText(cs, font, 7, 546, 270, "Prestacion no Homologada");

                // Dos positivos del mismo afiliado/fecha/código SIN negativo (deben seguir separados)
                drawText(cs, font, 7, 11, 300, "02/08/2026");
                drawText(cs, font, 7, 56, 300, "18497637000");
                drawText(cs, font, 7, 110, 300, "DIAZ, MARIA JOSE");
                drawText(cs, font, 7, 283, 300, "M0128216");
                drawText(cs, font, 7, 417, 300, "VERIFICACION");
                drawText(cs, font, 7, 493, 300, "384,753.22");
                drawText(cs, font, 7, 546, 300, "Prestacion no Homologada");

                drawText(cs, font, 7, 11, 330, "02/08/2026");
                drawText(cs, font, 7, 56, 330, "18497637000");
                drawText(cs, font, 7, 110, 330, "DIAZ, MARIA JOSE");
                drawText(cs, font, 7, 283, 330, "M0128216");
                drawText(cs, font, 7, 417, 330, "VERIFICACION");
                drawText(cs, font, 7, 493, 330, "384,753.22");
                drawText(cs, font, 7, 546, 330, "Prestacion no Homologada");
            }

            // Página 4: Sección 3 (Importe a Pagar menor) + Resumen + Controles de Auditoría
            PDPage p4 = new PDPage(new PDRectangle(PAGE_WIDTH, PAGE_HEIGHT));
            doc.addPage(p4);
            try (PDPageContentStream cs = new PDPageContentStream(doc, p4)) {
                dibujarMembretePagina(cs, font, 4, 4);

                drawText(cs, font, 8, 7, 180, "Prestaciones con Importe a Pagar menor que el Presentado:");
                drawText(cs, font, 7, 12, 221, "289238793");
                drawText(cs, font, 7, 60, 221, "28/07/2026");
                drawText(cs, font, 7, 105, 221, "17234856001");
                drawText(cs, font, 7, 160, 221, "BRAMBILLA, ULISES D");
                drawText(cs, font, 7, 245, 221, "DRA LOPEZ");
                drawText(cs, font, 7, 325, 221, "170101");
                drawText(cs, font, 7, 375, 221, "02170101");
                drawText(cs, font, 7, 511, 221, "10,571.48");
                drawText(cs, font, 7, 570, 221, "10,571.40");
                drawText(cs, font, 7, 641, 221, "0.08");

                drawText(cs, font, 7, 12, 245, "289238757");
                drawText(cs, font, 7, 60, 245, "18/08/2026");
                drawText(cs, font, 7, 105, 245, "18710722000");
                drawText(cs, font, 7, 160, 245, "MULLER VERRYT, ALE");
                drawText(cs, font, 7, 325, 245, "MARLVRA L");
                drawText(cs, font, 7, 375, 245, "2560004");
                drawText(cs, font, 7, 516, 245, "536.76");
                drawText(cs, font, 7, 579, 245, "0.00");
                drawText(cs, font, 7, 636, 245, "536.76");
                drawText(cs, font, 7, 691, 245, "250");

                drawText(cs, font, 8, 9, 300, "Cantidad de Prestaciones: 10   Importe Total: 1,178,385.40");
                drawText(cs, font, 8, 7, 330, "Controles de Auditoria");
                drawText(cs, font, 7, 9, 355, "250");
                drawText(cs, font, 7, 58, 355, "Prestacion incluida en modulo");
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            return baos.toByteArray();
        }
    }

    private void dibujarMembretePagina(PDPageContentStream cs, PDType1Font font, int pag, int total) throws IOException {
        drawText(cs, font, 10, 89, 39, "Prestaciones No Autorizadas de un Comprobante Ex-Post");
        drawText(cs, font, 7, 11, 70, "Usuario: VDITUL");
        drawText(cs, font, 7, 450, 68, "Pagina " + pag + " de " + total);
        drawText(cs, font, 7, 25, 94, "Comprobante: 3106947");
        drawText(cs, font, 7, 553, 94, "Fecha Emision: 08/09/2026");
        drawText(cs, font, 7, 25, 111, "Tipo: FACTURA (FCE) A");
        drawText(cs, font, 7, 604, 111, "Letra: A");
        drawText(cs, font, 7, 25, 127, "Consultorio: S00108 / 1 / CLINICA MODELO MORON");
        drawText(cs, font, 7, 584, 127, "Sucursal: 30");
        drawText(cs, font, 7, 25, 143, "Presentacion: 2307214");
        drawText(cs, font, 7, 589, 143, "Numero: 9999");
        drawText(cs, font, 7, 604, 159, "Total: 50,387,898.54");
    }

    private void drawText(PDPageContentStream cs, PDType1Font font, float size, float x, float yTop, String text) throws IOException {
        cs.beginText();
        cs.setFont(font, size);
        cs.newLineAtOffset(x, PAGE_HEIGHT - yTop);
        cs.showText(text);
        cs.endText();
    }
}
