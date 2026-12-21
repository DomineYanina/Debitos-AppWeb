package com.debitos.backend.dto.importacion;

import java.math.BigDecimal;
import java.time.LocalDate;

public class DebitoItemExtraidoDTO {
    private Integer numeroFila;
    private String socio;
    private String paciente;
    private LocalDate fecha;
    private boolean fechaSinAnio;
    private String codigo;
    private String codigoPrestador;
    private String descripcion;
    private BigDecimal facturado = BigDecimal.ZERO;
    private BigDecimal debitado = BigDecimal.ZERO;
    private BigDecimal abonado = BigDecimal.ZERO;
    private String motivoCodigo;
    private String motivoTexto;
    private String motivoDebitoCodigoOperador;
    private String observaciones;
    private String motivoRefacturaTexto;
    private String comentarioRefactura;
    private BigDecimal importeRefactura;
    private String medico;

    public DebitoItemExtraidoDTO() {}

    public String getCodigoPrestador() {
        return codigoPrestador;
    }

    public void setCodigoPrestador(String codigoPrestador) {
        this.codigoPrestador = codigoPrestador;
    }

    public BigDecimal getAbonado() {
        return abonado;
    }

    public void setAbonado(BigDecimal abonado) {
        this.abonado = abonado != null ? abonado : BigDecimal.ZERO;
    }

    public Integer getNumeroFila() {
        return numeroFila;
    }

    public void setNumeroFila(Integer numeroFila) {
        this.numeroFila = numeroFila;
    }

    public String getSocio() {
        return socio;
    }

    public void setSocio(String socio) {
        this.socio = socio;
    }

    public String getPaciente() {
        return paciente;
    }

    public void setPaciente(String paciente) {
        this.paciente = paciente;
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public void setFecha(LocalDate fecha) {
        this.fecha = fecha;
    }

    public boolean isFechaSinAnio() {
        return fechaSinAnio;
    }

    public void setFechaSinAnio(boolean fechaSinAnio) {
        this.fechaSinAnio = fechaSinAnio;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public BigDecimal getFacturado() {
        return facturado;
    }

    public void setFacturado(BigDecimal facturado) {
        this.facturado = facturado != null ? facturado : BigDecimal.ZERO;
    }

    public BigDecimal getDebitado() {
        return debitado;
    }

    public void setDebitado(BigDecimal debitado) {
        this.debitado = debitado != null ? debitado : BigDecimal.ZERO;
    }

    public String getMotivoCodigo() {
        return motivoCodigo;
    }

    public void setMotivoCodigo(String motivoCodigo) {
        this.motivoCodigo = motivoCodigo;
    }

    public String getMotivoTexto() {
        return motivoTexto;
    }

    public void setMotivoTexto(String motivoTexto) {
        this.motivoTexto = motivoTexto;
    }

    public String getMotivoDebitoCodigoOperador() {
        return motivoDebitoCodigoOperador;
    }

    public void setMotivoDebitoCodigoOperador(String motivoDebitoCodigoOperador) {
        this.motivoDebitoCodigoOperador = motivoDebitoCodigoOperador;
    }

    public String getObservaciones() {
        return observaciones;
    }

    public void setObservaciones(String observaciones) {
        this.observaciones = observaciones;
    }

    public String getMotivoCompleto() {
        if (motivoCodigo != null && !motivoCodigo.isBlank() && motivoTexto != null && !motivoTexto.isBlank()) {
            return motivoCodigo.trim() + " - " + motivoTexto.trim();
        } else if (motivoTexto != null && !motivoTexto.isBlank()) {
            return motivoTexto.trim();
        } else if (motivoCodigo != null && !motivoCodigo.isBlank()) {
            return motivoCodigo.trim();
        }
        return null;
    }

    public String getMedico() {
        return medico;
    }

    public void setMedico(String medico) {
        this.medico = medico;
    }

    public String getMotivoRefacturaTexto() {
        return motivoRefacturaTexto;
    }

    public void setMotivoRefacturaTexto(String motivoRefacturaTexto) {
        this.motivoRefacturaTexto = motivoRefacturaTexto;
    }

    public String getComentarioRefactura() {
        return comentarioRefactura;
    }

    public void setComentarioRefactura(String comentarioRefactura) {
        this.comentarioRefactura = comentarioRefactura;
    }

    public BigDecimal getImporteRefactura() {
        return importeRefactura;
    }

    public void setImporteRefactura(BigDecimal importeRefactura) {
        this.importeRefactura = importeRefactura;
    }

    /** Plan informado en el archivo (plantilla unificada). */
    private String plan;
    /** Cantidad informada en el archivo (plantilla unificada). Puede ser null. */
    private BigDecimal cantidad;
    /** Número de fila del archivo original (1-based, tal como se ve en Excel/CSV). */
    private Integer filaOrigen;

    public String getPlan() { return plan; }
    public void setPlan(String plan) { this.plan = plan; }
    public BigDecimal getCantidad() { return cantidad; }
    public void setCantidad(BigDecimal cantidad) { this.cantidad = cantidad; }
    public Integer getFilaOrigen() { return filaOrigen; }
    public void setFilaOrigen(Integer filaOrigen) { this.filaOrigen = filaOrigen; }
}
