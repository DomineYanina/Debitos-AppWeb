package com.debitos.backend.service.importacion;

import com.debitos.backend.controller.AuditoriaController;
import com.debitos.backend.dto.importacion.DebitoConciliadoItemDTO;
import com.debitos.backend.dto.importacion.ResumenConciliacionDebitosDTO;
import com.debitos.backend.exception.GlobalExceptionHandler;
import com.debitos.backend.model.AmbLiquidado;
import com.debitos.backend.model.Cabecera;
import com.debitos.backend.repository.AmbLiquidadoRepository;
import com.debitos.backend.repository.CabeceraRepository;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import static org.hamcrest.Matchers.hasItems;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class PlantillaUnificadaConciliacionIntegrationTest {

    @Autowired
    private ConciliacionDebitosService conciliacionService;

    @Autowired
    private AuditoriaController auditoriaController;

    @Autowired
    private CabeceraRepository cabeceraRepository;

    @Autowired
    private AmbLiquidadoRepository ambLiquidadoRepository;

    private Cabecera crearCabecera(String codigoCobertura, String nombreCobertura, int ptovta, int numero) {
        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(ptovta);
        cab.setNumero(numero);
        cab.setFecha(LocalDate.of(2026, 4, 30));
        cab.setCodigoCobertura(codigoCobertura);
        cab.setCobertura(nombreCobertura);
        return cabeceraRepository.save(cab);
    }

    private AmbLiquidado crearPrestacion(
            Cabecera cab,
            String carnet,
            String paciente,
            LocalDate fecha,
            String codigo,
            String descripcion,
            int cantidad,
            double total) {
        AmbLiquidado p = new AmbLiquidado();
        p.setCabecera(cab);
        p.setCarnet(carnet);
        p.setPaciente(paciente);
        p.setPlan("210");
        p.setFecha(fecha);
        p.setCodigo(codigo);
        p.setDescripcion(descripcion);
        p.setCantidad(cantidad);
        p.setTotal(BigDecimal.valueOf(total));
        p.setTotalNeto(BigDecimal.valueOf(total));
        return ambLiquidadoRepository.save(p);
    }

    private static byte[] crearXlsx(List<String> encabezados, List<Object[]> filas) throws Exception {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Débitos");
            Row header = sheet.createRow(0);
            for (int c = 0; c < encabezados.size(); c++) {
                header.createCell(c).setCellValue(encabezados.get(c));
            }
            for (int r = 0; r < filas.size(); r++) {
                Row row = sheet.createRow(r + 1);
                Object[] vals = filas.get(r);
                for (int c = 0; c < vals.length; c++) {
                    Object v = vals[c];
                    if (v instanceof Number n) {
                        row.createCell(c).setCellValue(n.doubleValue());
                    } else if (v != null) {
                        row.createCell(c).setCellValue(v.toString());
                    }
                }
            }
            wb.write(out);
            return out.toByteArray();
        }
    }

    @Test
    void testConciliacionCompletaPlantillaUnificada_EstadosPrioridadesCantidadMotivosYOmitidas() throws Exception {
        Cabecera cab = crearCabecera("443", "OSDE", 31, 9101);

        // Caso 1: MATCH_EXACTO estándar
        AmbLiquidado pExacta = crearPrestacion(
                cab, "1001/0", "PEREZ, JUAN", LocalDate.of(2026, 4, 1),
                "420101", "CONSULTA MEDICA", 1, 5000.00);

        // Caso 2: Prioridad a prestación valorizada cuando compite contra otra de importe 0
        crearPrestacion(cab, "2002/0", "GOMEZ, ANA", LocalDate.of(2026, 4, 2),
                "420101", "CONSULTA MEDICA", 1, 0.00);
        AmbLiquidado pValorizada = crearPrestacion(
                cab, "2002/0", "GOMEZ, ANA", LocalDate.of(2026, 4, 2),
                "420101", "CONSULTA MEDICA", 1, 4200.00);

        // Caso 3: Desempate por Cant. cuando ambos candidatos tienen mismo importe total
        crearPrestacion(cab, "3003/0", "DIAZ, MARIO", LocalDate.of(2026, 4, 3),
                "420202", "PRACTICA ESP", 1, 3500.00);
        AmbLiquidado pCant2 = crearPrestacion(
                cab, "3003/0", "DIAZ, MARIO", LocalDate.of(2026, 4, 3),
                "420202", "PRACTICA ESP", 2, 3500.00);

        // Caso 4: AMBIGUO (dos candidatas distintas en fecha/código/carnet/cant sin match por importe)
        crearPrestacion(cab, "4004/0", "LOPEZ, CARLA", LocalDate.of(2026, 4, 4),
                "420303", "ESTUDIO ALFA", 1, 1800.00);
        crearPrestacion(cab, "4004/0", "LOPEZ, CARLA", LocalDate.of(2026, 4, 4),
                "420303", "ESTUDIO BETA", 1, 2500.00);

        // Caso 5: NO_ENCONTRADO con candidata sugerida en la misma factura (fecha/código distinto para ese carnet)
        crearPrestacion(cab, "5005/0", "RUIZ, LUIS", LocalDate.of(2026, 4, 1),
                "420999", "PRACTICA FACTURADA", 1, 2100.00);

        // Caso 6: MATCH_EXACTO con código de motivo de débito inválido ("99.99")
        AmbLiquidado pMotivoInvalido = crearPrestacion(
                cab, "6006/0", "SOSA, ELENA", LocalDate.of(2026, 4, 6),
                "420505", "PRACTICA SOSA", 1, 1500.00);

        // Caso 7: Prestación para fila con Imp. Debitado = 0 (debe omitirse y contarse)
        crearPrestacion(cab, "7007/0", "CERO, PEDRO", LocalDate.of(2026, 4, 7),
                "420101", "CONSULTA CERO", 1, 1000.00);

        byte[] xlsx = crearXlsx(PlantillaUnificadaColumnas.titulos(), List.of(
                new Object[]{"1001/0", "PEREZ, JUAN", "210", "01/04/2026", "420101", "CONSULTA MEDICA", 1, "01.04", "Falta orden", 5000.00, 2500.00, "1.1", "Se refactura parcial"},
                new Object[]{"2002/0", "GOMEZ, ANA", "210", "02/04/2026", "420101", "CONSULTA MEDICA", 1, "1.4", "", 4200.00, "", "", ""},
                new Object[]{"3003/0", "DIAZ, MARIO", "210", "03/04/2026", "420202", "PRACTICA ESP", 2, "1.1", "", 3500.00, "", "", ""},
                new Object[]{"4004/0", "LOPEZ, CARLA", "210", "04/04/2026", "420303", "ESTUDIO DUP", 1, "1.4", "", 900.00, "", "", ""},
                new Object[]{"5005/0", "RUIZ, LUIS", "210", "05/04/2026", "999999", "CODIGO INEXISTENTE", 1, "1.4", "", 950.00, "", "", ""},
                new Object[]{"6006/0", "SOSA, ELENA", "210", "06/04/2026", "420505", "PRACTICA SOSA", 1, "99.99", "", 1500.00, "", "", ""},
                new Object[]{"7007/0", "CERO, PEDRO", "210", "07/04/2026", "420101", "CONSULTA CERO", 1, "1.1", "", 0.00, "", "", ""}
        ));

        MockMultipartFile file = new MockMultipartFile(
                "archivo", "443 31-9101.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(file, cab.getId());

        assertNotNull(res);
        assertTrue(res.getColumnasFaltantesObligatorias().isEmpty());
        assertTrue(res.getColumnasFaltantesOpcionales().isEmpty());
        assertEquals(1, res.getCantidadSinDebitoOmitidas(), "Debe omitir y contar la fila con Imp. Debitado = 0");
        assertEquals(6, res.getItems().size(), "Deben quedar las 6 filas con débito > 0");
        assertEquals(4, res.getCantidadMatcheadas());
        assertEquals(2, res.getCantidadPendientes());

        DebitoConciliadoItemDTO itPerez = res.getItems().get(0);
        assertEquals("MATCH_EXACTO", itPerez.getEstado());
        assertEquals(pExacta.getId(), itPerez.getIdAmbLiquidado());
        assertEquals("210", itPerez.getPlan());
        assertEquals(0, BigDecimal.ONE.compareTo(itPerez.getCantidad()));
        assertEquals(2, itPerez.getFilaOrigen());
        assertFalse(Boolean.TRUE.equals(itPerez.getMotivoCodigoInvalido()));
        assertEquals("Falta orden", itPerez.getComentarios());

        DebitoConciliadoItemDTO itGomez = res.getItems().get(1);
        assertEquals("MATCH_EXACTO", itGomez.getEstado());
        assertEquals(pValorizada.getId(), itGomez.getIdAmbLiquidado(),
                "Cuando compiten prestación $0 y valorizada debe ganar la que tiene importe");

        DebitoConciliadoItemDTO itDiaz = res.getItems().get(2);
        assertEquals("MATCH_EXACTO", itDiaz.getEstado());
        assertEquals(pCant2.getId(), itDiaz.getIdAmbLiquidado(),
                "Cuando empatan en importe debe desempatar usando Cant.");

        DebitoConciliadoItemDTO itLopez = res.getItems().get(3);
        assertEquals("AMBIGUO", itLopez.getEstado());

        DebitoConciliadoItemDTO itRuiz = res.getItems().get(4);
        assertEquals("NO_ENCONTRADO", itRuiz.getEstado());
        assertNotNull(itRuiz.getCandidatasMismaFactura());
        assertFalse(itRuiz.getCandidatasMismaFactura().isEmpty(),
                "La fila sin emparejar debe incluir candidatas sugeridas de la misma factura");

        DebitoConciliadoItemDTO itSosa = res.getItems().get(5);
        assertEquals("MATCH_EXACTO", itSosa.getEstado());
        assertEquals(pMotivoInvalido.getId(), itSosa.getIdAmbLiquidado());
        assertTrue(Boolean.TRUE.equals(itSosa.getMotivoCodigoInvalido()),
                "Debe marcar motivoCodigoInvalido para código fuera del catálogo oficial");
    }

    @Test
    void testColumnasOpcionalesFaltantes_Y_DiscrepanciaContraIdCabeceraCsv() throws Exception {
        Cabecera cab = crearCabecera("443", "OSDE", 31, 9102);
        AmbLiquidado prest = crearPrestacion(
                cab, "8008/0", "VERA, LUCIA", LocalDate.of(2026, 4, 10),
                "420101", "CONSULTA", 1, 2000.00);

        // CSV solo con las 9 columnas obligatorias en orden alterado y separador ';'
        String csv = String.join("\n",
                "Imp. Debitado;MOTIVO DEBITO;Cant.;Descripción;Código;Fecha;Plan;Paciente;Carnet",
                "2000,00;1.4;1;CONSULTA;420101;10/04/2026;310;VERA, LUCIA;8008/0"
        );
        // El nombre dice otra cobertura y otra factura, pero debe mandar idCabecera e informar discrepancia
        MockMultipartFile file = new MockMultipartFile(
                "archivo", "810 99-8888.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8));

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(file, cab.getId());

        assertEquals("443", res.getCodigoCobertura(), "La cobertura fuente de verdad debe salir de idCabecera");
        assertTrue(Boolean.TRUE.equals(res.getDiscrepanciaCobertura()));
        assertTrue(Boolean.TRUE.equals(res.getDiscrepanciaComprobante()));
        assertNotNull(res.getMensajeDiscrepancia());

        assertTrue(res.getColumnasFaltantesObligatorias().isEmpty());
        assertEquals(4, res.getColumnasFaltantesOpcionales().size());
        assertTrue(res.getColumnasFaltantesOpcionales().contains("COMENTARIO DEBITO"));
        assertTrue(res.getColumnasFaltantesOpcionales().contains("Imp. Refactura"));
        assertTrue(res.getColumnasFaltantesOpcionales().contains("MOTIVO REFACTURA"));
        assertTrue(res.getColumnasFaltantesOpcionales().contains("Comentarios Refactura"));
        assertEquals(res.getColumnasFaltantesOpcionales(), res.getColumnasFaltantesArchivo());

        assertEquals(1, res.getCantidadMatcheadas());
        assertEquals(prest.getId(), res.getItems().get(0).getIdAmbLiquidado());
    }

    @Test
    void testColumnasObligatoriasFaltantes_RetornaHttp400ConListasDeColumnas() throws Exception {
        Cabecera cab = crearCabecera("443", "OSDE", 31, 9103);

        // Falta Fecha y Código (obligatorias) y falta Imp. Refactura (opcional)
        byte[] xlsxInvalido = crearXlsx(
                List.of("Carnet", "Paciente", "Plan", "Descripción", "Cant.",
                        "MOTIVO DEBITO", "COMENTARIO DEBITO", "Imp. Debitado",
                        "MOTIVO REFACTURA", "Comentarios Refactura"),
                List.<Object[]>of(
                        new Object[]{"1001/0", "PEREZ, JUAN", "210", "CONSULTA", 1, "1.4", "", 1500.00, "", ""}
                ));

        MockMultipartFile file = new MockMultipartFile(
                "archivo", "443 31-9103.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxInvalido);

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(auditoriaController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "operador", null, List.of(new SimpleGrantedAuthority("ROLE_OPERADOR"))));
        try {
            mockMvc.perform(multipart("/api/auditoria/importar-archivo-debitos")
                            .file(file)
                            .param("idCabecera", cab.getId().toString()))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400))
                    .andExpect(jsonPath("$.columnasFaltantesObligatorias", hasItems("Fecha", "Código")))
                    .andExpect(jsonPath("$.columnasFaltantesOpcionales", hasItems("Imp. Refactura")));
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
