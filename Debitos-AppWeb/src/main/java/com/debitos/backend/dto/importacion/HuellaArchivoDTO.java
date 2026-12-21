package com.debitos.backend.dto.importacion;

import java.math.BigDecimal;
import java.util.List;

public class HuellaArchivoDTO {
    private String sha256Archivo;
    private String sha256Contenido;
    private String nombreArchivo;
    private BigDecimal totalDebitado;
    private Integer cantidadItems;
    private List<Integer> idsPrestaciones;

    public HuellaArchivoDTO() {}

    public String getSha256Archivo() {
        return sha256Archivo;
    }

    public void setSha256Archivo(String sha256Archivo) {
        this.sha256Archivo = sha256Archivo;
    }

    public String getSha256Contenido() {
        return sha256Contenido;
    }

    public void setSha256Contenido(String sha256Contenido) {
        this.sha256Contenido = sha256Contenido;
    }

    public String getNombreArchivo() {
        return nombreArchivo;
    }

    public void setNombreArchivo(String nombreArchivo) {
        this.nombreArchivo = nombreArchivo;
    }

    public BigDecimal getTotalDebitado() {
        return totalDebitado;
    }

    public void setTotalDebitado(BigDecimal totalDebitado) {
        this.totalDebitado = totalDebitado;
    }

    public Integer getCantidadItems() {
        return cantidadItems;
    }

    public void setCantidadItems(Integer cantidadItems) {
        this.cantidadItems = cantidadItems;
    }

    public List<Integer> getIdsPrestaciones() {
        return idsPrestaciones;
    }

    public void setIdsPrestaciones(List<Integer> idsPrestaciones) {
        this.idsPrestaciones = idsPrestaciones;
    }
}
