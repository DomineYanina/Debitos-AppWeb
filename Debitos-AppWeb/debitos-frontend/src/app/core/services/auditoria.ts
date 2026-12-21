import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, timeout } from 'rxjs';
import { Prestacion } from '../models/prestacion';
import { DocumentoAsociado } from '../models/documento-asociado';
import { CambioEstadoResponse } from '../models/cambio-estado-response';
import { environment } from '../../../environments/environment';

export interface PrestacionCatalogo {
  codigo: string;
  descripcion: string;
}

export interface DebitoConciliadoItem {
  idTemporal: string;
  idAmbLiquidado?: number;
  estado: 'MATCH_EXACTO' | 'MATCH_PRORRATEO' | 'AMBIGUO' | 'NO_ENCONTRADO';
  socio: string;
  paciente: string;
  fecha: string;
  codigo: string;
  descripcion?: string;
  descripcionArchivo?: string;
  medico?: string;
  facturado: number;
  facturadoArchivo?: number;
  debitado: number;
  motivoOriginal: string;
  motivoHomologado: string;
  motivoCodigoInvalido?: boolean;
  motivoErrorDetalle?: string;
  motivoRefacturaOriginal?: string;
  motivoRefacturaHomologado?: string;
  motivoRefacturaCodigoInvalido?: boolean;
  motivoRefacturaErrorDetalle?: string;
  comentarioRefactura?: string;
  importeRefactura?: number | null;
  comentarios?: string;
  prestacionEnglobante?: string;
  esManual?: boolean;
  seleccionado?: boolean;
  idCabeceraSugerida?: number;
  comprobanteSugerido?: string;
  idPrestacionSugerida?: number;
  candidatasMismaFactura?: CandidataMismaFactura[];
  candidataRecomendada?: CandidataMismaFactura;
  prorrateoItems?: ProrrateoItem[];
  motivoNoMatch?: string;
  bloqueadaYaTrabajada?: boolean;
  motivoBloqueoPrestacion?: string;
  plan?: string;
  cantidad?: number | null;
  filaOrigen?: number | null;
}

export interface ProrrateoItem {
  idAmbLiquidado: number;
  importeDebitado: number;
  importeFacturado: number;
  importeRefactura?: number | null;
  codigo: string;
  descripcion: string;
}

export interface CandidataFacturaActualItem {
  id: number;
  paciente: string;
  carnet: string;
  fecha: string;
  codigo: string;
  descripcion: string;
  medico: string;
  efector: string;
  totalNeto: number;
  total: number;
  coincideFecha: boolean;
  coincideCodigo: boolean;
  coincideMedico: boolean;
  coincideImporte: boolean;
  score: number;
  asignadaActual?: boolean;
  ocupadaOtroDebito?: boolean;
  tieneDebitoONcPrevio?: boolean;
}

export interface CandidataMismaFactura {
  idAmbLiquidado: number;
  fecha: string;
  codigo: string;
  descripcion: string;
  paciente?: string;
  carnet?: string;
  medico?: string;
  efector?: string;
  totalFacturado: number;
  totalNeto: number;
  coincideImporte: boolean;
  coincideMedico: boolean;
  coincideCodigo: boolean;
  pacienteDistinto?: boolean;
  score: number;
}

