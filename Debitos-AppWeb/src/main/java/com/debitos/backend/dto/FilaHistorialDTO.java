package com.debitos.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;

public class FilaHistorialDTO {
    private String tipoDocumento;
    private String letra;
    private Integer puntoVenta;
    private Integer numero;
    private String fechaDocumento;
    private BigDecimal montoNeto;

    /** "DEB" para NC de débito, "COB" para RC de cobro, "REF" para ND de refactura, "IVA" para ajuste de IVA, null para la FC raíz. */
    private String origenTipo;

    /** Nivel de profundidad en el árbol: 0=FC, 1=NC hija, 2=ND hija de NC. */
    private int nivel;

    /** Solo para filas de tipo IVA: porcentaje de IVA aplicado. */
    private BigDecimal porcentajeIva;

    /** Solo para filas de tipo IVA: monto de IVA. */
    private BigDecimal montoIva;

    /**
     * Indica que esta fila es un placeholder de ND de ajuste IVA pendiente de crear.
     * Cuando es true, el frontend debe mostrar "Crear Nota de Débito" en vez de "Ver prestaciones".
     */
    private boolean placeholderNdAjusteIva;

    /**
     * Indica si el documento tiene prestaciones asociadas en las tablas
     * (amb_liquidado para FC, notadecredito / nc_ajustedeiva para NC, notadedebito / nd_ajustedeiva para ND).
     * Si es false, la acción "Ver prestaciones" se muestra deshabilitada como "Sin prestaciones vinculadas".
     */
    @JsonProperty("tienePrestaciones")
    private boolean tienePrestaciones = true;

    private Long idGrupo;
    private Integer idEstado;
    private String comprobanteAsociado;

    /** Indica si el documento está anulado contablemente y carece de validez económica activa. */
    private boolean anulado;

    /** Indica si el documento es el anulador / contrapartida que generó la anulación. */
    private boolean anulador;

    /** Detalle o motivo de la anulación para tooltip informativo. */
    private String detalleAnulacion;

    /** ID de la cabecera correspondiente en la base de datos. */
    private Long idCabecera;

    /** Indica si existe una solicitud de anulación activa/pendiente enviada para este comprobante. */
    private boolean solicitudAnulacionPendiente;

    /** Indica si existe una solicitud de reversión de anulación ("Anulación errónea") pendiente para este comprobante. */
    private boolean solicitudReversionPendiente;

    public FilaHistorialDTO() {}

    public FilaHistorialDTO(String tipoDocumento, String letra, Integer puntoVenta, Integer numero,
                            String fechaDocumento, BigDecimal montoNeto) {
        this.tipoDocumento = tipoDocumento;
        this.letra = letra;
        this.puntoVenta = puntoVenta;
        this.numero = numero;
        this.fechaDocumento = fechaDocumento;
        this.montoNeto = montoNeto;
    }

    public String getTipoDocumento() { return tipoDocumento; }
    public void setTipoDocumento(String tipoDocumento) { this.tipoDocumento = tipoDocumento; }

    public String getLetra() { return letra; }
    public void setLetra(String letra) { this.letra = letra; }

    public Integer getPuntoVenta() { return puntoVenta; }
    public void setPuntoVenta(Integer puntoVenta) { this.puntoVenta = puntoVenta; }

    public Integer getNumero() { return numero; }
    public void setNumero(Integer numero) { this.numero = numero; }

    public String getFechaDocumento() { return fechaDocumento; }
    public void setFechaDocumento(String fechaDocumento) { this.fechaDocumento = fechaDocumento; }

    public BigDecimal getMontoNeto() { return montoNeto; }
    public void setMontoNeto(BigDecimal montoNeto) { this.montoNeto = montoNeto; }

    public String getOrigenTipo() { return origenTipo; }
    public void setOrigenTipo(String origenTipo) { this.origenTipo = origenTipo; }

    public int getNivel() { return nivel; }
    public void setNivel(int nivel) { this.nivel = nivel; }

    public BigDecimal getPorcentajeIva() { return porcentajeIva; }
    public void setPorcentajeIva(BigDecimal porcentajeIva) { this.porcentajeIva = porcentajeIva; }

    public BigDecimal getMontoIva() { return montoIva; }
    public void setMontoIva(BigDecimal montoIva) { this.montoIva = montoIva; }

    public boolean isPlaceholderNdAjusteIva() { return placeholderNdAjusteIva; }
    public void setPlaceholderNdAjusteIva(boolean placeholderNdAjusteIva) { this.placeholderNdAjusteIva = placeholderNdAjusteIva; }

    public boolean isTienePrestaciones() { return tienePrestaciones; }
    public boolean getTienePrestaciones() { return tienePrestaciones; }
    public void setTienePrestaciones(boolean tienePrestaciones) { this.tienePrestaciones = tienePrestaciones; }

    public Long getIdGrupo() { return idGrupo; }
    public void setIdGrupo(Long idGrupo) { this.idGrupo = idGrupo; }

    public Integer getIdEstado() { return idEstado; }
    public void setIdEstado(Integer idEstado) { this.idEstado = idEstado; }

    public String getComprobanteAsociado() { return comprobanteAsociado; }
    public void setComprobanteAsociado(String comprobanteAsociado) { this.comprobanteAsociado = comprobanteAsociado; }

    public boolean isAnulado() { return anulado; }
    public void setAnulado(boolean anulado) { this.anulado = anulado; }

    public boolean isAnulador() { return anulador; }
    public void setAnulador(boolean anulador) { this.anulador = anulador; }

    public String getDetalleAnulacion() { return detalleAnulacion; }
    public void setDetalleAnulacion(String detalleAnulacion) { this.detalleAnulacion = detalleAnulacion; }

    public Long getIdCabecera() { return idCabecera; }
    public void setIdCabecera(Long idCabecera) { this.idCabecera = idCabecera; }

    public boolean isSolicitudAnulacionPendiente() { return solicitudAnulacionPendiente; }
    public void setSolicitudAnulacionPendiente(boolean solicitudAnulacionPendiente) { this.solicitudAnulacionPendiente = solicitudAnulacionPendiente; }

    public boolean isSolicitudReversionPendiente() { return solicitudReversionPendiente; }
    public void setSolicitudReversionPendiente(boolean solicitudReversionPendiente) { this.solicitudReversionPendiente = solicitudReversionPendiente; }
}
