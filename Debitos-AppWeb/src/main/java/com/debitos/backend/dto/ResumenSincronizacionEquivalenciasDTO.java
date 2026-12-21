package com.debitos.backend.dto;

public class ResumenSincronizacionEquivalenciasDTO {
    private boolean exito;
    private int totalLeidasGestion;
    private int totalSincronizadasGestion;
    private int totalManualesPreservadas;
    private int coberturasProcesadas;
    private long duracionMs;
    private String mensaje;

    public ResumenSincronizacionEquivalenciasDTO() {}

    public boolean isExito() { return exito; }
    public void setExito(boolean exito) { this.exito = exito; }

    public int getTotalLeidasGestion() { return totalLeidasGestion; }
    public void setTotalLeidasGestion(int totalLeidasGestion) { this.totalLeidasGestion = totalLeidasGestion; }

    public int getTotalSincronizadasGestion() { return totalSincronizadasGestion; }
    public void setTotalSincronizadasGestion(int totalSincronizadasGestion) { this.totalSincronizadasGestion = totalSincronizadasGestion; }

    public int getTotalManualesPreservadas() { return totalManualesPreservadas; }
    public void setTotalManualesPreservadas(int totalManualesPreservadas) { this.totalManualesPreservadas = totalManualesPreservadas; }

    public int getCoberturasProcesadas() { return coberturasProcesadas; }
    public void setCoberturasProcesadas(int coberturasProcesadas) { this.coberturasProcesadas = coberturasProcesadas; }

    public long getDuracionMs() { return duracionMs; }
    public void setDuracionMs(long duracionMs) { this.duracionMs = duracionMs; }

    public String getMensaje() { return mensaje; }
    public void setMensaje(String mensaje) { this.mensaje = mensaje; }
}
