export interface EstadoSincronizacion {
  conexionOk: boolean;
  mensajeConexion: string;
  anio: number;
  totalGestion: number;
  pendientes: number;
  ultimaSincronizacion?: string;
  ultimoUsuario?: string;
  ultimosInsertados?: number;
  totalOrigenBdd: number;
  totalOrigenApp: number;
  comprobantesSinAsociar: number;
}

export interface ResumenSincronizacion {
  exito: boolean;
  mensaje: string;
  anioProcesado: number;
  totalLeidosGestion: number;
  nuevosInsertados: number;
  existentesOmitidos: number;
  asociadosActualizados: number;
  huerfanosReconciliados?: number;
  duracionMs: number;
  fechaHora: string;
}

export interface ComprobanteCandidato {
  tipo: string;
  letra: string;
  ptovta: number;
  numero: number;
  comprobante: string;
  fecha: string;
  periodo: string;
  debe: number;
  haber: number;
  codigoCobertura?: string;
  cobertura?: string;
  comprobanteAsociado?: string;
  asociadogrupo?: number;
  idAsignacion?: number;
}

export interface PrevisualizacionSincronizacion {
  anio: number;
  totalPendientes: number;
  desglosePorTipo: Record<string, number>;
  totalDebe: number;
  totalHaber: number;
  comprobantes: ComprobanteCandidato[];
}

export interface ComprobanteSinAsociar {
  id: number;
  tipo: string;
  letra: string;
  ptovta: number;
  numero: number;
  comprobante: string;
  fecha?: string;
  periodo?: string;
  debe: number;
  haber: number;
  importe: number;
  codigoCobertura?: string;
  cobertura?: string;
  origen?: string;
  comprobanteAsociado?: string;
  asociadogrupo?: number;
}

export interface EstadoSincronizacionPrestaciones {
  conexionOk: boolean;
  mensajeConexion: string;
  anio: number;
  totalGestion: number;
  totalGestionAmbulatorios: number;
  totalGestionInternados: number;
  totalDebitos: number;
  pendientes: number;
  vinculadasCabecera: number;
  huerfanasCabecera: number;
  totalVinculadas?: number;
  totalHuerfanas?: number;
  pendientesAmbulatorios?: number;
  pendientesInternados?: number;
  ultimaSincronizacion?: string;
  ultimoUsuario?: string;
  ultimasInsertadas?: number;
  alertasBloqueadasRecientes?: number;
  ultimaModificacionFecha?: string;
  ultimasPrestacionesActualizadas?: number;
}

export interface PrestacionCandidata {
  idregistro: number;
  tiporegistro: string;
  fecha?: string;
  paciente?: string;
  carnet?: string;
  codigo?: string;
  descripcion?: string;
  cantidad?: number;
  medico?: string;
  efector?: string;
  codigoCobertura?: string;
  plan?: string;
  totalNeto: number;
  iva: number;
  total: number;
  facturaComprobante?: string;
  idcabecera?: number;
  facturaExisteEnDebitos: boolean;
  vinculadaConCabecera?: boolean;
  esReimputacionOtraFactura?: boolean;
}

export interface PrevisualizacionPrestaciones {
  anio: number;
  totalPendientes: number;
  totalAmbulatorios: number;
  totalInternados: number;
  conFacturaEnCabecera: number;
  sinFacturaEnCabecera: number;
  totalReimputaciones?: number;
  sumaTotalNeto: number;
  sumaIva: number;
  sumaTotal: number;
  prestaciones: PrestacionCandidata[];
  pendientesAmbulatorios?: number;
  pendientesInternados?: number;
  totalNetoPendiente?: number;
  totalPendiente?: number;
}

export interface ResumenSincronizacionPrestaciones {
  exito: boolean;
  mensaje: string;
  anioProcesado: number;
  totalLeidosGestion: number;
  nuevasInsertadas: number;
  existentesOmitidas: number;
  vinculadasCabecera: number;
  huerfanasSinCabecera: number;
  huerfanasPreviasReconciliadas: number;
  importadasRevinculadas?: number;
  manualesCoincidentesDetectadas?: number;
  prestacionesActualizadas?: number;
  camposActualizados?: number;
  prestacionesBloqueadasNcNd?: number;
  idModificacion?: number;
  duracionMs: number;
  fechaHora: string;
}

