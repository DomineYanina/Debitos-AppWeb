package com.debitos.backend.service;

import com.debitos.backend.dto.ResumenRefrescoPrestacionesDTO;
import com.debitos.backend.dto.ResumenSincronizacionDTO;
import com.debitos.backend.dto.ResumenSincronizacionEquivalenciasDTO;
import com.debitos.backend.dto.ResumenSincronizacionPrestacionesDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Servicio programado para la automatización nocturna de la sincronización
 * de comprobantes (Cuenta Corriente) y prestaciones (ambulatorios e internados).
 *
 * <p>Se ejecuta todas las noches a la medianoche (00:00:00 hs de Argentina)
 * manteniendo la coherencia de datos, actualizando auditoría y pre-calentando
 * la caché para la jornada laboral del día siguiente.</p>
 */
@Service
public class SincronizacionProgramadaService {

    private static final Logger log = LoggerFactory.getLogger(SincronizacionProgramadaService.class);
    private static final String USUARIO_CRON = "SISTEMA_AUTO";

    @Autowired
    private SincronizacionCtaCteService ctaCteService;

    @Autowired
    private SincronizacionPrestacionesService prestacionesService;

    @Autowired(required = false)
    private EquivalenciaCodigoPrestacionService equivalenciaCodigoService;

    @Autowired(required = false)
    private MaterializedViewRefreshService mvRefreshService;

    @Autowired(required = false)
    private CacheWarmingService cacheWarmingService;

    @Value("${app.sincronizacion.automatica.enabled:true}")
    private boolean automatizacionHabilitada;

    /**
     * Durante los primeros N meses del año (por defecto 3: enero-marzo), también se sincroniza el año anterior
     * para cubrir prestaciones realizadas en noviembre/diciembre que se facturan o reimputan al inicio del año siguiente.
     */
    @Value("${app.sincronizacion.automatica.meses-anio-anterior:3}")
    private int mesesSincronizarAnioAnterior = 3;

    /** Evita arranques simultáneos si una sincronización previa continúa en curso */
    private final AtomicBoolean enEjecucion = new AtomicBoolean(false);

    /**
     * Devuelve la lista ordenada de años a sincronizar según la fecha actual.
     * En los primeros meses del año (enero-marzo por defecto) incluye [anioActual - 1, anioActual].
     */
    List<Integer> obtenerAniosASincronizar(LocalDate fecha) {
        List<Integer> anios = new ArrayList<>();
        int anioActual = fecha.getYear();
        if (mesesSincronizarAnioAnterior > 0 && fecha.getMonthValue() <= mesesSincronizarAnioAnterior) {
            anios.add(anioActual - 1);
        }
        anios.add(anioActual);
        return anios;
    }

