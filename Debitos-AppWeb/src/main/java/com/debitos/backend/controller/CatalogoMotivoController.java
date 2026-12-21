package com.debitos.backend.controller;

import com.debitos.backend.dto.motivo.CatalogoMotivoDTO;
import com.debitos.backend.dto.motivo.CatalogoMotivosResponseDTO;
import com.debitos.backend.dto.motivo.CrearMotivoRequest;
import com.debitos.backend.service.CatalogoMotivoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/motivos")
@CrossOrigin(origins = "http://localhost:4200")
public class CatalogoMotivoController {

    @Autowired
    private CatalogoMotivoService catalogoMotivoService;

    @GetMapping
    public ResponseEntity<CatalogoMotivosResponseDTO> obtenerCatalogo() {
        return ResponseEntity.ok(catalogoMotivoService.obtenerCatalogosAgrupados());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CatalogoMotivoDTO> crearMotivo(
            @RequestBody CrearMotivoRequest request,
            Principal principal) {
        String usuario = (principal != null && principal.getName() != null) ? principal.getName() : "ADMIN";
        CatalogoMotivoDTO creado = catalogoMotivoService.crearMotivo(request, usuario);
        return ResponseEntity.ok(creado);
    }
}
