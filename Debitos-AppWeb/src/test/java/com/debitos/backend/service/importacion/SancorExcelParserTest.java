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

class SancorExcelParserTest {

    private final SancorExcelParser parser = new SancorExcelParser();

    @Test
    void parseaPlanillaSancorCompactaSinColumnasEspaciadorasYConColumnasRefactura() throws Exception {
        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("planillaDebito");

            Row header = sheet.createRow(0);
            String[] cols = {
                    "Nro. AC", "Nombre Medico Efector", "Tipo", "Nro.", "Nro.", "Plan", "Condición", "Nombre",
                    "Fecha", "Prestación Sancor", "Prestación Prestador", "Descripción",
                    "Facturada", "Debitada", "Abonada", "Facturado", "Debitado", "Abonado",
                    "Motivo", "Descripción", "Observaciones",
                    "MOTIVO DE DEBITO", "MOTIVO DE REFACTURA", "COMENTARIO REFACTUA", "IMPORTE REFACTURA "
            };
            for (int i = 0; i < cols.length; i++) {
                header.createCell(i).setCellValue(cols[i]);
            }

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue(17832);
            r1.createCell(1).setCellValue("OBREDOR, CARLOS MARTIN");
            r1.createCell(2).setCellValue(57);
            r1.createCell(3).setCellValue(135257567);
            r1.createCell(4).setCellValue("2425377/0");
            r1.createCell(5).setCellValue("F800");
            r1.createCell(6).setCellValue("NO GRAV");
            r1.createCell(7).setCellValue("DRABENCHE, SEBASTIAN JORGE");
            r1.createCell(8).setCellValue("08/08/2026");
            r1.createCell(9).setCellValue("650000 - MD");
            r1.createCell(10).setCellValue("-");
            r1.createCell(11).setCellValue("MATERIAL DESCARTABLE.");
            r1.createCell(12).setCellValue(1);
            r1.createCell(13).setCellValue(1);
            r1.createCell(14).setCellValue(0);
            r1.createCell(15).setCellValue(5714.24);
            r1.createCell(16).setCellValue(5714.24);
            r1.createCell(17).setCellValue(0);
            r1.createCell(18).setCellValue(81194);
            r1.createCell(19).setCellValue("MOTIVO DE PRUEBA");
            r1.createCell(20).setCellValue("-");
            r1.createCell(21).setCellValue("2.9");
            r1.createCell(22).setCellValue("2.11");
            r1.createCell(23).setCellValue("NO SE ACEPTA DÉBITO");
            r1.createCell(24).setCellValue(5714.24);

            // Fila con débito real pero sin IMPORTE REFACTURA (debe conservarse con su debitado real)
            Row r2 = sheet.createRow(2);
            r2.createCell(0).setCellValue(30168);
            r2.createCell(1).setCellValue("INSTITUTOS MEDICOS S A");
            r2.createCell(2).setCellValue(57);
            r2.createCell(3).setCellValue(135252547);
            r2.createCell(4).setCellValue("396020/0");
            r2.createCell(5).setCellValue("F800");
            r2.createCell(6).setCellValue("NO GRAV");
            r2.createCell(7).setCellValue("TULA, MARIANO MARCELO");
            r2.createCell(8).setCellValue("08/08/2026");
            r2.createCell(9).setCellValue("340302 - NM");
            r2.createCell(10).setCellValue("-");
            r2.createCell(11).setCellValue("RADIOGRAFIA DE TORAX");
            r2.createCell(12).setCellValue(1);
            r2.createCell(13).setCellValue(1);
            r2.createCell(14).setCellValue(0);
            r2.createCell(15).setCellValue(5243.23);
            r2.createCell(16).setCellValue(5243.23);
            r2.createCell(17).setCellValue(0);
            r2.createCell(18).setCellValue(80526);
            r2.createCell(20).setCellValue("COD. 340302 S/ DIAG");
            r2.createCell(21).setCellValue("2.9");

            // Pie de planilla Sancor
            sheet.createRow(3).createCell(0).setCellValue("DÉBITOS INDICADOS");
            sheet.createRow(4).createCell(0).setCellValue("MOTIVO DE DÉBITO");

            wb.write(baos);
            xlsx = baos.toByteArray();
        }

        DebitoDocumentoExtraidoDTO doc = parser.parsear("405 31-3751 (1).xlsx", new ByteArrayInputStream(xlsx));

        assertTrue(doc.isColumnaMotivoDebitoDetectada());
        assertTrue(doc.isColumnaMotivoRefacturaDetectada());
        assertTrue(doc.isColumnaComentarioRefacturaDetectada());
        assertTrue(doc.isColumnaImporteRefacturaDetectada());
        assertEquals(2, doc.getItems().size());
        assertEquals(0, new BigDecimal("10957.47").compareTo(doc.getTotalDebitadoArchivo()));

