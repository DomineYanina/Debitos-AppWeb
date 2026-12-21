package com.debitos.backend.service;

import com.debitos.backend.dto.EquivalenciaCodigoPrestacionDTO;
import com.debitos.backend.dto.EquivalenciaCodigoRequest;
import com.debitos.backend.dto.EstadoEquivalenciasCodigoDTO;
import com.debitos.backend.dto.ResumenSincronizacionEquivalenciasDTO;
import com.debitos.backend.model.EquivalenciaCodigoPrestacion;
import com.debitos.backend.repository.EquivalenciaCodigoPrestacionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EquivalenciaCodigoPrestacionServiceTest {

    @Mock
    private EquivalenciaCodigoPrestacionRepository repository;

    @Mock
    private JdbcTemplate debitosJdbcTemplate;

    @Mock
    private NamedParameterJdbcTemplate gestionJdbcTemplate;

    @Mock
    private CacheManager cacheManager;

    @Mock
    private Cache cache;

    @InjectMocks
    private EquivalenciaCodigoPrestacionService service;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(service, "debitosJdbcTemplate", debitosJdbcTemplate);
        ReflectionTestUtils.setField(service, "gestionJdbcTemplate", gestionJdbcTemplate);
        ReflectionTestUtils.setField(service, "cacheManager", cacheManager);
    }

    @Test
    @DisplayName("normalizarCodigo elimina puntos, espacios y ceros a la izquierda")
    void testNormalizarCodigo() {
        assertEquals("667001", EquivalenciaCodigoPrestacionService.normalizarCodigo("66.70.01"));
        assertEquals("1000", EquivalenciaCodigoPrestacionService.normalizarCodigo("001000"));
        assertEquals("438801", EquivalenciaCodigoPrestacionService.normalizarCodigo(" 43.88.01 "));
        assertEquals("2430101", EquivalenciaCodigoPrestacionService.normalizarCodigo("02430101"));
        assertEquals("", EquivalenciaCodigoPrestacionService.normalizarCodigo("   "));
        assertEquals("", EquivalenciaCodigoPrestacionService.normalizarCodigo(null));
    }

    @Test
    @DisplayName("construirIndice soporta lookup bidireccional, 1:N y prioridad por especialidad")
    void testIndiceBidireccionalYEspecialidad() {
        EquivalenciaCodigoPrestacion eq1 = new EquivalenciaCodigoPrestacion();
        eq1.setCodigoCobertura("750");
        eq1.setCodigoInstitucion("66.10.35");
        eq1.setCodigoInterno("6171");
        eq1.setIdespe(0);
        eq1.setOrigen("MANUAL");
        eq1.setActivo(true);

        EquivalenciaCodigoPrestacion eqEspe1 = new EquivalenciaCodigoPrestacion();
        eqEspe1.setCodigoCobertura("750");
        eqEspe1.setCodigoInstitucion("02430101");
        eqEspe1.setCodigoInterno("438801");
        eqEspe1.setIdespe(3);
        eqEspe1.setEspecialidad("CLINICA MEDICA");
        eqEspe1.setOrigen("GESTION");
        eqEspe1.setActivo(true);

        EquivalenciaCodigoPrestacion eqEspe2 = new EquivalenciaCodigoPrestacion();
        eqEspe2.setCodigoCobertura("750");
        eqEspe2.setCodigoInstitucion("02430101");
        eqEspe2.setCodigoInterno("438802");
        eqEspe2.setIdespe(5);
        eqEspe2.setEspecialidad("CIRUGIA GENERAL");
        eqEspe2.setOrigen("GESTION");
        eqEspe2.setActivo(true);

        EquivalenciaCodigoPrestacionService.IndiceEquivalenciasCobertura idx =
                EquivalenciaCodigoPrestacionService.construirIndice(List.of(eq1, eqEspe1, eqEspe2));

        assertFalse(idx.estaVacio());
        // Bidireccionalidad
        assertTrue(idx.sonEquivalentes("66.10.35", "6171"));
        assertTrue(idx.sonEquivalentes("6171", "661035"));
        assertEquals(Set.of("6171"), idx.obtenerCodigosEquivalentesNorm("66.10.35"));
        assertEquals(Set.of("661035"), idx.obtenerCodigosEquivalentesNorm("6171"));

        // 1 a N con desempate por especialidad
        assertEquals(Set.of("438801", "438802"), idx.obtenerCodigosEquivalentesNorm("02430101"));
        assertTrue(idx.coincideEspecialidad("02430101", "438801", "CLÍNICA MÉDICA"));
        assertFalse(idx.coincideEspecialidad("02430101", "438801", "CIRUGIA GENERAL"));
        assertTrue(idx.coincideEspecialidad("02430101", "438802", "CIRUGÍA GENERAL"));
    }

    @Test
    @DisplayName("guardarManual persiste regla MANUAL y desaloja caché de equivalencias")
    void testGuardarManual() {
        EquivalenciaCodigoRequest req = new EquivalenciaCodigoRequest();
        req.setCodigoCobertura("750");
        req.setCodigoInstitucion("66.70.01");
        req.setCodigoInterno("1000");
        req.setDescripcionInstitucion("Acto Profesional Bioquimico APB");
        req.setDescripcionInterna("ACTO PROFESIONAL BIOQUIMICO (APB)");

        when(repository.findByCodigoCoberturaAndCodigoInternoAndCodigoInstitucionAndIdespe("750", "1000", "667001", 0))
                .thenReturn(Optional.empty());
        when(repository.save(any(EquivalenciaCodigoPrestacion.class))).thenAnswer(inv -> {
            EquivalenciaCodigoPrestacion e = inv.getArgument(0);
            e.setId(99L);
            return e;
        });
        when(cacheManager.getCache(anyString())).thenReturn(cache);

        EquivalenciaCodigoPrestacionDTO dto = service.guardarManual(req, "yanina");

        assertNotNull(dto);
        assertEquals(99L, dto.getId());
        assertEquals("750", dto.getCodigoCobertura());
        assertEquals("1000", dto.getCodigoInterno());
        assertEquals("667001", dto.getCodigoInstitucion());
        assertEquals("MANUAL", dto.getOrigen());
        assertEquals("yanina", dto.getUsuario());
        verify(cache).evict("750");
    }

    @Test
    @DisplayName("sincronizarDesdeGestion reemplaza solo filas GESTION, preserva MANUAL y desaloja caché")
    void testSincronizarDesdeGestion_PreservaManual() {
        Map<String, Object> row1 = new HashMap<>();
        row1.put("codigo_cobertura", "750");
        row1.put("codigo_interno", "4751");
        row1.put("codigo_institucion", "475");
        row1.put("idespe", 0);
        row1.put("especialidad", null);
        row1.put("descripcion_interna", "HEMOGRAMA");
        row1.put("descripcion_institucion", "HEMOGRAMA");

        // Identidad (debe filtrarse)
        Map<String, Object> rowIdent = new HashMap<>();
        rowIdent.put("codigo_cobertura", "750");
        rowIdent.put("codigo_interno", "420101");
        rowIdent.put("codigo_institucion", "420101");
        rowIdent.put("idespe", 0);

        when(gestionJdbcTemplate.queryForList(anyString(), eq(Collections.emptyMap())))
                .thenReturn(List.of(row1, rowIdent));
        when(debitosJdbcTemplate.update(contains("DELETE FROM equivalencia_codigo_prestacion WHERE origen = 'GESTION'")))
                .thenReturn(5);
        when(debitosJdbcTemplate.batchUpdate(anyString(), anyList()))
                .thenReturn(new int[] { 1 });
        when(repository.countByOrigenAndActivoTrue("MANUAL")).thenReturn(33L);
        when(cacheManager.getCache(anyString())).thenReturn(cache);

        ResumenSincronizacionEquivalenciasDTO res = service.sincronizarDesdeGestion("SISTEMA_AUTO");

        assertTrue(res.isExito());
        assertEquals(1, res.getTotalSincronizadasGestion());
        assertEquals(33, res.getTotalManualesPreservadas());
        assertEquals(1, res.getCoberturasProcesadas());
        verify(debitosJdbcTemplate).update(contains("WHERE origen = 'GESTION'"));
        verify(cache).clear();
    }

    @Test
    @DisplayName("sincronizarDesdeGestion conserva snapshot local sin fallar si Gestión no está disponible")
    void testSincronizarDesdeGestion_SinConexionGestion() {
        ReflectionTestUtils.setField(service, "gestionJdbcTemplate", null);
        when(repository.countByOrigenAndActivoTrue("MANUAL")).thenReturn(33L);

        ResumenSincronizacionEquivalenciasDTO res = service.sincronizarDesdeGestion("ADMIN");

        assertFalse(res.isExito());
        assertEquals(33, res.getTotalManualesPreservadas());
        verify(debitosJdbcTemplate, never()).update(anyString());
    }

    @Test
    @DisplayName("obtenerEstado devuelve conteos globales de equivalencias activas")
    void testObtenerEstado() {
        LocalDateTime ahora = LocalDateTime.of(2026, 12, 4, 0, 10);
        when(repository.countByActivoTrue()).thenReturn(25024L);
        when(repository.countByOrigenAndActivoTrue("GESTION")).thenReturn(24991L);
        when(repository.countByOrigenAndActivoTrue("MANUAL")).thenReturn(33L);
        when(repository.countDistinctCoberturasActivas()).thenReturn(384L);
        when(repository.findUltimaActualizacionPorOrigen("GESTION")).thenReturn(ahora);

        EstadoEquivalenciasCodigoDTO estado = service.obtenerEstado();

        assertEquals(25024L, estado.getTotalActivas());
        assertEquals(24991L, estado.getTotalGestion());
        assertEquals(33L, estado.getTotalManual());
        assertEquals(384L, estado.getCoberturasCubiertas());
        assertEquals(ahora, estado.getUltimaSincronizacionGestion());
    }
}
