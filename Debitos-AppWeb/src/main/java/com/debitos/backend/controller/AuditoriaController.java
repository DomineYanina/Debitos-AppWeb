package com.debitos.backend.controller;

import com.debitos.backend.dto.CambioEstadoResponse;
import com.debitos.backend.dto.DocumentoAsociadoDTO;
import com.debitos.backend.dto.GuardarParcialRequest;
import com.debitos.backend.dto.GuardarParcialResponseDTO;
import com.debitos.backend.dto.NuevaNotaCreditoRequest;
import com.debitos.backend.dto.NuevaNotaDebitoAjusteIvaRequest;
import com.debitos.backend.dto.NuevaNotaDebitoRequest;
import com.debitos.backend.dto.PrestacionAuditoriaDTO;
import com.debitos.backend.model.RegistroUsabilidad;
import com.debitos.backend.repository.RegistroUsabilidadRepository;
import com.debitos.backend.service.AuditoriaService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auditoria")
@CrossOrigin(origins = "http://localhost:4200")
public class AuditoriaController {

    @Value("${app.auditoria.permitir-nc-conjunta:true}")
    private boolean permitirNcConjunta;

    @Autowired
    private AuditoriaService auditoriaService;

    @Autowired
    private RegistroUsabilidadRepository registroUsabilidadRepository;

    @GetMapping("/configuracion")
    public ResponseEntity<Map<String, Object>> obtenerConfiguracion() {
        return ResponseEntity.ok(Map.of("permitirNcConjunta", permitirNcConjunta));
    }

