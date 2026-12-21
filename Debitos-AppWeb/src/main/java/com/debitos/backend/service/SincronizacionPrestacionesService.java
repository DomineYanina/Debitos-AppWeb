package com.debitos.backend.service;

import com.debitos.backend.dto.EstadoSincronizacionPrestacionesDTO;
import com.debitos.backend.dto.ModificacionDetalleDTO;
import com.debitos.backend.dto.ModificacionLoteDTO;
import com.debitos.backend.dto.PrestacionCandidataDTO;
import com.debitos.backend.dto.PrevisualizacionPrestacionesDTO;
import com.debitos.backend.dto.ResultadoReconciliacionDTO;
import com.debitos.backend.dto.ResumenRefrescoPrestacionesDTO;
import com.debitos.backend.dto.ResumenSincronizacionPrestacionesDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class SincronizacionPrestacionesService {

    private static final Logger log = LoggerFactory.getLogger(SincronizacionPrestacionesService.class);

    @Autowired(required = false)
    @Qualifier("gestionJdbcTemplate")
    private NamedParameterJdbcTemplate gestionJdbcTemplate;

    @Autowired
    private JdbcTemplate debitosJdbcTemplate;

    @Autowired(required = false)
    private PlatformTransactionManager transactionManager;

    @Value("${app.sincronizacion.refresco.ventana-dias:90}")
    private int ventanaDiasRefresco = 90;

    private static final Set<String> TIPOS_FACTURA_VALIDOS = Set.of("FAC", "FC", "FCE", "FR", "FCA", "FCB");

    private record RegistroGestionLigero(int idRegistro, Integer idLiquidacion) {}

    private record FacturaRefrescoTarget(
            long idCabecera,
            String tipo,
            String letra,
            int ptovta,
            int numero,
            String comprobante,
            String tipoRegistro
    ) {}

    private record LiqGestionMeta(
            int idLiquidacion,
            String ambint,
            LocalDate fecha,
            BigDecimal totalNetoLiq
    ) {}

    private record FacturaConLiqs(
            FacturaRefrescoTarget target,
            List<LiqGestionMeta> liquidaciones
    ) {}

    private record EstadoGestionPrestacion(
            int idRegistro,
            String tipoRegistro,
            String codigo,
            String descripcion,
            BigDecimal cantidad,
            BigDecimal coseguro,
            BigDecimal especialista,
            BigDecimal ayudantes,
            BigDecimal anestesista,
            BigDecimal gastos,
            BigDecimal iva,
            BigDecimal totalNeto,
            BigDecimal total
    ) {}

    private static final int MAX_DETALLES_PREVIEW = 3000;
    private static final int MAX_DETALLES_PERSISTIDOS_MASIVO = 50000;

    private record CampoCambio(String tipo, String valorPrevio, String valorNuevo) {}

    private record CambioPrestacionEvaluado(
            int idPrestacion,
            int idRegistro,
            String paciente,
            LocalDate fechaPrestacion,
            String comprobante,
            boolean tieneNcNd,
            String codigoNuevo,
            String descripcionNueva,
            BigDecimal cantidadNueva,
            BigDecimal coseguroNuevo,
            BigDecimal especialistaNuevo,
            BigDecimal ayudantesNuevo,
            BigDecimal anestesistaNuevo,
            BigDecimal gastosNuevo,
            BigDecimal ivaNuevo,
            BigDecimal totalNetoNuevo,
            BigDecimal totalNuevo,
            BigDecimal totalPrevio,
            List<CampoCambio> campos
    ) {}

    private static final class EstadoExistentesDebitos {
        final Set<String> paresAmb = new HashSet<>();
        final Set<Integer> idRegsAmb = new HashSet<>();
        final Set<Integer> huerfanasAmb = new HashSet<>();
        final Set<String> paresInt = new HashSet<>();
        final Set<Integer> idRegsInt = new HashSet<>();
        final Set<Integer> huerfanasInt = new HashSet<>();

        static String clavePar(int idReg, Long idCab) {
            return idReg + "|" + (idCab != null ? idCab : -1L);
        }

        void registrar(int idReg, String tipo, Long idCab) {
            boolean esInt = "Internados".equalsIgnoreCase(tipo);
            Set<String> pares = esInt ? paresInt : paresAmb;
            Set<Integer> idRegs = esInt ? idRegsInt : idRegsAmb;
            Set<Integer> huerfanas = esInt ? huerfanasInt : huerfanasAmb;

            idRegs.add(idReg);
            if (idCab != null) {
                pares.add(clavePar(idReg, idCab));
            } else {
                huerfanas.add(idReg);
            }
        }

        /**
         * Regla de delta por par (idregistro, tiporegistro, idcabecera):
         * - Si idCab != null: falta si (idReg, idCab) no existe y no hay una huérfana pendiente de reconciliar para ese idReg.
         * - Si idCab == null: solo falta si idReg no existe en absoluto en amb_liquidado para ese tipo (evita crear huérfanas espurias).
         */
        boolean faltaInsertar(boolean esInternado, int idReg, Long idCab) {
            Set<String> pares = esInternado ? paresInt : paresAmb;
            Set<Integer> idRegs = esInternado ? idRegsInt : idRegsAmb;
            Set<Integer> huerfanas = esInternado ? huerfanasInt : huerfanasAmb;

            if (idCab != null) {
                if (pares.contains(clavePar(idReg, idCab))) {
                    return false;
                }
                return !huerfanas.contains(idReg);
            }
            return !idRegs.contains(idReg);
        }

        boolean esReimputacionOtraFactura(boolean esInternado, int idReg, Long idCab) {
            if (idCab == null) return false;
            Set<String> pares = esInternado ? paresInt : paresAmb;
            Set<Integer> idRegs = esInternado ? idRegsInt : idRegsAmb;
            Set<Integer> huerfanas = esInternado ? huerfanasInt : huerfanasAmb;
            return idRegs.contains(idReg) && !huerfanas.contains(idReg) && !pares.contains(clavePar(idReg, idCab));
        }
    }

    private static final class DeltaCalculado {
        final Set<String> paresFaltantes = new LinkedHashSet<>();
        final Set<String> paresReimputacion = new HashSet<>();
        final List<Integer> idsFaltantesUnicos = new ArrayList<>();
        final Set<Integer> idsFaltantesSet = new HashSet<>();
        final List<Integer> idsReimputacionUnicos = new ArrayList<>();
        final Set<Integer> idsReimputacionSet = new HashSet<>();

        void agregar(int idReg, Long idCab, boolean esReimputacion) {
            String clave = EstadoExistentesDebitos.clavePar(idReg, idCab);
            if (paresFaltantes.add(clave)) {
                if (idsFaltantesSet.add(idReg)) {
                    idsFaltantesUnicos.add(idReg);
                }
                if (esReimputacion) {
                    paresReimputacion.add(clave);
                    if (idsReimputacionSet.add(idReg)) {
                        idsReimputacionUnicos.add(idReg);
                    }
                }
            }
        }
    }

    /**
     * Consulta el estado de la sincronización de prestaciones para el año indicado.
     */
    public EstadoSincronizacionPrestacionesDTO obtenerEstado(Integer anioParam) {
        int anio = (anioParam != null && anioParam > 2000) ? anioParam : LocalDate.now().getYear();
        EstadoSincronizacionPrestacionesDTO estado = new EstadoSincronizacionPrestacionesDTO();
        estado.setAnio(anio);

        // 1. Verificación de conectividad con Gestión
        if (gestionJdbcTemplate == null) {
            estado.setConexionOk(false);
            estado.setMensajeConexion("DataSource de Gestión no disponible.");
            cargarMetricasLocales(estado, anio);
            return estado;
        }

        try {
            gestionJdbcTemplate.getJdbcTemplate().execute("SELECT 1");
            estado.setConexionOk(true);
            estado.setMensajeConexion("Conexión activa con base de datos Gestión (Solo Lectura)");
        } catch (Exception e) {
            estado.setConexionOk(false);
            estado.setMensajeConexion("Error de conexión a Gestión: " + e.getMessage());
            cargarMetricasLocales(estado, anio);
            return estado;
        }

        try {
            Date inicio = Date.valueOf(LocalDate.of(anio, 1, 1));
            Date fin = Date.valueOf(LocalDate.of(anio, 12, 31));
            MapSqlParameterSource params = new MapSqlParameterSource()
                    .addValue("inicio", inicio)
                    .addValue("fin", fin);

            Map<String, Long> mapaFacturasCabecera = obtenerMapaFacturasCabecera();
            Map<Integer, Long> mapaLiqACabecera = obtenerMapaLiquidacionACabecera(mapaFacturasCabecera);

            // 2. Extraer pares livianos (idregistro, idliquidacion) de Gestión para el año
            List<RegistroGestionLigero> regsAmbGestion = consultarRegistrosLigerosAmbulatorios(params);
            List<RegistroGestionLigero> regsIntGestion = consultarRegistrosLigerosInternados(params);

            long amb = regsAmbGestion.size();
            long intern = regsIntGestion.size();

            estado.setTotalGestionAmbulatorios(amb);
            estado.setTotalGestionInternados(intern);
            estado.setTotalGestion(amb + intern);

            // 3. Cargar existentes en Débitos por (idregistro, tiporegistro, idcabecera)
            EstadoExistentesDebitos existentes = cargarExistentesDebitos();

            // 4. Calcular delta exacto por (idregistro, tiporegistro, idcabecera)
            DeltaCalculado deltaAmb = calcularDelta(regsAmbGestion, false, mapaLiqACabecera, existentes);
            DeltaCalculado deltaInt = calcularDelta(regsIntGestion, true, mapaLiqACabecera, existentes);

            estado.setPendientes((long) deltaAmb.paresFaltantes.size() + deltaInt.paresFaltantes.size());

        } catch (Exception e) {
            log.error("Error al consultar prestaciones en Gestión: {}", e.getMessage(), e);
            estado.setMensajeConexion("Error consultando prestaciones en Gestión: " + e.getMessage());
        }

        // 5. Cargar métricas locales
        cargarMetricasLocales(estado, anio);

        return estado;
    }

    /**
     * Previsualiza las prestaciones candidatas a ser importadas para el año indicado.
     */
    public PrevisualizacionPrestacionesDTO previsualizar(Integer anioParam, int limite, String tipoFiltro) {
        return previsualizar(anioParam, limite, tipoFiltro, false);
    }

    /**
     * Previsualiza las prestaciones candidatas a ser importadas para el año indicado,
     * permitiendo filtrar opcionalmente solo las reimputaciones en otra factura.
     */
    public PrevisualizacionPrestacionesDTO previsualizar(Integer anioParam, int limite, String tipoFiltro, boolean soloReimputacionesParam) {
        int anio = (anioParam != null && anioParam > 2000) ? anioParam : LocalDate.now().getYear();
        int maxItems = (limite > 0 && limite <= 1000) ? limite : 300;
        boolean soloReimputaciones = soloReimputacionesParam || "Reimputaciones".equalsIgnoreCase(tipoFiltro);
        String tipoEfectivo = "Reimputaciones".equalsIgnoreCase(tipoFiltro) ? "TODOS" : tipoFiltro;

        PrevisualizacionPrestacionesDTO prev = new PrevisualizacionPrestacionesDTO();
        prev.setAnio(anio);

        if (gestionJdbcTemplate == null) {
            return prev;
        }

        try {
            Date inicio = Date.valueOf(LocalDate.of(anio, 1, 1));
            Date fin = Date.valueOf(LocalDate.of(anio, 12, 31));
            MapSqlParameterSource params = new MapSqlParameterSource()
                    .addValue("inicio", inicio)
                    .addValue("fin", fin);

            Map<String, Long> mapaFacturasCabecera = obtenerMapaFacturasCabecera();
            Map<Integer, Long> mapaLiqACabecera = obtenerMapaLiquidacionACabecera(mapaFacturasCabecera);

            // 1. Obtener pares livianos (idregistro, idliquidacion) de Gestión para el año
            List<RegistroGestionLigero> regsAmbGestion = consultarRegistrosLigerosAmbulatorios(params);
            List<RegistroGestionLigero> regsIntGestion = consultarRegistrosLigerosInternados(params);

            // 2. Obtener existentes en Débitos por (idregistro, tiporegistro, idcabecera)
            EstadoExistentesDebitos existentes = cargarExistentesDebitos();

            // 3. Calcular faltantes exactos por (idregistro, idcabecera)
            DeltaCalculado deltaAmb = calcularDelta(regsAmbGestion, false, mapaLiqACabecera, existentes);
            DeltaCalculado deltaInt = calcularDelta(regsIntGestion, true, mapaLiqACabecera, existentes);

            prev.setTotalAmbulatorios((long) deltaAmb.paresFaltantes.size());
            prev.setTotalInternados((long) deltaInt.paresFaltantes.size());
            prev.setTotalPendientes((long) (deltaAmb.paresFaltantes.size() + deltaInt.paresFaltantes.size()));
            prev.setTotalReimputaciones((long) (deltaAmb.paresReimputacion.size() + deltaInt.paresReimputacion.size()));

            boolean incluirAmb = tipoEfectivo == null || "TODOS".equalsIgnoreCase(tipoEfectivo) || "Ambulatorios".equalsIgnoreCase(tipoEfectivo);
            boolean incluirInt = tipoEfectivo == null || "TODOS".equalsIgnoreCase(tipoEfectivo) || "Internados".equalsIgnoreCase(tipoEfectivo);

            List<Integer> idsCandidatosAmb = soloReimputaciones ? deltaAmb.idsReimputacionUnicos : deltaAmb.idsFaltantesUnicos;
            Set<String> paresObjetivoAmb = soloReimputaciones ? deltaAmb.paresReimputacion : deltaAmb.paresFaltantes;
            List<Integer> idsCandidatosInt = soloReimputaciones ? deltaInt.idsReimputacionUnicos : deltaInt.idsFaltantesUnicos;
            Set<String> paresObjetivoInt = soloReimputaciones ? deltaInt.paresReimputacion : deltaInt.paresFaltantes;

            List<PrestacionCandidataDTO> todasCandidatas = new ArrayList<>();
            long conCabecera = 0;
            long sinCabecera = 0;
            BigDecimal sumaNeto = BigDecimal.ZERO;
            BigDecimal sumaIva = BigDecimal.ZERO;
            BigDecimal sumaTotal = BigDecimal.ZERO;

            // 4. Muestra Ambulatorios a partir de los IDs objetivo reales
            if (incluirAmb && !idsCandidatosAmb.isEmpty()) {
                List<Integer> muestraAmbIds = idsCandidatosAmb.subList(0, Math.min(idsCandidatosAmb.size(), maxItems));
                MapSqlParameterSource sampleAmbParams = new MapSqlParameterSource("ids", muestraAmbIds);

                String sqlAmb = """
                    SELECT 
                        cd.idregistro,
                        tt.idturno AS grupo_de_turno,
                        cd.fecha,
                        pl.plan,
                        p.nro_doc,
                        p.tip_doc,
                        p.hc,
                        cd.codigo,
                        cd.descripcion,
                        cd.cantidad,
                        cd.coseguro,
                        tp.reintegro,
                        tp.imp_no_cubierto,
                        cl.refacturacion,
                        cd.especialista,
                        cd.ayudante AS ayudantes,
                        cd.anestesista,
                        cd.gastos,
                        cd.iva,
                        cd.total,
                        cd.porc_e AS porcentaje_especialista,
                        cd.porc_a1 AS porcentaje_ayudante1,
                        cd.porc_a2 AS porcentaje_ayudante2,
                        cd.porc_a AS porcentaje_anestesista,
                        cd.porc_g AS porcentaje_gastos,
                        p.nombre AS paciente,
                        med.nombre AS medico,
                        p.carnet,
                        ef.nombre AS efector,
                        cob.codigo AS codigo_cobertura,
                        cl.tipo_doc AS cob_factura_tipo,
                        cl.letra AS cob_factura_letra,
                        cl.num4 AS cob_factura_ptoventa,
                        cl.num8 AS cob_factura_numero
                    FROM cob_detaliq cd
                    LEFT JOIN tur_prestaciones tp ON cd.idregistro = tp.id
                    LEFT JOIN tur_turnos tt ON tp.idturno = tt.idturno
                    LEFT JOIN cob_liquidaciones cl ON cd.idliquidacion = cl.idliquidacion
                    LEFT JOIN pac_pacientes p ON cd.idpac = p.idpac
                    LEFT JOIN cob_cobertura cob ON tt.idcob = cob.idcob
                    LEFT JOIN cob_planes pl ON cd.idplan = pl.id
                    LEFT JOIN med_medicos med ON cd.idmed = med.idmed
                    LEFT JOIN med_medicos ef ON tp.idefector = ef.idmed
                    WHERE cd.idregistro IN (:ids)
                    ORDER BY cd.fecha DESC
                """;

                List<Map<String, Object>> filasAmb = gestionJdbcTemplate.queryForList(sqlAmb, sampleAmbParams);
                Set<String> yaAgregadosAmb = new HashSet<>();
                for (Map<String, Object> f : filasAmb) {
                    Integer idreg = parseEntero(f.get("idregistro"));
                    if (idreg == null) continue;
                    Long idCab = resolverIdCabecera(f, mapaFacturasCabecera);
                    String clavePar = EstadoExistentesDebitos.clavePar(idreg, idCab);
                    if (!paresObjetivoAmb.contains(clavePar) || !yaAgregadosAmb.add(clavePar)) {
                        continue;
                    }

                    BigDecimal tot = toBigDecimal(f.get("total"));
                    BigDecimal iva = toBigDecimal(f.get("iva"));
                    BigDecimal neto = tot.subtract(iva);

                    sumaNeto = sumaNeto.add(neto);
                    sumaIva = sumaIva.add(iva);
                    sumaTotal = sumaTotal.add(tot);

                    PrestacionCandidataDTO dto = mapearCandidata(f, "Ambulatorios", idreg, neto, iva, tot, mapaFacturasCabecera);
                    dto.setEsReimputacionOtraFactura(deltaAmb.paresReimputacion.contains(clavePar));
                    if (dto.isFacturaExisteEnDebitos()) {
                        conCabecera++;
                    } else {
                        sinCabecera++;
                    }
                    todasCandidatas.add(dto);
                    if (todasCandidatas.size() >= maxItems) break;
                }
            }

            // 5. Muestra Internados a partir de los IDs objetivo reales
            if (incluirInt && !idsCandidatosInt.isEmpty() && todasCandidatas.size() < maxItems) {
                int restantes = maxItems - todasCandidatas.size();
                List<Integer> muestraIntIds = idsCandidatosInt.subList(0, Math.min(idsCandidatosInt.size(), restantes));
                MapSqlParameterSource sampleIntParams = new MapSqlParameterSource("ids", muestraIntIds);

                String sqlInt = """
                    SELECT 
                        ip.id AS idregistro,
                        ii.nro_internacion,
                        ip.fecha,
                        pl.plan,
                        p.nro_doc,
                        p.tip_doc,
                        p.hc,
                        COALESCE(NULLIF(TRIM(cdi.codigo), ''), cp.codigo) AS codigo,
                        COALESCE(NULLIF(TRIM(cdi.descripcion), ''), cp.descripcion) AS descripcion,
                        ip.cantidad,
                        cl.refacturacion,
                        cdi.especialista,
                        cdi.ayudante AS ayudantes,
                        cdi.anestesista,
                        cdi.gastos,
                        cdi.iva,
                        p.nombre AS paciente,
                        med.nombre AS medico,
                        ii.carnet,
                        cob.codigo AS codigo_cobertura,
                        cl.tipo_doc AS cob_factura_tipo,
                        cl.letra AS cob_factura_letra,
                        cl.num4 AS cob_factura_ptoventa,
                        cl.num8 AS cob_factura_numero
                    FROM int_prestaciones ip
                    JOIN int_internaciones ii ON ip.idinternacion = ii.idinternacion
                    LEFT JOIN cob_detaliq_i cdi ON cdi.idregistro = ip.id AND cdi.idliquidacion = ip.idliquidacion
                    LEFT JOIN cob_liquidaciones cl ON ip.idliquidacion = cl.idliquidacion
                    LEFT JOIN pac_pacientes p ON ii.idpac = p.idpac
                    LEFT JOIN cob_cobertura cob ON ii.idcob = cob.idcob
                    LEFT JOIN cob_planes pl ON ii.idplan = pl.id
                    LEFT JOIN med_medicos med ON ii.idmedresponsable = med.idmed
                    LEFT JOIN cob_prestaciones cp ON ip.idprestacion = cp.idprestacion
                    WHERE ip.id IN (:ids)
                    ORDER BY ip.fecha DESC
                """;

                List<Map<String, Object>> filasInt = gestionJdbcTemplate.queryForList(sqlInt, sampleIntParams);
                Set<String> yaAgregadosInt = new HashSet<>();
                for (Map<String, Object> f : filasInt) {
                    Integer idreg = parseEntero(f.get("idregistro"));
                    if (idreg == null) continue;
                    Long idCab = resolverIdCabecera(f, mapaFacturasCabecera);
                    String clavePar = EstadoExistentesDebitos.clavePar(idreg, idCab);
                    if (!paresObjetivoInt.contains(clavePar) || !yaAgregadosInt.add(clavePar)) {
                        continue;
                    }

                    BigDecimal esp = toBigDecimal(f.get("especialista"));
                    BigDecimal ayu = toBigDecimal(f.get("ayudantes"));
                    BigDecimal ane = toBigDecimal(f.get("anestesista"));
                    BigDecimal gas = toBigDecimal(f.get("gastos"));
                    BigDecimal iva = toBigDecimal(f.get("iva"));

                    BigDecimal neto = esp.add(ayu).add(ane).add(gas);
                    BigDecimal tot = neto.add(iva);

                    sumaNeto = sumaNeto.add(neto);
                    sumaIva = sumaIva.add(iva);
                    sumaTotal = sumaTotal.add(tot);

                    PrestacionCandidataDTO dto = mapearCandidata(f, "Internados", idreg, neto, iva, tot, mapaFacturasCabecera);
                    dto.setEsReimputacionOtraFactura(deltaInt.paresReimputacion.contains(clavePar));
                    if (dto.isFacturaExisteEnDebitos()) {
                        conCabecera++;
                    } else {
                        sinCabecera++;
                    }
                    todasCandidatas.add(dto);
                    if (todasCandidatas.size() >= maxItems) break;
                }
            }

            prev.setConFacturaEnCabecera(conCabecera);
            prev.setSinFacturaEnCabecera(sinCabecera);
            prev.setSumaTotalNeto(sumaNeto);
            prev.setSumaIva(sumaIva);
            prev.setSumaTotal(sumaTotal);
            prev.setPrestaciones(todasCandidatas);

        } catch (Exception e) {
            log.error("Error al previsualizar sincronización de prestaciones: {}", e.getMessage(), e);
        }

        return prev;
    }

    /**
     * Ejecuta el proceso de extracción, transformación y migración hacia amb_liquidado
     * permitiendo que un mismo idregistro coexista en facturas distintas (idcabecera distintos).
     */
    public ResumenSincronizacionPrestacionesDTO sincronizar(String usuario, Integer anioParam) {
        long inicioMs = System.currentTimeMillis();
        int anio = (anioParam != null && anioParam > 2000) ? anioParam : LocalDate.now().getYear();

        ResumenSincronizacionPrestacionesDTO resumen = new ResumenSincronizacionPrestacionesDTO();
        resumen.setAnioProcesado(anio);
        resumen.setFechaHora(LocalDateTime.now().toString());

        if (gestionJdbcTemplate == null) {
            resumen.setExito(false);
            resumen.setMensaje("DataSource de Gestión no disponible.");
            return resumen;
        }

        try {
            // 0. Reconciliar primero huérfanas existentes para que si ya apareció su factura se vinculen en su fila original sin duplicarse
            int huerfanasReconciliadas = reconciliarHuerfanasConCabecera(anio).getTotalReconciliadas();

            Map<String, Long> mapaFacturasCabecera = obtenerMapaFacturasCabecera();
            Map<Integer, Long> mapaLiqACabecera = obtenerMapaLiquidacionACabecera(mapaFacturasCabecera);

            int totalLeidos = 0;
            int totalNuevas = 0;
            int omitidos = 0;
            int vinculados = 0;
            int sinCabecera = 0;
            Set<Long> cabecerasConInserciones = new HashSet<>();

            String sqlInsertAmb = """
                INSERT INTO amb_liquidado (
                    idregistro, grupo_de_turno, fecha, plan, nro_doc, tip_doc, hc,
                    codigo, descripcion, cantidad, coseguro, reintegro, imp_no_cubierto,
                    refacturacion, especialista, ayudantes, anestesista, gastos, iva, total,
                    porcentaje_especialista, porcentaje_ayudante1, porcentaje_ayudante2,
                    porcentaje_anestesista, porcentaje_gastos, paciente, medico, total_neto,
                    carnet, efector, idcabecera, operador, ope_recepcion, vo, especialidad,
                    serv_espe, derivador, grupo, centrocosto, operador_liquida,
                    tiporegistro, codigo_cobertura, fechaimportacion
                ) VALUES (
                    ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?,
                    ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?,
                    ?, ?, CURRENT_DATE
                )
                ON CONFLICT (idregistro, COALESCE(tiporegistro, ''), COALESCE(idcabecera, -1)) DO NOTHING
            """;

            String sqlInsertInt = """
                INSERT INTO amb_liquidado (
                    idregistro, fecha, plan, nro_doc, tip_doc, hc,
                    codigo, descripcion, cantidad, refacturacion, especialista, ayudantes,
                    anestesista, gastos, iva, total, porcentaje_especialista, porcentaje_ayudante1,
                    porcentaje_ayudante2, porcentaje_anestesista, porcentaje_gastos, paciente,
                    medico, total_neto, nro_internacion, fecha_ingreso, fecha_egreso, modulo,
                    grupomodulo, carnet, idcabecera, vo, derivador, grupo, centrocosto,
                    tipo_internacion, prog_urg, patologia, medico_responsable_matricula, diagnostico_i,
                    operador_liquida, tiporegistro, codigo_cobertura, fechaimportacion
                ) VALUES (
                    ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?,
                    ?, ?, ?, CURRENT_DATE
                )
                ON CONFLICT (idregistro, COALESCE(tiporegistro, ''), COALESCE(idcabecera, -1)) DO NOTHING
            """;

            Date inicio = Date.valueOf(LocalDate.of(anio, 1, 1));
            Date fin = Date.valueOf(LocalDate.of(anio, 12, 31));
            MapSqlParameterSource paramsAnio = new MapSqlParameterSource()
                    .addValue("inicio", inicio)
                    .addValue("fin", fin);

            log.info("Sincronización {} de amb_liquidado: obteniendo pares (idregistro, idliquidacion) desde Gestión...", anio);

            // 1. Obtener pares livianos desde Gestión
            List<RegistroGestionLigero> regsAmbGestion = consultarRegistrosLigerosAmbulatorios(paramsAnio);
            List<RegistroGestionLigero> regsIntGestion = consultarRegistrosLigerosInternados(paramsAnio);

            totalLeidos = regsAmbGestion.size() + regsIntGestion.size();
            log.info("Gestión reporta {} ambulatorios y {} internados para el año {} (total: {}).",
                    regsAmbGestion.size(), regsIntGestion.size(), anio, totalLeidos);

            // 2. Obtener registros existentes en Débitos por (idregistro, tiporegistro, idcabecera)
            EstadoExistentesDebitos existentes = cargarExistentesDebitos();
            log.info("Débitos ya cuenta con {} pares facturados + {} huérfanas ambulatorios y {} pares facturados + {} huérfanas internados.",
                    existentes.paresAmb.size(), existentes.huerfanasAmb.size(),
                    existentes.paresInt.size(), existentes.huerfanasInt.size());

            // 3. Calcular delta exacto por (idregistro, tiporegistro, idcabecera)
            DeltaCalculado deltaAmb = calcularDelta(regsAmbGestion, false, mapaLiqACabecera, existentes);
            DeltaCalculado deltaInt = calcularDelta(regsIntGestion, true, mapaLiqACabecera, existentes);

            omitidos = Math.max(0, totalLeidos - (deltaAmb.paresFaltantes.size() + deltaInt.paresFaltantes.size()));
            log.info("Delta a sincronizar: {} ambulatorios ({} reimputaciones), {} internados ({} reimputaciones). Omitidos ya existentes: {}.",
                    deltaAmb.paresFaltantes.size(), deltaAmb.paresReimputacion.size(),
                    deltaInt.paresFaltantes.size(), deltaInt.paresReimputacion.size(), omitidos);

            int batchChunkSize = 2000;

            // 4. Extracción rica de Ambulatorios SÓLO para los IDs con pares faltantes
            if (!deltaAmb.idsFaltantesUnicos.isEmpty()) {
                log.info("Extrayendo e insertando {} pares ambulatorios faltantes desde Gestión...", deltaAmb.paresFaltantes.size());
                Set<String> yaEnLoteAmb = new HashSet<>();
                for (int i = 0; i < deltaAmb.idsFaltantesUnicos.size(); i += batchChunkSize) {
                    List<Integer> chunk = deltaAmb.idsFaltantesUnicos.subList(i, Math.min(i + batchChunkSize, deltaAmb.idsFaltantesUnicos.size()));
                    MapSqlParameterSource chunkParams = new MapSqlParameterSource("ids", chunk);

                    String sqlExtractAmbPorIds = """
                        SELECT 
                            cd.idregistro,
                            tt.idturno AS grupo_de_turno,
                            cd.fecha,
                            pl.plan,
                            p.nro_doc,
                            p.tip_doc,
                            p.hc,
                            cd.codigo,
                            cd.descripcion,
                            cd.cantidad,
                            cd.coseguro,
                            tp.reintegro,
                            tp.imp_no_cubierto,
                            cl.refacturacion,
                            cd.especialista,
                            cd.ayudante AS ayudantes,
                            cd.anestesista,
                            cd.gastos,
                            cd.iva,
                            cd.total,
                            cd.porc_e AS porcentaje_especialista,
                            cd.porc_a1 AS porcentaje_ayudante1,
                            cd.porc_a2 AS porcentaje_ayudante2,
                            cd.porc_a AS porcentaje_anestesista,
                            cd.porc_g AS porcentaje_gastos,
                            p.nombre AS paciente,
                            med.nombre AS medico,
                            p.carnet,
                            ef.nombre AS efector,
                            tp.operador,
                            tt.operador AS ope_recepcion,
                            cd.vo,
                            esp.serv_espe AS especialidad,
                            esp.nombre AS serv_espe,
                            der.nombre AS derivador,
                            grp.grupo,
                            cc.centrocosto,
                            cl.operador AS operador_liquida,
                            cl.tipo_doc AS cob_factura_tipo,
                            cl.letra AS cob_factura_letra,
                            cl.num4 AS cob_factura_ptoventa,
                            cl.num8 AS cob_factura_numero,
                            cob.codigo AS codigo_cobertura
                        FROM cob_detaliq cd
                        LEFT JOIN tur_prestaciones tp ON cd.idregistro = tp.id
                        LEFT JOIN tur_turnos tt ON tp.idturno = tt.idturno
                        LEFT JOIN cob_liquidaciones cl ON cd.idliquidacion = cl.idliquidacion
                        LEFT JOIN pac_pacientes p ON cd.idpac = p.idpac
                        LEFT JOIN cob_cobertura cob ON tt.idcob = cob.idcob
                        LEFT JOIN cob_planes pl ON cd.idplan = pl.id
                        LEFT JOIN med_medicos med ON cd.idmed = med.idmed
                        LEFT JOIN med_medicos ef ON tp.idefector = ef.idmed
                        LEFT JOIN med_especialidades esp ON cd.idespe = esp.idespe
                        LEFT JOIN med_derivadores der ON cd.idderivador = der.idderivador
                        LEFT JOIN cob_grupos grp ON cd.idgrupo = grp.idgrupo
                        LEFT JOIN cfg_centrocosto cc ON cd.idcentrocosto = cc.idcentrocosto
                        WHERE cd.idregistro IN (:ids)
                    """;

                    List<Map<String, Object>> filasAmb = gestionJdbcTemplate.queryForList(sqlExtractAmbPorIds, chunkParams);
                    List<Object[]> batchAmbulatorios = new ArrayList<>();
                    for (Map<String, Object> f : filasAmb) {
                        Integer idreg = parseEntero(f.get("idregistro"));
                        if (idreg == null) continue;

                        Long idCabecera = resolverIdCabecera(f, mapaFacturasCabecera);
                        String clavePar = EstadoExistentesDebitos.clavePar(idreg, idCabecera);
                        if (!deltaAmb.paresFaltantes.contains(clavePar) || !yaEnLoteAmb.add(clavePar)) {
                            continue;
                        }

                        BigDecimal tot = toBigDecimal(f.get("total"));
                        BigDecimal iva = toBigDecimal(f.get("iva"));
                        BigDecimal neto = tot.subtract(iva);

                        if (idCabecera != null) {
                            vinculados++;
                            cabecerasConInserciones.add(idCabecera);
                        } else {
                            sinCabecera++;
                        }

                        Object[] p = new Object[] {
                            idreg,
                            parseEntero(f.get("grupo_de_turno")),
                            toDate(f.get("fecha")),
                            trimOrNull(f.get("plan")),
                            parseLong(f.get("nro_doc")),
                            trimOrNull(f.get("tip_doc")),
                            trimOrNull(f.get("hc")),
                            trimOrNull(f.get("codigo")),
                            trimOrNull(f.get("descripcion")),
                            toBigDecimal(f.get("cantidad")),
                            toBigDecimal(f.get("coseguro")),
                            toBigDecimal(f.get("reintegro")),
                            toBigDecimal(f.get("imp_no_cubierto")),
                            trimOrNull(f.get("refacturacion")),
                            toBigDecimal(f.get("especialista")),
                            toBigDecimal(f.get("ayudantes")),
                            toBigDecimal(f.get("anestesista")),
                            toBigDecimal(f.get("gastos")),
                            iva,
                            tot,
                            toBigDecimal(f.get("porcentaje_especialista")),
                            toBigDecimal(f.get("porcentaje_ayudante1")),
                            toBigDecimal(f.get("porcentaje_ayudante2")),
                            toBigDecimal(f.get("porcentaje_anestesista")),
                            toBigDecimal(f.get("porcentaje_gastos")),
                            trimOrNull(f.get("paciente")),
                            trimOrNull(f.get("medico")),
                            neto,
                            trimOrNull(f.get("carnet")),
                            trimOrNull(f.get("efector")),
                            idCabecera,
                            trimOrNull(f.get("operador")),
                            trimOrNull(f.get("ope_recepcion")),
                            trimOrNull(f.get("vo")),
                            trimOrNull(f.get("especialidad")),
                            trimOrNull(f.get("serv_espe")),
                            trimOrNull(f.get("derivador")),
                            trimOrNull(f.get("grupo")),
                            trimOrNull(f.get("centrocosto")),
                            trimOrNull(f.get("operador_liquida")),
                            "Ambulatorios",
                            trimOrNull(f.get("codigo_cobertura"))
                        };

                        batchAmbulatorios.add(p);
                    }

                    if (!batchAmbulatorios.isEmpty()) {
                        totalNuevas += ejecutarEnLotes(sqlInsertAmb, batchAmbulatorios, 1000);
                    }
                }
            }

            // 5. Extracción rica de Internados SÓLO para los IDs con pares faltantes
            if (!deltaInt.idsFaltantesUnicos.isEmpty()) {
                log.info("Extrayendo e insertando {} pares internados faltantes desde Gestión...", deltaInt.paresFaltantes.size());
                Set<String> yaEnLoteInt = new HashSet<>();
                for (int i = 0; i < deltaInt.idsFaltantesUnicos.size(); i += batchChunkSize) {
                    List<Integer> chunk = deltaInt.idsFaltantesUnicos.subList(i, Math.min(i + batchChunkSize, deltaInt.idsFaltantesUnicos.size()));
                    MapSqlParameterSource chunkParams = new MapSqlParameterSource("ids", chunk);

                    String sqlExtractIntPorIds = """
                        SELECT 
                            ip.id AS idregistro,
                            ii.nro_internacion,
                            ip.fecha,
                            pl.plan,
                            p.nro_doc,
                            p.tip_doc,
                            p.hc,
                            COALESCE(NULLIF(TRIM(cdi.codigo), ''), cp.codigo) AS codigo,
                            COALESCE(NULLIF(TRIM(cdi.descripcion), ''), cp.descripcion) AS descripcion,
                            ip.cantidad,
                            cl.refacturacion,
                            cdi.especialista,
                            cdi.ayudante AS ayudantes,
                            cdi.anestesista,
                            cdi.gastos,
                            cdi.iva,
                            ip.porc_e AS porcentaje_especialista,
                            ip.porc_a1 AS porcentaje_ayudante1,
                            ip.porc_a2 AS porcentaje_ayudante2,
                            ip.porc_a AS porcentaje_anestesista,
                            ip.porc_g AS porcentaje_gastos,
                            p.nombre AS paciente,
                            med.nombre AS medico,
                            ii.carnet,
                            ii.fecha_ingreso,
                            ii.fecha_egreso,
                            ip.idmod_id AS modulo,
                            ip.id AS grupomodulo,
                            ii.vo,
                            der.nombre AS derivador,
                            grp.grupo,
                            cc.centrocosto,
                            ii.tipo_internacion,
                            ii.prog_urg,
                            pat.patologia,
                            med.matricula AS medico_responsable_m,
                            diag.diagnostico AS diagnostico_i,
                            cl.operador AS operador_liquida,
                            cl.tipo_doc AS cob_factura_tipo,
                            cl.letra AS cob_factura_letra,
                            cl.num4 AS cob_factura_ptoventa,
                            cl.num8 AS cob_factura_numero,
                            cob.codigo AS codigo_cobertura
                        FROM int_prestaciones ip
                        JOIN int_internaciones ii ON ip.idinternacion = ii.idinternacion
                        LEFT JOIN cob_detaliq_i cdi ON cdi.idregistro = ip.id AND cdi.idliquidacion = ip.idliquidacion
                        LEFT JOIN cob_liquidaciones cl ON ip.idliquidacion = cl.idliquidacion
                        LEFT JOIN pac_pacientes p ON ii.idpac = p.idpac
                        LEFT JOIN cob_cobertura cob ON ii.idcob = cob.idcob
                        LEFT JOIN cob_planes pl ON ii.idplan = pl.id
                        LEFT JOIN med_medicos med ON ii.idmedresponsable = med.idmed
                        LEFT JOIN med_derivadores der ON ii.idderivador = der.idderivador
                        LEFT JOIN int_patologias pat ON ii.idpatologia = pat.idpatologia
                        LEFT JOIN cob_prestaciones cp ON ip.idprestacion = cp.idprestacion
                        LEFT JOIN cob_grupos grp ON cp.idgrupo = grp.idgrupo
                        LEFT JOIN cfg_centrocosto cc ON ip.idcentrocosto = cc.idcentrocosto
                        LEFT JOIN med_diag diag ON diag.iddiag::text = TRIM(ii.diag_ing)
                        WHERE ip.id IN (:ids)
                    """;

                    List<Map<String, Object>> filasInt = gestionJdbcTemplate.queryForList(sqlExtractIntPorIds, chunkParams);
                    List<Object[]> batchInternados = new ArrayList<>();
                    for (Map<String, Object> f : filasInt) {
                        Integer idreg = parseEntero(f.get("idregistro"));
                        if (idreg == null) continue;

                        Long idCabecera = resolverIdCabecera(f, mapaFacturasCabecera);
                        String clavePar = EstadoExistentesDebitos.clavePar(idreg, idCabecera);
                        if (!deltaInt.paresFaltantes.contains(clavePar) || !yaEnLoteInt.add(clavePar)) {
                            continue;
                        }

                        BigDecimal esp = toBigDecimal(f.get("especialista"));
                        BigDecimal ayu = toBigDecimal(f.get("ayudantes"));
                        BigDecimal ane = toBigDecimal(f.get("anestesista"));
                        BigDecimal gas = toBigDecimal(f.get("gastos"));
                        BigDecimal iva = toBigDecimal(f.get("iva"));

                        BigDecimal neto = esp.add(ayu).add(ane).add(gas);
                        BigDecimal tot = neto.add(iva);

                        if (idCabecera != null) {
                            vinculados++;
                            cabecerasConInserciones.add(idCabecera);
                        } else {
                            sinCabecera++;
                        }

                        Object[] p = new Object[] {
                            idreg,
                            toDate(f.get("fecha")),
                            trimOrNull(f.get("plan")),
                            parseLong(f.get("nro_doc")),
                            trimOrNull(f.get("tip_doc")),
                            trimOrNull(f.get("hc")),
                            trimOrNull(f.get("codigo")),
                            trimOrNull(f.get("descripcion")),
                            toBigDecimal(f.get("cantidad")),
                            trimOrNull(f.get("refacturacion")),
                            esp,
                            ayu,
                            ane,
                            gas,
                            iva,
                            tot,
                            toBigDecimal(f.get("porcentaje_especialista")),
                            toBigDecimal(f.get("porcentaje_ayudante1")),
                            toBigDecimal(f.get("porcentaje_ayudante2")),
                            toBigDecimal(f.get("porcentaje_anestesista")),
                            toBigDecimal(f.get("porcentaje_gastos")),
                            trimOrNull(f.get("paciente")),
                            trimOrNull(f.get("medico")),
                            neto,
                            parseLong(f.get("nro_internacion")),
                            toDate(f.get("fecha_ingreso")),
                            toDate(f.get("fecha_egreso")),
                            parseLong(f.get("modulo")),
                            parseLong(f.get("grupomodulo")),
                            trimOrNull(f.get("carnet")),
                            idCabecera,
                            trimOrNull(f.get("vo")),
                            trimOrNull(f.get("derivador")),
                            trimOrNull(f.get("grupo")),
                            trimOrNull(f.get("centrocosto")),
                            trimOrNull(f.get("tipo_internacion")),
                            trimOrNull(f.get("prog_urg")),
                            trimOrNull(f.get("patologia")),
                            parseLong(f.get("medico_responsable_m")),
                            trimOrNull(f.get("diagnostico_i")),
                            trimOrNull(f.get("operador_liquida")),
                            "Internados",
                            trimOrNull(f.get("codigo_cobertura"))
                        };

                        batchInternados.add(p);
                    }

                    if (!batchInternados.isEmpty()) {
                        totalNuevas += ejecutarEnLotes(sqlInsertInt, batchInternados, 1000);
                    }
                }
            }

            // 6. Preservación híbrida post-inserción (Opción 3):
            //    - Re-vincula automáticamente NC de prestaciones importadas que ahora existen nativamente en la factura destino.
            //    - Registra coincidencias con prestaciones manuales en reconciliacion_reimputaciones para revisión controlada.
            int[] postReconc = procesarReconciliacionPostInsercion(cabecerasConInserciones);
            int importadasRevinculadas = postReconc[0];
            int manualesDetectadas = postReconc[1];

            // 7. Detección y actualización automática de cambios en prestaciones existentes desde Gestión
            String origenRefresco = "SISTEMA_AUTO".equalsIgnoreCase(usuario) ? "SYNC_AUTO" : "SYNC_MANUAL";
            ResumenRefrescoPrestacionesDTO refresco = refrescarCambiosDesdeGestion(usuario, anio, origenRefresco);
            int prestacionesActualizadas = (refresco != null && refresco.isExito()) ? refresco.getPrestacionesActualizadas() : 0;
            int camposActualizados = (refresco != null && refresco.isExito()) ? refresco.getCamposActualizados() : 0;
            int prestacionesBloqueadasNcNd = (refresco != null && refresco.isExito()) ? refresco.getPrestacionesBloqueadasNcNd() : 0;
            Long idModificacion = (refresco != null && refresco.isExito()) ? refresco.getIdModificacion() : null;

            resumen.setExito(true);
            resumen.setTotalLeidosGestion(totalLeidos);
            resumen.setNuevasInsertadas(totalNuevas);
            resumen.setExistentesOmitidas(omitidos);
            resumen.setVinculadasCabecera(vinculados);
            resumen.setHuerfanasSinCabecera(sinCabecera);
            resumen.setHuerfanasPreviasReconciliadas(huerfanasReconciliadas);
            resumen.setImportadasRevinculadas(importadasRevinculadas);
            resumen.setManualesCoincidentesDetectadas(manualesDetectadas);
            resumen.setPrestacionesActualizadas(prestacionesActualizadas);
            resumen.setCamposActualizados(camposActualizados);
            resumen.setPrestacionesBloqueadasNcNd(prestacionesBloqueadasNcNd);
            resumen.setIdModificacion(idModificacion);
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);

            StringBuilder msgBuilder = new StringBuilder(String.format(
                "Sincronización de prestaciones completada con éxito. %d nuevas insertadas (%d con factura vinculada, %d huérfanas), %d ya existentes omitidas. %d huérfanas históricas reconciliadas.",
                resumen.getNuevasInsertadas(), resumen.getVinculadasCabecera(), resumen.getHuerfanasSinCabecera(),
                resumen.getExistentesOmitidas(), resumen.getHuerfanasPreviasReconciliadas()
            ));
            if (prestacionesActualizadas > 0) {
                msgBuilder.append(String.format(" %d prestación(es) existente(s) actualizada(s) desde Gestión (%d campos).", prestacionesActualizadas, camposActualizados));
            }
            if (prestacionesBloqueadasNcNd > 0) {
                msgBuilder.append(String.format(" %d prestación(es) con cambios bloqueada(s) por NC/ND (registradas como alertas).", prestacionesBloqueadasNcNd));
            }
            if (importadasRevinculadas > 0) {
                msgBuilder.append(String.format(" %d prestación(es) importada(s) re-vinculada(s) automáticamente a su fila nativa.", importadasRevinculadas));
            }
            if (manualesDetectadas > 0) {
                msgBuilder.append(String.format(" %d coincidencia(s) con prestaciones manuales registrada(s) en reconciliacion_reimputaciones para revisión.", manualesDetectadas));
            }
            resumen.setMensaje(msgBuilder.toString());

            registrarAuditoria(usuario, anio, totalNuevas, omitidos, vinculados, sinCabecera, resumen.getDuracionMs(), "EXITO", resumen.getMensaje());
            log.info("Sincronización de prestaciones finalizada por '{}': {}", usuario, resumen.getMensaje());

        } catch (Exception e) {
            long duracion = System.currentTimeMillis() - inicioMs;
            log.error("Error durante sincronización de prestaciones: {}", e.getMessage(), e);
            resumen.setExito(false);
            resumen.setDuracionMs(duracion);
            resumen.setMensaje("Ocurrió un error durante la sincronización: " + e.getMessage());
            registrarAuditoria(usuario, anio, 0, 0, 0, 0, duracion, "ERROR", e.getMessage());
        }

        return resumen;
    }

    /**
     * Escanea las prestaciones con idcabecera IS NULL del año actual e intenta vincularlas si sus facturas
     * ya fueron importadas o cargadas en cabecera.
     */
    public int reconciliarHuerfanasConCabecera() {
        return reconciliarHuerfanasConCabecera(LocalDate.now().getYear()).getTotalReconciliadas();
    }

    /**
     * Reconcilia prestaciones huérfanas en amb_liquidado para el año especificado:
     * - Actualiza por amb_liquidado.id con guarda NOT EXISTS contra uq_amb_liquidado_idreg_tipo_cab.
     * - Refresca código, descripción e importes desde Gestión cuando la huérfana aún no tiene auditoría en notadecredito/notadedebito.
     * - Si una huérfana resulta redundante (ya existe una fila con la misma factura) y no tiene auditoría, la respalda y elimina.
     */
    public ResultadoReconciliacionDTO reconciliarHuerfanasConCabecera(Integer anioParam) {
        int anio = (anioParam != null && anioParam > 2000) ? anioParam : LocalDate.now().getYear();
        ResultadoReconciliacionDTO resultado = new ResultadoReconciliacionDTO();
        resultado.setExito(true);

        if (gestionJdbcTemplate == null) {
            resultado.setMensaje("Conexión a base de datos Gestión no disponible.");
            return resultado;
        }

        int totalAmb = 0;
        int totalInt = 0;

        try {
            Date inicio = Date.valueOf(LocalDate.of(anio, 1, 1));
            Date fin = Date.valueOf(LocalDate.of(anio, 12, 31));

            Map<String, Long> mapaFacturasCabecera = obtenerMapaFacturasCabecera();
            if (mapaFacturasCabecera.isEmpty()) {
                resultado.setMensaje("No se encontraron comprobantes en la tabla cabecera para vincular.");
                return resultado;
            }

            // ==========================================
            // FASE 1: RECONCILIAR AMBULATORIOS
            // ==========================================
            List<Map<String, Object>> filasAmbLocal = debitosJdbcTemplate.queryForList(
                "SELECT id, idregistro FROM amb_liquidado WHERE (tiporegistro = 'Ambulatorios' OR (tiporegistro IS NULL AND nro_internacion IS NULL)) AND idcabecera IS NULL AND idregistro IS NOT NULL AND fecha >= ? AND fecha <= ? ORDER BY id ASC",
                inicio, fin
            );

            if (filasAmbLocal != null && !filasAmbLocal.isEmpty()) {
                Map<Integer, Integer> idRegToRowIdAmb = new LinkedHashMap<>();
                for (Map<String, Object> r : filasAmbLocal) {
                    Integer rowId = parseEntero(r.get("id"));
                    Integer idreg = parseEntero(r.get("idregistro"));
                    if (rowId != null && idreg != null) {
                        idRegToRowIdAmb.putIfAbsent(idreg, rowId);
                    }
                }
                List<Integer> idsAmbHuerfanos = new ArrayList<>(idRegToRowIdAmb.keySet());

                int batchSize = 1000;
                String sqlLiqAmb = """
                    SELECT cd.idregistro, cl.tipo_doc, cl.letra, cl.num4, cl.num8,
                           cd.codigo, cd.descripcion, cd.cantidad, cd.coseguro,
                           cd.especialista, cd.ayudante AS ayudantes, cd.anestesista,
                           cd.gastos, cd.iva, cd.total
                    FROM cob_detaliq cd
                    JOIN cob_liquidaciones cl ON cd.idliquidacion = cl.idliquidacion
                    WHERE cd.idregistro IN (:ids)
                      AND cl.tipo_doc IS NOT NULL AND TRIM(cl.tipo_doc) <> ''
                      AND cl.num8 IS NOT NULL AND TRIM(cl.num8) <> ''
                """;

                String sqlUpdateAmb = """
                    UPDATE amb_liquidado al
                    SET idcabecera = ?,
                        tiporegistro = COALESCE(al.tiporegistro, 'Ambulatorios'),
                        codigo = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                       AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                      THEN COALESCE(?, al.codigo) ELSE al.codigo END,
                        descripcion = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                            AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                           THEN COALESCE(?, al.descripcion) ELSE al.descripcion END,
                        cantidad = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                         AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                        THEN COALESCE(?, al.cantidad) ELSE al.cantidad END,
                        coseguro = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                         AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                        THEN COALESCE(?, al.coseguro) ELSE al.coseguro END,
                        especialista = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                             AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                            THEN COALESCE(?, al.especialista) ELSE al.especialista END,
                        ayudantes = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                          AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                         THEN COALESCE(?, al.ayudantes) ELSE al.ayudantes END,
                        anestesista = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                            AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                           THEN COALESCE(?, al.anestesista) ELSE al.anestesista END,
                        gastos = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                       AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                      THEN COALESCE(?, al.gastos) ELSE al.gastos END,
                        iva = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                    AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                   THEN COALESCE(?, al.iva) ELSE al.iva END,
                        total_neto = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                           AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                          THEN COALESCE(?, al.total_neto) ELSE al.total_neto END,
                        total = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                      AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                     THEN COALESCE(?, al.total) ELSE al.total END
                    WHERE al.id = ?
                      AND al.idcabecera IS NULL
                      AND NOT EXISTS (
                          SELECT 1 FROM amb_liquidado ex
                          WHERE ex.idregistro = al.idregistro
                            AND COALESCE(ex.tiporegistro, '') = COALESCE(al.tiporegistro, 'Ambulatorios')
                            AND ex.idcabecera = ?
                      )
                """;

                for (int i = 0; i < idsAmbHuerfanos.size(); i += batchSize) {
                    List<Integer> subIds = idsAmbHuerfanos.subList(i, Math.min(i + batchSize, idsAmbHuerfanos.size()));
                    List<Map<String, Object>> filasLiqAmb = gestionJdbcTemplate.queryForList(sqlLiqAmb, new MapSqlParameterSource("ids", subIds));

                    List<Object[]> batchUpdatesAmb = new ArrayList<>();
                    List<Object[]> paresColisionCandidatosAmb = new ArrayList<>();
                    Set<Integer> procesadosAmb = new HashSet<>();

                    for (Map<String, Object> f : filasLiqAmb) {
                        Integer idreg = parseEntero(f.get("idregistro"));
                        if (idreg == null || !procesadosAmb.add(idreg)) continue;
                        Integer rowId = idRegToRowIdAmb.get(idreg);
                        if (rowId == null) continue;

                        Long idCab = resolverIdCabeceraDesdeCamposLiq(f, mapaFacturasCabecera);
                        if (idCab != null) {
                            BigDecimal tot = toBigDecimal(f.get("total"));
                            BigDecimal iva = toBigDecimal(f.get("iva"));
                            BigDecimal neto = tot.subtract(iva);
                            batchUpdatesAmb.add(new Object[] {
                                idCab,
                                trimOrNull(f.get("codigo")),
                                trimOrNull(f.get("descripcion")),
                                toBigDecimal(f.get("cantidad")),
                                toBigDecimal(f.get("coseguro")),
                                toBigDecimal(f.get("especialista")),
                                toBigDecimal(f.get("ayudantes")),
                                toBigDecimal(f.get("anestesista")),
                                toBigDecimal(f.get("gastos")),
                                iva,
                                neto,
                                tot,
                                rowId,
                                idCab
                            });
                            paresColisionCandidatosAmb.add(new Object[] { rowId, idCab });
                        }
                    }

                    if (!batchUpdatesAmb.isEmpty()) {
                        int[] counts = debitosJdbcTemplate.batchUpdate(sqlUpdateAmb, batchUpdatesAmb);
                        List<Integer> huerfanasColisionadas = new ArrayList<>();
                        Set<Long> cabsActualizadas = new HashSet<>();
                        for (int idx = 0; idx < counts.length; idx++) {
                            if (counts[idx] > 0 || counts[idx] == Statement.SUCCESS_NO_INFO) {
                                totalAmb++;
                                cabsActualizadas.add((Long) paresColisionCandidatosAmb.get(idx)[1]);
                            } else {
                                huerfanasColisionadas.add((Integer) paresColisionCandidatosAmb.get(idx)[0]);
                            }
                        }

                        if (!cabsActualizadas.isEmpty()) {
                            List<Object[]> cabParamsAmb = cabsActualizadas.stream()
                                    .map(id -> new Object[] { id })
                                    .toList();
                            debitosJdbcTemplate.batchUpdate(
                                "UPDATE cabecera SET tiporegistro = 'Ambulatorios' WHERE id = ? AND tiporegistro IS NULL",
                                cabParamsAmb
                            );
                        }
                        limpiarHuerfanasRedundantes(huerfanasColisionadas, "Ambulatorios");
                    }
                }
            }

            // ==========================================
            // FASE 2: RECONCILIAR INTERNADOS (CON PAGINACIÓN POR CURSOR ID)
            // ==========================================
            String sqlLiqInt = """
                SELECT ip.id AS idregistro, cl.tipo_doc, cl.letra, cl.num4, cl.num8,
                       COALESCE(NULLIF(TRIM(cdi.codigo), ''), cp.codigo) AS codigo,
                       COALESCE(NULLIF(TRIM(cdi.descripcion), ''), cp.descripcion) AS descripcion,
                       ip.cantidad,
                       cdi.especialista, cdi.ayudante AS ayudantes, cdi.anestesista, cdi.gastos, cdi.iva
                FROM int_prestaciones ip
                JOIN cob_liquidaciones cl ON ip.idliquidacion = cl.idliquidacion
                LEFT JOIN cob_prestaciones cp ON ip.idprestacion = cp.idprestacion
                LEFT JOIN cob_detaliq_i cdi ON cdi.idregistro = ip.id AND cdi.idliquidacion = ip.idliquidacion
                WHERE ip.id IN (:ids)
                  AND cl.tipo_doc IS NOT NULL AND TRIM(cl.tipo_doc) <> ''
                  AND cl.num8 IS NOT NULL AND TRIM(cl.num8) <> ''
            """;

            String sqlUpdateInt = """
                UPDATE amb_liquidado al
                SET idcabecera = ?,
                    tiporegistro = COALESCE(al.tiporegistro, 'Internados'),
                    codigo = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                   AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                  THEN COALESCE(?, al.codigo) ELSE al.codigo END,
                    descripcion = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                        AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                       THEN COALESCE(?, al.descripcion) ELSE al.descripcion END,
                    cantidad = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                     AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                    THEN COALESCE(?, al.cantidad) ELSE al.cantidad END,
                    especialista = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                         AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                        THEN COALESCE(?, al.especialista) ELSE al.especialista END,
                    ayudantes = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                      AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                     THEN COALESCE(?, al.ayudantes) ELSE al.ayudantes END,
                    anestesista = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                        AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                       THEN COALESCE(?, al.anestesista) ELSE al.anestesista END,
                    gastos = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                   AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                  THEN COALESCE(?, al.gastos) ELSE al.gastos END,
                    iva = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                               THEN COALESCE(?, al.iva) ELSE al.iva END,
                    total_neto = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                       AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                      THEN COALESCE(?, al.total_neto) ELSE al.total_neto END,
                    total = CASE WHEN NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                                  AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                                 THEN COALESCE(?, al.total) ELSE al.total END
                WHERE al.id = ?
                  AND al.idcabecera IS NULL
                  AND NOT EXISTS (
                      SELECT 1 FROM amb_liquidado ex
                      WHERE ex.idregistro = al.idregistro
                        AND COALESCE(ex.tiporegistro, '') = COALESCE(al.tiporegistro, 'Internados')
                        AND ex.idcabecera = ?
                  )
            """;

            long ultimoId = 0L;
            int maxLotes = 30; // Escanea hasta 30.000 internados por ejecución

            while (maxLotes-- > 0) {
                List<Map<String, Object>> filasIntLocal = debitosJdbcTemplate.queryForList(
                    "SELECT id, idregistro FROM amb_liquidado WHERE (tiporegistro = 'Internados' OR (tiporegistro IS NULL AND nro_internacion IS NOT NULL)) AND id > ? AND idcabecera IS NULL AND idregistro IS NOT NULL AND fecha >= ? AND fecha <= ? ORDER BY id ASC LIMIT 1000",
                    ultimoId, inicio, fin
                );

                if (filasIntLocal.isEmpty()) {
                    break;
                }

                Map<Integer, Integer> idRegToRowIdInt = new LinkedHashMap<>();
                for (Map<String, Object> r : filasIntLocal) {
                    Number rowId = (Number) r.get("id");
                    if (rowId != null && rowId.longValue() > ultimoId) {
                        ultimoId = rowId.longValue();
                    }
                    Integer idreg = parseEntero(r.get("idregistro"));
                    if (rowId != null && idreg != null) {
                        idRegToRowIdInt.putIfAbsent(idreg, rowId.intValue());
                    }
                }

                if (idRegToRowIdInt.isEmpty()) {
                    continue;
                }

                List<Map<String, Object>> filasLiqInt = gestionJdbcTemplate.queryForList(sqlLiqInt,
                        new MapSqlParameterSource("ids", new ArrayList<>(idRegToRowIdInt.keySet())));
                List<Object[]> batchUpdatesInt = new ArrayList<>();
                List<Object[]> paresColisionCandidatosInt = new ArrayList<>();
                Set<Integer> procesadosInt = new HashSet<>();

                for (Map<String, Object> f : filasLiqInt) {
                    Integer idreg = parseEntero(f.get("idregistro"));
                    if (idreg == null || !procesadosInt.add(idreg)) continue;
                    Integer rowId = idRegToRowIdInt.get(idreg);
                    if (rowId == null) continue;

                    Long idCab = resolverIdCabeceraDesdeCamposLiq(f, mapaFacturasCabecera);
                    if (idCab != null) {
                        BigDecimal esp = toBigDecimal(f.get("especialista"));
                        BigDecimal ayu = toBigDecimal(f.get("ayudantes"));
                        BigDecimal ane = toBigDecimal(f.get("anestesista"));
                        BigDecimal gas = toBigDecimal(f.get("gastos"));
                        BigDecimal iva = toBigDecimal(f.get("iva"));
                        BigDecimal neto = esp.add(ayu).add(ane).add(gas);
                        BigDecimal tot = neto.add(iva);

                        batchUpdatesInt.add(new Object[] {
                            idCab,
                            trimOrNull(f.get("codigo")),
                            trimOrNull(f.get("descripcion")),
                            toBigDecimal(f.get("cantidad")),
                            esp,
                            ayu,
                            ane,
                            gas,
                            iva,
                            neto,
                            tot,
                            rowId,
                            idCab
                        });
                        paresColisionCandidatosInt.add(new Object[] { rowId, idCab });
                    }
                }

                if (!batchUpdatesInt.isEmpty()) {
                    int[] counts = debitosJdbcTemplate.batchUpdate(sqlUpdateInt, batchUpdatesInt);
                    List<Integer> huerfanasColisionadas = new ArrayList<>();
                    Set<Long> cabsActualizadas = new HashSet<>();
                    for (int idx = 0; idx < counts.length; idx++) {
                        if (counts[idx] > 0 || counts[idx] == Statement.SUCCESS_NO_INFO) {
                            totalInt++;
                            cabsActualizadas.add((Long) paresColisionCandidatosInt.get(idx)[1]);
                        } else {
                            huerfanasColisionadas.add((Integer) paresColisionCandidatosInt.get(idx)[0]);
                        }
                    }

                    if (!cabsActualizadas.isEmpty()) {
                        List<Object[]> cabParamsInt = cabsActualizadas.stream()
                                .map(id -> new Object[] { id })
                                .toList();
                        debitosJdbcTemplate.batchUpdate(
                            "UPDATE cabecera SET tiporegistro = 'Internados' WHERE id = ? AND tiporegistro IS NULL",
                            cabParamsInt
                        );
                    }
                    limpiarHuerfanasRedundantes(huerfanasColisionadas, "Internados");
                }
            }

            int total = totalAmb + totalInt;
            resultado.setTotalReconciliadas(total);
            resultado.setAmbulatoriosReconciliados(totalAmb);
            resultado.setInternadosReconciliados(totalInt);

            if (total > 0) {
                propagarTipoRegistroDocumentos();
                resultado.setMensaje(String.format(
                    "Reconciliación exitosa para el año %d: se vincularon %d prestaciones a cabecera (%d ambulatorias, %d internaciones).",
                    anio, total, totalAmb, totalInt
                ));
                log.info("Reconciliación para el año {}: {} prestaciones huérfanas vinculadas a cabecera (Amb: {}, Int: {}).",
                    anio, total, totalAmb, totalInt);
            } else {
                resultado.setMensaje(String.format(
                    "Reconciliación completada para el año %d: No se hallaron nuevas facturas coincidentes en cabecera. Las prestaciones restantes en amb_liquidado corresponden a internaciones en curso o pendientes de facturación en Gestión.",
                    anio
                ));
            }

        } catch (Exception e) {
            log.error("Error al reconciliar huérfanas en amb_liquidado para el año {}: {}", anio, e.getMessage(), e);
            resultado.setExito(false);
            resultado.setMensaje("Error al reconciliar huérfanas: " + e.getMessage());
        }

        return resultado;
    }

    /**
     * Preservación híbrida post-inserción (Opción 3):
     * 1) Re-vincula automáticamente registros de notadecredito (y notadedebito asociadas) que estaban importados
     *    desde otra factura hacia la factura destino cuando ahora existe la fila nativa con el mismo (idregistro, tiporegistro).
     * 2) Detecta y registra en reconciliacion_reimputaciones (sin modificar ni borrar) posibles coincidencias
     *    con prestaciones manuales/externas ya cargadas por Débitos en esa misma factura.
     */
    private int[] procesarReconciliacionPostInsercion(Set<Long> idCabecerasInsertadas) {
        int importadasRevinculadas = 0;
        int manualesDetectadas = 0;
        if (idCabecerasInsertadas == null || idCabecerasInsertadas.isEmpty()) {
            return new int[] { 0, 0 };
        }

        List<Long> cabIds = new ArrayList<>(idCabecerasInsertadas);
        int chunkSize = 500;

        for (int i = 0; i < cabIds.size(); i += chunkSize) {
            List<Long> subCabs = cabIds.subList(i, Math.min(i + chunkSize, cabIds.size()));
            String placeholders = String.join(",", Collections.nCopies(subCabs.size(), "?"));
            Object[] paramsArr = subCabs.toArray();

            // A) Re-vinculación automática de prestaciones importadas con idregistro exacto
            try {
                List<Map<String, Object>> candidatasImportadas = debitosJdbcTemplate.queryForList("""
                    SELECT
                        nc.id AS id_nc,
                        al_new.id AS id_amb_nuevo,
                        al_old.id AS id_amb_previo,
                        al_new.idcabecera AS idcab_destino,
                        al_new.idregistro AS idregistro,
                        al_new.tiporegistro AS tiporegistro,
                        al_old.idcabecera AS idcab_origen
                    FROM amb_liquidado al_new
                    JOIN notadecredito nc
                      ON nc.idcabecera_factura_destino = al_new.idcabecera
                    JOIN amb_liquidado al_old
                      ON al_old.id = nc.id_prestacion
                     AND al_old.id <> al_new.id
                     AND al_old.idcabecera IS NOT NULL
                     AND al_old.idcabecera <> al_new.idcabecera
                     AND al_old.idregistro = al_new.idregistro
                     AND COALESCE(al_old.tiporegistro, '') = COALESCE(al_new.tiporegistro, '')
                    LEFT JOIN cabecera c_nc ON c_nc.id = nc.idcabecera
                    WHERE al_new.idcabecera IN (""" + placeholders + """
                    )
                      AND al_new.idregistro IS NOT NULL
                      AND (nc.idcabecera IS NULL OR c_nc.asociado = al_new.idcabecera)
                      AND NOT EXISTS (
                          SELECT 1 FROM notadecredito nc_ex WHERE nc_ex.id_prestacion = al_new.id
                      )
                """, paramsArr);

                for (Map<String, Object> c : candidatasImportadas) {
                    Integer idNc = parseEntero(c.get("id_nc"));
                    Integer idAmbNuevo = parseEntero(c.get("id_amb_nuevo"));
                    Integer idAmbPrevio = parseEntero(c.get("id_amb_previo"));
                    Long idCabDestino = parseLong(c.get("idcab_destino"));
                    Integer idReg = parseEntero(c.get("idregistro"));
                    String tipoReg = trimOrNull(c.get("tiporegistro"));
                    Long idCabOrigen = parseLong(c.get("idcab_origen"));
                    if (idNc == null || idAmbNuevo == null || idAmbPrevio == null || idCabDestino == null) continue;

                    int updNc = debitosJdbcTemplate.update(
                        "UPDATE notadecredito SET id_prestacion = ? WHERE id = ? AND id_prestacion = ?",
                        idAmbNuevo, idNc, idAmbPrevio
                    );
                    if (updNc > 0) {
                        debitosJdbcTemplate.update(
                            "UPDATE notadedebito SET id_prestacion = ? WHERE id_notadecredito = ? AND id_prestacion = ?",
                            idAmbNuevo, idNc, idAmbPrevio
                        );
                        try {
                            debitosJdbcTemplate.update("""
                                INSERT INTO reconciliacion_reimputaciones
                                (tipo_caso, idcabecera, idregistro, tiporegistro, id_amb_nuevo, id_amb_previo, id_notadecredito, estado, detalle)
                                VALUES ('IMPORTADA_REVINCULADA', ?, ?, ?, ?, ?, ?, 'APLICADA', ?)
                                ON CONFLICT (tipo_caso, id_amb_nuevo, id_amb_previo) DO NOTHING
                            """, idCabDestino, idReg, tipoReg, idAmbNuevo, idAmbPrevio, idNc,
                                "NC id=" + idNc + " re-vinculada automáticamente desde prestación previa id=" + idAmbPrevio +
                                " (factura id=" + idCabOrigen + ") hacia prestación nativa id=" + idAmbNuevo + " (factura id=" + idCabDestino + ").");
                        } catch (Exception exLog) {
                            log.debug("Aviso al registrar trazabilidad IMPORTADA_REVINCULADA: {}", exLog.getMessage());
                        }
                        importadasRevinculadas++;
                    }
                }
            } catch (Exception e) {
                log.warn("Aviso en re-vinculación automática post-inserción: {}", e.getMessage());
            }

            // B) Detección no destructiva de prestaciones manuales coincidentes para revisión
            try {
                int detectadas = debitosJdbcTemplate.update("""
                    INSERT INTO reconciliacion_reimputaciones
                    (tipo_caso, idcabecera, idregistro, tiporegistro, id_amb_nuevo, id_amb_previo, id_notadecredito, estado, detalle)
                    SELECT
                        'MANUAL_COINCIDENTE',
                        al_new.idcabecera,
                        al_new.idregistro,
                        al_new.tiporegistro,
                        al_new.id,
                        al_man.id,
                        (SELECT nc.id FROM notadecredito nc WHERE nc.id_prestacion = al_man.id ORDER BY nc.id DESC LIMIT 1),
                        'PENDIENTE_REVISION',
                        'Prestación manual id=' || al_man.id || ' (' || COALESCE(al_man.codigo, '-') || ') coincide en factura id=' || al_new.idcabecera ||
                        ' con prestación sincronizada id=' || al_new.id || ' (idregistro=' || al_new.idregistro || ', codigo=' || COALESCE(al_new.codigo, '-') || ').'
                    FROM amb_liquidado al_new
                    JOIN amb_liquidado al_man
                      ON al_man.idcabecera = al_new.idcabecera
                     AND al_man.id <> al_new.id
                     AND al_man.idregistro IS NULL
                    JOIN amb_liquidado_manual alm
                      ON alm.id_amb_liquidado = al_man.id
                    WHERE al_new.idcabecera IN (""" + placeholders + """
                    )
                      AND al_new.idregistro IS NOT NULL
                      AND al_man.fecha = al_new.fecha
                      AND UPPER(TRIM(COALESCE(al_man.paciente, ''))) <> ''
                      AND UPPER(TRIM(COALESCE(al_man.paciente, ''))) = UPPER(TRIM(COALESCE(al_new.paciente, '')))
                      AND (
                          (TRIM(COALESCE(al_man.codigo, '')) <> '' AND UPPER(TRIM(al_man.codigo)) = UPPER(TRIM(COALESCE(al_new.codigo, ''))))
                          OR ABS(COALESCE(al_man.total_neto, 0) - COALESCE(al_new.total_neto, 0)) <= 0.05
                          OR ABS(COALESCE(al_man.total, 0) - COALESCE(al_new.total, 0)) <= 0.05
                      )
                    ON CONFLICT (tipo_caso, id_amb_nuevo, id_amb_previo) DO NOTHING
                """, paramsArr);
                if (detectadas > 0) {
                    manualesDetectadas += detectadas;
                }
            } catch (Exception e) {
                log.warn("Aviso en detección de manuales coincidentes post-inserción: {}", e.getMessage());
            }
        }

        if (importadasRevinculadas > 0 || manualesDetectadas > 0) {
            log.info("Reconciliación post-inserción completada: {} importadas re-vinculadas automáticamente, {} manuales coincidentes registradas para revisión.",
                    importadasRevinculadas, manualesDetectadas);
        }

        return new int[] { importadasRevinculadas, manualesDetectadas };
    }

    private void limpiarHuerfanasRedundantes(List<Integer> rowIdsColisionados, String tipoRegistro) {
        if (rowIdsColisionados == null || rowIdsColisionados.isEmpty()) return;
        for (Integer rowId : rowIdsColisionados) {
            try {
                debitosJdbcTemplate.update("""
                    INSERT INTO amb_liquidado_backup_dedup (
                        motivo, id_original, id_conservado, idregistro, tiporegistro, idcabecera,
                        fecha, paciente, codigo, descripcion, total_neto, iva, total, datos_json
                    )
                    SELECT
                        'HUERFANA_REDUNDANTE_RECONCILIACION', al.id, NULL, al.idregistro, COALESCE(al.tiporegistro, ?), al.idcabecera,
                        al.fecha, al.paciente, al.codigo, al.descripcion, al.total_neto, al.iva, al.total, to_jsonb(al)
                    FROM amb_liquidado al
                    WHERE al.id = ?
                      AND al.idcabecera IS NULL
                      AND NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                      AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                      AND NOT EXISTS (SELECT 1 FROM amb_liquidado_manual alm WHERE alm.id_amb_liquidado = al.id)
                """, tipoRegistro, rowId);

                debitosJdbcTemplate.update("""
                    DELETE FROM amb_liquidado al
                    WHERE al.id = ?
                      AND al.idcabecera IS NULL
                      AND NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                      AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                      AND NOT EXISTS (SELECT 1 FROM amb_liquidado_manual alm WHERE alm.id_amb_liquidado = al.id)
                """, rowId);
            } catch (Exception e) {
                log.debug("Aviso al limpiar huérfana redundante id={}: {}", rowId, e.getMessage());
            }
        }
    }

    private List<RegistroGestionLigero> consultarRegistrosLigerosAmbulatorios(MapSqlParameterSource params) {
        return gestionJdbcTemplate.query(
                "SELECT cd.idregistro, cd.idliquidacion FROM cob_detaliq cd WHERE cd.fecha >= :inicio AND cd.fecha <= :fin AND cd.idregistro IS NOT NULL",
                params,
                (rs, rowNum) -> {
                    int idReg = rs.getInt(1);
                    Object liqObj = rs.getObject(2);
                    Integer idLiq = (liqObj instanceof Number n) ? n.intValue() : null;
                    return new RegistroGestionLigero(idReg, idLiq);
                });
    }

    private List<RegistroGestionLigero> consultarRegistrosLigerosInternados(MapSqlParameterSource params) {
        return gestionJdbcTemplate.query(
                "SELECT ip.id AS idregistro, ip.idliquidacion FROM int_prestaciones ip WHERE ip.fecha >= :inicio AND ip.fecha <= :fin AND ip.id IS NOT NULL",
                params,
                (rs, rowNum) -> {
                    int idReg = rs.getInt(1);
                    Object liqObj = rs.getObject(2);
                    Integer idLiq = (liqObj instanceof Number n) ? n.intValue() : null;
                    return new RegistroGestionLigero(idReg, idLiq);
                });
    }

    private EstadoExistentesDebitos cargarExistentesDebitos() {
        EstadoExistentesDebitos existentes = new EstadoExistentesDebitos();
        debitosJdbcTemplate.query(
                "SELECT idregistro, tiporegistro, idcabecera FROM amb_liquidado WHERE idregistro IS NOT NULL",
                rs -> {
                    int idReg = rs.getInt(1);
                    String tipo = rs.getString(2);
                    Object cabObj = rs.getObject(3);
                    Long idCab = (cabObj instanceof Number n) ? n.longValue() : null;
                    existentes.registrar(idReg, tipo, idCab);
                }
        );
        return existentes;
    }

    private DeltaCalculado calcularDelta(List<RegistroGestionLigero> registrosGestion,
                                         boolean esInternado,
                                         Map<Integer, Long> mapaLiqACabecera,
                                         EstadoExistentesDebitos existentes) {
        DeltaCalculado delta = new DeltaCalculado();
        for (RegistroGestionLigero reg : registrosGestion) {
            Long idCab = (reg.idLiquidacion() != null) ? mapaLiqACabecera.get(reg.idLiquidacion()) : null;
            if (existentes.faltaInsertar(esInternado, reg.idRegistro(), idCab)) {
                boolean esReimp = existentes.esReimputacionOtraFactura(esInternado, reg.idRegistro(), idCab);
                delta.agregar(reg.idRegistro(), idCab, esReimp);
            }
        }
        return delta;
    }

    private Map<Integer, Long> obtenerMapaLiquidacionACabecera(Map<String, Long> mapaFacturasCabecera) {
        Map<Integer, Long> mapa = new HashMap<>();
        if (gestionJdbcTemplate == null || mapaFacturasCabecera == null || mapaFacturasCabecera.isEmpty()) {
            return mapa;
        }
        try {
            gestionJdbcTemplate.query(
                """
                SELECT idliquidacion, tipo_doc, letra, num4, num8
                FROM cob_liquidaciones
                WHERE tipo_doc IS NOT NULL AND TRIM(tipo_doc) <> ''
                  AND letra IS NOT NULL AND TRIM(letra) <> ''
                  AND num4 IS NOT NULL AND TRIM(num4) <> ''
                  AND num8 IS NOT NULL AND TRIM(num8) <> ''
                """,
                Collections.emptyMap(),
                rs -> {
                    int idLiq = rs.getInt(1);
                    String tipo = trimOrNull(rs.getString(2));
                    String letra = trimOrNull(rs.getString(3));
                    Integer ptovta = parseEntero(rs.getString(4));
                    Integer numero = parseEntero(rs.getString(5));
                    if (tipo != null && letra != null && ptovta != null && numero != null) {
                        Long idCab = mapaFacturasCabecera.get(armarClave(tipo, letra, ptovta, numero));
                        if (idCab != null) {
                            mapa.put(idLiq, idCab);
                        }
                    }
                }
            );
        } catch (Exception e) {
            log.error("Error al mapear cob_liquidaciones contra cabecera: {}", e.getMessage());
        }
        return mapa;
    }

    private void propagarTipoRegistroDocumentos() {
        try {
            debitosJdbcTemplate.update("""
                UPDATE cabecera c_hijo
                SET tiporegistro = c_padre.tiporegistro
                FROM cabecera c_padre
                WHERE c_hijo.asociado = c_padre.id
                  AND c_padre.tiporegistro IS NOT NULL
                  AND c_hijo.tiporegistro IS NULL
            """);

            debitosJdbcTemplate.update("""
                UPDATE cabecera c_hijo
                SET tiporegistro = c_fac.tiporegistro
                FROM cabecera c_fac
                WHERE c_hijo.asociadogrupo = c_fac.asociadogrupo
                  AND c_fac.asociadogrupo IS NOT NULL AND c_fac.asociadogrupo > 0
                  AND UPPER(TRIM(c_fac.tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                  AND c_fac.tiporegistro IS NOT NULL
                  AND c_hijo.tiporegistro IS NULL
            """);

            debitosJdbcTemplate.update("""
                UPDATE cabecera c_hijo
                SET tiporegistro = c_fac.tiporegistro
                FROM cabecera c_fac
                WHERE c_hijo.grupo = c_fac.grupo
                  AND c_fac.grupo IS NOT NULL AND c_fac.grupo > 0
                  AND UPPER(TRIM(c_fac.tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                  AND c_fac.tiporegistro IS NOT NULL
                  AND c_hijo.tiporegistro IS NULL
            """);
        } catch (Exception e) {
            log.warn("Aviso en propagación de tiporegistro: {}", e.getMessage());
        }
    }

    private int ejecutarEnLotes(String sql, List<Object[]> listaParams, int batchSize) {
        int total = listaParams.size();
        if (total == 0) return 0;

        int[] acumulador = new int[] { 0 };
        Runnable ejecutor = () -> {
            for (int i = 0; i < total; i += batchSize) {
                int toIndex = Math.min(i + batchSize, total);
                List<Object[]> sublista = listaParams.subList(i, toIndex);
                int[] counts = debitosJdbcTemplate.batchUpdate(sql, sublista);
                if (counts != null) {
                    for (int c : counts) {
                        if (c > 0 || c == Statement.SUCCESS_NO_INFO) {
                            acumulador[0] += (c > 0 ? c : 1);
                        }
                    }
                }
            }
        };

        if (transactionManager != null) {
            TransactionTemplate txTemplate = new TransactionTemplate(transactionManager);
            txTemplate.executeWithoutResult(status -> ejecutor.run());
        } else {
            ejecutor.run();
        }
        return acumulador[0];
    }

    private Long resolverIdCabecera(Map<String, Object> f, Map<String, Long> mapaFacturasCabecera) {
        String tipo = trimOrNull(f.get("cob_factura_tipo"));
        String letra = trimOrNull(f.get("cob_factura_letra"));
        Integer ptovta = parseEntero(f.get("cob_factura_ptoventa"));
        Integer numero = parseEntero(f.get("cob_factura_numero"));

        if (tipo != null && letra != null && ptovta != null && numero != null) {
            String clave = armarClave(tipo, letra, ptovta, numero);
            return mapaFacturasCabecera.get(clave);
        }
        return null;
    }

    private Long resolverIdCabeceraDesdeCamposLiq(Map<String, Object> f, Map<String, Long> mapaFacturasCabecera) {
        String tipo = trimOrNull(f.get("tipo_doc"));
        String letra = trimOrNull(f.get("letra"));
        Integer ptovta = parseEntero(f.get("num4"));
        Integer numero = parseEntero(f.get("num8"));

        if (tipo != null && letra != null && ptovta != null && numero != null) {
            String clave = armarClave(tipo, letra, ptovta, numero);
            return mapaFacturasCabecera.get(clave);
        }
        return null;
    }

    private PrestacionCandidataDTO mapearCandidata(Map<String, Object> f, String tipoRegistro, Integer idreg,
                                                   BigDecimal neto, BigDecimal iva, BigDecimal tot,
                                                   Map<String, Long> mapaFacturasCabecera) {
        PrestacionCandidataDTO dto = new PrestacionCandidataDTO();
        dto.setIdregistro(idreg);
        dto.setTiporegistro(tipoRegistro);

        Date d = (Date) f.get("fecha");
        dto.setFecha(d != null ? d.toLocalDate() : null);

        dto.setPaciente(trimOrNull(f.get("paciente")));
        dto.setCarnet(trimOrNull(f.get("carnet")));
        dto.setCodigo(trimOrNull(f.get("codigo")));
        dto.setDescripcion(trimOrNull(f.get("descripcion")));
        dto.setCantidad(parseEntero(f.get("cantidad")));
        dto.setMedico(trimOrNull(f.get("medico")));
        dto.setEfector(trimOrNull(f.get("efector")));
        dto.setCodigoCobertura(trimOrNull(f.get("codigo_cobertura")));
        dto.setPlan(trimOrNull(f.get("plan")));

        dto.setTotalNeto(neto);
        dto.setIva(iva);
        dto.setTotal(tot);

        String fcTipo = trimOrNull(f.get("cob_factura_tipo"));
        String fcLetra = trimOrNull(f.get("cob_factura_letra"));
        Integer fcPtovta = parseEntero(f.get("cob_factura_ptoventa"));
        Integer fcNumero = parseEntero(f.get("cob_factura_numero"));

        if (fcTipo != null && fcLetra != null && fcPtovta != null && fcNumero != null) {
            String comp = String.format("%s %s%04d-%08d", fcTipo.toUpperCase(), fcLetra.toUpperCase(), fcPtovta, fcNumero);
            dto.setFacturaComprobante(comp);

            String clave = armarClave(fcTipo, fcLetra, fcPtovta, fcNumero);
            Long idCab = mapaFacturasCabecera.get(clave);
            if (idCab != null) {
                dto.setIdcabecera(idCab);
                dto.setFacturaExisteEnDebitos(true);
            } else {
                dto.setFacturaExisteEnDebitos(false);
            }
        } else {
            dto.setFacturaExisteEnDebitos(false);
        }

        return dto;
    }

    private Map<String, Long> obtenerMapaFacturasCabecera() {
        Map<String, Long> map = new HashMap<>();
        try {
            debitosJdbcTemplate.query(
                "SELECT id, UPPER(TRIM(tipo)), UPPER(TRIM(letra)), ptovta, numero FROM cabecera WHERE tipo IS NOT NULL AND letra IS NOT NULL AND ptovta IS NOT NULL AND numero IS NOT NULL",
                rs -> {
                    long id = rs.getLong(1);
                    String tipo = rs.getString(2);
                    String letra = rs.getString(3);
                    int ptovta = rs.getInt(4);
                    int numero = rs.getInt(5);
                    map.put(armarClave(tipo, letra, ptovta, numero), id);
                }
            );
        } catch (Exception e) {
            log.error("Error al cargar mapa de comprobantes de cabecera: {}", e.getMessage());
        }
        return map;
    }

    private void cargarMetricasLocales(EstadoSincronizacionPrestacionesDTO estado, int anio) {
        try {
            Date inicio = Date.valueOf(LocalDate.of(anio, 1, 1));
            Date fin = Date.valueOf(LocalDate.of(anio, 12, 31));

            Long total = debitosJdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM amb_liquidado WHERE fecha >= ? AND fecha <= ?",
                    Long.class, inicio, fin);
            estado.setTotalDebitos(total != null ? total : 0L);

            Long vinculadas = debitosJdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM amb_liquidado WHERE fecha >= ? AND fecha <= ? AND idcabecera IS NOT NULL",
                    Long.class, inicio, fin);
            estado.setVinculadasCabecera(vinculadas != null ? vinculadas : 0L);

            Long huerfanas = debitosJdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM amb_liquidado WHERE fecha >= ? AND fecha <= ? AND idcabecera IS NULL",
                    Long.class, inicio, fin);
            estado.setHuerfanasCabecera(huerfanas != null ? huerfanas : 0L);

            List<Map<String, Object>> ultimas = debitosJdbcTemplate.queryForList("""
                SELECT fecha_hora, usuario, nuevas_insertadas
                FROM registro_sincronizacion_prestaciones
                WHERE estado = 'EXITO'
                ORDER BY fecha_hora DESC
                LIMIT 1
            """);

            if (!ultimas.isEmpty()) {
                Map<String, Object> u = ultimas.get(0);
                Timestamp ts = (Timestamp) u.get("fecha_hora");
                if (ts != null) {
                    estado.setUltimaSincronizacion(ts.toLocalDateTime());
                }
                estado.setUltimoUsuario((String) u.get("usuario"));
                estado.setUltimasInsertadas((Integer) u.get("nuevas_insertadas"));
            }

            try {
                Long alertasRecientes = debitosJdbcTemplate.queryForObject("""
                    SELECT COUNT(DISTINCT COALESCE(d.id_prestacion, d.idregistro))
                    FROM amb_liq_modificaciones_detalle d
                    JOIN amb_liq_modificaciones m ON m.id = d.id_modificacion
                    WHERE d.estado = 'BLOQUEADA_NC_ND'
                      AND m.fecha_hora >= NOW() - INTERVAL '30 days'
                """, Long.class);
                estado.setAlertasBloqueadasRecientes(alertasRecientes != null ? alertasRecientes : 0L);

                List<Map<String, Object>> ultimaMod = debitosJdbcTemplate.queryForList("""
                    SELECT fecha_hora, cantidad_prestaciones
                    FROM amb_liq_modificaciones
                    ORDER BY fecha_hora DESC, id DESC
                    LIMIT 1
                """);
                if (ultimaMod != null && !ultimaMod.isEmpty()) {
                    Map<String, Object> um = ultimaMod.get(0);
                    Timestamp tsMod = (Timestamp) um.get("fecha_hora");
                    if (tsMod != null) {
                        estado.setUltimaModificacionFecha(tsMod.toLocalDateTime());
                    }
                    estado.setUltimasPrestacionesActualizadas(parseEntero(um.get("cantidad_prestaciones")));
                }
            } catch (Exception exMod) {
                log.debug("Aviso al cargar métricas de amb_liq_modificaciones: {}", exMod.getMessage());
            }

        } catch (Exception e) {
            log.warn("No se pudieron cargar algunas métricas locales de amb_liquidado para el año {}: {}", anio, e.getMessage());
        }
    }

    // =========================================================================
    // DETECCIÓN, REFRESCO DE CAMBIOS DESDE GESTIÓN E HISTORIAL DE MODIFICACIONES
    // =========================================================================

    /**
     * Sanea únicamente los campos monetarios (especialista, ayudantes, anestesista, gastos, iva, total_neto, total)
     * de prestaciones de Internados cuya liquidación local quedó en $0,00 pero en Gestión (cob_detaliq_i) ya posee
     * importes valorizados para la misma factura.
     *
     * <p>Mantiene intactos el código interno de la clínica ({@code codigo}) y la descripción, y excluye
     * estrictamente cualquier fila con NC/ND, marcada como manual o con {@code forzar_valores}.</p>
     */
    public ResumenRefrescoPrestacionesDTO refrescarImportesInternadosCero(String usuario, Integer anioParam) {
        return refrescarImportesInternadosCero(usuario, anioParam, "INT_CERO_MANUAL");
    }

    public ResumenRefrescoPrestacionesDTO refrescarImportesInternadosCero(String usuario, Integer anioParam, String origenParam) {
        long inicioMs = System.currentTimeMillis();
        int anio = (anioParam != null && anioParam > 2000) ? anioParam : LocalDate.now().getYear();
        String origen = (origenParam != null && !origenParam.isBlank()) ? origenParam.trim().toUpperCase() : "INT_CERO_MANUAL";
        String userEfectivo = (usuario != null && !usuario.isBlank()) ? usuario.trim() : "ADMIN";

        ResumenRefrescoPrestacionesDTO resumen = new ResumenRefrescoPrestacionesDTO();
        resumen.setDryRun(false);
        resumen.setOrigen(origen);
        resumen.setAnioProcesado(anio);
        resumen.setFechaHora(LocalDateTime.now().toString());

        if (gestionJdbcTemplate == null) {
            resumen.setExito(false);
            resumen.setMensaje("Conexión a base de datos Gestión no disponible.");
            return resumen;
        }
        if (debitosJdbcTemplate == null) {
            resumen.setExito(false);
            resumen.setMensaje("Conexión a base de datos local Débitos no disponible.");
            return resumen;
        }

        try {
            Date inicio = Date.valueOf(LocalDate.of(anio, 1, 1));
            Date fin = Date.valueOf(LocalDate.of(anio, 12, 31));

            // 1. Seleccionar filas de Internados en $0 sin NC/ND, sin forzar_valores y no manuales
            List<Map<String, Object>> filasCero = debitosJdbcTemplate.queryForList("""
                SELECT
                    al.id,
                    al.idregistro,
                    al.idcabecera,
                    UPPER(TRIM(c.tipo)) AS tipo,
                    UPPER(TRIM(c.letra)) AS letra,
                    c.ptovta,
                    c.numero,
                    COALESCE(al.especialista, 0) AS especialista,
                    COALESCE(al.ayudantes, 0) AS ayudantes,
                    COALESCE(al.anestesista, 0) AS anestesista,
                    COALESCE(al.gastos, 0) AS gastos,
                    COALESCE(al.iva, 0) AS iva,
                    COALESCE(al.total_neto, 0) AS total_neto,
                    COALESCE(al.total, 0) AS total
                FROM amb_liquidado al
                JOIN cabecera c ON c.id = al.idcabecera
                WHERE al.tiporegistro = 'Internados'
                  AND al.idcabecera IS NOT NULL
                  AND al.idregistro IS NOT NULL
                  AND COALESCE(al.total, 0) = 0
                  AND c.fecha >= ? AND c.fecha <= ?
                  AND UPPER(TRIM(c.tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                  AND c.letra IS NOT NULL AND c.ptovta IS NOT NULL AND c.numero IS NOT NULL
                  AND NULLIF(TRIM(COALESCE(al.forzar_valores, '')), '') IS NULL
                  AND NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                  AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                  AND NOT EXISTS (SELECT 1 FROM amb_liquidado_manual alm WHERE alm.id_amb_liquidado = al.id)
            """, inicio, fin);

            if (filasCero == null || filasCero.isEmpty()) {
                resumen.setExito(true);
                resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
                resumen.setMensaje("No se encontraron prestaciones de Internados en $0,00 elegibles para refresco en " + anio + ".");
                return resumen;
            }

            Set<Long> facturasEvaluadas = new HashSet<>();
            Set<Integer> idsRegistroSet = new LinkedHashSet<>();
            for (Map<String, Object> f : filasCero) {
                Long idCab = parseLong(f.get("idcabecera"));
                Integer idReg = parseEntero(f.get("idregistro"));
                if (idCab != null) facturasEvaluadas.add(idCab);
                if (idReg != null) idsRegistroSet.add(idReg);
            }

            // 2. Consultar en lotes en gestión.cob_detaliq_i los importes valorizados (> 0) con factura coincidente
            Map<String, BigDecimal[]> importesGestion = new HashMap<>();
            List<Integer> idsLista = new ArrayList<>(idsRegistroSet);
            int chunkSize = 1000;
            String sqlGestion = """
                SELECT
                    cdi.idregistro,
                    UPPER(TRIM(cl.tipo_doc)) AS tipo,
                    UPPER(TRIM(cl.letra)) AS letra,
                    TRIM(cl.num4) AS num4,
                    TRIM(cl.num8) AS num8,
                    COALESCE(cdi.especialista, 0) AS especialista,
                    COALESCE(cdi.ayudante, 0) AS ayudantes,
                    COALESCE(cdi.anestesista, 0) AS anestesista,
                    COALESCE(cdi.gastos, 0) AS gastos,
                    COALESCE(cdi.iva, 0) AS iva
                FROM cob_detaliq_i cdi
                JOIN cob_liquidaciones cl ON cl.idliquidacion = cdi.idliquidacion
                WHERE cdi.idregistro IN (:ids)
                  AND cl.tipo_doc IS NOT NULL AND TRIM(cl.tipo_doc) <> ''
                  AND cl.letra IS NOT NULL AND TRIM(cl.letra) <> ''
                  AND cl.num4 IS NOT NULL AND TRIM(cl.num4) <> ''
                  AND cl.num8 IS NOT NULL AND TRIM(cl.num8) <> ''
                  AND (COALESCE(cdi.especialista, 0) + COALESCE(cdi.ayudante, 0)
                       + COALESCE(cdi.anestesista, 0) + COALESCE(cdi.gastos, 0) + COALESCE(cdi.iva, 0)) > 0
            """;

            for (int i = 0; i < idsLista.size(); i += chunkSize) {
                List<Integer> chunk = idsLista.subList(i, Math.min(i + chunkSize, idsLista.size()));
                List<Map<String, Object>> filasG = gestionJdbcTemplate.queryForList(
                        sqlGestion, new MapSqlParameterSource("ids", chunk));
                if (filasG == null) continue;
                for (Map<String, Object> g : filasG) {
                    Integer idReg = parseEntero(g.get("idregistro"));
                    String tipo = trimOrNull(g.get("tipo"));
                    String letra = trimOrNull(g.get("letra"));
                    Integer pv = parseEntero(g.get("num4"));
                    Integer num = parseEntero(g.get("num8"));
                    if (idReg == null || tipo == null || letra == null || pv == null || num == null) continue;

                    BigDecimal esp = escala2(toBigDecimal(g.get("especialista")));
                    BigDecimal ayu = escala2(toBigDecimal(g.get("ayudantes")));
                    BigDecimal ane = escala2(toBigDecimal(g.get("anestesista")));
                    BigDecimal gas = escala2(toBigDecimal(g.get("gastos")));
                    BigDecimal iva = escala2(toBigDecimal(g.get("iva")));
                    BigDecimal neto = escala2(esp.add(ayu).add(ane).add(gas));
                    BigDecimal tot = escala2(neto.add(iva));
                    if (tot.compareTo(BigDecimal.ZERO) <= 0) continue;

                    String clave = idReg + "|" + armarClave(tipo, letra, pv, num);
                    importesGestion.put(clave, new BigDecimal[] { esp, ayu, ane, gas, iva, neto, tot });
                }
            }

            // 3. Preparar lote de actualización monetaria (sin tocar codigo ni descripcion)
            List<Object[]> batchUpdate = new ArrayList<>();
            List<Object[]> detallesAuditoria = new ArrayList<>();
            Set<Long> facturasActualizadas = new HashSet<>();
            BigDecimal totalDespues = BigDecimal.ZERO;

            for (Map<String, Object> loc : filasCero) {
                Integer idPrest = parseEntero(loc.get("id"));
                Integer idReg = parseEntero(loc.get("idregistro"));
                Long idCab = parseLong(loc.get("idcabecera"));
                String tipo = trimOrNull(loc.get("tipo"));
                String letra = trimOrNull(loc.get("letra"));
                Integer pv = parseEntero(loc.get("ptovta"));
                Integer num = parseEntero(loc.get("numero"));
                if (idPrest == null || idReg == null || tipo == null || letra == null || pv == null || num == null) {
                    continue;
                }

                BigDecimal[] imp = importesGestion.get(idReg + "|" + armarClave(tipo, letra, pv, num));
                if (imp == null) continue;

                BigDecimal espPrev = escala2(toBigDecimal(loc.get("especialista")));
                BigDecimal ayuPrev = escala2(toBigDecimal(loc.get("ayudantes")));
                BigDecimal anePrev = escala2(toBigDecimal(loc.get("anestesista")));
                BigDecimal gasPrev = escala2(toBigDecimal(loc.get("gastos")));
                BigDecimal ivaPrev = escala2(toBigDecimal(loc.get("iva")));
                BigDecimal netoPrev = escala2(toBigDecimal(loc.get("total_neto")));
                BigDecimal totPrev = escala2(toBigDecimal(loc.get("total")));

                batchUpdate.add(new Object[] { imp[0], imp[1], imp[2], imp[3], imp[4], imp[5], imp[6], idPrest });
                if (idCab != null) facturasActualizadas.add(idCab);
                totalDespues = totalDespues.add(imp[6]);

                if (espPrev.compareTo(imp[0]) != 0) detallesAuditoria.add(new Object[] { idPrest, idReg, "ESPECIALISTA", espPrev.toPlainString(), imp[0].toPlainString(), "APLICADA" });
                if (ayuPrev.compareTo(imp[1]) != 0) detallesAuditoria.add(new Object[] { idPrest, idReg, "AYUDANTES", ayuPrev.toPlainString(), imp[1].toPlainString(), "APLICADA" });
                if (anePrev.compareTo(imp[2]) != 0) detallesAuditoria.add(new Object[] { idPrest, idReg, "ANESTESISTA", anePrev.toPlainString(), imp[2].toPlainString(), "APLICADA" });
                if (gasPrev.compareTo(imp[3]) != 0) detallesAuditoria.add(new Object[] { idPrest, idReg, "GASTOS", gasPrev.toPlainString(), imp[3].toPlainString(), "APLICADA" });
                if (ivaPrev.compareTo(imp[4]) != 0) detallesAuditoria.add(new Object[] { idPrest, idReg, "IVA", ivaPrev.toPlainString(), imp[4].toPlainString(), "APLICADA" });
                if (netoPrev.compareTo(imp[5]) != 0) detallesAuditoria.add(new Object[] { idPrest, idReg, "TOTAL_NETO", netoPrev.toPlainString(), imp[5].toPlainString(), "APLICADA" });
                if (totPrev.compareTo(imp[6]) != 0) detallesAuditoria.add(new Object[] { idPrest, idReg, "TOTAL", totPrev.toPlainString(), imp[6].toPlainString(), "APLICADA" });
            }

            Long[] idModHolder = new Long[] { null };
            if (!batchUpdate.isEmpty()) {
                String sqlUpdateMonetario = """
                    UPDATE amb_liquidado al
                    SET especialista = ?,
                        ayudantes    = ?,
                        anestesista  = ?,
                        gastos       = ?,
                        iva          = ?,
                        total_neto   = ?,
                        total        = ?
                    WHERE al.id = ?
                      AND COALESCE(al.total, 0) = 0
                      AND NULLIF(TRIM(COALESCE(al.forzar_valores, '')), '') IS NULL
                      AND NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                      AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                """;
                String obsAuditoria = String.format(
                        "Refresco monetario de Internados en $0 (%d) — %d filas en %d factura(s), preservando códigos internos.",
                        anio, batchUpdate.size(), facturasActualizadas.size());

                Runnable trabajo = () -> {
                    for (int i = 0; i < batchUpdate.size(); i += chunkSize) {
                        debitosJdbcTemplate.batchUpdate(
                                sqlUpdateMonetario,
                                batchUpdate.subList(i, Math.min(i + chunkSize, batchUpdate.size())));
                    }
                    try {
                        Long idMod = debitosJdbcTemplate.queryForObject("""
                            INSERT INTO amb_liq_modificaciones
                            (origen, usuario, idcabecera, anio_procesado, cantidad_prestaciones, cantidad_cambios, cantidad_bloqueadas, observaciones)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                            RETURNING id
                        """, Long.class, origen, userEfectivo, null, anio, batchUpdate.size(), detallesAuditoria.size(), 0, obsAuditoria);
                        idModHolder[0] = idMod;

                        if (idMod != null && !detallesAuditoria.isEmpty()) {
                            List<Object[]> batchDet = new ArrayList<>(detallesAuditoria.size());
                            for (Object[] d : detallesAuditoria) {
                                batchDet.add(new Object[] { idMod, d[0], d[1], d[2], d[3], d[4], d[5] });
                            }
                            for (int i = 0; i < batchDet.size(); i += chunkSize) {
                                debitosJdbcTemplate.batchUpdate("""
                                    INSERT INTO amb_liq_modificaciones_detalle
                                    (id_modificacion, id_prestacion, idregistro, tipo_modificacion, valor_previo, valor_nuevo, estado)
                                    VALUES (?, ?, ?, ?, ?, ?, ?)
                                """, batchDet.subList(i, Math.min(i + chunkSize, batchDet.size())));
                            }
                        }
                    } catch (Exception exAud) {
                        log.warn("Aviso al registrar auditoría de refresco de Internados en $0: {}", exAud.getMessage());
                    }
                };

                if (transactionManager != null) {
                    TransactionTemplate txTemplate = new TransactionTemplate(transactionManager);
                    txTemplate.executeWithoutResult(status -> trabajo.run());
                } else {
                    trabajo.run();
                }
            }

            resumen.setExito(true);
            resumen.setIdModificacion(idModHolder[0]);
            resumen.setFacturasEvaluadas(facturasEvaluadas.size());
            resumen.setPrestacionesEvaluadas(filasCero.size());
            resumen.setPrestacionesActualizadas(batchUpdate.size());
            resumen.setCamposActualizados(detallesAuditoria.size());
            resumen.setTotalAntes(BigDecimal.ZERO);
            resumen.setTotalDespues(escala2(totalDespues));
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
            resumen.setMensaje(batchUpdate.isEmpty()
                    ? String.format("Se evaluaron %d prestaciones de Internados en $0 (%d facturas) de %d sin importes nuevos valorizados en Gestión.",
                        filasCero.size(), facturasEvaluadas.size(), anio)
                    : String.format("Refresco de Internados en $0 (%d) completado: %d prestación(es) valorizadas en %d factura(s) manteniendo códigos internos.",
                        anio, batchUpdate.size(), facturasActualizadas.size()));

            log.info("[RefrescoInternadosCero] {} ({} ms)", resumen.getMensaje(), resumen.getDuracionMs());
        } catch (Exception e) {
            log.error("Error al refrescar importes de Internados en $0 para año {}: {}", anio, e.getMessage(), e);
            resumen.setExito(false);
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
            resumen.setMensaje("Error al refrescar importes de Internados en $0: " + e.getMessage());
        }

        return resumen;
    }

    /**
     * Compara las prestaciones de una factura específica en Débitos contra sus valores vigentes en Gestión.
     * En modo dryRun=true solo devuelve el detalle calculado sin modificar la base de datos.
     * En modo dryRun=false aplica las actualizaciones seguras (excluyendo filas con NC/ND, manuales o forzadas)
     * y registra la trazabilidad completa en amb_liq_modificaciones y amb_liq_modificaciones_detalle.
     */
    public ResumenRefrescoPrestacionesDTO refrescarFacturaDesdeGestion(Long idCabecera, String usuario, boolean dryRun) {
        long inicioMs = System.currentTimeMillis();
        ResumenRefrescoPrestacionesDTO resumen = new ResumenRefrescoPrestacionesDTO();
        resumen.setDryRun(dryRun);
        resumen.setOrigen("FACTURA_MANUAL");
        resumen.setIdCabecera(idCabecera);
        resumen.setFechaHora(LocalDateTime.now().toString());

        if (idCabecera == null || idCabecera <= 0) {
            throw new IllegalArgumentException("El identificador de cabecera de factura es obligatorio.");
        }
        if (gestionJdbcTemplate == null) {
            resumen.setExito(false);
            resumen.setMensaje("Conexión a base de datos Gestión no disponible.");
            return resumen;
        }

        FacturaRefrescoTarget target = cargarObjetivoFactura(idCabecera);
        if (target == null) {
            throw new IllegalArgumentException("No se encontró una factura válida en cabecera con id=" + idCabecera + ".");
        }
        resumen.setComprobante(target.comprobante());

        try {
            int huerfanasRecon = 0;
            if (!dryRun) {
                huerfanasRecon = reconciliarHuerfanasParaFactura(target);
            }
            resumen.setHuerfanasReconciliadas(huerfanasRecon);

            List<CambioPrestacionEvaluado> evaluados = new ArrayList<>();
            BigDecimal[] totales = new BigDecimal[] { BigDecimal.ZERO, BigDecimal.ZERO };
            int prestEvaluadas = evaluarCambiosFactura(target, evaluados, totales, false);

            resumen.setFacturasEvaluadas(1);
            resumen.setPrestacionesEvaluadas(prestEvaluadas);
            resumen.setTotalAntes(escala2(totales[0]));
            resumen.setTotalDespues(escala2(totales[1]));

            int actualizables = 0;
            int camposActualizables = 0;
            int bloqueadas = 0;
            List<ModificacionDetalleDTO> detallesDto = new ArrayList<>();

            for (CambioPrestacionEvaluado c : evaluados) {
                if (c.tieneNcNd()) {
                    bloqueadas++;
                } else {
                    actualizables++;
                    camposActualizables += c.campos().size();
                }
                String estadoDet = c.tieneNcNd() ? "BLOQUEADA_NC_ND" : (dryRun ? "ACTUALIZABLE" : "APLICADA");
                for (CampoCambio campo : c.campos()) {
                    ModificacionDetalleDTO dto = new ModificacionDetalleDTO();
                    dto.setIdPrestacion(c.idPrestacion());
                    dto.setIdregistro(c.idRegistro());
                    dto.setCodigo(c.codigoNuevo());
                    dto.setDescripcion(c.descripcionNueva());
                    dto.setPaciente(c.paciente());
                    dto.setFechaPrestacion(c.fechaPrestacion());
                    dto.setComprobante(c.comprobante());
                    dto.setTipoModificacion(campo.tipo());
                    dto.setValorPrevio(campo.valorPrevio());
                    dto.setValorNuevo(campo.valorNuevo());
                    dto.setEstado(estadoDet);
                    detallesDto.add(dto);
                }
            }

            resumen.setPrestacionesActualizadas(actualizables);
            resumen.setCamposActualizados(camposActualizables);
            resumen.setPrestacionesBloqueadasNcNd(bloqueadas);
            resumen.setTotalDetallesDetectados(detallesDto.size());
            resumen.setDetalles(detallesDto);

            if (!dryRun) {
                String obs = String.format(
                    "Refresco puntual desde Gestión para %s. Actualizadas: %d (%d campos). Bloqueadas NC/ND: %d. Huérfanas reconciliadas: %d.",
                    target.comprobante(), actualizables, camposActualizables, bloqueadas, huerfanasRecon
                );
                PersistenciaModificacionResult resPers = persistirModificacionesYActualizar(
                    evaluados, "FACTURA_MANUAL", usuario, target.idCabecera(), null, obs, false
                );
                resumen.setIdModificacion(resPers.idModificacion());
                resumen.setAlertasNuevasRegistradas(resPers.alertasNuevasRegistradas());
                for (ModificacionDetalleDTO d : detallesDto) {
                    d.setIdModificacion(resPers.idModificacion());
                }
            }

            resumen.setExito(true);
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);

            if (actualizables == 0 && bloqueadas == 0 && huerfanasRecon == 0) {
                resumen.setMensaje("La factura " + target.comprobante() + " ya se encuentra actualizada respecto a Gestión.");
            } else if (dryRun) {
                resumen.setMensaje(String.format(
                    "Simulación para %s: %d prestación(es) a actualizar (%d campos), %d bloqueada(s) por NC/ND.",
                    target.comprobante(), actualizables, camposActualizables, bloqueadas
                ));
            } else {
                resumen.setMensaje(String.format(
                    "Refresco completado para %s: %d prestación(es) actualizada(s) (%d campos), %d bloqueada(s) por NC/ND.",
                    target.comprobante(), actualizables, camposActualizables, bloqueadas
                ));
            }

        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error al refrescar factura id={} desde Gestión: {}", idCabecera, e.getMessage(), e);
            resumen.setExito(false);
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
            resumen.setMensaje("Error al refrescar factura desde Gestión: " + e.getMessage());
        }

        return resumen;
    }

    /**
     * Detecta y actualiza cambios de prestaciones existentes contra Gestión para un año dado.
     * Usado por la sincronización automática nocturna y el refresco rápido post-sync:
     * evalúa facturas en ventana reciente o con desfase de Total y bloquea filas con NC/ND.
     */
    public ResumenRefrescoPrestacionesDTO refrescarCambiosDesdeGestion(String usuario, Integer anioParam, String origenParam) {
        return refrescarCambiosDesdeGestion(usuario, anioParam, null, origenParam, false, false, true);
    }

    /**
     * Detecta y (si {@code dryRun = false}) actualiza prestaciones existentes contra Gestión para el año y mes
     * indicados, evaluando también código y coseguro sin limitarse a la ventana de 90 días cuando
     * {@code soloVentanaODesfase = false}. Respeta siempre prestaciones manuales, con {@code forzar_valores} y
     * facturas anteriores de prestaciones refacturadas en múltiples comprobantes. Cuando {@code permitirConNcNd = true},
     * actualiza los campos de {@code amb_liquidado} en filas con NC/ND preservando intacto lo cargado en
     * {@code notadecredito} y {@code notadedebito}.
     */
    public ResumenRefrescoPrestacionesDTO refrescarCambiosDesdeGestion(
            String usuario,
            Integer anioParam,
            Integer mesParam,
            String origenParam,
            boolean dryRun,
            boolean permitirConNcNd,
            boolean soloVentanaODesfase) {
        long inicioMs = System.currentTimeMillis();
        int anio = (anioParam != null && anioParam > 2000) ? anioParam : LocalDate.now().getYear();
        if (mesParam != null && (mesParam < 1 || mesParam > 12)) {
            throw new IllegalArgumentException("El parámetro mes debe estar entre 1 y 12.");
        }
        String origen = (origenParam != null && !origenParam.isBlank()) ? origenParam.trim() : "SYNC_MANUAL";
        String userEfectivo = (usuario != null && !usuario.isBlank()) ? usuario.trim() : "ADMIN";

        ResumenRefrescoPrestacionesDTO resumen = new ResumenRefrescoPrestacionesDTO();
        resumen.setDryRun(dryRun);
        resumen.setOrigen(origen);
        resumen.setAnioProcesado(anio);
        resumen.setMesProcesado(mesParam);
        resumen.setFechaHora(LocalDateTime.now().toString());

        if (gestionJdbcTemplate == null) {
            resumen.setExito(false);
            resumen.setMensaje("Conexión a base de datos Gestión no disponible.");
            return resumen;
        }

        try {
            List<FacturaConLiqs> candidatas = detectarFacturasCandidatasRefresco(anio, mesParam, soloVentanaODesfase);
            resumen.setFacturasEvaluadas(candidatas.size());

            String periodoLabel = (mesParam != null) ? String.format("%02d/%d", mesParam, anio) : String.valueOf(anio);
            if (candidatas.isEmpty()) {
                resumen.setExito(true);
                resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
                resumen.setMensaje("No se detectaron facturas candidatas a refrescar para el período " + periodoLabel + ".");
                return resumen;
            }

            List<CambioPrestacionEvaluado> todosCambios = new ArrayList<>();
            BigDecimal totalAntesAcum = BigDecimal.ZERO;
            BigDecimal totalDespuesAcum = BigDecimal.ZERO;
            int totalPrestEvaluadas = 0;

            int batchFacturasSize = 40;
            for (int i = 0; i < candidatas.size(); i += batchFacturasSize) {
                List<FacturaConLiqs> lote = candidatas.subList(i, Math.min(i + batchFacturasSize, candidatas.size()));
                BigDecimal[] totalesLote = new BigDecimal[] { BigDecimal.ZERO, BigDecimal.ZERO };
                totalPrestEvaluadas += evaluarCambiosEnLote(lote, todosCambios, totalesLote, permitirConNcNd);
                totalAntesAcum = totalAntesAcum.add(totalesLote[0]);
                totalDespuesAcum = totalDespuesAcum.add(totalesLote[1]);
            }

            int actualizablesSinNc = 0;
            int actualizablesConNc = 0;
            int camposActualizables = 0;
            int bloqueadas = 0;
            int totalDetallesDetectados = 0;

            for (CambioPrestacionEvaluado c : todosCambios) {
                totalDetallesDetectados += c.campos().size();
                if (c.tieneNcNd()) {
                    if (permitirConNcNd) {
                        actualizablesConNc++;
                        camposActualizables += c.campos().size();
                    } else {
                        bloqueadas++;
                    }
                } else {
                    actualizablesSinNc++;
                    camposActualizables += c.campos().size();
                }
            }

            int totalActualizables = actualizablesSinNc + actualizablesConNc;
            resumen.setPrestacionesEvaluadas(totalPrestEvaluadas);
            resumen.setPrestacionesActualizadas(totalActualizables);
            resumen.setPrestacionesConNcNdActualizadas(actualizablesConNc);
            resumen.setCamposActualizados(camposActualizables);
            resumen.setPrestacionesBloqueadasNcNd(bloqueadas);
            resumen.setTotalDetallesDetectados(totalDetallesDetectados);
            resumen.setTotalAntes(escala2(totalAntesAcum));
            resumen.setTotalDespues(escala2(totalDespuesAcum));

            if (dryRun) {
                List<ModificacionDetalleDTO> detallesPreview = new ArrayList<>();
                boolean truncados = false;
                for (CambioPrestacionEvaluado c : todosCambios) {
                    String estadoDet = c.tieneNcNd()
                            ? (permitirConNcNd ? "ACTUALIZABLE_CON_NC_ND" : "BLOQUEADA_NC_ND")
                            : "ACTUALIZABLE";
                    for (CampoCambio campo : c.campos()) {
                        if (detallesPreview.size() >= MAX_DETALLES_PREVIEW) {
                            truncados = true;
                            break;
                        }
                        ModificacionDetalleDTO dto = new ModificacionDetalleDTO();
                        dto.setIdPrestacion(c.idPrestacion());
                        dto.setIdregistro(c.idRegistro());
                        dto.setCodigo(c.codigoNuevo());
                        dto.setDescripcion(c.descripcionNueva());
                        dto.setPaciente(c.paciente());
                        dto.setFechaPrestacion(c.fechaPrestacion());
                        dto.setComprobante(c.comprobante());
                        dto.setTipoModificacion(campo.tipo());
                        dto.setValorPrevio(campo.valorPrevio());
                        dto.setValorNuevo(campo.valorNuevo());
                        dto.setEstado(estadoDet);
                        detallesPreview.add(dto);
                    }
                    if (truncados) break;
                }
                resumen.setDetallesTruncados(truncados);
                resumen.setDetalles(detallesPreview);
            } else {
                String obs = String.format(
                    "Refresco (%s) período %s. Facturas evaluadas: %d. Actualizadas: %d (%d con NC/ND preservada, %d campos). Bloqueadas NC/ND: %d.",
                    origen, periodoLabel, candidatas.size(), totalActualizables, actualizablesConNc, camposActualizables, bloqueadas
                );
                PersistenciaModificacionResult resPers = persistirModificacionesYActualizar(
                    todosCambios, origen, userEfectivo, null, anio, obs, permitirConNcNd
                );
                resumen.setIdModificacion(resPers.idModificacion());
                resumen.setAlertasNuevasRegistradas(resPers.alertasNuevasRegistradas());
            }

            resumen.setExito(true);
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);

            if (totalActualizables == 0 && bloqueadas == 0) {
                resumen.setMensaje(String.format(
                    "Control de cambios completado (%d facturas evaluadas en %s): todas las prestaciones están al día con Gestión.",
                    candidatas.size(), periodoLabel
                ));
            } else if (dryRun) {
                resumen.setMensaje(String.format(
                    "Simulación %s (%d facturas evaluadas): %d prestación(es) a actualizar (%d campos; %d con NC/ND preservada).",
                    periodoLabel, candidatas.size(), totalActualizables, camposActualizables, actualizablesConNc
                ));
            } else if (permitirConNcNd) {
                resumen.setMensaje(String.format(
                    "Actualización %s completada (%d facturas evaluadas): %d prestación(es) actualizada(s) (%d campos; %d con NC/ND preservada).",
                    periodoLabel, candidatas.size(), totalActualizables, camposActualizables, actualizablesConNc
                ));
            } else {
                resumen.setMensaje(String.format(
                    "Control de cambios completado (%d facturas evaluadas): %d prestación(es) actualizada(s) (%d campos), %d bloqueada(s) por NC/ND.",
                    candidatas.size(), totalActualizables, camposActualizables, bloqueadas
                ));
            }

            log.info("Refresco de prestaciones desde Gestión ({}, período {}, dryRun={}): {}",
                    origen, periodoLabel, dryRun, resumen.getMensaje());

        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error durante refresco de cambios desde Gestión para año {}: {}", anio, e.getMessage(), e);
            resumen.setExito(false);
            resumen.setDuracionMs(System.currentTimeMillis() - inicioMs);
            resumen.setMensaje("Error al detectar/actualizar cambios desde Gestión: " + e.getMessage());
        }

        return resumen;
    }

    /**
     * Consulta el historial de corridas de modificación sobre amb_liquidado.
     */
    public List<ModificacionLoteDTO> obtenerHistorialModificaciones(
            LocalDate fechaDesde, LocalDate fechaHasta, String origen, Long idCabecera, boolean soloConAlertas, int limiteParam) {
        int limite = (limiteParam > 0 && limiteParam <= 500) ? limiteParam : 100;
        StringBuilder sql = new StringBuilder("""
            SELECT
                m.id,
                m.fecha_hora,
                m.origen,
                m.usuario,
                m.idcabecera,
                COALESCE(
                    c.comprobante,
                    CASE WHEN c.id IS NOT NULL THEN
                        UPPER(TRIM(c.tipo)) || ' ' || UPPER(TRIM(c.letra)) || LPAD(c.ptovta::text, 4, '0') || '-' || LPAD(c.numero::text, 8, '0')
                    ELSE NULL END
                ) AS comprobante,
                m.anio_procesado,
                m.cantidad_prestaciones,
                m.cantidad_cambios,
                m.cantidad_bloqueadas,
                m.observaciones
            FROM amb_liq_modificaciones m
            LEFT JOIN cabecera c ON c.id = m.idcabecera
            WHERE 1=1
        """);

        List<Object> params = new ArrayList<>();
        if (fechaDesde != null) {
            sql.append(" AND m.fecha_hora >= ? ");
            params.add(Timestamp.valueOf(fechaDesde.atStartOfDay()));
        }
        if (fechaHasta != null) {
            sql.append(" AND m.fecha_hora < ? ");
            params.add(Timestamp.valueOf(fechaHasta.plusDays(1).atStartOfDay()));
        }
        if (origen != null && !origen.isBlank() && !"TODOS".equalsIgnoreCase(origen.trim())) {
            sql.append(" AND UPPER(TRIM(m.origen)) = ? ");
            params.add(origen.trim().toUpperCase());
        }
        if (idCabecera != null && idCabecera > 0) {
            sql.append("""
                 AND (
                    m.idcabecera = ?
                    OR EXISTS (
                        SELECT 1
                        FROM amb_liq_modificaciones_detalle d
                        JOIN amb_liquidado al ON al.id = d.id_prestacion
                        WHERE d.id_modificacion = m.id
                          AND al.idcabecera = ?
                    )
                 )
            """);
            params.add(idCabecera);
            params.add(idCabecera);
        }
        if (soloConAlertas) {
            sql.append(" AND COALESCE(m.cantidad_bloqueadas, 0) > 0 ");
        }

        sql.append(" ORDER BY m.fecha_hora DESC, m.id DESC LIMIT ? ");
        params.add(limite);

        List<Map<String, Object>> filas = debitosJdbcTemplate.queryForList(sql.toString(), params.toArray());
        List<ModificacionLoteDTO> resultado = new ArrayList<>();
        if (filas == null) return resultado;

        for (Map<String, Object> f : filas) {
            ModificacionLoteDTO dto = new ModificacionLoteDTO();
            dto.setId(parseLong(f.get("id")));
            Timestamp ts = (Timestamp) f.get("fecha_hora");
            dto.setFechaHora(ts != null ? ts.toLocalDateTime() : null);
            dto.setOrigen(trimOrNull(f.get("origen")));
            dto.setUsuario(trimOrNull(f.get("usuario")));
            dto.setIdCabecera(parseLong(f.get("idcabecera")));
            dto.setComprobante(trimOrNull(f.get("comprobante")));
            dto.setAnioProcesado(parseEntero(f.get("anio_procesado")));
            Integer cantPrest = parseEntero(f.get("cantidad_prestaciones"));
            Integer cantCamb = parseEntero(f.get("cantidad_cambios"));
            Integer cantBloq = parseEntero(f.get("cantidad_bloqueadas"));
            dto.setCantidadPrestaciones(cantPrest != null ? cantPrest : 0);
            dto.setCantidadCambios(cantCamb != null ? cantCamb : 0);
            dto.setCantidadBloqueadas(cantBloq != null ? cantBloq : 0);
            dto.setObservaciones(trimOrNull(f.get("observaciones")));
            resultado.add(dto);
        }
        return resultado;
    }

    /**
     * Consulta el detalle campo por campo de una ejecución de modificación sobre amb_liquidado.
     */
    public List<ModificacionDetalleDTO> obtenerDetalleModificacion(Long idModificacion, String estado, String tipoModificacion, Long idCabeceraFiltro) {
        if (idModificacion == null || idModificacion <= 0) {
            throw new IllegalArgumentException("El identificador de modificación es obligatorio.");
        }

        StringBuilder sql = new StringBuilder("""
            SELECT
                d.id,
                d.id_modificacion,
                d.id_prestacion,
                COALESCE(d.idregistro, al.idregistro) AS idregistro,
                NULLIF(TRIM(al.codigo), '') AS codigo,
                NULLIF(TRIM(al.descripcion), '') AS descripcion,
                al.paciente,
                al.fecha AS fecha_prestacion,
                COALESCE(
                    c.comprobante,
                    CASE WHEN c.id IS NOT NULL THEN
                        UPPER(TRIM(c.tipo)) || ' ' || UPPER(TRIM(c.letra)) || LPAD(c.ptovta::text, 4, '0') || '-' || LPAD(c.numero::text, 8, '0')
                    ELSE NULL END
                ) AS comprobante,
                d.tipo_modificacion,
                d.valor_previo,
                d.valor_nuevo,
                COALESCE(d.estado, 'APLICADA') AS estado
            FROM amb_liq_modificaciones_detalle d
            LEFT JOIN amb_liquidado al ON al.id = d.id_prestacion
            LEFT JOIN cabecera c ON c.id = al.idcabecera
            WHERE d.id_modificacion = ?
        """);

        List<Object> params = new ArrayList<>();
        params.add(idModificacion);

        if (estado != null && !estado.isBlank() && !"TODOS".equalsIgnoreCase(estado.trim())) {
            sql.append(" AND UPPER(TRIM(COALESCE(d.estado, 'APLICADA'))) = ? ");
            params.add(estado.trim().toUpperCase());
        }
        if (tipoModificacion != null && !tipoModificacion.isBlank() && !"TODOS".equalsIgnoreCase(tipoModificacion.trim())) {
            sql.append(" AND UPPER(TRIM(d.tipo_modificacion)) = ? ");
            params.add(tipoModificacion.trim().toUpperCase());
        }
        if (idCabeceraFiltro != null && idCabeceraFiltro > 0) {
            sql.append(" AND al.idcabecera = ? ");
            params.add(idCabeceraFiltro);
        }

        sql.append(" ORDER BY CASE WHEN COALESCE(d.estado, 'APLICADA') = 'BLOQUEADA_NC_ND' THEN 0 ELSE 1 END, COALESCE(d.idregistro, al.idregistro), d.tipo_modificacion ");

        List<Map<String, Object>> filas = debitosJdbcTemplate.queryForList(sql.toString(), params.toArray());
        List<ModificacionDetalleDTO> resultado = new ArrayList<>();
        if (filas == null) return resultado;

        for (Map<String, Object> f : filas) {
            ModificacionDetalleDTO dto = new ModificacionDetalleDTO();
            dto.setId(parseLong(f.get("id")));
            dto.setIdModificacion(parseLong(f.get("id_modificacion")));
            dto.setIdPrestacion(parseEntero(f.get("id_prestacion")));
            dto.setIdregistro(parseEntero(f.get("idregistro")));
            dto.setCodigo(trimOrNull(f.get("codigo")));
            dto.setDescripcion(trimOrNull(f.get("descripcion")));
            dto.setPaciente(trimOrNull(f.get("paciente")));
            Date fp = toDate(f.get("fecha_prestacion"));
            dto.setFechaPrestacion(fp != null ? fp.toLocalDate() : null);
            dto.setComprobante(trimOrNull(f.get("comprobante")));
            dto.setTipoModificacion(trimOrNull(f.get("tipo_modificacion")));
            dto.setValorPrevio(trimOrNull(f.get("valor_previo")));
            dto.setValorNuevo(trimOrNull(f.get("valor_nuevo")));
            dto.setEstado(trimOrNull(f.get("estado")));
            resultado.add(dto);
        }
        return resultado;
    }

    private FacturaRefrescoTarget cargarObjetivoFactura(Long idCabecera) {
        List<Map<String, Object>> filas = debitosJdbcTemplate.queryForList("""
            SELECT id, UPPER(TRIM(tipo)) AS tipo, UPPER(TRIM(letra)) AS letra, ptovta, numero, comprobante, tiporegistro
            FROM cabecera
            WHERE id = ?
        """, idCabecera);
        if (filas == null || filas.isEmpty()) {
            return null;
        }
        Map<String, Object> r = filas.get(0);
        String tipo = trimOrNull(r.get("tipo"));
        String letra = trimOrNull(r.get("letra"));
        Integer ptovta = parseEntero(r.get("ptovta"));
        Integer numero = parseEntero(r.get("numero"));
        if (tipo == null || !TIPOS_FACTURA_VALIDOS.contains(tipo.toUpperCase())
                || letra == null || ptovta == null || numero == null) {
            return null;
        }
        String comp = trimOrNull(r.get("comprobante"));
        if (comp == null) {
            comp = formatearComprobante(tipo, letra, ptovta, numero);
        }
        return new FacturaRefrescoTarget(idCabecera, tipo, letra, ptovta, numero, comp, trimOrNull(r.get("tiporegistro")));
    }

    private List<FacturaConLiqs> detectarFacturasCandidatasRefresco(int anio, Integer mesParam, boolean soloVentanaODesfase) {
        List<FacturaConLiqs> candidatas = new ArrayList<>();

        // 1. Una sola lectura de cob_liquidaciones en Gestión (cubre facturas del año y liquidaciones de cierre previo)
        Map<String, List<LiqGestionMeta>> liqsPorFactura = new HashMap<>();
        try {
            Date desdeGestion = Date.valueOf(LocalDate.of(anio - 1, 11, 1));
            Date hastaGestion = Date.valueOf(LocalDate.of(anio + 1, 3, 31));
            MapSqlParameterSource paramsLiq = new MapSqlParameterSource()
                    .addValue("desde", desdeGestion)
                    .addValue("hasta", hastaGestion);

            List<Map<String, Object>> filasLiq = gestionJdbcTemplate.queryForList("""
                SELECT idliquidacion,
                       UPPER(TRIM(tipo_doc)) AS tipo,
                       UPPER(TRIM(letra)) AS letra,
                       TRIM(num4) AS num4,
                       TRIM(num8) AS num8,
                       UPPER(TRIM(COALESCE(ambint, ''))) AS ambint,
                       fecha,
                       COALESCE(neto, 0) AS neto
                FROM cob_liquidaciones
                WHERE fecha >= :desde AND fecha <= :hasta
                  AND tipo_doc IS NOT NULL AND TRIM(tipo_doc) <> ''
                  AND letra IS NOT NULL AND TRIM(letra) <> ''
                  AND num4 IS NOT NULL AND TRIM(num4) <> ''
                  AND num8 IS NOT NULL AND TRIM(num8) <> ''
            """, paramsLiq);

            if (filasLiq != null) {
                for (Map<String, Object> l : filasLiq) {
                    Integer idLiq = parseEntero(l.get("idliquidacion"));
                    String tipo = trimOrNull(l.get("tipo"));
                    String letra = trimOrNull(l.get("letra"));
                    Integer ptovta = parseEntero(l.get("num4"));
                    Integer numero = parseEntero(l.get("num8"));
                    if (idLiq == null || tipo == null || letra == null || ptovta == null || numero == null) {
                        continue;
                    }
                    Date fLiq = toDate(l.get("fecha"));
                    String clave = armarClave(tipo, letra, ptovta, numero);
                    liqsPorFactura.computeIfAbsent(clave, k -> new ArrayList<>()).add(
                            new LiqGestionMeta(
                                    idLiq,
                                    trimOrNull(l.get("ambint")),
                                    fLiq != null ? fLiq.toLocalDate() : null,
                                    escala2(toBigDecimal(l.get("neto")))
                            )
                    );
                }
            }
        } catch (Exception e) {
            log.warn("Aviso al consultar cob_liquidaciones en Gestión para refresco del año {}: {}", anio, e.getMessage());
            return candidatas;
        }

        if (liqsPorFactura.isEmpty()) {
            return candidatas;
        }

        // 2. Una sola lectura de facturas del período y suma de amb_liquidado en Débitos (usa idx_amb_liquidado_idcab_total)
        LocalDate desdeVentana = LocalDate.now().minusDays(Math.max(1, ventanaDiasRefresco));
        LocalDate inicioLocal = (mesParam != null) ? LocalDate.of(anio, mesParam, 1) : LocalDate.of(anio, 1, 1);
        LocalDate finLocal = (mesParam != null) ? inicioLocal.withDayOfMonth(inicioLocal.lengthOfMonth()) : LocalDate.of(anio, 12, 31);
        Date inicio = Date.valueOf(inicioLocal);
        Date fin = Date.valueOf(finLocal);
        BigDecimal umbralDiferencia = new BigDecimal("0.05");

        try {
            List<Map<String, Object>> facturasDebitos = debitosJdbcTemplate.queryForList("""
                WITH facs AS (
                    SELECT id, UPPER(TRIM(tipo)) AS tipo, UPPER(TRIM(letra)) AS letra,
                           ptovta, numero, comprobante, tiporegistro
                    FROM cabecera
                    WHERE UPPER(TRIM(tipo)) IN ('FAC', 'FC', 'FCE', 'FR', 'FCA', 'FCB')
                      AND fecha >= ? AND fecha <= ?
                      AND letra IS NOT NULL AND ptovta IS NOT NULL AND numero IS NOT NULL
                )
                SELECT f.id, f.tipo, f.letra, f.ptovta, f.numero, f.comprobante, f.tiporegistro,
                       COALESCE(s.suma_total, 0) AS suma_amb
                FROM facs f
                JOIN (
                    SELECT al.idcabecera, COALESCE(SUM(COALESCE(al.total, 0)), 0) AS suma_total
                    FROM amb_liquidado al
                    WHERE al.idcabecera IN (SELECT id FROM facs)
                      AND al.idregistro IS NOT NULL
                    GROUP BY al.idcabecera
                ) s ON s.idcabecera = f.id
                ORDER BY f.id DESC
            """, inicio, fin);

            if (facturasDebitos != null) {
                for (Map<String, Object> r : facturasDebitos) {
                    FacturaRefrescoTarget t = mapearTargetDesdeMapa(r);
                    if (t == null) continue;
                    String clave = armarClave(t.tipo(), t.letra(), t.ptovta(), t.numero());
                    List<LiqGestionMeta> liqs = liqsPorFactura.get(clave);
                    if (liqs == null || liqs.isEmpty()) continue;

                    if (!soloVentanaODesfase) {
                        candidatas.add(new FacturaConLiqs(t, liqs));
                        continue;
                    }

                    BigDecimal sumaAmb = escala2(toBigDecimal(r.get("suma_amb")));
                    BigDecimal sumaGestion = BigDecimal.ZERO;
                    boolean enVentanaReciente = false;
                    for (LiqGestionMeta lm : liqs) {
                        sumaGestion = sumaGestion.add(lm.totalNetoLiq());
                        if (lm.fecha() != null && !lm.fecha().isBefore(desdeVentana)) {
                            enVentanaReciente = true;
                        }
                    }

                    boolean desfaseImporte = sumaAmb.subtract(sumaGestion).abs().compareTo(umbralDiferencia) > 0;
                    if (desfaseImporte || enVentanaReciente) {
                        candidatas.add(new FacturaConLiqs(t, liqs));
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Aviso al detectar facturas candidatas en Débitos para año {}: {}", anio, e.getMessage());
        }

        return candidatas;
    }

    private FacturaRefrescoTarget mapearTargetDesdeMapa(Map<String, Object> r) {
        Long id = parseLong(r.get("id"));
        String tipo = trimOrNull(r.get("tipo"));
        String letra = trimOrNull(r.get("letra"));
        Integer ptovta = parseEntero(r.get("ptovta"));
        Integer numero = parseEntero(r.get("numero"));
        if (id == null || tipo == null || letra == null || ptovta == null || numero == null) {
            return null;
        }
        String comp = trimOrNull(r.get("comprobante"));
        if (comp == null) {
            comp = formatearComprobante(tipo, letra, ptovta, numero);
        }
        return new FacturaRefrescoTarget(id, tipo, letra, ptovta, numero, comp, trimOrNull(r.get("tiporegistro")));
    }

    private int reconciliarHuerfanasParaFactura(FacturaRefrescoTarget target) {
        try {
            Map<String, EstadoGestionPrestacion> estadoGestion = consultarEstadoGestionParaFactura(target);
            if (estadoGestion.isEmpty()) {
                return 0;
            }
            Set<Integer> idsAmb = new HashSet<>();
            Set<Integer> idsInt = new HashSet<>();
            for (EstadoGestionPrestacion eg : estadoGestion.values()) {
                if ("Internados".equalsIgnoreCase(eg.tipoRegistro())) {
                    idsInt.add(eg.idRegistro());
                } else {
                    idsAmb.add(eg.idRegistro());
                }
            }
            int reconciliadas = 0;
            reconciliadas += vincularHuerfanasDeTipoParaFactura(target.idCabecera(), "Ambulatorios", idsAmb);
            reconciliadas += vincularHuerfanasDeTipoParaFactura(target.idCabecera(), "Internados", idsInt);
            return reconciliadas;
        } catch (Exception e) {
            log.warn("Aviso al reconciliar huérfanas puntuales para factura {}: {}", target.comprobante(), e.getMessage());
            return 0;
        }
    }

    private int vincularHuerfanasDeTipoParaFactura(long idCabecera, String tipoRegistro, Set<Integer> idRegistros) {
        if (idRegistros.isEmpty()) return 0;
        boolean esInt = "Internados".equalsIgnoreCase(tipoRegistro);
        String filtroTipo = esInt
                ? "(al.tiporegistro = 'Internados' OR (al.tiporegistro IS NULL AND al.nro_internacion IS NOT NULL))"
                : "(al.tiporegistro = 'Ambulatorios' OR (al.tiporegistro IS NULL AND al.nro_internacion IS NULL))";
        List<Integer> listaIds = new ArrayList<>(idRegistros);
        int total = 0;
        int chunkSize = 1000;
        for (int i = 0; i < listaIds.size(); i += chunkSize) {
            List<Integer> chunk = listaIds.subList(i, Math.min(i + chunkSize, listaIds.size()));
            String placeholders = String.join(",", Collections.nCopies(chunk.size(), "?"));
            List<Object> params = new ArrayList<>();
            params.add(idCabecera);
            params.add(tipoRegistro);
            params.addAll(chunk);
            params.add(tipoRegistro);
            params.add(idCabecera);

            int updated = debitosJdbcTemplate.update("""
                UPDATE amb_liquidado al
                SET idcabecera = ?,
                    tiporegistro = COALESCE(al.tiporegistro, ?)
                WHERE al.idcabecera IS NULL
                  AND """ + filtroTipo + """
                  AND al.idregistro IN (""" + placeholders + """
                )
                  AND NOT EXISTS (
                      SELECT 1 FROM amb_liquidado ex
                      WHERE ex.idregistro = al.idregistro
                        AND COALESCE(ex.tiporegistro, '') = COALESCE(al.tiporegistro, ?)
                        AND ex.idcabecera = ?
                  )
            """, params.toArray());
            if (updated > 0) {
                total += updated;
            }
        }
        return total;
    }

    private Map<String, EstadoGestionPrestacion> consultarEstadoGestionParaFactura(FacturaRefrescoTarget target) {
        Map<String, EstadoGestionPrestacion> mapa = new HashMap<>();
        String num4Pad = String.format("%04d", target.ptovta());
        String num8Pad = String.format("%08d", target.numero());

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("tipo", target.tipo().toUpperCase())
                .addValue("letra", target.letra().toUpperCase())
                .addValue("num4", num4Pad)
                .addValue("num8", num8Pad);

        boolean consultarInt = target.tipoRegistro() == null || "Internados".equalsIgnoreCase(target.tipoRegistro());
        boolean consultarAmb = target.tipoRegistro() == null || "Ambulatorios".equalsIgnoreCase(target.tipoRegistro());

        if (consultarInt) {
            String sqlInt = """
                SELECT
                    ip.id AS idregistro,
                    COALESCE(NULLIF(TRIM(cdi.codigo), ''), NULLIF(TRIM(cp.codigo), '')) AS codigo,
                    COALESCE(NULLIF(TRIM(cdi.descripcion), ''), NULLIF(TRIM(cp.descripcion), '')) AS descripcion,
                    COALESCE(ip.cantidad, 0) AS cantidad,
                    COALESCE(cdi.especialista, 0) AS especialista,
                    COALESCE(cdi.ayudante, 0) AS ayudantes,
                    COALESCE(cdi.anestesista, 0) AS anestesista,
                    COALESCE(cdi.gastos, 0) AS gastos,
                    COALESCE(cdi.iva, 0) AS iva
                FROM int_prestaciones ip
                JOIN cob_liquidaciones cl ON cl.idliquidacion = ip.idliquidacion
                LEFT JOIN cob_prestaciones cp ON cp.idprestacion = ip.idprestacion
                LEFT JOIN cob_detaliq_i cdi ON cdi.idregistro = ip.id AND cdi.idliquidacion = ip.idliquidacion
                WHERE cl.letra = :letra
                  AND cl.num4 = :num4
                  AND cl.num8 = :num8
                  AND UPPER(TRIM(cl.tipo_doc)) = :tipo
            """;
            List<Map<String, Object>> filasInt = gestionJdbcTemplate.queryForList(sqlInt, params);
            poblarEstadoGestionInternados(filasInt, null, null, mapa);
        }

        if (consultarAmb) {
            String sqlAmb = """
                SELECT
                    cd.idregistro,
                    NULLIF(TRIM(cd.codigo), '') AS codigo,
                    NULLIF(TRIM(cd.descripcion), '') AS descripcion,
                    COALESCE(cd.cantidad, 0) AS cantidad,
                    COALESCE(cd.coseguro, 0) AS coseguro,
                    COALESCE(cd.especialista, 0) AS especialista,
                    COALESCE(cd.ayudante, 0) AS ayudantes,
                    COALESCE(cd.anestesista, 0) AS anestesista,
                    COALESCE(cd.gastos, 0) AS gastos,
                    COALESCE(cd.iva, 0) AS iva,
                    COALESCE(cd.total, 0) AS total
                FROM cob_detaliq cd
                JOIN cob_liquidaciones cl ON cl.idliquidacion = cd.idliquidacion
                WHERE cl.letra = :letra
                  AND cl.num4 = :num4
                  AND cl.num8 = :num8
                  AND UPPER(TRIM(cl.tipo_doc)) = :tipo
                  AND cd.idregistro IS NOT NULL
            """;
            List<Map<String, Object>> filasAmb = gestionJdbcTemplate.queryForList(sqlAmb, params);
            poblarEstadoGestionAmbulatorios(filasAmb, null, null, mapa);
        }

        return mapa;
    }

    private void poblarEstadoGestionInternados(
            List<Map<String, Object>> filasInt,
            Map<Integer, Long> idLiqACabecera,
            Map<Long, Map<String, EstadoGestionPrestacion>> destinoPorCabecera,
            Map<String, EstadoGestionPrestacion> destinoUnico) {
        if (filasInt == null) return;
        for (Map<String, Object> f : filasInt) {
            Integer idreg = parseEntero(f.get("idregistro"));
            if (idreg == null) continue;
            BigDecimal cant = escala2(toBigDecimal(f.get("cantidad")));
            BigDecimal esp = escala2(toBigDecimal(f.get("especialista")));
            BigDecimal ayu = escala2(toBigDecimal(f.get("ayudantes")));
            BigDecimal ane = escala2(toBigDecimal(f.get("anestesista")));
            BigDecimal gas = escala2(toBigDecimal(f.get("gastos")));
            BigDecimal iva = escala2(toBigDecimal(f.get("iva")));
            BigDecimal neto = escala2(esp.add(ayu).add(ane).add(gas));
            BigDecimal tot = escala2(neto.add(iva));
            EstadoGestionPrestacion eg = new EstadoGestionPrestacion(
                idreg, "Internados", trimOrNull(f.get("codigo")), trimOrNull(f.get("descripcion")),
                cant, null, esp, ayu, ane, gas, iva, neto, tot
            );
            if (destinoUnico != null) {
                destinoUnico.put("Internados|" + idreg, eg);
            } else if (idLiqACabecera != null && destinoPorCabecera != null) {
                Integer idLiq = parseEntero(f.get("idliquidacion"));
                Long idCab = idLiq != null ? idLiqACabecera.get(idLiq) : null;
                if (idCab != null) {
                    destinoPorCabecera.computeIfAbsent(idCab, k -> new HashMap<>()).put("Internados|" + idreg, eg);
                }
            }
        }
    }

    private void poblarEstadoGestionAmbulatorios(
            List<Map<String, Object>> filasAmb,
            Map<Integer, Long> idLiqACabecera,
            Map<Long, Map<String, EstadoGestionPrestacion>> destinoPorCabecera,
            Map<String, EstadoGestionPrestacion> destinoUnico) {
        if (filasAmb == null) return;
        for (Map<String, Object> f : filasAmb) {
            Integer idreg = parseEntero(f.get("idregistro"));
            if (idreg == null) continue;
            BigDecimal cant = escala2(toBigDecimal(f.get("cantidad")));
            BigDecimal coseg = escala2(toBigDecimal(f.get("coseguro")));
            BigDecimal esp = escala2(toBigDecimal(f.get("especialista")));
            BigDecimal ayu = escala2(toBigDecimal(f.get("ayudantes")));
            BigDecimal ane = escala2(toBigDecimal(f.get("anestesista")));
            BigDecimal gas = escala2(toBigDecimal(f.get("gastos")));
            BigDecimal iva = escala2(toBigDecimal(f.get("iva")));
            BigDecimal tot = escala2(toBigDecimal(f.get("total")));
            BigDecimal neto = escala2(tot.subtract(iva));
            EstadoGestionPrestacion eg = new EstadoGestionPrestacion(
                idreg, "Ambulatorios", trimOrNull(f.get("codigo")), trimOrNull(f.get("descripcion")),
                cant, coseg, esp, ayu, ane, gas, iva, neto, tot
            );
            if (destinoUnico != null) {
                destinoUnico.put("Ambulatorios|" + idreg, eg);
            } else if (idLiqACabecera != null && destinoPorCabecera != null) {
                Integer idLiq = parseEntero(f.get("idliquidacion"));
                Long idCab = idLiq != null ? idLiqACabecera.get(idLiq) : null;
                if (idCab != null) {
                    destinoPorCabecera.computeIfAbsent(idCab, k -> new HashMap<>()).put("Ambulatorios|" + idreg, eg);
                }
            }
        }
    }

    /**
     * Evalúa un lote completo de facturas en bloque (máximo 2 consultas a Gestión por idliquidacion IN
     * y 1 consulta a Débitos por idcabecera IN), eliminando el patrón N+1.
     */
    private int evaluarCambiosEnLote(List<FacturaConLiqs> lote,
                                     List<CambioPrestacionEvaluado> acumuladorCambios,
                                     BigDecimal[] totalesAntesDespues,
                                     boolean incluirNcNdEnProyeccion) {
        if (lote == null || lote.isEmpty()) {
            return 0;
        }

        Map<Integer, Long> idLiqACabecera = new HashMap<>();
        Map<Long, FacturaRefrescoTarget> targetsPorCab = new LinkedHashMap<>();
        List<Integer> idsLiqInt = new ArrayList<>();
        List<Integer> idsLiqAmb = new ArrayList<>();

        for (FacturaConLiqs fc : lote) {
            long idCab = fc.target().idCabecera();
            targetsPorCab.put(idCab, fc.target());
            for (LiqGestionMeta lm : fc.liquidaciones()) {
                idLiqACabecera.put(lm.idLiquidacion(), idCab);
                if ("I".equalsIgnoreCase(lm.ambint())) {
                    idsLiqInt.add(lm.idLiquidacion());
                } else if ("A".equalsIgnoreCase(lm.ambint())) {
                    idsLiqAmb.add(lm.idLiquidacion());
                } else {
                    idsLiqInt.add(lm.idLiquidacion());
                    idsLiqAmb.add(lm.idLiquidacion());
                }
            }
        }

        Map<Long, Map<String, EstadoGestionPrestacion>> gestionPorCab = new HashMap<>();

        if (!idsLiqInt.isEmpty()) {
            String sqlIntBatch = """
                SELECT
                    ip.id AS idregistro,
                    ip.idliquidacion,
                    COALESCE(NULLIF(TRIM(cdi.codigo), ''), NULLIF(TRIM(cp.codigo), '')) AS codigo,
                    COALESCE(NULLIF(TRIM(cdi.descripcion), ''), NULLIF(TRIM(cp.descripcion), '')) AS descripcion,
                    COALESCE(ip.cantidad, 0) AS cantidad,
                    COALESCE(cdi.especialista, 0) AS especialista,
                    COALESCE(cdi.ayudante, 0) AS ayudantes,
                    COALESCE(cdi.anestesista, 0) AS anestesista,
                    COALESCE(cdi.gastos, 0) AS gastos,
                    COALESCE(cdi.iva, 0) AS iva
                FROM int_prestaciones ip
                LEFT JOIN cob_prestaciones cp ON cp.idprestacion = ip.idprestacion
                LEFT JOIN cob_detaliq_i cdi ON cdi.idregistro = ip.id AND cdi.idliquidacion = ip.idliquidacion
                WHERE ip.idliquidacion IN (:idsLiq)
            """;
            List<Map<String, Object>> filasInt = gestionJdbcTemplate.queryForList(
                sqlIntBatch, new MapSqlParameterSource("idsLiq", idsLiqInt)
            );
            poblarEstadoGestionInternados(filasInt, idLiqACabecera, gestionPorCab, null);
        }

        if (!idsLiqAmb.isEmpty()) {
            String sqlAmbBatch = """
                SELECT
                    cd.idregistro,
                    cd.idliquidacion,
                    NULLIF(TRIM(cd.codigo), '') AS codigo,
                    NULLIF(TRIM(cd.descripcion), '') AS descripcion,
                    COALESCE(cd.cantidad, 0) AS cantidad,
                    COALESCE(cd.coseguro, 0) AS coseguro,
                    COALESCE(cd.especialista, 0) AS especialista,
                    COALESCE(cd.ayudante, 0) AS ayudantes,
                    COALESCE(cd.anestesista, 0) AS anestesista,
                    COALESCE(cd.gastos, 0) AS gastos,
                    COALESCE(cd.iva, 0) AS iva,
                    COALESCE(cd.total, 0) AS total
                FROM cob_detaliq cd
                WHERE cd.idliquidacion IN (:idsLiq)
                  AND cd.idregistro IS NOT NULL
            """;
            List<Map<String, Object>> filasAmb = gestionJdbcTemplate.queryForList(
                sqlAmbBatch, new MapSqlParameterSource("idsLiq", idsLiqAmb)
            );
            poblarEstadoGestionAmbulatorios(filasAmb, idLiqACabecera, gestionPorCab, null);
        }

        if (gestionPorCab.isEmpty()) {
            return 0;
        }

        List<Long> cabIdsConGestion = new ArrayList<>(gestionPorCab.keySet());
        String placeholders = String.join(",", Collections.nCopies(cabIdsConGestion.size(), "?"));
        List<Map<String, Object>> localesBatch = debitosJdbcTemplate.queryForList("""
            SELECT
                al.id,
                al.idcabecera,
                al.idregistro,
                al.tiporegistro,
                al.paciente,
                al.fecha,
                al.codigo,
                al.descripcion,
                al.cantidad,
                al.coseguro,
                al.especialista,
                al.ayudantes,
                al.anestesista,
                al.gastos,
                al.iva,
                al.total_neto,
                al.total,
                al.forzar_valores,
                (EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                 OR EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)) AS tiene_nc_nd,
                EXISTS (SELECT 1 FROM amb_liquidado_manual alm WHERE alm.id_amb_liquidado = al.id) AS es_manual
            FROM amb_liquidado al
            WHERE al.idcabecera IN (""" + placeholders + """
            )
              AND al.idregistro IS NOT NULL
        """, cabIdsConGestion.toArray());

        if (localesBatch == null || localesBatch.isEmpty()) {
            return 0;
        }

        Set<Integer> idRegsSet = new LinkedHashSet<>();
        Map<Long, List<Map<String, Object>>> localesPorCab = new HashMap<>();
        for (Map<String, Object> loc : localesBatch) {
            Long idCab = parseLong(loc.get("idcabecera"));
            Integer idReg = parseEntero(loc.get("idregistro"));
            if (idReg != null) idRegsSet.add(idReg);
            if (idCab != null) {
                localesPorCab.computeIfAbsent(idCab, k -> new ArrayList<>()).add(loc);
            }
        }

        Map<String, Long> ultimaCabMultiFactura = cargarUltimaCabeceraMultiFactura(new ArrayList<>(idRegsSet));

        int totalEvaluadas = 0;
        for (Map.Entry<Long, List<Map<String, Object>>> entry : localesPorCab.entrySet()) {
            Long idCab = entry.getKey();
            FacturaRefrescoTarget target = targetsPorCab.get(idCab);
            Map<String, EstadoGestionPrestacion> gestMap = gestionPorCab.get(idCab);
            if (target != null && gestMap != null && !gestMap.isEmpty()) {
                totalEvaluadas += compararLocalesContraGestion(
                        target, entry.getValue(), gestMap, acumuladorCambios, totalesAntesDespues,
                        incluirNcNdEnProyeccion, ultimaCabMultiFactura);
            }
        }
        return totalEvaluadas;
    }

    private Map<String, Long> cargarUltimaCabeceraMultiFactura(List<Integer> idRegs) {
        Map<String, Long> mapa = new HashMap<>();
        if (idRegs == null || idRegs.isEmpty()) {
            return mapa;
        }
        int chunkSize = 2000;
        try {
            for (int i = 0; i < idRegs.size(); i += chunkSize) {
                List<Integer> chunk = idRegs.subList(i, Math.min(i + chunkSize, idRegs.size()));
                String placeholders = String.join(",", Collections.nCopies(chunk.size(), "?"));
                List<Map<String, Object>> filas = debitosJdbcTemplate.queryForList("""
                    SELECT DISTINCT ON (al.idregistro, COALESCE(al.tiporegistro, ''))
                        al.idregistro,
                        COALESCE(al.tiporegistro, '') AS tiporeg,
                        al.idcabecera AS ultima_cabecera
                    FROM amb_liquidado al
                    JOIN cabecera c ON c.id = al.idcabecera
                    WHERE al.idcabecera IS NOT NULL
                      AND al.idregistro IN (""" + placeholders + """
                    )
                      AND EXISTS (
                          SELECT 1 FROM amb_liquidado al2
                          WHERE al2.idregistro = al.idregistro
                            AND COALESCE(al2.tiporegistro, '') = COALESCE(al.tiporegistro, '')
                            AND al2.idcabecera IS NOT NULL
                            AND al2.idcabecera <> al.idcabecera
                      )
                    ORDER BY al.idregistro, COALESCE(al.tiporegistro, ''), c.fecha DESC NULLS LAST, al.idcabecera DESC
                """, chunk.toArray());
                if (filas != null) {
                    for (Map<String, Object> f : filas) {
                        Integer idReg = parseEntero(f.get("idregistro"));
                        String tipoReg = Objects.toString(f.get("tiporeg"), "");
                        Long ultimaCab = parseLong(f.get("ultima_cabecera"));
                        if (idReg != null && ultimaCab != null) {
                            mapa.put(idReg + "|" + tipoReg, ultimaCab);
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.debug("Aviso al consultar prestaciones refacturadas multi-factura: {}", e.getMessage());
        }
        return mapa;
    }

    private int evaluarCambiosFactura(FacturaRefrescoTarget target,
                                      List<CambioPrestacionEvaluado> acumuladorCambios,
                                      BigDecimal[] totalesAntesDespues,
                                      boolean incluirNcNdEnProyeccion) {
        Map<String, EstadoGestionPrestacion> gestionMap = consultarEstadoGestionParaFactura(target);
        if (gestionMap.isEmpty()) {
            return 0;
        }

        List<Map<String, Object>> locales = debitosJdbcTemplate.queryForList("""
            SELECT
                al.id,
                al.idregistro,
                al.tiporegistro,
                al.paciente,
                al.fecha,
                al.codigo,
                al.descripcion,
                al.cantidad,
                al.coseguro,
                al.especialista,
                al.ayudantes,
                al.anestesista,
                al.gastos,
                al.iva,
                al.total_neto,
                al.total,
                al.forzar_valores,
                (EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                 OR EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)) AS tiene_nc_nd,
                EXISTS (SELECT 1 FROM amb_liquidado_manual alm WHERE alm.id_amb_liquidado = al.id) AS es_manual
            FROM amb_liquidado al
            WHERE al.idcabecera = ?
              AND al.idregistro IS NOT NULL
        """, target.idCabecera());

        return compararLocalesContraGestion(
                target, locales, gestionMap, acumuladorCambios, totalesAntesDespues,
                incluirNcNdEnProyeccion, Collections.emptyMap());
    }

    private int compararLocalesContraGestion(FacturaRefrescoTarget target,
                                             List<Map<String, Object>> locales,
                                             Map<String, EstadoGestionPrestacion> gestionMap,
                                             List<CambioPrestacionEvaluado> acumuladorCambios,
                                             BigDecimal[] totalesAntesDespues,
                                             boolean incluirNcNdEnProyeccion,
                                             Map<String, Long> ultimaCabMultiFactura) {
        if (locales == null || locales.isEmpty()) {
            return 0;
        }

        int evaluadas = 0;
        for (Map<String, Object> loc : locales) {
            Integer idPrest = parseEntero(loc.get("id"));
            Integer idReg = parseEntero(loc.get("idregistro"));
            if (idPrest == null || idReg == null) continue;

            BigDecimal totPrev = escala2(toBigDecimal(loc.get("total")));
            totalesAntesDespues[0] = totalesAntesDespues[0].add(totPrev);

            boolean esManual = Boolean.TRUE.equals(loc.get("es_manual"));
            String forzarValores = trimOrNull(loc.get("forzar_valores"));
            if (esManual || forzarValores != null) {
                totalesAntesDespues[1] = totalesAntesDespues[1].add(totPrev);
                continue;
            }

            String tipoLoc = trimOrNull(loc.get("tiporegistro"));
            // Si la prestación fue refacturada y coexiste en más de una factura, no modificar la(s) factura(s) anterior(es)
            if (ultimaCabMultiFactura != null && !ultimaCabMultiFactura.isEmpty()) {
                Long ultimaCab = ultimaCabMultiFactura.get(idReg + "|" + Objects.toString(tipoLoc, ""));
                if (ultimaCab != null && !Objects.equals(ultimaCab, target.idCabecera())) {
                    totalesAntesDespues[1] = totalesAntesDespues[1].add(totPrev);
                    continue;
                }
            }

            EstadoGestionPrestacion gest = null;
            if (tipoLoc != null) {
                gest = gestionMap.get(tipoLoc + "|" + idReg);
            }
            if (gest == null) {
                gest = gestionMap.get("Internados|" + idReg);
                if (gest == null) {
                    gest = gestionMap.get("Ambulatorios|" + idReg);
                }
            }
            if (gest == null) {
                totalesAntesDespues[1] = totalesAntesDespues[1].add(totPrev);
                continue;
            }

            evaluadas++;

            String codPrev = trimOrNull(loc.get("codigo"));
            String codNew = gest.codigo() != null ? gest.codigo() : codPrev;
            String descPrev = trimOrNull(loc.get("descripcion"));
            // La descripción solo cambia si cambió el código (evita ruido cosmético Nº vs N)
            boolean cambioCodigo = !Objects.equals(codPrev, codNew);
            String descNew = cambioCodigo ? (gest.descripcion() != null ? gest.descripcion() : descPrev) : descPrev;

            BigDecimal cantPrev = escala2(toBigDecimal(loc.get("cantidad")));
            BigDecimal cosegPrev = escala2(toBigDecimal(loc.get("coseguro")));
            BigDecimal espPrev = escala2(toBigDecimal(loc.get("especialista")));
            BigDecimal ayuPrev = escala2(toBigDecimal(loc.get("ayudantes")));
            BigDecimal anePrev = escala2(toBigDecimal(loc.get("anestesista")));
            BigDecimal gasPrev = escala2(toBigDecimal(loc.get("gastos")));
            BigDecimal ivaPrev = escala2(toBigDecimal(loc.get("iva")));
            BigDecimal netoPrev = escala2(toBigDecimal(loc.get("total_neto")));

            List<CampoCambio> campos = new ArrayList<>();
            if (cambioCodigo) {
                campos.add(new CampoCambio("CODIGO", codPrev, codNew));
            }
            if (cambioCodigo && !Objects.equals(descPrev, descNew)) {
                campos.add(new CampoCambio("DESCRIPCION", descPrev, descNew));
            }
            if (cantPrev.compareTo(gest.cantidad()) != 0) {
                campos.add(new CampoCambio("CANTIDAD", cantPrev.toPlainString(), gest.cantidad().toPlainString()));
            }
            if (gest.coseguro() != null && cosegPrev.compareTo(gest.coseguro()) != 0) {
                campos.add(new CampoCambio("COSEGURO", cosegPrev.toPlainString(), gest.coseguro().toPlainString()));
            }
            if (espPrev.compareTo(gest.especialista()) != 0) {
                campos.add(new CampoCambio("ESPECIALISTA", espPrev.toPlainString(), gest.especialista().toPlainString()));
            }
            if (ayuPrev.compareTo(gest.ayudantes()) != 0) {
                campos.add(new CampoCambio("AYUDANTES", ayuPrev.toPlainString(), gest.ayudantes().toPlainString()));
            }
            if (anePrev.compareTo(gest.anestesista()) != 0) {
                campos.add(new CampoCambio("ANESTESISTA", anePrev.toPlainString(), gest.anestesista().toPlainString()));
            }
            if (gasPrev.compareTo(gest.gastos()) != 0) {
                campos.add(new CampoCambio("GASTOS", gasPrev.toPlainString(), gest.gastos().toPlainString()));
            }
            if (ivaPrev.compareTo(gest.iva()) != 0) {
                campos.add(new CampoCambio("IVA", ivaPrev.toPlainString(), gest.iva().toPlainString()));
            }
            if (netoPrev.compareTo(gest.totalNeto()) != 0) {
                campos.add(new CampoCambio("TOTAL_NETO", netoPrev.toPlainString(), gest.totalNeto().toPlainString()));
            }
            if (totPrev.compareTo(gest.total()) != 0) {
                campos.add(new CampoCambio("TOTAL", totPrev.toPlainString(), gest.total().toPlainString()));
            }

            boolean tieneNcNd = Boolean.TRUE.equals(loc.get("tiene_nc_nd"));
            if (campos.isEmpty()) {
                totalesAntesDespues[1] = totalesAntesDespues[1].add(totPrev);
                continue;
            }

            // Si está bloqueada por NC/ND (cron nocturno) no se actualiza su total proyectado; en modo Admin sí se proyecta
            totalesAntesDespues[1] = totalesAntesDespues[1].add((tieneNcNd && !incluirNcNdEnProyeccion) ? totPrev : gest.total());

            Date fechaLoc = toDate(loc.get("fecha"));
            acumuladorCambios.add(new CambioPrestacionEvaluado(
                idPrest,
                idReg,
                trimOrNull(loc.get("paciente")),
                fechaLoc != null ? fechaLoc.toLocalDate() : null,
                target.comprobante(),
                tieneNcNd,
                codNew,
                descNew,
                gest.cantidad(),
                gest.coseguro(),
                gest.especialista(),
                gest.ayudantes(),
                gest.anestesista(),
                gest.gastos(),
                gest.iva(),
                gest.totalNeto(),
                gest.total(),
                totPrev,
                campos
            ));
        }

        return evaluadas;
    }

    private record PersistenciaModificacionResult(Long idModificacion, int alertasNuevasRegistradas) {}

    private PersistenciaModificacionResult persistirModificacionesYActualizar(
            List<CambioPrestacionEvaluado> cambios,
            String origen,
            String usuario,
            Long idCabecera,
            Integer anioProcesado,
            String observaciones,
            boolean permitirConNcNd) {
        if (cambios == null || cambios.isEmpty()) {
            return new PersistenciaModificacionResult(null, 0);
        }

        List<CambioPrestacionEvaluado> aplicablesSinNc = new ArrayList<>();
        List<CambioPrestacionEvaluado> aplicablesConNc = new ArrayList<>();
        List<CambioPrestacionEvaluado> bloqueadas = new ArrayList<>();
        for (CambioPrestacionEvaluado c : cambios) {
            if (c.tieneNcNd()) {
                if (permitirConNcNd) {
                    aplicablesConNc.add(c);
                } else {
                    bloqueadas.add(c);
                }
            } else {
                aplicablesSinNc.add(c);
            }
        }

        // Deduplicar alertas BLOQUEADA_NC_ND ya registradas idénticamente para no spamear corridas automáticas
        Set<String> alertasPrevias = cargarClavesAlertasPrevias(bloqueadas);
        List<Object[]> detallesAInsertar = new ArrayList<>();
        int cantCamposAplicables = 0;
        boolean detallesTruncados = false;
        int limiteDetalles = (idCabecera == null) ? MAX_DETALLES_PERSISTIDOS_MASIVO : Integer.MAX_VALUE;
        Set<Integer> prestBloqueadasNuevas = new HashSet<>();

        for (CambioPrestacionEvaluado c : aplicablesSinNc) {
            for (CampoCambio campo : c.campos()) {
                cantCamposAplicables++;
                if (detallesAInsertar.size() < limiteDetalles) {
                    detallesAInsertar.add(new Object[] {
                        c.idPrestacion(), c.idRegistro(), campo.tipo(), campo.valorPrevio(), campo.valorNuevo(), "APLICADA"
                    });
                } else {
                    detallesTruncados = true;
                }
            }
        }

        for (CambioPrestacionEvaluado c : aplicablesConNc) {
            for (CampoCambio campo : c.campos()) {
                cantCamposAplicables++;
                if (detallesAInsertar.size() < limiteDetalles) {
                    detallesAInsertar.add(new Object[] {
                        c.idPrestacion(), c.idRegistro(), campo.tipo(), campo.valorPrevio(), campo.valorNuevo(), "APLICADA_CON_NC_ND"
                    });
                } else {
                    detallesTruncados = true;
                }
            }
        }

        for (CambioPrestacionEvaluado c : bloqueadas) {
            boolean algunaNueva = false;
            for (CampoCambio campo : c.campos()) {
                String claveAlerta = claveAlertaBloqueada(c.idPrestacion(), campo.tipo(), campo.valorPrevio(), campo.valorNuevo());
                if (!alertasPrevias.contains(claveAlerta)) {
                    if (detallesAInsertar.size() < limiteDetalles) {
                        detallesAInsertar.add(new Object[] {
                            c.idPrestacion(), c.idRegistro(), campo.tipo(), campo.valorPrevio(), campo.valorNuevo(), "BLOQUEADA_NC_ND"
                        });
                    } else {
                        detallesTruncados = true;
                    }
                    algunaNueva = true;
                }
            }
            if (algunaNueva) {
                prestBloqueadasNuevas.add(c.idPrestacion());
            }
        }

        if (aplicablesSinNc.isEmpty() && aplicablesConNc.isEmpty() && prestBloqueadasNuevas.isEmpty()) {
            return new PersistenciaModificacionResult(null, 0);
        }

        int finalCantPrest = aplicablesSinNc.size() + aplicablesConNc.size();
        int finalCantCampos = cantCamposAplicables;
        int finalCantBloq = prestBloqueadasNuevas.size();
        String obsFinal = detallesTruncados
                ? observaciones + " (Detalle persistido acotado a los primeros " + MAX_DETALLES_PERSISTIDOS_MASIVO + " campos por volumen)."
                : observaciones;
        Long[] idModHolder = new Long[] { null };

        Runnable trabajo = () -> {
            Long idMod = debitosJdbcTemplate.queryForObject("""
                INSERT INTO amb_liq_modificaciones
                (origen, usuario, idcabecera, anio_procesado, cantidad_prestaciones, cantidad_cambios, cantidad_bloqueadas, observaciones)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id
            """, Long.class, origen, usuario, idCabecera, anioProcesado, finalCantPrest, finalCantCampos, finalCantBloq, obsFinal);
            idModHolder[0] = idMod;

            if (idMod != null && !detallesAInsertar.isEmpty()) {
                List<Object[]> batchDetalle = new ArrayList<>(detallesAInsertar.size());
                for (Object[] d : detallesAInsertar) {
                    batchDetalle.add(new Object[] { idMod, d[0], d[1], d[2], d[3], d[4], d[5] });
                }
                for (int i = 0; i < batchDetalle.size(); i += 1000) {
                    debitosJdbcTemplate.batchUpdate("""
                        INSERT INTO amb_liq_modificaciones_detalle
                        (id_modificacion, id_prestacion, idregistro, tipo_modificacion, valor_previo, valor_nuevo, estado)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, batchDetalle.subList(i, Math.min(i + 1000, batchDetalle.size())));
                }
            }

            if (!aplicablesSinNc.isEmpty()) {
                List<Object[]> batchSinNc = construirParamsUpdateAmb(aplicablesSinNc);
                String sqlUpdateSinNc = """
                    UPDATE amb_liquidado al
                    SET codigo       = ?,
                        descripcion  = ?,
                        cantidad     = ?,
                        coseguro     = COALESCE(?, al.coseguro),
                        especialista = ?,
                        ayudantes    = ?,
                        anestesista  = ?,
                        gastos       = ?,
                        iva          = ?,
                        total_neto   = ?,
                        total        = ?
                    WHERE al.id = ?
                      AND NULLIF(TRIM(COALESCE(al.forzar_valores, '')), '') IS NULL
                      AND NOT EXISTS (SELECT 1 FROM amb_liquidado_manual alm WHERE alm.id_amb_liquidado = al.id)
                      AND NOT EXISTS (SELECT 1 FROM notadecredito nc WHERE nc.id_prestacion = al.id)
                      AND NOT EXISTS (SELECT 1 FROM notadedebito nd WHERE nd.id_prestacion = al.id)
                """;
                for (int i = 0; i < batchSinNc.size(); i += 1000) {
                    debitosJdbcTemplate.batchUpdate(sqlUpdateSinNc, batchSinNc.subList(i, Math.min(i + 1000, batchSinNc.size())));
                }
            }

            if (!aplicablesConNc.isEmpty()) {
                // Actualiza únicamente amb_liquidado preservando intacto todo lo registrado por operadores en notadecredito/notadedebito
                List<Object[]> batchConNc = construirParamsUpdateAmb(aplicablesConNc);
                String sqlUpdateConNc = """
                    UPDATE amb_liquidado al
                    SET codigo       = ?,
                        descripcion  = ?,
                        cantidad     = ?,
                        coseguro     = COALESCE(?, al.coseguro),
                        especialista = ?,
                        ayudantes    = ?,
                        anestesista  = ?,
                        gastos       = ?,
                        iva          = ?,
                        total_neto   = ?,
                        total        = ?
                    WHERE al.id = ?
                      AND NULLIF(TRIM(COALESCE(al.forzar_valores, '')), '') IS NULL
                      AND NOT EXISTS (SELECT 1 FROM amb_liquidado_manual alm WHERE alm.id_amb_liquidado = al.id)
                """;
                for (int i = 0; i < batchConNc.size(); i += 1000) {
                    debitosJdbcTemplate.batchUpdate(sqlUpdateConNc, batchConNc.subList(i, Math.min(i + 1000, batchConNc.size())));
                }
            }
        };

        if (transactionManager != null) {
            TransactionTemplate txTemplate = new TransactionTemplate(transactionManager);
            txTemplate.executeWithoutResult(status -> trabajo.run());
        } else {
            trabajo.run();
        }

        return new PersistenciaModificacionResult(idModHolder[0], finalCantBloq);
    }

    private List<Object[]> construirParamsUpdateAmb(List<CambioPrestacionEvaluado> lista) {
        List<Object[]> batch = new ArrayList<>(lista.size());
        for (CambioPrestacionEvaluado c : lista) {
            batch.add(new Object[] {
                c.codigoNuevo(),
                c.descripcionNueva(),
                c.cantidadNueva(),
                c.coseguroNuevo(),
                c.especialistaNuevo(),
                c.ayudantesNuevo(),
                c.anestesistaNuevo(),
                c.gastosNuevo(),
                c.ivaNuevo(),
                c.totalNetoNuevo(),
                c.totalNuevo(),
                c.idPrestacion()
            });
        }
        return batch;
    }

    private Set<String> cargarClavesAlertasPrevias(List<CambioPrestacionEvaluado> bloqueadas) {
        Set<String> claves = new HashSet<>();
        if (bloqueadas == null || bloqueadas.isEmpty()) {
            return claves;
        }
        List<Integer> ids = bloqueadas.stream().map(CambioPrestacionEvaluado::idPrestacion).distinct().toList();
        try {
            for (int i = 0; i < ids.size(); i += 1000) {
                List<Integer> chunk = ids.subList(i, Math.min(i + 1000, ids.size()));
                String placeholders = String.join(",", Collections.nCopies(chunk.size(), "?"));
                List<Map<String, Object>> filas = debitosJdbcTemplate.queryForList("""
                    SELECT id_prestacion, tipo_modificacion, valor_previo, valor_nuevo
                    FROM amb_liq_modificaciones_detalle
                    WHERE estado = 'BLOQUEADA_NC_ND'
                      AND id_prestacion IN (""" + placeholders + ")",
                    chunk.toArray()
                );
                if (filas != null) {
                    for (Map<String, Object> f : filas) {
                        Integer idP = parseEntero(f.get("id_prestacion"));
                        if (idP != null) {
                            claves.add(claveAlertaBloqueada(
                                idP,
                                trimOrNull(f.get("tipo_modificacion")),
                                trimOrNull(f.get("valor_previo")),
                                trimOrNull(f.get("valor_nuevo"))
                            ));
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.debug("Aviso al consultar alertas previas BLOQUEADA_NC_ND: {}", e.getMessage());
        }
        return claves;
    }

    private String claveAlertaBloqueada(int idPrestacion, String tipo, String previo, String nuevo) {
        return idPrestacion + "|" + Objects.toString(tipo, "") + "|" + Objects.toString(previo, "") + "|" + Objects.toString(nuevo, "");
    }

    private BigDecimal escala2(BigDecimal val) {
        return (val != null ? val : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    private String formatearComprobante(String tipo, String letra, int ptovta, int numero) {
        return String.format("%s %s%04d-%08d", tipo.trim().toUpperCase(), letra.trim().toUpperCase(), ptovta, numero);
    }

    private void registrarAuditoria(String usuario, int anio, int nuevas, int omitidas, int vinculadas, int sinCabecera,
                                    long duracionMs, String estado, String mensaje) {
        try {
            debitosJdbcTemplate.update("""
                INSERT INTO registro_sincronizacion_prestaciones
                (usuario, anio_procesado, nuevas_insertadas, existentes_omitidas, vinculadas_cabecera, sin_cabecera, duracion_ms, estado, mensaje)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, usuario, anio, nuevas, omitidas, vinculadas, sinCabecera, duracionMs, estado, mensaje);
        } catch (Exception e) {
            log.error("No se pudo registrar la auditoría de sincronización de prestaciones: {}", e.getMessage());
        }
    }

    private String armarClave(String tipo, String letra, Integer ptovta, Integer numero) {
        return tipo.trim().toUpperCase() + "|" + letra.trim().toUpperCase() + "|" + ptovta + "|" + numero;
    }

    private Integer parseEntero(Object obj) {
        if (obj == null) return null;
        if (obj instanceof Number) return ((Number) obj).intValue();
        try {
            String s = obj.toString().trim();
            if (s.isEmpty()) return null;
            return Integer.parseInt(s);
        } catch (Exception e) {
            return null;
        }
    }

    private Long parseLong(Object obj) {
        if (obj == null) return null;
        if (obj instanceof Number) return ((Number) obj).longValue();
        try {
            String s = obj.toString().trim();
            if (s.isEmpty()) return null;
            return Long.parseLong(s);
        } catch (Exception e) {
            return null;
        }
    }

    private BigDecimal toBigDecimal(Object obj) {
        if (obj == null) return BigDecimal.ZERO;
        if (obj instanceof BigDecimal) return (BigDecimal) obj;
        try {
            return new BigDecimal(obj.toString().trim());
        } catch (Exception e) {
            return BigDecimal.ZERO;
        }
    }

    private Date toDate(Object obj) {
        if (obj == null) return null;
        if (obj instanceof Date) return (Date) obj;
        if (obj instanceof java.util.Date) return new Date(((java.util.Date) obj).getTime());
        return null;
    }

    private String trimOrNull(Object obj) {
        if (obj == null) return null;
        String s = obj.toString().trim();
        return s.isEmpty() ? null : s;
    }
}
