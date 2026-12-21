package com.debitos.backend.service;

import com.debitos.backend.dto.ResumenRefrescoPrestacionesDTO;
import com.debitos.backend.dto.ResumenSincronizacionDTO;
import com.debitos.backend.dto.ResumenSincronizacionEquivalenciasDTO;
import com.debitos.backend.dto.ResumenSincronizacionPrestacionesDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SincronizacionProgramadaServiceTest {

    @Mock
    private SincronizacionCtaCteService ctaCteService;

    @Mock
    private SincronizacionPrestacionesService prestacionesService;

    @Mock
    private EquivalenciaCodigoPrestacionService equivalenciaCodigoService;

    @Mock
    private MaterializedViewRefreshService mvRefreshService;

    @Mock
    private CacheWarmingService cacheWarmingService;

    @InjectMocks
    private SincronizacionProgramadaService service;

    @Test
    @DisplayName("obtenerAniosASincronizar - Incluye año anterior durante enero-marzo y solo año actual desde abril")
    void testObtenerAniosASincronizar_VentanaEneroMarzo() {
        ReflectionTestUtils.setField(service, "mesesSincronizarAnioAnterior", 3);

        assertEquals(List.of(2026, 2027), service.obtenerAniosASincronizar(LocalDate.of(2027, 1, 15)));
        assertEquals(List.of(2026, 2027), service.obtenerAniosASincronizar(LocalDate.of(2027, 2, 28)));
        assertEquals(List.of(2026, 2027), service.obtenerAniosASincronizar(LocalDate.of(2027, 3, 31)));
        assertEquals(List.of(2027), service.obtenerAniosASincronizar(LocalDate.of(2027, 4, 1)));
        assertEquals(List.of(2026), service.obtenerAniosASincronizar(LocalDate.of(2026, 12, 3)));
    }

    @Test
    @DisplayName("ejecutarSincronizacionNocturna - Ejecuta CtaCte antes que Prestaciones")
    void testEjecutarSincronizacionNocturna_OrdenCorrecto() {
        ReflectionTestUtils.setField(service, "automatizacionHabilitada", true);
        ReflectionTestUtils.setField(service, "mesesSincronizarAnioAnterior", 3);

        ResumenSincronizacionDTO resCta = new ResumenSincronizacionDTO();
        resCta.setExito(true);
        ResumenRefrescoPrestacionesDTO resIntCero = new ResumenRefrescoPrestacionesDTO();
        resIntCero.setExito(true);
        ResumenSincronizacionPrestacionesDTO resPrest = new ResumenSincronizacionPrestacionesDTO();
        resPrest.setExito(true);
        ResumenSincronizacionEquivalenciasDTO resEq = new ResumenSincronizacionEquivalenciasDTO();
        resEq.setExito(true);

        when(ctaCteService.ejecutarSincronizacion(eq("SISTEMA_AUTO"), anyInt())).thenReturn(resCta);
        when(prestacionesService.refrescarImportesInternadosCero(eq("SISTEMA_AUTO"), anyInt(), eq("INT_CERO_AUTO"))).thenReturn(resIntCero);
        when(prestacionesService.sincronizar(eq("SISTEMA_AUTO"), anyInt())).thenReturn(resPrest);
        when(equivalenciaCodigoService.sincronizarDesdeGestion(eq("SISTEMA_AUTO"))).thenReturn(resEq);

        service.ejecutarSincronizacionNocturna();

        InOrder order = inOrder(ctaCteService, prestacionesService, equivalenciaCodigoService, mvRefreshService, cacheWarmingService);
        order.verify(ctaCteService, atLeastOnce()).ejecutarSincronizacion(eq("SISTEMA_AUTO"), anyInt());
        order.verify(prestacionesService, atLeastOnce()).refrescarImportesInternadosCero(eq("SISTEMA_AUTO"), anyInt(), eq("INT_CERO_AUTO"));
        order.verify(prestacionesService, atLeastOnce()).sincronizar(eq("SISTEMA_AUTO"), anyInt());
        order.verify(equivalenciaCodigoService).sincronizarDesdeGestion(eq("SISTEMA_AUTO"));
        order.verify(mvRefreshService).ejecutarRefresh();
        order.verify(cacheWarmingService).calentarCacheAsincrono();
        assertFalse(service.isEnEjecucion());
    }
}
