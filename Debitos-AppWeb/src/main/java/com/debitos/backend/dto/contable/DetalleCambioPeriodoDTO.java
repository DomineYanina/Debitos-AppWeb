package com.debitos.backend.dto.contable;

import java.time.LocalDate;
import java.time.ZonedDateTime;

public class DetalleCambioPeriodoDTO {

    private Long idHistorial;
    private String origen; // "MANUAL" | "SINCRONIZACION"
    private LocalDate periodoAnterior;
    private LocalDate periodoNuevo;
    private ZonedDateTime fechaCambio;
    private String usuario;

    public DetalleCambioPeriodoDTO() {
    }

    public DetalleCambioPeriodoDTO(
            Long idHistorial,
            String origen,
            LocalDate periodoAnterior,
            LocalDate periodoNuevo,
            ZonedDateTime fechaCambio,
            String usuario) {
        this.idHistorial = idHistorial;
        this.origen = origen;
        this.periodoAnterior = periodoAnterior;
        this.periodoNuevo = periodoNuevo;
        this.fechaCambio = fechaCambio;
        this.usuario = usuario;
    }

    public Long getIdHistorial() {
        return idHistorial;
    }

    public void setIdHistorial(Long idHistorial) {
        this.idHistorial = idHistorial;
    }

    public String getOrigen() {
        return origen;
    }

    public void setOrigen(String origen) {
        this.origen = origen;
    }

    public LocalDate getPeriodoAnterior() {
        return periodoAnterior;
    }

    public void setPeriodoAnterior(LocalDate periodoAnterior) {
        this.periodoAnterior = periodoAnterior;
    }

    public LocalDate getPeriodoNuevo() {
        return periodoNuevo;
    }

    public void setPeriodoNuevo(LocalDate periodoNuevo) {
        this.periodoNuevo = periodoNuevo;
    }

    public ZonedDateTime getFechaCambio() {
        return fechaCambio;
    }

    public void setFechaCambio(ZonedDateTime fechaCambio) {
        this.fechaCambio = fechaCambio;
    }

    public String getUsuario() {
        return usuario;
    }

    public void setUsuario(String usuario) {
        this.usuario = usuario;
    }
}
