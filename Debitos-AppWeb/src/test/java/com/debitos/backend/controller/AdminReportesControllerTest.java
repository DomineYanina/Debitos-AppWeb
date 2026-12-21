package com.debitos.backend.controller;

import com.debitos.backend.dto.admin.CoberturaOpcionAdminDTO;
import com.debitos.backend.dto.admin.FiltroExtraccionDebitosDTO;
import com.debitos.backend.dto.admin.FiltrosDisponiblesDebitosDTO;
import com.debitos.backend.dto.admin.ResumenExtraccionDebitosDTO;
import com.debitos.backend.service.AdminReportesDebitosService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class AdminReportesControllerTest {

    private MockMvc mockMvc;

    @Mock
    private AdminReportesDebitosService service;

    @InjectMocks
    private AdminReportesController controller;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    @DisplayName("AdminReportesController exige ROLE_ADMIN a nivel de clase")
    void testControladorSoloAdmin() {
        PreAuthorize preAuth = AdminReportesController.class.getAnnotation(PreAuthorize.class);
        assertNotNull(preAuth);
        assertEquals("hasRole('ADMIN')", preAuth.value());
    }

    @Test
    @DisplayName("GET /filtros-disponibles devuelve período min/max y listado de coberturas")
    void testFiltrosDisponibles() throws Exception {
        FiltrosDisponiblesDebitosDTO dto = new FiltrosDisponiblesDebitosDTO(
                "2025-01",
                "2026-11",
                List.of(new CoberturaOpcionAdminDTO("405", "SANCOR SALUD", 1200))
        );
        when(service.obtenerFiltrosDisponibles()).thenReturn(dto);

        mockMvc.perform(get("/api/admin/reportes/debitos-trabajados/filtros-disponibles"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.periodoMin").value("2025-01"))
                .andExpect(jsonPath("$.periodoMax").value("2026-11"))
                .andExpect(jsonPath("$.coberturas[0].codigo").value("405"));
    }

    @Test
    @DisplayName("POST /resumen devuelve conteo y totales o 400 si el rango es inválido")
    void testResumenOkYErrorValidacion() throws Exception {
        ResumenExtraccionDebitosDTO resumen = new ResumenExtraccionDebitosDTO(
                150, 120, 30, new BigDecimal("50000.00"), new BigDecimal("35000.00")
        );
        when(service.obtenerResumen(any(FiltroExtraccionDebitosDTO.class))).thenReturn(resumen);

        mockMvc.perform(post("/api/admin/reportes/debitos-trabajados/resumen")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"todosLosPeriodos\":false,\"periodoDesde\":\"2026-01\",\"periodoHasta\":\"2026-06\",\"codigosCobertura\":[\"405\"],\"tipoRegistro\":\"TODOS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRegistros").value(150))
                .andExpect(jsonPath("$.cantidadConNc").value(120))
                .andExpect(jsonPath("$.cantidadSinNc").value(30));

        when(service.obtenerResumen(any())).thenThrow(new IllegalArgumentException("Rango inválido"));

        mockMvc.perform(post("/api/admin/reportes/debitos-trabajados/resumen")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"todosLosPeriodos\":false,\"periodoDesde\":\"2026-10\",\"periodoHasta\":\"2026-01\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Rango inválido"));
    }

    @Test
    @DisplayName("POST /exportar devuelve streaming XLSX con header Content-Disposition o 400 si sin registros")
    void testExportarXlsxYValidacion() throws Exception {
        AdminReportesDebitosService.TotalesReporte totales = new AdminReportesDebitosService.TotalesReporte();
        totales.totalRegistros = 10;
        AdminReportesDebitosService.FiltroNormalizado norm = new AdminReportesDebitosService.FiltroNormalizado(
                true, null, null, null, null, List.of(), "TODOS"
        );
        AdminReportesDebitosService.ContextoExportacion ctx = new AdminReportesDebitosService.ContextoExportacion(
                norm, totales, List.of(), "Debitos_Trabajados_Historico_2026-12-10.xlsx"
        );

        when(service.prepararExportacion(any())).thenReturn(ctx);
        doAnswer(inv -> {
            java.io.OutputStream out = inv.getArgument(1);
            out.write("FAKE_XLSX".getBytes());
            return null;
        }).when(service).escribirExcelStreaming(eq(ctx), any());

        MvcResult mvcResult = mockMvc.perform(post("/api/admin/reportes/debitos-trabajados/exportar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"todosLosPeriodos\":true}"))
                .andExpect(request().asyncStarted())
                .andReturn();

        mockMvc.perform(asyncDispatch(mvcResult))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        org.hamcrest.Matchers.containsString("Debitos_Trabajados_Historico_2026-12-10.xlsx")))
                .andExpect(content().contentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .andExpect(content().bytes("FAKE_XLSX".getBytes()));

        when(service.prepararExportacion(any()))
                .thenThrow(new IllegalArgumentException("No se encontraron débitos trabajados"));

        mockMvc.perform(post("/api/admin/reportes/debitos-trabajados/exportar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"todosLosPeriodos\":true}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("No se encontraron débitos trabajados"));
    }
}
