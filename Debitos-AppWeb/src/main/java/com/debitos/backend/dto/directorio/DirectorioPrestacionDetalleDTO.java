package com.debitos.backend.dto.directorio;

import java.math.BigDecimal;
import java.time.LocalDate;

public class DirectorioPrestacionDetalleDTO {
    // Identificador principal
    private Integer id;

    // Campos base / compatibles con la vista actual
    private String paciente;
    private String carnet;
    private String plan;
    private String efector;
    private String medico;
    private LocalDate fechaPrestacion;
    private String codigo;
    private String descripcion;
    private String tipoDoc;
    private String letraDoc;
    private Integer ptovtaDoc;
    private Integer numeroDoc;
    private LocalDate fechaDoc;
    private String motivoDebito;
    private String comentariosDebito;
    private BigDecimal importeDebitado = BigDecimal.ZERO;
    private Boolean debitoAceptado;
    private String operador;

    // =========================================================================
    // BLOQUE A: NOTA DE CRÉDITO Y AUDITORÍA DEL DÉBITO
    // =========================================================================
    // notadecredito (1 a 10)
    private String motivoRefactura;
    private BigDecimal importeRefactura;
    private String prestacionEnglobante;
    private String usuarioAuditor;
    private String comentariosRefactura;
    private LocalDate fechaRegistroDebito;

    // cabecera correspondiente a notadecredito (11 a 21)
    private String ncTipo;
    private String ncLetra;
    private Integer ncPtovta;
    private Integer ncNumero;
    private LocalDate ncFechaEmision;
    private LocalDate ncPeriodo;
    private BigDecimal ncDebe;
    private BigDecimal ncHaber;
    private String ncTipoRegistro;
    private String ncCodigoCobertura;
    private String ncCobertura;

    // =========================================================================
    // BLOQUE B: PRESTACIÓN MÉDICA Y FACTURA ORIGINAL
    // =========================================================================
    // amb_liquidado (22 a 56)
    private Long nroDoc;
    private String hc;
    private Double cantidad;
    private BigDecimal coseguro;
    private BigDecimal reintegro;
    private BigDecimal impNoCubierto;
    private LocalDate periodoPrestacion;
    private BigDecimal especialista;
    private BigDecimal ayudantes;
    private BigDecimal anestesista;
    private BigDecimal gastos;
    private BigDecimal iva;
    private BigDecimal total;
    private BigDecimal totalNeto;
    private Long nroInternacion;
    private LocalDate fechaIngreso;
    private LocalDate fechaEgreso;
    private String opeRecepcion;
    private String vo;
    private String especialidad;
    private String servEspe;
    private String derivador;
    private String grupo;
    private String centrocosto;
    private String tipoInternacion;
    private String progUrg;
    private String operadorLiquida;

    // cabecera correspondiente a amb_liquidado (57 a 64)
    private String facturaTipo;
    private String facturaLetra;
    private Integer facturaPtovta;
    private Integer facturaNumero;
    private LocalDate facturaFechaEmision;
    private LocalDate facturaPeriodo;
    private BigDecimal facturaDebe;
    private BigDecimal facturaHaber;

    public DirectorioPrestacionDetalleDTO() {}

    public DirectorioPrestacionDetalleDTO(Integer id, String paciente, String carnet, String plan, String efector,
                                        String medico, LocalDate fechaPrestacion, String codigo, String descripcion,
                                        String tipoDoc, String letraDoc, Integer ptovtaDoc, Integer numeroDoc,
                                        LocalDate fechaDoc, String motivoDebito, String comentariosDebito,
                                        BigDecimal importeDebitado, Boolean debitoAceptado) {
        this(id, paciente, carnet, plan, efector, medico, fechaPrestacion, codigo, descripcion,
             tipoDoc, letraDoc, ptovtaDoc, numeroDoc, fechaDoc, motivoDebito, comentariosDebito,
             importeDebitado, debitoAceptado, null);
    }

