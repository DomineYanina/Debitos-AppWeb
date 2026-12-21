package com.debitos.backend.service;

import com.debitos.backend.dto.EstadoSincronizacionPrestacionesDTO;
import com.debitos.backend.dto.ModificacionDetalleDTO;
import com.debitos.backend.dto.ModificacionLoteDTO;
import com.debitos.backend.dto.PrevisualizacionPrestacionesDTO;
import com.debitos.backend.dto.ResultadoReconciliacionDTO;
import com.debitos.backend.dto.ResumenRefrescoPrestacionesDTO;
import com.debitos.backend.dto.ResumenSincronizacionPrestacionesDTO;
import java.sql.Timestamp;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SincronizacionPrestacionesServiceTest {

    @Mock
    private NamedParameterJdbcTemplate gestionJdbcTemplate;

    @Mock
    private JdbcTemplate gestionRawJdbcTemplate;

    @Mock
    private JdbcTemplate debitosJdbcTemplate;

    @InjectMocks
    private SincronizacionPrestacionesService service;

    @BeforeEach
    void setUp() {
        lenient().when(gestionJdbcTemplate.getJdbcTemplate()).thenReturn(gestionRawJdbcTemplate);
    }

    private void mockCabeceras(List<Object[]> cabeceras) {
        doAnswer(inv -> {
            RowCallbackHandler rch = inv.getArgument(1);
            for (Object[] c : cabeceras) {
                ResultSet rs = mock(ResultSet.class);
                lenient().when(rs.getLong(1)).thenReturn((Long) c[0]);
                lenient().when(rs.getString(2)).thenReturn((String) c[1]);
                lenient().when(rs.getString(3)).thenReturn((String) c[2]);
                lenient().when(rs.getInt(4)).thenReturn((Integer) c[3]);
                lenient().when(rs.getInt(5)).thenReturn((Integer) c[4]);
                rch.processRow(rs);
            }
            return null;
        }).when(debitosJdbcTemplate).query(
                argThat((String sql) -> sql != null && sql.contains("FROM cabecera")),
                any(RowCallbackHandler.class)
        );
    }

    private void mockLiquidacionesGestion(List<Object[]> liquidaciones) {
        doAnswer(inv -> {
            RowCallbackHandler rch = inv.getArgument(2);
            for (Object[] l : liquidaciones) {
                ResultSet rs = mock(ResultSet.class);
                lenient().when(rs.getInt(1)).thenReturn((Integer) l[0]);
                lenient().when(rs.getString(2)).thenReturn((String) l[1]);
                lenient().when(rs.getString(3)).thenReturn((String) l[2]);
                lenient().when(rs.getString(4)).thenReturn((String) l[3]);
                lenient().when(rs.getString(5)).thenReturn((String) l[4]);
                rch.processRow(rs);
            }
            return null;
        }).when(gestionJdbcTemplate).query(
                argThat((String sql) -> sql != null && sql.contains("FROM cob_liquidaciones")),
                anyMap(),
                any(RowCallbackHandler.class)
        );
    }

    private void mockExistentesDebitos(List<Object[]> existentes) {
        doAnswer(inv -> {
            RowCallbackHandler rch = inv.getArgument(1);
            for (Object[] e : existentes) {
                ResultSet rs = mock(ResultSet.class);
                lenient().when(rs.getInt(1)).thenReturn((Integer) e[0]);
                lenient().when(rs.getString(2)).thenReturn((String) e[1]);
                lenient().when(rs.getObject(3)).thenReturn(e[2]);
                rch.processRow(rs);
            }
            return null;
        }).when(debitosJdbcTemplate).query(
                argThat((String sql) -> sql != null && sql.contains("SELECT idregistro, tiporegistro, idcabecera FROM amb_liquidado")),
                any(RowCallbackHandler.class)
        );
    }

    @SuppressWarnings("unchecked")
    private void mockRegistrosLigerosGestion(List<Object[]> ambRows, List<Object[]> intRows) {
        when(gestionJdbcTemplate.query(
                argThat((String sql) -> sql != null && sql.contains("FROM cob_detaliq cd")),
                any(MapSqlParameterSource.class),
                any(RowMapper.class)
        )).thenAnswer(inv -> {
            RowMapper<Object> mapper = inv.getArgument(2);
            List<Object> list = new ArrayList<>();
            int idx = 0;
            for (Object[] row : ambRows) {
                list.add(mapper.mapRow(mockPairRs((Integer) row[0], row[1]), idx++));
            }
            return list;
        });

        when(gestionJdbcTemplate.query(
                argThat((String sql) -> sql != null && sql.contains("FROM int_prestaciones ip")),
                any(MapSqlParameterSource.class),
                any(RowMapper.class)
        )).thenAnswer(inv -> {
            RowMapper<Object> mapper = inv.getArgument(2);
            List<Object> list = new ArrayList<>();
            int idx = 0;
            for (Object[] row : intRows) {
                list.add(mapper.mapRow(mockPairRs((Integer) row[0], row[1]), idx++));
            }
            return list;
        });
    }

    private ResultSet mockPairRs(int idReg, Object idLiq) throws SQLException {
        ResultSet rs = mock(ResultSet.class);
        lenient().when(rs.getInt(1)).thenReturn(idReg);
        lenient().when(rs.getObject(2)).thenReturn(idLiq);
        return rs;
    }

    @Test
    @DisplayName("obtenerEstado - Detecta reimputación en otra factura, respeta idempotencia y evita huérfana espuria")
    void testObtenerEstado_DetectaReimputacionEnOtraFacturaYNoGeneraHuerfanaEspuria() {
        mockCabeceras(List.of(
                new Object[] { 468L, "FCE", "A", 30, 2115 },
                new Object[] { 2353L, "FCE", "A", 30, 2153 },
                new Object[] { 100L, "FCE", "A", 31, 10 },
                new Object[] { 200L, "FCE", "A", 31, 20 }
        ));
        mockLiquidacionesGestion(List.of(
                new Object[] { 340001, "FCE", "A", "0030", "00002115" },
                new Object[] { 342026, "FCE", "A", "0030", "00002153" },
                new Object[] { 10, "FCE", "A", "0031", "00000010" },
                new Object[] { 20, "FCE", "A", "0031", "00000020" }
        ));
        mockExistentesDebitos(List.of(
                new Object[] { 15087029, "Internados", 468L },
                new Object[] { 15087030, "Internados", 468L },
                new Object[] { 15116803, "Internados", 468L },
                new Object[] { 5001, "Ambulatorios", 100L }
        ));
        mockRegistrosLigerosGestion(
                List.of(
                        // Ambulatorio 5001 aparece en 2 liquidaciones simultáneamente: 10 (ya existe) y 20 (nueva factura)
                        new Object[] { 5001, 10 },
                        new Object[] { 5001, 20 }
                ),
                List.of(
                        // 15087029 reimputado a 2153 (cab 2353) -> PENDIENTE
                        new Object[] { 15087029, 342026 },
                        // 15087030 sigue en 2115 (cab 468) -> YA EXISTE
                        new Object[] { 15087030, 340001 },
                        // 15116803 ya existe en 468 pero temporalmente sin liquidación -> NO debe generar huérfana espuria
                        new Object[] { 15116803, null },
                        // 99999999 prestación totalmente nueva sin factura -> PENDIENTE (nueva huérfana)
                        new Object[] { 99999999, null }
                )
        );

        EstadoSincronizacionPrestacionesDTO estado = service.obtenerEstado(2026);

        assertTrue(estado.isConexionOk());
        assertEquals(2L, estado.getTotalGestionAmbulatorios());
        assertEquals(4L, estado.getTotalGestionInternados());
        assertEquals(6L, estado.getTotalGestion());
        assertEquals(3L, estado.getPendientes(),
                "Deben contarse exactamente 3 pendientes: amb 5001 en cab 200, int 15087029 en cab 2353 y nueva huérfana 99999999");
    }

    @Test
    @DisplayName("previsualizar - Marca esReimputacionOtraFactura y filtra solo la factura faltante de un mismo idregistro")
    void testPrevisualizar_MarcaReimputacionYFiltraFacturaFaltante() {
        mockCabeceras(List.of(
                new Object[] { 100L, "FCE", "A", 31, 10 },
                new Object[] { 200L, "FCE", "A", 31, 20 }
        ));
        mockLiquidacionesGestion(List.of(
                new Object[] { 10, "FCE", "A", "0031", "00000010" },
                new Object[] { 20, "FCE", "A", "0031", "00000020" }
        ));
        mockExistentesDebitos(List.<Object[]>of(
                new Object[] { 5001, "Ambulatorios", 100L }
        ));
        mockRegistrosLigerosGestion(
                List.of(
                        new Object[] { 5001, 10 },
                        new Object[] { 5001, 20 }
                ),
                Collections.emptyList()
        );

        // Gestión devuelve ambas filas de cob_detaliq para cd.idregistro IN (5001)
        Map<String, Object> filaFacturaVieja = new HashMap<>();
        filaFacturaVieja.put("idregistro", 5001);
        filaFacturaVieja.put("fecha", Date.valueOf(LocalDate.of(2026, 6, 10)));
        filaFacturaVieja.put("paciente", "PACIENTE PRUEBA");
        filaFacturaVieja.put("codigo", "348869");
        filaFacturaVieja.put("descripcion", "CODIGO VIEJO");
        filaFacturaVieja.put("total", BigDecimal.ZERO);
        filaFacturaVieja.put("iva", BigDecimal.ZERO);
        filaFacturaVieja.put("cob_factura_tipo", "FCE");
        filaFacturaVieja.put("cob_factura_letra", "A");
        filaFacturaVieja.put("cob_factura_ptoventa", "0031");
        filaFacturaVieja.put("cob_factura_numero", "00000010");

        Map<String, Object> filaFacturaNueva = new HashMap<>(filaFacturaVieja);
        filaFacturaNueva.put("codigo", "3488121");
        filaFacturaNueva.put("descripcion", "CODIGO NUEVO");
        filaFacturaNueva.put("total", new BigDecimal("508461.95"));
        filaFacturaNueva.put("iva", new BigDecimal("48315.39"));
        filaFacturaNueva.put("cob_factura_numero", "00000020");

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("WHERE cd.idregistro IN (:ids)")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(filaFacturaVieja, filaFacturaNueva));

        PrevisualizacionPrestacionesDTO prev = service.previsualizar(2026, 300, "Ambulatorios");

        assertEquals(1L, prev.getTotalPendientes());
        assertEquals(1L, prev.getTotalReimputaciones());
        assertEquals(1, prev.getPrestaciones().size());
        assertEquals("3488121", prev.getPrestaciones().get(0).getCodigo());
        assertEquals(200L, prev.getPrestaciones().get(0).getIdcabecera());
        assertTrue(prev.getPrestaciones().get(0).isEsReimputacionOtraFactura());
    }

    @Test
    @DisplayName("sincronizar - Inserta reimputación en nueva factura, usa ON CONFLICT con idcabecera y ejecuta preservación híbrida")
    void testSincronizar_InsertaReimputacionYPreservaTrabajoPrevio() {
        // Sin huérfanas previas en esta prueba
        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("idcabecera IS NULL")),
                any(Object[].class)
        )).thenReturn(Collections.emptyList());

        mockCabeceras(List.of(
                new Object[] { 468L, "FCE", "A", 30, 2115 },
                new Object[] { 2353L, "FCE", "A", 30, 2153 }
        ));
        mockLiquidacionesGestion(List.<Object[]>of(
                new Object[] { 342026, "FCE", "A", "0030", "00002153" }
        ));
        mockExistentesDebitos(List.<Object[]>of(
                new Object[] { 15087029, "Internados", 468L }
        ));
        mockRegistrosLigerosGestion(
                Collections.emptyList(),
                List.<Object[]>of(new Object[] { 15087029, 342026 })
        );

        Map<String, Object> filaInt = new HashMap<>();
        filaInt.put("idregistro", 15087029);
        filaInt.put("fecha", Date.valueOf(LocalDate.of(2026, 5, 26)));
        filaInt.put("paciente", "UBERMAN MARCELO EDUARDO");
        filaInt.put("codigo", "3488121");
        filaInt.put("descripcion", "ANGIORESONANCIA");
        filaInt.put("cantidad", 1);
        filaInt.put("especialista", new BigDecimal("460146.56"));
        filaInt.put("ayudantes", BigDecimal.ZERO);
        filaInt.put("anestesista", BigDecimal.ZERO);
        filaInt.put("gastos", BigDecimal.ZERO);
        filaInt.put("iva", new BigDecimal("48315.39"));
        filaInt.put("cob_factura_tipo", "FCE");
        filaInt.put("cob_factura_letra", "A");
        filaInt.put("cob_factura_ptoventa", "0030");
        filaInt.put("cob_factura_numero", "00002153");

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM int_prestaciones ip")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(filaInt));

        when(debitosJdbcTemplate.batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liquidado")),
                anyList()
        )).thenReturn(new int[] { 1 });

        // Post-inserción A: encuentra una NC importada desde 468 con destino 2353
        Map<String, Object> candImp = new HashMap<>();
        candImp.put("id_nc", 888);
        candImp.put("id_amb_nuevo", 55000001);
        candImp.put("id_amb_previo", 43612149);
        candImp.put("idcab_destino", 2353L);
        candImp.put("idregistro", 15087029);
        candImp.put("tiporegistro", "Internados");
        candImp.put("idcab_origen", 468L);

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("nc.idcabecera_factura_destino = al_new.idcabecera")),
                eq(2353L)
        )).thenReturn(List.of(candImp));

        lenient().when(debitosJdbcTemplate.update(
                eq("UPDATE notadecredito SET id_prestacion = ? WHERE id = ? AND id_prestacion = ?"),
                eq(55000001), eq(888), eq(43612149)
        )).thenReturn(1);

        lenient().when(debitosJdbcTemplate.update(
                eq("UPDATE notadedebito SET id_prestacion = ? WHERE id_notadecredito = ? AND id_prestacion = ?"),
                eq(55000001), eq(888), eq(43612149)
        )).thenReturn(1);

        // Post-inserción B: detecta 1 coincidencia con prestación manual
        lenient().when(debitosJdbcTemplate.update(
                argThat((String sql) -> sql != null && sql.contains("'MANUAL_COINCIDENTE'")),
                eq(2353L)
        )).thenReturn(1);

        ResumenSincronizacionPrestacionesDTO resumen = service.sincronizar("admin", 2026);

        assertTrue(resumen.isExito());
        assertEquals(1, resumen.getNuevasInsertadas());
        assertEquals(1, resumen.getVinculadasCabecera());
        assertEquals(1, resumen.getImportadasRevinculadas());
        assertEquals(1, resumen.getManualesCoincidentesDetectadas());

        ArgumentCaptor<String> sqlCaptor = ArgumentCaptor.forClass(String.class);
        verify(debitosJdbcTemplate).batchUpdate(sqlCaptor.capture(), anyList());
        assertTrue(sqlCaptor.getValue().contains("ON CONFLICT (idregistro, COALESCE(tiporegistro, ''), COALESCE(idcabecera, -1)) DO NOTHING"),
                "El INSERT debe usar la nueva clave única compuesta con idcabecera compatible con PG 9.6");
        verify(debitosJdbcTemplate).update(
                eq("UPDATE notadedebito SET id_prestacion = ? WHERE id_notadecredito = ? AND id_prestacion = ?"),
                eq(55000001), eq(888), eq(43612149)
        );
    }

    @Test
    @DisplayName("reconciliarHuerfanasConCabecera - Actualiza por amb_liquidado.id con guarda NOT EXISTS y limpia redundante respaldando")
    void testReconciliarHuerfanas_GuardaColisionYBackupRedundante() {
        mockCabeceras(List.<Object[]>of(new Object[] { 2353L, "FCE", "A", 30, 2153 }));

        // Fase 1 Ambulatorios: vacía
        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("tiporegistro = 'Ambulatorios'")),
                any(Object[].class)
        )).thenReturn(Collections.emptyList());

        // Fase 2 Internados: 2 huérfanas (1 reconcilia OK, 1 colisiona con fila ya existente en 2353)
        Map<String, Object> h1 = Map.of("id", 9001, "idregistro", 15087029);
        Map<String, Object> h2 = Map.of("id", 9002, "idregistro", 15087030);
        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("tiporegistro = 'Internados'")),
                any(Object[].class)
        )).thenReturn(List.of(h1, h2)).thenReturn(Collections.emptyList());

        Map<String, Object> g1 = new HashMap<>();
        g1.put("idregistro", 15087029);
        g1.put("tipo_doc", "FCE");
        g1.put("letra", "A");
        g1.put("num4", "0030");
        g1.put("num8", "00002153");
        g1.put("codigo", "3488121");
        g1.put("descripcion", "ANGIORESONANCIA");
        g1.put("cantidad", 1);
        g1.put("especialista", new BigDecimal("460146.56"));
        g1.put("iva", new BigDecimal("48315.39"));

        Map<String, Object> g2 = new HashMap<>(g1);
        g2.put("idregistro", 15087030);
        g2.put("codigo", "348860");

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM int_prestaciones ip")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(g1, g2));

        // h1 actualiza (1 fila), h2 no actualiza (0 filas por NOT EXISTS colisión)
        when(debitosJdbcTemplate.batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("UPDATE amb_liquidado al") && sql.contains("AND NOT EXISTS")),
                anyList()
        )).thenReturn(new int[] { 1, 0 });

        ResultadoReconciliacionDTO res = service.reconciliarHuerfanasConCabecera(2026);

        assertTrue(res.isExito());
        assertEquals(1, res.getInternadosReconciliados());
        assertEquals(1, res.getTotalReconciliadas());

        // Verifica respaldo y limpieza únicamente de la huérfana redundante 9002
        verify(debitosJdbcTemplate).update(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liquidado_backup_dedup")),
                eq("Internados"), eq(9002)
        );
        verify(debitosJdbcTemplate).update(
                argThat((String sql) -> sql != null && sql.contains("DELETE FROM amb_liquidado al")),
                eq(9002)
        );
    }

    @Test
    @DisplayName("previsualizar - Con soloReimputaciones=true consulta y devuelve únicamente prestaciones reimputadas")
    void testPrevisualizar_SoloReimputacionesFiltraUnicamenteReimputaciones() {
        mockCabeceras(List.of(
                new Object[] { 468L, "FCE", "A", 30, 2115 },
                new Object[] { 2353L, "FCE", "A", 30, 2153 }
        ));
        mockLiquidacionesGestion(List.<Object[]>of(
                new Object[] { 342026, "FCE", "A", "0030", "00002153" }
        ));
        mockExistentesDebitos(List.<Object[]>of(
                new Object[] { 15087029, "Internados", 468L }
        ));
        mockRegistrosLigerosGestion(
                Collections.emptyList(),
                List.of(
                        // 15087029 ya existe en 468 -> REIMPUTACION en 2353
                        new Object[] { 15087029, 342026 },
                        // 88888888 no existe en Débitos -> ALTA NUEVA (no reimputación)
                        new Object[] { 88888888, 342026 }
                )
        );

        Map<String, Object> filaReimp = new HashMap<>();
        filaReimp.put("idregistro", 15087029);
        filaReimp.put("fecha", Date.valueOf(LocalDate.of(2026, 5, 26)));
        filaReimp.put("paciente", "UBERMAN MARCELO EDUARDO");
        filaReimp.put("codigo", "3488121");
        filaReimp.put("descripcion", "ANGIORESONANCIA");
        filaReimp.put("especialista", new BigDecimal("460146.56"));
        filaReimp.put("iva", new BigDecimal("48315.39"));
        filaReimp.put("cob_factura_tipo", "FCE");
        filaReimp.put("cob_factura_letra", "A");
        filaReimp.put("cob_factura_ptoventa", "0030");
        filaReimp.put("cob_factura_numero", "00002153");

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("WHERE ip.id IN (:ids)")),
                argThat((MapSqlParameterSource p) -> {
                    Object ids = p != null ? p.getValue("ids") : null;
                    return ids instanceof List<?> l && l.size() == 1 && l.contains(15087029);
                })
        )).thenReturn(List.of(filaReimp));

        PrevisualizacionPrestacionesDTO prev = service.previsualizar(2026, 300, "Internados", true);

        // Los contadores globales siguen mostrando ambos totales reales
        assertEquals(2L, prev.getTotalPendientes());
        assertEquals(2L, prev.getTotalInternados());
        assertEquals(1L, prev.getTotalReimputaciones());
        // Pero la muestra devuelta contiene exclusivamente la reimputación
        assertEquals(1, prev.getPrestaciones().size());
        assertEquals(15087029, prev.getPrestaciones().get(0).getIdregistro());
        assertTrue(prev.getPrestaciones().get(0).isEsReimputacionOtraFactura());
    }

    @Test
    @DisplayName("refrescarFacturaDesdeGestion (dryRun=true) - Detecta recodificación e importe, bloquea NC/ND y excluye manuales/forzadas sin escribir en BD")
    void testRefrescarFactura_DryRunDetectaCambiosYProtegeBloqueadas() {
        Map<String, Object> cab = new HashMap<>();
        cab.put("id", 143093L);
        cab.put("tipo", "FAC");
        cab.put("letra", "B");
        cab.put("ptovta", 30);
        cab.put("numero", 4484);
        cab.put("comprobante", "FAC B0030-00004484");
        cab.put("tiporegistro", "Internados");

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cabecera") && sql.contains("WHERE id = ?")),
                eq(143093L)
        )).thenReturn(List.of(cab));

        // Gestión: 15598797 recodificada a 180 con $5415.10; 15598798 bloqueada con NC/ND; 15598799 solo diferencia cosmética en descripción; 15598800 con forzar_valores
        Map<String, Object> g1 = new HashMap<>();
        g1.put("idregistro", 15598797);
        g1.put("codigo", "180");
        g1.put("descripcion", "COMPLEM. VALORACION INMUNOQUIMICA C10C15");
        g1.put("cantidad", BigDecimal.ONE);
        g1.put("especialista", new BigDecimal("5415.10"));
        g1.put("ayudantes", BigDecimal.ZERO);
        g1.put("anestesista", BigDecimal.ZERO);
        g1.put("gastos", BigDecimal.ZERO);
        g1.put("iva", BigDecimal.ZERO);

        Map<String, Object> g2 = new HashMap<>(g1);
        g2.put("idregistro", 15598798);
        g2.put("especialista", new BigDecimal("5448.79"));

        Map<String, Object> g3 = new HashMap<>(g1);
        g3.put("idregistro", 15598799);
        g3.put("codigo", "1061");
        g3.put("descripcion", "ANTI RO SIN TILDE");
        g3.put("especialista", new BigDecimal("1000.00"));

        Map<String, Object> g4 = new HashMap<>(g1);
        g4.put("idregistro", 15598800);
        g4.put("codigo", "1062");
        g4.put("especialista", new BigDecimal("9999.00"));

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null
                        && sql.contains("COALESCE(NULLIF(TRIM(cdi.codigo), ''), NULLIF(TRIM(cp.codigo), ''))")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(g1, g2, g3, g4));

        Map<String, Object> l1 = new HashMap<>();
        l1.put("id", 32788602);
        l1.put("idregistro", 15598797);
        l1.put("tiporegistro", "Internados");
        l1.put("paciente", "HERRERA NORMA GRACIELA");
        l1.put("fecha", Date.valueOf(LocalDate.of(2026, 9, 21)));
        l1.put("codigo", "1791");
        l1.put("descripcion", "DOSAJE DE C3");
        l1.put("cantidad", 1.0);
        l1.put("especialista", 0.0);
        l1.put("ayudantes", 0.0);
        l1.put("anestesista", 0.0);
        l1.put("gastos", 0.0);
        l1.put("iva", 0.0);
        l1.put("total_neto", 0.0);
        l1.put("total", 0.0);
        l1.put("forzar_valores", null);
        l1.put("tiene_nc_nd", false);
        l1.put("es_manual", false);

        Map<String, Object> l2 = new HashMap<>(l1);
        l2.put("id", 32778578);
        l2.put("idregistro", 15598798);
        l2.put("codigo", "1792");
        l2.put("descripcion", "DOSAJE DE C4");
        l2.put("tiene_nc_nd", true);

        Map<String, Object> l3 = new HashMap<>(l1);
        l3.put("id", 32788604);
        l3.put("idregistro", 15598799);
        l3.put("codigo", "1061");
        l3.put("descripcion", "ANTI RO N°1");
        l3.put("especialista", 1000.0);
        l3.put("total_neto", 1000.0);
        l3.put("total", 1000.0);

        Map<String, Object> l4 = new HashMap<>(l1);
        l4.put("id", 32773438);
        l4.put("idregistro", 15598800);
        l4.put("codigo", "1062");
        l4.put("total", 500.0);
        l4.put("forzar_valores", "SI");

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM amb_liquidado al") && sql.contains("WHERE al.idcabecera = ?")),
                eq(143093L)
        )).thenReturn(List.of(l1, l2, l3, l4));

        ResumenRefrescoPrestacionesDTO res = service.refrescarFacturaDesdeGestion(143093L, "admin", true);

        assertTrue(res.isExito());
        assertTrue(res.isDryRun());
        assertEquals("FAC B0030-00004484", res.getComprobante());
        assertEquals(1, res.getPrestacionesActualizadas());
        assertEquals(5, res.getCamposActualizados()); // CODIGO, DESCRIPCION, ESPECIALISTA, TOTAL_NETO, TOTAL
        assertEquals(1, res.getPrestacionesBloqueadasNcNd());
        assertEquals(new BigDecimal("1500.00"), res.getTotalAntes());
        assertEquals(new BigDecimal("6915.10"), res.getTotalDespues()); // 1500 + 5415.10 (bloqueada no cambia)
        assertEquals(10, res.getDetalles().size());
        assertTrue(res.getDetalles().stream().anyMatch(d -> "ACTUALIZABLE".equals(d.getEstado()) && "180".equals(d.getValorNuevo())));
        assertTrue(res.getDetalles().stream().anyMatch(d -> "BLOQUEADA_NC_ND".equals(d.getEstado()) && Integer.valueOf(15598798).equals(d.getIdregistro())));

        // En dryRun no debe escribir en BD
        verify(debitosJdbcTemplate, never()).batchUpdate(anyString(), anyList());
        verify(debitosJdbcTemplate, never()).queryForObject(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones")),
                eq(Long.class), any(), any(), any(), any(), any(), any(), any(), any()
        );
    }

    @Test
    @DisplayName("refrescarFacturaDesdeGestion (dryRun=false) - Aplica UPDATE solo a filas sin NC/ND y registra cabecera + detalles en amb_liq_modificaciones")
    void testRefrescarFactura_AplicaCambiosYRegistraAuditoria() {
        Map<String, Object> cab = new HashMap<>();
        cab.put("id", 143093L);
        cab.put("tipo", "FAC");
        cab.put("letra", "B");
        cab.put("ptovta", 30);
        cab.put("numero", 4484);
        cab.put("comprobante", "FAC B0030-00004484");
        cab.put("tiporegistro", "Internados");

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cabecera") && sql.contains("WHERE id = ?")),
                eq(143093L)
        )).thenReturn(List.of(cab));

        Map<String, Object> g1 = new HashMap<>();
        g1.put("idregistro", 15598797);
        g1.put("codigo", "180");
        g1.put("descripcion", "COMPLEM. VALORACION INMUNOQUIMICA C10C15");
        g1.put("cantidad", BigDecimal.ONE);
        g1.put("especialista", new BigDecimal("5415.10"));
        g1.put("ayudantes", BigDecimal.ZERO);
        g1.put("anestesista", BigDecimal.ZERO);
        g1.put("gastos", BigDecimal.ZERO);
        g1.put("iva", BigDecimal.ZERO);

        Map<String, Object> g2 = new HashMap<>(g1);
        g2.put("idregistro", 15598798);
        g2.put("especialista", new BigDecimal("5448.79"));

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM int_prestaciones ip")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(g1, g2));

        Map<String, Object> l1 = new HashMap<>();
        l1.put("id", 32788602);
        l1.put("idregistro", 15598797);
        l1.put("tiporegistro", "Internados");
        l1.put("paciente", "HERRERA NORMA GRACIELA");
        l1.put("fecha", Date.valueOf(LocalDate.of(2026, 9, 21)));
        l1.put("codigo", "1791");
        l1.put("descripcion", "DOSAJE DE C3");
        l1.put("cantidad", 1.0);
        l1.put("especialista", 0.0);
        l1.put("ayudantes", 0.0);
        l1.put("anestesista", 0.0);
        l1.put("gastos", 0.0);
        l1.put("iva", 0.0);
        l1.put("total_neto", 0.0);
        l1.put("total", 0.0);
        l1.put("forzar_valores", null);
        l1.put("tiene_nc_nd", false);
        l1.put("es_manual", false);

        Map<String, Object> l2 = new HashMap<>(l1);
        l2.put("id", 32778578);
        l2.put("idregistro", 15598798);
        l2.put("codigo", "1792");
        l2.put("descripcion", "DOSAJE DE C4");
        l2.put("tiene_nc_nd", true);

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM amb_liquidado al") && sql.contains("WHERE al.idcabecera = ?")),
                eq(143093L)
        )).thenReturn(List.of(l1, l2));

        // Sin alertas previas duplicadas
        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM amb_liq_modificaciones_detalle") && sql.contains("BLOQUEADA_NC_ND")),
                any(Object[].class)
        )).thenReturn(Collections.emptyList());

        when(debitosJdbcTemplate.queryForObject(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones")),
                eq(Long.class), any(), any(), any(), any(), any(), any(), any(), any()
        )).thenReturn(77L);

        when(debitosJdbcTemplate.batchUpdate(anyString(), anyList())).thenReturn(new int[] { 1 });

        ResumenRefrescoPrestacionesDTO res = service.refrescarFacturaDesdeGestion(143093L, "yanina", false);

        assertTrue(res.isExito());
        assertFalse(res.isDryRun());
        assertEquals(77L, res.getIdModificacion());
        assertEquals(1, res.getPrestacionesActualizadas());
        assertEquals(1, res.getPrestacionesBloqueadasNcNd());
        assertEquals(1, res.getAlertasNuevasRegistradas());

        // Verifica que el UPDATE a amb_liquidado solo reciba 1 fila (la no bloqueada 32788602)
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> updateCaptor = ArgumentCaptor.forClass(List.class);
        verify(debitosJdbcTemplate).batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("UPDATE amb_liquidado al") && sql.contains("forzar_valores")),
                updateCaptor.capture()
        );
        assertEquals(1, updateCaptor.getValue().size());
        assertEquals("180", updateCaptor.getValue().get(0)[0]);
        assertNull(updateCaptor.getValue().get(0)[3], "En Internados coseguroNuevo debe ser null para preservar al.coseguro");
        assertEquals(32788602, updateCaptor.getValue().get(0)[11]);

        // Verifica que se insertaron los 10 detalles (5 APLICADA + 5 BLOQUEADA_NC_ND)
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> detCaptor = ArgumentCaptor.forClass(List.class);
        verify(debitosJdbcTemplate).batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones_detalle")),
                detCaptor.capture()
        );
        assertEquals(10, detCaptor.getValue().size());
        long cantAplicadas = detCaptor.getValue().stream().filter(r -> "APLICADA".equals(r[6])).count();
        long cantBloqueadas = detCaptor.getValue().stream().filter(r -> "BLOQUEADA_NC_ND".equals(r[6])).count();
        assertEquals(5L, cantAplicadas);
        assertEquals(5L, cantBloqueadas);
    }

    @Test
    @DisplayName("obtenerHistorialModificaciones y obtenerDetalleModificacion - Mapean correctamente los resultados")
    void testHistorialYDetalleModificaciones() {
        Map<String, Object> lote = new HashMap<>();
        lote.put("id", 77L);
        lote.put("fecha_hora", Timestamp.valueOf(LocalDateTime.of(2026, 12, 4, 9, 0)));
        lote.put("origen", "FACTURA_MANUAL");
        lote.put("usuario", "yanina");
        lote.put("idcabecera", 143093L);
        lote.put("comprobante", "FAC B0030-00004484");
        lote.put("anio_procesado", 2026);
        lote.put("cantidad_prestaciones", 430);
        lote.put("cantidad_cambios", 1058);
        lote.put("cantidad_bloqueadas", 2);
        lote.put("observaciones", "Refresco puntual");

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM amb_liq_modificaciones m")),
                any(Object[].class)
        )).thenReturn(List.of(lote));

        List<ModificacionLoteDTO> lotes = service.obtenerHistorialModificaciones(
                LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 4), "FACTURA_MANUAL", 143093L, true, 50);

        assertEquals(1, lotes.size());
        assertEquals(77L, lotes.get(0).getId());
        assertEquals("FAC B0030-00004484", lotes.get(0).getComprobante());
        assertEquals(430, lotes.get(0).getCantidadPrestaciones());
        assertEquals(2, lotes.get(0).getCantidadBloqueadas());

        Map<String, Object> det = new HashMap<>();
        det.put("id", 10L);
        det.put("id_modificacion", 77L);
        det.put("id_prestacion", 32788602);
        det.put("idregistro", 15598797);
        det.put("paciente", "HERRERA NORMA GRACIELA");
        det.put("fecha_prestacion", Date.valueOf(LocalDate.of(2026, 9, 21)));
        det.put("comprobante", "FAC B0030-00004484");
        det.put("tipo_modificacion", "CODIGO");
        det.put("valor_previo", "1791");
        det.put("valor_nuevo", "180");
        det.put("estado", "APLICADA");

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM amb_liq_modificaciones_detalle d")),
                any(Object[].class)
        )).thenReturn(List.of(det));

        List<ModificacionDetalleDTO> detalles = service.obtenerDetalleModificacion(77L, "APLICADA", "CODIGO", 143093L);
        assertEquals(1, detalles.size());
        assertEquals("1791", detalles.get(0).getValorPrevio());
        assertEquals("180", detalles.get(0).getValorNuevo());
        assertEquals("APLICADA", detalles.get(0).getEstado());
    }

    @Test
    @DisplayName("refrescarCambiosDesdeGestion - Evalúa por lotes usando idliquidacion IN sin N+1 y filtra facturas al día fuera de ventana")
    void testRefrescarCambiosAnual_BatchSinNMasUno() {
        // 2 liquidaciones en Gestión: una con desfase real (348793) y otra vieja ya cuadrada (300001)
        Map<String, Object> liqDesfasada = new HashMap<>();
        liqDesfasada.put("idliquidacion", 348793);
        liqDesfasada.put("tipo", "FAC");
        liqDesfasada.put("letra", "B");
        liqDesfasada.put("num4", "0030");
        liqDesfasada.put("num8", "00004484");
        liqDesfasada.put("ambint", "I");
        liqDesfasada.put("fecha", Date.valueOf(LocalDate.of(2026, 2, 1)));
        liqDesfasada.put("neto", new BigDecimal("5415.10"));

        Map<String, Object> liqCuadradaVieja = new HashMap<>();
        liqCuadradaVieja.put("idliquidacion", 300001);
        liqCuadradaVieja.put("tipo", "FAC");
        liqCuadradaVieja.put("letra", "A");
        liqCuadradaVieja.put("num4", "0030");
        liqCuadradaVieja.put("num8", "00000001");
        liqCuadradaVieja.put("ambint", "I");
        liqCuadradaVieja.put("fecha", Date.valueOf(LocalDate.of(2026, 1, 15)));
        liqCuadradaVieja.put("neto", new BigDecimal("1000.00"));

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cob_liquidaciones") && sql.contains("COALESCE(neto, 0)")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(liqDesfasada, liqCuadradaVieja));

        Map<String, Object> fac1 = new HashMap<>();
        fac1.put("id", 143093L);
        fac1.put("tipo", "FAC");
        fac1.put("letra", "B");
        fac1.put("ptovta", 30);
        fac1.put("numero", 4484);
        fac1.put("comprobante", "FAC B0030-00004484");
        fac1.put("tiporegistro", "Internados");
        fac1.put("suma_amb", BigDecimal.ZERO);

        Map<String, Object> fac2 = new HashMap<>();
        fac2.put("id", 100001L);
        fac2.put("tipo", "FAC");
        fac2.put("letra", "A");
        fac2.put("ptovta", 30);
        fac2.put("numero", 1);
        fac2.put("comprobante", "FAC A0030-00000001");
        fac2.put("tiporegistro", "Internados");
        fac2.put("suma_amb", new BigDecimal("1000.00"));

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("WITH facs AS")),
                any(Date.class), any(Date.class)
        )).thenReturn(List.of(fac1, fac2));

        Map<String, Object> gRow = new HashMap<>();
        gRow.put("idregistro", 15598797);
        gRow.put("idliquidacion", 348793);
        gRow.put("codigo", "180");
        gRow.put("descripcion", "COMPLEM. VALORACION INMUNOQUIMICA C10C15");
        gRow.put("cantidad", BigDecimal.ONE);
        gRow.put("especialista", new BigDecimal("5415.10"));
        gRow.put("ayudantes", BigDecimal.ZERO);
        gRow.put("anestesista", BigDecimal.ZERO);
        gRow.put("gastos", BigDecimal.ZERO);
        gRow.put("iva", BigDecimal.ZERO);

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("WHERE ip.idliquidacion IN (:idsLiq)")),
                argThat((MapSqlParameterSource p) -> {
                    if (p == null || !p.hasValue("idsLiq")) return false;
                    Object v = p.getValue("idsLiq");
                    return v instanceof List<?> l && l.size() == 1 && l.contains(348793);
                })
        )).thenReturn(List.of(gRow));

        Map<String, Object> lRow = new HashMap<>();
        lRow.put("id", 32788602);
        lRow.put("idcabecera", 143093L);
        lRow.put("idregistro", 15598797);
        lRow.put("tiporegistro", "Internados");
        lRow.put("paciente", "HERRERA NORMA GRACIELA");
        lRow.put("fecha", Date.valueOf(LocalDate.of(2026, 9, 21)));
        lRow.put("codigo", "1791");
        lRow.put("descripcion", "DOSAJE DE C3");
        lRow.put("cantidad", 1.0);
        lRow.put("especialista", 0.0);
        lRow.put("ayudantes", 0.0);
        lRow.put("anestesista", 0.0);
        lRow.put("gastos", 0.0);
        lRow.put("iva", 0.0);
        lRow.put("total_neto", 0.0);
        lRow.put("total", 0.0);
        lRow.put("forzar_valores", null);
        lRow.put("tiene_nc_nd", false);
        lRow.put("es_manual", false);

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("WHERE al.idcabecera IN (") && sql.contains("tiene_nc_nd")),
                any(Object[].class)
        )).thenReturn(List.of(lRow));

        when(debitosJdbcTemplate.queryForObject(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones")),
                eq(Long.class), any(), any(), any(), any(), any(), any(), any(), any()
        )).thenReturn(99L);
        when(debitosJdbcTemplate.batchUpdate(anyString(), anyList())).thenReturn(new int[] { 1 });

        ResumenRefrescoPrestacionesDTO res = service.refrescarCambiosDesdeGestion("yanina", 2026, "SYNC_MANUAL");

        assertTrue(res.isExito(), () -> "Debe ser exitoso: " + res.getMensaje());
        verify(gestionJdbcTemplate).queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cob_liquidaciones")),
                any(MapSqlParameterSource.class)
        );
        verify(debitosJdbcTemplate).queryForList(
                argThat((String sql) -> sql != null && sql.contains("WITH facs AS")),
                any(Date.class), any(Date.class)
        );
        assertEquals(1, res.getFacturasEvaluadas(), () -> "Solo debe evaluar la factura desfasada (348793), omitiendo la vieja ya cuadrada. Msg=" + res.getMensaje());
        assertEquals(1, res.getPrestacionesActualizadas());
        assertEquals(99L, res.getIdModificacion());
    }

    @Test
    @DisplayName("refrescarImportesInternadosCero - Actualiza solo campos monetarios preservando código interno y respetando guarda NC/ND")
    void testRefrescarImportesInternadosCero_PreservaCodigoInterno() {
        Map<String, Object> filaLocal = new HashMap<>();
        filaLocal.put("id", 500001);
        filaLocal.put("idregistro", 15682766);
        filaLocal.put("idcabecera", 143049L);
        filaLocal.put("tipo", "FCE");
        filaLocal.put("letra", "A");
        filaLocal.put("ptovta", 30);
        filaLocal.put("numero", 2235);
        filaLocal.put("especialista", BigDecimal.ZERO);
        filaLocal.put("ayudantes", BigDecimal.ZERO);
        filaLocal.put("anestesista", BigDecimal.ZERO);
        filaLocal.put("gastos", BigDecimal.ZERO);
        filaLocal.put("iva", BigDecimal.ZERO);
        filaLocal.put("total_neto", BigDecimal.ZERO);
        filaLocal.put("total", BigDecimal.ZERO);

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null
                        && sql.contains("al.tiporegistro = 'Internados'")
                        && sql.contains("COALESCE(al.total, 0) = 0")
                        && sql.contains("NOT EXISTS (SELECT 1 FROM notadecredito")),
                any(Date.class), any(Date.class)
        )).thenReturn(List.of(filaLocal));

        Map<String, Object> filaGestion = new HashMap<>();
        filaGestion.put("idregistro", 15682766);
        filaGestion.put("tipo", "FCE");
        filaGestion.put("letra", "A");
        filaGestion.put("num4", "0030");
        filaGestion.put("num8", "00002235");
        filaGestion.put("especialista", BigDecimal.ZERO);
        filaGestion.put("ayudantes", BigDecimal.ZERO);
        filaGestion.put("anestesista", BigDecimal.ZERO);
        filaGestion.put("gastos", new BigDecimal("76197.00"));
        filaGestion.put("iva", BigDecimal.ZERO);

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cob_detaliq_i cdi")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(filaGestion));

        when(debitosJdbcTemplate.batchUpdate(
                argThat((String sql) -> sql != null
                        && sql.contains("UPDATE amb_liquidado al")
                        && !sql.contains("codigo       =")
                        && !sql.contains("descripcion  =")
                        && sql.contains("NOT EXISTS (SELECT 1 FROM notadecredito")),
                anyList()
        )).thenReturn(new int[] { 1 });

        when(debitosJdbcTemplate.queryForObject(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones")),
                eq(Long.class), any(), any(), any(), any(), any(), any(), any(), any()
        )).thenReturn(120L);
        when(debitosJdbcTemplate.batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones_detalle")),
                anyList()
        )).thenReturn(new int[] { 3 });

        ResumenRefrescoPrestacionesDTO res = service.refrescarImportesInternadosCero("yanina", 2026, "INT_CERO_MANUAL");

        assertTrue(res.isExito());
        assertEquals("INT_CERO_MANUAL", res.getOrigen());
        assertEquals(1, res.getFacturasEvaluadas());
        assertEquals(1, res.getPrestacionesActualizadas());
        assertEquals(new BigDecimal("76197.00"), res.getTotalDespues());
        assertEquals(120L, res.getIdModificacion());
        // Verificar que ningún UPDATE tocó las columnas codigo o descripcion
        verify(debitosJdbcTemplate).batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("UPDATE amb_liquidado") && !sql.contains("codigo")),
                anyList()
        );
    }

    @Test
    @DisplayName("refrescarFacturaDesdeGestion (Ambulatorios) - Detecta y actualiza coseguro y código liquidado, bloqueando filas con NC/ND")
    void testRefrescarFacturaAmbulatorios_ActualizaCoseguroYCodigoYRespetaBloqueoNcNd() {
        Map<String, Object> cab = new HashMap<>();
        cab.put("id", 4480L);
        cab.put("tipo", "FAC");
        cab.put("letra", "A");
        cab.put("ptovta", 31);
        cab.put("numero", 9364);
        cab.put("comprobante", "FAC A0031-00009364");
        cab.put("tiporegistro", "Ambulatorios");

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cabecera") && sql.contains("WHERE id = ?")),
                eq(4480L)
        )).thenReturn(List.of(cab));

        Map<String, Object> gBloqueada = new HashMap<>();
        gBloqueada.put("idregistro", 25590291);
        gBloqueada.put("codigo", "25017001");
        gBloqueada.put("descripcion", "MODULO FISIO KINESIO LASER MAGNETO");
        gBloqueada.put("cantidad", BigDecimal.ONE);
        gBloqueada.put("coseguro", new BigDecimal("9964.47"));
        gBloqueada.put("especialista", new BigDecimal("9964.47"));
        gBloqueada.put("ayudantes", BigDecimal.ZERO);
        gBloqueada.put("anestesista", BigDecimal.ZERO);
        gBloqueada.put("gastos", BigDecimal.ZERO);
        gBloqueada.put("iva", BigDecimal.ZERO);
        gBloqueada.put("total", BigDecimal.ZERO);

        Map<String, Object> gActualizable = new HashMap<>();
        gActualizable.put("idregistro", 25598655);
        gActualizable.put("codigo", "25017001");
        gActualizable.put("descripcion", "MODULO FISIO KINESIO LASER MAGNETO");
        gActualizable.put("cantidad", BigDecimal.ONE);
        gActualizable.put("coseguro", new BigDecimal("1200.00"));
        gActualizable.put("especialista", new BigDecimal("10153.79"));
        gActualizable.put("ayudantes", BigDecimal.ZERO);
        gActualizable.put("anestesista", BigDecimal.ZERO);
        gActualizable.put("gastos", BigDecimal.ZERO);
        gActualizable.put("iva", BigDecimal.ZERO);
        gActualizable.put("total", new BigDecimal("10153.79"));

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cob_detaliq cd") && sql.contains("COALESCE(cd.coseguro, 0)")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(gBloqueada, gActualizable));

        Map<String, Object> lBloqueada = new HashMap<>();
        lBloqueada.put("id", 43790626);
        lBloqueada.put("idregistro", 25590291);
        lBloqueada.put("tiporegistro", "Ambulatorios");
        lBloqueada.put("paciente", "BENITEZ SANCHEZ GUSTAVO");
        lBloqueada.put("fecha", Date.valueOf(LocalDate.of(2026, 6, 30)));
        lBloqueada.put("codigo", "258801");
        lBloqueada.put("descripcion", "MODULO FISIO-KINESIO-LASER-MAGNETO");
        lBloqueada.put("cantidad", 1.0);
        lBloqueada.put("coseguro", new BigDecimal("97590.00"));
        lBloqueada.put("especialista", new BigDecimal("9964.47"));
        lBloqueada.put("ayudantes", BigDecimal.ZERO);
        lBloqueada.put("anestesista", BigDecimal.ZERO);
        lBloqueada.put("gastos", BigDecimal.ZERO);
        lBloqueada.put("iva", BigDecimal.ZERO);
        lBloqueada.put("total_neto", BigDecimal.ZERO);
        lBloqueada.put("total", BigDecimal.ZERO);
        lBloqueada.put("forzar_valores", null);
        lBloqueada.put("tiene_nc_nd", true);
        lBloqueada.put("es_manual", false);

        Map<String, Object> lActualizable = new HashMap<>(lBloqueada);
        lActualizable.put("id", 43804633);
        lActualizable.put("idregistro", 25598655);
        lActualizable.put("fecha", Date.valueOf(LocalDate.of(2026, 7, 1)));
        lActualizable.put("coseguro", BigDecimal.ZERO);
        lActualizable.put("especialista", new BigDecimal("10153.79"));
        lActualizable.put("total_neto", new BigDecimal("10153.79"));
        lActualizable.put("total", new BigDecimal("10153.79"));
        lActualizable.put("tiene_nc_nd", false);

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM amb_liquidado al") && sql.contains("al.coseguro") && sql.contains("WHERE al.idcabecera = ?")),
                eq(4480L)
        )).thenReturn(List.of(lBloqueada, lActualizable));

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM amb_liq_modificaciones_detalle") && sql.contains("BLOQUEADA_NC_ND")),
                any(Object[].class)
        )).thenReturn(Collections.emptyList());

        when(debitosJdbcTemplate.queryForObject(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones")),
                eq(Long.class), any(), any(), any(), any(), any(), any(), any(), any()
        )).thenReturn(88L);

        when(debitosJdbcTemplate.batchUpdate(anyString(), anyList())).thenReturn(new int[] { 1 });

        ResumenRefrescoPrestacionesDTO res = service.refrescarFacturaDesdeGestion(4480L, "yanina", false);

        assertTrue(res.isExito());
        assertEquals(88L, res.getIdModificacion());
        assertEquals(1, res.getPrestacionesActualizadas());
        assertEquals(1, res.getPrestacionesBloqueadasNcNd());
        assertEquals(3, res.getCamposActualizados(), "Debe detectar CODIGO, DESCRIPCION y COSEGURO en la fila actualizable");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> updateCaptor = ArgumentCaptor.forClass(List.class);
        verify(debitosJdbcTemplate).batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("UPDATE amb_liquidado al") && sql.contains("coseguro     = COALESCE(?, al.coseguro)")),
                updateCaptor.capture()
        );
        assertEquals(1, updateCaptor.getValue().size());
        assertEquals("25017001", updateCaptor.getValue().get(0)[0]);
        assertEquals(new BigDecimal("1200.00"), updateCaptor.getValue().get(0)[3]);
        assertEquals(43804633, updateCaptor.getValue().get(0)[11]);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> detCaptor = ArgumentCaptor.forClass(List.class);
        verify(debitosJdbcTemplate).batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones_detalle")),
                detCaptor.capture()
        );
        boolean tieneCoseguroAplicado = detCaptor.getValue().stream().anyMatch(r ->
                Integer.valueOf(43804633).equals(r[1]) && "COSEGURO".equals(r[3])
                        && "0.00".equals(r[4]) && "1200.00".equals(r[5]) && "APLICADA".equals(r[6]));
        boolean tieneCoseguroBloqueado = detCaptor.getValue().stream().anyMatch(r ->
                Integer.valueOf(43790626).equals(r[1]) && "COSEGURO".equals(r[3])
                        && "97590.00".equals(r[4]) && "9964.47".equals(r[5]) && "BLOQUEADA_NC_ND".equals(r[6]));
        assertTrue(tieneCoseguroAplicado, "Debe registrar detalle APLICADA para COSEGURO en fila actualizable");
        assertTrue(tieneCoseguroBloqueado, "Debe registrar detalle BLOQUEADA_NC_ND para COSEGURO en fila con NC");
    }

    @Test
    @DisplayName("refrescarCambiosDesdeGestion (Panel Admin) - Simula, actualiza filas con NC/ND preservando notadecredito y protege refacturadas (Uberman 2115 vs 2153)")
    void testRefrescarCambiosPanelAdmin_DryRunAplicaConNcNdYProtegeRefacturadas() {
        // 3 liquidaciones viejas (fuera de ventana 90d y con total coincidente) para probar alcance anual/mensual completo
        Map<String, Object> liqAmb = new HashMap<>();
        liqAmb.put("idliquidacion", 341997);
        liqAmb.put("tipo", "FAC");
        liqAmb.put("letra", "A");
        liqAmb.put("num4", "0031");
        liqAmb.put("num8", "00009364");
        liqAmb.put("ambint", "A");
        liqAmb.put("fecha", Date.valueOf(LocalDate.of(2026, 8, 3)));
        liqAmb.put("neto", new BigDecimal("10153.79"));

        Map<String, Object> liq2115 = new HashMap<>();
        liq2115.put("idliquidacion", 340001);
        liq2115.put("tipo", "FCE");
        liq2115.put("letra", "A");
        liq2115.put("num4", "0030");
        liq2115.put("num8", "00002115");
        liq2115.put("ambint", "I");
        liq2115.put("fecha", Date.valueOf(LocalDate.of(2026, 7, 1)));
        liq2115.put("neto", BigDecimal.ZERO);

        Map<String, Object> liq2153 = new HashMap<>();
        liq2153.put("idliquidacion", 342026);
        liq2153.put("tipo", "FCE");
        liq2153.put("letra", "A");
        liq2153.put("num4", "0030");
        liq2153.put("num8", "00002153");
        liq2153.put("ambint", "I");
        liq2153.put("fecha", Date.valueOf(LocalDate.of(2026, 8, 10)));
        liq2153.put("neto", new BigDecimal("508461.95"));

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cob_liquidaciones") && sql.contains("COALESCE(neto, 0)")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(liqAmb, liq2115, liq2153));

        Map<String, Object> facAmb = new HashMap<>();
        facAmb.put("id", 4480L);
        facAmb.put("tipo", "FAC");
        facAmb.put("letra", "A");
        facAmb.put("ptovta", 31);
        facAmb.put("numero", 9364);
        facAmb.put("comprobante", "FAC A0031-00009364");
        facAmb.put("tiporegistro", "Ambulatorios");
        facAmb.put("suma_amb", new BigDecimal("10153.79")); // Total YA coincide -> solo evaluada por soloVentanaODesfase=false

        Map<String, Object> fac2115 = new HashMap<>();
        fac2115.put("id", 468L);
        fac2115.put("tipo", "FCE");
        fac2115.put("letra", "A");
        fac2115.put("ptovta", 30);
        fac2115.put("numero", 2115);
        fac2115.put("comprobante", "FCE A0030-00002115");
        fac2115.put("tiporegistro", "Internados");
        fac2115.put("suma_amb", BigDecimal.ZERO);

        Map<String, Object> fac2153 = new HashMap<>();
        fac2153.put("id", 2353L);
        fac2153.put("tipo", "FCE");
        fac2153.put("letra", "A");
        fac2153.put("ptovta", 30);
        fac2153.put("numero", 2153);
        fac2153.put("comprobante", "FCE A0030-00002153");
        fac2153.put("tiporegistro", "Internados");
        fac2153.put("suma_amb", new BigDecimal("508461.95"));

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("WITH facs AS")),
                any(Date.class), any(Date.class)
        )).thenReturn(List.of(facAmb, fac2115, fac2153));

        // Gestión: Ambulatorios (coseguro y código liquidado)
        Map<String, Object> gConNc = new HashMap<>();
        gConNc.put("idregistro", 25590291);
        gConNc.put("idliquidacion", 341997);
        gConNc.put("codigo", "25017001");
        gConNc.put("descripcion", "MODULO FISIO KINESIO LASER MAGNETO");
        gConNc.put("cantidad", BigDecimal.ONE);
        gConNc.put("coseguro", new BigDecimal("9964.47"));
        gConNc.put("especialista", new BigDecimal("9964.47"));
        gConNc.put("ayudantes", BigDecimal.ZERO);
        gConNc.put("anestesista", BigDecimal.ZERO);
        gConNc.put("gastos", BigDecimal.ZERO);
        gConNc.put("iva", BigDecimal.ZERO);
        gConNc.put("total", BigDecimal.ZERO);

        Map<String, Object> gSinNc = new HashMap<>(gConNc);
        gSinNc.put("idregistro", 25598655);
        gSinNc.put("coseguro", BigDecimal.ZERO);
        gSinNc.put("especialista", new BigDecimal("10153.79"));
        gSinNc.put("total", new BigDecimal("10153.79"));

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM cob_detaliq cd") && sql.contains("cd.idliquidacion IN (:idsLiq)")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(gConNc, gSinNc));

        // Gestión: Internados (Uberman 15087029 en 2115 y 2153)
        Map<String, Object> gUber2115 = new HashMap<>();
        gUber2115.put("idregistro", 15087029);
        gUber2115.put("idliquidacion", 340001);
        gUber2115.put("codigo", "3488121");
        gUber2115.put("descripcion", "ANGIORESONANCIA");
        gUber2115.put("cantidad", BigDecimal.ONE);
        gUber2115.put("especialista", new BigDecimal("460146.56"));
        gUber2115.put("ayudantes", BigDecimal.ZERO);
        gUber2115.put("anestesista", BigDecimal.ZERO);
        gUber2115.put("gastos", BigDecimal.ZERO);
        gUber2115.put("iva", new BigDecimal("48315.39"));

        Map<String, Object> gUber2153 = new HashMap<>(gUber2115);
        gUber2153.put("idliquidacion", 342026);

        when(gestionJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("FROM int_prestaciones ip") && sql.contains("ip.idliquidacion IN (:idsLiq)")),
                any(MapSqlParameterSource.class)
        )).thenReturn(List.of(gUber2115, gUber2153));

        // Locales en Débitos
        Map<String, Object> lConNc = new HashMap<>();
        lConNc.put("id", 43790626);
        lConNc.put("idcabecera", 4480L);
        lConNc.put("idregistro", 25590291);
        lConNc.put("tiporegistro", "Ambulatorios");
        lConNc.put("paciente", "BENITEZ SANCHEZ GUSTAVO");
        lConNc.put("fecha", Date.valueOf(LocalDate.of(2026, 6, 30)));
        lConNc.put("codigo", "258801");
        lConNc.put("descripcion", "MODULO FISIO-KINESIO-LASER-MAGNETO");
        lConNc.put("cantidad", 1.0);
        lConNc.put("coseguro", new BigDecimal("97590.00"));
        lConNc.put("especialista", new BigDecimal("9964.47"));
        lConNc.put("ayudantes", BigDecimal.ZERO);
        lConNc.put("anestesista", BigDecimal.ZERO);
        lConNc.put("gastos", BigDecimal.ZERO);
        lConNc.put("iva", BigDecimal.ZERO);
        lConNc.put("total_neto", BigDecimal.ZERO);
        lConNc.put("total", BigDecimal.ZERO);
        lConNc.put("forzar_valores", null);
        lConNc.put("tiene_nc_nd", true);
        lConNc.put("es_manual", false);

        Map<String, Object> lSinNc = new HashMap<>(lConNc);
        lSinNc.put("id", 43804633);
        lSinNc.put("idregistro", 25598655);
        lSinNc.put("fecha", Date.valueOf(LocalDate.of(2026, 7, 1)));
        lSinNc.put("coseguro", BigDecimal.ZERO);
        lSinNc.put("especialista", new BigDecimal("10153.79"));
        lSinNc.put("total_neto", new BigDecimal("10153.79"));
        lSinNc.put("total", new BigDecimal("10153.79"));
        lSinNc.put("tiene_nc_nd", false);

        // Uberman en primera factura 2115 (con código viejo, debe quedar INTACTO porque está refacturada en 2153)
        Map<String, Object> lUber2115 = new HashMap<>();
        lUber2115.put("id", 900101);
        lUber2115.put("idcabecera", 468L);
        lUber2115.put("idregistro", 15087029);
        lUber2115.put("tiporegistro", "Internados");
        lUber2115.put("paciente", "UBERMAN MARCELO EDUARDO");
        lUber2115.put("fecha", Date.valueOf(LocalDate.of(2026, 5, 26)));
        lUber2115.put("codigo", "348869");
        lUber2115.put("descripcion", "CODIGO VIEJO");
        lUber2115.put("cantidad", 1.0);
        lUber2115.put("coseguro", BigDecimal.ZERO);
        lUber2115.put("especialista", BigDecimal.ZERO);
        lUber2115.put("ayudantes", BigDecimal.ZERO);
        lUber2115.put("anestesista", BigDecimal.ZERO);
        lUber2115.put("gastos", BigDecimal.ZERO);
        lUber2115.put("iva", BigDecimal.ZERO);
        lUber2115.put("total_neto", BigDecimal.ZERO);
        lUber2115.put("total", BigDecimal.ZERO);
        lUber2115.put("forzar_valores", null);
        lUber2115.put("tiene_nc_nd", false);
        lUber2115.put("es_manual", false);

        // Uberman en factura 2153 (ya actualizada)
        Map<String, Object> lUber2153 = new HashMap<>(lUber2115);
        lUber2153.put("id", 900202);
        lUber2153.put("idcabecera", 2353L);
        lUber2153.put("codigo", "3488121");
        lUber2153.put("descripcion", "ANGIORESONANCIA");
        lUber2153.put("especialista", new BigDecimal("460146.56"));
        lUber2153.put("iva", new BigDecimal("48315.39"));
        lUber2153.put("total_neto", new BigDecimal("460146.56"));
        lUber2153.put("total", new BigDecimal("508461.95"));

        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("WHERE al.idcabecera IN (") && sql.contains("tiene_nc_nd")),
                any(Object[].class)
        )).thenReturn(List.of(lConNc, lSinNc, lUber2115, lUber2153));

        // 15087029 es multi-factura: su última factura es 2353 (2153), por lo que 468 (2115) queda protegida
        Map<String, Object> multiUber = new HashMap<>();
        multiUber.put("idregistro", 15087029);
        multiUber.put("tiporeg", "Internados");
        multiUber.put("ultima_cabecera", 2353L);
        when(debitosJdbcTemplate.queryForList(
                argThat((String sql) -> sql != null && sql.contains("DISTINCT ON (al.idregistro") && sql.contains("ultima_cabecera")),
                any(Object[].class)
        )).thenReturn(List.of(multiUber));

        // 1. Simulación (dryRun=true): NO escribe en BD y reporta ambas filas de Benítez (sin bloquear NC/ND) y omite 2115
        ResumenRefrescoPrestacionesDTO sim = service.refrescarCambiosDesdeGestion(
                "yanina", 2026, null, "SYNC_MANUAL", true, true, false);

        assertTrue(sim.isExito());
        assertTrue(sim.isDryRun());
        assertEquals(3, sim.getFacturasEvaluadas());
        assertEquals(2, sim.getPrestacionesActualizadas(), "Solo las 2 de Benítez; Uberman 2115 debe quedar excluida");
        assertEquals(1, sim.getPrestacionesConNcNdActualizadas());
        assertEquals(0, sim.getPrestacionesBloqueadasNcNd());
        assertTrue(sim.getDetalles().stream().noneMatch(d -> Integer.valueOf(900101).equals(d.getIdPrestacion())),
                "La primera factura (2115) de Uberman no debe aparecer para modificar");
        assertTrue(sim.getDetalles().stream().anyMatch(d ->
                Integer.valueOf(43790626).equals(d.getIdPrestacion())
                        && "COSEGURO".equals(d.getTipoModificacion())
                        && "ACTUALIZABLE_CON_NC_ND".equals(d.getEstado())
                        && "25017001".equals(d.getCodigo())));
        verify(debitosJdbcTemplate, never()).batchUpdate(anyString(), anyList());

        // 2. Confirmación (dryRun=false): actualiza tanto sin NC como con NC/ND sin tocar notadecredito
        when(debitosJdbcTemplate.queryForObject(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones")),
                eq(Long.class), any(), any(), any(), any(), any(), any(), any(), any()
        )).thenReturn(200L);
        when(debitosJdbcTemplate.batchUpdate(anyString(), anyList())).thenReturn(new int[] { 1 });

        ResumenRefrescoPrestacionesDTO res = service.refrescarCambiosDesdeGestion(
                "yanina", 2026, null, "SYNC_MANUAL", false, true, false);

        assertTrue(res.isExito());
        assertFalse(res.isDryRun());
        assertEquals(200L, res.getIdModificacion());
        assertEquals(2, res.getPrestacionesActualizadas());
        assertEquals(1, res.getPrestacionesConNcNdActualizadas());

        // Se ejecuta el UPDATE sin NC (para 43804633) y el UPDATE con NC (para 43790626, sin cláusula NOT EXISTS notadecredito)
        verify(debitosJdbcTemplate).batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("UPDATE amb_liquidado al")
                        && sql.contains("NOT EXISTS (SELECT 1 FROM notadecredito")),
                argThat((List<Object[]> b) -> b.size() == 1 && Integer.valueOf(43804633).equals(b.get(0)[11]))
        );
        verify(debitosJdbcTemplate).batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("UPDATE amb_liquidado al")
                        && !sql.contains("NOT EXISTS (SELECT 1 FROM notadecredito")),
                argThat((List<Object[]> b) -> b.size() == 1 && Integer.valueOf(43790626).equals(b.get(0)[11]))
        );

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> detCaptor = ArgumentCaptor.forClass(List.class);
        verify(debitosJdbcTemplate).batchUpdate(
                argThat((String sql) -> sql != null && sql.contains("INSERT INTO amb_liq_modificaciones_detalle")),
                detCaptor.capture()
        );
        assertTrue(detCaptor.getValue().stream().anyMatch(r ->
                Integer.valueOf(43790626).equals(r[1]) && "COSEGURO".equals(r[3]) && "APLICADA_CON_NC_ND".equals(r[6])));
    }
}
