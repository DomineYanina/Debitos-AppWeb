package com.debitos.backend.dto;

import java.time.LocalDateTime;

public class EstadoEquivalenciasCodigoDTO {
    private long totalActivas;
    private long totalGestion;
    private long totalManual;
    private long coberturasCubiertas;
    private LocalDateTime ultimaSincronizacionGestion;

    public EstadoEquivalenciasCodigoDTO() {}

    public long getTotalActivas() { return totalActivas; }
    public void setTotalActivas(long totalActivas) { this.totalActivas = totalActivas; }

    public long getTotalGestion() { return totalGestion; }
    public void setTotalGestion(long totalGestion) { this.totalGestion = totalGestion; }

    public long getTotalManual() { return totalManual; }
    public void setTotalManual(long totalManual) { this.totalManual = totalManual; }

    public long getCoberturasCubiertas() { return coberturasCubiertas; }
    public void setCoberturasCubiertas(long coberturasCubiertas) { this.coberturasCubiertas = coberturasCubiertas; }

    public LocalDateTime getUltimaSincronizacionGestion() { return ultimaSincronizacionGestion; }
    public void setUltimaSincronizacionGestion(LocalDateTime ultimaSincronizacionGestion) { this.ultimaSincronizacionGestion = ultimaSincronizacionGestion; }
}
