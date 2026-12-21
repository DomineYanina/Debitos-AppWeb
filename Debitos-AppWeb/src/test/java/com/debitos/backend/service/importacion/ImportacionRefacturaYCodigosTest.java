package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoConciliadoItemDTO;
import com.debitos.backend.dto.importacion.ResumenConciliacionDebitosDTO;
import com.debitos.backend.model.AmbLiquidado;
import com.debitos.backend.model.Cabecera;
import com.debitos.backend.repository.AmbLiquidadoRepository;
import com.debitos.backend.repository.CabeceraRepository;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
@TestPropertySource(properties = "debitos.import.parsers-legacy-tabulares=true")
class ImportacionRefacturaYCodigosTest {

    @Autowired
    private ConciliacionDebitosService conciliacionService;

    @Autowired
    private CabeceraRepository cabeceraRepository;

    @Autowired
    private AmbLiquidadoRepository ambLiquidadoRepository;

    @Test
    void excelGenericoTraduceCodigosDebitoYRefacturaConImporteVacioYCodigosInvalidos() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FAC");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(555001);
        cab.setCodigoCobertura("999");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado p1 = crearPrestacion(cab, "1001/00", "PEREZ, JUAN", LocalDate.of(2026, 9, 10), "420101", 10000.00);
        AmbLiquidado p2 = crearPrestacion(cab, "1002/00", "GOMEZ, ANA", LocalDate.of(2026, 9, 11), "420102", 8000.00);
        AmbLiquidado p3 = crearPrestacion(cab, "1003/00", "LOPEZ, LUIS", LocalDate.of(2026, 9, 12), "420103", 5000.00);

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Debitos");
            CellStyle textNumStyle = wb.createCellStyle();
            textNumStyle.setDataFormat(wb.createDataFormat().getFormat("0.00"));

            Row header = sheet.createRow(0);
            String[] cols = {"Socio", "Paciente", "Fecha", "Codigo", "Facturado", "Debitado",
                    "Observaciones", "Motivo", "Motivo de Débito",
                    "Motivo de Refactura", "Comentario Refactura", "Importe Refactura"};
            for (int i = 0; i < cols.length; i++) {
                header.createCell(i).setCellValue(cols[i]);
            }

            // Fila 1: Código 1.3 (texto) + Refactura 2.1 con importe 3500 y comentario, conservando comentario y motivo originales del financiador
            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("1001/00");
            r1.createCell(1).setCellValue("PEREZ, JUAN");
            r1.createCell(2).setCellValue("10/09/2026");
            r1.createCell(3).setCellValue("420101");
            r1.createCell(4).setCellValue(10000.00);
            r1.createCell(5).setCellValue(3500.00);
            r1.createCell(6).setCellValue("Obs original financiador");
            r1.createCell(7).setCellValue("Texto original financiador");
            r1.createCell(8).setCellValue("1.3");
            r1.createCell(9).setCellValue("2.1");
            r1.createCell(10).setCellValue("Adjunta derivación firmada");
            r1.createCell(11).setCellValue(3500.00);

            // Fila 2: Código 1.10 numérico formateado 0.00 (no debe confundirse con 1.1!) + Refactura 1.3 SIN Importe Refactura (vacío -> null)
            Row r2 = sheet.createRow(2);
            r2.createCell(0).setCellValue("1002/00");
            r2.createCell(1).setCellValue("GOMEZ, ANA");
            r2.createCell(2).setCellValue("11/09/2026");
            r2.createCell(3).setCellValue("420102");
            r2.createCell(4).setCellValue(8000.00);
            r2.createCell(5).setCellValue(8000.00);
            r2.createCell(6).setCellValue("Obs fila 2");
            Cell cMotDeb = r2.createCell(8);
            cMotDeb.setCellValue(1.10);
            cMotDeb.setCellStyle(textNumStyle);
            r2.createCell(9).setCellValue("1.3");
            r2.createCell(10).setCellValue("Facturado en término");
            // Col 11 vacía adrede

