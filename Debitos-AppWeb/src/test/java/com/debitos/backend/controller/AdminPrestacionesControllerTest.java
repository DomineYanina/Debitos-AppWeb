package com.debitos.backend.controller;

import com.debitos.backend.dto.ModificacionDetalleDTO;
import com.debitos.backend.dto.ModificacionLoteDTO;
import com.debitos.backend.dto.ResumenRefrescoPrestacionesDTO;
import com.debitos.backend.service.SincronizacionPrestacionesService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class AdminPrestacionesControllerTest {

    private MockMvc mockMvc;

    @Mock
    private SincronizacionPrestacionesService prestacionesService;

    @InjectMocks
    private AdminPrestacionesController controller;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    @DisplayName("AdminPrestacionesController restringe todos sus endpoints exclusivamente a ROLE_ADMIN")
    void testControladorRestringidoSoloAAdmin() {
        PreAuthorize preAuth = AdminPrestacionesController.class.getAnnotation(PreAuthorize.class);
        assertNotNull(preAuth, "Debe existir @PreAuthorize a nivel clase");
        assertEquals("hasRole('ADMIN')", preAuth.value());
    }

    @Test
    @DisplayName("POST /api/admin/prestaciones/refrescar-factura/{idCabecera} soporta dryRun y devuelve resumen")
    void testRefrescarFactura() throws Exception {
        ResumenRefrescoPrestacionesDTO dto = new ResumenRefrescoPrestacionesDTO();
        dto.setExito(true);
        dto.setDryRun(true);
        dto.setIdCabecera(143093L);
        dto.setComprobante("FAC B0030-00004484");
        dto.setPrestacionesActualizadas(430);
        dto.setCamposActualizados(1058);
        dto.setPrestacionesBloqueadasNcNd(1);
        dto.setTotalAntes(new BigDecimal("272238640.75"));
        dto.setTotalDespues(new BigDecimal("309951336.17"));

        when(prestacionesService.refrescarFacturaDesdeGestion(eq(143093L), eq("yanina"), eq(true)))
                .thenReturn(dto);

        mockMvc.perform(post("/api/admin/prestaciones/refrescar-factura/143093")
                        .param("dryRun", "true")
                        .principal(() -> "yanina"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exito").value(true))
                .andExpect(jsonPath("$.dryRun").value(true))
                .andExpect(jsonPath("$.comprobante").value("FAC B0030-00004484"))
                .andExpect(jsonPath("$.prestacionesActualizadas").value(430))
                .andExpect(jsonPath("$.prestacionesBloqueadasNcNd").value(1));
    }

    @Test
    @DisplayName("POST /api/admin/prestaciones/refrescar-cambios ejecuta simulación por defecto (dryRun=true) o actualización con mes opcional")
    void testRefrescarCambios() throws Exception {
        ResumenRefrescoPrestacionesDTO dto = new ResumenRefrescoPrestacionesDTO();
        dto.setExito(true);
        dto.setDryRun(true);
        dto.setAnioProcesado(2026);
        dto.setMesProcesado(8);
        dto.setPrestacionesActualizadas(12);
        dto.setPrestacionesConNcNdActualizadas(3);

        when(prestacionesService.refrescarCambiosDesdeGestion(
                eq("admin"), eq(2026), eq(8), eq("SYNC_MANUAL"), eq(true), eq(true), eq(false)))
                .thenReturn(dto);

        mockMvc.perform(post("/api/admin/prestaciones/refrescar-cambios")
                        .param("anio", "2026")
                        .param("mes", "8")
                        .principal(() -> "admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exito").value(true))
                .andExpect(jsonPath("$.dryRun").value(true))
                .andExpect(jsonPath("$.mesProcesado").value(8))
                .andExpect(jsonPath("$.prestacionesActualizadas").value(12))
                .andExpect(jsonPath("$.prestacionesConNcNdActualizadas").value(3));
    }

    @Test
    @DisplayName("POST /api/admin/prestaciones/refrescar-importes-internados sanea importes $0 con origen INT_CERO_MANUAL")
    void testRefrescarImportesInternados() throws Exception {
        ResumenRefrescoPrestacionesDTO dto = new ResumenRefrescoPrestacionesDTO();
        dto.setExito(true);
        dto.setOrigen("INT_CERO_MANUAL");
        dto.setAnioProcesado(2026);
        dto.setPrestacionesActualizadas(12);
        dto.setCamposActualizados(36);

        when(prestacionesService.refrescarImportesInternadosCero(eq("yanina"), eq(2026), eq("INT_CERO_MANUAL")))
                .thenReturn(dto);

        mockMvc.perform(post("/api/admin/prestaciones/refrescar-importes-internados")
                        .param("anio", "2026")
                        .principal(() -> "yanina"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exito").value(true))
                .andExpect(jsonPath("$.origen").value("INT_CERO_MANUAL"))
                .andExpect(jsonPath("$.prestacionesActualizadas").value(12));
    }

    @Test
    @DisplayName("GET /api/admin/prestaciones/modificaciones y /{id} devuelven historial y detalle")
    void testHistorialYDetalle() throws Exception {
        ModificacionLoteDTO lote = new ModificacionLoteDTO();
        lote.setId(15L);
        lote.setFechaHora(LocalDateTime.of(2026, 12, 4, 9, 30));
        lote.setOrigen("FACTURA_MANUAL");
        lote.setUsuario("yanina");
        lote.setComprobante("FAC B0030-00004484");
        lote.setCantidadPrestaciones(430);
        lote.setCantidadCambios(1058);
        lote.setCantidadBloqueadas(0);

        when(prestacionesService.obtenerHistorialModificaciones(
                eq(LocalDate.of(2026, 12, 1)), eq(LocalDate.of(2026, 12, 4)), eq("FACTURA_MANUAL"), eq(143093L), eq(false), eq(50)))
                .thenReturn(List.of(lote));

        mockMvc.perform(get("/api/admin/prestaciones/modificaciones")
                        .param("fechaDesde", "2026-12-01")
                        .param("fechaHasta", "2026-12-04")
                        .param("origen", "FACTURA_MANUAL")
                        .param("idCabecera", "143093")
                        .param("soloConAlertas", "false")
                        .param("limite", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(15))
                .andExpect(jsonPath("$[0].comprobante").value("FAC B0030-00004484"));

        ModificacionDetalleDTO det = new ModificacionDetalleDTO();
        det.setId(100L);
        det.setIdModificacion(15L);
        det.setIdPrestacion(32788602);
        det.setIdregistro(15598797);
        det.setTipoModificacion("CODIGO");
        det.setValorPrevio("1791");
        det.setValorNuevo("180");
        det.setEstado("APLICADA");

        when(prestacionesService.obtenerDetalleModificacion(eq(15L), eq("APLICADA"), isNull(), isNull()))
                .thenReturn(List.of(det));

        mockMvc.perform(get("/api/admin/prestaciones/modificaciones/15")
                        .param("estado", "APLICADA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].valorPrevio").value("1791"))
                .andExpect(jsonPath("$[0].valorNuevo").value("180"))
                .andExpect(jsonPath("$[0].estado").value("APLICADA"));
    }
}
