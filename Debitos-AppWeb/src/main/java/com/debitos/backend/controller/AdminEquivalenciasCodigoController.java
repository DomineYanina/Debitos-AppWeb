package com.debitos.backend.controller;

import com.debitos.backend.dto.EquivalenciaCodigoPrestacionDTO;
import com.debitos.backend.dto.EquivalenciaCodigoRequest;
import com.debitos.backend.dto.EstadoEquivalenciasCodigoDTO;
import com.debitos.backend.dto.ResumenSincronizacionEquivalenciasDTO;
import com.debitos.backend.service.EquivalenciaCodigoPrestacionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/equivalencias-codigos")
@CrossOrigin(origins = {"http://localhost:4200", "http://172.16.14.210"})
@PreAuthorize("hasRole('ADMIN')")
public class AdminEquivalenciasCodigoController {

    @Autowired
    private EquivalenciaCodigoPrestacionService equivalenciaService;

    @GetMapping("/estado")
    public ResponseEntity<EstadoEquivalenciasCodigoDTO> obtenerEstado() {
        return ResponseEntity.ok(equivalenciaService.obtenerEstado());
    }

    @GetMapping
    public ResponseEntity<List<EquivalenciaCodigoPrestacionDTO>> listar(
            @RequestParam(required = false) String codigoCobertura,
            @RequestParam(required = false) String busqueda,
            @RequestParam(required = false) String origen,
            @RequestParam(defaultValue = "150") int limite) {
        return ResponseEntity.ok(equivalenciaService.listar(codigoCobertura, busqueda, origen, limite));
    }

    @PostMapping
    public ResponseEntity<EquivalenciaCodigoPrestacionDTO> guardarManual(
            @RequestBody EquivalenciaCodigoRequest request,
            Principal principal) {
        String usuario = (principal != null && principal.getName() != null) ? principal.getName() : "ADMIN";
        return ResponseEntity.ok(equivalenciaService.guardarManual(request, usuario));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> eliminar(@PathVariable Long id) {
        equivalenciaService.eliminar(id);
        return ResponseEntity.ok(Map.of("mensaje", "Equivalencia eliminada correctamente"));
    }

    @PostMapping("/sincronizar")
    public ResponseEntity<ResumenSincronizacionEquivalenciasDTO> sincronizarDesdeGestion(Principal principal) {
        String usuario = (principal != null && principal.getName() != null) ? principal.getName() : "ADMIN";
        return ResponseEntity.ok(equivalenciaService.sincronizarDesdeGestion(usuario));
    }
}
