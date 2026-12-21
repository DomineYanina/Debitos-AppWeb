package com.debitos.backend.service;

import com.debitos.backend.dto.admin.FiltroExtraccionDebitosDTO;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;

import javax.sql.DataSource;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminReportesDebitosServiceTest {

    @Mock
    private JdbcTemplate jdbcTemplate;

    @Mock
    private DataSource dataSource;

    private AdminReportesDebitosService service;

    @BeforeEach
    void setUp() {
        when(jdbcTemplate.getDataSource()).thenReturn(dataSource);
        service = new AdminReportesDebitosService(jdbcTemplate);
    }

    @Test
    @DisplayName("normalizarYValidarFiltro calcula rango de fechas completo para YYYY-MM y deduplica coberturas")
    void testNormalizarFiltroValido() {
        FiltroExtraccionDebitosDTO dto = new FiltroExtraccionDebitosDTO();
        dto.setTodosLosPeriodos(false);
        dto.setPeriodoDesde("2026-02");
        dto.setPeriodoHasta("2026-04");
        dto.setCodigosCobertura(List.of(" 405 ", "776", "405", ""));
        dto.setTipoRegistro("Internados");

        AdminReportesDebitosService.FiltroNormalizado norm = service.normalizarYValidarFiltro(dto);

        assertFalse(norm.todosLosPeriodos);
        assertEquals(LocalDate.of(2026, 2, 1), norm.fechaDesde);
        assertEquals(LocalDate.of(2026, 4, 30), norm.fechaHasta);
        assertEquals(List.of("405", "776"), norm.codigosCobertura);
        assertEquals("INTERNADOS", norm.tipoRegistro);

        MapSqlParameterSource params = new MapSqlParameterSource();
        String where = service.construirClausulasWhere(norm, params);
        assertTrue(where.contains(":fechaDesde"));
        assertTrue(where.contains(":fechaHasta"));
        assertTrue(where.contains("IN (:codigosCobertura)"));
        assertTrue(where.contains("LIKE 'INTERN%'"));
        assertEquals(LocalDate.of(2026, 2, 1), params.getValue("fechaDesde"));
        assertEquals(List.of("405", "776"), params.getValue("codigosCobertura"));
    }

    @Test
    @DisplayName("normalizarYValidarFiltro rechaza rango invertido periodoDesde > periodoHasta")
    void testFiltroRangoInvertidoLanzaExcepcion() {
        FiltroExtraccionDebitosDTO dto = new FiltroExtraccionDebitosDTO();
        dto.setTodosLosPeriodos(false);
        dto.setPeriodoDesde("2026-10");
        dto.setPeriodoHasta("2026-05");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.normalizarYValidarFiltro(dto));
        assertTrue(ex.getMessage().contains("no puede ser posterior"));
    }

    @Test
    @DisplayName("construirClausulasWhere en modo todosLosPeriodos omite filtros de fecha")
    void testModoHistoricoCompleto() {
        FiltroExtraccionDebitosDTO dto = new FiltroExtraccionDebitosDTO();
        dto.setTodosLosPeriodos(true);
        dto.setPeriodoDesde("2026-01");
        dto.setPeriodoHasta("2026-02");
        dto.setTipoRegistro("AMBULATORIOS");

        AdminReportesDebitosService.FiltroNormalizado norm = service.normalizarYValidarFiltro(dto);
        MapSqlParameterSource params = new MapSqlParameterSource();
        String where = service.construirClausulasWhere(norm, params);

        assertTrue(norm.todosLosPeriodos);
        assertFalse(where.contains(":fechaDesde"));
        assertFalse(where.contains(":fechaHasta"));
        assertTrue(where.contains("LIKE 'AMBULAT%'"));
        assertTrue(service.construirNombreArchivo(norm).startsWith("Debitos_Trabajados_Historico_"));
    }

    @Test
    @DisplayName("escribirExcelDesdeFilas genera XLSX estilo Tablero con 65 columnas, Estado NC, totales y ceros a la izquierda como texto")
    void testGeneracionExcelEstiloTablero() throws Exception {
        FiltroExtraccionDebitosDTO dto = new FiltroExtraccionDebitosDTO();
        dto.setTodosLosPeriodos(false);
        dto.setPeriodoDesde("2026-08");
        dto.setPeriodoHasta("2026-09");
        dto.setCodigosCobertura(List.of("405", "776"));
        dto.setTipoRegistro("TODOS");

        AdminReportesDebitosService.FiltroNormalizado norm = service.normalizarYValidarFiltro(dto);
        AdminReportesDebitosService.TotalesReporte totales = new AdminReportesDebitosService.TotalesReporte();
        totales.totalRegistros = 2;
        totales.cantidadConNc = 1;
        totales.cantidadSinNc = 1;
        totales.sumaDebitado = new BigDecimal("1500.50");
        totales.sumaRefactura = new BigDecimal("1000.00");
        totales.sumaCantidad = 3.0;
        totales.sumaTotal = new BigDecimal("2500.00");
        totales.sumaFacturaDebe = new BigDecimal("50000.00");

        AdminReportesDebitosService.ContextoExportacion ctx = new AdminReportesDebitosService.ContextoExportacion(
                norm, totales, List.of("SANCOR SALUD", "OSPTV"), "Debitos_Trabajados_2026-08_a_2026-09.xlsx"
        );

        // Fila 1: Con NC asociada
        Object[] filaConNc = new Object[AdminReportesDebitosService.TOTAL_COLUMNAS];
        filaConNc[0] = "Falta informe";
        filaConNc[1] = new BigDecimal("1000.00");
        filaConNc[2] = "NO (Refacturable)";
        filaConNc[4] = new BigDecimal("1000.00");
        filaConNc[6] = "MariaWeiner";
        filaConNc[9] = Date.valueOf(LocalDate.of(2026, 9, 15));
        filaConNc[10] = "NC asociada";
        filaConNc[11] = "NC";
        filaConNc[12] = "B";
        filaConNc[13] = "0031";
        filaConNc[14] = "00000884";
        filaConNc[15] = Date.valueOf(LocalDate.of(2026, 9, 20));
        filaConNc[16] = Date.valueOf(LocalDate.of(2026, 9, 1));
        filaConNc[17] = new BigDecimal("0.00");
        filaConNc[18] = new BigDecimal("1000.00");
        filaConNc[19] = "Ambulatorios";
        filaConNc[20] = "776";
        filaConNc[21] = "OSPTV";
        filaConNc[22] = Date.valueOf(LocalDate.of(2026, 9, 5));
        filaConNc[28] = 2;
        filaConNc[38] = new BigDecimal("1500.00");
        filaConNc[39] = "PEREZ JUAN";
        filaConNc[57] = "FAC";
        filaConNc[58] = "B";
        filaConNc[59] = "0031";
        filaConNc[60] = "00003770";
        filaConNc[63] = new BigDecimal("30000.00");
        filaConNc[64] = BigDecimal.ZERO;

        // Fila 2: Pendiente de asociar NC (datos comprobante NC vacíos, cobertura/modalidad por fallback desde factura)
        Object[] filaSinNc = new Object[AdminReportesDebitosService.TOTAL_COLUMNAS];
        filaSinNc[0] = "Error de carga";
        filaSinNc[1] = new BigDecimal("500.50");
        filaSinNc[2] = "SÍ (Pérdida)";
        filaSinNc[4] = BigDecimal.ZERO;
        filaSinNc[6] = "NataliaMartinez";
        filaSinNc[10] = "Pendiente de asociar NC";
        filaSinNc[19] = "Internados";
        filaSinNc[20] = "405";
        filaSinNc[21] = "SANCOR SALUD";
        filaSinNc[28] = 1;
        filaSinNc[38] = new BigDecimal("1000.00");
        filaSinNc[39] = "GOMEZ ANA";
        filaSinNc[57] = "FCE";
        filaSinNc[58] = "A";
        filaSinNc[59] = "0030";
        filaSinNc[60] = "00001915";
        filaSinNc[63] = new BigDecimal("20000.00");
        filaSinNc[64] = BigDecimal.ZERO;

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        service.escribirExcelDesdeFilas(List.of(filaConNc, filaSinNc), ctx, baos);

        try (XSSFWorkbook wb = new XSSFWorkbook(new ByteArrayInputStream(baos.toByteArray()))) {
            XSSFSheet sheet = wb.getSheet("Detalle de Prestaciones");
            assertNotNull(sheet);

            // Banner título y subtítulo
            assertTrue(sheet.getRow(0).getCell(0).getStringCellValue().contains("DÉBITOS TRABAJADOS"));
            assertTrue(sheet.getRow(1).getCell(0).getStringCellValue().contains("08/2026 a 09/2026"));

            // Super-encabezados
            assertEquals("INFORMACIÓN DE NOTA DE CRÉDITO Y DÉBITO", sheet.getRow(3).getCell(0).getStringCellValue());
            assertEquals("INFORMACIÓN DE PRESTACIÓN Y FACTURACIÓN", sheet.getRow(3).getCell(22).getStringCellValue());

            // 65 encabezados exactos
            Row headerRow = sheet.getRow(4);
            assertEquals(65, AdminReportesDebitosService.HEADERS.length);
            assertEquals("Motivo de Débito", headerRow.getCell(0).getStringCellValue());
            assertEquals("Estado NC", headerRow.getCell(10).getStringCellValue());
            assertEquals("NC - Tipo", headerRow.getCell(11).getStringCellValue());
            assertEquals("Fecha de Prestación", headerRow.getCell(22).getStringCellValue());
            assertEquals("Factura - Haber ($)", headerRow.getCell(64).getStringCellValue());

            // Fila TOTAL GENERAL (fila 6 -> índice 5)
            Row totalRow = sheet.getRow(5);
            assertEquals("TOTAL GENERAL (2 Registros)", totalRow.getCell(0).getStringCellValue());
            assertEquals(1500.50, totalRow.getCell(1).getNumericCellValue(), 0.001);
            assertEquals(1000.00, totalRow.getCell(4).getNumericCellValue(), 0.001);
            assertEquals(3.0, totalRow.getCell(28).getNumericCellValue(), 0.001);
            assertEquals(50000.00, totalRow.getCell(63).getNumericCellValue(), 0.001);

            // Fila de datos 1 (Con NC): verificar texto con ceros a la izquierda
            Row r1 = sheet.getRow(6);
            assertEquals("NC asociada", r1.getCell(10).getStringCellValue());
            Cell ptoNc = r1.getCell(13);
            Cell numNc = r1.getCell(14);
            assertEquals(CellType.STRING, ptoNc.getCellType());
            assertEquals("0031", ptoNc.getStringCellValue());
            assertEquals(CellType.STRING, numNc.getCellType());
            assertEquals("00000884", numNc.getStringCellValue());
            assertEquals("15/09/2026", r1.getCell(9).getStringCellValue());

            // Fila de datos 2 (Pendiente de asociar NC): campos comprobante NC vacíos, cobertura/modalidad completos
            Row r2 = sheet.getRow(7);
            assertEquals("Pendiente de asociar NC", r2.getCell(10).getStringCellValue());
            assertEquals(CellType.BLANK, r2.getCell(11).getCellType());
            assertEquals(CellType.BLANK, r2.getCell(17).getCellType());
            assertEquals("Internados", r2.getCell(19).getStringCellValue());
            assertEquals("405", r2.getCell(20).getStringCellValue());
            assertEquals("SANCOR SALUD", r2.getCell(21).getStringCellValue());
            assertEquals("0030", r2.getCell(59).getStringCellValue());
            assertEquals("00001915", r2.getCell(60).getStringCellValue());
        }
    }
}
