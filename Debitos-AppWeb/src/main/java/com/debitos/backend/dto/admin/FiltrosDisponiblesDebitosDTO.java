package com.debitos.backend.dto.admin;

import java.util.ArrayList;
import java.util.List;

public class FiltrosDisponiblesDebitosDTO {
    private String periodoMin; // YYYY-MM
    private String periodoMax; // YYYY-MM
    private List<CoberturaOpcionAdminDTO> coberturas = new ArrayList<>();

    public FiltrosDisponiblesDebitosDTO() {
    }

    public FiltrosDisponiblesDebitosDTO(String periodoMin, String periodoMax, List<CoberturaOpcionAdminDTO> coberturas) {
        this.periodoMin = periodoMin;
        this.periodoMax = periodoMax;
        this.coberturas = coberturas != null ? coberturas : new ArrayList<>();
    }

    public String getPeriodoMin() {
        return periodoMin;
    }

    public void setPeriodoMin(String periodoMin) {
        this.periodoMin = periodoMin;
    }

    public String getPeriodoMax() {
        return periodoMax;
    }

    public void setPeriodoMax(String periodoMax) {
        this.periodoMax = periodoMax;
    }

    public List<CoberturaOpcionAdminDTO> getCoberturas() {
        return coberturas;
    }

    public void setCoberturas(List<CoberturaOpcionAdminDTO> coberturas) {
        this.coberturas = coberturas != null ? coberturas : new ArrayList<>();
    }
}