            // Fila 3: Códigos inválidos en ambos (deben quedar null y con flag de error)
            Row r3 = sheet.createRow(3);
            r3.createCell(0).setCellValue("1003/00");
            r3.createCell(1).setCellValue("LOPEZ, LUIS");
            r3.createCell(2).setCellValue("12/09/2026");
            r3.createCell(3).setCellValue("420103");
            r3.createCell(4).setCellValue(5000.00);
            r3.createCell(5).setCellValue(5000.00);
            r3.createCell(8).setCellValue("99.9");
            r3.createCell(9).setCellValue("88.8");

            wb.write(out);
            xlsx = out.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "generico_refactura.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());
        assertEquals(3, res.getItems().size());
        assertTrue(res.getColumnasFaltantesArchivo().isEmpty());
        assertEquals(1, res.getCantidadCodigosDebitoInvalidos());
        assertEquals(1, res.getCantidadCodigosRefacturaInvalidos());

        DebitoConciliadoItemDTO it1 = res.getItems().get(0);
        assertEquals(p1.getId(), it1.getIdAmbLiquidado());
        assertEquals("Coseguro no cobrado/ No descontado", it1.getMotivoHomologado());
        assertEquals("Obs original financiador", it1.getComentarios());
        assertEquals("Texto original financiador", it1.getMotivoOriginal());
        assertFalse(Boolean.TRUE.equals(it1.getMotivoCodigoInvalido()));
        assertEquals("Ajuste por demora en alta medica por pedido de derivación", it1.getMotivoRefacturaHomologado());
        assertFalse(Boolean.TRUE.equals(it1.getMotivoRefacturaCodigoInvalido()));
        assertEquals("Adjunta derivación firmada", it1.getComentarioRefactura());
        assertEquals(0, new BigDecimal("3500.00").compareTo(it1.getImporteRefactura()));

        DebitoConciliadoItemDTO it2 = res.getItems().get(1);
        assertEquals(p2.getId(), it2.getIdAmbLiquidado());
        assertEquals("Falta de autorización/Token", it2.getMotivoHomologado());
        assertEquals("Facturado en tiempo y forma", it2.getMotivoRefacturaHomologado());
        assertEquals("Facturado en término", it2.getComentarioRefactura());
        assertNull(it2.getImporteRefactura(), "Importe Refactura vacío en Excel debe mantenerse null");

