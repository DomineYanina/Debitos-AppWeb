package com.debitos.backend.dto;

public class EquivalenciaCodigoRequest {
    private String codigoCobertura;
    private String codigoInterno;
    private String codigoInstitucion;
    private Integer idespe;
    private String especialidad;
    private String descripcionInterna;
    private String descripcionInstitucion;

    public EquivalenciaCodigoRequest() {}

    public String getCodigoCobertura() { return codigoCobertura; }
    public void setCodigoCobertura(String codigoCobertura) { this.codigoCobertura = codigoCobertura; }

    public String getCodigoInterno() { return codigoInterno; }
    public void setCodigoInterno(String codigoInterno) { this.codigoInterno = codigoInterno; }

    public String getCodigoInstitucion() { return codigoInstitucion; }
    public void setCodigoInstitucion(String codigoInstitucion) { this.codigoInstitucion = codigoInstitucion; }

    public Integer getIdespe() { return idespe; }
    public void setIdespe(Integer idespe) { this.idespe = idespe; }

    public String getEspecialidad() { return especialidad; }
    public void setEspecialidad(String especialidad) { this.especialidad = especialidad; }

    public String getDescripcionInterna() { return descripcionInterna; }
    public void setDescripcionInterna(String descripcionInterna) { this.descripcionInterna = descripcionInterna; }

    public String getDescripcionInstitucion() { return descripcionInstitucion; }
    public void setDescripcionInstitucion(String descripcionInstitucion) { this.descripcionInstitucion = descripcionInstitucion; }
}
