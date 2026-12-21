package com.debitos.backend.controller;

import com.debitos.backend.dto.motivo.CatalogoMotivoDTO;
import com.debitos.backend.dto.motivo.CatalogoMotivosResponseDTO;
import com.debitos.backend.dto.motivo.CrearMotivoRequest;
import com.debitos.backend.exception.GlobalExceptionHandler;
import com.debitos.backend.service.CatalogoMotivoService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.lang.reflect.Method;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class CatalogoMotivoControllerTest {

    private MockMvc mockMvc;

    @Mock
    private CatalogoMotivoService catalogoMotivoService;

    @InjectMocks
    private CatalogoMotivoController catalogoMotivoController;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(catalogoMotivoController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void obtenerCatalogoRetorna200() throws Exception {
        when(catalogoMotivoService.obtenerCatalogosAgrupados())
                .thenReturn(new CatalogoMotivosResponseDTO(List.of(), List.of()));

        mockMvc.perform(get("/api/motivos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.debito").isArray())
                .andExpect(jsonPath("$.refactura").isArray());
    }

    @Test
    void crearMotivoSoloPermitidoParaAdminYRetornaDto() throws Exception {
        Method crearMethod = CatalogoMotivoController.class.getMethod("crearMotivo", CrearMotivoRequest.class, java.security.Principal.class);
        PreAuthorize preAuth = crearMethod.getAnnotation(PreAuthorize.class);
        assertNotNull(preAuth);
        assertEquals("hasRole('ADMIN')", preAuth.value());

        CrearMotivoRequest req = new CrearMotivoRequest();
        req.setTipo("REFACTURA");
        req.setCodigoCategoria(1);
        req.setDescripcion("Motivo nuevo");

        CatalogoMotivoDTO dto = new CatalogoMotivoDTO(10, "REFACTURA", "1.6", 1, "1. ADMINISTRATIVOS", 6, "Motivo nuevo", false);
        when(catalogoMotivoService.crearMotivo(any(CrearMotivoRequest.class), eq("Yanina"))).thenReturn(dto);

        mockMvc.perform(post("/api/motivos")
                        .principal(() -> "Yanina")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codigo").value("1.6"))
                .andExpect(jsonPath("$.descripcion").value("Motivo nuevo"));
    }
}
