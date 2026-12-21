export interface DirectorioCobertura {
  codigo: string;
  nombre: string;
}

export interface DirectorioTotales {
  totalFacturado: number;
  cantidadFacturas: number;
  totalIncrementosNd: number;
  totalDebitosNc: number;
  totalRefacturacionNd: number;
  tasaRecupero: number;
  totalCobranzas: number;
  efectividadCobro: number;
  saldoPendienteReal: number;
  dsoPonderadoDias: number;

  cobranzaEfectiva?: number;
  perdidaAsumida?: number;
  deudaNeta?: number;
  cantidadComprobantes?: number;
}

export interface DirectorioComprobante {
  id: number;
  tipo: string;
  letra: string;
  ptovta: number;
  numero: number;
  fecha: string;
  montoNeto: number;
  montoIva: number;
  total: number;
  debitoAceptado: number;
  debitoNoAceptado: number;
  refacturado: number;
  origenTipo: 'DEB' | 'IVA' | 'REF' | 'COB' | string;
  nivel: number;
}

export interface DirectorioGrupoFactura {
  id: number;
  tipo: string;
  letra: string;
  ptovta: number;
  numero: number;
  fecha: string;
  periodo?: string;
  codigoCobertura: string;
  cobertura: string;
  asociadogrupo: number;
  totalFacturado: number;
  totalDebitadoAceptado: number;
  totalDebitadoNoAceptado: number;
  totalCobranza: number;
  cantidadRefacturaciones: number;
  idEstado: number;
  comprobantesDerivados: DirectorioComprobante[];
  expandido?: boolean;
}

export interface DirectorioMotivoDebito {
  motivo: string;
  categoria?: string;
  montoTotal: number;
  porcentaje: number;
  cantidadCasos: number;
  montoAceptado?: number;
  montoRefacturado?: number;
  porcentajeAceptados?: number;
  porcentajeRefacturados?: number;
  color?: string;
  _originalIndex?: number;
}

export interface DirectorioPrestacionDetalle {
  id: number;
  paciente: string;
  carnet: string;
  plan: string;
  efector: string;
  medico: string;
  fechaPrestacion: string;
  codigo: string;
  descripcion: string;
  tipoDoc: string;
  letraDoc: string;
  ptovtaDoc: number;
  numeroDoc: number;
  fechaDoc: string;
  motivoDebito: string;
  comentariosDebito: string;
  importeDebitado: number;
  debitoAceptado: boolean | null;
  operador?: string;

  // Bloque 1: notadecredito
  motivoRefactura?: string;
  importeRefactura?: number;
  prestacionEnglobante?: string;
  usuarioAuditor?: string;
  comentariosRefactura?: string;
  fechaRegistroDebito?: string;

  // Bloque 2: cabecera NC
  ncTipo?: string;
  ncLetra?: string;
  ncPtovta?: number;
  ncNumero?: number;
  ncFechaEmision?: string;
  ncPeriodo?: string;
  ncDebe?: number;
  ncHaber?: number;
  ncTipoRegistro?: string;
  ncCodigoCobertura?: string;
  ncCobertura?: string;

  // Bloque 3: amb_liquidado
  nroDoc?: number | string;
  hc?: string;
  cantidad?: number;
  coseguro?: number;
  reintegro?: number;
  impNoCubierto?: number;
  periodoPrestacion?: string;
  especialista?: number;
  ayudantes?: number;
  anestesista?: number;
  gastos?: number;
  iva?: number;
  total?: number;
  totalNeto?: number;
  nroInternacion?: number | string;
  fechaIngreso?: string;
  fechaEgreso?: string;
  opeRecepcion?: string;
  vo?: string;
  especialidad?: string;
  servEspe?: string;
  derivador?: string;
  grupo?: string;
  centrocosto?: string;
  tipoInternacion?: string;
  progUrg?: string;
  operadorLiquida?: string;

  // Bloque 4: cabecera Factura
  facturaTipo?: string;
  facturaLetra?: string;
  facturaPtovta?: number;
  facturaNumero?: number;
  facturaFechaEmision?: string;
  facturaPeriodo?: string;
  facturaDebe?: number;
  facturaHaber?: number;
}

