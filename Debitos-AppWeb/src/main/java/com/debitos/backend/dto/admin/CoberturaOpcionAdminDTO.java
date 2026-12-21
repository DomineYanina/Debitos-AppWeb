package com.debitos.backend.dto.admin;

public class CoberturaOpcionAdminDTO {
    private String codigo;
    private String nombre;
    private long cantidadRegistros;

    public CoberturaOpcionAdminDTO() {
    }

    public CoberturaOpcionAdminDTO(String codigo, String nombre, long cantidadRegistros) {
        this.codigo = codigo;
        this.nombre = nombre;
        this.cantidadRegistros = cantidadRegistros;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public long getCantidadRegistros() {
        return cantidadRegistros;
    }

    public void setCantidadRegistros(long cantidadRegistros) {
        this.cantidadRegistros = cantidadRegistros;
    }
}
