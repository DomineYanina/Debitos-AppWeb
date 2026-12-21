package com.debitos.backend.service;

import com.debitos.backend.dto.CabeceraCandidataDTO;
import com.debitos.backend.dto.CambioEstadoResponse;
import com.debitos.backend.dto.DatosNotaDTO;
import com.debitos.backend.dto.DocumentoAsociadoDTO;
import com.debitos.backend.dto.FilaAjusteIvaResumenDTO;
import com.debitos.backend.dto.FilaHistorialDTO;
import com.debitos.backend.dto.GuardarParcialRequest;
import com.debitos.backend.dto.GuardarParcialResponseDTO;
import com.debitos.backend.dto.NuevaNotaCreditoRequest;
import com.debitos.backend.dto.NuevaNotaDebitoAjusteIvaRequest;
import com.debitos.backend.dto.NuevaNotaDebitoRequest;
import com.debitos.backend.dto.PrestacionAuditoriaDTO;
import com.debitos.backend.dto.PrestacionCatalogoDTO;
import com.debitos.backend.dto.RegistroAuditoriaDTO;
import com.debitos.backend.dto.ResultadoBusquedaDTO;
import com.debitos.backend.dto.importacion.HuellaArchivoDTO;
import com.debitos.backend.model.AmbLiquidado;
import com.debitos.backend.model.AmbLiquidadoManual;
import com.debitos.backend.model.ArchivoDebitoHuella;
import com.debitos.backend.model.ArchivoDebitoHuellaPrestacion;
import com.debitos.backend.model.Cabecera;
import com.debitos.backend.model.FacturaAnuladaManual;
import com.debitos.backend.model.NcAjusteDeIva;
import com.debitos.backend.model.NdAjusteDeIva;
import com.debitos.backend.model.NotaDeCredito;
import com.debitos.backend.model.NotaDeDebito;
import com.debitos.backend.model.Notificacion;
import com.debitos.backend.model.RegistroImputacion;
import com.debitos.backend.model.RegistroUsabilidad;
import com.debitos.backend.repository.AmbLiquidadoManualRepository;
import com.debitos.backend.repository.AmbLiquidadoRepository;
import com.debitos.backend.repository.ArchivoDebitoHuellaPrestacionRepository;
import com.debitos.backend.repository.ArchivoDebitoHuellaRepository;
import com.debitos.backend.repository.CabeceraRepository;
import com.debitos.backend.repository.ComprobanteAnuladoRepository;
import com.debitos.backend.repository.FacturaAnuladaManualRepository;
import com.debitos.backend.repository.NcAjusteDeIvaRepository;
import com.debitos.backend.repository.NdAjusteDeIvaRepository;
import com.debitos.backend.repository.NotaDeCreditoRepository;
import com.debitos.backend.repository.NotaDeDebitoRepository;
import com.debitos.backend.repository.RegistroImputacionRepository;
import com.debitos.backend.repository.RegistroUsabilidadRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AuditoriaService {

    private static final Logger log = LoggerFactory.getLogger(AuditoriaService.class);

    @Autowired
    private CabeceraRepository cabeceraRepository;

    @Autowired
    private AmbLiquidadoRepository ambLiquidadoRepository;

    @Autowired
    private NotaDeCreditoRepository notaDeCreditoRepository;

    @Autowired
    private NotaDeDebitoRepository notaDeDebitoRepository;

    @Autowired
    private NotificacionService notificacionService;

    @Autowired
    private NcAjusteDeIvaRepository ncAjusteDeIvaRepository;


    @Autowired
    private NdAjusteDeIvaRepository ndAjusteDeIvaRepository;

    @Autowired
    private RegistroUsabilidadRepository registroUsabilidadRepository;

    @Autowired
    private RegistroImputacionRepository registroImputacionRepository;

    @Autowired
    private AmbLiquidadoManualRepository ambLiquidadoManualRepository;

    @Autowired(required = false)
    private ComprobanteAnuladoRepository comprobanteAnuladoRepository;

    @Autowired(required = false)
    private FacturaAnuladaManualRepository facturaAnuladaManualRepository;

    @Autowired(required = false)
    private ArchivoDebitoHuellaRepository archivoDebitoHuellaRepository;

    @Autowired(required = false)
    private ArchivoDebitoHuellaPrestacionRepository archivoDebitoHuellaPrestacionRepository;

    @Autowired(required = false)
    @org.springframework.beans.factory.annotation.Qualifier("gestionJdbcTemplate")
    private org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate gestionJdbcTemplate;

    @Autowired(required = false)
    private com.debitos.backend.config.CacheConfig cacheConfig;

    private LocalDate parsearFecha(Object valor) {
        if (valor == null || valor.toString().trim().isEmpty()) {
            return LocalDate.now();
        }
        try {
            return LocalDate.parse(valor.toString().trim());
        } catch (Exception e) {
            try {
                return java.sql.Date.valueOf(valor.toString().trim()).toLocalDate();
            } catch (Exception ex) {
                return LocalDate.now();
            }
        }
    }

    private AmbLiquidado persistirPrestacionManual(RegistroAuditoriaDTO reg, Cabecera cabeceraOrigen, String usuario) {
        return persistirPrestacionManual(reg, cabeceraOrigen, usuario, null);
    }

    /**
     * @param manualesCache lista mutable compartida por todo el lote (se carga una sola vez y se va
     *                      completando con las nuevas); si es null se consulta en cada llamada.
     */
    private AmbLiquidado persistirPrestacionManual(RegistroAuditoriaDTO reg, Cabecera cabeceraOrigen, String usuario,
                                                   List<AmbLiquidado> manualesCache) {
        if (cabeceraOrigen != null && cabeceraOrigen.getId() != null) {
            LocalDate fechaParsed = parsearFecha(reg.getFecha());
            String codigoReg = reg.getCodigo() != null ? reg.getCodigo().trim() : "";
            String pacienteReg = reg.getPaciente() != null ? reg.getPaciente().trim() : "";

            // Una sola consulta: sólo las prestaciones manuales de la cabecera (antes: 1 exists por cada prestación de la factura)
            List<AmbLiquidado> existentes = manualesCache != null ? manualesCache
                    : ambLiquidadoRepository.findManualesByCabeceraId(cabeceraOrigen.getId());
            for (AmbLiquidado alExistente : existentes) {
                if (alExistente.getId() != null) {
                    String codEx = alExistente.getCodigo() != null ? alExistente.getCodigo().trim() : "";
                    String pacEx = alExistente.getPaciente() != null ? alExistente.getPaciente().trim() : "";
                    LocalDate fecEx = alExistente.getFecha();

                    if (codEx.equalsIgnoreCase(codigoReg) && pacEx.equalsIgnoreCase(pacienteReg)
                            && Objects.equals(fecEx, fechaParsed)) {
                        log.info("Prestación manual existente encontrada para cabecera {} y paciente {}. Reutilizando ID {}",
                                cabeceraOrigen.getId(), pacEx, alExistente.getId());
                        return alExistente;
                    }
                }
            }
        }

        AmbLiquidado alManual = new AmbLiquidado();
        alManual.setCabecera(cabeceraOrigen);
        alManual.setPaciente(reg.getPaciente());
        alManual.setCodigoCobertura(reg.getCobertura() != null && !reg.getCobertura().trim().isEmpty()
                ? reg.getCobertura().trim()
                : (cabeceraOrigen != null ? cabeceraOrigen.getCodigoCobertura() : null));
        alManual.setPlan(reg.getPlan());
        alManual.setCarnet(reg.getCarnet());
        alManual.setCodigo(reg.getCodigo());
        alManual.setDescripcion(reg.getDescripcion());
        alManual.setFecha(parsearFecha(reg.getFecha()));
        alManual.setCantidad(reg.getCantidad() != null && reg.getCantidad() > 0 ? reg.getCantidad() : 1);
        alManual.setTotalNeto(BigDecimal.ZERO);
        alManual.setIva(BigDecimal.ZERO);
        alManual.setCoseguro(BigDecimal.ZERO);
        alManual.setTotal(BigDecimal.ZERO);
        alManual.setTiporegistro(cabeceraOrigen != null ? cabeceraOrigen.getTiporegistro() : null);
        alManual = ambLiquidadoRepository.save(alManual);

        AmbLiquidadoManual alm = new AmbLiquidadoManual(alManual.getId(), usuario, ZonedDateTime.now(), "Prestación externa manual");
        ambLiquidadoManualRepository.save(alm);

        if (manualesCache != null) {
            manualesCache.add(alManual);
        }
        return alManual;
    }

    private void invalidarCacheTablero() {
        if (cacheConfig != null) {
            cacheConfig.desalojarCacheTablero();
        }
    }

    public static List<String> resolverTiposEquivalentes(String tipo) {
        if (tipo == null || tipo.trim().isEmpty()) return List.of();
        String t = tipo.trim().toUpperCase();
        return switch (t) {
            case "FC", "FAC", "FCE", "FCA", "FCB" -> List.of("FC", "FAC", "FCE", "FCA", "FCB");
            case "NC", "NCE", "NCA", "NCB" -> List.of("NC", "NCE", "NCA", "NCB");
            case "ND", "NDE", "NDA", "NDB" -> List.of("ND", "NDE", "NDA", "NDB");
            case "RC", "REC", "RCA", "RCB" -> List.of("RC", "REC", "RCA", "RCB");
            default -> List.of(t);
        };
    }

    public String obtenerTipoRegistro(String tipoFactura, String letra, int ptovta, int numero) {
        if (tipoFactura == null || tipoFactura.trim().isEmpty()) {
            return null;
        }
        List<String> tipos = resolverTiposEquivalentes(tipoFactura);
        return cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(tipos, letra, ptovta, numero)
                .stream()
                .findFirst()
                .map(Cabecera::getTiporegistro)
                .orElse(null);
    }

    public List<PrestacionAuditoriaDTO> obtenerPrestaciones(String facturaTipo, String letra, int ptovta, int numero) {
        String tipoUpper = facturaTipo != null ? facturaTipo.trim().toUpperCase() : "";
        List<String> tipos = resolverTiposEquivalentes(tipoUpper);
        return switch (tipoUpper) {
            case "FC", "FAC", "FCE" -> ambLiquidadoRepository.findPrestacionesPorFactura(tipos, letra, ptovta, numero);
            case "NC", "NCE" -> notaDeCreditoRepository.findPrestacionesPorNotaCredito(tipos, letra, ptovta, numero);
            case "ND", "NDE" -> notaDeDebitoRepository.findPrestacionesPorNotaDebito(tipos, letra, ptovta, numero);
            default -> throw new IllegalArgumentException("Tipo de documento desconocido: " + facturaTipo);
        };
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public ResultadoBusquedaDTO buscarUnificado(String tipo, String letra, Integer ptovta, int numero) {
        ResultadoBusquedaDTO resultado = null;
        String tipoUpper = tipo != null ? tipo.trim().toUpperCase() : "";
        List<String> tiposEquivalentes = resolverTiposEquivalentes(tipoUpper);
        int puntoVentaInt = ptovta != null ? ptovta : 0;
        String letraStr = letra != null ? letra.trim().toUpperCase() : "";
        Cabecera cabEncontrada = null;

        if ("RC".equals(tipoUpper)) {
            Optional<Cabecera> rcOpt = cabeceraRepository.findByTipoRcAndNumero(numero).stream().findFirst();
            if (rcOpt.isEmpty()) {
                return null;
            }
            cabEncontrada = rcOpt.get();
            resultado = new ResultadoBusquedaDTO();
            resultado.setTipoVista("ESTANDAR");
            resultado.setPrestaciones(Collections.emptyList());
        } else if ("NC".equals(tipoUpper) || "NCE".equals(tipoUpper)) {
            // 1. Primero busca en notadecredito
            try {
                Optional<Cabecera> cabOpt = cabeceraRepository.findByTipoAndLetraAndPtovtaAndNumero(tipoUpper, letraStr, puntoVentaInt, numero);
                if (cabOpt.isEmpty()) {
                    cabOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(tiposEquivalentes, letraStr, puntoVentaInt, numero).stream().findFirst();
                }
                if (cabOpt.isPresent()) {
                    Cabecera cab = cabOpt.get();
                    cabEncontrada = cab;
                    boolean tienePrestacionesEnNc = cab.getId() != null && notaDeCreditoRepository.existsByCabeceraId(cab.getId());
                    if (!tienePrestacionesEnNc) {
                        List<NotaDeCredito> candidatas = notaDeCreditoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_Numero(cab.getLetra(), cab.getPtovta(), cab.getNumero());
                        tienePrestacionesEnNc = candidatas.stream().anyMatch(nc -> {
                            Cabecera cNc = nc.getCabecera();
                            if (cNc == null) return false;
                            if (Objects.equals(cNc.getId(), cab.getId())) return true;
                            if (cab.getTipo() != null && !cab.getTipo().equalsIgnoreCase(cNc.getTipo())) return false;
                            if (cab.getFecha() != null && cNc.getFecha() != null) {
                                return cab.getFecha().getYear() == cNc.getFecha().getYear();
                            }
                            return false;
                        });
                    }
                    if (tienePrestacionesEnNc) {
                        List<PrestacionAuditoriaDTO> resultadosNc = obtenerPrestaciones(cab.getTipo(), letraStr, puntoVentaInt, numero);
                        if (resultadosNc != null && !resultadosNc.isEmpty()) {
                            resultado = ResultadoBusquedaDTO.dePrestaciones(resultadosNc);
                        }
                    }
                }
            } catch (Exception ignored) {}

            // Si se encontró en notadecredito, verificar si también tiene nc_ajustedeiva (NC Conjunta)
            if (resultado != null) {
                Optional<NcAjusteDeIva> ncIvaOpt = ncAjusteDeIvaRepository.findByLetraNcAndPtovtaNcAndNumeroNc(letraStr, puntoVentaInt, numero);
                if (ncIvaOpt.isPresent()) {
                    List<FilaAjusteIvaResumenDTO> filas = construirTablaResumenAjusteIva(ncIvaOpt.get());
                    resultado.setResumenAjusteIva(filas);
                }
            } else {
                // 2. Si no se encontró en notadecredito, busca en nc_ajustedeiva
                Optional<NcAjusteDeIva> ncIvaOpt = ncAjusteDeIvaRepository.findByLetraNcAndPtovtaNcAndNumeroNc(letraStr, puntoVentaInt, numero);
                if (ncIvaOpt.isPresent()) {
                    NcAjusteDeIva ncIva = ncIvaOpt.get();
                    List<FilaAjusteIvaResumenDTO> filas = construirTablaResumenAjusteIva(ncIva);
                    resultado = ResultadoBusquedaDTO.deAjusteIva(filas);
                }
            }
        } else if ("ND".equals(tipoUpper) || "NDE".equals(tipoUpper)) {
            // 1. Primero busca en notadedebito
            try {
                Optional<Cabecera> cabOpt = cabeceraRepository.findByTipoAndLetraAndPtovtaAndNumero(tipoUpper, letraStr, puntoVentaInt, numero);
                if (cabOpt.isEmpty()) {
                    cabOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(tiposEquivalentes, letraStr, puntoVentaInt, numero).stream().findFirst();
                }
                if (cabOpt.isPresent()) {
                    Cabecera cab = cabOpt.get();
                    cabEncontrada = cab;
                    boolean tienePrestacionesEnNd = cab.getId() != null && notaDeDebitoRepository.existsByCabeceraId(cab.getId());
                    if (!tienePrestacionesEnNd) {
                        List<NotaDeDebito> candidatas = notaDeDebitoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_Numero(cab.getLetra(), cab.getPtovta(), cab.getNumero());
                        tienePrestacionesEnNd = candidatas.stream().anyMatch(nd -> {
                            Cabecera cNd = nd.getCabecera();
                            if (cNd == null) return false;
                            if (Objects.equals(cNd.getId(), cab.getId())) return true;
                            if (cab.getTipo() != null && !cab.getTipo().equalsIgnoreCase(cNd.getTipo())) return false;
                            if (cab.getFecha() != null && cNd.getFecha() != null) {
                                return cab.getFecha().getYear() == cNd.getFecha().getYear();
                            }
                            return false;
                        });
                    }
                    if (tienePrestacionesEnNd) {
                        List<PrestacionAuditoriaDTO> resultadosNd = obtenerPrestaciones(cab.getTipo(), letraStr, puntoVentaInt, numero);
                        if (resultadosNd != null && !resultadosNd.isEmpty()) {
                            resultado = ResultadoBusquedaDTO.dePrestaciones(resultadosNd);
                        }
                    }
                }
            } catch (Exception ignored) {}

            // 2. Si no se encontró en notadedebito, busca en nd_ajustedeiva
            if (resultado == null) {
                Optional<NdAjusteDeIva> ndIvaOpt = ndAjusteDeIvaRepository.findByLetraNdAndPtovtaNdAndNumeroNd(letraStr, puntoVentaInt, numero);
                if (ndIvaOpt.isPresent()) {
                    NdAjusteDeIva ndIva = ndIvaOpt.get();
                    Optional<NcAjusteDeIva> ncIvaOpt = ncAjusteDeIvaRepository.findByLetraNcAndPtovtaNcAndNumeroNc(
                            ndIva.getLetraNc(), ndIva.getPtovtaNc(), ndIva.getNumeroNc()
                    );
                    if (ncIvaOpt.isPresent()) {
                        List<FilaAjusteIvaResumenDTO> filas = construirTablaResumenAjusteIva(ncIvaOpt.get());
                        resultado = ResultadoBusquedaDTO.deAjusteIva(filas);
                    } else {
                        List<FilaAjusteIvaResumenDTO> filas = construirTablaResumenDesdeNdIva(ndIva);
                        resultado = ResultadoBusquedaDTO.deAjusteIva(filas);
                    }
                }
            }
        }

        // Búsqueda para FC (FAC, FCE) u otros comprobantes
        if (resultado == null) {
            Optional<Cabecera> cabOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(tiposEquivalentes, letraStr, puntoVentaInt, numero).stream().findFirst();
            if (cabOpt.isPresent()) {
                Cabecera cab = cabOpt.get();
                cabEncontrada = cab;
                List<PrestacionAuditoriaDTO> resultados = obtenerPrestaciones(tipoUpper, letraStr, puntoVentaInt, numero);
                if (resultados != null && !resultados.isEmpty()) {
                    resultado = ResultadoBusquedaDTO.dePrestaciones(resultados);
                }
            }
        }

        if (resultado != null) {
            if (cabEncontrada == null) {
                cabEncontrada = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(tiposEquivalentes, letraStr, puntoVentaInt, numero).stream().findFirst().orElse(null);
            }
            if (cabEncontrada != null) {
                resultado.setIdCabecera(cabEncontrada.getId());
                resultado.setTipoDocumento(cabEncontrada.getTipo());
                resultado.setLetraDocumento(cabEncontrada.getLetra());
                resultado.setPuntoVentaDocumento(cabEncontrada.getPtovta());
                resultado.setNumeroDocumento(cabEncontrada.getNumero());
                resultado.setCodigoCobertura(cabEncontrada.getCodigoCobertura());
                resultado.setCobertura(cabEncontrada.getCobertura());
            }
        }

        return adjuntarVerificacionesEHistorial(resultado, tipoUpper, letraStr, puntoVentaInt, numero);
    }

    private ResultadoBusquedaDTO adjuntarVerificacionesEHistorial(ResultadoBusquedaDTO dto, String tipo, String letra, int ptovta, int numero) {
        if (dto == null) return null;

        try {
            if ("FC".equalsIgnoreCase(tipo) || "FAC".equalsIgnoreCase(tipo) || "FCE".equalsIgnoreCase(tipo)) {
                dto.setDocumentosCreadosInfo(obtenerNotasDeCreditoCreadasParaFC(letra, ptovta, numero));
            } else if ("NC".equalsIgnoreCase(tipo) || "NCE".equalsIgnoreCase(tipo)) {
                dto.setDocumentosCreadosInfo(obtenerNotasDeDebitoCreadasParaNC(letra, ptovta, numero));
                dto.setFacturasAsociadas(notaDeCreditoRepository.findFacturasAsociadasANc(letra, ptovta, numero));
            } else if ("ND".equalsIgnoreCase(tipo) || "NDE".equalsIgnoreCase(tipo)) {
                dto.setDocumentoCreadoInfo(obtenerNotaDeCreditoCreadaParaND(letra, ptovta, numero));
            }
        } catch (Exception e) {
            log.warn("No se pudieron adjuntar documentos creados para {} {}-{}-{}: {}", tipo, letra, ptovta, numero, e.getMessage());
        }

        try {
            dto.setHistorialComprobantes(obtenerHistorialComprobantes(tipo, letra, ptovta, numero));
        } catch (Exception e) {
            log.warn("No se pudo adjuntar historial de comprobantes para {} {}-{}-{}: {}", tipo, letra, ptovta, numero, e.getMessage());
        }

        return dto;
    }

    private List<FilaAjusteIvaResumenDTO> construirTablaResumenAjusteIva(NcAjusteDeIva ncIva) {
        List<FilaAjusteIvaResumenDTO> filas = new ArrayList<>();

        // 1. Fila FC (Factura madre)
        Object[] totalesFcObj = ambLiquidadoRepository.findTotalesFacturaMadre(ncIva.getLetraFc(), ncIva.getPtovtaFc(), ncIva.getNumeroFc());
        String periodoFcStr = "";
        BigDecimal netoFc = BigDecimal.ZERO;
        BigDecimal ivaFc = BigDecimal.ZERO;

        if (totalesFcObj != null && totalesFcObj.length > 0) {
            Object rowObj = totalesFcObj[0];
            if (rowObj instanceof Object[] row) {
                if (row[0] != null) periodoFcStr = row[0].toString();
                if (row[1] != null) netoFc = new BigDecimal(row[1].toString());
                if (row[2] != null) ivaFc = new BigDecimal(row[2].toString());
            }
        }

        FilaAjusteIvaResumenDTO filaFc = new FilaAjusteIvaResumenDTO(
                ncIva.getTipoFc(),
                ncIva.getLetraFc(),
                ncIva.getPtovtaFc(),
                ncIva.getNumeroFc(),
                periodoFcStr,
                netoFc,
                ncIva.getPorcIva(),
                ivaFc
        );
        filas.add(filaFc);

        // 2. Fila NC (Nota de Crédito) - obtenida de su Cabecera
        Cabecera cabNc = ncIva.getCabecera();
        String tipoNc = cabNc != null ? cabNc.getTipo() : "NC";
        String letraNc = cabNc != null ? cabNc.getLetra() : "";
        Integer ptovtaNc = cabNc != null ? cabNc.getPtovta() : null;
        Integer numeroNc = cabNc != null ? cabNc.getNumero() : null;
        String fechaNcStr = (cabNc != null && cabNc.getFecha() != null)
                ? cabNc.getFecha().toString()
                : (ncIva.getFechaRegistro() != null ? ncIva.getFechaRegistro().toString().split("T")[0] : "");

        FilaAjusteIvaResumenDTO filaNc = new FilaAjusteIvaResumenDTO(
                tipoNc,
                letraNc,
                ptovtaNc,
                numeroNc,
                fechaNcStr,
                ncIva.getNeto(),
                ncIva.getPorcIva(),
                ncIva.getIva()
        );
        filas.add(filaNc);

        // 3. Fila ND (Nota de Débito)
        Optional<NdAjusteDeIva> ndOpt = (letraNc != null && ptovtaNc != null && numeroNc != null)
                ? ndAjusteDeIvaRepository.findByLetraNcAndPtovtaNcAndNumeroNc(letraNc, ptovtaNc, numeroNc)
                : Optional.empty();

        if (ndOpt.isPresent()) {
            NdAjusteDeIva ndIva = ndOpt.get();
            Cabecera cabNd = ndIva.getCabecera();
            String tipoNd = cabNd != null ? cabNd.getTipo() : "ND";
            String letraNd = cabNd != null ? cabNd.getLetra() : "";
            Integer ptovtaNd = cabNd != null ? cabNd.getPtovta() : null;
            Integer numeroNd = cabNd != null ? cabNd.getNumero() : null;
            String fechaNdStr = (cabNd != null && cabNd.getFecha() != null)
                    ? cabNd.getFecha().toString()
                    : (ndIva.getFechaRegistro() != null ? ndIva.getFechaRegistro().toString().split("T")[0] : "");

            FilaAjusteIvaResumenDTO filaNd = new FilaAjusteIvaResumenDTO(
                    tipoNd,
                    letraNd,
                    ptovtaNd,
                    numeroNd,
                    fechaNdStr,
                    ndIva.getNeto(),
                    ndIva.getPorcIva(),
                    ndIva.getIva()
            );
            filas.add(filaNd);
        } else {
            FilaAjusteIvaResumenDTO filaNd = new FilaAjusteIvaResumenDTO(
                    "ND", "", null, null, "", null, null, null
            );
            filas.add(filaNd);
        }

        return filas;
    }

    private List<FilaAjusteIvaResumenDTO> construirTablaResumenDesdeNdIva(NdAjusteDeIva ndIva) {
        List<FilaAjusteIvaResumenDTO> filas = new ArrayList<>();

        // 1. Fila FC vacía
        filas.add(new FilaAjusteIvaResumenDTO("FC", "", null, null, "", null, null, null));

        // 2. Fila NC con datos mínimos de la NC padre almacenados en ndIva
        filas.add(new FilaAjusteIvaResumenDTO(ndIva.getTipoNc(), ndIva.getLetraNc(), ndIva.getPtovtaNc(), ndIva.getNumeroNc(), "", null, null, null));

        // 3. Fila ND
        Cabecera cabNd = ndIva.getCabecera();
        String tipoNd = cabNd != null ? cabNd.getTipo() : "ND";
        String letraNd = cabNd != null ? cabNd.getLetra() : "";
        Integer ptovtaNd = cabNd != null ? cabNd.getPtovta() : null;
        Integer numeroNd = cabNd != null ? cabNd.getNumero() : null;
        String fechaNdStr = (cabNd != null && cabNd.getFecha() != null)
                ? cabNd.getFecha().toString()
                : (ndIva.getFechaRegistro() != null ? ndIva.getFechaRegistro().toString().split("T")[0] : "");

        filas.add(new FilaAjusteIvaResumenDTO(
                tipoNd,
                letraNd,
                ptovtaNd,
                numeroNd,
                fechaNdStr,
                ndIva.getNeto(),
                ndIva.getPorcIva(),
                ndIva.getIva()
        ));

        return filas;
    }

    private Optional<NdAjusteDeIva> buscarNdAjusteDeIvaSeguro(Cabecera c) {
        if (c == null) return Optional.empty();
        try {
            if (c.getId() != null) {
                Optional<NdAjusteDeIva> opt = ndAjusteDeIvaRepository.findByCabecera_Id(c.getId());
                if (opt.isPresent()) return opt;
            }
        } catch (Exception e) {
            log.debug("Aviso al buscar NdAjusteDeIva por cabecera_id: {}", e.getMessage());
        }
        try {
            if (c.getLetra() != null && c.getPtovta() != null && c.getNumero() != null) {
                return ndAjusteDeIvaRepository.findByLetraNdAndPtovtaNdAndNumeroNd(c.getLetra(), c.getPtovta(), c.getNumero());
            }
        } catch (Exception e) {
            log.debug("Aviso al buscar NdAjusteDeIva por datos de comprobante: {}", e.getMessage());
        }
        return Optional.empty();
    }

    private Optional<NcAjusteDeIva> buscarNcAjusteDeIvaSeguro(Cabecera c) {
        if (c == null) return Optional.empty();
        try {
            if (c.getId() != null) {
                Optional<NcAjusteDeIva> opt = ncAjusteDeIvaRepository.findByCabecera_Id(c.getId());
                if (opt.isPresent()) return opt;
            }
        } catch (Exception e) {
            log.debug("Aviso al buscar NcAjusteDeIva por cabecera_id: {}", e.getMessage());
        }
        try {
            if (c.getLetra() != null && c.getPtovta() != null && c.getNumero() != null) {
                return ncAjusteDeIvaRepository.findByLetraNcAndPtovtaNcAndNumeroNc(c.getLetra(), c.getPtovta(), c.getNumero());
            }
        } catch (Exception e) {
            log.debug("Aviso al buscar NcAjusteDeIva por datos de comprobante: {}", e.getMessage());
        }
        return Optional.empty();
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public List<FilaHistorialDTO> obtenerHistorialComprobantes(String tipo, String letra, Integer ptovta, int numero) {
        List<FilaHistorialDTO> historial = new ArrayList<>();
        String tipoUpper = tipo != null ? tipo.trim().toUpperCase() : "";

        Optional<Cabecera> cabeceraActualOpt;
        if ("RC".equalsIgnoreCase(tipoUpper)) {
            cabeceraActualOpt = cabeceraRepository.findByTipoRcAndNumero(numero).stream().findFirst();
        } else {
            List<String> tiposEquivalentes = resolverTiposEquivalentes(tipoUpper);
            String letraStr = letra != null ? letra.trim().toUpperCase() : "";
            int puntoVentaInt = ptovta != null ? ptovta : 0;
            cabeceraActualOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(tiposEquivalentes, letraStr, puntoVentaInt, numero)
                    .stream().findFirst();
        }

        if (cabeceraActualOpt.isEmpty()) {
            return historial;
        }

        Cabecera cabeceraActual = cabeceraActualOpt.get();

        // 1. Ascenso por 'asociado' para localizar la raíz real o la Factura Madre
        Cabecera cursor = cabeceraActual;
        Set<Long> visitadosAsc = new HashSet<>();
        if (cursor.getId() != null) visitadosAsc.add(cursor.getId());
        while (cursor.getAsociado() != null && !cursor.getAsociado().equals(cursor.getId())) {
            Optional<Cabecera> padreOpt = cabeceraRepository.findById(cursor.getAsociado());
            if (padreOpt.isEmpty()) break;
            cursor = padreOpt.get();
            if (cursor.getId() != null && !visitadosAsc.add(cursor.getId())) break;
            if (Cabecera.esFactura(cursor.getTipo())) {
                break;
            }
        }

        final Cabecera cabeceraRaizCandidata = cursor;
        final Long idRaizCandidata = cursor.getId();

        Long grupoId = cursor.getAsociadogrupo();
        if (grupoId == null || grupoId == 0L) {
            grupoId = cursor.getGrupo();
        }
        if (grupoId == null || grupoId == 0L) {
            grupoId = cursor.getAsociado();
        }
        if (grupoId == null || grupoId == 0L) {
            grupoId = cursor.getId();
        }

        List<Cabecera> familia = (grupoId != null && grupoId != 0L)
                ? new ArrayList<>(cabeceraRepository.findByAsociadogrupo(grupoId))
                : new ArrayList<>();

        if (familia.isEmpty() && grupoId != null && grupoId != 0L) {
            familia = new ArrayList<>(cabeceraRepository.findByGrupoOrAsociadogrupoOrId(grupoId));
        }

        if (familia.stream().noneMatch(c -> Objects.equals(c.getId(), cabeceraActual.getId()))) {
            familia.add(cabeceraActual);
        }
        if (idRaizCandidata != null && familia.stream().noneMatch(c -> Objects.equals(c.getId(), idRaizCandidata))) {
            familia.add(cabeceraRaizCandidata);
        }

        // 2. Descenso transitivo por 'asociado': cargar documentos sueltos que apunten a cualquier miembro
        Set<Long> idsFamilia = familia.stream().map(Cabecera::getId).filter(Objects::nonNull).collect(Collectors.toSet());
        Set<Long> idsConocidos = new HashSet<>(idsFamilia);
        List<Long> aExplorar = new ArrayList<>(idsFamilia);
        while (!aExplorar.isEmpty()) {
            List<Cabecera> hijosDirectos = cabeceraRepository.findByAsociadoIn(aExplorar);
            aExplorar.clear();
            for (Cabecera h : hijosDirectos) {
                if (h.getId() != null && idsConocidos.add(h.getId())) {
                    familia.add(h);
                    aExplorar.add(h.getId());
                }
            }
        }

        // Buscar la Cabecera Raíz (Factura Madre Nivel 0): FC / FAC / FCE
        Cabecera raiz = familia.stream()
                .filter(c -> "FC".equalsIgnoreCase(resolverTipoBase(c.getTipo())))
                .min((c1, c2) -> {
                    boolean c1Self = c1.getAsociado() != null && c1.getAsociado().equals(c1.getId());
                    boolean c2Self = c2.getAsociado() != null && c2.getAsociado().equals(c2.getId());
                    if (c1Self != c2Self) return c1Self ? -1 : 1;
                    if (c1.getFecha() != null && c2.getFecha() != null) {
                        int comp = c1.getFecha().compareTo(c2.getFecha());
                        if (comp != 0) return comp;
                    }
                    return c1.getId().compareTo(c2.getId());
                })
                .orElse(null);

        if (raiz == null) {
            raiz = "FC".equalsIgnoreCase(resolverTipoBase(cabeceraActual.getTipo())) ? cabeceraActual :
                    familia.stream()
                            .filter(c -> !"RC".equalsIgnoreCase(resolverTipoBase(c.getTipo())))
                            .min((c1, c2) -> {
                                if (c1.getFecha() != null && c2.getFecha() != null) {
                                    int comp = c1.getFecha().compareTo(c2.getFecha());
                                    if (comp != 0) return comp;
                                }
                                return c1.getId().compareTo(c2.getId());
                            })
                            .orElse(cabeceraActual);
        }

        // 1. Fila FC (Factura madre) — Nivel 0
        Object[] totalesFcObj = ambLiquidadoRepository.findTotalesFacturaMadre(raiz.getLetra(), raiz.getPtovta(), raiz.getNumero());
        String periodoFcStr = raiz.getPeriodo() != null ? raiz.getPeriodo().toString() : "";
        BigDecimal netoFc = BigDecimal.ZERO;
        BigDecimal ivaFc = BigDecimal.ZERO;
        if (totalesFcObj != null && totalesFcObj.length > 0) {
            Object rowObj = totalesFcObj[0];
            if (rowObj instanceof Object[] row) {
                if (row[0] != null && periodoFcStr.isEmpty()) periodoFcStr = row[0].toString();
                if (row[1] != null) netoFc = new BigDecimal(row[1].toString());
                if (row.length > 2 && row[2] != null) ivaFc = new BigDecimal(row[2].toString());
            } else {
                if (totalesFcObj[0] != null && periodoFcStr.isEmpty()) periodoFcStr = totalesFcObj[0].toString();
                if (totalesFcObj.length > 1 && totalesFcObj[1] != null) netoFc = new BigDecimal(totalesFcObj[1].toString());
                if (totalesFcObj.length > 2 && totalesFcObj[2] != null) ivaFc = new BigDecimal(totalesFcObj[2].toString());
            }
        }
        if (netoFc.compareTo(BigDecimal.ZERO) == 0 && raiz.getDebe() != null && raiz.getDebe().compareTo(BigDecimal.ZERO) > 0) {
            netoFc = raiz.getDebe();
        }

        boolean esRcRaiz = "RC".equalsIgnoreCase(resolverTipoBase(raiz.getTipo()));
        FilaHistorialDTO filaFc = new FilaHistorialDTO(
                raiz.getTipo() != null ? raiz.getTipo() : "FC",
                esRcRaiz ? null : raiz.getLetra(),
                esRcRaiz ? null : raiz.getPtovta(),
                raiz.getNumero(),
                periodoFcStr,
                netoFc
        );
        filaFc.setNivel(0);
        filaFc.setMontoIva(ivaFc);
        filaFc.setIdGrupo(grupoId != null && grupoId != 0L ? grupoId : (raiz.getAsociadogrupo() != null ? raiz.getAsociadogrupo() : (raiz.getGrupo() != null ? raiz.getGrupo() : raiz.getId())));
        filaFc.setIdEstado(raiz.getIdEstado() != null ? raiz.getIdEstado() : 1);
        filaFc.setIdCabecera(raiz.getId());
        boolean tienePrestacionesFc = raiz.getId() != null && ambLiquidadoRepository.existsByCabeceraId(raiz.getId());
        if (!tienePrestacionesFc && raiz.getLetra() != null && raiz.getPtovta() != null && raiz.getNumero() != null) {
            tienePrestacionesFc = !ambLiquidadoRepository.findPrestacionesPorFactura(raiz.getLetra(), raiz.getPtovta(), raiz.getNumero()).isEmpty();
        }
        filaFc.setTienePrestaciones(tienePrestacionesFc);
        historial.add(filaFc);

        // 2. Construir mapa de hijos directos en memoria usando la columna asociado
        Map<Long, List<Cabecera>> hijosPorPadre = new LinkedHashMap<>();

        for (Cabecera c : familia) {
            if (Objects.equals(c.getId(), raiz.getId())) continue;

            Long pId = c.getAsociado();
            // Si el asociado apunta a sí mismo:
            if (pId != null && pId.equals(c.getId())) {
                pId = null;
            }
            final Long padreId = pId;

            if (padreId != null) {
                hijosPorPadre.computeIfAbsent(padreId, k -> new ArrayList<>()).add(c);
            } else {
                // Si asociado es nulo:
                // 1) Si es un RC sin asociado explícito, es hijo directo de la raíz (Factura Madre o ND raíz)
                if ("RC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))) {
                    hijosPorPadre.computeIfAbsent(raiz.getId(), k -> new ArrayList<>()).add(c);
                } else {
                    // 2) Fallback relacional si asociado es null (para compatibilidad de registros históricos):
                    Long padreRelacional = null;
                    if ("ND".equalsIgnoreCase(resolverTipoBase(c.getTipo()))) {
                        for (Cabecera candNc : familia) {
                            if ("NC".equalsIgnoreCase(resolverTipoBase(candNc.getTipo()))) {
                                boolean vinculadoPorNd = notaDeDebitoRepository.findByCabecera_Id(c.getId()).stream()
                                        .anyMatch(ndItem -> {
                                            try {
                                                return ndItem.getNotaDeCreditoPadre() != null
                                                        && ndItem.getNotaDeCreditoPadre().getCabecera() != null
                                                        && Objects.equals(ndItem.getNotaDeCreditoPadre().getCabecera().getId(), candNc.getId());
                                            } catch (Exception e) {
                                                return false;
                                            }
                                        });
                                if (vinculadoPorNd) {
                                    padreRelacional = candNc.getId();
                                    break;
                                }
                                Optional<NdAjusteDeIva> ndIvaOpt = buscarNdAjusteDeIvaSeguro(c);
                                if (ndIvaOpt.isPresent()) {
                                    NdAjusteDeIva ndIva = ndIvaOpt.get();
                                    if (Objects.equals(ndIva.getLetraNc(), candNc.getLetra())
                                            && Objects.equals(ndIva.getPtovtaNc(), candNc.getPtovta())
                                            && Objects.equals(ndIva.getNumeroNc(), candNc.getNumero())) {
                                        padreRelacional = candNc.getId();
                                        break;
                                    }
                                }
                            }
                        }
                    } else if ("NC".equalsIgnoreCase(resolverTipoBase(c.getTipo()))) {
                        for (Cabecera candNd : familia) {
                            if ("ND".equalsIgnoreCase(resolverTipoBase(candNd.getTipo()))) {
                                boolean vinculadoPorNcNd = notaDeCreditoRepository.findByCabecera_Id(c.getId()).stream()
                                        .anyMatch(ncItem -> {
                                            try {
                                                return ncItem.getNotaDeDebitoPadre() != null
                                                        && ncItem.getNotaDeDebitoPadre().getCabecera() != null
                                                        && Objects.equals(ncItem.getNotaDeDebitoPadre().getCabecera().getId(), candNd.getId());
                                            } catch (Exception e) {
                                                return false;
                                            }
                                        });
                                if (vinculadoPorNcNd) {
                                    padreRelacional = candNd.getId();
                                    break;
                                }
                            }
                        }
                    }

                    if (padreRelacional != null) {
                        hijosPorPadre.computeIfAbsent(padreRelacional, k -> new ArrayList<>()).add(c);
                    } else {
                        // 3) Si no tiene asociado ni relación específica, es hijo directo de la raíz (Factura Madre / Comprobante Raíz)
                        hijosPorPadre.computeIfAbsent(raiz.getId(), k -> new ArrayList<>()).add(c);
                    }
                }
            }
        }

        // Ordenar hijos por fecha ASC, número ASC, id ASC dentro de cada padre
        for (List<Cabecera> listaHijos : hijosPorPadre.values()) {
            listaHijos.sort((c1, c2) -> {
                if (c1.getFecha() != null && c2.getFecha() != null) {
                    int comp = c1.getFecha().compareTo(c2.getFecha());
                    if (comp != 0) return comp;
                }
                if (c1.getNumero() != null && c2.getNumero() != null) {
                    int comp = c1.getNumero().compareTo(c2.getNumero());
                    if (comp != 0) return comp;
                }
                if (c1.getId() != null && c2.getId() != null) {
                    return c1.getId().compareTo(c2.getId());
                }
                return 0;
            });
        }

        // 3. Recorrido en profundidad recursivo a partir de la raíz
        Set<Long> visitados = new HashSet<>();
        if (raiz.getId() != null) {
            visitados.add(raiz.getId());
        }

        recorrerHistorialRecursivo(raiz.getId(), 1, hijosPorPadre, historial, visitados, familia);

        // Seguridad: agregar cualquier miembro de la familia no visitado
        for (Cabecera c : familia) {
            if (c.getId() != null && !visitados.contains(c.getId())) {
                visitados.add(c.getId());
                FilaHistorialDTO fila = mapearCabeceraAFilaHistorial(c, 1, familia);
                historial.add(fila);
            }
        }

        // 4. Detección y marcado de comprobantes anulados y anuladores
        detectarMarcasAnulacionEnHistorial(historial, familia, hijosPorPadre, raiz);

        // 5. Detección y marcado de solicitudes de anulación y reversión pendientes
        detectarSolicitudesAnulacionPendientes(historial);
        detectarSolicitudesReversionPendientes(historial);

        return historial;
    }

    private void recorrerHistorialRecursivo(Long padreId, int nivel,
                                            Map<Long, List<Cabecera>> hijosPorPadre,
                                            List<FilaHistorialDTO> historial,
                                            Set<Long> visitados,
                                            List<Cabecera> familia) {
        if (padreId == null) return;
        List<Cabecera> hijos = hijosPorPadre.get(padreId);
        if (hijos == null || hijos.isEmpty()) return;

        for (Cabecera hijo : hijos) {
            if (hijo.getId() != null && visitados.contains(hijo.getId())) continue;
            if (hijo.getId() != null) visitados.add(hijo.getId());

            FilaHistorialDTO fila = mapearCabeceraAFilaHistorial(hijo, nivel, familia);
            historial.add(fila);

            // Si es una NC con Ajuste de IVA (exclusiva o conjunta), verificar si tiene ND de ajuste IVA hija en memoria o repositorio
            boolean tieneAjusteIvaNc = "NC".equalsIgnoreCase(resolverTipoBase(hijo.getTipo())) && (
                    "IVA".equalsIgnoreCase(fila.getOrigenTipo()) ||
                    (fila.getPorcentajeIva() != null && fila.getMontoIva() != null && fila.getMontoIva().compareTo(BigDecimal.ZERO) > 0)
            );
            if (tieneAjusteIvaNc) {
                boolean tieneNdIvaHija = familia.stream().anyMatch(c -> {
                    if (!"ND".equalsIgnoreCase(resolverTipoBase(c.getTipo()))) return false;
                    Optional<NdAjusteDeIva> ndIvaOpt = buscarNdAjusteDeIvaSeguro(c);
                    if (ndIvaOpt.isPresent()) {
                        NdAjusteDeIva ndIva = ndIvaOpt.get();
                        return Objects.equals(ndIva.getLetraNc(), hijo.getLetra())
                                && Objects.equals(ndIva.getPtovtaNc(), hijo.getPtovta())
                                && Objects.equals(ndIva.getNumeroNc(), hijo.getNumero());
                    }
                    return false;
                });

                if (!tieneNdIvaHija && hijo.getLetra() != null && hijo.getPtovta() != null && hijo.getNumero() != null) {
                    tieneNdIvaHija = ndAjusteDeIvaRepository.findByLetraNcAndPtovtaNcAndNumeroNc(hijo.getLetra(), hijo.getPtovta(), hijo.getNumero()).isPresent();
                }

                if (!tieneNdIvaHija) {
                    // Agregar placeholder de ND de ajuste IVA pendiente
                    FilaHistorialDTO placeholderNd = new FilaHistorialDTO("ND", "", null, null, "", null);
                    placeholderNd.setNivel(nivel + 1);
                    placeholderNd.setOrigenTipo("IVA");
                    placeholderNd.setPlaceholderNdAjusteIva(true);
                    placeholderNd.setPorcentajeIva(fila.getPorcentajeIva());
                    placeholderNd.setMontoIva(fila.getMontoIva());
                    historial.add(placeholderNd);
                }
            }

            // Continuar navegando los hijos de este comprobante
            if (hijo.getId() != null) {
                recorrerHistorialRecursivo(hijo.getId(), nivel + 1, hijosPorPadre, historial, visitados, familia);
            }
        }
    }

    private void detectarMarcasAnulacionEnHistorial(List<FilaHistorialDTO> historial,
                                                    List<Cabecera> familia,
                                                    Map<Long, List<Cabecera>> hijosPorPadre,
                                                    Cabecera raiz) {
        if (historial == null || historial.isEmpty()) return;

        // 1. Obtener IDs formalmente registrados como anulados, anuladores y desanulados manualmente en la BD
        Set<Long> idsAnuladosBd = new HashSet<>();
        Set<Long> idsAnuladoresBd = new HashSet<>();
        Set<Long> idsDesanuladosManual = new HashSet<>();
        if (comprobanteAnuladoRepository != null) {
            try {
                List<Long> ids = comprobanteAnuladoRepository.findIdsCabeceraAnulados();
                if (ids != null) idsAnuladosBd.addAll(ids);
            } catch (Exception e) {
                log.warn("No se pudieron cargar IDs desde comprobanteAnuladoRepository: {}", e.getMessage());
            }
        }
        if (facturaAnuladaManualRepository != null) {
            try {
                List<Long> idsManual = facturaAnuladaManualRepository.findIdsCabeceraAnuladasManual();
                if (idsManual != null) idsAnuladosBd.addAll(idsManual);
            } catch (Exception e) {
                log.warn("No se pudieron cargar IDs desde facturaAnuladaManualRepository: {}", e.getMessage());
            }
            try {
                List<Long> idsAnuladores = facturaAnuladaManualRepository.findIdsCabeceraAnuladoresManual();
                if (idsAnuladores != null) idsAnuladoresBd.addAll(idsAnuladores);
            } catch (Exception e) {
                log.warn("No se pudieron cargar IDs anuladores desde facturaAnuladaManualRepository: {}", e.getMessage());
            }
            try {
                List<Long> idsDesanulados = facturaAnuladaManualRepository.findIdsCabeceraDesanuladasManual();
                if (idsDesanulados != null) idsDesanuladosManual.addAll(idsDesanulados);
            } catch (Exception e) {
                log.warn("No se pudieron cargar IDs desanulados desde facturaAnuladaManualRepository: {}", e.getMessage());
            }
        }

        // Prioridad de desanulación explícita: un comprobante revertido manualmente (anulada = false)
        // prevalece sobre comprobantes_anulados y sobre la detección automática de pares.
        idsAnuladosBd.removeAll(idsDesanuladosManual);

        // Prioridad de contrapartida: Si un comprobante está explícitamente registrado como ANULADOR
        // en facturas_anuladas_manual, nunca debe tratarse como un comprobante anulado (incluso si
        // figuraba históricamente en comprobantes_anulados).
        idsAnuladosBd.removeAll(idsAnuladoresBd);

        // Mapas auxiliares para acceso O(1)
        Map<Long, Cabecera> cabeceraMap = (familia != null)
                ? familia.stream().filter(c -> c.getId() != null).collect(Collectors.toMap(Cabecera::getId, c -> c, (a, b) -> a))
                : Collections.emptyMap();
        Map<Long, FilaHistorialDTO> filaPorId = historial.stream()
                .filter(f -> f.getIdCabecera() != null)
                .collect(Collectors.toMap(FilaHistorialDTO::getIdCabecera, f -> f, (a, b) -> a));

        // 2. Detección de pares dinámicos con clave canónica única (evita procesar A->B y B->A)
        Set<String> paresProcesados = new HashSet<>();

        if (hijosPorPadre != null) {
            for (Map.Entry<Long, List<Cabecera>> entry : hijosPorPadre.entrySet()) {
                Long padreId = entry.getKey();
                List<Cabecera> hijos = entry.getValue();
                if (padreId == null || hijos == null || hijos.isEmpty()) continue;

                Cabecera padre = cabeceraMap.get(padreId);
                FilaHistorialDTO filaPadre = filaPorId.get(padreId);
                if (padre == null || filaPadre == null) continue;

                String tipoPadre = resolverTipoBase(padre.getTipo());

                for (Cabecera hijo : hijos) {
                    if (hijo == null || hijo.getId() == null) continue;
                    FilaHistorialDTO filaHijo = filaPorId.get(hijo.getId());
                    if (filaHijo == null) continue;

                    long minId = Math.min(padre.getId(), hijo.getId());
                    long maxId = Math.max(padre.getId(), hijo.getId());
                    String parKey = minId + "_" + maxId;
                    if (paresProcesados.contains(parKey)) {
                        continue;
                    }

                    // Si alguno de los documentos del par fue revertido explícitamente (anulada = false),
                    // no debe volver a anularse automáticamente ni marcarse como anulador.
                    if (idsDesanuladosManual.contains(padre.getId()) || idsDesanuladosManual.contains(hijo.getId())) {
                        continue;
                    }

                    String tipoHijo = resolverTipoBase(hijo.getTipo());

                    // Caso 1: NC <-> ND (o viceversa)
                    // Caso 2: FC <-> NC (o viceversa)
                    boolean esParCandidato = ("NC".equalsIgnoreCase(tipoPadre) && "ND".equalsIgnoreCase(tipoHijo))
                            || ("ND".equalsIgnoreCase(tipoPadre) && "NC".equalsIgnoreCase(tipoHijo))
                            || ("FC".equalsIgnoreCase(tipoPadre) && "NC".equalsIgnoreCase(tipoHijo))
                            || ("NC".equalsIgnoreCase(tipoPadre) && "FC".equalsIgnoreCase(tipoHijo));

                    if (!esParCandidato) continue;

                    BigDecimal montoPadre = resolverMontoComparacion(filaPadre, padre);
                    BigDecimal montoHijo = resolverMontoComparacion(filaHijo, hijo);

                    if (montoPadre.compareTo(BigDecimal.ZERO) > 0 && montoPadre.compareTo(montoHijo) == 0) {
                        boolean esParNcNd = ("NC".equalsIgnoreCase(tipoPadre) && "ND".equalsIgnoreCase(tipoHijo))
                                || ("ND".equalsIgnoreCase(tipoPadre) && "NC".equalsIgnoreCase(tipoHijo));

                        long diffDias = (padre.getFecha() != null && hijo.getFecha() != null)
                                ? Math.abs(java.time.temporal.ChronoUnit.DAYS.between(padre.getFecha(), hijo.getFecha()))
                                : 0;

                        // Si es NC <-> ND (anulación de nota de crédito por nota de débito o viceversa),
                        // no hay límite de días (puede anularse meses después).
                        // Si es FC <-> NC, se conserva la ventana de 15 días o comprobación explícita.
                        if (esParNcNd || diffDias <= 15) {
                            paresProcesados.add(parKey);

                            // Determinar quién es ANULADO y quién es ANULADOR
                            Cabecera cabAnulado;
                            Cabecera cabAnulador;
                            FilaHistorialDTO filaAnulado;
                            FilaHistorialDTO filaAnulador;
                            String tipoAnulado;
                            String tipoAnulador;

                            if ("FC".equalsIgnoreCase(tipoPadre) && "NC".equalsIgnoreCase(tipoHijo)) {
                                cabAnulado = padre; filaAnulado = filaPadre; tipoAnulado = tipoPadre;
                                cabAnulador = hijo; filaAnulador = filaHijo; tipoAnulador = tipoHijo;
                            } else if ("NC".equalsIgnoreCase(tipoPadre) && "FC".equalsIgnoreCase(tipoHijo)) {
                                cabAnulado = hijo; filaAnulado = filaHijo; tipoAnulado = tipoHijo;
                                cabAnulador = padre; filaAnulador = filaPadre; tipoAnulador = tipoPadre;
                            } else {
                                // Par NC <-> ND:
                                // 1) Si uno está formalmente en BD como anulado y el otro como anulador:
                                if (idsAnuladosBd.contains(padre.getId()) || idsAnuladoresBd.contains(hijo.getId())) {
                                    cabAnulado = padre; filaAnulado = filaPadre; tipoAnulado = tipoPadre;
                                    cabAnulador = hijo; filaAnulador = filaHijo; tipoAnulador = tipoHijo;
                                } else if (idsAnuladosBd.contains(hijo.getId()) || idsAnuladoresBd.contains(padre.getId())) {
                                    cabAnulado = hijo; filaAnulado = filaHijo; tipoAnulado = tipoHijo;
                                    cabAnulador = padre; filaAnulador = filaPadre; tipoAnulador = tipoPadre;
                                } else {
                                    // 2) Criterio cronológico: el emitido primero es el ANULADO, el emitido después es el ANULADOR
                                    boolean padreEsAnterior;
                                    if (!padre.getFecha().equals(hijo.getFecha())) {
                                        padreEsAnterior = padre.getFecha().isBefore(hijo.getFecha());
                                    } else {
                                        padreEsAnterior = padre.getId() < hijo.getId();
                                    }

                                    if (padreEsAnterior) {
                                        cabAnulado = padre; filaAnulado = filaPadre; tipoAnulado = tipoPadre;
                                        cabAnulador = hijo; filaAnulador = filaHijo; tipoAnulador = tipoHijo;
                                    } else {
                                        cabAnulado = hijo; filaAnulado = filaHijo; tipoAnulado = tipoHijo;
                                        cabAnulador = padre; filaAnulador = filaPadre; tipoAnulador = tipoPadre;
                                    }
                                }
                            }

                            // Asignación con exclusión mutua estricta
                            filaAnulado.setAnulado(true);
                            filaAnulado.setAnulador(false);
                            String descAnulado = String.format("Anulado por %s %s-%04d-%08d del %s ($ %s)",
                                    cabAnulador.getTipo() != null ? cabAnulador.getTipo() : tipoAnulador,
                                    cabAnulador.getLetra() != null ? cabAnulador.getLetra() : "",
                                    cabAnulador.getPtovta() != null ? cabAnulador.getPtovta() : 0,
                                    cabAnulador.getNumero() != null ? cabAnulador.getNumero() : 0,
                                    cabAnulador.getFecha(),
                                    formatearMontoParaDetalle(montoHijo));
                            filaAnulado.setDetalleAnulacion(descAnulado);

                            filaAnulador.setAnulador(true);
                            filaAnulador.setAnulado(false);
                            String descAnulador = String.format("Documento anulador de contrapartida de %s %s-%04d-%08d",
                                    cabAnulado.getTipo() != null ? cabAnulado.getTipo() : tipoAnulado,
                                    cabAnulado.getLetra() != null ? cabAnulado.getLetra() : "",
                                    cabAnulado.getPtovta() != null ? cabAnulado.getPtovta() : 0,
                                    cabAnulado.getNumero() != null ? cabAnulado.getNumero() : 0);
                            filaAnulador.setDetalleAnulacion(descAnulador);

                            // Persistir automáticamente en facturas_anuladas_manual si aún no está registrada
                            if (facturaAnuladaManualRepository != null && cabAnulado.getId() != null && cabAnulador.getId() != null) {
                                try {
                                    if (!facturaAnuladaManualRepository.existsById(cabAnulado.getId())) {
                                        FacturaAnuladaManual famAuto = new FacturaAnuladaManual(cabAnulado, true);
                                        famAuto.setCabeceraAnulador(cabAnulador);
                                        famAuto.setIdCabeceraAnulador(cabAnulador.getId());
                                        famAuto.setFechaAnulacion(LocalDateTime.now());
                                        famAuto.setUsuario("SISTEMA_AUTO");
                                        facturaAnuladaManualRepository.save(famAuto);
                                        idsAnuladosBd.add(cabAnulado.getId());
                                        idsAnuladoresBd.add(cabAnulador.getId());
                                        log.info("Anulación automática persistida: ID {} ({}) anulada por ID {} ({})",
                                                cabAnulado.getId(), cabAnulado.getComprobante(),
                                                cabAnulador.getId(), cabAnulador.getComprobante());
                                    }
                                } catch (Exception exAutoFam) {
                                    log.warn("No se pudo persistir anulación automática en facturas_anuladas_manual: {}", exAutoFam.getMessage());
                                }
                            }

                            if (notificacionService != null && cabAnulado != null) {
                                try {
                                    notificacionService.eliminarSolicitudesAnulacionParaDocumento(
                                            cabAnulado.getTipo(), cabAnulado.getLetra(),
                                            cabAnulado.getPtovta(), cabAnulado.getNumero()
                                    );
                                } catch (Exception ignored) {}
                            }
                        }
                    }
                }
            }
        }

        // 3. Documentos marcados formalmente en BD
        // 3a. Anulaciones manuales registradas en Gestión Contable (con relación anulado <-> contrapartida anulador)
        if (facturaAnuladaManualRepository != null && !filaPorId.isEmpty()) {
            try {
                List<com.debitos.backend.model.FacturaAnuladaManual> famList =
                        facturaAnuladaManualRepository.findActivasPorIdsCabeceraOAnulador(filaPorId.keySet());
                if (famList != null) {
                    for (com.debitos.backend.model.FacturaAnuladaManual fam : famList) {
                        Long idAnulado = fam.getIdCabecera() != null ? fam.getIdCabecera() : (fam.getCabecera() != null ? fam.getCabecera().getId() : null);
                        Long idAnulador = fam.getIdCabeceraAnulador() != null ? fam.getIdCabeceraAnulador() : (fam.getCabeceraAnulador() != null ? fam.getCabeceraAnulador().getId() : null);

                        FilaHistorialDTO filaAnulado = idAnulado != null ? filaPorId.get(idAnulado) : null;
                        FilaHistorialDTO filaAnulador = idAnulador != null ? filaPorId.get(idAnulador) : null;
                        Cabecera cAnulado = idAnulado != null ? cabeceraMap.get(idAnulado) : null;
                        if (cAnulado == null && fam.getCabecera() != null) cAnulado = fam.getCabecera();
                        Cabecera cAnulador = idAnulador != null ? cabeceraMap.get(idAnulador) : null;
                        if (cAnulador == null && fam.getCabeceraAnulador() != null) cAnulador = fam.getCabeceraAnulador();

                        if (filaAnulado != null) {
                            filaAnulado.setAnulado(true);
                            filaAnulado.setAnulador(false);
                            if (cAnulador != null) {
                                BigDecimal montoComp = (filaAnulado.getMontoNeto() != null && filaAnulado.getMontoNeto().compareTo(BigDecimal.ZERO) > 0)
                                        ? filaAnulado.getMontoNeto()
                                        : (filaAnulador != null && filaAnulador.getMontoNeto() != null ? filaAnulador.getMontoNeto() : BigDecimal.ZERO);
                                filaAnulado.setDetalleAnulacion(String.format("Anulado por %s %s-%04d-%08d del %s ($ %s)",
                                        cAnulador.getTipo() != null ? cAnulador.getTipo() : "NDE",
                                        cAnulador.getLetra() != null ? cAnulador.getLetra() : "",
                                        cAnulador.getPtovta() != null ? cAnulador.getPtovta() : 0,
                                        cAnulador.getNumero() != null ? cAnulador.getNumero() : 0,
                                        cAnulador.getFecha(),
                                        formatearMontoParaDetalle(montoComp)));
                            } else if (fam.getComprobanteAnulador() != null && !fam.getComprobanteAnulador().isBlank()) {
                                filaAnulado.setDetalleAnulacion("Anulado por " + fam.getComprobanteAnulador());
                            } else if (filaAnulado.getDetalleAnulacion() == null || filaAnulado.getDetalleAnulacion().trim().isEmpty()) {
                                filaAnulado.setDetalleAnulacion("Comprobante registrado formalmente como anulado");
                            }
                        }

                        if (filaAnulador != null) {
                            filaAnulador.setAnulador(true);
                            filaAnulador.setAnulado(false);
                            if (cAnulado != null) {
                                filaAnulador.setDetalleAnulacion(String.format("Documento anulador de contrapartida de %s %s-%04d-%08d",
                                        cAnulado.getTipo() != null ? cAnulado.getTipo() : "NCE",
                                        cAnulado.getLetra() != null ? cAnulado.getLetra() : "",
                                        cAnulado.getPtovta() != null ? cAnulado.getPtovta() : 0,
                                        cAnulado.getNumero() != null ? cAnulado.getNumero() : 0));
                            } else if (filaAnulador.getDetalleAnulacion() == null || filaAnulador.getDetalleAnulacion().trim().isEmpty()) {
                                filaAnulador.setDetalleAnulacion("Documento registrado formalmente como anulador");
                            }
                        }
                    }
                }
            } catch (Exception e) {
                log.warn("Error al procesar parejas de anulación manual en historial: {}", e.getMessage());
            }
        }

        // 3b. Resto de documentos anulados/anuladores de BD
        for (FilaHistorialDTO fila : historial) {
            if (fila.getIdCabecera() != null) {
                if (idsAnuladoresBd.contains(fila.getIdCabecera())) {
                    fila.setAnulador(true);
                    fila.setAnulado(false);
                    if (fila.getDetalleAnulacion() == null || fila.getDetalleAnulacion().trim().isEmpty()) {
                        fila.setDetalleAnulacion("Documento registrado formalmente como anulador");
                    }
                } else if (idsAnuladosBd.contains(fila.getIdCabecera())) {
                    fila.setAnulado(true);
                    fila.setAnulador(false);
                    if (fila.getDetalleAnulacion() == null || fila.getDetalleAnulacion().trim().isEmpty()) {
                        fila.setDetalleAnulacion("Comprobante registrado formalmente como anulado");
                    }
                }
            }
        }

        // 4. Normalización final defensiva: asegurar que ninguna fila conserve ambos booleanos en true
        for (FilaHistorialDTO fila : historial) {
            if (fila.isAnulado() && fila.isAnulador()) {
                if (fila.getDetalleAnulacion() != null && fila.getDetalleAnulacion().toLowerCase().startsWith("anulado por")) {
                    fila.setAnulador(false);
                } else {
                    fila.setAnulado(false);
                }
            }
        }
    }

    private void detectarSolicitudesAnulacionPendientes(List<FilaHistorialDTO> historial) {
        if (historial == null || historial.isEmpty() || notificacionService == null) {
            return;
        }

        try {
            List<Notificacion> solicitudes = notificacionService.obtenerSolicitudesAnulacion();
            if (solicitudes == null || solicitudes.isEmpty()) {
                return;
            }

            Set<String> clavesSolicitudes = new HashSet<>();
            for (Notificacion n : solicitudes) {
                if (n == null) continue;
                String t = n.getTipoDoc() != null ? n.getTipoDoc().trim().toUpperCase() : "";
                String l = n.getLetraDoc() != null ? n.getLetraDoc().trim().toUpperCase() : "";
                int pv = n.getPtoVta() != null ? n.getPtoVta() : 0;
                int num = n.getNumero() != null ? n.getNumero() : 0;

                // Clave exacta (ej. NDE-A-32-1137) y base normalizada (ej. ND-A-32-1137)
                clavesSolicitudes.add(String.format("%s-%s-%d-%d", t, l, pv, num));
                clavesSolicitudes.add(String.format("%s-%s-%d-%d", resolverTipoBase(t), l, pv, num));
            }

            for (FilaHistorialDTO fila : historial) {
                if (fila == null) continue;
                String t = fila.getTipoDocumento() != null ? fila.getTipoDocumento().trim().toUpperCase() : "";
                String l = fila.getLetra() != null ? fila.getLetra().trim().toUpperCase() : "";
                int pv = fila.getPuntoVenta() != null ? fila.getPuntoVenta() : 0;
                int num = fila.getNumero() != null ? fila.getNumero() : 0;

                String claveExacta = String.format("%s-%s-%d-%d", t, l, pv, num);
                String claveBase = String.format("%s-%s-%d-%d", resolverTipoBase(t), l, pv, num);

                if (clavesSolicitudes.contains(claveExacta) || clavesSolicitudes.contains(claveBase)) {
                    fila.setSolicitudAnulacionPendiente(true);
                }
            }
        } catch (Exception e) {
            log.warn("Error al detectar solicitudes de anulación pendientes en historial: {}", e.getMessage());
        }
    }

    private void detectarSolicitudesReversionPendientes(List<FilaHistorialDTO> historial) {
        if (historial == null || historial.isEmpty() || notificacionService == null) {
            return;
        }

        try {
            List<Notificacion> solicitudes = notificacionService.obtenerSolicitudesReversionAnulacion();
            if (solicitudes == null || solicitudes.isEmpty()) {
                return;
            }

            Set<String> clavesSolicitudes = new HashSet<>();
            for (Notificacion n : solicitudes) {
                if (n == null) continue;
                String t = n.getTipoDoc() != null ? n.getTipoDoc().trim().toUpperCase() : "";
                String l = n.getLetraDoc() != null ? n.getLetraDoc().trim().toUpperCase() : "";
                int pv = n.getPtoVta() != null ? n.getPtoVta() : 0;
                int num = n.getNumero() != null ? n.getNumero() : 0;

                clavesSolicitudes.add(String.format("%s-%s-%d-%d", t, l, pv, num));
                clavesSolicitudes.add(String.format("%s-%s-%d-%d", resolverTipoBase(t), l, pv, num));
            }

            for (FilaHistorialDTO fila : historial) {
                if (fila == null || !fila.isAnulado() || fila.isAnulador()) continue;
                String t = fila.getTipoDocumento() != null ? fila.getTipoDocumento().trim().toUpperCase() : "";
                String l = fila.getLetra() != null ? fila.getLetra().trim().toUpperCase() : "";
                int pv = fila.getPuntoVenta() != null ? fila.getPuntoVenta() : 0;
                int num = fila.getNumero() != null ? fila.getNumero() : 0;

                String claveExacta = String.format("%s-%s-%d-%d", t, l, pv, num);
                String claveBase = String.format("%s-%s-%d-%d", resolverTipoBase(t), l, pv, num);

                if (clavesSolicitudes.contains(claveExacta) || clavesSolicitudes.contains(claveBase)) {
                    fila.setSolicitudReversionPendiente(true);
                }
            }
        } catch (Exception e) {
            log.warn("Error al detectar solicitudes de reversión pendientes en historial: {}", e.getMessage());
        }
    }

    private BigDecimal resolverMontoComparacion(FilaHistorialDTO fila, Cabecera cab) {
        if (fila != null && fila.getMontoNeto() != null && fila.getMontoNeto().compareTo(BigDecimal.ZERO) > 0) {
            return fila.getMontoNeto();
        }
        if (cab != null) {
            String tipo = resolverTipoBase(cab.getTipo());
            if ("NC".equalsIgnoreCase(tipo)) {
                return (cab.getHaber() != null && cab.getHaber().compareTo(BigDecimal.ZERO) > 0)
                        ? cab.getHaber()
                        : (cab.getDebe() != null ? cab.getDebe() : BigDecimal.ZERO);
            }
            return (cab.getDebe() != null && cab.getDebe().compareTo(BigDecimal.ZERO) > 0)
                    ? cab.getDebe()
                    : (cab.getHaber() != null ? cab.getHaber() : BigDecimal.ZERO);
        }
        return BigDecimal.ZERO;
    }

    private String formatearMontoParaDetalle(BigDecimal monto) {
        if (monto == null) return "0,00";
        java.text.DecimalFormat df = new java.text.DecimalFormat("#,##0.00", new java.text.DecimalFormatSymbols(new java.util.Locale("es", "AR")));
        return df.format(monto);
    }

    private FilaHistorialDTO mapearCabeceraAFilaHistorial(Cabecera cab, int nivel, List<Cabecera> familia) {
        String tipoBase = resolverTipoBase(cab.getTipo());
        String fechaStr = cab.getFecha() != null ? cab.getFecha().toString() : "";
        String origenTipo = "REF";
        BigDecimal montoNeto = BigDecimal.ZERO;
        BigDecimal montoIva = BigDecimal.ZERO;
        BigDecimal porcIva = null;

        if ("RC".equalsIgnoreCase(tipoBase)) {
            origenTipo = "COB";
            if (cab.getHaber() != null && cab.getHaber().compareTo(BigDecimal.ZERO) > 0) {
                montoNeto = cab.getHaber();
            } else if (cab.getDebe() != null && cab.getDebe().compareTo(BigDecimal.ZERO) > 0) {
                montoNeto = cab.getDebe();
            }
        } else if ("NC".equalsIgnoreCase(tipoBase)) {
            Optional<NcAjusteDeIva> ncIvaOpt = buscarNcAjusteDeIvaSeguro(cab);

            List<NotaDeCredito> ncs = (cab.getId() != null) ? notaDeCreditoRepository.findByCabecera_Id(cab.getId()) : Collections.emptyList();
            if (ncs.isEmpty() && cab.getLetra() != null && cab.getPtovta() != null && cab.getNumero() != null) {
                List<NotaDeCredito> candidatas = notaDeCreditoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_Numero(cab.getLetra(), cab.getPtovta(), cab.getNumero());
                ncs = candidatas.stream()
                        .filter(nc -> {
                            Cabecera cNc = nc.getCabecera();
                            if (cNc == null) return false;
                            if (cab.getId() != null && Objects.equals(cNc.getId(), cab.getId())) return true;
                            if (cab.getTipo() != null && !cab.getTipo().equalsIgnoreCase(cNc.getTipo())) return false;
                            if (cab.getFecha() != null && cNc.getFecha() != null) {
                                return cab.getFecha().getYear() == cNc.getFecha().getYear();
                            }
                            return false;
                        })
                        .toList();
            }

            boolean tienePrestacionesNc = !ncs.isEmpty();

            if (ncIvaOpt.isPresent() && !tienePrestacionesNc) {
                NcAjusteDeIva ncIva = ncIvaOpt.get();
                origenTipo = "IVA";
                montoNeto = ncIva.getNeto() != null ? ncIva.getNeto() : BigDecimal.ZERO;
                montoIva = ncIva.getIva() != null ? ncIva.getIva() : BigDecimal.ZERO;
                porcIva = ncIva.getPorcIva();
            } else if (ncIvaOpt.isPresent() && tienePrestacionesNc) {
                NcAjusteDeIva ncIva = ncIvaOpt.get();
                origenTipo = "DEB";
                montoNeto = ncs.stream()
                        .map(NotaDeCredito::getImporteDebitado)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                if (montoNeto.compareTo(BigDecimal.ZERO) == 0 && cab.getHaber() != null && cab.getHaber().compareTo(BigDecimal.ZERO) > 0) {
                    montoNeto = cab.getHaber();
                }
                montoIva = ncIva.getIva() != null ? ncIva.getIva() : BigDecimal.ZERO;
                porcIva = ncIva.getPorcIva();
            } else {
                origenTipo = "DEB";
                montoNeto = ncs.stream()
                        .map(NotaDeCredito::getImporteDebitado)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                if (montoNeto.compareTo(BigDecimal.ZERO) == 0 && cab.getHaber() != null && cab.getHaber().compareTo(BigDecimal.ZERO) > 0) {
                    montoNeto = cab.getHaber();
                }
            }
        } else if ("ND".equalsIgnoreCase(tipoBase)) {
            Optional<NdAjusteDeIva> ndIvaOpt = buscarNdAjusteDeIvaSeguro(cab);

            if (ndIvaOpt.isPresent()) {
                NdAjusteDeIva ndIva = ndIvaOpt.get();
                origenTipo = "IVA";
                montoNeto = ndIva.getNeto() != null ? ndIva.getNeto() : BigDecimal.ZERO;
                montoIva = ndIva.getIva() != null ? ndIva.getIva() : BigDecimal.ZERO;
                porcIva = ndIva.getPorcIva();
            } else {
                origenTipo = "REF";
                List<NotaDeDebito> nds = (cab.getId() != null) ? notaDeDebitoRepository.findByCabecera_Id(cab.getId()) : Collections.emptyList();
                if (nds.isEmpty() && cab.getLetra() != null && cab.getPtovta() != null && cab.getNumero() != null) {
                    List<NotaDeDebito> candidatas = notaDeDebitoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_Numero(cab.getLetra(), cab.getPtovta(), cab.getNumero());
                    nds = candidatas.stream()
                            .filter(nd -> {
                                Cabecera cNd = nd.getCabecera();
                                if (cNd == null) return false;
                                if (cab.getId() != null && Objects.equals(cNd.getId(), cab.getId())) return true;
                                if (cab.getTipo() != null && !cab.getTipo().equalsIgnoreCase(cNd.getTipo())) return false;
                                if (cab.getFecha() != null && cNd.getFecha() != null) {
                                    return cab.getFecha().getYear() == cNd.getFecha().getYear();
                                }
                                return false;
                            })
                            .toList();
                }
                montoNeto = nds.stream()
                        .map(NotaDeDebito::getImporterefactura)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                if (montoNeto.compareTo(BigDecimal.ZERO) == 0 && cab.getDebe() != null && cab.getDebe().compareTo(BigDecimal.ZERO) > 0) {
                    montoNeto = cab.getDebe();
                }
            }
        }

        boolean tienePrestaciones = false;
        if ("NC".equalsIgnoreCase(tipoBase)) {
            boolean enNcIva = buscarNcAjusteDeIvaSeguro(cab).isPresent();
            boolean enNc = cab.getId() != null && notaDeCreditoRepository.existsByCabeceraId(cab.getId());
            if (!enNc && cab.getLetra() != null && cab.getPtovta() != null && cab.getNumero() != null) {
                List<NotaDeCredito> candidatas = notaDeCreditoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_Numero(cab.getLetra(), cab.getPtovta(), cab.getNumero());
                enNc = candidatas.stream().anyMatch(nc -> {
                    Cabecera cNc = nc.getCabecera();
                    if (cNc == null) return false;
                    if (cab.getId() != null && Objects.equals(cNc.getId(), cab.getId())) return true;
                    if (cab.getTipo() != null && !cab.getTipo().equalsIgnoreCase(cNc.getTipo())) return false;
                    if (cab.getFecha() != null && cNc.getFecha() != null) {
                        return cab.getFecha().getYear() == cNc.getFecha().getYear();
                    }
                    return false;
                });
            }
            tienePrestaciones = enNcIva || enNc;
        } else if ("ND".equalsIgnoreCase(tipoBase)) {
            boolean enNdIva = buscarNdAjusteDeIvaSeguro(cab).isPresent();
            boolean enNd = cab.getId() != null && notaDeDebitoRepository.existsByCabeceraId(cab.getId());
            if (!enNd && cab.getLetra() != null && cab.getPtovta() != null && cab.getNumero() != null) {
                List<NotaDeDebito> candidatas = notaDeDebitoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_Numero(cab.getLetra(), cab.getPtovta(), cab.getNumero());
                enNd = candidatas.stream().anyMatch(nd -> {
                    Cabecera cNd = nd.getCabecera();
                    if (cNd == null) return false;
                    if (cab.getId() != null && Objects.equals(cNd.getId(), cab.getId())) return true;
                    if (cab.getTipo() != null && !cab.getTipo().equalsIgnoreCase(cNd.getTipo())) return false;
                    if (cab.getFecha() != null && cNd.getFecha() != null) {
                        return cab.getFecha().getYear() == cNd.getFecha().getYear();
                    }
                    return false;
                });
            }
            tienePrestaciones = enNdIva || enNd;
        } else if ("FC".equalsIgnoreCase(tipoBase)) {
            tienePrestaciones = cab.getId() != null && ambLiquidadoRepository.existsByCabeceraId(cab.getId());
            if (!tienePrestaciones && cab.getLetra() != null && cab.getPtovta() != null && cab.getNumero() != null) {
                tienePrestaciones = !ambLiquidadoRepository.findPrestacionesPorFactura(cab.getLetra(), cab.getPtovta(), cab.getNumero()).isEmpty();
            }
        }

        Integer num = cab.getNumero();
        if (num == null && cab.getComprobante() != null && !cab.getComprobante().trim().isEmpty()) {
            try {
                String digits = cab.getComprobante().trim().replaceAll("[^0-9]", "");
                if (!digits.isEmpty()) {
                    num = Integer.parseInt(digits);
                }
            } catch (Exception ignored) {}
        }

        boolean esRc = "RC".equalsIgnoreCase(tipoBase);
        FilaHistorialDTO fila = new FilaHistorialDTO(
                cab.getTipo() != null ? cab.getTipo() : tipoBase,
                esRc ? null : cab.getLetra(),
                esRc ? null : cab.getPtovta(),
                num,
                fechaStr,
                montoNeto
        );
        fila.setNivel(nivel);
        fila.setOrigenTipo(origenTipo);
        fila.setPorcentajeIva(porcIva);
        fila.setMontoIva(montoIva);
        fila.setTienePrestaciones(tienePrestaciones);
        fila.setIdCabecera(cab.getId());
        fila.setIdGrupo(cab.getAsociadogrupo() != null ? cab.getAsociadogrupo() : (cab.getGrupo() != null ? cab.getGrupo() : cab.getId()));
        fila.setIdEstado(cab.getIdEstado() != null ? cab.getIdEstado() : 1);

        String compAsoc = cab.getComprobanteAsociado();
        if ((compAsoc == null || compAsoc.trim().isEmpty()) && cab.getAsociado() != null && familia != null) {
            for (Cabecera cFam : familia) {
                if (Objects.equals(cFam.getId(), cab.getAsociado())) {
                    compAsoc = cFam.getComprobante();
                    if (compAsoc == null || compAsoc.trim().isEmpty()) {
                        String t = cFam.getTipo() != null ? cFam.getTipo().trim().toUpperCase() : "";
                        String l = cFam.getLetra() != null ? cFam.getLetra().trim().toUpperCase() : "";
                        int pv = cFam.getPtovta() != null ? cFam.getPtovta() : 0;
                        int numF = cFam.getNumero() != null ? cFam.getNumero() : 0;
                        compAsoc = String.format("%s %s %04d-%08d", t, l, pv, numF).trim();
                    }
                    break;
                }
            }
        }
        fila.setComprobanteAsociado(compAsoc);

        return fila;
    }

    public static String resolverTipoBase(String tipo) {
        if (tipo == null || tipo.trim().isEmpty()) return "";
        String t = tipo.trim().toUpperCase();
        if ("NC".equals(t) || "NCE".equals(t)) return "NC";
        if ("ND".equals(t) || "NDE".equals(t)) return "ND";
        if ("FC".equals(t) || "FAC".equals(t) || "FCE".equals(t) || "FCA".equals(t) || "FCB".equals(t)) return "FC";
        if ("RC".equals(t) || "REC".equals(t)) return "RC";
        return t;
    }

    public boolean tieneNotaDeCreditoCreada(String letra, int ptovta, int numero) {
        return notaDeCreditoRepository.existeNcCompletaParaFactura(letra, ptovta, numero);
    }

    public List<DocumentoAsociadoDTO> obtenerNotasDeCreditoCreadasParaFC(String letra, int ptovta, int numero) {
        return notaDeCreditoRepository.findNcCompletaParaFactura(letra, ptovta, numero);
    }

    public boolean tieneNotaDeDebitoCreada(String letra, int ptovta, int numero) {
        return notaDeDebitoRepository.existeNdCompletaParaNotaCredito(letra, ptovta, numero);
    }

    public List<DocumentoAsociadoDTO> obtenerNotasDeDebitoCreadasParaNC(String letra, int ptovta, int numero) {
        List<Object[]> rows = notaDeDebitoRepository.findNdCompletaParaNotaCreditoRaw(letra, ptovta, numero);
        if (rows == null || rows.isEmpty()) {
            return new ArrayList<>();
        }
        List<DocumentoAsociadoDTO> lista = new ArrayList<>();
        for (Object[] row : rows) {
            String tipo = row[0] != null ? row[0].toString() : "";
            String l = row[1] != null ? row[1].toString() : "";
            Integer p = row[2] != null ? ((Number) row[2]).intValue() : 0;
            Integer n = row[3] != null ? ((Number) row[3]).intValue() : 0;
            LocalDate f = null;
            if (row[4] != null) {
                if (row[4] instanceof java.sql.Date sqlDate) f = sqlDate.toLocalDate();
                else if (row[4] instanceof LocalDate localDate) f = localDate;
                else try { f = LocalDate.parse(row[4].toString()); } catch (Exception ignored) {}
            }
            String tipoNd = row[5] != null ? row[5].toString() : null;
            lista.add(new DocumentoAsociadoDTO(tipo, l, p, n, f, tipoNd));
        }
        return lista;
    }

    public boolean tieneNotaDeCreditoCreadaParaND(String letra, int ptovta, int numero) {
        return notaDeCreditoRepository.existeNcCompletaParaNotaDebito(letra, ptovta, numero);
    }

    public DocumentoAsociadoDTO obtenerNotaDeCreditoCreadaParaND(String letra, int ptovta, int numero) {
        if (notaDeCreditoRepository.existeNcCompletaParaNotaDebito(letra, ptovta, numero)) {
            return notaDeCreditoRepository.findNcCompletaParaNotaDebito(letra, ptovta, numero)
                    .stream().findFirst().orElse(null);
        }
        return null;
    }

    private NotaDeCredito obtenerOCrearNotaCreditoPrimaria(Integer idPrestacion) {
        return notaDeCreditoRepository.findByPrestacionIdAndNotaDeDebitoPadreIsNull(idPrestacion)
                .orElse(new NotaDeCredito());
    }

    /**
     * Determina si una NotaDeCredito ya emitida (con cabecera asignada) pertenece a otra factura
     * distinta de la factura que el usuario está auditando actualmente, para impedir que una
     * importación o guardado parcial pise, reasigne o elimine débitos de una NC histórica ajena.
     */
    private boolean esNcImputadaDeOtraFactura(NotaDeCredito nc, AmbLiquidado prestacion, Long idCabeceraActual) {
        if (nc == null || nc.getCabecera() == null || nc.getCabecera().getId() == null || idCabeceraActual == null) {
            return false;
        }
        Cabecera cabNc = nc.getCabecera();
        // 1. La NC nació asociada directamente a la factura actual (propia o multifractura iniciada desde esta factura)
        if (cabNc.getAsociado() != null && Objects.equals(cabNc.getAsociado(), idCabeceraActual)) {
            return false;
        }
        // 2. La prestación pertenece originalmente a la factura actual
        if (prestacion != null && prestacion.getCabecera() != null
                && Objects.equals(prestacion.getCabecera().getId(), idCabeceraActual)) {
            return false;
        }
        // 3. Caso legacy donde la NC no tiene 'asociado' informado
        if (cabNc.getAsociado() == null) {
            if (nc.getCabeceraFacturaDestino() != null && nc.getCabeceraFacturaDestino().getId() != null) {
                return !Objects.equals(nc.getCabeceraFacturaDestino().getId(), idCabeceraActual);
            }
            return prestacion != null && prestacion.getCabecera() != null
                    && prestacion.getCabecera().getId() != null
                    && !Objects.equals(prestacion.getCabecera().getId(), idCabeceraActual);
        }
        // 4. La NC está asociada a otra factura distinta y la prestación tampoco es de la factura actual
        return true;
    }

    private String describirCabecera(Cabecera cab) {
        if (cab == null) return "";
        if (cab.getComprobante() != null && !cab.getComprobante().trim().isEmpty()) {
            return cab.getComprobante().trim();
        }
        if (cab.getTipo() != null && cab.getLetra() != null && cab.getPtovta() != null && cab.getNumero() != null) {
            return String.format("%s %s-%04d-%08d",
                    cab.getTipo().trim().toUpperCase(),
                    cab.getLetra().trim().toUpperCase(),
                    cab.getPtovta(),
                    cab.getNumero());
        }
        return cab.getId() != null ? "ID " + cab.getId() : "";
    }

    @Async
    @Transactional
    public void procesarGuardadoParcialAsincrono(GuardarParcialRequest request) {
        try {
            procesarGuardadoParcial(request);
        } catch (Exception e) {
            log.error("Error al procesar guardado parcial asíncrono", e);
        }
    }

    @Transactional
    public GuardarParcialResponseDTO procesarGuardadoParcial(GuardarParcialRequest request) {
        if (request == null) return new GuardarParcialResponseDTO();
        String documentoOrigen = request.getDocumentoOrigen();
        String letra = request.getLetra();
        Integer ptovta = request.getPtovta() != null ? Integer.valueOf(request.getPtovta().toString()) : 0;
        Integer numero = request.getNumero() != null ? Integer.valueOf(request.getNumero().toString()) : 0;
        String usuario = request.getUsuario();

        List<RegistroAuditoriaDTO> registros = request.getRegistros() != null ? request.getRegistros() : Collections.emptyList();
        List<Integer> idsParaBorrar = request.getIdsParaBorrar() != null ? request.getIdsParaBorrar() : Collections.emptyList();
        if (registros.isEmpty() && idsParaBorrar.isEmpty()) return new GuardarParcialResponseDTO();

        Optional<Cabecera> cabeceraOrigenOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(
                resolverTiposEquivalentes(documentoOrigen), letra, ptovta, numero)
                .stream()
                .findFirst();

        if (cabeceraOrigenOpt.isPresent() && cabeceraOrigenOpt.get().getIdEstado() != null && cabeceraOrigenOpt.get().getIdEstado() == 2) {
            throw new IllegalStateException("El trámite se encuentra finalizado. Debe reabrir el trámite para poder guardar modificaciones.");
        }

        String origenBase = resolverTipoBase(documentoOrigen);
        Long idCabeceraActual = cabeceraOrigenOpt.map(Cabecera::getId).orElse(null);

        // ── Borrado de prestaciones limpiadas por el usuario (Batch Delete) ─────────
        if (!idsParaBorrar.isEmpty()) {
            if ("FC".equals(origenBase)) {
                List<NotaDeCredito> ncsABorrar = notaDeCreditoRepository.findByPrestacionIdInAndNotaDeDebitoPadreIsNull(idsParaBorrar);
                if (!ncsABorrar.isEmpty()) {
                    List<NotaDeCredito> ncsAEliminar = new ArrayList<>();
                    List<NotaDeCredito> ncsADesvincular = new ArrayList<>();
                    for (NotaDeCredito nc : ncsABorrar) {
                        if (esNcImputadaDeOtraFactura(nc, nc.getPrestacion(), idCabeceraActual)) {
                            // Nunca eliminar una NC emitida perteneciente a otra factura; si apuntaba a esta factura como destino, solo restaurarlo
                            if (idCabeceraActual != null
                                    && nc.getCabeceraFacturaDestino() != null
                                    && Objects.equals(nc.getCabeceraFacturaDestino().getId(), idCabeceraActual)) {
                                nc.setCabeceraFacturaDestino(nc.getPrestacion() != null ? nc.getPrestacion().getCabecera() : null);
                                ncsADesvincular.add(nc);
                            }
                            log.warn("Bloqueada eliminación de NotaDeCredito id={} (NC {}) desde factura id={} por pertenecer a otra factura",
                                    nc.getId(), describirCabecera(nc.getCabecera()), idCabeceraActual);
                        } else {
                            ncsAEliminar.add(nc);
                        }
                    }
                    if (!ncsADesvincular.isEmpty()) {
                        notaDeCreditoRepository.saveAll(ncsADesvincular);
                    }
                    if (!ncsAEliminar.isEmpty()) {
                        log.info("Eliminando {} NotaDeCredito por solicitud de limpieza del usuario {}", ncsAEliminar.size(), usuario);
                        notaDeCreditoRepository.deleteAll(ncsAEliminar);
                    }
                }
                List<AmbLiquidadoManual> manualesABorrar = ambLiquidadoManualRepository.findByIdAmbLiquidadoIn(idsParaBorrar);
                if (!manualesABorrar.isEmpty()) {
                    log.info("Eliminando {} registros de amb_liquidado_manual y amb_liquidado por limpieza de usuario", manualesABorrar.size());
                    ambLiquidadoManualRepository.deleteAll(manualesABorrar);
                    List<Integer> idsAmbManuales = manualesABorrar.stream().map(AmbLiquidadoManual::getIdAmbLiquidado).toList();
                    ambLiquidadoRepository.deleteAllById(idsAmbManuales);
                }
                limpiarPrestacionesDeHuellas(idsParaBorrar);
            } else if ("NC".equals(origenBase)) {
                List<NotaDeDebito> ndsABorrar = notaDeDebitoRepository.findByNcPadreCabeceraAndPrestacionIds(letra, ptovta, numero, idsParaBorrar);
                if (!ndsABorrar.isEmpty()) {
                    log.info("Eliminando {} NotaDeDebito por solicitud de limpieza del usuario {}", ndsABorrar.size(), usuario);
                    notaDeDebitoRepository.deleteAll(ndsABorrar);
                }
            } else if ("ND".equals(origenBase)) {
                List<NotaDeCredito> ncsABorrar = notaDeCreditoRepository.findByNdPadreCabeceraAndPrestacionIds(letra, ptovta, numero, idsParaBorrar);
                if (!ncsABorrar.isEmpty()) {
                    log.info("Eliminando {} NotaDeCredito (hijas de ND) por solicitud de limpieza del usuario {}", ncsABorrar.size(), usuario);
                    notaDeCreditoRepository.deleteAll(ncsABorrar);
                }
            }
        }

        Map<Integer, Integer> idsMapeados = new HashMap<>();

        // Crear/persistir prestaciones manuales que vengan sin ID persistido aún (id == null || id < 0)
        List<AmbLiquidado> manualesCache = null;
        for (RegistroAuditoriaDTO reg : registros) {
            if (reg != null && Boolean.TRUE.equals(reg.getEsManual()) && (reg.getId() == null || reg.getId() < 0)) {
                Integer idProvisorio = reg.getId();
                if (manualesCache == null) {
                    Long idCabOrigen = cabeceraOrigenOpt.map(Cabecera::getId).orElse(null);
                    manualesCache = idCabOrigen != null
                            ? new ArrayList<>(ambLiquidadoRepository.findManualesByCabeceraId(idCabOrigen))
                            : new ArrayList<>();
                }
                AmbLiquidado alManual = persistirPrestacionManual(reg, cabeceraOrigenOpt.orElse(null), usuario, manualesCache);
                reg.setId(alManual.getId());
                if (idProvisorio != null) {
                    idsMapeados.put(idProvisorio, alManual.getId());
                }
            }
        }

        Set<Cabecera> cabecerasImputadasModificadas = new HashSet<>();

        // Deduplicar registros por ID de prestación para evitar procesar la misma prestación múltiples veces en el mismo lote
        Map<Integer, RegistroAuditoriaDTO> registrosUnicos = new LinkedHashMap<>();
        for (RegistroAuditoriaDTO reg : registros) {
            if (reg != null && reg.getId() != null) {
                registrosUnicos.put(reg.getId(), reg);
            }
        }
        if (registrosUnicos.isEmpty()) return new GuardarParcialResponseDTO(idsMapeados, "Guardado parcial procesado correctamente");

        List<Integer> idsPrestaciones = new ArrayList<>(registrosUnicos.keySet());

        Map<Integer, AmbLiquidado> prestacionesMap = ambLiquidadoRepository.findAllById(idsPrestaciones)
                .stream().collect(Collectors.toMap(AmbLiquidado::getId, p -> p));

        // Optimización Batch: Precargar Notas de Crédito existentes en memoria para evitar N+1 queries
        Map<Integer, NotaDeCredito> notasCreditoExistentesMap = new HashMap<>();
        if (!idsPrestaciones.isEmpty()) {
            List<NotaDeCredito> ncExistentes = notaDeCreditoRepository.findByPrestacionIdInAndNotaDeDebitoPadreIsNull(idsPrestaciones);
            for (NotaDeCredito nc : ncExistentes) {
                if (nc.getPrestacion() != null && nc.getPrestacion().getId() != null) {
                    notasCreditoExistentesMap.putIfAbsent(nc.getPrestacion().getId(), nc);
                }
            }
        }

        List<NotaDeCredito> notasCreditoAGuardar = new ArrayList<>();
        List<NotaDeDebito> notasDebitoAGuardar = new ArrayList<>();

        for (RegistroAuditoriaDTO p : registrosUnicos.values()) {
            Integer idPrestacion = p.getId();
            if (idPrestacion == null) continue;
            AmbLiquidado prestacion = prestacionesMap.get(idPrestacion);

            if (prestacion == null) {
                throw new RuntimeException("Prestación no encontrada: " + idPrestacion);
            }

            BigDecimal importeDebitado = parsearMonto(p.getImporteDebitado());
            BigDecimal importeRefactura = parsearMonto(p.getImporteRefactura());
            Boolean debitoAceptadoBool = parsearBooleano(p.getDebitoAceptado());
            Integer diasFacturados = parsearEntero(p.getDiasFacturados());
            String prestacionEnglobante = p.getPrestacionEnglobante() != null ? p.getPrestacionEnglobante() : "";

            if ("FC".equals(origenBase)) {
                NotaDeCredito nc = notasCreditoExistentesMap.get(idPrestacion);
                if (nc == null) {
                    nc = new NotaDeCredito();
                } else if (esNcImputadaDeOtraFactura(nc, prestacion, idCabeceraActual)) {
                    String compNc = describirCabecera(nc.getCabecera());
                    log.warn("Intento bloqueado de modificar/reasignar prestación id={} desde factura id={}: ya pertenece a la NC {}",
                            idPrestacion, idCabeceraActual, compNc);
                    throw new IllegalArgumentException(
                            "La prestación (ID " + idPrestacion + ") ya se encuentra imputada en la Nota de Crédito " + compNc +
                            " de otra factura y no puede importarse ni modificarse desde este comprobante.");
                } else if (Boolean.TRUE.equals(request.getDesdeImportacionArchivo()) && nc.getId() != null && esNotaCreditoTrabajada(nc)) {
                    String detalleNc = nc.getCabecera() != null ? " (vinculada a " + describirCabecera(nc.getCabecera()) + ")" : "";
                    log.warn("Intento bloqueado de modificar prestación id={} ya trabajada mediante importación de archivo.", idPrestacion);
                    throw new IllegalArgumentException(
                            "La prestación (ID " + idPrestacion + ") ya se encuentra trabajada" + detalleNc +
                            " y no puede modificarse mediante la importación de archivos.");
                }
                if (nc.getCabecera() != null) {
                    cabecerasImputadasModificadas.add(nc.getCabecera());
                }

                nc.setPrestacion(prestacion);
                if (nc.getCabecera() == null || nc.getCabeceraFacturaDestino() == null) {
                    nc.setCabeceraFacturaDestino(cabeceraOrigenOpt.orElse(null));
                }
                nc.setMotivoDebito(p.getMotivoDebito());
                nc.setImporteDebitado(importeDebitado);
                nc.setDebitoaceptado(debitoAceptadoBool);
                nc.setMotivoderefactura(p.getMotivoRefactura());
                nc.setImportederefactura(importeRefactura);
                nc.setComentarios(p.getComentarios());
                nc.setDiasfacturados(diasFacturados);
                nc.setPrestacionenglobante(prestacionEnglobante);
                nc.setUsuario(usuario);
                nc.setComentariosDebito(p.getComentariosDebito());

                if (nc.getId() == null)
                    nc.setCargadocompletamente(false);

                notasCreditoAGuardar.add(nc);
            } else if ("NC".equals(origenBase)) {
                notaDeCreditoRepository
                        .findByCabecera_LetraAndCabecera_PtovtaAndCabecera_NumeroAndPrestacionId(letra, ptovta, numero, idPrestacion)
                        .ifPresent(ncPadre -> {
                            NotaDeDebito nd = notaDeDebitoRepository.findByNotaDeCreditoPadreId(ncPadre.getId())
                                     .orElse(new NotaDeDebito());
                            if (nd.getCabecera() != null) {
                                cabecerasImputadasModificadas.add(nd.getCabecera());
                            }

                            nd.setPrestacion(prestacion);
                            nd.setNotaDeCreditoPadre(ncPadre);
                            nd.setMotivorefactura(p.getMotivoRefactura());
                            nd.setImporterefactura(importeRefactura);
                            nd.setComentarios(p.getComentarios());
                            nd.setDiasfacturados(diasFacturados);
                            nd.setUsuario(usuario);
                            nd.setCodigo(p.getCodigo());

                            if (nd.getId() == null) {
                                nd.setCargadocompletamente(false);
                            }

                            notasDebitoAGuardar.add(nd);
                        });
            } else if ("ND".equals(origenBase)) {
                notaDeDebitoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_NumeroAndPrestacionId(letra, ptovta, numero, idPrestacion)
                        .ifPresent(ndPadre -> {
                            NotaDeCredito nc = notaDeCreditoRepository.findByNotaDeDebitoPadreId(ndPadre.getId())
                                    .orElse(new NotaDeCredito());
                            if (nc.getCabecera() != null) {
                                cabecerasImputadasModificadas.add(nc.getCabecera());
                            }

                            nc.setPrestacion(prestacion);
                            nc.setNotaDeDebitoPadre(ndPadre);
                            nc.setMotivoDebito(p.getMotivoDebito());
                            nc.setImporteDebitado(importeDebitado);
                            nc.setDebitoaceptado(debitoAceptadoBool);
                            nc.setMotivoderefactura(p.getMotivoRefactura());
                            nc.setImportederefactura(importeRefactura);
                            nc.setComentarios(p.getComentarios());
                            nc.setDiasfacturados(diasFacturados);
                            nc.setPrestacionenglobante(prestacionEnglobante);
                            nc.setUsuario(usuario);
                            nc.setComentariosDebito(p.getComentariosDebito());

                            if (nc.getId() == null)
                                nc.setCargadocompletamente(false);

                            notasCreditoAGuardar.add(nc);
                        });
            }
        }

        if (!notasCreditoAGuardar.isEmpty()) {
            notaDeCreditoRepository.saveAll(notasCreditoAGuardar);
        }
        if (!notasDebitoAGuardar.isEmpty()) {
            notaDeDebitoRepository.saveAll(notasDebitoAGuardar);
        }

        for (Cabecera cabDestino : cabecerasImputadasModificadas) {
            registrarImputacion(usuario, cabeceraOrigenOpt.orElse(null), cabDestino, "Modificación de prestaciones ya imputadas");
        }

        if ("FC".equals(origenBase) && idCabeceraActual != null && request.getHuellaArchivo() != null) {
            registrarHuellaArchivo(idCabeceraActual, null, request.getHuellaArchivo(), idsMapeados, usuario);
        }

        return new GuardarParcialResponseDTO(idsMapeados, "Guardado parcial procesado correctamente");
    }

    private boolean esNotaCreditoTrabajada(NotaDeCredito nc) {
        if (nc == null) return false;
        if (nc.getCabecera() != null && nc.getCabecera().getId() != null) return true;
        if (nc.getImporteDebitado() != null && nc.getImporteDebitado().compareTo(BigDecimal.ZERO) > 0) return true;
        if (nc.getMotivoDebito() != null && !nc.getMotivoDebito().isBlank()) return true;
        if (nc.getDebitoaceptado() != null) return true;
        if (nc.getMotivoderefactura() != null && !nc.getMotivoderefactura().isBlank()) return true;
        if (nc.getImportederefactura() != null && nc.getImportederefactura().compareTo(BigDecimal.ZERO) > 0) return true;
        return false;
    }

    private void registrarHuellaArchivo(
            Long idCabeceraFactura,
            Long idCabeceraNc,
            HuellaArchivoDTO dto,
            Map<Integer, Integer> idsMapeados,
            String usuario) {
        if (archivoDebitoHuellaRepository == null || archivoDebitoHuellaPrestacionRepository == null
                || dto == null || idCabeceraFactura == null) {
            return;
        }
        String shaArchivo = dto.getSha256Archivo() != null ? dto.getSha256Archivo().trim() : "";
        String shaContenido = dto.getSha256Contenido() != null ? dto.getSha256Contenido().trim() : "";
        if (shaArchivo.isEmpty() && shaContenido.isEmpty()) {
            return;
        }
        if (shaArchivo.isEmpty()) shaArchivo = shaContenido;
        if (shaContenido.isEmpty()) shaContenido = shaArchivo;

        ArchivoDebitoHuella huella = archivoDebitoHuellaRepository
                .findTopByIdCabeceraFacturaAndSha256ArchivoOrderByIdDesc(idCabeceraFactura, shaArchivo)
                .orElseGet(ArchivoDebitoHuella::new);

        huella.setIdCabeceraFactura(idCabeceraFactura);
        if (idCabeceraNc != null) {
            huella.setIdCabeceraNc(idCabeceraNc);
        }
        huella.setSha256Archivo(shaArchivo);
        huella.setSha256Contenido(shaContenido);
        if (dto.getNombreArchivo() != null && !dto.getNombreArchivo().isBlank()) {
            String nombre = dto.getNombreArchivo().trim();
            huella.setNombreArchivo(nombre.length() > 255 ? nombre.substring(0, 255) : nombre);
        }
        if (dto.getTotalDebitado() != null) {
            huella.setTotalDebitado(dto.getTotalDebitado());
        }
        if (dto.getCantidadItems() != null) {
            huella.setCantidadItems(dto.getCantidadItems());
        }
        if (usuario != null && !usuario.isBlank()) {
            huella.setUsuario(usuario);
        }
        huella = archivoDebitoHuellaRepository.save(huella);

        if (dto.getIdsPrestaciones() != null && !dto.getIdsPrestaciones().isEmpty()) {
            Set<Integer> existentes = new HashSet<>(archivoDebitoHuellaPrestacionRepository.findIdsPrestacionByHuellaId(huella.getId()));
            List<ArchivoDebitoHuellaPrestacion> nuevas = new ArrayList<>();
            for (Integer rawId : dto.getIdsPrestaciones()) {
                if (rawId == null) continue;
                Integer realId = idsMapeados != null ? idsMapeados.getOrDefault(rawId, rawId) : rawId;
                if (realId != null && realId > 0 && existentes.add(realId)) {
                    nuevas.add(new ArchivoDebitoHuellaPrestacion(huella, realId));
                }
            }
            if (!nuevas.isEmpty()) {
                archivoDebitoHuellaPrestacionRepository.saveAll(nuevas);
            }
        }
    }

    private void vincularHuellasExistentesANotaCredito(Long idCabeceraFactura, Long idCabeceraNc, List<Integer> idsPrestaciones) {
        if (archivoDebitoHuellaRepository == null || archivoDebitoHuellaPrestacionRepository == null
                || idCabeceraFactura == null || idCabeceraNc == null
                || idsPrestaciones == null || idsPrestaciones.isEmpty()) {
            return;
        }
        List<Long> huellaIds = archivoDebitoHuellaPrestacionRepository.findHuellaIdsByIdPrestacionIn(idsPrestaciones);
        if (huellaIds == null || huellaIds.isEmpty()) {
            return;
        }
        List<ArchivoDebitoHuella> aActualizar = new ArrayList<>();
        for (ArchivoDebitoHuella h : archivoDebitoHuellaRepository.findAllById(huellaIds)) {
            if (idCabeceraFactura.equals(h.getIdCabeceraFactura()) && !idCabeceraNc.equals(h.getIdCabeceraNc())) {
                h.setIdCabeceraNc(idCabeceraNc);
                aActualizar.add(h);
            }
        }
        if (!aActualizar.isEmpty()) {
            archivoDebitoHuellaRepository.saveAll(aActualizar);
        }
    }

    private void limpiarPrestacionesDeHuellas(List<Integer> idsParaBorrar) {
        if (archivoDebitoHuellaRepository == null || archivoDebitoHuellaPrestacionRepository == null
                || idsParaBorrar == null || idsParaBorrar.isEmpty()) {
            return;
        }
        List<Long> huellaIds = archivoDebitoHuellaPrestacionRepository.findHuellaIdsByIdPrestacionIn(idsParaBorrar);
        archivoDebitoHuellaPrestacionRepository.deleteByIdPrestacionIn(idsParaBorrar);
        if (huellaIds != null && !huellaIds.isEmpty()) {
            for (Long hid : huellaIds) {
                if (hid != null && archivoDebitoHuellaPrestacionRepository.findIdsPrestacionByHuellaId(hid).isEmpty()) {
                    archivoDebitoHuellaRepository.deleteById(hid);
                }
            }
        }
    }

    @Transactional
    public void procesarNuevaNotaDebito(NuevaNotaDebitoRequest request) {
        if (request == null) return;
        String usuario = request.getUsuario();
        DatosNotaDTO datosNota = request.getDatosNota();
        List<RegistroAuditoriaDTO> registros = request.getRegistros();

        Integer puntoVenta = Integer.valueOf(datosNota.getPuntoVenta().toString());
        Integer numero = Integer.valueOf(datosNota.getNumero().toString());
        LocalDate fechaDoc = (datosNota.getFecha() != null && !datosNota.getFecha().toString().trim().isEmpty())
                ? java.sql.Date.valueOf(datosNota.getFecha().toString().trim()).toLocalDate()
                : LocalDate.now();
        String tipoDoc = datosNota.getTipo();
        String letraDoc = datosNota.getLetra();
        String tipoNd = datosNota.getTipoNd();

        String tipoRegistro = obtenerTipoRegistro(request.getOrigen(), request.getLetraOriginal(),
                Integer.valueOf(request.getPtovtaOriginal().toString()),
                Integer.valueOf(request.getNumeroOriginal().toString()));

        // Obtener código y nombre de cobertura del comprobante origen
        Optional<Cabecera> cabeceraOrigenOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(
                resolverTiposEquivalentes(request.getOrigen()), request.getLetraOriginal(),
                Integer.valueOf(request.getPtovtaOriginal().toString()),
                Integer.valueOf(request.getNumeroOriginal().toString()))
                .stream()
                .findFirst();

        if (cabeceraOrigenOpt.isEmpty()) {
            cabeceraOrigenOpt = cabeceraRepository.findByLetraAndPtovtaAndNumero(
                    request.getLetraOriginal(),
                    Integer.valueOf(request.getPtovtaOriginal().toString()),
                    Integer.valueOf(request.getNumeroOriginal().toString()));
        }

        String codigoCobertura = cabeceraOrigenOpt.map(Cabecera::getCodigoCobertura).orElse(null);
        String cobertura = cabeceraOrigenOpt.map(Cabecera::getCobertura).orElse(null);

        if (cabeceraOrigenOpt.isPresent() && cabeceraOrigenOpt.get().getIdEstado() != null && cabeceraOrigenOpt.get().getIdEstado() == 2) {
            throw new IllegalStateException("El trámite se encuentra finalizado. Debe reabrir el trámite para poder agregar prestaciones a un comprobante.");
        }

        // 1. Calcular el Debe en caso de creación manual de Cabecera (ND)
        BigDecimal totalDebeCalculado = null;
        if (!"Por ajuste de IVA".equals(tipoNd) && registros != null && !registros.isEmpty()) {
            List<Integer> idsPrestaciones = registros.stream().filter(p -> p.getId() != null).map(RegistroAuditoriaDTO::getId).toList();
            Map<Integer, AmbLiquidado> prestacionesMap = ambLiquidadoRepository.findAllById(idsPrestaciones)
                    .stream().collect(Collectors.toMap(AmbLiquidado::getId, p -> p));

            BigDecimal sumaDebe = BigDecimal.ZERO;
            boolean huboPrestacionCalculada = false;

            for (RegistroAuditoriaDTO p : registros) {
                if (p.getId() == null) continue;
                BigDecimal importeRefactura = parsearMonto(p.getImporteRefactura());
                if (importeRefactura != null && importeRefactura.compareTo(BigDecimal.ZERO) > 0) {
                    AmbLiquidado prest = prestacionesMap.get(p.getId());
                    BigDecimal totalNeto = (prest != null && prest.getTotalNeto() != null) ? prest.getTotalNeto() : BigDecimal.ZERO;
                    BigDecimal iva = (prest != null && prest.getIva() != null) ? prest.getIva() : BigDecimal.ZERO;

                    BigDecimal ivaRefactura = BigDecimal.ZERO;
                    if (totalNeto.compareTo(BigDecimal.ZERO) > 0 && iva.compareTo(BigDecimal.ZERO) > 0) {
                        BigDecimal porcIva = iva.multiply(new BigDecimal("100")).divide(totalNeto, 6, java.math.RoundingMode.HALF_UP);
                        ivaRefactura = importeRefactura.multiply(porcIva).divide(new BigDecimal("100"), 2, java.math.RoundingMode.HALF_UP);
                    }

                    BigDecimal totalPrestacionConIva = importeRefactura.add(ivaRefactura).setScale(2, java.math.RoundingMode.HALF_UP);
                    sumaDebe = sumaDebe.add(totalPrestacionConIva);
                    huboPrestacionCalculada = true;
                }
            }
            if (huboPrestacionCalculada) {
                totalDebeCalculado = sumaDebe.setScale(2, java.math.RoundingMode.HALF_UP);
            }
        }

        // 2. Obtener o crear Cabecera
        Cabecera cabecera = resolverOCrearCabecera(datosNota, usuario, request.getOrigen(),
                request.getLetraOriginal(), request.getPtovtaOriginal(), request.getNumeroOriginal(),
                tipoRegistro, codigoCobertura, cobertura, cabeceraOrigenOpt,
                totalDebeCalculado != null ? totalDebeCalculado : BigDecimal.ZERO,
                BigDecimal.ZERO);

        boolean yaTeniaPrestaciones = (cabecera != null && cabecera.getId() != null) &&
                (notaDeDebitoRepository.existsByCabeceraId(cabecera.getId()) ||
                 ndAjusteDeIvaRepository.findByCabecera_Id(cabecera.getId()).isPresent());

        if ("Por ajuste de IVA".equals(tipoNd)) {
            BigDecimal importeRefactura = parsearMonto(datosNota.getImporteRefactura());
            if (importeRefactura == null || importeRefactura.compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("Debe ingresar un importe válido para la Nota de Débito por ajuste de IVA.");
            }
            if (notaDeDebitoRepository.existsByTiporegistroAndTipoNd(tipoRegistro, "Por ajuste de IVA")) {
                throw new IllegalArgumentException("Ya existe una Nota de Débito por ajuste de IVA para este comprobante.");
            }

            // 2. Guardar NotaDeDebito vinculada a Cabecera
            NotaDeDebito nd = new NotaDeDebito();
            nd.setCabecera(cabecera);
            nd.setTipoNd("Por ajuste de IVA");
            nd.setImporterefactura(importeRefactura);
            nd.setUsuario(usuario);
            nd.setCargadocompletamente(true);

            notaDeDebitoRepository.save(nd);
            String tipoImp = yaTeniaPrestaciones ? "Agregado de prestaciones a imputación" : "ND_AJUSTE_IVA";
            registrarImputacion(usuario, cabeceraOrigenOpt.orElse(null), cabecera, tipoImp);
            return;
        }

        if (registros == null || registros.isEmpty())
            return;

        // Regla 4: Como máximo 1 ND Prestacional a partir de una NC
        if ("NC".equalsIgnoreCase(resolverTipoBase(request.getOrigen()))) {
            List<DocumentoAsociadoDTO> ndsExistentes = obtenerNotasDeDebitoCreadasParaNC(
                    request.getLetraOriginal(),
                    Integer.valueOf(request.getPtovtaOriginal().toString()),
                    Integer.valueOf(request.getNumeroOriginal().toString())
            );
            boolean yaTieneNdPrestacional = ndsExistentes.stream().anyMatch(d -> !"Por ajuste de IVA".equalsIgnoreCase(d.getTipoNd()));
            if (yaTieneNdPrestacional) {
                boolean esMismaCabecera = ndsExistentes.stream().anyMatch(d ->
                        Objects.equals(d.getLetra(), letraDoc) &&
                        Objects.equals(d.getPtovta(), puntoVenta) &&
                        Objects.equals(d.getNumero(), numero));
                if (!esMismaCabecera) {
                    throw new IllegalArgumentException("Ya existe una Nota de Débito Prestacional para la Nota de Crédito seleccionada.");
                }
            }
        }

        List<Integer> idsPrestaciones = registros.stream().filter(p -> p.getId() != null).map(RegistroAuditoriaDTO::getId).toList();
        Map<Integer, AmbLiquidado> prestacionesMap = ambLiquidadoRepository.findAllById(idsPrestaciones)
                .stream().collect(Collectors.toMap(AmbLiquidado::getId, p -> p));

        List<NotaDeDebito> notasDebitoAGuardar = new ArrayList<>();

        for (RegistroAuditoriaDTO p : registros) {
            Integer idPrestacion = p.getId();
            if (idPrestacion == null) continue;
            AmbLiquidado prestacion = prestacionesMap.get(idPrestacion);
            if (prestacion == null)
                continue;

            BigDecimal importeRefactura = parsearMonto(p.getImporteRefactura());
            Integer diasFacturados = parsearEntero(p.getDiasFacturados());

            notaDeCreditoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_NumeroAndPrestacionId(
                    request.getLetraOriginal(),
                    Integer.valueOf(request.getPtovtaOriginal().toString()),
                    Integer.valueOf(request.getNumeroOriginal().toString()),
                    idPrestacion).ifPresent(ncPadre -> {
                        if (ncPadre.getCabecera() != null) {
                            Cabecera ncCab = ncPadre.getCabecera();
                            Long targetGrupo = ncCab.getAsociadogrupo() != null && ncCab.getAsociadogrupo() != 0
                                    ? ncCab.getAsociadogrupo()
                                    : (ncCab.getGrupo() != null && ncCab.getGrupo() != 0
                                            ? ncCab.getGrupo()
                                            : (ncCab.getAsociado() != null && ncCab.getAsociado() != 0
                                                    ? ncCab.getAsociado()
                                                    : ncCab.getId()));
                            if (targetGrupo != null && (cabecera.getAsociadogrupo() == null || cabecera.getAsociadogrupo() == 0)) {
                                cabecera.setAsociadogrupo(targetGrupo);
                                if (cabecera.getAsociado() == null) {
                                    cabecera.setAsociado(ncCab.getId());
                                }
                                if (cabecera.getGrupo() == null || cabecera.getGrupo() == 0) {
                                    cabecera.setGrupo(ncCab.getGrupo() != null && ncCab.getGrupo() != 0 ? ncCab.getGrupo() : targetGrupo);
                                }
                                cabeceraRepository.save(cabecera);
                            }
                        }

                        final NotaDeDebito nd;
                        if (ncPadre.getNotaDeDebitoPadre() == null) {
                            if (tipoNd == null || tipoNd.trim().isEmpty()) {
                                throw new IllegalArgumentException("Debe especificar el tipo de Nota de Débito (Por ajuste de IVA o Por Refactura).");
                            }
                            if (notaDeDebitoRepository.existsByNotaDeCreditoPadreIdAndTipoNdAndOrigenNoBDD(ncPadre.getId(), tipoNd)) {
                                throw new IllegalArgumentException("Ya existe una Nota de Débito de tipo '" + tipoNd + "' para la Nota de Crédito seleccionada.");
                            }
                            nd = new NotaDeDebito();
                        } else {
                            nd = notaDeDebitoRepository.findByNotaDeCreditoPadreId(ncPadre.getId())
                                    .orElse(new NotaDeDebito());
                        }

                        nd.setCabecera(cabecera);
                        nd.setPrestacion(prestacion);
                        nd.setNotaDeCreditoPadre(ncPadre);
                        nd.setTipoNd(tipoNd);
                        nd.setMotivorefactura(p.getMotivoRefactura());
                        nd.setImporterefactura(importeRefactura);
                        nd.setComentarios(p.getComentarios());
                        nd.setComentariosDebito(p.getComentariosDebito());
                        nd.setDiasfacturados(diasFacturados);
                        nd.setUsuario(usuario);
                        nd.setCodigo(p.getCodigo());
                        nd.setCargadocompletamente(true);

                        notasDebitoAGuardar.add(nd);
                    });
        }

        if (!notasDebitoAGuardar.isEmpty()) {
            notaDeDebitoRepository.saveAll(notasDebitoAGuardar);
            String tipoImp = yaTeniaPrestaciones ? "Agregado de prestaciones a imputación" : "ND";
            registrarImputacion(usuario, cabeceraOrigenOpt.orElse(null), cabecera, tipoImp);
        }
        // invalidarCacheTablero(); // Parche de rendimiento: el autoguardado parcial/silencioso no debe purgar la caché global del tablero
    }

    @Transactional
    public Map<Integer, Integer> procesarNuevaNotaCredito(NuevaNotaCreditoRequest request) {
        if (request == null) return Collections.emptyMap();
        String origen = request.getOrigen();
        String usuario = request.getUsuario();
        DatosNotaDTO datosNota = request.getDatosNota();
        List<RegistroAuditoriaDTO> registros = request.getRegistros();

        if (datosNota == null) return Collections.emptyMap();

        String tipoRegistro = obtenerTipoRegistro(origen, request.getLetraOriginal(),
                Integer.valueOf(request.getPtovtaOriginal().toString()),
                Integer.valueOf(request.getNumeroOriginal().toString()));

        // Obtener código y nombre de cobertura del comprobante origen
        Optional<Cabecera> cabeceraOrigenOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(
                resolverTiposEquivalentes(origen), request.getLetraOriginal(),
                Integer.valueOf(request.getPtovtaOriginal().toString()),
                Integer.valueOf(request.getNumeroOriginal().toString()))
                .stream()
                .findFirst();

        String codigoCobertura = cabeceraOrigenOpt.map(Cabecera::getCodigoCobertura).orElse(null);
        String cobertura = cabeceraOrigenOpt.map(Cabecera::getCobertura).orElse(null);

        if (cabeceraOrigenOpt.isPresent() && cabeceraOrigenOpt.get().getIdEstado() != null && cabeceraOrigenOpt.get().getIdEstado() == 2) {
            throw new IllegalStateException("El trámite se encuentra finalizado. Debe reabrir el trámite para poder agregar prestaciones a un comprobante.");
        }

        boolean esConjunta = "Prestacional y Ajuste de IVA".equalsIgnoreCase(datosNota.getTipoNc())
                || "Mixta".equalsIgnoreCase(datosNota.getTipoNc());

        Map<Integer, Integer> idsMapeados = new HashMap<>();

        // Crear/persistir prestaciones manuales que vengan sin ID persistido aún (id == null || id < 0)
        if (registros != null) {
            for (RegistroAuditoriaDTO reg : registros) {
                if (reg != null && Boolean.TRUE.equals(reg.getEsManual()) && (reg.getId() == null || reg.getId() < 0)) {
                    Integer idProvisorio = reg.getId();
                    AmbLiquidado alManual = persistirPrestacionManual(reg, cabeceraOrigenOpt.orElse(null), usuario);
                    reg.setId(alManual.getId());
                    if (idProvisorio != null) {
                        idsMapeados.put(idProvisorio, alManual.getId());
                    }
                }
            }
        }

        // 1. Calcular el Haber en caso de creación manual de Cabecera (NC)
        BigDecimal totalHaberCalculado = null;
        if (!"Por ajuste de IVA".equals(datosNota.getTipoNc()) && registros != null && !registros.isEmpty()) {
            List<Integer> idsPrestaciones = registros.stream().filter(p -> p.getId() != null).map(RegistroAuditoriaDTO::getId).toList();
            Map<Integer, AmbLiquidado> prestacionesMap = ambLiquidadoRepository.findAllById(idsPrestaciones)
                    .stream().collect(Collectors.toMap(AmbLiquidado::getId, p -> p));

            // Validar que ninguna de las facturas de origen de las prestaciones esté finalizada
            for (AmbLiquidado alItem : prestacionesMap.values()) {
                if (alItem.getCabecera() != null && alItem.getCabecera().getIdEstado() != null && alItem.getCabecera().getIdEstado() == 2) {
                    String numComp = alItem.getCabecera().getComprobante() != null ? alItem.getCabecera().getComprobante() : String.valueOf(alItem.getCabecera().getId());
                    throw new IllegalStateException("El trámite del comprobante " + numComp + " se encuentra finalizado. Debe reabrir el trámite para poder agregar prestaciones a un comprobante.");
                }
            }

            BigDecimal sumaHaber = BigDecimal.ZERO;
            boolean huboPrestacionCalculada = false;

            for (RegistroAuditoriaDTO p : registros) {
                if (p.getId() == null) continue;
                String debitoAceptadoStr = p.getDebitoAceptado() != null ? p.getDebitoAceptado().toString().trim().toUpperCase() : "";
                if ("SI".equals(debitoAceptadoStr) || "NO".equals(debitoAceptadoStr) || "TRUE".equals(debitoAceptadoStr) || "FALSE".equals(debitoAceptadoStr)) {
                    BigDecimal importeDebitado = parsearMonto(p.getImporteDebitado());
                    if (importeDebitado != null && importeDebitado.compareTo(BigDecimal.ZERO) > 0) {
                        AmbLiquidado prest = prestacionesMap.get(p.getId());
                        BigDecimal totalNeto = (prest != null && prest.getTotalNeto() != null) ? prest.getTotalNeto() : BigDecimal.ZERO;
                        BigDecimal iva = (prest != null && prest.getIva() != null) ? prest.getIva() : BigDecimal.ZERO;

                        BigDecimal ivaDebitado = BigDecimal.ZERO;
                        if (totalNeto.compareTo(BigDecimal.ZERO) > 0 && iva.compareTo(BigDecimal.ZERO) > 0) {
                            BigDecimal porcIva = iva.multiply(new BigDecimal("100")).divide(totalNeto, 6, java.math.RoundingMode.HALF_UP);
                            ivaDebitado = importeDebitado.multiply(porcIva).divide(new BigDecimal("100"), 2, java.math.RoundingMode.HALF_UP);
                        }

                        BigDecimal totalPrestacionConIva = importeDebitado.add(ivaDebitado).setScale(2, java.math.RoundingMode.HALF_UP);
                        sumaHaber = sumaHaber.add(totalPrestacionConIva);
                        huboPrestacionCalculada = true;
                    }
                }
            }
            if (huboPrestacionCalculada) {
                totalHaberCalculado = sumaHaber.setScale(2, java.math.RoundingMode.HALF_UP);
            }
        }

        if (esConjunta) {
            BigDecimal ivaAjuste = parsearMonto(datosNota.getIva());
            if (ivaAjuste != null && ivaAjuste.compareTo(BigDecimal.ZERO) > 0) {
                totalHaberCalculado = (totalHaberCalculado != null ? totalHaberCalculado : BigDecimal.ZERO)
                        .add(ivaAjuste).setScale(2, java.math.RoundingMode.HALF_UP);
            }
        }

        // 2. Obtener o crear Cabecera
        Cabecera cabecera = resolverOCrearCabecera(datosNota, usuario, origen,
                request.getLetraOriginal(), request.getPtovtaOriginal(), request.getNumeroOriginal(),
                tipoRegistro, codigoCobertura, cobertura, cabeceraOrigenOpt,
                BigDecimal.ZERO,
                totalHaberCalculado != null ? totalHaberCalculado : BigDecimal.ZERO);

        boolean yaTeniaPrestaciones = (cabecera != null && cabecera.getId() != null) &&
                (notaDeCreditoRepository.existsByCabeceraId(cabecera.getId()) ||
                 ncAjusteDeIvaRepository.findByCabecera_Id(cabecera.getId()).isPresent());

        // Manejo especial para NC por Ajuste de IVA No prestacional (por concepto)
        if ("Por ajuste de IVA".equals(datosNota.getTipoNc()) && "No prestacional".equals(datosNota.getSubtipoIva())) {
            BigDecimal neto = parsearMonto(datosNota.getNeto());
            BigDecimal iva = parsearMonto(datosNota.getIva());
            BigDecimal porcIva = parsearMonto(datosNota.getPorcIva());

            if (neto == null || iva == null || porcIva == null) {
                throw new IllegalArgumentException("Debe ingresar el neto, IVA y porcentaje de IVA válidos para la NC por Ajuste de IVA No prestacional.");
            }

            // 2. Guardar exclusivamente en NcAjusteDeIva vinculada a la Cabecera
            NcAjusteDeIva ncIva = new NcAjusteDeIva();
            ncIva.setCabecera(cabecera);
            if (cabecera != null) {
                ncIva.setLetraNc(cabecera.getLetra());
                ncIva.setPtovtaNc(cabecera.getPtovta());
                ncIva.setTipoNc(cabecera.getTipo());
                ncIva.setNumeroNc(cabecera.getNumero());
            }
            ncIva.setLetraFc(request.getLetraOriginal());
            ncIva.setPtovtaFc(Integer.valueOf(request.getPtovtaOriginal().toString()));
            ncIva.setTipoFc(origen);
            ncIva.setNumeroFc(Integer.valueOf(request.getNumeroOriginal().toString()));
            ncIva.setNeto(neto);
            ncIva.setIva(iva);
            ncIva.setPorcIva(porcIva);

            ncAjusteDeIvaRepository.save(ncIva);
            String tipoImp = yaTeniaPrestaciones ? "Agregado de prestaciones a imputación" : "NC_AJUSTE_IVA";
            registrarImputacion(usuario, cabeceraOrigenOpt.orElse(null), cabecera, tipoImp);
            return idsMapeados;
        }

        if (esConjunta) {
            BigDecimal neto = parsearMonto(datosNota.getNeto());
            BigDecimal iva = parsearMonto(datosNota.getIva());
            BigDecimal porcIva = parsearMonto(datosNota.getPorcIva());

            if (neto == null || iva == null || porcIva == null) {
                throw new IllegalArgumentException("Debe ingresar el neto, IVA y porcentaje de IVA válidos para el Ajuste de IVA.");
            }

            NcAjusteDeIva ncIva = new NcAjusteDeIva();
            ncIva.setCabecera(cabecera);
            if (cabecera != null) {
                ncIva.setLetraNc(cabecera.getLetra());
                ncIva.setPtovtaNc(cabecera.getPtovta());
                ncIva.setTipoNc(cabecera.getTipo());
                ncIva.setNumeroNc(cabecera.getNumero());
            }
            ncIva.setLetraFc(request.getLetraOriginal());
            ncIva.setPtovtaFc(Integer.valueOf(request.getPtovtaOriginal().toString()));
            ncIva.setTipoFc(origen);
            ncIva.setNumeroFc(Integer.valueOf(request.getNumeroOriginal().toString()));
            ncIva.setNeto(neto);
            ncIva.setIva(iva);
            ncIva.setPorcIva(porcIva);

            ncAjusteDeIvaRepository.save(ncIva);
        }

        if (registros == null || registros.isEmpty())
            return idsMapeados;

        List<Integer> idsPrestaciones = registros.stream().filter(p -> p.getId() != null).map(RegistroAuditoriaDTO::getId).toList();
        Map<Integer, AmbLiquidado> prestacionesMap = ambLiquidadoRepository.findAllById(idsPrestaciones)
                .stream().collect(Collectors.toMap(AmbLiquidado::getId, p -> p));

        List<NotaDeCredito> notasCreditoAGuardar = new ArrayList<>();

        for (RegistroAuditoriaDTO p : registros) {
            Integer idPrestacion = p.getId();
            if (idPrestacion == null) continue;
            AmbLiquidado prestacion = prestacionesMap.get(idPrestacion);
            if (prestacion == null)
                continue;

            BigDecimal importeDebitado = parsearMonto(p.getImporteDebitado());
            BigDecimal importeRefactura = parsearMonto(p.getImporteRefactura());
            Boolean debitoAceptadoBool = parsearBooleano(p.getDebitoAceptado());
            Integer diasFacturados = parsearEntero(p.getDiasFacturados());
            String prestacionEnglobante = p.getPrestacionEnglobante() != null ? p.getPrestacionEnglobante() : "";

            String origenBase = resolverTipoBase(origen);
            if ("FC".equals(origenBase)) {
                NotaDeCredito nc = obtenerOCrearNotaCreditoPrimaria(idPrestacion);
                if (nc.getCabecera() != null && nc.getCabecera().getId() != null
                        && cabecera != null && !Objects.equals(nc.getCabecera().getId(), cabecera.getId())) {
                    String compNc = describirCabecera(nc.getCabecera());
                    log.warn("Intento bloqueado de reasignar prestación id={} de NC {} hacia NC {}",
                            idPrestacion, compNc, describirCabecera(cabecera));
                    throw new IllegalArgumentException(
                            "La prestación (ID " + idPrestacion + ") ya se encuentra imputada en la Nota de Crédito " + compNc +
                            " y no puede reasignarse a otra Nota de Crédito.");
                }

                nc.setCabecera(cabecera);
                nc.setPrestacion(prestacion);
                nc.setCabeceraFacturaDestino(cabeceraOrigenOpt.orElse(null));
                nc.setMotivoDebito(p.getMotivoDebito());
                nc.setImporteDebitado(importeDebitado);
                nc.setDebitoaceptado(debitoAceptadoBool);
                nc.setMotivoderefactura(p.getMotivoRefactura());
                nc.setImportederefactura(importeRefactura);
                nc.setPrestacionenglobante(prestacionEnglobante);
                nc.setComentarios(p.getComentarios());
                nc.setComentariosDebito(p.getComentariosDebito());
                nc.setDiasfacturados(diasFacturados);
                nc.setUsuario(usuario);
                nc.setCargadocompletamente(true);

                notasCreditoAGuardar.add(nc);

            } else if ("ND".equals(origenBase)) {
                notaDeDebitoRepository.findByCabecera_LetraAndCabecera_PtovtaAndCabecera_NumeroAndPrestacionId(
                        request.getLetraOriginal(),
                        Integer.valueOf(request.getPtovtaOriginal().toString()),
                        Integer.valueOf(request.getNumeroOriginal().toString()),
                        idPrestacion).ifPresent(ndPadre -> {
                            String motivoNd = ndPadre.getMotivorefactura();
                            if ("Por ajuste de IVA".equals(motivoNd)) {
                                throw new IllegalArgumentException(
                                        "No se puede generar una NC a partir de un ajuste de IVA");
                            }

                            NotaDeCredito nc = notaDeCreditoRepository.findByNotaDeDebitoPadreId(ndPadre.getId())
                                    .orElse(new NotaDeCredito());

                            nc.setCabecera(cabecera);
                            nc.setPrestacion(prestacion);
                            nc.setNotaDeDebitoPadre(ndPadre);
                            nc.setMotivoDebito(p.getMotivoDebito());
                            nc.setImporteDebitado(importeDebitado);
                            nc.setDebitoaceptado(debitoAceptadoBool);
                            nc.setMotivoderefactura(p.getMotivoRefactura());
                            nc.setImportederefactura(importeRefactura);
                            nc.setPrestacionenglobante(prestacionEnglobante);
                            nc.setComentarios(p.getComentarios());
                            nc.setComentariosDebito(p.getComentariosDebito());
                            nc.setDiasfacturados(diasFacturados);
                            nc.setUsuario(usuario);
                            nc.setCargadocompletamente(true);

                            notasCreditoAGuardar.add(nc);
                        });
            }
        }

        if (!notasCreditoAGuardar.isEmpty()) {
            notaDeCreditoRepository.saveAll(notasCreditoAGuardar);
            String tipoImp = yaTeniaPrestaciones ? "Agregado de prestaciones a imputación" : (esConjunta ? "NC_CONJUNTA" : "NC");
            Cabecera cabeceraMadre = cabeceraOrigenOpt.orElse(null);
            registrarImputacion(usuario, cabeceraMadre, cabecera, tipoImp);

            // Registrar imputaciones para facturas secundarias (multi-factura)
            Set<Long> idsCabecerasYaImputadas = new HashSet<>();
            if (cabeceraMadre != null && cabeceraMadre.getId() != null) {
                idsCabecerasYaImputadas.add(cabeceraMadre.getId());
            }

            for (NotaDeCredito ncItem : notasCreditoAGuardar) {
                if (ncItem.getPrestacion() != null && ncItem.getPrestacion().getCabecera() != null) {
                    Cabecera cabSecundaria = ncItem.getPrestacion().getCabecera();
                    if (cabSecundaria.getId() != null && !idsCabecerasYaImputadas.contains(cabSecundaria.getId())) {
                        idsCabecerasYaImputadas.add(cabSecundaria.getId());
                        registrarImputacion(usuario, cabSecundaria, cabecera, "NC_MULTIFACTURA_COMPARTIDA");
                    }
                }
            }

            if ("FC".equals(resolverTipoBase(origen)) && cabecera != null && cabecera.getId() != null && cabeceraMadre != null && cabeceraMadre.getId() != null) {
                if (request.getHuellaArchivo() != null) {
                    registrarHuellaArchivo(cabeceraMadre.getId(), cabecera.getId(), request.getHuellaArchivo(), idsMapeados, usuario);
                }
                vincularHuellasExistentesANotaCredito(cabeceraMadre.getId(), cabecera.getId(), idsPrestaciones);
            }
        }
        invalidarCacheTablero();
        return idsMapeados;
    }

    @Transactional
    public void editarNcAjusteDeIva(NuevaNotaCreditoRequest request) {
        if (request == null || request.getDatosNota() == null) return;

        DatosNotaDTO datosNota = request.getDatosNota();
        String letraFc = request.getLetraOriginal();
        Integer ptovtaFc = Integer.valueOf(request.getPtovtaOriginal().toString());
        Integer numeroFc = Integer.valueOf(request.getNumeroOriginal().toString());

        Optional<NcAjusteDeIva> ncIvaOpt = ncAjusteDeIvaRepository.findByLetraFcAndPtovtaFcAndNumeroFc(letraFc, ptovtaFc, numeroFc);
        if (ncIvaOpt.isEmpty()) {
            throw new IllegalArgumentException("No se encontró la Nota de Crédito por Ajuste de IVA asociada a la Factura.");
        }

        NcAjusteDeIva ncIva = ncIvaOpt.get();
        Cabecera cabNc = ncIva.getCabecera();

        Integer nuevoPtovta = Integer.valueOf(datosNota.getPuntoVenta().toString());
        Integer nuevoNumero = Integer.valueOf(datosNota.getNumero().toString());
        String nuevoTipo = datosNota.getTipo();
        String nuevaLetra = datosNota.getLetra();

        // Validar si cambió identificador y si colisiona con otro comprobante
        if (cabNc != null) {
            boolean cambioIdentificador = !nuevoTipo.equalsIgnoreCase(cabNc.getTipo()) ||
                                          !nuevaLetra.equalsIgnoreCase(cabNc.getLetra()) ||
                                          !nuevoPtovta.equals(cabNc.getPtovta()) ||
                                          !nuevoNumero.equals(cabNc.getNumero());

            if (cambioIdentificador && cabeceraRepository.existsByTipoAndLetraAndPtovtaAndNumero(nuevoTipo, nuevaLetra, nuevoPtovta, nuevoNumero)) {
                throw new IllegalArgumentException(
                    String.format("Ya existe otra Nota de Crédito registrada con los datos especificados (%s %s-%04d-%08d).",
                        nuevoTipo, nuevaLetra, nuevoPtovta, nuevoNumero)
                );
            }

            cabNc.setTipo(nuevoTipo);
            cabNc.setLetra(nuevaLetra);
            cabNc.setPtovta(nuevoPtovta);
            cabNc.setNumero(nuevoNumero);

            if (datosNota.getFecha() != null && !datosNota.getFecha().toString().trim().isEmpty()) {
                try {
                    cabNc.setFecha(java.sql.Date.valueOf(datosNota.getFecha().toString()).toLocalDate());
                } catch (Exception ignored) {}
            }
            cabeceraRepository.save(cabNc);
        }

        BigDecimal neto = parsearMonto(datosNota.getNeto());
        BigDecimal iva = parsearMonto(datosNota.getIva());
        BigDecimal porcIva = parsearMonto(datosNota.getPorcIva());

        ncIva.setNeto(neto != null ? neto : BigDecimal.ZERO);
        ncIva.setIva(iva != null ? iva : BigDecimal.ZERO);
        ncIva.setPorcIva(porcIva != null ? porcIva : BigDecimal.ZERO);
        if (cabNc != null) {
            ncIva.setLetraNc(cabNc.getLetra());
            ncIva.setPtovtaNc(cabNc.getPtovta());
            ncIva.setTipoNc(cabNc.getTipo());
            ncIva.setNumeroNc(cabNc.getNumero());
        }

        ncAjusteDeIvaRepository.save(ncIva);
        invalidarCacheTablero();
    }

    private BigDecimal parsearMonto(Object valor) {
        if (valor == null || valor.toString().trim().isEmpty()) {
            return null;
        }
        return new BigDecimal(valor.toString());
    }

    private Boolean parsearBooleano(Object valor) {
        if (valor == null) return null;
        String s = valor.toString().trim().toUpperCase();
        if ("SI".equals(s) || "S".equals(s) || "TRUE".equals(s))
            return true;
        if ("NO".equals(s) || "N".equals(s) || "FALSE".equals(s))
            return false;
        return null;
    }

    private Integer parsearEntero(Object valor) {
        if (valor == null || valor.toString().trim().isEmpty()) {
            return null;
        }
        return Integer.valueOf(valor.toString());
    }

    public DocumentoAsociadoDTO obtenerDocumentoAsociadoParaNC(String letra, int ptovta, int numero) {
        List<Object[]> rows = notaDeCreditoRepository.findDocumentoAsociadoPadreRaw(letra, ptovta, numero);
        if (rows != null && !rows.isEmpty()) {
            Object[] row = rows.get(0);
            String tipo = row[0] != null ? row[0].toString() : "FC";
            String l = row[1] != null ? row[1].toString() : "";
            Integer p = row[2] != null ? ((Number) row[2]).intValue() : 0;
            Integer n = row[3] != null ? ((Number) row[3]).intValue() : 0;
            LocalDate f = null;
            if (row[4] != null) {
                if (row[4] instanceof java.sql.Date sqlDate) {
                    f = sqlDate.toLocalDate();
                } else if (row[4] instanceof LocalDate localDate) {
                    f = localDate;
                } else {
                    try {
                        f = LocalDate.parse(row[4].toString());
                    } catch (Exception e) {
                        f = null;
                    }
                }
            }
            return new DocumentoAsociadoDTO(tipo, l, p, n, f);
        }
        return null;
    }

    public List<DocumentoAsociadoDTO> obtenerFacturasAsociadasParaNC(String letra, int ptovta, int numero) {
        return notaDeCreditoRepository.findFacturasAsociadasANc(letra, ptovta, numero);
    }

    @Transactional
    public void procesarNuevaNotaDebitoAjusteIva(NuevaNotaDebitoAjusteIvaRequest request) {
        if (request == null) return;

        String tipoNd = request.getTipoNd();
        String letraNd = request.getLetraNd();
        Integer ptovtaNd = Integer.valueOf(request.getPtovtaNd().toString());
        Integer numeroNd = Integer.valueOf(request.getNumeroNd().toString());
        String usuario = request.getUsuario();

        BigDecimal neto = parsearMonto(request.getNeto());
        BigDecimal iva = parsearMonto(request.getIva());
        BigDecimal porcIva = parsearMonto(request.getPorcIva());

        if (neto == null || iva == null || porcIva == null) {
            throw new IllegalArgumentException("Debe ingresar valores de Neto, IVA y Porcentaje de IVA válidos para la Nota de Débito por Ajuste de IVA.");
        }

        // Regla 4: Como máximo 1 ND por Ajuste de IVA para una misma NC
        Integer ptovtaNcInt = Integer.valueOf(request.getPtovtaNc().toString());
        Integer numeroNcInt = Integer.valueOf(request.getNumeroNc().toString());
        if (ndAjusteDeIvaRepository.findByLetraNcAndPtovtaNcAndNumeroNc(request.getLetraNc(), ptovtaNcInt, numeroNcInt).isPresent()) {
            throw new IllegalArgumentException("Ya existe una Nota de Débito por Ajuste de IVA para la Nota de Crédito seleccionada.");
        }

        LocalDate fechaDoc = (request.getFecha() != null && !request.getFecha().toString().trim().isEmpty())
                ? java.sql.Date.valueOf(request.getFecha().toString().trim()).toLocalDate()
                : LocalDate.now();

        String tipoNcOrigen = request.getTipoNc() != null ? request.getTipoNc() : "NC";
        String tipoRegistro = obtenerTipoRegistro(tipoNcOrigen, request.getLetraNc(),
                Integer.valueOf(request.getPtovtaNc().toString()),
                Integer.valueOf(request.getNumeroNc().toString()));

        // Obtener código y nombre de cobertura del comprobante origen (NC)
        Optional<Cabecera> cabeceraOrigenOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(
                resolverTiposEquivalentes(tipoNcOrigen), request.getLetraNc(),
                Integer.valueOf(request.getPtovtaNc().toString()),
                Integer.valueOf(request.getNumeroNc().toString()))
                .stream()
                .findFirst();

        String codigoCobertura = cabeceraOrigenOpt.map(Cabecera::getCodigoCobertura).orElse(null);
        String cobertura = cabeceraOrigenOpt.map(Cabecera::getCobertura).orElse(null);

        if (cabeceraOrigenOpt.isPresent() && cabeceraOrigenOpt.get().getIdEstado() != null && cabeceraOrigenOpt.get().getIdEstado() == 2) {
            throw new IllegalStateException("El trámite se encuentra finalizado. Debe reabrir el trámite para poder agregar prestaciones a un comprobante.");
        }

        // 1. Obtener o crear Cabecera
        DatosNotaDTO mockDatos = new DatosNotaDTO();
        mockDatos.setTipo(tipoNd);
        mockDatos.setLetra(letraNd);
        mockDatos.setPuntoVenta(ptovtaNd);
        mockDatos.setNumero(numeroNd);
        mockDatos.setFecha(request.getFecha());
        mockDatos.setIdCabeceraSeleccionada(request.getIdCabeceraSeleccionada());
        mockDatos.setCreadoManualmente(request.isCreadoManualmente());

        BigDecimal totalDebe = (neto != null ? neto : BigDecimal.ZERO).add(iva != null ? iva : BigDecimal.ZERO);
        Cabecera cabecera = resolverOCrearCabecera(mockDatos, usuario, tipoNcOrigen,
                request.getLetraNc(), request.getPtovtaNc(), request.getNumeroNc(),
                tipoRegistro, codigoCobertura, cobertura, cabeceraOrigenOpt, totalDebe, BigDecimal.ZERO);

        boolean yaTeniaPrestaciones = (cabecera != null && cabecera.getId() != null) &&
                (notaDeDebitoRepository.existsByCabeceraId(cabecera.getId()) ||
                 ndAjusteDeIvaRepository.findByCabecera_Id(cabecera.getId()).isPresent());

        // 2. Guardar NdAjusteDeIva vinculada a Cabecera
        NdAjusteDeIva ndIva = new NdAjusteDeIva();
        ndIva.setCabecera(cabecera);
        if (cabecera != null) {
            ndIva.setLetraNd(cabecera.getLetra());
            ndIva.setPtovtaNd(cabecera.getPtovta());
            ndIva.setTipoNd(cabecera.getTipo());
            ndIva.setNumeroNd(cabecera.getNumero());
        }
        ndIva.setTipoNc(request.getTipoNc());
        ndIva.setLetraNc(request.getLetraNc());
        ndIva.setPtovtaNc(Integer.valueOf(request.getPtovtaNc().toString()));
        ndIva.setNumeroNc(Integer.valueOf(request.getNumeroNc().toString()));
        ndIva.setNeto(neto);
        ndIva.setIva(iva);
        ndIva.setPorcIva(porcIva);

        ndAjusteDeIvaRepository.save(ndIva);
        String tipoImp = yaTeniaPrestaciones ? "Agregado de prestaciones a imputación" : "ND_AJUSTE_IVA";
        registrarImputacion(usuario, cabeceraOrigenOpt.orElse(null), cabecera, tipoImp);
        invalidarCacheTablero();
    }

    public List<CabeceraCandidataDTO> obtenerCabecerasDisponibles(String tipoRequerido, String origen, String letraOriginal, Integer ptovtaOriginal, Integer numeroOriginal) {
        List<String> tipos = resolverTiposEquivalentes(tipoRequerido);
        java.util.Set<Long> grupos = new java.util.HashSet<>();

        if (origen != null && letraOriginal != null && ptovtaOriginal != null && numeroOriginal != null) {
            String letraUpper = letraOriginal.trim().toUpperCase();
            Optional<Cabecera> cabOrigenOpt = cabeceraRepository.findByTipoInAndLetraAndPtovtaAndNumero(
                    resolverTiposEquivalentes(origen), letraUpper, ptovtaOriginal, numeroOriginal
            ).stream().findFirst();

            if (cabOrigenOpt.isEmpty()) {
                cabOrigenOpt = cabeceraRepository.findByLetraAndPtovtaAndNumero(letraUpper, ptovtaOriginal, numeroOriginal);
            }

            if (cabOrigenOpt.isPresent()) {
                Cabecera origenCab = cabOrigenOpt.get();
                if (origenCab.getId() != null) grupos.add(origenCab.getId());
                if (origenCab.getGrupo() != null) grupos.add(origenCab.getGrupo());
                if (origenCab.getAsociadogrupo() != null) grupos.add(origenCab.getAsociadogrupo());
                if (origenCab.getAsociado() != null) grupos.add(origenCab.getAsociado());
            }
        }

        List<Cabecera> candidatos;
        if (!grupos.isEmpty()) {
            candidatos = cabeceraRepository.findCandidatosPorTipoYGrupos(tipos, grupos);
        } else if (origen == null && letraOriginal == null && ptovtaOriginal == null && numeroOriginal == null) {
            candidatos = cabeceraRepository.findTop50ByTipoInOrderByFechaDescNumeroDesc(tipos);
        } else {
            candidatos = Collections.emptyList();
        }


        return candidatos.stream()
                .filter(c -> c.getId() != null)
                .map(c -> {
                    String tipoDoc = c.getTipo() != null ? c.getTipo().trim().toUpperCase() : "";
                    boolean esNc = "NC".equals(tipoDoc) || "NCE".equals(tipoDoc) || "NC".equalsIgnoreCase(tipoRequerido);
                    boolean tienePrestaciones;
                    if (esNc) {
                        boolean enNotadecredito = notaDeCreditoRepository.existsByCabeceraId(c.getId());
                        boolean enNcIva = buscarNcAjusteDeIvaSeguro(c).isPresent();
                        tienePrestaciones = enNotadecredito || enNcIva;
                    } else {
                        boolean enNotadedebito = notaDeDebitoRepository.existsByCabeceraId(c.getId());
                        boolean enNdIva = buscarNdAjusteDeIvaSeguro(c).isPresent();
                        tienePrestaciones = enNotadedebito || enNdIva;
                    }

                    CabeceraCandidataDTO dto = new CabeceraCandidataDTO(
                            c.getId(),
                            c.getTipo(),
                            c.getLetra(),
                            c.getPtovta(),
                            c.getNumero(),
                            c.getFecha(),
                            c.getDebe(),
                            c.getHaber(),
                            c.getGrupo(),
                            c.getAsociadogrupo(),
                            c.getCobertura(),
                            c.getCodigoCobertura()
                    );
                    dto.setTienePrestacionesImputadas(tienePrestaciones);
                    return dto;
                })
                .toList();
    }

    private Cabecera resolverOCrearCabecera(DatosNotaDTO datosNota, String usuario, String origen,
                                           String letraOriginal, Object ptovtaOriginal, Object numeroOriginal,
                                           String tipoRegistro, String codigoCobertura, String cobertura,
                                           Optional<Cabecera> cabeceraOrigenOpt,
                                           BigDecimal debeCalculado, BigDecimal haberCalculado) {
        Integer puntoVenta = datosNota.getPuntoVenta() != null ? Integer.valueOf(datosNota.getPuntoVenta().toString()) : 0;
        Integer numero = datosNota.getNumero() != null ? Integer.valueOf(datosNota.getNumero().toString()) : 0;
        String tipoDoc = datosNota.getTipo();
        String letraDoc = datosNota.getLetra();
        LocalDate fechaDoc = (datosNota.getFecha() != null && !datosNota.getFecha().toString().trim().isEmpty())
                ? java.sql.Date.valueOf(datosNota.getFecha().toString().trim()).toLocalDate()
                : LocalDate.now();

        Cabecera cabecera = null;
        if (datosNota.getIdCabeceraSeleccionada() != null) {
            cabecera = cabeceraRepository.findById(datosNota.getIdCabeceraSeleccionada()).orElse(null);
        }
        if (cabecera == null && tipoDoc != null && letraDoc != null && puntoVenta > 0 && numero > 0) {
            cabecera = cabeceraRepository.findByTipoAndLetraAndPtovtaAndNumero(tipoDoc, letraDoc, puntoVenta, numero).orElse(null);
            if (cabecera != null && cabeceraOrigenOpt.isPresent()) {
                Cabecera origenCab = cabeceraOrigenOpt.get();
                if (cabecera.getFecha() != null && origenCab.getFecha() != null && cabecera.getFecha().isBefore(origenCab.getFecha().minusMonths(3))) {
                    // La cabecera encontrada pertenece a un período/año anterior; no reutilizar para este expediente actual
                    cabecera = null;
                }
            }
        }

        if (cabecera == null) {
            // Se crea una nueva Cabecera marcada como ingresada manualmente con debe/haber calculado
            cabecera = new Cabecera(tipoDoc, letraDoc, puntoVenta, numero, fechaDoc, null, tipoRegistro, codigoCobertura, cobertura);
            cabecera.setOrigen("APP_MANUAL");
            cabecera.setDebe(debeCalculado != null ? debeCalculado : BigDecimal.ZERO);
            cabecera.setHaber(haberCalculado != null ? haberCalculado : BigDecimal.ZERO);
            if (cabeceraOrigenOpt.isPresent()) {
                Cabecera origenCab = cabeceraOrigenOpt.get();
                Long asociadogrupoDestino = origenCab.getAsociadogrupo() != null && origenCab.getAsociadogrupo() != 0
                        ? origenCab.getAsociadogrupo()
                        : (origenCab.getGrupo() != null && origenCab.getGrupo() != 0
                                ? origenCab.getGrupo()
                                : (origenCab.getAsociado() != null && origenCab.getAsociado() != 0
                                        ? origenCab.getAsociado()
                                        : origenCab.getId()));

                cabecera.setAsociado(origenCab.getId());
                cabecera.setGrupo(origenCab.getGrupo() != null && origenCab.getGrupo() != 0 ? origenCab.getGrupo() : asociadogrupoDestino);
                cabecera.setAsociadogrupo(asociadogrupoDestino);
            }
            Cabecera cabeceraGuardada = cabeceraRepository.save(cabecera);
            if (cabeceraGuardada != null) {
                cabecera = cabeceraGuardada;
            }

            // Registrar evento de telemetría/auditoría para notificar al Admin
            registrarEventoCreacionManual(usuario, origen, letraOriginal, ptovtaOriginal, numeroOriginal, tipoDoc, letraDoc, puntoVenta, numero);
        } else {
            // Si la cabecera ya existía en la base de datos:
            boolean modificado = false;
            if ("APP_MANUAL".equals(cabecera.getOrigen())) {
                if ((cabecera.getDebe() == null || cabecera.getDebe().compareTo(BigDecimal.ZERO) == 0) && debeCalculado != null) {
                    cabecera.setDebe(debeCalculado);
                    modificado = true;
                }
                if ((cabecera.getHaber() == null || cabecera.getHaber().compareTo(BigDecimal.ZERO) == 0) && haberCalculado != null) {
                    cabecera.setHaber(haberCalculado);
                    modificado = true;
                }
            }
            if (cabeceraOrigenOpt.isPresent()) {
                Cabecera origenCab = cabeceraOrigenOpt.get();
                Long asociadogrupoDestino = origenCab.getAsociadogrupo() != null && origenCab.getAsociadogrupo() != 0
                        ? origenCab.getAsociadogrupo()
                        : (origenCab.getGrupo() != null && origenCab.getGrupo() != 0
                                ? origenCab.getGrupo()
                                : (origenCab.getAsociado() != null && origenCab.getAsociado() != 0
                                        ? origenCab.getAsociado()
                                        : origenCab.getId()));

                if (cabecera.getAsociado() == null) {
                    cabecera.setAsociado(origenCab.getId());
                    modificado = true;
                }
                if (cabecera.getGrupo() == null || cabecera.getGrupo() == 0) {
                    cabecera.setGrupo(origenCab.getGrupo() != null && origenCab.getGrupo() != 0 ? origenCab.getGrupo() : asociadogrupoDestino);
                    modificado = true;
                }
                if (asociadogrupoDestino != null && (cabecera.getAsociadogrupo() == null || cabecera.getAsociadogrupo() == 0)) {
                    cabecera.setAsociadogrupo(asociadogrupoDestino);
                    modificado = true;
                }
                if (cabecera.getCodigoCobertura() == null && codigoCobertura != null) {
                    cabecera.setCodigoCobertura(codigoCobertura);
                    cabecera.setCobertura(cobertura);
                    modificado = true;
                }
            }
            if (modificado) {
                Cabecera cabeceraGuardada = cabeceraRepository.save(cabecera);
                if (cabeceraGuardada != null) {
                    cabecera = cabeceraGuardada;
                }
            }
        }

        return cabecera;
    }

    private void registrarEventoCreacionManual(String usuario, String origen, String letraOriginal, Object ptovtaOriginal, Object numeroOriginal,
                                              String tipoDoc, String letraDoc, Integer puntoVenta, Integer numero) {
        try {
            RegistroUsabilidad ru = new RegistroUsabilidad();
            ru.setUsuario(usuario != null ? usuario : "Sistema");
            ru.setFechaHora(ZonedDateTime.now());
            ru.setDocumentoReferencia(String.format("%s %s-%04d-%08d", tipoDoc, letraDoc, puntoVenta != null ? puntoVenta : 0, numero != null ? numero : 0));
            ru.setEvento("COMPROBANTE_CREADO_MANUALMENTE_FALTANTE_EN_CABECERA");
            ru.setCantidadRegistrosPendientes(0);
            registroUsabilidadRepository.save(ru);

            // Guardar en la tabla dedicada de notificaciones para el Administrador
            notificacionService.registrarNotificacionIngresoManual(usuario, tipoDoc, letraDoc, puntoVenta, numero, "Ingreso manual de comprobante faltante en cabecera");
        } catch (Exception ignored) {}
    }

    private void registrarImputacion(String usuarioRequest, Cabecera cabeceraOrigen, Cabecera cabeceraDestino, String tipoImputacion) {
        try {
            Long idDestino = cabeceraDestino != null ? cabeceraDestino.getId() : null;
            Long idOrigen = cabeceraOrigen != null ? cabeceraOrigen.getId() : null;

            if (idOrigen == null && cabeceraDestino != null && cabeceraDestino.getAsociado() != null) {
                idOrigen = cabeceraDestino.getAsociado();
            }

            if (idDestino == null || idOrigen == null) {
                return;
            }

            String usuario = usuarioRequest;
            if (usuario == null || usuario.trim().isEmpty()) {
                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                if (auth != null && auth.getName() != null && !auth.getName().trim().isEmpty()) {
                    usuario = auth.getName();
                } else {
                    usuario = "Desconocido";
                }
            }

            String comprobanteOrigen = cabeceraOrigen != null
                    ? String.format("%s %s-%04d-%08d",
                        cabeceraOrigen.getTipo() != null ? cabeceraOrigen.getTipo() : "",
                        cabeceraOrigen.getLetra() != null ? cabeceraOrigen.getLetra() : "",
                        cabeceraOrigen.getPtovta() != null ? cabeceraOrigen.getPtovta() : 0,
                        cabeceraOrigen.getNumero() != null ? cabeceraOrigen.getNumero() : 0)
                    : null;

            String comprobanteDestino = cabeceraDestino != null
                    ? String.format("%s %s-%04d-%08d",
                        cabeceraDestino.getTipo() != null ? cabeceraDestino.getTipo() : "",
                        cabeceraDestino.getLetra() != null ? cabeceraDestino.getLetra() : "",
                        cabeceraDestino.getPtovta() != null ? cabeceraDestino.getPtovta() : 0,
                        cabeceraDestino.getNumero() != null ? cabeceraDestino.getNumero() : 0)
                    : null;

            RegistroImputacion registro = new RegistroImputacion();
            registro.setUsuario(usuario);
            registro.setFechaHora(ZonedDateTime.now());
            registro.setIdCabeceraOrigen(idOrigen);
            registro.setIdCabeceraDestino(idDestino);
            registro.setTipoImputacion(tipoImputacion);
            registro.setOrigenCabecera(cabeceraDestino != null ? cabeceraDestino.getOrigen() : null);
            registro.setComprobanteOrigen(comprobanteOrigen);
            registro.setComprobanteDestino(comprobanteDestino);

            registroImputacionRepository.save(registro);
        } catch (Exception e) {
            throw e;
        }
    }

    public boolean tieneNcAjusteIva(String tipoFc, String letraFc, int ptovtaFc, int numeroFc) {
        if (letraFc == null || letraFc.trim().isEmpty()) {
            return false;
        }
        String tipoUpper = (tipoFc != null && !tipoFc.trim().isEmpty()) ? tipoFc.trim().toUpperCase() : "FC";
        String letraUpper = letraFc.trim().toUpperCase();

        boolean existeEnNcAjusteIva = ncAjusteDeIvaRepository.existsByLetraFcAndPtovtaFcAndNumeroFc(letraUpper, ptovtaFc, numeroFc);
        boolean existeEnNotaCredito = notaDeCreditoRepository.existsByFacturaAndIvaMalFacturado(letraUpper, ptovtaFc, numeroFc);
        return existeEnNcAjusteIva || existeEnNotaCredito;
    }

    @Transactional
    public CambioEstadoResponse cambiarEstadoGrupo(Long idGrupo, int nuevoEstado, boolean forzarCierre) {
        if (idGrupo == null) {
            throw new IllegalArgumentException("El ID de grupo no puede ser nulo.");
        }

        List<Cabecera> cabeceras = cabeceraRepository.findByGrupoOrAsociadogrupoOrId(idGrupo);
        if (cabeceras.isEmpty()) {
            Optional<Cabecera> cabOpt = cabeceraRepository.findById(idGrupo);
            if (cabOpt.isPresent()) {
                Cabecera c = cabOpt.get();
                Long gId = c.getAsociadogrupo() != null ? c.getAsociadogrupo() : c.getGrupo();
                if (gId != null && gId != 0L) {
                    cabeceras = cabeceraRepository.findByGrupoOrAsociadogrupoOrId(gId);
                }
                if (cabeceras.isEmpty()) {
                    cabeceras = List.of(c);
                }
            }
        }

        if (nuevoEstado == 1) {
            // Reabrir: Actualiza a 1 sin validaciones
            for (Cabecera c : cabeceras) {
                c.setIdEstado(1);
            }
            cabeceraRepository.saveAll(cabeceras);
            return new CambioEstadoResponse(false, null, true);
        } else if (nuevoEstado == 2) {
            // Finalizar:
            // Regla de Negocio: Los débitos "No Aceptados" se identifican en la tabla notadecredito cuando la columna debitoaceptado es NULL.
            // Validación: Calculá si hay diferencias entre la suma total de los débitos no aceptados (debitoaceptado IS NULL) y el total refacturado en la ND2 vinculada.
            List<Long> cabeceraIds = cabeceras.stream()
                    .map(Cabecera::getId)
                    .filter(Objects::nonNull)
                    .toList();

            List<NotaDeCredito> ncs = cabeceraIds.isEmpty() ? List.of() : notaDeCreditoRepository.findByCabecera_IdIn(cabeceraIds);
            List<NotaDeDebito> nds = cabeceraIds.isEmpty() ? List.of() : notaDeDebitoRepository.findByCabecera_IdIn(cabeceraIds);

            BigDecimal totalDebitosNoAceptados = ncs.stream()
                    .filter(nc -> nc.getDebitoaceptado() == null)
                    .map(nc -> nc.getImporteDebitado() != null ? nc.getImporteDebitado() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal totalRefacturado = nds.stream()
                    .map(nd -> nd.getImporterefactura() != null ? nd.getImporterefactura() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal diferencia = totalDebitosNoAceptados.subtract(totalRefacturado).abs();
            boolean montosCuadran = totalDebitosNoAceptados.compareTo(totalRefacturado) == 0;

            if (!forzarCierre && !montosCuadran) {
                String mensaje = String.format(
                        "El total de débitos no aceptados ($ %.2f) no coincide con el total refacturado en la Nota de Débito ($ %.2f). Diferencia de saldo: $ %.2f. ¿Desea forzar el cierre del trámite?",
                        totalDebitosNoAceptados, totalRefacturado, diferencia
                );
                return new CambioEstadoResponse(true, mensaje, false);
            }

            for (Cabecera c : cabeceras) {
                c.setIdEstado(2);
            }
            cabeceraRepository.saveAll(cabeceras);
            return new CambioEstadoResponse(false, null, true);
        } else {
            throw new IllegalArgumentException("Estado no reconocido: " + nuevoEstado);
        }
    }

    public List<PrestacionCatalogoDTO> buscarPrestacionesCatalogo(String filtro) {
        if (filtro == null || filtro.trim().length() < 2) {
            return Collections.emptyList();
        }
        if (gestionJdbcTemplate == null) {
            log.warn("gestionJdbcTemplate no está disponible para buscar prestaciones de catálogo.");
            return Collections.emptyList();
        }
        try {
            String sql = """
                SELECT DISTINCT TRIM(codigo) AS codigo, TRIM(descripcion) AS descripcion
                FROM cob_prestaciones
                WHERE activa = 'S'
                  AND TRIM(codigo) ILIKE :filtro
                ORDER BY 1 ASC
                LIMIT 25
            """;
            org.springframework.jdbc.core.namedparam.MapSqlParameterSource params =
                    new org.springframework.jdbc.core.namedparam.MapSqlParameterSource("filtro", "%" + filtro.trim() + "%");
            return gestionJdbcTemplate.query(sql, params, (rs, rowNum) ->
                new PrestacionCatalogoDTO(
                    rs.getString("codigo"),
                    rs.getString("descripcion")
                )
            );
        } catch (Exception e) {
            log.warn("Error al consultar cob_prestaciones en base gestión: {}", e.getMessage());
            return Collections.emptyList();
        }
    }
}