/** Interfaces para gráficos financieros (Chart.js / ng2-charts) */
export interface PuntoGraficoDTO {
  etiqueta: string;
  valor: number;
}

export interface DatasetGraficoDTO {
  tituloDataset: string;
  puntos: PuntoGraficoDTO[];
}

/** Interfaces para la Cuenta Corriente a 3 Niveles */
export interface CcComprobanteDTO {
  id?: number;
  asociado?: number;
  asociadogrupo?: number;
  comprobanteAsociado?: string;
  nivel?: number;
  origenTipo?: string;
  tipo: string;
  comprobante: string;
  fecha: string;
  facturacionFc: number;
  incrementosNd: number;
  debitosNc: number;
  refacturacionNd: number;
  cobranzasRc: number;
  saldo: number;
  letra?: string;
  ptovta?: number;
  numero?: number;
  tienePrestaciones?: boolean;
  expanded?: boolean;
  hijos?: CcComprobanteDTO[];
  _originalIndex?: number;
}

export interface CcPeriodoDTO {
  periodo: string;
  facturacionFc: number;
  incrementosNd: number;
  debitosNc: number;
  refacturacionNd: number;
  cobranzasRc: number;
  saldo: number;
  comprobantes: CcComprobanteDTO[];
  expanded?: boolean;
  _originalIndex?: number;
}

export interface CcFinanciadorDTO {
  financiador: string;
  facturacionFc: number;
  incrementosNd: number;
  debitosNc: number;
  refacturacionNd: number;
  cobranzasRc: number;
  saldo: number;
  periodos: CcPeriodoDTO[];
  expanded?: boolean;
  _originalIndex?: number;
}

/** Interfaces para la Matriz Anual de Recaudación */
export interface MatrizRecaudacionFilaDTO {
  codigoFinanciador?: string;
  financiador: string;
  meses: number[];
  totalAnual: number;
  _originalIndex?: number;
}

export interface MatrizRecaudacionDTO {
  anioSeleccionado: number;
  aniosDisponibles: number[];
  filas: MatrizRecaudacionFilaDTO[];
  totalesMes: number[];
  granTotal: number;
}

/** Interfaces para el Módulo de Detalle y Trazabilidad (Árbol Encadenado) */
export interface EventoTrazabilidadDTO {
  tipo: string;
  comprobante: string;
  fecha: string;
  monto: number;
  descripcion: string;
  responsable: string;
}

export interface BuclePrestacionDTO {
  id?: number;
  codigo?: string;
  descripcion?: string;
  paciente?: string;
  carnet?: string;
  medico?: string;
  montoFacturadoOriginal: number;
  totalDebitado: number;
  cantidadDebitos?: number;
  cantidadRefacturaciones?: number;
  totalRefacturado?: number;
  historialEventos: EventoTrazabilidadDTO[];
  expanded?: boolean;
}

export interface CadenaTrazabilidadDTO {
  idPrestacion: string;
  descripcion: string;
  financiador: string;
  codigoCobertura?: string;
  fechaFactura?: string;
  medico: string;
  montoFacturadoOriginal: number;
  totalDebitado: number;
  tipoRegistro?: string;
  historialEventos: EventoTrazabilidadDTO[];
  prestaciones?: BuclePrestacionDTO[];
  expanded?: boolean;
  _originalIndex?: number;
}

/** Interfaces para el Reporte de Desempeño por Analistas de Débito (Tabla a 3 Niveles) */
export interface DesgloseFinanciadorDTO {
  financiador: string;
  casos: number;
  monto: number;
  montoDebitado?: number;
  aceptado?: number;
  refacturado?: number;
  diferencia?: number;
  distribucionAtencion?: string;
  porcentajeAmb?: number;
  porcentajeInt?: number;
  tasaRecupero?: number;
  _originalIndex?: number;
}