    public DirectorioPrestacionDetalleDTO(Integer id, String paciente, String carnet, String plan, String efector,
                                        String medico, LocalDate fechaPrestacion, String codigo, String descripcion,
                                        String tipoDoc, String letraDoc, Integer ptovtaDoc, Integer numeroDoc,
                                        LocalDate fechaDoc, String motivoDebito, String comentariosDebito,
                                        BigDecimal importeDebitado, Boolean debitoAceptado, String operador) {
        this.id = id;
        this.paciente = paciente;
        this.carnet = carnet;
        this.plan = plan;
        this.efector = efector;
        this.medico = medico;
        this.fechaPrestacion = fechaPrestacion;
        this.codigo = codigo;
        this.descripcion = descripcion;
        this.tipoDoc = tipoDoc;
        this.letraDoc = letraDoc;
        this.ptovtaDoc = ptovtaDoc;
        this.numeroDoc = numeroDoc;
        this.fechaDoc = fechaDoc;
        this.motivoDebito = motivoDebito;
        this.comentariosDebito = comentariosDebito;
        this.importeDebitado = importeDebitado != null ? importeDebitado : BigDecimal.ZERO;
        this.debitoAceptado = debitoAceptado;
        this.operador = operador;
    }

    // Getters y Setters base
    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getPaciente() {
        return paciente;
    }

    public void setPaciente(String paciente) {
        this.paciente = paciente;
    }

    public String getCarnet() {
        return carnet;
    }

    public void setCarnet(String carnet) {
        this.carnet = carnet;
    }

    public String getPlan() {
        return plan;
    }

    public void setPlan(String plan) {
        this.plan = plan;
    }

    public String getEfector() {
        return efector;
    }

    public void setEfector(String efector) {
        this.efector = efector;
    }

    public String getMedico() {
        return medico;
    }

    public void setMedico(String medico) {
        this.medico = medico;
    }

    public LocalDate getFechaPrestacion() {
        return fechaPrestacion;
    }

