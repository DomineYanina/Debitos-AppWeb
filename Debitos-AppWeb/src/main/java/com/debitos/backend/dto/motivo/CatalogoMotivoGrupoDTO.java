package com.debitos.backend.dto.motivo;

import java.util.ArrayList;
import java.util.List;

public class CatalogoMotivoGrupoDTO {
    private Integer codigoCategoria;
    private String categoria;
    private List<String> motivos = new ArrayList<>();
    private List<CatalogoMotivoDTO> items = new ArrayList<>();

    public CatalogoMotivoGrupoDTO() {}

    public CatalogoMotivoGrupoDTO(Integer codigoCategoria, String categoria) {
        this.codigoCategoria = codigoCategoria;
        this.categoria = categoria;
    }

    public Integer getCodigoCategoria() {
        return codigoCategoria;
    }

    public void setCodigoCategoria(Integer codigoCategoria) {
        this.codigoCategoria = codigoCategoria;
    }

    public String getCategoria() {
        return categoria;
    }

    public void setCategoria(String categoria) {
        this.categoria = categoria;
    }

    public List<String> getMotivos() {
        return motivos;
    }

    public void setMotivos(List<String> motivos) {
        this.motivos = motivos != null ? motivos : new ArrayList<>();
    }

    public List<CatalogoMotivoDTO> getItems() {
        return items;
    }

    public void setItems(List<CatalogoMotivoDTO> items) {
        this.items = items != null ? items : new ArrayList<>();
    }
}