export interface DesgloseMotivoDTO {
  motivo: string;
  casos: number;
  montoDebitado: number;
  aceptado: number;
  refacturado: number;
  diferencia?: number;
  financiadores: DesgloseFinanciadorDTO[];
  distribucionAtencion?: string;
  porcentajeAmb?: number;
  porcentajeInt?: number;
  cantidadAmb?: number;
  cantidadInt?: number;
  expanded?: boolean;
  _originalIndex?: number;
}

export interface MetricaAnalistaDTO {
  analista: string;
  cantidadRegistros: number;
  cantidadFinanciadores?: number;
  debitosAceptados: number;
  debitosRefacturados: number;
  diferencia?: number;
  totalTramitado: number;
  ticketPromedio: number;
  tasaRecupero: number;
  motivos: DesgloseMotivoDTO[];
  distribucionAtencion?: string;
  porcentajeAmb?: number;
  porcentajeInt?: number;
  cantidadAmb?: number;
  cantidadInt?: number;
  expanded?: boolean;
  _originalIndex?: number;
}

export interface MetricaMedicoDTO {
  medico: string;
  cantidadRegistros: number;
  debitosAceptados: number;
  debitosRefacturados: number;
  diferencia?: number;
  totalTramitado: number;
  ticketPromedio: number;
  tasaRecupero: number;
  motivos: DesgloseMotivoDTO[];
  expanded?: boolean;
  _originalIndex?: number;
}

export interface MetricaOperadorDTO {
  operador: string;
  cantidadRegistros: number;
  debitosAceptados: number;
  debitosRefacturados: number;
  diferencia?: number;
  totalTramitado: number;
  ticketPromedio: number;
  tasaRecupero: number;
  motivos: DesgloseMotivoDTO[];
  expanded?: boolean;
  _originalIndex?: number;
}

export interface DesempenoGlobalDTO {
  analistas: MetricaAnalistaDTO[];
  medicos: MetricaMedicoDTO[];
  operadores: MetricaOperadorDTO[];
}

/** Resumen de Cartera y Balance Financiero por Financiador */
export interface BalanceFinanciadorDTO {
  financiador: string; // Formato "COD - Nombre"
  facturacionFc: number;
  incrementosNd: number;
  debitosNc: number;
  refacturadoNd: number;
  cobradoRc: number;
  saldoPendiente: number;
  _originalIndex?: number;
}

/** Punto para Gráfico Donut de Distribución de Cartera */
export interface PuntoDonutDTO {
  etiqueta: string; // "COD - Nombre"
  saldo: number;
}

/** Tiempos de Cobranza (KPIs y Desglose de Antigüedad de Deuda) */
export interface RangoAntiguedadDTO {
  rango: string;
  cantidadComprobantes: number;
  saldoEnMora: number;
  porcentajeCartera: number;
}

export interface TiemposCobranzaDTO {
  dsoGlobal: number;
  cobroRealPromedio: number;
  saldoTotalMora: number;
  detalles: RangoAntiguedadDTO[];
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  page: number;
  size: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

/** Recibo no imputado en Cuenta Corriente */
export interface ReciboSinImputarDTO {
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
  _originalIndex?: number;
}



/** Detalle de Prestación Facturada en Factura Madre */
export interface DirectorioPrestacionItem {
  id: number;
  tipoDoc: string;
  letraDoc: string;
  ptovtaDoc: number;
  numeroDoc: number;
  fechaPrestacion?: string;
  fechaDoc?: string;
  paciente: string;
  carnet: string;
  plan: string;
  codigoPrestacion: string;
  descripcionPrestacion: string;
  especialidad: string;
  cantidad: number;
  importeTotal: number;
  medico: string;
  cobertura: string;
  tipoRegistro: 'Ambulatorios' | 'Internados';
  _originalIndex?: number;
}

/** Respuesta Paginada con KPIs de Prestaciones Facturadas */
export interface DirectorioPrestacionesResponse {
  totalRegistros: number;
  totalMontoFacturado: number;
  cantidadMedicos: number;
  cantidadPacientes: number;
  paginaActual: number;
  totalPaginas: number;
  tamanioPagina: number;
  items: DirectorioPrestacionItem[];
}
