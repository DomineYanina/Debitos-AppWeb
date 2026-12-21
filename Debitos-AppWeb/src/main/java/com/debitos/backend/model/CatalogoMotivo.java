package com.debitos.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "catalogo_motivo", uniqueConstraints = {
    @UniqueConstraint(name = "uk_catalogo_motivo_tipo_codigo", columnNames = {"tipo", "codigo"}),
    @UniqueConstraint(name = "uk_catalogo_motivo_tipo_cat_item", columnNames = {"tipo", "codigo_categoria", "codigo_item"})
})
public class CatalogoMotivo {

    public static final String TIPO_DEBITO = "DEBITO";
    public static final String TIPO_REFACTURA = "REFACTURA";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "tipo", nullable = false, length = 20)
    private String tipo;

    @Column(name = "codigo", nullable = false, length = 20)
    private String codigo;

    @Column(name = "codigo_categoria", nullable = false)
    private Integer codigoCategoria;

    @Column(name = "nombre_categoria", nullable = false, length = 120)
    private String nombreCategoria;

    @Column(name = "codigo_item", nullable = false)
    private Integer codigoItem;

    @Column(name = "descripcion", nullable = false, length = 255)
    private String descripcion;

    @Column(name = "es_especial", nullable = false)
    private Boolean esEspecial = false;

    @Column(name = "activo", nullable = false)
    private Boolean activo = true;

    @Column(name = "usuario_creacion", length = 100)
    private String usuarioCreacion;

    @Column(name = "fecha_creacion")
    private LocalDateTime fechaCreacion = LocalDateTime.now();

    public CatalogoMotivo() {}

    public CatalogoMotivo(String tipo, Integer codigoCategoria, String nombreCategoria,
                          Integer codigoItem, String descripcion, Boolean esEspecial, String usuarioCreacion) {
        this.tipo = tipo;
        this.codigoCategoria = codigoCategoria;
        this.nombreCategoria = nombreCategoria;
        this.codigoItem = codigoItem;
        this.codigo = codigoCategoria + "." + codigoItem;
        this.descripcion = descripcion;
        this.esEspecial = esEspecial != null ? esEspecial : false;
        this.activo = true;
        this.usuarioCreacion = usuarioCreacion;
        this.fechaCreacion = LocalDateTime.now();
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

    public Boolean getActivo() {
        return activo;
    }

    public void setActivo(Boolean activo) {
        this.activo = activo != null ? activo : true;
    }

    public String getUsuarioCreacion() {
        return usuarioCreacion;
    }

    public void setUsuarioCreacion(String usuarioCreacion) {
        this.usuarioCreacion = usuarioCreacion;
    }

    public LocalDateTime getFechaCreacion() {
        return fechaCreacion;
    }

    public void setFechaCreacion(LocalDateTime fechaCreacion) {
        this.fechaCreacion = fechaCreacion;
    }
}
