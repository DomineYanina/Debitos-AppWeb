package com.debitos.backend.dto;

import java.time.LocalDate;

public class ModificacionDetalleDTO {

    private Long id;
    private Long idModificacion;
    private Integer idPrestacion;
    private Integer idregistro;
    private String codigo;
    private String descripcion;
    private String paciente;
    private LocalDate fechaPrestacion;
    private String comprobante;
    private String tipoModificacion;
    private String valorPrevio;
    private String valorNuevo;
    private String estado;

    public ModificacionDetalleDTO() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getIdModificacion() {
        return idModificacion;
    }

    public void setIdModificacion(Long idModificacion) {
        this.idModificacion = idModificacion;
    }

    public Integer getIdPrestacion() {
        return idPrestacion;
    }

    public void setIdPrestacion(Integer idPrestacion) {
        this.idPrestacion = idPrestacion;
    }

    public Integer getIdregistro() {
        return idregistro;
    }

    public void setIdregistro(Integer idregistro) {
        this.idregistro = idregistro;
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

    public String getPaciente() {
        return paciente;
    }

    public void setPaciente(String paciente) {
        this.paciente = paciente;
    }

    public LocalDate getFechaPrestacion() {
        return fechaPrestacion;
    }

    public void setFechaPrestacion(LocalDate fechaPrestacion) {
        this.fechaPrestacion = fechaPrestacion;
    }

    public String getComprobante() {
        return comprobante;
    }

    public void setComprobante(String comprobante) {
        this.comprobante = comprobante;
    }

    public String getTipoModificacion() {
        return tipoModificacion;
    }

    public void setTipoModificacion(String tipoModificacion) {
        this.tipoModificacion = tipoModificacion;
    }

    public String getValorPrevio() {
        return valorPrevio;
    }

    public void setValorPrevio(String valorPrevio) {
        this.valorPrevio = valorPrevio;
    }

    public String getValorNuevo() {
        return valorNuevo;
    }

    public void setValorNuevo(String valorNuevo) {
        this.valorNuevo = valorNuevo;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }
}
