package com.debitos.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "motivo_equivalencia_cobertura", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"codigo_cobertura", "texto_original_cobertura"})
})
public class MotivoEquivalenciaCobertura {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "codigo_cobertura", nullable = false, length = 50)
    private String codigoCobertura;

    @Column(name = "texto_original_cobertura", nullable = false, length = 255)
    private String textoOriginalCobertura;

    @Column(name = "motivo_homologado", nullable = false, length = 255)
    private String motivoHomologado;

    @Column(name = "fecha_registro")
    private LocalDateTime fechaRegistro = LocalDateTime.now();

    @Column(name = "usuario", length = 100)
    private String usuario;

    public MotivoEquivalenciaCobertura() {}

    public MotivoEquivalenciaCobertura(String codigoCobertura, String textoOriginalCobertura, String motivoHomologado, String usuario) {
        this.codigoCobertura = codigoCobertura;
        this.textoOriginalCobertura = textoOriginalCobertura;
        this.motivoHomologado = motivoHomologado;
        this.usuario = usuario;
        this.fechaRegistro = LocalDateTime.now();
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getCodigoCobertura() {
        return codigoCobertura;
    }

    public void setCodigoCobertura(String codigoCobertura) {
        this.codigoCobertura = codigoCobertura;
    }

    public String getTextoOriginalCobertura() {
        return textoOriginalCobertura;
    }

    public void setTextoOriginalCobertura(String textoOriginalCobertura) {
        this.textoOriginalCobertura = textoOriginalCobertura;
    }

    public String getMotivoHomologado() {
        return motivoHomologado;
    }

    public void setMotivoHomologado(String motivoHomologado) {
        this.motivoHomologado = motivoHomologado;
    }

    public LocalDateTime getFechaRegistro() {
        return fechaRegistro;
    }

    public void setFechaRegistro(LocalDateTime fechaRegistro) {
        this.fechaRegistro = fechaRegistro;
    }

    public String getUsuario() {
        return usuario;
    }

    public void setUsuario(String usuario) {
        this.usuario = usuario;
    }
}