    /**
     * Tarea programada nocturna a las 00:00 hs (Horario de Argentina).
     * Cron estándar: segundo minuto hora día mes día-semana
     */
    @Scheduled(cron = "${app.sincronizacion.automatica.cron:0 0 0 * * *}", zone = "America/Argentina/Buenos_Aires")
    public void ejecutarSincronizacionNocturna() {
        if (!automatizacionHabilitada) {
            log.info("[CRON NOCTURNO] Sincronización automática deshabilitada por configuración (app.sincronizacion.automatica.enabled=false).");
            return;
        }

        if (!enEjecucion.compareAndSet(false, true)) {
            log.warn("[CRON NOCTURNO] Se intentó iniciar la sincronización programada pero ya hay un proceso en ejecución. Se omite este ciclo.");
            return;
        }

        List<Integer> aniosASincronizar = obtenerAniosASincronizar(LocalDate.now());
        log.info("[CRON NOCTURNO] ==========================================================================");
        log.info("[CRON NOCTURNO] Iniciando proceso automático de sincronización nocturna para los años {}", aniosASincronizar);
        log.info("[CRON NOCTURNO] ==========================================================================");

        long inicioTotal = System.currentTimeMillis();

        try {
            // 1. Sincronizar Comprobantes de Cuenta Corriente para todos los años de la ventana (antes de prestaciones)
            for (int anio : aniosASincronizar) {
                log.info("[CRON NOCTURNO] [1/3] Sincronizando comprobantes desde Gestión (año {})...", anio);
                ResumenSincronizacionDTO resComprobantes = ctaCteService.ejecutarSincronizacion(USUARIO_CRON, anio);
                if (resComprobantes != null && resComprobantes.isExito()) {
                    log.info("[CRON NOCTURNO] [1/3] Comprobantes {} finalizado con éxito: {} nuevos, {} omitidos, {} asociados actualizados.",
                            anio,
                            resComprobantes.getNuevosInsertados(),
                            resComprobantes.getExistentesOmitidos(),
                            resComprobantes.getAsociadosActualizados());
                } else {
                    String errorMsg = (resComprobantes != null) ? resComprobantes.getMensaje() : "Respuesta nula";
                    log.error("[CRON NOCTURNO] [1/3] Falló la sincronización de comprobantes {}: {}", anio, errorMsg);
                }
            }

            // 2. Sincronizar Prestaciones para todos los años de la ventana (con facturas ya presentes en cabecera)
            for (int anio : aniosASincronizar) {
                // 2a. Sanear primero importes de Internados en $0 preservando códigos internos de la clínica
                try {
                    ResumenRefrescoPrestacionesDTO resIntCero = prestacionesService.refrescarImportesInternadosCero(
                            USUARIO_CRON, anio, "INT_CERO_AUTO");
                    if (resIntCero != null && resIntCero.isExito()) {
                        log.info("[CRON NOCTURNO] [2/4] Refresco Internados $0 ({}): {} prestaciones valorizadas ({} campos).",
                                anio, resIntCero.getPrestacionesActualizadas(), resIntCero.getCamposActualizados());
                    } else if (resIntCero != null) {
                        log.warn("[CRON NOCTURNO] [2/4] Aviso refresco Internados $0 ({}): {}", anio, resIntCero.getMensaje());
                    }
                } catch (Exception exInt) {
                    log.warn("[CRON NOCTURNO] [2/4] Aviso al refrescar Internados $0 ({}): {}", anio, exInt.getMessage());
                }

                log.info("[CRON NOCTURNO] [2/4] Sincronizando prestaciones (ambulatorios e internaciones) para el año {}...", anio);
                ResumenSincronizacionPrestacionesDTO resPrestaciones = prestacionesService.sincronizar(USUARIO_CRON, anio);
                if (resPrestaciones != null && resPrestaciones.isExito()) {
                    log.info("[CRON NOCTURNO] [2/4] Prestaciones {} finalizado con éxito: {} nuevas, {} vinculadas, {} omitidas, {} actualizadas ({} campos), {} bloqueadas NC/ND, {} re-vinculadas, {} manuales detectadas.",
                            anio,
                            resPrestaciones.getNuevasInsertadas(),
                            resPrestaciones.getVinculadasCabecera(),
                            resPrestaciones.getExistentesOmitidas(),
                            resPrestaciones.getPrestacionesActualizadas(),
                            resPrestaciones.getCamposActualizados(),
                            resPrestaciones.getPrestacionesBloqueadasNcNd(),
                            resPrestaciones.getImportadasRevinculadas(),
                            resPrestaciones.getManualesCoincidentesDetectadas());
                } else {
                    String errorMsg = (resPrestaciones != null) ? resPrestaciones.getMensaje() : "Respuesta nula";
                    log.error("[CRON NOCTURNO] [2/4] Falló la sincronización de prestaciones {}: {}", anio, errorMsg);
                }
            }

            // 3. Sincronizar equivalencias de códigos de prestaciones desde Gestión (nom_conv_relaciones, preservando reglas MANUAL)
            if (equivalenciaCodigoService != null) {
                try {
                    log.info("[CRON NOCTURNO] [3/4] Sincronizando equivalencias de códigos de prestaciones desde Gestión...");
                    ResumenSincronizacionEquivalenciasDTO resEq = equivalenciaCodigoService.sincronizarDesdeGestion(USUARIO_CRON);
                    if (resEq != null && resEq.isExito()) {
                        log.info("[CRON NOCTURNO] [3/4] Equivalencias de códigos sincronizadas: {} activas de Gestión, {} manuales preservadas ({} ms).",
                                resEq.getTotalSincronizadasGestion(), resEq.getTotalManualesPreservadas(), resEq.getDuracionMs());
                    } else if (resEq != null) {
                        log.warn("[CRON NOCTURNO] [3/4] Aviso en equivalencias de códigos: {}", resEq.getMensaje());
                    }
                } catch (Exception exEq) {
                    log.warn("[CRON NOCTURNO] [3/4] Aviso al sincronizar equivalencias de códigos: {}", exEq.getMessage());
                }
            }

            // 4. Mantenimiento: Refrescar Vista Materializada y Calentar Caché
            log.info("[CRON NOCTURNO] [4/4] Ejecutando refresh de vista materializada y calentamiento de caché...");
            if (mvRefreshService != null) {
                try {
                    mvRefreshService.ejecutarRefresh();
                    log.info("[CRON NOCTURNO] [4/4] Vista materializada mv_ids_anulados actualizada.");
                } catch (Exception exMv) {
                    log.warn("[CRON NOCTURNO] [4/4] Aviso al refrescar vista materializada: {}", exMv.getMessage());
                }
            }

            if (cacheWarmingService != null) {
                try {
                    cacheWarmingService.calentarCacheAsincrono();
                    log.info("[CRON NOCTURNO] [4/4] Pre-calentamiento asíncrono de tablero iniciado.");
                } catch (Exception exCache) {
                    log.warn("[CRON NOCTURNO] [4/4] Aviso al pre-calentar caché: {}", exCache.getMessage());
                }
            }

            long duracionTotal = System.currentTimeMillis() - inicioTotal;
            log.info("[CRON NOCTURNO] ==========================================================================");
            log.info("[CRON NOCTURNO] Proceso nocturno completado exitosamente en {} ms (~{} seg).", duracionTotal, duracionTotal / 1000);
            log.info("[CRON NOCTURNO] ==========================================================================");

        } catch (Exception e) {
            log.error("[CRON NOCTURNO] Error no controlado durante la sincronización nocturna: {}", e.getMessage(), e);
        } finally {
            enEjecucion.set(false);
        }
    }

    /**
     * Permite conocer si actualmente la tarea programada está corriendo.
     */
    public boolean isEnEjecucion() {
        return enEjecucion.get();
    }
}
