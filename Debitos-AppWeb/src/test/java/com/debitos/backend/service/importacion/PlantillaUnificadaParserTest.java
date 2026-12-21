package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.service.importacion.base.AbstractDebitoParser;
import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PlantillaUnificadaParserTest {

    private static final String[] ENC = {"Carnet", "Paciente", "Plan", "Fecha", "Código", "Descripción", "Cant.",
            "MOTIVO DEBITO", "COMENTARIO DEBITO", "Imp. Debitado", "Imp. Refactura", "MOTIVO REFACTURA", "Comentarios Refactura"};

    private final PlantillaUnificadaParser parser = new PlantillaUnificadaParser();

    private static byte[] excel(Workbook wb, int filaEncabezado, String[] enc, Object[][] datos) throws Exception {
        Sheet sh = wb.createSheet("Datos");
        Row h = sh.createRow(filaEncabezado);
        for (int i = 0; i < enc.length; i++) h.createCell(i).setCellValue(enc[i]);
        int r = filaEncabezado + 1;
        for (Object[] fila : datos) {
            Row row = sh.createRow(r++);
            for (int i = 0; i < fila.length; i++) {
                if (fila[i] instanceof Number n) row.createCell(i).setCellValue(n.doubleValue());
                else if (fila[i] != null) row.createCell(i).setCellValue(fila[i].toString());
            }
        }
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        wb.write(bos);
        wb.close();
        return bos.toByteArray();
    }

    private DebitoDocumentoExtraidoDTO parsear(String nombre, byte[] bytes) throws Exception {
        return parser.parsear(nombre, new ByteArrayInputStream(bytes));
    }

    private static final Object[][] DATOS = {
            {"12345/01", "PEREZ JUAN", "PLAN 1", "15/03/2025", "420101", "CONSULTA", 1, "1.4", "com", "1.500,50", "100", "2.1", "refac"},
            {"99999", "LOPEZ ANA", "PLAN 2", "16/03/2025", "420102", "OTRA", 2, "", "", "0", null, null, null},
    };

    @Test
    void xlsxFeliz() throws Exception {
        DebitoDocumentoExtraidoDTO doc = parsear("443 31-1937.xlsx", excel(new XSSFWorkbook(), 0, ENC, DATOS));
        assertEquals(2, doc.getItems().size());
        DebitoItemExtraidoDTO it = doc.getItems().get(0);
        assertEquals("12345/01", it.getSocio());
        assertEquals(LocalDate.of(2025, 3, 15), it.getFecha());
        assertEquals(0, new BigDecimal("1500.50").compareTo(it.getDebitado()));
        assertEquals("1.4", it.getMotivoDebitoCodigoOperador());
        assertEquals("2.1", it.getMotivoRefacturaTexto());
        assertEquals(0, new BigDecimal("100").compareTo(it.getImporteRefactura()));
        assertEquals(0, BigDecimal.ONE.compareTo(it.getCantidad()));
        assertEquals("443", doc.getCodigoCoberturaDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(1937, doc.getFacturaNumeroDetectado());
        assertTrue(doc.getColumnasFaltantesOpcionales().isEmpty());
        assertTrue(doc.isOrigenTabular());
        // La fila con importe 0 se conserva (el servicio la omite y la cuenta)
        assertEquals(0, doc.getItems().get(1).getDebitado().signum());
    }

    @Test
    void xlsConEncabezadoDesplazadoYOrdenDistinto() throws Exception {
        String[] enc = {"Imp. Debitado", "Código", "Fecha", "Carnet", "Paciente", "Plan", "Descripción", "Cant.", "MOTIVO DEBITO"};
        Object[][] datos = {{"50,25", "ABC1", "2025-03-10", "777", "GOMEZ", "P", "desc", 1, "1.1"}};
        DebitoDocumentoExtraidoDTO doc = parsear("x.xls", excel(new HSSFWorkbook(), 7, enc, datos));
        assertEquals(1, doc.getItems().size());
        assertEquals("777", doc.getItems().get(0).getSocio());
        assertEquals(LocalDate.of(2025, 3, 10), doc.getItems().get(0).getFecha());
        assertEquals(4, doc.getColumnasFaltantesOpcionales().size());
        assertTrue(doc.getColumnasFaltantesOpcionales().contains("COMENTARIO DEBITO"));
    }

    @Test
    void faltaObligatoriaDetiene() throws Exception {
        String[] enc = {"Carnet", "Paciente", "Plan", "Fecha", "Descripción", "Cant.", "MOTIVO DEBITO", "Imp. Debitado"};
        PlantillaUnificadaParser.PlantillaInvalidaException ex = assertThrows(
                PlantillaUnificadaParser.PlantillaInvalidaException.class,
                () -> parsear("x.xlsx", excel(new XSSFWorkbook(), 0, enc, new Object[][]{})));
        assertEquals(List.of("Código"), ex.getFaltantesObligatorias());
    }

    @Test
    void sinEncabezadoLanzaError() {
        byte[] csv = "hola;mundo\n1;2\n".getBytes(StandardCharsets.UTF_8);
        assertThrows(PlantillaUnificadaParser.PlantillaInvalidaException.class, () -> parsear("x.csv", csv));
    }

    @Test
    void csvPuntoYComaConTildesLatin1() throws Exception {
        String csv = String.join(";", ENC) + "\r\n"
                + "123;PÉREZ JUAN;P;15/03/2025;420101;Consulta;1;1.4;;1.500,50;;;\r\n"
                + ";;;;;;;;;;;;\r\n"
                + "TOTAL;;;;;;;;;1.500,50;;;\r\n";
        DebitoDocumentoExtraidoDTO doc = parsear("443 31-1937.csv", csv.getBytes(StandardCharsets.ISO_8859_1));
        assertEquals(1, doc.getItems().size());
        assertEquals("PÉREZ JUAN", doc.getItems().get(0).getPaciente());
        assertEquals(0, new BigDecimal("1500.50").compareTo(doc.getItems().get(0).getDebitado()));
        assertTrue(doc.getErroresFilas().isEmpty());
    }

    @Test
    void csvComaConComillasYBom() throws Exception {
        String csv = "\uFEFF" + String.join(",", ENC) + "\n"
                + "123,\"PEREZ, JUAN\",P,15-03-2025,420101,Consulta,1,1.4,,\"1500.50\",,,\n";
        DebitoDocumentoExtraidoDTO doc = parsear("a.csv", csv.getBytes(StandardCharsets.UTF_8));
        assertEquals(1, doc.getItems().size());
        assertEquals("PEREZ, JUAN", doc.getItems().get(0).getPaciente());
        assertEquals(0, new BigDecimal("1500.50").compareTo(doc.getItems().get(0).getDebitado()));
    }

    @Test
    void erroresPorFilaNoDetienenElResto() throws Exception {
        Object[][] datos = {
                {"1", "A", "P", "no-fecha", "C1", "d", 1, "1.1", "", "10", null, null, null},
                {"2", "B", "P", "15/03/2025", "C2", "d", 1, "1.1", "", "abc", null, null, null},
                {"", "C", "P", "15/03/2025", "C3", "d", 1, "1.1", "", "10", null, null, null},
                {"4", "D", "P", "15/03/2025", "", "d", 1, "1.1", "", "10", null, null, null},
                {"5", "E", "P", "15/03/2025", "C5", "d", 1, "", "", "10", null, null, null},
        };
        DebitoDocumentoExtraidoDTO doc = parsear("a.xlsx", excel(new XSSFWorkbook(), 0, ENC, datos));
        assertEquals(1, doc.getItems().size());
        assertEquals("5", doc.getItems().get(0).getSocio());
        assertEquals(4, doc.getErroresFilas().size());
        assertTrue(doc.getErroresFilas().get(0).startsWith("Fila 2"));
        // El motivo vacío avisa pero no rechaza
        assertTrue(doc.getAvisosFilas().stream().anyMatch(a -> a.contains("MOTIVO DEBITO")));
    }

    @Test
    void nombreLibreNoGeneraDiscrepancia() throws Exception {
        DebitoDocumentoExtraidoDTO doc = parsear("debitos_2025-03.xlsx", excel(new XSSFWorkbook(), 0, ENC, DATOS));
        assertNull(doc.getFacturaPtoVtaDetectado());
        assertNull(doc.getCodigoCoberturaDetectada());
    }

    @Test
    void nombreCon405DentroDeOtroNumeroNoDetectaCobertura405() throws Exception {
        DebitoDocumentoExtraidoDTO doc = parsear("31-4050.xlsx", excel(new XSSFWorkbook(), 0, ENC, DATOS));
        assertNull(doc.getCodigoCoberturaDetectada());
        assertFalse(AbstractDebitoParser.contieneCodigoCoberturaAislado("31-4050.xlsx", "405"));
        assertTrue(AbstractDebitoParser.contieneCodigoCoberturaAislado("405 31-1937.xlsx", "405"));
    }

    @Test
    void excelConservaCeroFinalEnCodigoMotivoYFechaSerialYRechazaNegativo() throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            Sheet sh = wb.createSheet("Datos");
            org.apache.poi.ss.usermodel.CellStyle estiloMot = wb.createCellStyle();
            estiloMot.setDataFormat(wb.createDataFormat().getFormat("0.00"));

            Row h = sh.createRow(0);
            for (int i = 0; i < ENC.length; i++) h.createCell(i).setCellValue(ENC[i]);

            Row r1 = sh.createRow(1);
            r1.createCell(0).setCellValue("12345/01");
            r1.createCell(1).setCellValue("PEREZ JUAN");
            r1.createCell(2).setCellValue("PLAN A");
            r1.createCell(3).setCellValue(45731); // 2025-03-15 serial Excel sin formato fecha
            r1.createCell(4).setCellValue("420101");
            r1.createCell(5).setCellValue("CONSULTA");
            r1.createCell(6).setCellValue(2);
            org.apache.poi.ss.usermodel.Cell cMot = r1.createCell(7);
            cMot.setCellValue(1.10);
            cMot.setCellStyle(estiloMot);
            r1.createCell(9).setCellValue(1500.00);

            Row r2 = sh.createRow(2);
            r2.createCell(0).setCellValue("99999/00");
            r2.createCell(1).setCellValue("LOPEZ ANA");
            r2.createCell(2).setCellValue("PLAN A");
            r2.createCell(3).setCellValue("15/03/2025");
            r2.createCell(4).setCellValue("420102");
            r2.createCell(5).setCellValue("OTRA");
            r2.createCell(6).setCellValue(1);
            r2.createCell(7).setCellValue("1.4");
            r2.createCell(9).setCellValue(-250.00);

            wb.write(bos);
            DebitoDocumentoExtraidoDTO doc = parsear("443 31-1937.xlsx", bos.toByteArray());
            assertEquals(1, doc.getItems().size());
            assertEquals("1.10", doc.getItems().get(0).getMotivoDebitoCodigoOperador());
            assertEquals("PLAN A", doc.getItems().get(0).getPlan());
            assertEquals(LocalDate.of(2025, 3, 15), doc.getItems().get(0).getFecha());
            assertEquals(0, new BigDecimal("2").compareTo(doc.getItems().get(0).getCantidad()));
            assertEquals(1, doc.getErroresFilas().size());
            assertTrue(doc.getErroresFilas().get(0).contains("negativo"));
        }
    }
}
