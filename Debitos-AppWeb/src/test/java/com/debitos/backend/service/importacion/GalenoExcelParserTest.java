package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class GalenoExcelParserTest {

    private final GalenoExcelParser parser = new GalenoExcelParser();

    @Test
    void parsearCompletaObservacionesConColumnaObservacionDeGaleno() throws Exception {
        String[] headers = {
                "Fecha", "Asociado", "Apellido y Nombres", "Observación", "Edad", "Plan",
                "Practica", "", "Descripción", "Referencia", "Cantidad", "Importe"
        };
        byte[] xlsxBytes = crearExcelGaleno(headers, new Object[][]{
                {"11/08/2026", "1700147/2", "CACHAZA, ACOSTA FACUNDO",
                        "Importe difiere del valor pactado - Remitirse al Sector de Contrataciones.",
                        16, "PL300", "130107", "PLA", "DESTRUC.LESION DE PIEL.(MAS DE 5 ELEMEN)", "", 1, 5.13},
                {"21/08/2026", "1885331/0", "VALLE ABALSAMO, VANESA G.",
                        "Se debita según auditoría administrativa - INCLUIDO EN GASTOS",
                        41, "A221", "700208", "UNT", "MATERIAL DESCARTABLE", "", 2, 12851.96},
                {"25/08/2026", "2377648/2", "GARCIA, EMILIA JULIETA",
                        "   ",
                        3, "A221", "999", "UNU", "URGENCIAS. RECARGO POR CADA DETERMINACIO", "", 1, 0.82}
        });

        DebitoDocumentoExtraidoDTO doc = parser.parsear("770 31-1945.xlsx", new ByteArrayInputStream(xlsxBytes));

        assertNotNull(doc);
        assertEquals("770", doc.getCodigoCoberturaDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(1945, doc.getFacturaNumeroDetectado());
        assertEquals(3, doc.getItems().size());
        assertEquals(0, new BigDecimal("12857.91").compareTo(doc.getTotalDebitadoArchivo()));

        DebitoItemExtraidoDTO primero = doc.getItems().get(0);
        assertEquals(LocalDate.of(2026, 8, 11), primero.getFecha());
        assertEquals("1700147/2", primero.getSocio());
        assertEquals("CACHAZA, ACOSTA FACUNDO", primero.getPaciente());
        assertEquals("130107", primero.getCodigo());
        assertEquals(0, new BigDecimal("5.13").compareTo(primero.getDebitado()));
        assertEquals("Importe difiere del valor pactado - Remitirse al Sector de Contrataciones.", primero.getMotivoTexto());
        assertEquals("Importe difiere del valor pactado - Remitirse al Sector de Contrataciones.", primero.getObservaciones());

        DebitoItemExtraidoDTO segundo = doc.getItems().get(1);
        assertEquals("Se debita según auditoría administrativa - INCLUIDO EN GASTOS", segundo.getMotivoTexto());
        assertEquals("Se debita según auditoría administrativa - INCLUIDO EN GASTOS", segundo.getObservaciones());

        DebitoItemExtraidoDTO tercero = doc.getItems().get(2);
        assertNull(tercero.getMotivoTexto());
        assertNull(tercero.getObservaciones());
    }

    @Test
    void parsearPriorizaColumnaComentarioYUsaObservacionComoRespaldo() throws Exception {
        String[] headers = {
                "Fecha", "Asociado", "Apellido y Nombres", "Observación", "Edad", "Plan",
                "Practica", "", "Descripción", "Referencia", "Cantidad", "Importe", "Comentario"
        };
        byte[] xlsxBytes = crearExcelGaleno(headers, new Object[][]{
                {"25/08/2026", "1751612/2", "MANISERA, NOELIA MARGARITA",
                        "Importe difiere del valor pactado - Remitirse al Sector de Contrataciones.",
                        47, "TEL1", "999", "UNU", "URGENCIAS", "", 2, 33.64, "Comentario específico auditor"},
                {"25/08/2026", "2333821/1", "CELICO BUSTOS, BENJAMIN",
                        "Se debita según auditoría administrativa - INCLUIDO EN GASTOS",
                        9, "C430", "700208", "UNT", "MATERIAL DESCARTABLE", "", 1, 117.38, ""}
        });

        DebitoDocumentoExtraidoDTO doc = parser.parsear("770 31-1945.xlsx", new ByteArrayInputStream(xlsxBytes));

        assertEquals(2, doc.getItems().size());
        assertEquals("Comentario específico auditor", doc.getItems().get(0).getObservaciones());
        assertEquals("Importe difiere del valor pactado - Remitirse al Sector de Contrataciones.", doc.getItems().get(0).getMotivoTexto());

        assertEquals("Se debita según auditoría administrativa - INCLUIDO EN GASTOS", doc.getItems().get(1).getObservaciones());
        assertEquals("Se debita según auditoría administrativa - INCLUIDO EN GASTOS", doc.getItems().get(1).getMotivoTexto());
    }

    @Test
    void soportaReconoceArchivoExcelConHintDeCobertura770() {
        assertTrue(parser.soporta("detalle_debitos.xlsx", new byte[0], "770"));
        assertTrue(parser.soporta("detalle_debitos.xls", new byte[0], " 770 "));
        assertTrue(parser.soporta("770 31-1945.xlsx", new byte[0]));
        assertFalse(parser.soporta("detalle_debitos.pdf", new byte[0], "770"));
        assertFalse(parser.soporta("detalle_debitos.xlsx", new byte[0], "443"));
    }

    private byte[] crearExcelGaleno(String[] headers, Object[][] filas) throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("A-0031-00001945");
            Row headerRow = sheet.createRow(0);
            for (int c = 0; c < headers.length; c++) {
                headerRow.createCell(c).setCellValue(headers[c]);
            }

            int rowNum = 1;
            for (Object[] fila : filas) {
                Row r = sheet.createRow(rowNum++);
                for (int c = 0; c < fila.length; c++) {
                    Object val = fila[c];
                    if (val instanceof Number n) {
                        r.createCell(c).setCellValue(n.doubleValue());
                    } else if (val != null) {
                        r.createCell(c).setCellValue(val.toString());
                    }
                }
            }

            wb.write(baos);
            return baos.toByteArray();
        }
    }
}
