package com.debitos.backend.dto;

import java.time.LocalDateTime;

public class EquivalenciaCodigoPrestacionDTO {
    private Long id;
    private String codigoCobertura;
    private String codigoInterno;
    private String codigoInstitucion;
    private Integer idespe;
    private String especialidad;
    private String descripcionInterna;
    private String descripcionInstitucion;
    private String origen;
    private Boolean activo;
    private String usuario;
    private LocalDateTime fechaActualizacion;

    public EquivalenciaCodigoPrestacionDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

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

    public String getOrigen() { return origen; }
    public void setOrigen(String origen) { this.origen = origen; }

    public Boolean getActivo() { return activo; }
    public void setActivo(Boolean activo) { this.activo = activo; }

    public String getUsuario() { return usuario; }
    public void setUsuario(String usuario) { this.usuario = usuario; }

    public LocalDateTime getFechaActualizacion() { return fechaActualizacion; }
    public void setFechaActualizacion(LocalDateTime fechaActualizacion) { this.fechaActualizacion = fechaActualizacion; }
}
