package com.debitos.backend.controller;

import com.debitos.backend.dto.EquivalenciaCodigoPrestacionDTO;
import com.debitos.backend.dto.EquivalenciaCodigoRequest;
import com.debitos.backend.dto.EstadoEquivalenciasCodigoDTO;
import com.debitos.backend.dto.ResumenSincronizacionEquivalenciasDTO;
import com.debitos.backend.service.EquivalenciaCodigoPrestacionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class AdminEquivalenciasCodigoControllerTest {

    private MockMvc mockMvc;

    @Mock
    private EquivalenciaCodigoPrestacionService equivalenciaService;

    @InjectMocks
    private AdminEquivalenciasCodigoController controller;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    @DisplayName("AdminEquivalenciasCodigoController exige ROLE_ADMIN a nivel clase")
    void testControladorSoloAdmin() {
        PreAuthorize preAuth = AdminEquivalenciasCodigoController.class.getAnnotation(PreAuthorize.class);
        assertNotNull(preAuth);
        assertEquals("hasRole('ADMIN')", preAuth.value());
    }

    @Test
    @DisplayName("GET /api/admin/equivalencias-codigos/estado y GET / devuelven estado y listado")
    void testEstadoYListado() throws Exception {
        EstadoEquivalenciasCodigoDTO estado = new EstadoEquivalenciasCodigoDTO();
        estado.setTotalActivas(100);
        estado.setTotalGestion(67);
        estado.setTotalManual(33);
        estado.setCoberturasCubiertas(12);
        when(equivalenciaService.obtenerEstado()).thenReturn(estado);

        mockMvc.perform(get("/api/admin/equivalencias-codigos/estado"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalActivas").value(100))
                .andExpect(jsonPath("$.totalManual").value(33));

        EquivalenciaCodigoPrestacionDTO eq = new EquivalenciaCodigoPrestacionDTO();
        eq.setId(7L);
        eq.setCodigoCobertura("750");
        eq.setCodigoInterno("1000");
        eq.setCodigoInstitucion("667001");
        eq.setOrigen("MANUAL");
        when(equivalenciaService.listar("750", "1000", "MANUAL", 100)).thenReturn(List.of(eq));

        mockMvc.perform(get("/api/admin/equivalencias-codigos")
                        .param("codigoCobertura", "750")
                        .param("busqueda", "1000")
                        .param("origen", "MANUAL")
                        .param("limite", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].codigoInterno").value("1000"));
    }

    @Test
    @DisplayName("POST, DELETE y POST /sincronizar delegan correctamente en el servicio")
    void testGuardarEliminarYSincronizar() throws Exception {
        EquivalenciaCodigoPrestacionDTO guardada = new EquivalenciaCodigoPrestacionDTO();
        guardada.setId(55L);
        guardada.setCodigoCobertura("750");
        guardada.setCodigoInterno("6171");
        guardada.setCodigoInstitucion("661035");
        guardada.setOrigen("MANUAL");

        when(equivalenciaService.guardarManual(any(EquivalenciaCodigoRequest.class), eq("yanina")))
                .thenReturn(guardada);

        mockMvc.perform(post("/api/admin/equivalencias-codigos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigoCobertura\":\"750\",\"codigoInterno\":\"6171\",\"codigoInstitucion\":\"66.10.35\"}")
                        .principal(() -> "yanina"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(55))
                .andExpect(jsonPath("$.origen").value("MANUAL"));

        mockMvc.perform(delete("/api/admin/equivalencias-codigos/55"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje").exists());
        verify(equivalenciaService).eliminar(55L);

        ResumenSincronizacionEquivalenciasDTO res = new ResumenSincronizacionEquivalenciasDTO();
        res.setExito(true);
        res.setTotalSincronizadasGestion(24991);
        res.setTotalManualesPreservadas(33);
        when(equivalenciaService.sincronizarDesdeGestion("yanina")).thenReturn(res);

        mockMvc.perform(post("/api/admin/equivalencias-codigos/sincronizar")
                        .principal(() -> "yanina"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exito").value(true))
                .andExpect(jsonPath("$.totalSincronizadasGestion").value(24991))
                .andExpect(jsonPath("$.totalManualesPreservadas").value(33));
    }
}
