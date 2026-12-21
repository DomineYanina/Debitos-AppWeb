package com.debitos.backend.service.importacion;

import com.debitos.backend.service.importacion.base.AbstractDebitoParser;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Definición de las 13 columnas de la plantilla unificada de débitos (Excel/CSV), en orden.
 * El parser mapea por nombre normalizado (sin tildes, mayúsculas ni signos), por lo que el orden en el archivo no importa.
 */
public enum PlantillaUnificadaColumnas {
    CARNET("Carnet", true, "carnet", "nrocarnet", "socio", "afiliado", "nroafiliado"),
    PACIENTE("Paciente", true, "paciente", "beneficiario", "nombre", "apellidoynombre"),
    PLAN("Plan", true, "plan"),
    FECHA("Fecha", true, "fecha", "fechaprestacion"),
    CODIGO("Código", true, "codigo", "cod", "codigoprestacion", "codprestacion"),
    DESCRIPCION("Descripción", true, "descripcion", "descripcionprestacion", "prestacion"),
    CANTIDAD("Cant.", true, "cant", "cantidad"),
    MOTIVO_DEBITO("MOTIVO DEBITO", true, "motivodebito", "motivodedebito", "motivodebitos", "motivodedebitos"),
    COMENTARIO_DEBITO("COMENTARIO DEBITO", false, "comentariodebito", "comentariosdebito",
            "comentariodedebito", "comentariosdedebito"),
    IMP_DEBITADO("Imp. Debitado", true, "impdebitado", "importedebitado", "importedebito", "impdebito"),
    IMP_REFACTURA("Imp. Refactura", false, "imprefactura", "importerefactura", "importederefactura"),
    MOTIVO_REFACTURA("MOTIVO REFACTURA", false, "motivorefactura", "motivoderefactura"),
    COMENTARIOS_REFACTURA("Comentarios Refactura", false, "comentariosrefactura", "comentariorefactura",
            "comentariosderefactura", "comentarioderefactura");

    private final String titulo;
    private final boolean obligatoria;
    private final List<String> alias;

    PlantillaUnificadaColumnas(String titulo, boolean obligatoria, String... alias) {
        this.titulo = titulo;
        this.obligatoria = obligatoria;
        this.alias = Arrays.asList(alias);
    }

    public String getTitulo() {
        return titulo;
    }

    public boolean isObligatoria() {
        return obligatoria;
    }

    /** Devuelve la columna cuyo encabezado (normalizado) coincide con el texto dado, o null. */
    public static PlantillaUnificadaColumnas desdeEncabezado(String encabezado) {
        String clave = AbstractDebitoParser.normalizarClaveEncabezado(encabezado);
        if (clave.isEmpty()) return null;
        for (PlantillaUnificadaColumnas c : values()) {
            if (c.alias.contains(clave)) return c;
        }
        return null;
    }

    public static List<String> titulos() {
        List<String> out = new ArrayList<>();
        for (PlantillaUnificadaColumnas c : values()) out.add(c.titulo);
        return out;
    }
}