    // Regla 1: devuelve la lista completa de NC creadas para una FC
    @GetMapping("/tiene-nc")
    public ResponseEntity<List<DocumentoAsociadoDTO>> tieneNotaDeCredito(
            @RequestParam String letra,
            @RequestParam(name = "puntoVenta") int ptovta,
            @RequestParam int numero) {
        List<DocumentoAsociadoDTO> lista = auditoriaService.obtenerNotasDeCreditoCreadasParaFC(letra, ptovta, numero);
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/tiene-nc-ajuste-iva")
    public ResponseEntity<Boolean> tieneNcAjusteIva(
            @RequestParam String tipo,
            @RequestParam String letra,
            @RequestParam(name = "puntoVenta") int ptovta,
            @RequestParam int numero) {
        boolean existe = auditoriaService.tieneNcAjusteIva(tipo, letra, ptovta, numero);
        return ResponseEntity.ok(existe);
    }

    // Regla 2: devuelve la lista completa de ND creadas para una NC
    @GetMapping("/tiene-nd")
    public ResponseEntity<List<DocumentoAsociadoDTO>> tieneNotaDeDebito(
            @RequestParam String letra,
            @RequestParam(name = "puntoVenta") int ptovta,
            @RequestParam int numero) {
        List<DocumentoAsociadoDTO> lista = auditoriaService.obtenerNotasDeDebitoCreadasParaNC(letra, ptovta, numero);
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/tiene-nc-para-nd")
    public ResponseEntity<DocumentoAsociadoDTO> tieneNotaDeCreditoParaND(
            @RequestParam String letra,
            @RequestParam(name = "puntoVenta") int ptovta,
            @RequestParam int numero) {
        DocumentoAsociadoDTO dto = auditoriaService.obtenerNotaDeCreditoCreadaParaND(letra, ptovta, numero);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/documento-asociado-nc")
    public ResponseEntity<DocumentoAsociadoDTO> obtenerDocumentoAsociadoParaNC(
            @RequestParam String letra,
            @RequestParam(name = "puntoVenta") int ptovta,
            @RequestParam int numero) {
        DocumentoAsociadoDTO dto = auditoriaService.obtenerDocumentoAsociadoParaNC(letra, ptovta, numero);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/facturas-asociadas-nc")
    public ResponseEntity<List<DocumentoAsociadoDTO>> obtenerFacturasAsociadasParaNC(
            @RequestParam String letra,
            @RequestParam(name = "puntoVenta") int ptovta,
            @RequestParam int numero) {
        List<DocumentoAsociadoDTO> dtos = auditoriaService.obtenerFacturasAsociadasParaNC(letra, ptovta, numero);
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/cabeceras-disponibles")
    public ResponseEntity<List<com.debitos.backend.dto.CabeceraCandidataDTO>> obtenerCabecerasDisponibles(
            @RequestParam String tipo,
            @RequestParam(required = false) String origen,
            @RequestParam(required = false) String letra,
            @RequestParam(required = false, name = "puntoVenta") Integer ptovta,
            @RequestParam(required = false) Integer numero) {
        List<com.debitos.backend.dto.CabeceraCandidataDTO> lista = auditoriaService.obtenerCabecerasDisponibles(tipo, origen, letra, ptovta, numero);
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/historial-comprobantes")
    public ResponseEntity<List<com.debitos.backend.dto.FilaHistorialDTO>> obtenerHistorialComprobantes(
            @RequestParam String tipo,
            @RequestParam(required = false) String letra,
            @RequestParam(name = "puntoVenta", required = false) Integer ptovta,
            @RequestParam int numero) {
        List<com.debitos.backend.dto.FilaHistorialDTO> historial = auditoriaService.obtenerHistorialComprobantes(tipo, letra, ptovta, numero);
        return ResponseEntity.ok(historial);
    }

    @GetMapping("/prestaciones-catalogo")
    public ResponseEntity<List<com.debitos.backend.dto.PrestacionCatalogoDTO>> buscarPrestacionesCatalogo(
            @RequestParam(required = false) String filtro) {
        List<com.debitos.backend.dto.PrestacionCatalogoDTO> lista = auditoriaService.buscarPrestacionesCatalogo(filtro);
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/buscar")
    public ResponseEntity<?> buscar(
            @RequestParam String tipo,
            @RequestParam(required = false) String letra,
            @RequestParam(name = "puntoVenta", required = false) Integer ptovta,
            @RequestParam int numero) {

        com.debitos.backend.dto.ResultadoBusquedaDTO resultado = auditoriaService.buscarUnificado(tipo, letra, ptovta, numero);

        if (resultado == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(resultado);
    }

    @PostMapping("/guardar-parcialmente")
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<GuardarParcialResponseDTO> guardarParcialmente(@RequestBody GuardarParcialRequest payload) {
        GuardarParcialResponseDTO resultado = auditoriaService.procesarGuardadoParcial(payload);
        return ResponseEntity.ok(resultado != null ? resultado : new GuardarParcialResponseDTO());
    }

    @PostMapping("/nueva-nota-credito")
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<Map<String, Object>> guardarNuevaNotaCredito(@RequestBody NuevaNotaCreditoRequest payload) {
        Map<Integer, Integer> idsMapeados = auditoriaService.procesarNuevaNotaCredito(payload);
        Map<String, Object> resp = new HashMap<>();
        resp.put("mensaje", "Nota de Crédito generada exitosamente");
        resp.put("idsMapeados", idsMapeados != null ? idsMapeados : Collections.emptyMap());
        return ResponseEntity.ok(resp);
    }

    @PutMapping("/editar-nc-ajuste-iva")
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<Map<String, String>> editarNcAjusteDeIva(@RequestBody NuevaNotaCreditoRequest payload) {
        auditoriaService.editarNcAjusteDeIva(payload);
        return ResponseEntity.ok(Map.of("mensaje", "Nota de Crédito por Ajuste de IVA actualizada exitosamente"));
    }

    @PostMapping("/nueva-nota-debito")
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<Map<String, String>> guardarNuevaNotaDebito(@RequestBody NuevaNotaDebitoRequest payload) {
        auditoriaService.procesarNuevaNotaDebito(payload);
        return ResponseEntity.ok(Map.of("mensaje", "Nota de Débito generada exitosamente"));
    }

    @PostMapping("/nueva-nota-debito-ajuste-iva")
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<Map<String, String>> guardarNuevaNotaDebitoAjusteIva(@RequestBody NuevaNotaDebitoAjusteIvaRequest payload) {
        auditoriaService.procesarNuevaNotaDebitoAjusteIva(payload);
        return ResponseEntity.ok(Map.of("mensaje", "Nota de Débito por Ajuste de IVA generada exitosamente"));
    }

    @PostMapping("/telemetria/usabilidad")
    public ResponseEntity<?> registrarUsabilidad(@RequestBody RegistroUsabilidad metrica) {
        registroUsabilidadRepository.save(metrica);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/telemetria/usabilidad/lote")
    public ResponseEntity<?> registrarUsabilidadLote(@RequestBody List<RegistroUsabilidad> metricas) {
        // saveAll es muchísimo más rápido y eficiente para guardar muchos registros a la vez
        registroUsabilidadRepository.saveAll(metricas);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/grupo/{idGrupo}/estado/{nuevoEstado}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CambioEstadoResponse> cambiarEstadoGrupo(
            @PathVariable Long idGrupo,
            @PathVariable int nuevoEstado,
            @RequestParam(defaultValue = "false") boolean forzarCierre) {
        CambioEstadoResponse response = auditoriaService.cambiarEstadoGrupo(idGrupo, nuevoEstado, forzarCierre);
        return ResponseEntity.ok(response);
    }

    @Autowired
    private com.debitos.backend.service.importacion.ConciliacionDebitosService conciliacionDebitosService;

    @Autowired
    private com.debitos.backend.repository.MotivoEquivalenciaCoberturaRepository motivoEquivalenciaCoberturaRepository;

    @Autowired(required = false)
    private com.debitos.backend.service.EquivalenciaCodigoPrestacionService equivalenciaCodigoPrestacionService;

    @Autowired(required = false)
    private com.debitos.backend.service.importacion.PlantillaDebitosExcelService plantillaDebitosExcelService;

    @GetMapping("/plantilla-debitos")
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<byte[]> descargarPlantillaDebitos() throws java.io.IOException {
        com.debitos.backend.service.importacion.PlantillaDebitosExcelService svc =
                plantillaDebitosExcelService != null
                        ? plantillaDebitosExcelService
                        : new com.debitos.backend.service.importacion.PlantillaDebitosExcelService();
        byte[] bytes = svc.generarPlantillaXlsx();
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"plantilla_debitos_unificada.xlsx\"")
                .contentType(org.springframework.http.MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .contentLength(bytes.length)
                .body(bytes);
    }

    @PostMapping(value = "/importar-archivo-debitos", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<com.debitos.backend.dto.importacion.ResumenConciliacionDebitosDTO> importarArchivoDebitos(
            @RequestParam("archivo") org.springframework.web.multipart.MultipartFile archivo,
            @RequestParam(value = "idCabecera", required = false) Long idCabecera) throws Exception {
        com.debitos.backend.dto.importacion.ResumenConciliacionDebitosDTO resumen = conciliacionDebitosService.procesarArchivo(archivo, idCabecera);
        return ResponseEntity.ok(resumen);
    }

    @PostMapping("/homologar-motivo")
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<Map<String, String>> homologarMotivo(
            @RequestBody Map<String, String> payload,
            org.springframework.security.core.Authentication auth) {
        String codigoCobertura = payload.get("codigoCobertura");
        String textoOriginal = payload.get("textoOriginal");
        String motivoHomologado = payload.get("motivoHomologado");
        if (codigoCobertura != null && textoOriginal != null && motivoHomologado != null) {
            String textoOriginalLimpio = textoOriginal.trim();
            if (com.debitos.backend.service.importacion.ConciliacionDebitosService.esReferenciaMotivoAnterior(textoOriginalLimpio)) {
                throw new IllegalArgumentException(
                    "No se puede registrar una equivalencia fija para un motivo referencial al débito anterior ('" + textoOriginalLimpio + "')."
                );
            }
            String usuario = auth != null ? auth.getName() : "OPERADOR";
            com.debitos.backend.model.MotivoEquivalenciaCobertura eq = motivoEquivalenciaCoberturaRepository
                .findByCodigoCoberturaAndTextoOriginalCobertura(codigoCobertura, textoOriginalLimpio)
                .orElse(new com.debitos.backend.model.MotivoEquivalenciaCobertura(codigoCobertura, textoOriginalLimpio, motivoHomologado, usuario));
            eq.setMotivoHomologado(motivoHomologado);
            eq.setUsuario(usuario);
            motivoEquivalenciaCoberturaRepository.save(eq);
        }
        return ResponseEntity.ok(Map.of("mensaje", "Equivalencia de motivo registrada exitosamente"));
    }

    @PostMapping("/homologar-codigo")
    @PreAuthorize("hasAnyRole('OPERADOR', 'ADMIN', 'GERENTE_DEBITOS')")
    public ResponseEntity<com.debitos.backend.dto.EquivalenciaCodigoPrestacionDTO> homologarCodigo(
            @RequestBody com.debitos.backend.dto.EquivalenciaCodigoRequest request,
            org.springframework.security.core.Authentication auth) {
        if (equivalenciaCodigoPrestacionService == null) {
            throw new IllegalStateException("El servicio de equivalencias de códigos no está disponible.");
        }
        String usuario = auth != null ? auth.getName() : "OPERADOR";
        return ResponseEntity.ok(equivalenciaCodigoPrestacionService.guardarManual(request, usuario));
    }
}