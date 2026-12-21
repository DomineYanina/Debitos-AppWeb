package com.debitos.backend.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.ZonedDateTime;

@Entity
@Table(name = "archivo_debito_huella")
public class ArchivoDebitoHuella {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "id_cabecera_factura", nullable = false)
    private Long idCabeceraFactura;

    @Column(name = "id_cabecera_nc")
    private Long idCabeceraNc;

    @Column(name = "sha256_archivo", nullable = false, length = 64)
    private String sha256Archivo;

    @Column(name = "sha256_contenido", nullable = false, length = 64)
    private String sha256Contenido;

    @Column(name = "nombre_archivo", length = 255)
    private String nombreArchivo;

    @Column(name = "total_debitado", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalDebitado = BigDecimal.ZERO;

    @Column(name = "cantidad_items", nullable = false)
    private Integer cantidadItems = 0;

    @Column(name = "usuario", length = 100)
    private String usuario;

    @Column(name = "fecha_registro")
    private ZonedDateTime fechaRegistro;

    public ArchivoDebitoHuella() {}

    @PrePersist
    public void prePersist() {
        if (this.fechaRegistro == null) {
            this.fechaRegistro = ZonedDateTime.now();
        }
        if (this.totalDebitado == null) {
            this.totalDebitado = BigDecimal.ZERO;
        }
        if (this.cantidadItems == null) {
            this.cantidadItems = 0;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getIdCabeceraFactura() {
        return idCabeceraFactura;
    }

    public void setIdCabeceraFactura(Long idCabeceraFactura) {
        this.idCabeceraFactura = idCabeceraFactura;
    }

    public Long getIdCabeceraNc() {
        return idCabeceraNc;
    }

    public void setIdCabeceraNc(Long idCabeceraNc) {
        this.idCabeceraNc = idCabeceraNc;
    }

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
        this.totalDebitado = totalDebitado != null ? totalDebitado : BigDecimal.ZERO;
    }

    public Integer getCantidadItems() {
        return cantidadItems;
    }

    public void setCantidadItems(Integer cantidadItems) {
        this.cantidadItems = cantidadItems != null ? cantidadItems : 0;
    }

    public String getUsuario() {
        return usuario;
    }

    public void setUsuario(String usuario) {
        this.usuario = usuario;
    }

    public ZonedDateTime getFechaRegistro() {
        return fechaRegistro;
    }

    public void setFechaRegistro(ZonedDateTime fechaRegistro) {
        this.fechaRegistro = fechaRegistro;
    }
}
