import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EstadoSincronizacion,
  PrevisualizacionSincronizacion,
  ComprobanteCandidato,
  ResumenSincronizacion,
  ComprobanteSinAsociar,
  EstadoSincronizacionPrestaciones,
  PrevisualizacionPrestaciones,
  ResumenSincronizacionPrestaciones,
  ResumenRefrescoPrestaciones,
  ModificacionLote,
  ModificacionDetalle,
  EstadoEquivalenciasCodigo,
  EquivalenciaCodigoPrestacion,
  EquivalenciaCodigoRequest,
  ResumenSincronizacionEquivalencias,
  FiltrosDisponiblesDebitos,
  FiltroExtraccionDebitos,
  ResumenExtraccionDebitos
} from '../models/admin.model';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/admin/sincronizacion`;
  private apiPrestacionesUrl = `${environment.apiUrl}/api/admin/prestaciones`;
  private apiEquivalenciasUrl = `${environment.apiUrl}/api/admin/equivalencias-codigos`;
  private apiReportesUrl = `${environment.apiUrl}/api/admin/reportes`;

  /**
   * Obtiene el estado actual de sincronización, salud de conexión a Gestión y métricas operativas.
   */
  obtenerEstado(anio?: number): Observable<EstadoSincronizacion> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    return this.http.get<EstadoSincronizacion>(`${this.apiUrl}/estado`, { params });
  }

  /**
   * Obtiene la previsualización de los comprobantes pendientes de sincronizar con métricas.
   */
  previsualizar(anio?: number, limite?: number, tipo?: string): Observable<PrevisualizacionSincronizacion> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    if (limite) {
      params = params.set('limite', limite.toString());
    }
    if (tipo && tipo !== 'TODOS') {
      params = params.set('tipo', tipo.trim());
    }
    return this.http.get<PrevisualizacionSincronizacion>(`${this.apiUrl}/previsualizar`, { params });
  }

  /**
   * Obtiene la lista completa de comprobantes candidatos a importar (sin límite de muestreo),
   * para su exportación íntegra a archivo Excel.
   */
  obtenerCandidatosAExportar(anio?: number, tipo?: string): Observable<ComprobanteCandidato[]> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    if (tipo && tipo !== 'TODOS') {
      params = params.set('tipo', tipo.trim());
    }
    return this.http.get<ComprobanteCandidato[]>(`${this.apiUrl}/candidatos-exportar`, { params });
  }

  /**
   * Obtiene la lista completa de comprobantes sin comprobante padre asociado.
   */
  obtenerComprobantesSinAsociar(tipo?: string): Observable<ComprobanteSinAsociar[]> {
    let params = new HttpParams();
    if (tipo && tipo !== 'TODOS') {
      params = params.set('tipo', tipo.trim());
    }
    return this.http.get<ComprobanteSinAsociar[]>(`${this.apiUrl}/sin-asociar`, { params });
  }

  /**
   * Ejecuta el proceso de sincronización para el año especificado (o el actual por defecto).
   */
  ejecutarSincronizacion(anio?: number): Observable<ResumenSincronizacion> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    return this.http.post<ResumenSincronizacion>(`${this.apiUrl}/ejecutar`, {}, { params });
  }

  /**
   * Obtiene el estado y métricas de sincronización de prestaciones (amb_liquidado).
   */
  obtenerEstadoPrestaciones(anio?: number): Observable<EstadoSincronizacionPrestaciones> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    return this.http.get<EstadoSincronizacionPrestaciones>(`${this.apiPrestacionesUrl}/estado`, { params });
  }

  /**
   * Previsualiza prestaciones candidatas a migrar a amb_liquidado.
   */
  previsualizarPrestaciones(anio?: number, limite?: number, tipo?: string, soloReimputaciones: boolean = false): Observable<PrevisualizacionPrestaciones> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    if (limite) {
      params = params.set('limite', limite.toString());
    }
    if (tipo && tipo !== 'TODOS') {
      params = params.set('tipo', tipo.trim());
    }
    if (soloReimputaciones) {
      params = params.set('soloReimputaciones', 'true');
    }
    return this.http.get<PrevisualizacionPrestaciones>(`${this.apiPrestacionesUrl}/previsualizar`, { params });
  }

  /**
   * Ejecuta la sincronización completa de prestaciones a amb_liquidado para el año.
   */
  sincronizarPrestaciones(anio?: number): Observable<ResumenSincronizacionPrestaciones> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    return this.http.post<ResumenSincronizacionPrestaciones>(`${this.apiPrestacionesUrl}/sincronizar`, {}, { params });
  }

  /**
   * Reconcilia prestaciones huérfanas en amb_liquidado vinculándolas a cabecera.
   */
  reconciliarPrestacionesCabecera(anio?: number): Observable<any> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    return this.http.post<any>(`${this.apiPrestacionesUrl}/reconciliar-cabecera`, {}, { params });
  }

  /**
   * Simula (dryRun=true) o aplica (dryRun=false) la detección y actualización de cambios desde Gestión
   * para el año indicado (y opcionalmente un mes específico).
   */
  refrescarCambiosPrestaciones(
    anio?: number,
    dryRun: boolean = true,
    mes?: number | null
  ): Observable<ResumenRefrescoPrestaciones> {
    let params = new HttpParams().set('dryRun', dryRun ? 'true' : 'false');
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    if (mes && mes >= 1 && mes <= 12) {
      params = params.set('mes', mes.toString());
    }
    return this.http.post<ResumenRefrescoPrestaciones>(`${this.apiPrestacionesUrl}/refrescar-cambios`, {}, { params });
  }

  /**
   * Simula (dryRun=true) o aplica (dryRun=false) el refresco de prestaciones desde Gestión para una factura puntual.
   */
  refrescarFacturaDesdeGestion(idCabecera: number, dryRun: boolean = false): Observable<ResumenRefrescoPrestaciones> {
    const params = new HttpParams().set('dryRun', dryRun ? 'true' : 'false');
    return this.http.post<ResumenRefrescoPrestaciones>(`${this.apiPrestacionesUrl}/refrescar-factura/${idCabecera}`, {}, { params });
  }

  /**
   * Obtiene el historial de ejecuciones de modificación sobre amb_liquidado.
   */
  obtenerHistorialModificaciones(filtros?: {
    fechaDesde?: string;
    fechaHasta?: string;
    origen?: string;
    idCabecera?: number | null;
    soloConAlertas?: boolean;
    limite?: number;
  }): Observable<ModificacionLote[]> {
    let params = new HttpParams();
    if (filtros?.fechaDesde) {
      params = params.set('fechaDesde', filtros.fechaDesde);
    }
    if (filtros?.fechaHasta) {
      params = params.set('fechaHasta', filtros.fechaHasta);
    }
    if (filtros?.origen && filtros.origen !== 'TODOS') {
      params = params.set('origen', filtros.origen);
    }
    if (filtros?.idCabecera && filtros.idCabecera > 0) {
      params = params.set('idCabecera', filtros.idCabecera.toString());
    }
    if (filtros?.soloConAlertas) {
      params = params.set('soloConAlertas', 'true');
    }
    if (filtros?.limite) {
      params = params.set('limite', filtros.limite.toString());
    }
    return this.http.get<ModificacionLote[]>(`${this.apiPrestacionesUrl}/modificaciones`, { params });
  }

  /**
   * Obtiene el detalle campo por campo de una corrida de modificaciones.
   */
  obtenerDetalleModificacion(
    idModificacion: number,
    estado?: string,
    tipoModificacion?: string,
    idCabecera?: number | null
  ): Observable<ModificacionDetalle[]> {
    let params = new HttpParams();
    if (estado && estado !== 'TODOS') {
      params = params.set('estado', estado);
    }
    if (tipoModificacion && tipoModificacion !== 'TODOS') {
      params = params.set('tipoModificacion', tipoModificacion);
    }
    if (idCabecera && idCabecera > 0) {
      params = params.set('idCabecera', idCabecera.toString());
    }
    return this.http.get<ModificacionDetalle[]>(`${this.apiPrestacionesUrl}/modificaciones/${idModificacion}`, { params });
  }

  /**
   * Sanea únicamente campos monetarios de prestaciones de Internados en $0 desde Gestión,
   * preservando códigos internos de la clínica y excluyendo filas con NC/ND.
   */
  refrescarImportesInternadosCero(anio?: number): Observable<ResumenRefrescoPrestaciones> {
    let params = new HttpParams();
    if (anio) {
      params = params.set('anio', anio.toString());
    }
    return this.http.post<ResumenRefrescoPrestaciones>(`${this.apiPrestacionesUrl}/refrescar-importes-internados`, {}, { params });
  }

  /**
   * Obtiene métricas del catálogo local de equivalencias de códigos (Opción B).
   */
  obtenerEstadoEquivalenciasCodigos(): Observable<EstadoEquivalenciasCodigo> {
    return this.http.get<EstadoEquivalenciasCodigo>(`${this.apiEquivalenciasUrl}/estado`);
  }

  /**
   * Lista equivalencias activas de códigos filtradas por cobertura, texto y origen.
   */
  listarEquivalenciasCodigos(filtros?: {
    codigoCobertura?: string;
    busqueda?: string;
    origen?: string;
    limite?: number;
  }): Observable<EquivalenciaCodigoPrestacion[]> {
    let params = new HttpParams();
    if (filtros?.codigoCobertura && filtros.codigoCobertura.trim()) {
      params = params.set('codigoCobertura', filtros.codigoCobertura.trim());
    }
    if (filtros?.busqueda && filtros.busqueda.trim()) {
      params = params.set('busqueda', filtros.busqueda.trim());
    }
    if (filtros?.origen && filtros.origen !== 'TODOS') {
      params = params.set('origen', filtros.origen);
    }
    if (filtros?.limite) {
      params = params.set('limite', filtros.limite.toString());
    }
    return this.http.get<EquivalenciaCodigoPrestacion[]>(this.apiEquivalenciasUrl, { params });
  }

  /**
   * Crea o actualiza una equivalencia manual de código de prestación.
   */
  guardarEquivalenciaCodigoManual(payload: EquivalenciaCodigoRequest): Observable<EquivalenciaCodigoPrestacion> {
    return this.http.post<EquivalenciaCodigoPrestacion>(this.apiEquivalenciasUrl, payload);
  }

  /**
   * Elimina (desactiva) una equivalencia de código de prestación por ID.
   */
  eliminarEquivalenciaCodigo(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiEquivalenciasUrl}/${id}`);
  }

  /**
   * Sincroniza las equivalencias desde Gestión (nom_conv_relaciones) preservando reglas MANUAL.
   */
  sincronizarEquivalenciasCodigos(): Observable<ResumenSincronizacionEquivalencias> {
    return this.http.post<ResumenSincronizacionEquivalencias>(`${this.apiEquivalenciasUrl}/sincronizar`, {});
  }

  /**
   * Obtiene el rango de períodos y listado de coberturas disponibles para extraer débitos trabajados.
   */
  obtenerFiltrosDebitosTrabajados(): Observable<FiltrosDisponiblesDebitos> {
    return this.http.get<FiltrosDisponiblesDebitos>(`${this.apiReportesUrl}/debitos-trabajados/filtros-disponibles`);
  }

  /**
   * Obtiene el conteo y montos previos a la exportación Excel según los filtros aplicados.
   */
  obtenerResumenDebitosTrabajados(filtro: FiltroExtraccionDebitos): Observable<ResumenExtraccionDebitos> {
    return this.http.post<ResumenExtraccionDebitos>(`${this.apiReportesUrl}/debitos-trabajados/resumen`, filtro);
  }

  /**
   * Descarga el archivo Excel (.xlsx) en streaming con los débitos trabajados filtrados.
   */
  exportarDebitosTrabajadosExcel(filtro: FiltroExtraccionDebitos): Observable<HttpResponse<Blob>> {
    return this.http.post(`${this.apiReportesUrl}/debitos-trabajados/exportar`, filtro, {
      observe: 'response',
      responseType: 'blob'
    });
  }
}
