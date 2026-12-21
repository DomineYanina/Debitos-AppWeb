package com.debitos.backend.dto;

import java.time.LocalDateTime;

public class ModificacionLoteDTO {

    private Long id;
    private LocalDateTime fechaHora;
    private String origen;
    private String usuario;
    private Long idCabecera;
    private String comprobante;
    private Integer anioProcesado;
    private int cantidadPrestaciones;
    private int cantidadCambios;
    private int cantidadBloqueadas;
    private String observaciones;

    public ModificacionLoteDTO() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public LocalDateTime getFechaHora() {
        return fechaHora;
    }

    public void setFechaHora(LocalDateTime fechaHora) {
        this.fechaHora = fechaHora;
    }

    public String getOrigen() {
        return origen;
    }

    public void setOrigen(String origen) {
        this.origen = origen;
    }

    public String getUsuario() {
        return usuario;
    }

    public void setUsuario(String usuario) {
        this.usuario = usuario;
    }

    public Long getIdCabecera() {
        return idCabecera;
    }

    public void setIdCabecera(Long idCabecera) {
        this.idCabecera = idCabecera;
    }

    public String getComprobante() {
        return comprobante;
    }

    public void setComprobante(String comprobante) {
        this.comprobante = comprobante;
    }

    public Integer getAnioProcesado() {
        return anioProcesado;
    }

    public void setAnioProcesado(Integer anioProcesado) {
        this.anioProcesado = anioProcesado;
    }

    public int getCantidadPrestaciones() {
        return cantidadPrestaciones;
    }

    public void setCantidadPrestaciones(int cantidadPrestaciones) {
        this.cantidadPrestaciones = cantidadPrestaciones;
    }

    public int getCantidadCambios() {
        return cantidadCambios;
    }

    public void setCantidadCambios(int cantidadCambios) {
        this.cantidadCambios = cantidadCambios;
    }

    public int getCantidadBloqueadas() {
        return cantidadBloqueadas;
    }

    public void setCantidadBloqueadas(int cantidadBloqueadas) {
        this.cantidadBloqueadas = cantidadBloqueadas;
    }

    public String getObservaciones() {
        return observaciones;
    }

    public void setObservaciones(String observaciones) {
        this.observaciones = observaciones;
    }
}