        DebitoConciliadoItemDTO it3 = res.getItems().get(2);
        assertEquals(p3.getId(), it3.getIdAmbLiquidado());
        assertNull(it3.getMotivoHomologado());
        assertTrue(Boolean.TRUE.equals(it3.getMotivoCodigoInvalido()));
        assertNull(it3.getMotivoRefacturaHomologado());
        assertTrue(Boolean.TRUE.equals(it3.getMotivoRefacturaCodigoInvalido()));
    }

    @Test
    void csvOsdeDetectaColumnasDeRefacturaYNoConfundeMotivos() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FAC");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(555002);
        cab.setCodigoCobertura("443");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado p1 = crearPrestacion(cab, "2001/00", "SOSA, MARIA", LocalDate.of(2026, 9, 15), "420101", 12000.00);

        String csv = "AFILIADO;NOMBRE AFILIADO;FECHA CONSUMO;CODIGO;NOMBRE;IMPORTE FACTURADO;IMPORTE LIQUIDADO;DIFERENCIA;MOTIVO;COMENTARIO DEBITO;Motivo de Débito;Motivo de Refactura;Comentario Refactura;Importe Refactura\n" +
                "2001/00;SOSA, MARIA;15/09/2026;420101;CONSULTA;12000.00;7000.00;5000.00;Texto original OSDE;Comentario OSDE original;1.5;1.2;Corresponde coseguro;4500.00\n";

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "443 31-555002.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8));

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());
        assertEquals(1, res.getItems().size());
        assertTrue(res.getColumnasFaltantesArchivo().isEmpty());

        DebitoConciliadoItemDTO it = res.getItems().get(0);
        assertEquals(p1.getId(), it.getIdAmbLiquidado());
        assertEquals("Diferencia de coseguro", it.getMotivoHomologado());
        assertEquals("Comentario OSDE original", it.getComentarios());
        assertEquals("Texto original OSDE", it.getMotivoOriginal());
        assertEquals("Ajuste de coseguro mal debitado", it.getMotivoRefacturaHomologado());
        assertEquals("Corresponde coseguro", it.getComentarioRefactura());
        assertEquals(0, new BigDecimal("4500.00").compareTo(it.getImporteRefactura()));
    }

    @Test
    void galenoExcelNoConfundeColumnasRefacturaConColumnasDebito() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(555003);
        cab.setCodigoCobertura("770");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado p1 = crearPrestacion(cab, "3001/00", "RUIZ, CARLOS", LocalDate.of(2026, 9, 18), "420101", 9000.00);

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Galeno");
            Row header = sheet.createRow(0);
            String[] cols = {"Fecha", "Asociado", "Apellido y Nombres", "Observacion", "Practica", "Descripcion",
                    "Importe Debitado", "Motivo de Débito", "Motivo de Refactura", "Comentario Refactura", "Importe Refactura"};
            for (int i = 0; i < cols.length; i++) {
                header.createCell(i).setCellValue(cols[i]);
            }

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("18/09/2026");
            r1.createCell(1).setCellValue("3001/00");
            r1.createCell(2).setCellValue("RUIZ, CARLOS");
            r1.createCell(3).setCellValue("Arancel pactado distinto");
            r1.createCell(4).setCellValue("420101");
            r1.createCell(5).setCellValue("CONSULTA");
            r1.createCell(6).setCellValue(2000.00);
            r1.createCell(7).setCellValue("3.7");
            r1.createCell(8).setCellValue("3.4");
            r1.createCell(9).setCellValue("Arancel convenio vigente");
            r1.createCell(10).setCellValue(1800.00);

            wb.write(out);
            xlsx = out.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "770 31-555003.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());
        assertEquals(1, res.getItems().size());
        assertTrue(res.getColumnasFaltantesArchivo().isEmpty());
        DebitoConciliadoItemDTO it = res.getItems().get(0);
        assertEquals(p1.getId(), it.getIdAmbLiquidado());
        assertEquals(0, new BigDecimal("2000.00").compareTo(it.getDebitado()));
        assertEquals("Arancel pactado distinto", it.getComentarios());
        assertEquals("Diferencia de aranceles", it.getMotivoHomologado());
        assertEquals("Aranceles facturados según convenio vigente", it.getMotivoRefacturaHomologado());
        assertEquals("Arancel convenio vigente", it.getComentarioRefactura());
        assertEquals(0, new BigDecimal("1800.00").compareTo(it.getImporteRefactura()));
    }

    @Test
    void prorrateoDistribuyeImporteRefacturaProporcionalmente() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FAC");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(555004);
        cab.setCodigoCobertura("999");
        cab = cabeceraRepository.save(cab);

        // Dos prestaciones mismo código/día/paciente sumando 10000 (7000 + 3000) -> módulo multi-línea
        AmbLiquidado p1 = crearPrestacion(cab, "4001/00", "DIAZ, ELENA", LocalDate.of(2026, 9, 20), "130104", 7000.00);
        AmbLiquidado p2 = crearPrestacion(cab, "4001/00", "DIAZ, ELENA", LocalDate.of(2026, 9, 20), "130104", 3000.00);

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Modulo");
            Row header = sheet.createRow(0);
            String[] cols = {"Socio", "Paciente", "Fecha", "Codigo", "Facturado", "Debitado", "Motivo de Débito",
                    "Motivo de Refactura", "Comentario Refactura", "Importe Refactura"};
            for (int i = 0; i < cols.length; i++) {
                header.createCell(i).setCellValue(cols[i]);
            }

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("4001/00");
            r1.createCell(1).setCellValue("DIAZ, ELENA");
            r1.createCell(2).setCellValue("20/09/2026");
            r1.createCell(3).setCellValue("130104");
            r1.createCell(4).setCellValue(10000.00);
            r1.createCell(5).setCellValue(5000.00);
            r1.createCell(6).setCellValue("3.7");
            r1.createCell(7).setCellValue("3.14");
            r1.createCell(8).setCellValue("Módulo vigente");
            r1.createCell(9).setCellValue(4000.00);

            wb.write(out);
            xlsx = out.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "generico_prorrateo_ref.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO it = res.getItems().get(0);
        assertEquals("MATCH_PRORRATEO", it.getEstado());
        assertEquals(2, it.getProrrateoItems().size());

        BigDecimal ref1 = it.getProrrateoItems().stream()
                .filter(pi -> pi.getIdAmbLiquidado().equals(p1.getId()))
                .findFirst().orElseThrow().getImporteRefactura();
        BigDecimal ref2 = it.getProrrateoItems().stream()
                .filter(pi -> pi.getIdAmbLiquidado().equals(p2.getId()))
                .findFirst().orElseThrow().getImporteRefactura();

        assertEquals(0, new BigDecimal("2800.00").compareTo(ref1));
        assertEquals(0, new BigDecimal("1200.00").compareTo(ref2));
    }

    @Test
    void archivoTabularSinColumnasManualesInformaFaltantesYNoMarcaCodigoInvalido() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FAC");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(555005);
        cab.setCodigoCobertura("750");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado p1 = crearPrestacion(cab, "5001/00", "VERA, LUCAS", LocalDate.of(2026, 9, 21), "420101", 6000.00);

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Omint");
            Row header = sheet.createRow(0);
            String[] cols = {"Fecha", "Afiliado", "Paciente", "Prestacion", "Facturado", "Ajustado", "Observacion",
                    "Motivo de Refactura", "Comentario Refactura"};
            for (int i = 0; i < cols.length; i++) {
                header.createCell(i).setCellValue(cols[i]);
            }

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("21/09/2026");
            r1.createCell(1).setCellValue("5001/00");
            r1.createCell(2).setCellValue("VERA, LUCAS");
            r1.createCell(3).setCellValue("420101");
            r1.createCell(4).setCellValue(6000.00);
            r1.createCell(5).setCellValue(-2500.00);
            r1.createCell(6).setCellValue("Falta autorización según convenio");
            r1.createCell(7).setCellValue("1.3");
            r1.createCell(8).setCellValue("Presentado en plazo");

            wb.write(out);
            xlsx = out.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "omint_sin_motivo_debito.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());
        assertTrue(Boolean.TRUE.equals(res.getOrigenTabular()));
        assertEquals(java.util.List.of("Motivo de Débito", "Importe Refactura"), res.getColumnasFaltantesArchivo());
        assertEquals(0, res.getCantidadCodigosDebitoInvalidos());

        DebitoConciliadoItemDTO it = res.getItems().get(0);
        assertEquals(p1.getId(), it.getIdAmbLiquidado());
        assertNull(it.getMotivoHomologado());
        assertFalse(Boolean.TRUE.equals(it.getMotivoCodigoInvalido()));
        assertEquals("Falta autorización según convenio", it.getMotivoOriginal());
        assertNull(it.getComentarios());
        assertEquals("Facturado en tiempo y forma", it.getMotivoRefacturaHomologado());
        assertEquals("Presentado en plazo", it.getComentarioRefactura());
        assertNull(it.getImporteRefactura());

        // Con columna 'Motivo de Débito' agregada en OMINT, la columna 'Observacion' pasa a Comentarios y el código al motivo homologado
        byte[] xlsxConMotivoDeb;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Omint");
            Row header = sheet.createRow(0);
            String[] cols = {"Fecha", "Afiliado", "Paciente", "Prestacion", "Facturado", "Ajustado", "Observacion",
                    "Motivo de Débito", "Motivo de Refactura", "Comentario Refactura", "Importe Refactura"};
            for (int i = 0; i < cols.length; i++) {
                header.createCell(i).setCellValue(cols[i]);
            }
            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("21/09/2026");
            r1.createCell(1).setCellValue("5001/00");
            r1.createCell(2).setCellValue("VERA, LUCAS");
            r1.createCell(3).setCellValue("420101");
            r1.createCell(4).setCellValue(6000.00);
            r1.createCell(5).setCellValue(-2500.00);
            r1.createCell(6).setCellValue("Falta autorización según convenio");
            r1.createCell(7).setCellValue("1.10");
            r1.createCell(8).setCellValue("1.3");
            r1.createCell(9).setCellValue("Presentado en plazo");
            r1.createCell(10).setCellValue(2500.00);
            wb.write(out);
            xlsxConMotivoDeb = out.toByteArray();
        }
        MockMultipartFile mfConMot = new MockMultipartFile(
                "archivo", "omint_con_motivo_debito.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxConMotivoDeb);
        ResumenConciliacionDebitosDTO resConMot = conciliacionService.procesarArchivo(mfConMot, cab.getId());
        assertTrue(resConMot.getColumnasFaltantesArchivo().isEmpty());
        DebitoConciliadoItemDTO itConMot = resConMot.getItems().get(0);
        assertEquals("Falta de autorización/Token", itConMot.getMotivoHomologado());
        assertEquals("Falta autorización según convenio", itConMot.getComentarios());
        assertEquals("Falta autorización según convenio", itConMot.getMotivoOriginal());
    }

    @Test
    void hominisYSancorSeparanColumnaMotivoDeDebitoDeColumnasPropias() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FAC");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(555006);
        cab.setCodigoCobertura("782");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado p1 = crearPrestacion(cab, "6001/00", "MENDEZ, SOFIA", LocalDate.of(2026, 9, 22), "420101", 7000.00);

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Hominis");
            Row header = sheet.createRow(0);
            String[] cols = {"CODIGO_PRESTACION", "AFILIADO", "APELLIDOS", "NOMBRES", "FECHA_PRESTACION",
                    "IMPORTE_SOLICITADO", "DEBITO", "CODIGO_DEBITO", "MOTIVO_DEBITO", "OBSERVACIONES",
                    "Motivo de Débito", "Motivo de Refactura", "Comentario Refactura", "Importe Refactura"};
            for (int i = 0; i < cols.length; i++) {
                header.createCell(i).setCellValue(cols[i]);
            }

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("420101");
            r1.createCell(1).setCellValue("6001/00");
            r1.createCell(2).setCellValue("MENDEZ");
            r1.createCell(3).setCellValue("SOFIA");
            r1.createCell(4).setCellValue("22/09/2026");
            r1.createCell(5).setCellValue(7000.00);
            r1.createCell(6).setCellValue(2000.00);
            r1.createCell(7).setCellValue("99");
            r1.createCell(8).setCellValue("MOTIVO PROPIO HOMINIS");
            r1.createCell(9).setCellValue("Obs Hominis original");
            r1.createCell(10).setCellValue("1.3");
            r1.createCell(11).setCellValue("2.1");
            r1.createCell(12).setCellValue("Refacturar Hominis");
            r1.createCell(13).setCellValue(2000.00);

            wb.write(out);
            xlsx = out.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "782 31-555006.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());
        assertTrue(res.getColumnasFaltantesArchivo().isEmpty());
        assertEquals(0, res.getCantidadCodigosDebitoInvalidos());
        DebitoConciliadoItemDTO it = res.getItems().get(0);
        assertEquals(p1.getId(), it.getIdAmbLiquidado());
        assertEquals("Coseguro no cobrado/ No descontado", it.getMotivoHomologado());
        assertEquals("Obs Hominis original", it.getComentarios());
        assertEquals("99 - MOTIVO PROPIO HOMINIS", it.getMotivoOriginal());
        assertEquals("Ajuste por demora en alta medica por pedido de derivación", it.getMotivoRefacturaHomologado());

        // Sancor: columnas fijas 26/27/28 + columna dinámica 'Motivo de Débito' al final
        Cabecera cabSancor = new Cabecera();
        cabSancor.setTipo("FAC");
        cabSancor.setLetra("B");
        cabSancor.setPtovta(31);
        cabSancor.setNumero(555007);
        cabSancor.setCodigoCobertura("405");
        cabSancor = cabeceraRepository.save(cabSancor);
        AmbLiquidado pSancor = crearPrestacion(cabSancor, "7001/00", "FERREYRA, JUAN", LocalDate.of(2026, 9, 23), "420101", 5000.00);

        byte[] xlsxSancor;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Sancor");
            Row h = sheet.createRow(0);
            h.createCell(16).setCellValue("Prestación Sancor");
            h.createCell(26).setCellValue("Motivo Cód.");
            h.createCell(27).setCellValue("Motivo Desc.");
            h.createCell(28).setCellValue("Observaciones");
            h.createCell(29).setCellValue("Motivo de Débito");
            h.createCell(30).setCellValue("Motivo de Refactura");
            h.createCell(31).setCellValue("Comentario Refactura");
            h.createCell(32).setCellValue("Importe Refactura");

            Row r = sheet.createRow(1);
            r.createCell(8).setCellValue("7001/00");
            r.createCell(13).setCellValue("FERREYRA, JUAN");
            r.createCell(14).setCellValue("23/09/2026");
            r.createCell(16).setCellValue("420101");
            r.createCell(23).setCellValue(5000.00);
            r.createCell(24).setCellValue(1500.00);
            r.createCell(25).setCellValue(3500.00);
            r.createCell(26).setCellValue("34");
            r.createCell(27).setCellValue("Falta orden Sancor");
            r.createCell(28).setCellValue("Obs Sancor original");
            r.createCell(29).setCellValue("1.10");
            r.createCell(30).setCellValue("1.3");
            r.createCell(31).setCellValue("Tiene orden");
            r.createCell(32).setCellValue(1500.00);

            wb.write(out);
            xlsxSancor = out.toByteArray();
        }

        MockMultipartFile mfSancor = new MockMultipartFile(
                "archivo", "405 31-555007.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxSancor);

        ResumenConciliacionDebitosDTO resSancor = conciliacionService.procesarArchivo(mfSancor, cabSancor.getId());
        assertTrue(resSancor.getColumnasFaltantesArchivo().isEmpty());
        assertEquals(0, resSancor.getCantidadCodigosDebitoInvalidos());
        DebitoConciliadoItemDTO itSancor = resSancor.getItems().get(0);
        assertEquals(pSancor.getId(), itSancor.getIdAmbLiquidado());
        assertEquals("Falta de autorización/Token", itSancor.getMotivoHomologado());
        assertEquals("Obs Sancor original", itSancor.getComentarios());
        assertEquals("34 - Falta orden Sancor", itSancor.getMotivoOriginal());
        assertEquals("Facturado en tiempo y forma", itSancor.getMotivoRefacturaHomologado());
    }

    private AmbLiquidado crearPrestacion(Cabecera cab, String carnet, String paciente, LocalDate fecha,
                                         String codigo, double total) {
        AmbLiquidado p = new AmbLiquidado();
        p.setCabecera(cab);
        p.setCarnet(carnet);
        p.setPaciente(paciente);
        p.setFecha(fecha);
        p.setCodigo(codigo);
        p.setDescripcion("PRESTACION TEST " + codigo);
        p.setTotal(BigDecimal.valueOf(total));
        p.setTotalNeto(BigDecimal.valueOf(total));
        p.setCantidad(1);
        return ambLiquidadoRepository.save(p);
    }
}
