package com.debitos.backend.controller;

import com.debitos.backend.dto.EstadoSincronizacionPrestacionesDTO;
import com.debitos.backend.dto.ModificacionDetalleDTO;
import com.debitos.backend.dto.ModificacionLoteDTO;
import com.debitos.backend.dto.PrevisualizacionPrestacionesDTO;
import com.debitos.backend.dto.ResultadoReconciliacionDTO;
import com.debitos.backend.dto.ResumenRefrescoPrestacionesDTO;
import com.debitos.backend.dto.ResumenSincronizacionPrestacionesDTO;
import com.debitos.backend.service.SincronizacionPrestacionesService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/prestaciones")
@CrossOrigin(origins = {"http://localhost:4200", "http://172.16.14.210"})
@PreAuthorize("hasRole('ADMIN')")
public class AdminPrestacionesController {

    @Autowired
    private SincronizacionPrestacionesService prestacionesService;

    @GetMapping("/estado")
    public ResponseEntity<EstadoSincronizacionPrestacionesDTO> obtenerEstado(
            @RequestParam(required = false) Integer anio) {
        EstadoSincronizacionPrestacionesDTO estado = prestacionesService.obtenerEstado(anio);
        return ResponseEntity.ok(estado);
    }

    @GetMapping("/previsualizar")
    public ResponseEntity<PrevisualizacionPrestacionesDTO> previsualizar(
            @RequestParam(required = false) Integer anio,
            @RequestParam(defaultValue = "300") int limite,
            @RequestParam(required = false) String tipo,
            @RequestParam(defaultValue = "false") boolean soloReimputaciones) {
        PrevisualizacionPrestacionesDTO prev = prestacionesService.previsualizar(anio, limite, tipo, soloReimputaciones);
        return ResponseEntity.ok(prev);
    }

    @PostMapping("/sincronizar")
    public ResponseEntity<ResumenSincronizacionPrestacionesDTO> sincronizar(
            @RequestParam(required = false) Integer anio,
            Principal principal) {
        String usuario = (principal != null && principal.getName() != null) ? principal.getName() : "ADMIN";
        ResumenSincronizacionPrestacionesDTO resumen = prestacionesService.sincronizar(usuario, anio);
        return ResponseEntity.ok(resumen);
    }

    @PostMapping("/reconciliar-cabecera")
    public ResponseEntity<Map<String, Object>> reconciliarCabecera(
            @RequestParam(required = false) Integer anio) {
        ResultadoReconciliacionDTO resultado = prestacionesService.reconciliarHuerfanasConCabecera(anio);
        return ResponseEntity.ok(Map.of(
            "exito", resultado.isExito(),
            "reconciliadas", resultado.getTotalReconciliadas(),
            "ambulatorias", resultado.getAmbulatoriosReconciliados(),
            "internaciones", resultado.getInternadosReconciliados(),
            "mensaje", resultado.getMensaje() != null ? resultado.getMensaje() : ""
        ));
    }

    @PostMapping("/refrescar-cambios")
    public ResponseEntity<ResumenRefrescoPrestacionesDTO> refrescarCambios(
            @RequestParam(required = false) Integer anio,
            @RequestParam(required = false) Integer mes,
            @RequestParam(defaultValue = "true") boolean dryRun,
            Principal principal) {
        String usuario = (principal != null && principal.getName() != null) ? principal.getName() : "ADMIN";
        ResumenRefrescoPrestacionesDTO resultado = prestacionesService.refrescarCambiosDesdeGestion(
                usuario, anio, mes, "SYNC_MANUAL", dryRun, true, false);
        return ResponseEntity.ok(resultado);
    }

    @PostMapping("/refrescar-importes-internados")
    public ResponseEntity<ResumenRefrescoPrestacionesDTO> refrescarImportesInternados(
            @RequestParam(required = false) Integer anio,
            Principal principal) {
        String usuario = (principal != null && principal.getName() != null) ? principal.getName() : "ADMIN";
        ResumenRefrescoPrestacionesDTO resultado = prestacionesService.refrescarImportesInternadosCero(usuario, anio, "INT_CERO_MANUAL");
        return ResponseEntity.ok(resultado);
    }

    @PostMapping("/refrescar-factura/{idCabecera}")
    public ResponseEntity<ResumenRefrescoPrestacionesDTO> refrescarFactura(
            @PathVariable Long idCabecera,
            @RequestParam(defaultValue = "false") boolean dryRun,
            Principal principal) {
        String usuario = (principal != null && principal.getName() != null) ? principal.getName() : "ADMIN";
        ResumenRefrescoPrestacionesDTO resultado = prestacionesService.refrescarFacturaDesdeGestion(idCabecera, usuario, dryRun);
        return ResponseEntity.ok(resultado);
    }

    @GetMapping("/modificaciones")
    public ResponseEntity<List<ModificacionLoteDTO>> obtenerHistorialModificaciones(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta,
            @RequestParam(required = false) String origen,
            @RequestParam(required = false) Long idCabecera,
            @RequestParam(defaultValue = "false") boolean soloConAlertas,
            @RequestParam(defaultValue = "100") int limite) {
        List<ModificacionLoteDTO> lista = prestacionesService.obtenerHistorialModificaciones(
                fechaDesde, fechaHasta, origen, idCabecera, soloConAlertas, limite);
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/modificaciones/{id}")
    public ResponseEntity<List<ModificacionDetalleDTO>> obtenerDetalleModificacion(
            @PathVariable Long id,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) String tipoModificacion,
            @RequestParam(required = false) Long idCabecera) {
        List<ModificacionDetalleDTO> detalle = prestacionesService.obtenerDetalleModificacion(
                id, estado, tipoModificacion, idCabecera);
        return ResponseEntity.ok(detalle);
    }
}