export interface ResumenConciliacionDebitos {
  nombreArchivo: string;
  codigoCobertura: string;
  nombreCobertura: string;
  facturaDetectada: string;
  totalFilasArchivo: number;
  cantidadSinDebitoOmitidas?: number;
  totalDebitadoArchivo: number;
  cantidadMatcheadas: number;
  montoMatcheado: number;
  cantidadPendientes: number;
  montoPendiente: number;
  cantidadCodigosDebitoInvalidos?: number;
  cantidadCodigosRefacturaInvalidos?: number;
  origenTabular?: boolean;
  columnasFaltantesArchivo?: string[];
  columnasFaltantesObligatorias?: string[];
  columnasFaltantesOpcionales?: string[];
  erroresFilas?: string[];
  avisosFilas?: string[];
  facturaArchivoDetectada?: string;
  facturaPtoVtaArchivo?: number | null;
  facturaNumeroArchivo?: number | null;
  codigoCoberturaArchivo?: string;
  nombreCoberturaArchivo?: string;
  comprobanteVerificadoEnArchivo?: boolean;
  discrepanciaComprobante?: boolean;
  discrepanciaCobertura?: boolean;
  mensajeDiscrepancia?: string;
  bloqueadoPorNcVinculada?: boolean;
  ncBloqueanteComprobante?: string;
  ncBloqueanteHaber?: number;
  mensajeBloqueo?: string;
  sha256Archivo?: string;
  sha256Contenido?: string;
  totalDeclaradoResumen?: number | null;
  sumaItemsExtraidos?: number;
  diferenciaTotalArchivo?: number | null;
  items: DebitoConciliadoItem[];
}

export interface HuellaArchivoPayload {
  sha256Archivo: string;
  sha256Contenido: string;
  nombreArchivo: string;
  totalDebitado: number;
  cantidadItems: number;
  idsPrestaciones: number[];
}

