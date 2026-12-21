package com.debitos.backend.model;

import jakarta.persistence.*;

@Entity
@Table(
    name = "archivo_debito_huella_prestacion",
    uniqueConstraints = @UniqueConstraint(name = "uk_archivo_huella_prestacion", columnNames = {"huella_id", "id_prestacion"})
)
public class ArchivoDebitoHuellaPrestacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "huella_id", nullable = false)
    private ArchivoDebitoHuella huella;

    @Column(name = "id_prestacion", nullable = false)
    private Integer idPrestacion;

    public ArchivoDebitoHuellaPrestacion() {}

    public ArchivoDebitoHuellaPrestacion(ArchivoDebitoHuella huella, Integer idPrestacion) {
        this.huella = huella;
        this.idPrestacion = idPrestacion;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public ArchivoDebitoHuella getHuella() {
        return huella;
    }

    public void setHuella(ArchivoDebitoHuella huella) {
        this.huella = huella;
    }

    public Integer getIdPrestacion() {
        return idPrestacion;
    }

    public void setIdPrestacion(Integer idPrestacion) {
        this.idPrestacion = idPrestacion;
    }
}
