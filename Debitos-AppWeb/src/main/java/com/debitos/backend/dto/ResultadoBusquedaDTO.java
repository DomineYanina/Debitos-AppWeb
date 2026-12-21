package com.debitos.backend.dto;

import java.util.List;

public class ResultadoBusquedaDTO {
    private String tipoVista; // "ESTANDAR" o "TABLA_AJUSTE_IVA"
    private List<PrestacionAuditoriaDTO> prestaciones;
    private List<FilaAjusteIvaResumenDTO> resumenAjusteIva;
    private List<DocumentoAsociadoDTO> documentosCreadosInfo;
    private DocumentoAsociadoDTO documentoCreadoInfo;
    private List<FilaHistorialDTO> historialComprobantes;
    private List<DocumentoAsociadoDTO> facturasAsociadas;

    private Long idCabecera;
    private String tipoDocumento;
    private String letraDocumento;
    private Integer puntoVentaDocumento;
    private Integer numeroDocumento;
    private String codigoCobertura;
    private String cobertura;

    public ResultadoBusquedaDTO() {}

    public ResultadoBusquedaDTO(String tipoVista, List<PrestacionAuditoriaDTO> prestaciones, List<FilaAjusteIvaResumenDTO> resumenAjusteIva) {
        this.tipoVista = tipoVista;
        this.prestaciones = prestaciones;
        this.resumenAjusteIva = resumenAjusteIva;
    }

    public ResultadoBusquedaDTO(String tipoVista, List<PrestacionAuditoriaDTO> prestaciones, List<FilaAjusteIvaResumenDTO> resumenAjusteIva,
                                List<DocumentoAsociadoDTO> documentosCreadosInfo, DocumentoAsociadoDTO documentoCreadoInfo,
                                List<FilaHistorialDTO> historialComprobantes) {
        this.tipoVista = tipoVista;
        this.prestaciones = prestaciones;
        this.resumenAjusteIva = resumenAjusteIva;
        this.documentosCreadosInfo = documentosCreadosInfo;
        this.documentoCreadoInfo = documentoCreadoInfo;
        this.historialComprobantes = historialComprobantes;
    }

    public static ResultadoBusquedaDTO dePrestaciones(List<PrestacionAuditoriaDTO> prestaciones) {
        ResultadoBusquedaDTO dto = new ResultadoBusquedaDTO();
        dto.setTipoVista("ESTANDAR");
        dto.setPrestaciones(prestaciones);
        return dto;
    }

    public static ResultadoBusquedaDTO deAjusteIva(List<FilaAjusteIvaResumenDTO> resumenAjusteIva) {
        ResultadoBusquedaDTO dto = new ResultadoBusquedaDTO();
        dto.setTipoVista("TABLA_AJUSTE_IVA");
        dto.setResumenAjusteIva(resumenAjusteIva);
        return dto;
    }

    public String getTipoVista() { return tipoVista; }
    public void setTipoVista(String tipoVista) { this.tipoVista = tipoVista; }

    public List<PrestacionAuditoriaDTO> getPrestaciones() { return prestaciones; }
    public void setPrestaciones(List<PrestacionAuditoriaDTO> prestaciones) { this.prestaciones = prestaciones; }

    public List<FilaAjusteIvaResumenDTO> getResumenAjusteIva() { return resumenAjusteIva; }
    public void setResumenAjusteIva(List<FilaAjusteIvaResumenDTO> resumenAjusteIva) { this.resumenAjusteIva = resumenAjusteIva; }

    public List<DocumentoAsociadoDTO> getDocumentosCreadosInfo() { return documentosCreadosInfo; }
    public void setDocumentosCreadosInfo(List<DocumentoAsociadoDTO> documentosCreadosInfo) { this.documentosCreadosInfo = documentosCreadosInfo; }

    public DocumentoAsociadoDTO getDocumentoCreadoInfo() { return documentoCreadoInfo; }
    public void setDocumentoCreadoInfo(DocumentoAsociadoDTO documentoCreadoInfo) { this.documentoCreadoInfo = documentoCreadoInfo; }

    public List<FilaHistorialDTO> getHistorialComprobantes() { return historialComprobantes; }
    public void setHistorialComprobantes(List<FilaHistorialDTO> historialComprobantes) { this.historialComprobantes = historialComprobantes; }

    public List<DocumentoAsociadoDTO> getFacturasAsociadas() { return facturasAsociadas; }
    public void setFacturasAsociadas(List<DocumentoAsociadoDTO> facturasAsociadas) { this.facturasAsociadas = facturasAsociadas; }

    public Long getIdCabecera() { return idCabecera; }
    public void setIdCabecera(Long idCabecera) { this.idCabecera = idCabecera; }

    public String getTipoDocumento() { return tipoDocumento; }
    public void setTipoDocumento(String tipoDocumento) { this.tipoDocumento = tipoDocumento; }

    public String getLetraDocumento() { return letraDocumento; }
    public void setLetraDocumento(String letraDocumento) { this.letraDocumento = letraDocumento; }

    public Integer getPuntoVentaDocumento() { return puntoVentaDocumento; }
    public void setPuntoVentaDocumento(Integer puntoVentaDocumento) { this.puntoVentaDocumento = puntoVentaDocumento; }

    public Integer getNumeroDocumento() { return numeroDocumento; }
    public void setNumeroDocumento(Integer numeroDocumento) { this.numeroDocumento = numeroDocumento; }

    public String getCodigoCobertura() { return codigoCobertura; }
    public void setCodigoCobertura(String codigoCobertura) { this.codigoCobertura = codigoCobertura; }

    public String getCobertura() { return cobertura; }
    public void setCobertura(String cobertura) { this.cobertura = cobertura; }
}