    public void setFechaPrestacion(LocalDate fechaPrestacion) {
        this.fechaPrestacion = fechaPrestacion;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public String getTipoDoc() {
        return tipoDoc;
    }

    public void setTipoDoc(String tipoDoc) {
        this.tipoDoc = tipoDoc;
    }

    public String getLetraDoc() {
        return letraDoc;
    }

    public void setLetraDoc(String letraDoc) {
        this.letraDoc = letraDoc;
    }

    public Integer getPtovtaDoc() {
        return ptovtaDoc;
    }

    public void setPtovtaDoc(Integer ptovtaDoc) {
        this.ptovtaDoc = ptovtaDoc;
    }

    public Integer getNumeroDoc() {
        return numeroDoc;
    }

    public void setNumeroDoc(Integer numeroDoc) {
        this.numeroDoc = numeroDoc;
    }

    public LocalDate getFechaDoc() {
        return fechaDoc;
    }

    public void setFechaDoc(LocalDate fechaDoc) {
        this.fechaDoc = fechaDoc;
    }

    public String getMotivoDebito() {
        return motivoDebito;
    }

    public void setMotivoDebito(String motivoDebito) {
        this.motivoDebito = motivoDebito;
    }

    public String getComentariosDebito() {
        return comentariosDebito;
    }

    public void setComentariosDebito(String comentariosDebito) {
        this.comentariosDebito = comentariosDebito;
    }

    public BigDecimal getImporteDebitado() {
        return importeDebitado;
    }

    public void setImporteDebitado(BigDecimal importeDebitado) {
        this.importeDebitado = importeDebitado;
    }

    public Boolean getDebitoAceptado() {
        return debitoAceptado;
    }

    public void setDebitoAceptado(Boolean debitoAceptado) {
        this.debitoAceptado = debitoAceptado;
    }

    public String getOperador() {
        return operador;
    }

    public void setOperador(String operador) {
        this.operador = operador;
    }

    // Getters y Setters - Bloque A (notadecredito y cabecera NC)
    public String getMotivoRefactura() {
        return motivoRefactura;
    }

    public void setMotivoRefactura(String motivoRefactura) {
        this.motivoRefactura = motivoRefactura;
    }

    public BigDecimal getImporteRefactura() {
        return importeRefactura;
    }

    public void setImporteRefactura(BigDecimal importeRefactura) {
        this.importeRefactura = importeRefactura;
    }

    public String getPrestacionEnglobante() {
        return prestacionEnglobante;
    }

    public void setPrestacionEnglobante(String prestacionEnglobante) {
        this.prestacionEnglobante = prestacionEnglobante;
    }

    public String getUsuarioAuditor() {
        return usuarioAuditor;
    }

    public void setUsuarioAuditor(String usuarioAuditor) {
        this.usuarioAuditor = usuarioAuditor;
    }

    public String getComentariosRefactura() {
        return comentariosRefactura;
    }

    public void setComentariosRefactura(String comentariosRefactura) {
        this.comentariosRefactura = comentariosRefactura;
    }

    public LocalDate getFechaRegistroDebito() {
        return fechaRegistroDebito;
    }

    public void setFechaRegistroDebito(LocalDate fechaRegistroDebito) {
        this.fechaRegistroDebito = fechaRegistroDebito;
    }

    public String getNcTipo() {
        return ncTipo;
    }

    public void setNcTipo(String ncTipo) {
        this.ncTipo = ncTipo;
    }

    public String getNcLetra() {
        return ncLetra;
    }

    public void setNcLetra(String ncLetra) {
        this.ncLetra = ncLetra;
    }

    public Integer getNcPtovta() {
        return ncPtovta;
    }

    public void setNcPtovta(Integer ncPtovta) {
        this.ncPtovta = ncPtovta;
    }

    public Integer getNcNumero() {
        return ncNumero;
    }

    public void setNcNumero(Integer ncNumero) {
        this.ncNumero = ncNumero;
    }

    public LocalDate getNcFechaEmision() {
        return ncFechaEmision;
    }

    public void setNcFechaEmision(LocalDate ncFechaEmision) {
        this.ncFechaEmision = ncFechaEmision;
    }

    public LocalDate getNcPeriodo() {
        return ncPeriodo;
    }

    public void setNcPeriodo(LocalDate ncPeriodo) {
        this.ncPeriodo = ncPeriodo;
    }

    public BigDecimal getNcDebe() {
        return ncDebe;
    }

    public void setNcDebe(BigDecimal ncDebe) {
        this.ncDebe = ncDebe;
    }

    public BigDecimal getNcHaber() {
        return ncHaber;
    }

    public void setNcHaber(BigDecimal ncHaber) {
        this.ncHaber = ncHaber;
    }

    public String getNcTipoRegistro() {
        return ncTipoRegistro;
    }

    public void setNcTipoRegistro(String ncTipoRegistro) {
        this.ncTipoRegistro = ncTipoRegistro;
    }

    public String getNcCodigoCobertura() {
        return ncCodigoCobertura;
    }

    public void setNcCodigoCobertura(String ncCodigoCobertura) {
        this.ncCodigoCobertura = ncCodigoCobertura;
    }

    public String getNcCobertura() {
        return ncCobertura;
    }

    public void setNcCobertura(String ncCobertura) {
        this.ncCobertura = ncCobertura;
    }

    // Getters y Setters - Bloque B (amb_liquidado y cabecera Factura)
    public Long getNroDoc() {
        return nroDoc;
    }

    public void setNroDoc(Long nroDoc) {
        this.nroDoc = nroDoc;
    }

    public String getHc() {
        return hc;
    }

    public void setHc(String hc) {
        this.hc = hc;
    }

    public Double getCantidad() {
        return cantidad;
    }

    public void setCantidad(Double cantidad) {
        this.cantidad = cantidad;
    }

    public BigDecimal getCoseguro() {
        return coseguro;
    }

    public void setCoseguro(BigDecimal coseguro) {
        this.coseguro = coseguro;
    }

    public BigDecimal getReintegro() {
        return reintegro;
    }

    public void setReintegro(BigDecimal reintegro) {
        this.reintegro = reintegro;
    }

    public BigDecimal getImpNoCubierto() {
        return impNoCubierto;
    }

    public void setImpNoCubierto(BigDecimal impNoCubierto) {
        this.impNoCubierto = impNoCubierto;
    }

    public LocalDate getPeriodoPrestacion() {
        return periodoPrestacion;
    }

    public void setPeriodoPrestacion(LocalDate periodoPrestacion) {
        this.periodoPrestacion = periodoPrestacion;
    }

    public BigDecimal getEspecialista() {
        return especialista;
    }

    public void setEspecialista(BigDecimal especialista) {
        this.especialista = especialista;
    }

    public BigDecimal getAyudantes() {
        return ayudantes;
    }

    public void setAyudantes(BigDecimal ayudantes) {
        this.ayudantes = ayudantes;
    }

    public BigDecimal getAnestesista() {
        return anestesista;
    }

    public void setAnestesista(BigDecimal anestesista) {
        this.anestesista = anestesista;
    }

    public BigDecimal getGastos() {
        return gastos;
    }

    public void setGastos(BigDecimal gastos) {
        this.gastos = gastos;
    }

    public BigDecimal getIva() {
        return iva;
    }

    public void setIva(BigDecimal iva) {
        this.iva = iva;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
    }

    public BigDecimal getTotalNeto() {
        return totalNeto;
    }

    public void setTotalNeto(BigDecimal totalNeto) {
        this.totalNeto = totalNeto;
    }

    public Long getNroInternacion() {
        return nroInternacion;
    }

    public void setNroInternacion(Long nroInternacion) {
        this.nroInternacion = nroInternacion;
    }

    public LocalDate getFechaIngreso() {
        return fechaIngreso;
    }

    public void setFechaIngreso(LocalDate fechaIngreso) {
        this.fechaIngreso = fechaIngreso;
    }

    public LocalDate getFechaEgreso() {
        return fechaEgreso;
    }

    public void setFechaEgreso(LocalDate fechaEgreso) {
        this.fechaEgreso = fechaEgreso;
    }

    public String getOpeRecepcion() {
        return opeRecepcion;
    }

    public void setOpeRecepcion(String opeRecepcion) {
        this.opeRecepcion = opeRecepcion;
    }

    public String getVo() {
        return vo;
    }

    public void setVo(String vo) {
        this.vo = vo;
    }

    public String getEspecialidad() {
        return especialidad;
    }

    public void setEspecialidad(String especialidad) {
        this.especialidad = especialidad;
    }

    public String getServEspe() {
        return servEspe;
    }

    public void setServEspe(String servEspe) {
        this.servEspe = servEspe;
    }

    public String getDerivador() {
        return derivador;
    }

    public void setDerivador(String derivador) {
        this.derivador = derivador;
    }

    public String getGrupo() {
        return grupo;
    }

    public void setGrupo(String grupo) {
        this.grupo = grupo;
    }

    public String getCentrocosto() {
        return centrocosto;
    }

    public void setCentrocosto(String centrocosto) {
        this.centrocosto = centrocosto;
    }

    public String getTipoInternacion() {
        return tipoInternacion;
    }

    public void setTipoInternacion(String tipoInternacion) {
        this.tipoInternacion = tipoInternacion;
    }

    public String getProgUrg() {
        return progUrg;
    }

    public void setProgUrg(String progUrg) {
        this.progUrg = progUrg;
    }

    public String getOperadorLiquida() {
        return operadorLiquida;
    }

    public void setOperadorLiquida(String operadorLiquida) {
        this.operadorLiquida = operadorLiquida;
    }

    public String getFacturaTipo() {
        return facturaTipo;
    }

    public void setFacturaTipo(String facturaTipo) {
        this.facturaTipo = facturaTipo;
    }

    public String getFacturaLetra() {
        return facturaLetra;
    }

    public void setFacturaLetra(String facturaLetra) {
        this.facturaLetra = facturaLetra;
    }

    public Integer getFacturaPtovta() {
        return facturaPtovta;
    }

    public void setFacturaPtovta(Integer facturaPtovta) {
        this.facturaPtovta = facturaPtovta;
    }

    public Integer getFacturaNumero() {
        return facturaNumero;
    }

    public void setFacturaNumero(Integer facturaNumero) {
        this.facturaNumero = facturaNumero;
    }

    public LocalDate getFacturaFechaEmision() {
        return facturaFechaEmision;
    }

    public void setFacturaFechaEmision(LocalDate facturaFechaEmision) {
        this.facturaFechaEmision = facturaFechaEmision;
    }

    public LocalDate getFacturaPeriodo() {
        return facturaPeriodo;
    }

    public void setFacturaPeriodo(LocalDate facturaPeriodo) {
        this.facturaPeriodo = facturaPeriodo;
    }

    public BigDecimal getFacturaDebe() {
        return facturaDebe;
    }

    public void setFacturaDebe(BigDecimal facturaDebe) {
        this.facturaDebe = facturaDebe;
    }

    public BigDecimal getFacturaHaber() {
        return facturaHaber;
    }

    public void setFacturaHaber(BigDecimal facturaHaber) {
        this.facturaHaber = facturaHaber;
    }
}
