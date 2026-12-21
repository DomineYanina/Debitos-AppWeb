// src/app/core/constants/motivos.ts
var LISTA_MOTIVOS_DEBITO = [
  {
    categoria: "1. ADMINISTRATIVOS",
    motivos: [
      "Afiliado dado de baja",
      "Afiliado capitado",
      "Coseguro no cobrado/ No descontado",
      "D\xE9bito sin motivo",
      "Diferencia de coseguro",
      "Error de carga (c\xF3digos-inclusiones)",
      "Error en el c\xE1lculo de porcentaje de c\xF3digos m\xFAltiples",
      "Facturaci\xF3n duplicada",
      "Facturado a financiador incorrecto",
      "Falta de autorizaci\xF3n/Token",
      "Honorarios profesionales pagados en forma directa",
      "Iva mal facturado",
      "Prestaci\xF3n ambulatoria debitada por supuesta internaci\xF3n",
      "Prestaci\xF3n fuera de t\xE9rmino",
      "Prestaci\xF3n incluida en otra liquidaci\xF3n",
      "Prestaci\xF3n no realizada",
      "Supera tope"
    ]
  },
  {
    categoria: "2. M\xC9DICOS / AUDITOR\xCDA",
    motivos: [
      "Alta demorada",
      "Demora en Inter Consulta",
      "Demora en resoluci\xF3n quir\xFArgica",
      "Diagn\xF3stico ilegible",
      "Diagn\xF3stico no reconocido",
      "Diferencia de criterio m\xE9dico",
      "Falta de sello m\xE9dico",
      "Prestaci\xF3n no prescrita",
      "Prestaci\xF3n no reconocida(Prestacional/ Medicamento/ Material Descartable)",
      "Prestaci\xF3n no justificada",
      "Refactura con HC firmada",
      "Tratamiento Medico justificado en Auditoria"
    ]
  },
  {
    categoria: "3. CONTRACTUALES / NOMENCLADOR",
    motivos: [
      "D\xE9bito por normas operativas",
      "D\xE9bito 20% urgencia m\xF3dulos",
      "D\xE9bito 20% urgencia prestaciones",
      "D\xE9bito por diferencia en la inclusiones modulares",
      "D\xE9bito por normas contractuales (ejemplo veda+vcc)",
      "D\xE9bito seg\xFAn normas del nomenclador",
      "Diferencia de aranceles",
      "Prestaciones incluidas en otra",
      "Incluido en APB",
      "Diferencia de valor en medicamentos/descartables",
      "Prestaci\xF3n no homologada",
      "Prestaci\xF3n sin convenio",
      "Prestaci\xF3n brindada previa a la Internaci\xF3n",
      "Prestaci\xF3n facturada seg\xFAn m\xF3dulos vigentes",
      "Prestaci\xF3n facturada seg\xFAn presupuesto acordado",
      "Prestaci\xF3n homologada",
      "Prestaci\xF3n no incluida seg\xFAn norma del Nomenclador Nacional",
      "Recargo por urgencia seg\xFAn norma del Nomenclador Nacional",
      "Se adjunta norma del Nomenclador Nacional"
    ]
  },
  {
    categoria: "4. OPERATIVOS Y DOCUMENTALES (administrativo)",
    motivos: [
      "Conteo de medicaci\xF3n err\xF3neo hojas de enfermer\xEDa no identificadas con fecha",
      "D\xE9bito por falta de historia cl\xEDnica",
      "D\xE9bito por historias cl\xEDnicas de distintos pacientes en la misma internaci\xF3n",
      "Documentaci\xF3n adulterada",
      "Exceso de facturaci\xF3n en medicamentos y descartables",
      "Falta de documentaci\xF3n avalatoria",
      "Falta de troqueles-stickers de medicaci\xF3n o materiales",
      "Falta firma paciente",
      "Falta firma profesional",
      "Falta informe",
      "Historia cl\xEDnica incompleta",
      "Material/ Medicamentos provistos por O.S.",
      "Material no utilizado",
      "Medicaci\xF3n no suministrada",
      "Orden sin diagn\xF3stico"
    ]
  },
  {
    categoria: "5. AJUSTES Y GESTI\xD3N COMERCIAL",
    motivos: [
      "D\xE9bitos varios, informados fuera de t\xE9rmino por Tesorer\xEDa, emisi\xF3n de NC a efectos del cobro de la factura",
      "El costo de los impuestos en el proceso de la refactura superan el importe posible de cobro de la misma",
      "Prestaci\xF3n/Presupuesto facturado con nota rechazados",
      "Rechazo de refactura por mantener motivos de d\xE9bitos originales"
    ]
  },
  {
    categoria: "6. OTROS / SIN CLASIFICAR",
    motivos: ["Borrar", "No aplica"]
  }
];
var LISTA_MOTIVOS_REFACTURA = [
  {
    categoria: "1. ADMINISTRATIVOS",
    motivos: [
      "Afiliado activo",
      "Ajuste de coseguro mal debitado",
      "Facturado en tiempo y forma",
      "Informaci\xF3n filiatoria completa y vigente",
      "Refacturaci\xF3n con Iva correspondiente a la afiliaci\xF3n"
    ]
  },
  {
    categoria: "2. M\xC9DICOS / AUDITOR\xCDA",
    motivos: [
      "Ajuste por demora en alta medica por pedido de derivaci\xF3n",
      "Aclaraci\xF3n de diagn\xF3stico ilegible (adjunto HC)",
      "Descripci\xF3n aclaratoria de procedimiento realizado",
      "Justificaci\xF3n M\xE9dica",
      "Medico externo sin HC en Sanatorio",
      "Normas Medico Sanatoriales",
      "Norma para tratamiento de infecciones",
      "Normas post operatorias/antibioticoterapia",
      "Prestaci\xF3n de urgencia sin consentimiento",
      "Procedimiento quir\xFArgico ampliado",
      "Refactura con HC firmada",
      "Tratamiento Medico justificado en Auditoria"
    ]
  },
  {
    categoria: "3. CONTRACTUALES / NOMENCLADOR",
    motivos: [
      "APB aranceles vigentes -Colegio Bioqu\xEDmico-",
      "Ajuste de valores por acuerdo de presupuesto  post facturaci\xF3n",
      "Aplicaci\xF3n de normas acordadas seg\xFAn convenio vigentes",
      "Aranceles facturados seg\xFAn convenio vigente",
      "Contraste facturado a valores vigentes.",
      "Discrepancia en alcance de la cobertura de pensiones",
      "Exclusiones no detalladas expl\xEDcitamente",
      "Materiales Radioactivos facturados seg\xFAn valores CEDIM",
      "Medicaci\xF3n, descartable, materiales facturados seg\xFAn convenio vigente",
      "No corresponde ajuste de valores medicaci\xF3n /materiales",
      "No corresponde aplicaci\xF3n de Normas unilateralmente",
      "Obligaci\xF3n de cobertura avalada por Ley",
      "Prestaci\xF3n brindada previa a la Internaci\xF3n",
      "Prestaci\xF3n facturada seg\xFAn m\xF3dulos vigentes",
      "Prestaci\xF3n facturada seg\xFAn presupuesto acordado",
      "Prestaci\xF3n homologada",
      "Prestaci\xF3n no incluida seg\xFAn norma del Nomenclador Nacional",
      "Recargo por urgencia seg\xFAn norma del Nomenclador Nacional",
      "Se adjunta norma del Nomenclador Nacional"
    ]
  },
  {
    categoria: "4. OPERATIVOS Y DOCUMENTALES (administrativo)",
    motivos: [
      "Autorizaci\xF3n no respondida por el financiador",
      "Autorizaci\xF3n recibida post cierre de facturaci\xF3n",
      "Autorizaci\xF3n vigente al momento de la facturaci\xF3n",
      "Correcci\xF3n de error en S. Operativo",
      "Documentaci\xF3n completa enviada al Financiador",
      "Incompatibilidad de normas aplicadas para la aplicaci\xF3n del d\xE9bito",
      "Orden con diagn\xF3stico, se adjunta HC como ampliaci\xF3n diag.",
      "Prestaci\xF3n justificada en HC",
      "Se adjunta troquel/stiker",
      "Refacturaci\xF3n de medicaci\xF3n seg\xFAn consumo correcto",
      "Refacturaci\xF3n en \xE1mbito de realizaci\xF3n correcto",
      "Refacturaci\xF3n por correcci\xF3n de los m\xF3dulos liquidados",
      "Se adjunta documentaci\xF3n omitida en facturaci\xF3n original"
    ]
  },
  {
    categoria: "5. AJUSTES Y GESTI\xD3N COMERCIAL",
    motivos: [
      "Acuerdo de bonificaci\xF3n de medicaci\xF3n administrada",
      "Acuerdo de bonificaci\xF3n en prestaci\xF3n brindada",
      "Excepciones refacturas acordadas"
    ]
  },
  {
    categoria: "6. OTROS / SIN CLASIFICAR",
    motivos: [
      "Borrar",
      "D\xE9bito err\xF3neamente aplicado",
      "No aplica"
    ]
  }
];
function normalizarTextoMotivo(txt) {
  if (!txt)
    return "";
  return txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();
}
function obtenerCategoriaDeMotivo(motivo) {
  if (!motivo)
    return "6. OTROS / SIN CLASIFICAR";
  const norm = normalizarTextoMotivo(motivo);
  if (!norm || norm === "borrar" || norm === "no aplica" || norm === "sin motivo" || norm === "sin motivo especificado") {
    return "6. OTROS / SIN CLASIFICAR";
  }
  for (const catObj of LISTA_MOTIVOS_DEBITO) {
    for (const m of catObj.motivos) {
      if (norm === normalizarTextoMotivo(m)) {
        return catObj.categoria;
      }
    }
  }
  for (const catObj of LISTA_MOTIVOS_DEBITO) {
    for (const m of catObj.motivos) {
      const normCat = normalizarTextoMotivo(m);
      if (normCat.length >= 6 && (norm.includes(normCat) || normCat.includes(norm))) {
        return catObj.categoria;
      }
    }
  }
  if (norm.includes("criterio medico") || norm.includes("inter consulta") || norm.includes("resolucion quirurgica") || norm.includes("alta demorada") || norm.includes("prestacion no justificada") || norm.includes("no reconoce prestacion") || norm.includes("reconoce prestacion") || norm.includes("diagnostico") || norm.includes("sello medico") || norm.includes("hc firmada")) {
    return "2. M\xC9DICOS / AUDITOR\xCDA";
  }
  if (norm.includes("arancel") || norm.includes("nomenclador") || norm.includes("normas operativas") || norm.includes("normas contractuales") || norm.includes("medicamentos descartables") || norm.includes("medicamentos/descartables") || norm.includes("incluida en otra") || norm.includes("inclusiones modulares") || norm.includes("apb") || norm.includes("convenio") || norm.includes("homologada") || norm.includes("presupuesto acordado")) {
    return "3. CONTRACTUALES / NOMENCLADOR";
  }
  if (norm.includes("firma paciente") || norm.includes("firma profesional") || norm.includes("historia clinica") || norm.includes("historia/informe") || norm.includes("documentacion avalatoria") || norm.includes("documentacion") || norm.includes("exceso de facturacion") || norm.includes("troquel") || norm.includes("hojas de enfermeria") || norm.includes("no suministrada") || norm.includes("no utilizado")) {
    return "4. OPERATIVOS Y DOCUMENTALES (administrativo)";
  }
  if (norm.includes("impuesto") || norm.includes("departamento comercial") || norm.includes("gestion comercial") || norm.includes("rechazo de refactura") || norm.includes("tesoreria")) {
    return "5. AJUSTES Y GESTI\xD3N COMERCIAL";
  }
  if (norm.includes("autorizacion") || norm.includes("token") || norm.includes("duplicada") || norm.includes("error de carga") || norm.includes("codigos multiples") || norm.includes("coseguro") || norm.includes("iva") || norm.includes("afiliado") || norm.includes("fuera de termino") || norm.includes("capitado") || norm.includes("honorarios")) {
    return "1. ADMINISTRATIVOS";
  }
  return "6. OTROS / SIN CLASIFICAR";
}

export {
  LISTA_MOTIVOS_DEBITO,
  LISTA_MOTIVOS_REFACTURA,
  normalizarTextoMotivo,
  obtenerCategoriaDeMotivo
};
//# sourceMappingURL=chunk-TSGOGKXO.js.map
