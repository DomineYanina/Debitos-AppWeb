package com.debitos.backend.dto.importacion;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class DebitoDocumentoExtraidoDTO {
    private String nombreArchivo;
    private String codigoCoberturaDetectada;
    private String nombreCoberturaDetectada;
    private String facturaTipoDetectada;
    private String facturaLetraDetectada;
    private Integer facturaPtoVtaDetectado;
    private Integer facturaNumeroDetectado;
    private BigDecimal totalDebitadoArchivo = BigDecimal.ZERO;
    private BigDecimal totalDeclaradoResumen;
    private boolean origenTabular = false;
    private boolean columnaMotivoDebitoDetectada = false;
    private boolean columnaMotivoRefacturaDetectada = false;
    private boolean columnaComentarioRefacturaDetectada = false;
    private boolean columnaImporteRefacturaDetectada = false;
    private List<DebitoItemExtraidoDTO> items = new ArrayList<>();

    public DebitoDocumentoExtraidoDTO() {}

    public String getNombreArchivo() {
        return nombreArchivo;
    }

    public void setNombreArchivo(String nombreArchivo) {
        this.nombreArchivo = nombreArchivo;
    }

    public String getCodigoCoberturaDetectada() {
        return codigoCoberturaDetectada;
    }

    public void setCodigoCoberturaDetectada(String codigoCoberturaDetectada) {
        this.codigoCoberturaDetectada = codigoCoberturaDetectada;
    }

    public String getNombreCoberturaDetectada() {
        return nombreCoberturaDetectada;
    }

    public void setNombreCoberturaDetectada(String nombreCoberturaDetectada) {
        this.nombreCoberturaDetectada = nombreCoberturaDetectada;
    }

    public String getFacturaTipoDetectada() {
        return facturaTipoDetectada;
    }

    public void setFacturaTipoDetectada(String facturaTipoDetectada) {
        this.facturaTipoDetectada = facturaTipoDetectada;
    }

    public String getFacturaLetraDetectada() {
        return facturaLetraDetectada;
    }

    public void setFacturaLetraDetectada(String facturaLetraDetectada) {
        this.facturaLetraDetectada = facturaLetraDetectada;
    }

    public Integer getFacturaPtoVtaDetectado() {
        return facturaPtoVtaDetectado;
    }

    public void setFacturaPtoVtaDetectado(Integer facturaPtoVtaDetectado) {
        this.facturaPtoVtaDetectado = facturaPtoVtaDetectado;
    }

    public Integer getFacturaNumeroDetectado() {
        return facturaNumeroDetectado;
    }

    public void setFacturaNumeroDetectado(Integer facturaNumeroDetectado) {
        this.facturaNumeroDetectado = facturaNumeroDetectado;
    }

    public BigDecimal getTotalDebitadoArchivo() {
        return totalDebitadoArchivo;
    }

    public void setTotalDebitadoArchivo(BigDecimal totalDebitadoArchivo) {
        this.totalDebitadoArchivo = totalDebitadoArchivo != null ? totalDebitadoArchivo : BigDecimal.ZERO;
    }

    public BigDecimal getTotalDeclaradoResumen() {
        return totalDeclaradoResumen;
    }

    public void setTotalDeclaradoResumen(BigDecimal totalDeclaradoResumen) {
        this.totalDeclaradoResumen = totalDeclaradoResumen;
    }

    public boolean isOrigenTabular() {
        return origenTabular;
    }

    public void setOrigenTabular(boolean origenTabular) {
        this.origenTabular = origenTabular;
    }

    public boolean isColumnaMotivoDebitoDetectada() {
        return columnaMotivoDebitoDetectada;
    }

    public void setColumnaMotivoDebitoDetectada(boolean columnaMotivoDebitoDetectada) {
        this.columnaMotivoDebitoDetectada = columnaMotivoDebitoDetectada;
    }

    public boolean isColumnaMotivoRefacturaDetectada() {
        return columnaMotivoRefacturaDetectada;
    }

    public void setColumnaMotivoRefacturaDetectada(boolean columnaMotivoRefacturaDetectada) {
        this.columnaMotivoRefacturaDetectada = columnaMotivoRefacturaDetectada;
    }

    public boolean isColumnaComentarioRefacturaDetectada() {
        return columnaComentarioRefacturaDetectada;
    }

    public void setColumnaComentarioRefacturaDetectada(boolean columnaComentarioRefacturaDetectada) {
        this.columnaComentarioRefacturaDetectada = columnaComentarioRefacturaDetectada;
    }

    public boolean isColumnaImporteRefacturaDetectada() {
        return columnaImporteRefacturaDetectada;
    }

    public void setColumnaImporteRefacturaDetectada(boolean columnaImporteRefacturaDetectada) {
        this.columnaImporteRefacturaDetectada = columnaImporteRefacturaDetectada;
    }

    public List<DebitoItemExtraidoDTO> getItems() {
        return items;
    }

    public void setItems(List<DebitoItemExtraidoDTO> items) {
        this.items = items != null ? items : new ArrayList<>();
    }

    private boolean esPlantillaUnificada = false;
    private List<String> columnasFaltantesObligatorias = new ArrayList<>();
    private List<String> columnasFaltantesOpcionales = new ArrayList<>();
    private List<String> erroresFilas = new ArrayList<>();
    private List<String> avisosFilas = new ArrayList<>();

    public boolean isEsPlantillaUnificada() { return esPlantillaUnificada; }
    public void setEsPlantillaUnificada(boolean esPlantillaUnificada) { this.esPlantillaUnificada = esPlantillaUnificada; }
    public List<String> getColumnasFaltantesObligatorias() { return columnasFaltantesObligatorias; }
    public void setColumnasFaltantesObligatorias(List<String> v) { this.columnasFaltantesObligatorias = v != null ? v : new ArrayList<>(); }
    public List<String> getColumnasFaltantesOpcionales() { return columnasFaltantesOpcionales; }
    public void setColumnasFaltantesOpcionales(List<String> v) { this.columnasFaltantesOpcionales = v != null ? v : new ArrayList<>(); }
    /** Filas descartadas por datos inválidos (fecha, importe, carnet o código). Formato: "Fila N: motivo". */
    public List<String> getErroresFilas() { return erroresFilas; }
    public void setErroresFilas(List<String> v) { this.erroresFilas = v != null ? v : new ArrayList<>(); }
    /** Avisos no bloqueantes (celdas vacías en columnas obligatorias). */
    public List<String> getAvisosFilas() { return avisosFilas; }
    public void setAvisosFilas(List<String> v) { this.avisosFilas = v != null ? v : new ArrayList<>(); }
}
