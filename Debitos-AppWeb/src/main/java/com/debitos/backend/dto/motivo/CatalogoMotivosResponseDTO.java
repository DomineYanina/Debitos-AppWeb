package com.debitos.backend.dto.motivo;

import java.util.ArrayList;
import java.util.List;

public class CatalogoMotivosResponseDTO {
    private List<CatalogoMotivoGrupoDTO> debito = new ArrayList<>();
    private List<CatalogoMotivoGrupoDTO> refactura = new ArrayList<>();

    public CatalogoMotivosResponseDTO() {}

    public CatalogoMotivosResponseDTO(List<CatalogoMotivoGrupoDTO> debito, List<CatalogoMotivoGrupoDTO> refactura) {
        this.debito = debito != null ? debito : new ArrayList<>();
        this.refactura = refactura != null ? refactura : new ArrayList<>();
    }

    public List<CatalogoMotivoGrupoDTO> getDebito() {
        return debito;
    }

    public void setDebito(List<CatalogoMotivoGrupoDTO> debito) {
        this.debito = debito != null ? debito : new ArrayList<>();
    }

    public List<CatalogoMotivoGrupoDTO> getRefactura() {
        return refactura;
    }

    public void setRefactura(List<CatalogoMotivoGrupoDTO> refactura) {
        this.refactura = refactura != null ? refactura : new ArrayList<>();
    }
}
