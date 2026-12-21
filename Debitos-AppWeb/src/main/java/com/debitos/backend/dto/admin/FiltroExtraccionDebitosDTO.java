package com.debitos.backend.dto.admin;

import java.util.List;

public class FiltroExtraccionDebitosDTO {
    private boolean todosLosPeriodos;
    private String periodoDesde; // Formato YYYY-MM
    private String periodoHasta; // Formato YYYY-MM
    private List<String> codigosCobertura;
    private String tipoRegistro; // TODOS | AMBULATORIOS | INTERNADOS

    public FiltroExtraccionDebitosDTO() {
    }

    public boolean isTodosLosPeriodos() {
        return todosLosPeriodos;
    }

    public void setTodosLosPeriodos(boolean todosLosPeriodos) {
        this.todosLosPeriodos = todosLosPeriodos;
    }

    public String getPeriodoDesde() {
        return periodoDesde;
    }

    public void setPeriodoDesde(String periodoDesde) {
        this.periodoDesde = periodoDesde;
    }

    public String getPeriodoHasta() {
        return periodoHasta;
    }

    public void setPeriodoHasta(String periodoHasta) {
        this.periodoHasta = periodoHasta;
    }

    public List<String> getCodigosCobertura() {
        return codigosCobertura;
    }

    public void setCodigosCobertura(List<String> codigosCobertura) {
        this.codigosCobertura = codigosCobertura;
    }

    public String getTipoRegistro() {
        return tipoRegistro;
    }

    public void setTipoRegistro(String tipoRegistro) {
        this.tipoRegistro = tipoRegistro;
    }
}
