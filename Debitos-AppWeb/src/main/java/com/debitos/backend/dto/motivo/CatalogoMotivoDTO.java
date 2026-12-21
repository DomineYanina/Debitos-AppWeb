package com.debitos.backend.dto.motivo;

public class CatalogoMotivoDTO {
    private Integer id;
    private String tipo;
    private String codigo;
    private Integer codigoCategoria;
    private String nombreCategoria;
    private Integer codigoItem;
    private String descripcion;
    private Boolean esEspecial;

    public CatalogoMotivoDTO() {}

    public CatalogoMotivoDTO(Integer id, String tipo, String codigo, Integer codigoCategoria,
                             String nombreCategoria, Integer codigoItem, String descripcion, Boolean esEspecial) {
        this.id = id;
        this.tipo = tipo;
        this.codigo = codigo;
        this.codigoCategoria = codigoCategoria;
        this.nombreCategoria = nombreCategoria;
        this.codigoItem = codigoItem;
        this.descripcion = descripcion;
        this.esEspecial = esEspecial != null ? esEspecial : false;
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public Integer getCodigoCategoria() {
        return codigoCategoria;
    }

    public void setCodigoCategoria(Integer codigoCategoria) {
        this.codigoCategoria = codigoCategoria;
    }

    public String getNombreCategoria() {
        return nombreCategoria;
    }

    public void setNombreCategoria(String nombreCategoria) {
        this.nombreCategoria = nombreCategoria;
    }

    public Integer getCodigoItem() {
        return codigoItem;
    }

    public void setCodigoItem(Integer codigoItem) {
        this.codigoItem = codigoItem;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public Boolean getEsEspecial() {
        return esEspecial;
    }

    public void setEsEspecial(Boolean esEspecial) {
        this.esEspecial = esEspecial != null ? esEspecial : false;
    }
}
