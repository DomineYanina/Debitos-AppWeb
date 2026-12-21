package com.debitos.backend.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class ResumenRefrescoPrestacionesDTO {

    private boolean exito;
    private String mensaje;
    private boolean dryRun;
    private String origen;
    private Integer anioProcesado;
    private Integer mesProcesado;
    private Long idCabecera;
    private String comprobante;
    private Long idModificacion;
    private int facturasEvaluadas;
    private int prestacionesEvaluadas;
    private int prestacionesActualizadas;
    private int prestacionesConNcNdActualizadas;
    private int camposActualizados;
    private int prestacionesBloqueadasNcNd;
    private int totalDetallesDetectados;
    private boolean detallesTruncados;
    private int alertasNuevasRegistradas;
    private int huerfanasReconciliadas;
    private BigDecimal totalAntes = BigDecimal.ZERO;
    private BigDecimal totalDespues = BigDecimal.ZERO;
    private long duracionMs;
    private String fechaHora;
    private List<ModificacionDetalleDTO> detalles = new ArrayList<>();

    public ResumenRefrescoPrestacionesDTO() {
    }

    public boolean isExito() {
        return exito;
    }

    public void setExito(boolean exito) {
        this.exito = exito;
    }

    public String getMensaje() {
        return mensaje;
    }

    public void setMensaje(String mensaje) {
        this.mensaje = mensaje;
    }

    public boolean isDryRun() {
        return dryRun;
    }

    public void setDryRun(boolean dryRun) {
        this.dryRun = dryRun;
    }

    public String getOrigen() {
        return origen;
    }

    public void setOrigen(String origen) {
        this.origen = origen;
    }

    public Integer getAnioProcesado() {
        return anioProcesado;
    }

    public void setAnioProcesado(Integer anioProcesado) {
        this.anioProcesado = anioProcesado;
    }

    public Integer getMesProcesado() {
        return mesProcesado;
    }

    public void setMesProcesado(Integer mesProcesado) {
        this.mesProcesado = mesProcesado;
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

    public Long getIdModificacion() {
        return idModificacion;
    }

    public void setIdModificacion(Long idModificacion) {
        this.idModificacion = idModificacion;
    }

    public int getFacturasEvaluadas() {
        return facturasEvaluadas;
    }

    public void setFacturasEvaluadas(int facturasEvaluadas) {
        this.facturasEvaluadas = facturasEvaluadas;
    }

    public int getPrestacionesEvaluadas() {
        return prestacionesEvaluadas;
    }

    public void setPrestacionesEvaluadas(int prestacionesEvaluadas) {
        this.prestacionesEvaluadas = prestacionesEvaluadas;
    }

    public int getPrestacionesActualizadas() {
        return prestacionesActualizadas;
    }

    public void setPrestacionesActualizadas(int prestacionesActualizadas) {
        this.prestacionesActualizadas = prestacionesActualizadas;
    }

    public int getPrestacionesConNcNdActualizadas() {
        return prestacionesConNcNdActualizadas;
    }

    public void setPrestacionesConNcNdActualizadas(int prestacionesConNcNdActualizadas) {
        this.prestacionesConNcNdActualizadas = prestacionesConNcNdActualizadas;
    }

    public int getCamposActualizados() {
        return camposActualizados;
    }

    public void setCamposActualizados(int camposActualizados) {
        this.camposActualizados = camposActualizados;
    }

    public int getPrestacionesBloqueadasNcNd() {
        return prestacionesBloqueadasNcNd;
    }

    public void setPrestacionesBloqueadasNcNd(int prestacionesBloqueadasNcNd) {
        this.prestacionesBloqueadasNcNd = prestacionesBloqueadasNcNd;
    }

    public int getTotalDetallesDetectados() {
        return totalDetallesDetectados;
    }

    public void setTotalDetallesDetectados(int totalDetallesDetectados) {
        this.totalDetallesDetectados = totalDetallesDetectados;
    }

    public boolean isDetallesTruncados() {
        return detallesTruncados;
    }

    public void setDetallesTruncados(boolean detallesTruncados) {
        this.detallesTruncados = detallesTruncados;
    }

    public int getAlertasNuevasRegistradas() {
        return alertasNuevasRegistradas;
    }

    public void setAlertasNuevasRegistradas(int alertasNuevasRegistradas) {
        this.alertasNuevasRegistradas = alertasNuevasRegistradas;
    }

    public int getHuerfanasReconciliadas() {
        return huerfanasReconciliadas;
    }

    public void setHuerfanasReconciliadas(int huerfanasReconciliadas) {
        this.huerfanasReconciliadas = huerfanasReconciliadas;
    }

    public BigDecimal getTotalAntes() {
        return totalAntes;
    }

    public void setTotalAntes(BigDecimal totalAntes) {
        this.totalAntes = totalAntes;
    }

    public BigDecimal getTotalDespues() {
        return totalDespues;
    }

    public void setTotalDespues(BigDecimal totalDespues) {
        this.totalDespues = totalDespues;
    }

    public long getDuracionMs() {
        return duracionMs;
    }

    public void setDuracionMs(long duracionMs) {
        this.duracionMs = duracionMs;
    }

    public String getFechaHora() {
        return fechaHora;
    }

    public void setFechaHora(String fechaHora) {
        this.fechaHora = fechaHora;
    }

    public List<ModificacionDetalleDTO> getDetalles() {
        return detalles;
    }

    public void setDetalles(List<ModificacionDetalleDTO> detalles) {
        this.detalles = detalles != null ? detalles : new ArrayList<>();
    }
}