@Injectable({
  providedIn: 'root'
})
export class AuditoriaService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/auditoria`;

  buscarPrestaciones(filtros: any): Observable<Prestacion[]> {
    return this.http.get<Prestacion[]>(`${this.apiUrl}/buscar`, { params: filtros });
  }

  guardarParcialmente(payload: any, silencioso: boolean = false): Observable<any> {
    const options = silencioso
      ? { headers: new HttpHeaders({ 'X-Skip-Loading': 'true' }) }
      : {};
    return this.http.post<any>(`${this.apiUrl}/guardar-parcialmente`, payload, options).pipe(timeout(180000));
  }

  guardarNuevaNotaCredito(payload: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/nueva-nota-credito`, payload);
  }

  editarNcAjusteIva(payload: any) {
    return this.http.put(`${this.apiUrl}/editar-nc-ajuste-iva`, payload);
  }

  guardarNuevaNotaDebito(payload: any) {
    return this.http.post(`${this.apiUrl}/nueva-nota-debito`, payload);
  }

  guardarNuevaNotaDebitoAjusteIva(payload: any) {
    return this.http.post(`${this.apiUrl}/nueva-nota-debito-ajuste-iva`, payload);
  }

  // Regla 1: ahora devuelve un array (una FC puede tener múltiples NC)
  verificarTieneNC(letra: string, puntoVenta: string | number, numero: string | number): Observable<DocumentoAsociado[]> {
    return this.http.get<DocumentoAsociado[]>(`${this.apiUrl}/tiene-nc`, {
      params: { letra, puntoVenta: String(puntoVenta), numero: String(numero) }
    });
  }

  verificarTieneNcAjusteIva(tipo: string, letra: string, puntoVenta: string | number, numero: string | number): Observable<boolean> {
    return this.http.get<boolean>(`${this.apiUrl}/tiene-nc-ajuste-iva`, {
      params: { tipo, letra: String(letra).toUpperCase(), puntoVenta: String(puntoVenta), numero: String(numero) }
    });
  }

  // Regla 2: ahora devuelve un array (una NC hija de FC puede tener múltiples ND)
  verificarTieneND(letra: string, puntoVenta: string | number, numero: string | number): Observable<DocumentoAsociado[]> {
    return this.http.get<DocumentoAsociado[]>(`${this.apiUrl}/tiene-nd`, {
      params: { letra, puntoVenta: String(puntoVenta), numero: String(numero) }
    });
  }

  verificarTieneNCParaND(letra: string, puntoVenta: string | number, numero: string | number): Observable<DocumentoAsociado | null> {
    return this.http.get<DocumentoAsociado | null>(`${this.apiUrl}/tiene-nc-para-nd`, {
      params: { letra, puntoVenta: String(puntoVenta), numero: String(numero) }
    });
  }

  obtenerDocumentoAsociadoNC(letra: string, puntoVenta: string | number, numero: string | number): Observable<DocumentoAsociado | null> {
    return this.http.get<DocumentoAsociado | null>(`${this.apiUrl}/documento-asociado-nc`, {
      params: { letra, puntoVenta: String(puntoVenta), numero: String(numero) }
    });
  }

  obtenerFacturasAsociadasNC(letra: string, puntoVenta: string | number, numero: string | number): Observable<DocumentoAsociado[]> {
    return this.http.get<DocumentoAsociado[]>(`${this.apiUrl}/facturas-asociadas-nc`, {
      params: { letra, puntoVenta: String(puntoVenta), numero: String(numero) }
    });
  }

  obtenerCabecerasDisponibles(tipo: string, origen?: string, letra?: string, puntoVenta?: string | number, numero?: string | number): Observable<any[]> {
    const params: any = { tipo };
    if (origen) params.origen = origen;
    if (letra) params.letra = letra;
    if (puntoVenta != null && puntoVenta !== '') params.puntoVenta = String(puntoVenta);
    if (numero != null && numero !== '') params.numero = String(numero);
    return this.http.get<any[]>(`${this.apiUrl}/cabeceras-disponibles`, { params });
  }

  obtenerHistorialComprobantes(tipo: string, letra?: string, puntoVenta?: string | number, numero?: string | number): Observable<any[]> {
    const params: any = { tipo: tipo || 'FC', numero: String(numero) };
    if (letra) params.letra = String(letra).toUpperCase();
    if (puntoVenta != null && puntoVenta !== '') params.puntoVenta = String(puntoVenta);
    return this.http.get<any[]>(`${this.apiUrl}/historial-comprobantes`, { params });
  }

  registrarMetricaUsabilidad(payload: any) {
    return this.http.post(`${this.apiUrl}/telemetria/usabilidad`, payload);
  }

  registrarMetricasLote(payloads: any[]) {
    return this.http.post(`${this.apiUrl}/telemetria/usabilidad/lote`, payloads);
  }

  cambiarEstadoGrupo(idGrupo: number | string, nuevoEstado: number, forzarCierre: boolean = false): Observable<CambioEstadoResponse> {
    return this.http.put<CambioEstadoResponse>(`${this.apiUrl}/grupo/${idGrupo}/estado/${nuevoEstado}`, null, {
      params: { forzarCierre }
    });
  }

  obtenerConfiguracion(): Observable<{ permitirNcConjunta: boolean }> {
    return this.http.get<{ permitirNcConjunta: boolean }>(`${this.apiUrl}/configuracion`);
  }

  buscarPrestacionesCatalogo(filtro: string): Observable<PrestacionCatalogo[]> {
    return this.http.get<PrestacionCatalogo[]>(`${this.apiUrl}/prestaciones-catalogo`, {
      params: { filtro: (filtro || '').trim() }
    });
  }

  importarArchivoDebitos(file: File, idCabecera?: number): Observable<ResumenConciliacionDebitos> {
    const formData = new FormData();
    formData.append('archivo', file);
    if (idCabecera != null) {
      formData.append('idCabecera', String(idCabecera));
    }
    return this.http.post<ResumenConciliacionDebitos>(`${this.apiUrl}/importar-archivo-debitos`, formData);
  }

  descargarPlantilla(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/plantilla-debitos`, { responseType: 'blob' });
  }

  homologarMotivo(codigoCobertura: string, textoOriginal: string, motivoHomologado: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/homologar-motivo`, { codigoCobertura, textoOriginal, motivoHomologado });
  }

  homologarCodigo(payload: {
    codigoCobertura: string;
    codigoInterno: string;
    codigoInstitucion: string;
    descripcionInterna?: string;
    descripcionInstitucion?: string;
    especialidad?: string;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/homologar-codigo`, payload);
  }
}
