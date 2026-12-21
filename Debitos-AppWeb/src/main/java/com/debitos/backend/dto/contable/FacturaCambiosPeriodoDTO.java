package com.debitos.backend.dto.contable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;

public class FacturaCambiosPeriodoDTO {

    private Long idCabecera;
    private String tipo;
    private String letra;
    private Integer ptovta;
    private Integer numero;
    private String comprobante;
    private LocalDate fechaEmision;
    private String codigoCobertura;
    private String cobertura;
    private BigDecimal importe;
    private LocalDate periodoOriginal;
    private LocalDate periodoAnterior;
    private LocalDate periodoNuevo;
    private String ultimoOrigen; // "MANUAL" | "SINCRONIZACION"
    private ZonedDateTime ultimaFechaCambio;
    private String ultimoUsuario;
    private int totalCambios;
    private List<DetalleCambioPeriodoDTO> cambios = new ArrayList<>();

    public Long getIdCabecera() {
        return idCabecera;
    }

    public void setIdCabecera(Long idCabecera) {
        this.idCabecera = idCabecera;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public String getLetra() {
        return letra;
    }

    public void setLetra(String letra) {
        this.letra = letra;
    }

    public Integer getPtovta() {
        return ptovta;
    }

    public void setPtovta(Integer ptovta) {
        this.ptovta = ptovta;
    }

    public Integer getNumero() {
        return numero;
    }

    public void setNumero(Integer numero) {
        this.numero = numero;
    }

    public String getComprobante() {
        return comprobante;
    }

    public void setComprobante(String comprobante) {
        this.comprobante = comprobante;
    }

    public LocalDate getFechaEmision() {
        return fechaEmision;
    }

    public void setFechaEmision(LocalDate fechaEmision) {
        this.fechaEmision = fechaEmision;
    }

    public String getCodigoCobertura() {
        return codigoCobertura;
    }

    public void setCodigoCobertura(String codigoCobertura) {
        this.codigoCobertura = codigoCobertura;
    }

    public String getCobertura() {
        return cobertura;
    }

    public void setCobertura(String cobertura) {
        this.cobertura = cobertura;
    }

    public BigDecimal getImporte() {
        return importe;
    }

    public void setImporte(BigDecimal importe) {
        this.importe = importe;
    }

    public LocalDate getPeriodoOriginal() {
        return periodoOriginal;
    }

    public void setPeriodoOriginal(LocalDate periodoOriginal) {
        this.periodoOriginal = periodoOriginal;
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

    public String getUltimoOrigen() {
        return ultimoOrigen;
    }

    public void setUltimoOrigen(String ultimoOrigen) {
        this.ultimoOrigen = ultimoOrigen;
    }

    public ZonedDateTime getUltimaFechaCambio() {
        return ultimaFechaCambio;
    }

    public void setUltimaFechaCambio(ZonedDateTime ultimaFechaCambio) {
        this.ultimaFechaCambio = ultimaFechaCambio;
    }

    public String getUltimoUsuario() {
        return ultimoUsuario;
    }

    public void setUltimoUsuario(String ultimoUsuario) {
        this.ultimoUsuario = ultimoUsuario;
    }

    public int getTotalCambios() {
        return totalCambios;
    }

    public void setTotalCambios(int totalCambios) {
        this.totalCambios = totalCambios;
    }

    public List<DetalleCambioPeriodoDTO> getCambios() {
        return cambios;
    }

    public void setCambios(List<DetalleCambioPeriodoDTO> cambios) {
        this.cambios = cambios;
    }
}