export interface ModificacionDetalle {
  id?: number;
  idModificacion?: number;
  idPrestacion?: number;
  idregistro?: number;
  codigo?: string;
  descripcion?: string;
  paciente?: string;
  fechaPrestacion?: string;
  comprobante?: string;
  tipoModificacion: string;
  valorPrevio?: string;
  valorNuevo?: string;
  estado: 'APLICADA' | 'APLICADA_CON_NC_ND' | 'BLOQUEADA_NC_ND' | 'ACTUALIZABLE' | 'ACTUALIZABLE_CON_NC_ND' | string;
}

export interface ModificacionLote {
  id: number;
  fechaHora?: string;
  origen: string;
  usuario?: string;
  idCabecera?: number;
  comprobante?: string;
  anioProcesado?: number;
  cantidadPrestaciones: number;
  cantidadCambios: number;
  cantidadBloqueadas: number;
  observaciones?: string;
}

export interface ResumenRefrescoPrestaciones {
  exito: boolean;
  mensaje: string;
  dryRun: boolean;
  origen?: string;
  anioProcesado?: number;
  mesProcesado?: number;
  idCabecera?: number;
  comprobante?: string;
  idModificacion?: number;
  facturasEvaluadas: number;
  prestacionesEvaluadas: number;
  prestacionesActualizadas: number;
  prestacionesConNcNdActualizadas?: number;
  camposActualizados: number;
  prestacionesBloqueadasNcNd: number;
  totalDetallesDetectados?: number;
  detallesTruncados?: boolean;
  alertasNuevasRegistradas: number;
  huerfanasReconciliadas: number;
  totalAntes: number;
  totalDespues: number;
  duracionMs: number;
  fechaHora: string;
  detalles: ModificacionDetalle[];
}

export interface EstadoEquivalenciasCodigo {
  totalActivas: number;
  totalGestion: number;
  totalManual: number;
  coberturasCubiertas: number;
  ultimaSincronizacionGestion?: string;
}

export interface EquivalenciaCodigoPrestacion {
  id: number;
  codigoCobertura: string;
  codigoInterno: string;
  codigoInstitucion: string;
  idespe?: number;
  especialidad?: string;
  descripcionInterna?: string;
  descripcionInstitucion?: string;
  origen: 'GESTION' | 'MANUAL' | string;
  activo: boolean;
  usuario?: string;
  fechaActualizacion?: string;
}

export interface EquivalenciaCodigoRequest {
  codigoCobertura: string;
  codigoInterno: string;
  codigoInstitucion: string;
  idespe?: number;
  especialidad?: string;
  descripcionInterna?: string;
  descripcionInstitucion?: string;
}

export interface ResumenSincronizacionEquivalencias {
  exito: boolean;
  totalLeidasGestion: number;
  totalSincronizadasGestion: number;
  totalManualesPreservadas: number;
  coberturasProcesadas: number;
  duracionMs: number;
  mensaje: string;
}

// =========================================================================
// MODELOS DE EXTRACCIÓN DE REPORTES — DÉBITOS TRABAJADOS (ADMIN)
// =========================================================================

export interface CoberturaOpcionAdmin {
  codigo: string;
  nombre: string;
  cantidadRegistros: number;
}

export interface FiltrosDisponiblesDebitos {
  periodoMin: string | null; // YYYY-MM
  periodoMax: string | null; // YYYY-MM
  coberturas: CoberturaOpcionAdmin[];
}

export interface FiltroExtraccionDebitos {
  todosLosPeriodos: boolean;
  periodoDesde?: string | null; // YYYY-MM
  periodoHasta?: string | null; // YYYY-MM
  codigosCobertura: string[];
  tipoRegistro: 'TODOS' | 'AMBULATORIOS' | 'INTERNADOS';
}

export interface ResumenExtraccionDebitos {
  totalRegistros: number;
  cantidadConNc: number;
  cantidadSinNc: number;
  totalDebitado: number;
  totalRefacturar: number;
}




