package com.debitos.backend.dto.admin;

import java.math.BigDecimal;

public class ResumenExtraccionDebitosDTO {
    private long totalRegistros;
    private long cantidadConNc;
    private long cantidadSinNc;
    private BigDecimal totalDebitado = BigDecimal.ZERO;
    private BigDecimal totalRefacturar = BigDecimal.ZERO;

    public ResumenExtraccionDebitosDTO() {
    }

    public ResumenExtraccionDebitosDTO(long totalRegistros, long cantidadConNc, long cantidadSinNc,
                                       BigDecimal totalDebitado, BigDecimal totalRefacturar) {
        this.totalRegistros = totalRegistros;
        this.cantidadConNc = cantidadConNc;
        this.cantidadSinNc = cantidadSinNc;
        this.totalDebitado = totalDebitado != null ? totalDebitado : BigDecimal.ZERO;
        this.totalRefacturar = totalRefacturar != null ? totalRefacturar : BigDecimal.ZERO;
    }

    public long getTotalRegistros() {
        return totalRegistros;
    }

    public void setTotalRegistros(long totalRegistros) {
        this.totalRegistros = totalRegistros;
    }

    public long getCantidadConNc() {
        return cantidadConNc;
    }

    public void setCantidadConNc(long cantidadConNc) {
        this.cantidadConNc = cantidadConNc;
    }

    public long getCantidadSinNc() {
        return cantidadSinNc;
    }

    public void setCantidadSinNc(long cantidadSinNc) {
        this.cantidadSinNc = cantidadSinNc;
    }

    public BigDecimal getTotalDebitado() {
        return totalDebitado;
    }

    public void setTotalDebitado(BigDecimal totalDebitado) {
        this.totalDebitado = totalDebitado != null ? totalDebitado : BigDecimal.ZERO;
    }

    public BigDecimal getTotalRefacturar() {
        return totalRefacturar;
    }

    public void setTotalRefacturar(BigDecimal totalRefacturar) {
        this.totalRefacturar = totalRefacturar != null ? totalRefacturar : BigDecimal.ZERO;
    }
}
