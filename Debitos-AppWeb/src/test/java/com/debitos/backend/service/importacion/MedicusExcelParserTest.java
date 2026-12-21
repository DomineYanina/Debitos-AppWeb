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

class MedicusExcelParserTest {

    private final MedicusExcelParser parser = new MedicusExcelParser();

    @Test
    void parsearConservaGrupoPrestacionComoCodigoPrestadorCuandoNomencladorVieneTruncado() throws Exception {
        byte[] xlsxBytes = crearExcelMedicus(new Object[][]{
            {"LIQUIDADA ", "S00108", "A-0031-00001948", 3106943, 289096273, 20260811, " ", 8807216007L,
                "GEMA, CARLOS ALBERTO                              ", "M0124389", "GADOVIST", 2550314,
                "GADOVIST (F.A.X 7.5 ML)", "A", 1, " ", " ", "0 / P", " ", "X", "464240.70", "464240.70", 0.0, "", ""},
            {"LIQUIDADA ", "S00108", "A-0031-00001948", 3106943, 289096918, 20260811, " ", 8807216007L,
                "GEMA, CARLOS ALBERTO                              ", 123420010, "Resonancia Magnetica Nuclear D", 1234200100,
                "RESONANCIA MAGNETICA NUCLEAR DE CEREBRO, CRANEO,CA", "A", 1, " ", " ", "1 / P", " ", "X", "137720.52", "137720.38", 0.14, "", ""},
            {"LIQUIDADA ", "S00108", "A-0031-00001948", 3106943, 289096923, 20260811, " ", 8807216007L,
                "GEMA, CARLOS ALBERTO                              ", 12342002, "Resonancia Magnetica Nuclear D", 12342002,
                "RESONANCIA MAGNETICA NUCLEAR DE COLUMNA CERVICAL.", "A", 1, " ", " ", "1 / P", " ", "X", "137720.52", "137720.38", 0.14, "", ""}
        });

        DebitoDocumentoExtraidoDTO doc = parser.parsear("461 31-1948.xlsx", new ByteArrayInputStream(xlsxBytes));

        assertNotNull(doc);
        assertEquals("461", doc.getCodigoCoberturaDetectada());
        assertEquals(2, doc.getItems().size(), "Debe incluir solo las 2 prestaciones con DIFERENCIA > 0");
        assertEquals(0, new BigDecimal("0.28").compareTo(doc.getTotalDebitadoArchivo()));

        DebitoItemExtraidoDTO cerebro = doc.getItems().get(0);
        assertEquals("8807216007", cerebro.getSocio());
        assertEquals("GEMA, CARLOS ALBERTO", cerebro.getPaciente());
        assertEquals(LocalDate.of(2026, 8, 11), cerebro.getFecha());
        assertEquals("123420010", cerebro.getCodigo());
        assertEquals("1234200100", cerebro.getCodigoPrestador(),
                "Debe conservar GRUPO O PRESTAC como codigoPrestador cuando difiere de NOMENCLADOR PRESTADOR");
        assertEquals(0, new BigDecimal("137720.52").compareTo(cerebro.getFacturado()));
        assertEquals(0, new BigDecimal("0.14").compareTo(cerebro.getDebitado()));

        DebitoItemExtraidoDTO columna = doc.getItems().get(1);
        assertEquals("12342002", columna.getCodigo());
        assertNull(columna.getCodigoPrestador(),
                "Cuando NOMENCLADOR PRESTADOR y GRUPO O PRESTAC son iguales, codigoPrestador debe ser null");
        assertEquals(0, new BigDecimal("0.14").compareTo(columna.getDebitado()));
    }

    private byte[] crearExcelMedicus(Object[][] filas) throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("LIQ_2717357_S00108-1");
            sheet.createRow(0).createCell(0).setCellValue("REPORTE DE LIQUIDACION DE UN COMPROBANTE");
            sheet.createRow(2).createCell(0).setCellValue("PRESTADOR: ");

            String[] headers = {
                "ESTADO", "COD. PRESTADOR", "NRO FACTURA", "COMPROB.INT.", "PRESTACION",
                "FECHA PRESTAC.", "ORDEN", "AFILIADO", "APELLIDO Y NOMBRE", "NOMENCLADOR PRESTADOR",
                "NOMBRE PRESTACION PRESTADOR", "GRUPO O PRESTAC", "NOMBRE PRESTACION", "AMB/INT",
                "CANTIDAD", "CONCEPTO", "MODIFICADORES", "MATRICULA PRESCRIP", "CODIGOS AUDITORIA",
                "IVA", "IMP.PRESENTADO", "IMP.SISTEMA", "DIFERENCIA", "REF. LINEA DE FACTURA", "OBSERVACIONES"
            };
            Row headerRow = sheet.createRow(4);
            for (int c = 0; c < headers.length; c++) {
                headerRow.createCell(c).setCellValue(headers[c]);
            }

            int rowNum = 6;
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