        DebitoItemExtraidoDTO it1 = doc.getItems().get(0);
        assertEquals("OBREDOR, CARLOS MARTIN", it1.getMedico());
        assertEquals("2425377/0", it1.getSocio());
        assertEquals("DRABENCHE, SEBASTIAN JORGE", it1.getPaciente());
        assertEquals(LocalDate.of(2026, 8, 8), it1.getFecha());
        assertEquals("650000 - MD", it1.getCodigo());
        assertEquals("-", it1.getCodigoPrestador());
        assertEquals("MATERIAL DESCARTABLE.", it1.getDescripcion());
        assertEquals(0, new BigDecimal("5714.24").compareTo(it1.getFacturado()));
        assertEquals(0, new BigDecimal("5714.24").compareTo(it1.getDebitado()));
        assertEquals(0, BigDecimal.ZERO.compareTo(it1.getAbonado()));
        assertEquals("81194", it1.getMotivoCodigo());
        assertEquals("MOTIVO DE PRUEBA", it1.getMotivoTexto());
        assertEquals("2.9", it1.getMotivoDebitoCodigoOperador());
        assertEquals("2.11", it1.getMotivoRefacturaTexto());
        assertEquals("NO SE ACEPTA DÉBITO", it1.getComentarioRefactura());
        assertEquals(0, new BigDecimal("5714.24").compareTo(it1.getImporteRefactura()));

        DebitoItemExtraidoDTO it2 = doc.getItems().get(1);
        assertEquals("396020/0", it2.getSocio());
        assertEquals("TULA, MARIANO MARCELO", it2.getPaciente());
        assertEquals(LocalDate.of(2026, 8, 8), it2.getFecha());
        assertEquals("340302 - NM", it2.getCodigo());
        assertEquals(0, new BigDecimal("5243.23").compareTo(it2.getDebitado()));
        assertNull(it2.getImporteRefactura());
    }

    @Test
    void parseaPlanillaSancorOriginalConEncabezadoAgrupadoYDesplazamiento() throws Exception {
        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("planillaDebito");

            Row rFac = sheet.createRow(3);
            rFac.createCell(4).setCellValue("FACTURA NRO. :");
            rFac.createCell(8).setCellValue("B00031-00003799");

            Row rGroup = sheet.createRow(14);
            rGroup.createCell(0).setCellValue("EFECTOR");
            rGroup.createCell(3).setCellValue("AUTORIZACIÓN");
            rGroup.createCell(7).setCellValue("SOCIO");

            // Formato Sancor real sin columna A vacía (Nro. AC en col 0)
            Row rHdr = sheet.createRow(15);
            rHdr.createCell(0).setCellValue("Nro. AC");
            rHdr.createCell(1).setCellValue("Nombre Medico Efector");
            rHdr.createCell(3).setCellValue("Tipo");
            rHdr.createCell(5).setCellValue("Nro.");
            rHdr.createCell(7).setCellValue("Nro.");
            rHdr.createCell(12).setCellValue("Nombre");
            rHdr.createCell(13).setCellValue("Fecha");
            rHdr.createCell(15).setCellValue("Prestación Sancor");
            rHdr.createCell(18).setCellValue("Descripción");
            rHdr.createCell(22).setCellValue("Facturado");
            rHdr.createCell(23).setCellValue("Debitado");
            rHdr.createCell(24).setCellValue("Abonado");
            rHdr.createCell(25).setCellValue("Motivo");
            rHdr.createCell(26).setCellValue("Descripción");
            rHdr.createCell(27).setCellValue("Observaciones");

            Row r1 = sheet.createRow(16);
            r1.createCell(0).setCellValue(4611);
            r1.createCell(1).setCellValue("PIBERNUS, JOSE LUIS");
            r1.createCell(3).setCellValue(57);
            r1.createCell(5).setCellValue(137541055);
            r1.createCell(7).setCellValue("382719/3");
            r1.createCell(12).setCellValue("MARTINEZ ANASTASIO, DANTE");
            r1.createCell(13).setCellValue("06/10/2026");
            r1.createCell(15).setCellValue("420101 - NM");
            r1.createCell(18).setCellValue("CONSULTA EN CONSULTORIO");
            r1.createCell(22).setCellValue(23219.70);
            r1.createCell(23).setCellValue(769.77);
            r1.createCell(24).setCellValue(22449.93);
            r1.createCell(25).setCellValue(80315);
            r1.createCell(26).setCellValue("DEBITAMOS- DIFERENCIA CON EL FACTURADO");
            r1.createCell(27).setCellValue("-");

            wb.write(baos);
            xlsx = baos.toByteArray();
        }

        DebitoDocumentoExtraidoDTO doc = parser.parsear("405 31-3799.xlsx", new ByteArrayInputStream(xlsx));

        assertEquals("B", doc.getFacturaLetraDetectada());
        assertEquals(31, doc.getFacturaPtoVtaDetectado());
        assertEquals(3799, doc.getFacturaNumeroDetectado());
        assertEquals(1, doc.getItems().size());

        DebitoItemExtraidoDTO it = doc.getItems().get(0);
        assertEquals("PIBERNUS, JOSE LUIS", it.getMedico());
        assertEquals("382719/3", it.getSocio());
        assertEquals("MARTINEZ ANASTASIO, DANTE", it.getPaciente());
        assertEquals(LocalDate.of(2026, 10, 6), it.getFecha());
        assertEquals("420101 - NM", it.getCodigo());
        assertEquals("CONSULTA EN CONSULTORIO", it.getDescripcion());
        assertEquals(0, new BigDecimal("23219.7").compareTo(it.getFacturado()));
        assertEquals(0, new BigDecimal("769.77").compareTo(it.getDebitado()));
        assertEquals("80315", it.getMotivoCodigo());
        assertEquals("DEBITAMOS- DIFERENCIA CON EL FACTURADO", it.getMotivoTexto());
    }
}
