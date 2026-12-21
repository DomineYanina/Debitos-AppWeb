package com.debitos.backend.dto.importacion;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class ResumenConciliacionDebitosDTO {
    private String nombreArchivo;
    private String codigoCobertura;
    private String nombreCobertura;
    private String facturaDetectada;
    private String facturaArchivoDetectada;
    private Integer facturaPtoVtaArchivo;
    private Integer facturaNumeroArchivo;
    private String codigoCoberturaArchivo;
    private String nombreCoberturaArchivo;
    private Boolean comprobanteVerificadoEnArchivo = false;
    private Boolean discrepanciaComprobante = false;
    private Boolean discrepanciaCobertura = false;
    private String mensajeDiscrepancia;
    private Boolean bloqueadoPorNcVinculada = false;
    private String ncBloqueanteComprobante;
    private BigDecimal ncBloqueanteHaber;
    private String mensajeBloqueo;
    private String sha256Archivo;
    private String sha256Contenido;
    private Integer totalFilasArchivo = 0;
    private Integer cantidadSinDebitoOmitidas = 0;
    private BigDecimal totalDebitadoArchivo = BigDecimal.ZERO;
    private BigDecimal totalDeclaradoResumen;
    private BigDecimal sumaItemsExtraidos = BigDecimal.ZERO;
    private BigDecimal diferenciaTotalArchivo = BigDecimal.ZERO;

    private Integer cantidadMatcheadas = 0;
    private BigDecimal montoMatcheado = BigDecimal.ZERO;

    private Integer cantidadPendientes = 0;
    private BigDecimal montoPendiente = BigDecimal.ZERO;

    private Integer cantidadCodigosDebitoInvalidos = 0;
    private Integer cantidadCodigosRefacturaInvalidos = 0;
    private Boolean origenTabular = false;
    private List<String> columnasFaltantesArchivo = new ArrayList<>();

    private List<DebitoConciliadoItemDTO> items = new ArrayList<>();

    public ResumenConciliacionDebitosDTO() {}

    public String getNombreArchivo() {
        return nombreArchivo;
    }

    public void setNombreArchivo(String nombreArchivo) {
        this.nombreArchivo = nombreArchivo;
    }

    public String getCodigoCobertura() {
        return codigoCobertura;
    }

    public void setCodigoCobertura(String codigoCobertura) {
        this.codigoCobertura = codigoCobertura;
    }

    public String getNombreCobertura() {
        return nombreCobertura;
    }

    public void setNombreCobertura(String nombreCobertura) {
        this.nombreCobertura = nombreCobertura;
    }

    public String getFacturaDetectada() {
        return facturaDetectada;
    }

    public void setFacturaDetectada(String facturaDetectada) {
        this.facturaDetectada = facturaDetectada;
    }

    public String getFacturaArchivoDetectada() {
        return facturaArchivoDetectada;
    }

    public void setFacturaArchivoDetectada(String facturaArchivoDetectada) {
        this.facturaArchivoDetectada = facturaArchivoDetectada;
    }

    public Integer getFacturaPtoVtaArchivo() {
        return facturaPtoVtaArchivo;
    }

    public void setFacturaPtoVtaArchivo(Integer facturaPtoVtaArchivo) {
        this.facturaPtoVtaArchivo = facturaPtoVtaArchivo;
    }

    public Integer getFacturaNumeroArchivo() {
        return facturaNumeroArchivo;
    }

    public void setFacturaNumeroArchivo(Integer facturaNumeroArchivo) {
        this.facturaNumeroArchivo = facturaNumeroArchivo;
    }

    public String getCodigoCoberturaArchivo() {
        return codigoCoberturaArchivo;
    }

    public void setCodigoCoberturaArchivo(String codigoCoberturaArchivo) {
        this.codigoCoberturaArchivo = codigoCoberturaArchivo;
    }

    public String getNombreCoberturaArchivo() {
        return nombreCoberturaArchivo;
    }

    public void setNombreCoberturaArchivo(String nombreCoberturaArchivo) {
        this.nombreCoberturaArchivo = nombreCoberturaArchivo;
    }

    public Boolean getComprobanteVerificadoEnArchivo() {
        return comprobanteVerificadoEnArchivo;
    }

    public void setComprobanteVerificadoEnArchivo(Boolean comprobanteVerificadoEnArchivo) {
        this.comprobanteVerificadoEnArchivo = comprobanteVerificadoEnArchivo != null ? comprobanteVerificadoEnArchivo : false;
    }

    public Boolean getDiscrepanciaComprobante() {
        return discrepanciaComprobante;
    }

    public void setDiscrepanciaComprobante(Boolean discrepanciaComprobante) {
        this.discrepanciaComprobante = discrepanciaComprobante != null ? discrepanciaComprobante : false;
    }

    public Boolean getDiscrepanciaCobertura() {
        return discrepanciaCobertura;
    }

    public void setDiscrepanciaCobertura(Boolean discrepanciaCobertura) {
        this.discrepanciaCobertura = discrepanciaCobertura != null ? discrepanciaCobertura : false;
    }

    public String getMensajeDiscrepancia() {
        return mensajeDiscrepancia;
    }

    public void setMensajeDiscrepancia(String mensajeDiscrepancia) {
        this.mensajeDiscrepancia = mensajeDiscrepancia;
    }

    public Boolean getBloqueadoPorNcVinculada() {
        return bloqueadoPorNcVinculada;
    }

    public void setBloqueadoPorNcVinculada(Boolean bloqueadoPorNcVinculada) {
        this.bloqueadoPorNcVinculada = bloqueadoPorNcVinculada != null ? bloqueadoPorNcVinculada : false;
    }

    public String getNcBloqueanteComprobante() {
        return ncBloqueanteComprobante;
    }

    public void setNcBloqueanteComprobante(String ncBloqueanteComprobante) {
        this.ncBloqueanteComprobante = ncBloqueanteComprobante;
    }

    public BigDecimal getNcBloqueanteHaber() {
        return ncBloqueanteHaber;
    }

    public void setNcBloqueanteHaber(BigDecimal ncBloqueanteHaber) {
        this.ncBloqueanteHaber = ncBloqueanteHaber;
    }

    public String getMensajeBloqueo() {
        return mensajeBloqueo;
    }

    public void setMensajeBloqueo(String mensajeBloqueo) {
        this.mensajeBloqueo = mensajeBloqueo;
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

    public BigDecimal getTotalDeclaradoResumen() {
        return totalDeclaradoResumen;
    }

    public void setTotalDeclaradoResumen(BigDecimal totalDeclaradoResumen) {
        this.totalDeclaradoResumen = totalDeclaradoResumen;
    }

    public BigDecimal getSumaItemsExtraidos() {
        return sumaItemsExtraidos;
    }

    public void setSumaItemsExtraidos(BigDecimal sumaItemsExtraidos) {
        this.sumaItemsExtraidos = sumaItemsExtraidos != null ? sumaItemsExtraidos : BigDecimal.ZERO;
    }

    public BigDecimal getDiferenciaTotalArchivo() {
        return diferenciaTotalArchivo;
    }

    public void setDiferenciaTotalArchivo(BigDecimal diferenciaTotalArchivo) {
        this.diferenciaTotalArchivo = diferenciaTotalArchivo != null ? diferenciaTotalArchivo : BigDecimal.ZERO;
    }

    public Integer getTotalFilasArchivo() {
        return totalFilasArchivo;
    }

    public void setTotalFilasArchivo(Integer totalFilasArchivo) {
        this.totalFilasArchivo = totalFilasArchivo;
    }

    public Integer getCantidadSinDebitoOmitidas() {
        return cantidadSinDebitoOmitidas;
    }

    public void setCantidadSinDebitoOmitidas(Integer cantidadSinDebitoOmitidas) {
        this.cantidadSinDebitoOmitidas = cantidadSinDebitoOmitidas != null ? cantidadSinDebitoOmitidas : 0;
    }

    public BigDecimal getTotalDebitadoArchivo() {
        return totalDebitadoArchivo;
    }

    public void setTotalDebitadoArchivo(BigDecimal totalDebitadoArchivo) {
        this.totalDebitadoArchivo = totalDebitadoArchivo != null ? totalDebitadoArchivo : BigDecimal.ZERO;
    }

    public Integer getCantidadMatcheadas() {
        return cantidadMatcheadas;
    }

    public void setCantidadMatcheadas(Integer cantidadMatcheadas) {
        this.cantidadMatcheadas = cantidadMatcheadas;
    }

    public BigDecimal getMontoMatcheado() {
        return montoMatcheado;
    }

    public void setMontoMatcheado(BigDecimal montoMatcheado) {
        this.montoMatcheado = montoMatcheado != null ? montoMatcheado : BigDecimal.ZERO;
    }

    public Integer getCantidadPendientes() {
        return cantidadPendientes;
    }

    public void setCantidadPendientes(Integer cantidadPendientes) {
        this.cantidadPendientes = cantidadPendientes;
    }

    public BigDecimal getMontoPendiente() {
        return montoPendiente;
    }

    public void setMontoPendiente(BigDecimal montoPendiente) {
        this.montoPendiente = montoPendiente != null ? montoPendiente : BigDecimal.ZERO;
    }

    public Integer getCantidadCodigosDebitoInvalidos() {
        return cantidadCodigosDebitoInvalidos;
    }

    public void setCantidadCodigosDebitoInvalidos(Integer cantidadCodigosDebitoInvalidos) {
        this.cantidadCodigosDebitoInvalidos = cantidadCodigosDebitoInvalidos != null ? cantidadCodigosDebitoInvalidos : 0;
    }

    public Integer getCantidadCodigosRefacturaInvalidos() {
        return cantidadCodigosRefacturaInvalidos;
    }

    public void setCantidadCodigosRefacturaInvalidos(Integer cantidadCodigosRefacturaInvalidos) {
        this.cantidadCodigosRefacturaInvalidos = cantidadCodigosRefacturaInvalidos != null ? cantidadCodigosRefacturaInvalidos : 0;
    }

    public Boolean getOrigenTabular() {
        return origenTabular;
    }

    public void setOrigenTabular(Boolean origenTabular) {
        this.origenTabular = origenTabular != null ? origenTabular : false;
    }

    public List<String> getColumnasFaltantesArchivo() {
        return columnasFaltantesArchivo;
    }

    public void setColumnasFaltantesArchivo(List<String> columnasFaltantesArchivo) {
        this.columnasFaltantesArchivo = columnasFaltantesArchivo != null ? columnasFaltantesArchivo : new ArrayList<>();
    }

    public List<DebitoConciliadoItemDTO> getItems() {
        return items;
    }

    public void setItems(List<DebitoConciliadoItemDTO> items) {
        this.items = items != null ? items : new ArrayList<>();
    }

    private List<String> columnasFaltantesObligatorias = new ArrayList<>();
    private List<String> columnasFaltantesOpcionales = new ArrayList<>();
    private List<String> erroresFilas = new ArrayList<>();
    private List<String> avisosFilas = new ArrayList<>();

    public List<String> getColumnasFaltantesObligatorias() { return columnasFaltantesObligatorias; }
    public void setColumnasFaltantesObligatorias(List<String> v) { this.columnasFaltantesObligatorias = v != null ? v : new ArrayList<>(); }
    public List<String> getColumnasFaltantesOpcionales() { return columnasFaltantesOpcionales; }
    public void setColumnasFaltantesOpcionales(List<String> v) { this.columnasFaltantesOpcionales = v != null ? v : new ArrayList<>(); }
    public List<String> getErroresFilas() { return erroresFilas; }
    public void setErroresFilas(List<String> v) { this.erroresFilas = v != null ? v : new ArrayList<>(); }
    public List<String> getAvisosFilas() { return avisosFilas; }
    public void setAvisosFilas(List<String> v) { this.avisosFilas = v != null ? v : new ArrayList<>(); }}
