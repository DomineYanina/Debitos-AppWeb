package com.debitos.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "equivalencia_codigo_prestacion", uniqueConstraints = {
    @UniqueConstraint(
        name = "uq_equiv_cod_prest",
        columnNames = {"codigo_cobertura", "codigo_interno", "codigo_institucion", "idespe"}
    )
})
public class EquivalenciaCodigoPrestacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo_cobertura", nullable = false, length = 20)
    private String codigoCobertura;

    @Column(name = "codigo_interno", nullable = false, length = 20)
    private String codigoInterno;

    @Column(name = "codigo_institucion", nullable = false, length = 20)
    private String codigoInstitucion;

    @Column(name = "idespe", nullable = false)
    private Integer idespe = 0;

    @Column(name = "especialidad", length = 120)
    private String especialidad;

    @Column(name = "descripcion_interna", length = 150)
    private String descripcionInterna;

    @Column(name = "descripcion_institucion", length = 150)
    private String descripcionInstitucion;

    @Column(name = "origen", nullable = false, length = 20)
    private String origen = "GESTION";

    @Column(name = "activo", nullable = false)
    private Boolean activo = true;

    @Column(name = "usuario", length = 100)
    private String usuario;

    @Column(name = "fecha_actualizacion")
    private LocalDateTime fechaActualizacion = LocalDateTime.now();

    public EquivalenciaCodigoPrestacion() {}

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCodigoCobertura() {
        return codigoCobertura;
    }

    public void setCodigoCobertura(String codigoCobertura) {
        this.codigoCobertura = codigoCobertura;
    }

    public String getCodigoInterno() {
        return codigoInterno;
    }

    public void setCodigoInterno(String codigoInterno) {
        this.codigoInterno = codigoInterno;
    }

    public String getCodigoInstitucion() {
        return codigoInstitucion;
    }

    public void setCodigoInstitucion(String codigoInstitucion) {
        this.codigoInstitucion = codigoInstitucion;
    }

    public Integer getIdespe() {
        return idespe;
    }

    public void setIdespe(Integer idespe) {
        this.idespe = idespe != null ? idespe : 0;
    }

    public String getEspecialidad() {
        return especialidad;
    }

    public void setEspecialidad(String especialidad) {
        this.especialidad = especialidad;
    }

    public String getDescripcionInterna() {
        return descripcionInterna;
    }

    public void setDescripcionInterna(String descripcionInterna) {
        this.descripcionInterna = descripcionInterna;
    }

    public String getDescripcionInstitucion() {
        return descripcionInstitucion;
    }

    public void setDescripcionInstitucion(String descripcionInstitucion) {
        this.descripcionInstitucion = descripcionInstitucion;
    }

    public String getOrigen() {
        return origen;
    }

    public void setOrigen(String origen) {
        this.origen = origen;
    }

    public Boolean getActivo() {
        return activo;
    }

    public void setActivo(Boolean activo) {
        this.activo = activo != null ? activo : true;
    }

    public String getUsuario() {
        return usuario;
    }

    public void setUsuario(String usuario) {
        this.usuario = usuario;
    }

    public LocalDateTime getFechaActualizacion() {
        return fechaActualizacion;
    }

    public void setFechaActualizacion(LocalDateTime fechaActualizacion) {
        this.fechaActualizacion = fechaActualizacion;
    }
}
