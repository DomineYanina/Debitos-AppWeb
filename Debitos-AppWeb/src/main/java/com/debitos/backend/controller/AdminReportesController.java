package com.debitos.backend.controller;

import com.debitos.backend.dto.admin.FiltroExtraccionDebitosDTO;
import com.debitos.backend.dto.admin.FiltrosDisponiblesDebitosDTO;
import com.debitos.backend.dto.admin.ResumenExtraccionDebitosDTO;
import com.debitos.backend.service.AdminReportesDebitosService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/reportes")
@PreAuthorize("hasRole('ADMIN')")
public class AdminReportesController {

    private static final Logger log = LoggerFactory.getLogger(AdminReportesController.class);
    private static final MediaType XLSX_MEDIA_TYPE = MediaType.parseMediaType(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final AdminReportesDebitosService adminReportesDebitosService;

    public AdminReportesController(AdminReportesDebitosService adminReportesDebitosService) {
        this.adminReportesDebitosService = adminReportesDebitosService;
    }

    @GetMapping("/debitos-trabajados/filtros-disponibles")
    public ResponseEntity<FiltrosDisponiblesDebitosDTO> obtenerFiltrosDisponibles() {
        return ResponseEntity.ok(adminReportesDebitosService.obtenerFiltrosDisponibles());
    }

    @PostMapping("/debitos-trabajados/resumen")
    public ResponseEntity<ResumenExtraccionDebitosDTO> obtenerResumen(
            @RequestBody(required = false) FiltroExtraccionDebitosDTO filtro) {
        ResumenExtraccionDebitosDTO resumen = adminReportesDebitosService.obtenerResumen(filtro);
        return ResponseEntity.ok(resumen);
    }

    @PostMapping("/debitos-trabajados/exportar")
    public ResponseEntity<StreamingResponseBody> exportarDebitosTrabajados(
            @RequestBody(required = false) FiltroExtraccionDebitosDTO filtro) {
        AdminReportesDebitosService.ContextoExportacion ctx =
                adminReportesDebitosService.prepararExportacion(filtro);

        ContentDisposition contentDisposition = ContentDisposition.attachment()
                .filename(ctx.filename, StandardCharsets.UTF_8)
                .build();

        StreamingResponseBody stream = outputStream ->
                adminReportesDebitosService.escribirExcelStreaming(ctx, outputStream);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, contentDisposition.toString())
                .contentType(XLSX_MEDIA_TYPE)
                .body(stream);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException e) {
        log.warn("Validación en reportes de débitos trabajados: {}", e.getMessage());
        return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
    }
}
