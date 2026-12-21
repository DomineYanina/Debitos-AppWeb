package com.debitos.backend.dto.importacion;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class DebitoConciliadoItemDTO {
    private String idTemporal;
    private Integer idAmbLiquidado; // ID real en amb_liquidado si hubo match
    private String estado; // MATCH_EXACTO, MATCH_PRORRATEO, AMBIGUO, NO_ENCONTRADO
    private String socio;
    private String paciente;
    private LocalDate fecha;
    private String codigo;
    private String descripcion;
    private String descripcionArchivo;
    private String medico;
    private BigDecimal facturado = BigDecimal.ZERO;
    private BigDecimal facturadoArchivo = BigDecimal.ZERO;
    private BigDecimal debitado = BigDecimal.ZERO;
    private String motivoOriginal;
    private String motivoHomologado;
    private Boolean motivoCodigoInvalido = false;
    private String motivoErrorDetalle;
    private String motivoRefacturaOriginal;
    private String motivoRefacturaHomologado;
    private Boolean motivoRefacturaCodigoInvalido = false;
    private String motivoRefacturaErrorDetalle;
    private String comentarioRefactura;
    private BigDecimal importeRefactura;
    private String motivoNoMatch;
    private String comentarios;
    private String prestacionEnglobante;
    private Boolean esManual = false;
    private Boolean seleccionado = false;
    private Boolean bloqueadaYaTrabajada = false;
    private String motivoBloqueoPrestacion;
    private String plan;
    private BigDecimal cantidad;
    private Integer filaOrigen;

    // Sugerencia de otra factura (Modalidad A)
    private Long idCabeceraSugerida;
    private String comprobanteSugerido; // Ej: "FC B 0031-00003520"
    private Integer idPrestacionSugerida;

    public DebitoConciliadoItemDTO() {}

    public String getIdTemporal() {
        return idTemporal;
    }

    public void setIdTemporal(String idTemporal) {
        this.idTemporal = idTemporal;
    }

    public Integer getIdAmbLiquidado() {
        return idAmbLiquidado;
    }

    public void setIdAmbLiquidado(Integer idAmbLiquidado) {
        this.idAmbLiquidado = idAmbLiquidado;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getSocio() {
        return socio;
    }

    public void setSocio(String socio) {
        this.socio = socio;
    }

    public String getPaciente() {
        return paciente;
    }

    public void setPaciente(String paciente) {
        this.paciente = paciente;
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public void setFecha(LocalDate fecha) {
        this.fecha = fecha;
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

    public String getDescripcionArchivo() {
        return descripcionArchivo;
    }

    public void setDescripcionArchivo(String descripcionArchivo) {
        this.descripcionArchivo = descripcionArchivo;
    }

    public String getMedico() {
        return medico;
    }

    public void setMedico(String medico) {
        this.medico = medico;
    }

    public BigDecimal getFacturado() {
        return facturado;
    }

    public void setFacturado(BigDecimal facturado) {
        this.facturado = facturado != null ? facturado : BigDecimal.ZERO;
    }

    public BigDecimal getFacturadoArchivo() {
        return facturadoArchivo;
    }

    public void setFacturadoArchivo(BigDecimal facturadoArchivo) {
        this.facturadoArchivo = facturadoArchivo != null ? facturadoArchivo : BigDecimal.ZERO;
    }

    public BigDecimal getDebitado() {
        return debitado;
    }

    public void setDebitado(BigDecimal debitado) {
        this.debitado = debitado != null ? debitado : BigDecimal.ZERO;
    }

    public String getMotivoOriginal() {
        return motivoOriginal;
    }

    public void setMotivoOriginal(String motivoOriginal) {
        this.motivoOriginal = motivoOriginal;
    }

    public String getMotivoHomologado() {
        return motivoHomologado;
    }

    public void setMotivoHomologado(String motivoHomologado) {
        this.motivoHomologado = motivoHomologado;
    }

    public Boolean getMotivoCodigoInvalido() {
        return motivoCodigoInvalido;
    }

    public void setMotivoCodigoInvalido(Boolean motivoCodigoInvalido) {
        this.motivoCodigoInvalido = motivoCodigoInvalido != null ? motivoCodigoInvalido : false;
    }

    public String getMotivoErrorDetalle() {
        return motivoErrorDetalle;
    }

    public void setMotivoErrorDetalle(String motivoErrorDetalle) {
        this.motivoErrorDetalle = motivoErrorDetalle;
    }

    public String getMotivoRefacturaOriginal() {
        return motivoRefacturaOriginal;
    }

    public void setMotivoRefacturaOriginal(String motivoRefacturaOriginal) {
        this.motivoRefacturaOriginal = motivoRefacturaOriginal;
    }

    public String getMotivoRefacturaHomologado() {
        return motivoRefacturaHomologado;
    }

    public void setMotivoRefacturaHomologado(String motivoRefacturaHomologado) {
        this.motivoRefacturaHomologado = motivoRefacturaHomologado;
    }

    public Boolean getMotivoRefacturaCodigoInvalido() {
        return motivoRefacturaCodigoInvalido;
    }

    public void setMotivoRefacturaCodigoInvalido(Boolean motivoRefacturaCodigoInvalido) {
        this.motivoRefacturaCodigoInvalido = motivoRefacturaCodigoInvalido != null ? motivoRefacturaCodigoInvalido : false;
    }

    public String getMotivoRefacturaErrorDetalle() {
        return motivoRefacturaErrorDetalle;
    }

    public void setMotivoRefacturaErrorDetalle(String motivoRefacturaErrorDetalle) {
        this.motivoRefacturaErrorDetalle = motivoRefacturaErrorDetalle;
    }

    public String getComentarioRefactura() {
        return comentarioRefactura;
    }

    public void setComentarioRefactura(String comentarioRefactura) {
        this.comentarioRefactura = comentarioRefactura;
    }

    public BigDecimal getImporteRefactura() {
        return importeRefactura;
    }

    public void setImporteRefactura(BigDecimal importeRefactura) {
        this.importeRefactura = importeRefactura;
    }

    public String getMotivoNoMatch() {
        return motivoNoMatch;
    }

    public void setMotivoNoMatch(String motivoNoMatch) {
        this.motivoNoMatch = motivoNoMatch;
    }

    public String getComentarios() {
        return comentarios;
    }

    public void setComentarios(String comentarios) {
        this.comentarios = comentarios;
    }

    public String getPrestacionEnglobante() {
        return prestacionEnglobante;
    }

    public void setPrestacionEnglobante(String prestacionEnglobante) {
        this.prestacionEnglobante = prestacionEnglobante;
    }

    public Boolean getEsManual() {
        return esManual;
    }

    public void setEsManual(Boolean esManual) {
        this.esManual = esManual;
    }

    public Boolean getSeleccionado() {
        return seleccionado;
    }

    public void setSeleccionado(Boolean seleccionado) {
        this.seleccionado = seleccionado;
    }

    public Long getIdCabeceraSugerida() {
        return idCabeceraSugerida;
    }

    public void setIdCabeceraSugerida(Long idCabeceraSugerida) {
        this.idCabeceraSugerida = idCabeceraSugerida;
    }

    public String getComprobanteSugerido() {
        return comprobanteSugerido;
    }

    public void setComprobanteSugerido(String comprobanteSugerido) {
        this.comprobanteSugerido = comprobanteSugerido;
    }

    public Integer getIdPrestacionSugerida() {
        return idPrestacionSugerida;
    }

    public void setIdPrestacionSugerida(Integer idPrestacionSugerida) {
        this.idPrestacionSugerida = idPrestacionSugerida;
    }

    public Boolean getBloqueadaYaTrabajada() {
        return bloqueadaYaTrabajada;
    }

    public void setBloqueadaYaTrabajada(Boolean bloqueadaYaTrabajada) {
        this.bloqueadaYaTrabajada = bloqueadaYaTrabajada != null ? bloqueadaYaTrabajada : false;
    }

    public String getMotivoBloqueoPrestacion() {
        return motivoBloqueoPrestacion;
    }

    public void setMotivoBloqueoPrestacion(String motivoBloqueoPrestacion) {
        this.motivoBloqueoPrestacion = motivoBloqueoPrestacion;
    }

    public String getPlan() {
        return plan;
    }

    public void setPlan(String plan) {
        this.plan = plan;
    }

    public BigDecimal getCantidad() {
        return cantidad;
    }

    public void setCantidad(BigDecimal cantidad) {
        this.cantidad = cantidad;
    }

    public Integer getFilaOrigen() {
        return filaOrigen;
    }

    public void setFilaOrigen(Integer filaOrigen) {
        this.filaOrigen = filaOrigen;
    }

    // Candidatas dentro de la misma factura (discrepancia de fecha u homónimos)
    private List<CandidataMismaFacturaDTO> candidatasMismaFactura = new ArrayList<>();
    private CandidataMismaFacturaDTO candidataRecomendada;

    // Detalle de prorrateo para débitos modulares o multi-línea
    private List<ProrrateoItemDTO> prorrateoItems = new ArrayList<>();

    public List<ProrrateoItemDTO> getProrrateoItems() {
        return prorrateoItems;
    }

    public void setProrrateoItems(List<ProrrateoItemDTO> prorrateoItems) {
        this.prorrateoItems = prorrateoItems != null ? prorrateoItems : new ArrayList<>();
    }

    public static class ProrrateoItemDTO {
        private Integer idAmbLiquidado;
        private BigDecimal importeDebitado;
        private BigDecimal importeFacturado;
        private BigDecimal importeRefactura;
        private String codigo;
        private String descripcion;

        public ProrrateoItemDTO() {}

        public ProrrateoItemDTO(Integer idAmbLiquidado, BigDecimal importeDebitado, BigDecimal importeFacturado, String codigo, String descripcion) {
            this.idAmbLiquidado = idAmbLiquidado;
            this.importeDebitado = importeDebitado;
            this.importeFacturado = importeFacturado;
            this.codigo = codigo;
            this.descripcion = descripcion;
        }

        public ProrrateoItemDTO(Integer idAmbLiquidado, BigDecimal importeDebitado, BigDecimal importeFacturado,
                                BigDecimal importeRefactura, String codigo, String descripcion) {
            this(idAmbLiquidado, importeDebitado, importeFacturado, codigo, descripcion);
            this.importeRefactura = importeRefactura;
        }

        public Integer getIdAmbLiquidado() { return idAmbLiquidado; }
        public void setIdAmbLiquidado(Integer idAmbLiquidado) { this.idAmbLiquidado = idAmbLiquidado; }

        public BigDecimal getImporteDebitado() { return importeDebitado; }
        public void setImporteDebitado(BigDecimal importeDebitado) { this.importeDebitado = importeDebitado; }

        public BigDecimal getImporteFacturado() { return importeFacturado; }
        public void setImporteFacturado(BigDecimal importeFacturado) { this.importeFacturado = importeFacturado; }

        public BigDecimal getImporteRefactura() { return importeRefactura; }
        public void setImporteRefactura(BigDecimal importeRefactura) { this.importeRefactura = importeRefactura; }

        public String getCodigo() { return codigo; }
        public void setCodigo(String codigo) { this.codigo = codigo; }

        public String getDescripcion() { return descripcion; }
        public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    }

    public List<CandidataMismaFacturaDTO> getCandidatasMismaFactura() {
        return candidatasMismaFactura;
    }

    public void setCandidatasMismaFactura(List<CandidataMismaFacturaDTO> candidatasMismaFactura) {
        this.candidatasMismaFactura = candidatasMismaFactura != null ? candidatasMismaFactura : new ArrayList<>();
    }

    public CandidataMismaFacturaDTO getCandidataRecomendada() {
        return candidataRecomendada;
    }

    public void setCandidataRecomendada(CandidataMismaFacturaDTO candidataRecomendada) {
        this.candidataRecomendada = candidataRecomendada;
    }

    public static class CandidataMismaFacturaDTO {
        private Integer idAmbLiquidado;
        private LocalDate fecha;
        private String codigo;
        private String descripcion;
        private String paciente;
        private String carnet;
        private String medico;
        private String efector;
        private BigDecimal totalFacturado;
        private BigDecimal totalNeto;
        private Boolean coincideImporte = false;
        private Boolean coincideMedico = false;
        private Boolean coincideCodigo = false;
        private Boolean pacienteDistinto = false;
        private Integer score = 0;

        public CandidataMismaFacturaDTO() {}

        public Integer getIdAmbLiquidado() { return idAmbLiquidado; }
        public void setIdAmbLiquidado(Integer idAmbLiquidado) { this.idAmbLiquidado = idAmbLiquidado; }

        public LocalDate getFecha() { return fecha; }
        public void setFecha(LocalDate fecha) { this.fecha = fecha; }

        public String getCodigo() { return codigo; }
        public void setCodigo(String codigo) { this.codigo = codigo; }

        public String getDescripcion() { return descripcion; }
        public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

        public String getPaciente() { return paciente; }
        public void setPaciente(String paciente) { this.paciente = paciente; }

        public String getCarnet() { return carnet; }
        public void setCarnet(String carnet) { this.carnet = carnet; }

        public String getMedico() { return medico; }
        public void setMedico(String medico) { this.medico = medico; }

        public String getEfector() { return efector; }
        public void setEfector(String efector) { this.efector = efector; }

        public BigDecimal getTotalFacturado() { return totalFacturado; }
        public void setTotalFacturado(BigDecimal totalFacturado) { this.totalFacturado = totalFacturado; }

        public BigDecimal getTotalNeto() { return totalNeto; }
        public void setTotalNeto(BigDecimal totalNeto) { this.totalNeto = totalNeto; }

        public Boolean getCoincideImporte() { return coincideImporte; }
        public void setCoincideImporte(Boolean coincideImporte) { this.coincideImporte = coincideImporte; }

        public Boolean getCoincideMedico() { return coincideMedico; }
        public void setCoincideMedico(Boolean coincideMedico) { this.coincideMedico = coincideMedico; }

        public Boolean getCoincideCodigo() { return coincideCodigo; }
        public void setCoincideCodigo(Boolean coincideCodigo) { this.coincideCodigo = coincideCodigo; }

        public Boolean getPacienteDistinto() { return pacienteDistinto; }
        public void setPacienteDistinto(Boolean pacienteDistinto) { this.pacienteDistinto = pacienteDistinto; }

        public Integer getScore() { return score; }
        public void setScore(Integer score) { this.score = score; }
    }
}
