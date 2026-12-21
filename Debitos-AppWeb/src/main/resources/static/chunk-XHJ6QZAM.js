import {
  AuthService
} from "./chunk-VYKFHHN7.js";
import {
  ExcelExportService
} from "./chunk-HDL4FEVS.js";
import {
  CheckboxControlValueAccessor,
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgModel,
  NgSelectOption,
  RadioControlValueAccessor,
  Router,
  RouterModule,
  SelectControlValueAccessor,
  ɵNgSelectMultipleOption
} from "./chunk-HXRJGWB2.js";
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  CommonModule,
  Component,
  CurrencyPipe,
  DatePipe,
  DecimalPipe,
  EventEmitter,
  HttpClient,
  HttpParams,
  Injectable,
  Input,
  NgForOf,
  NgIf,
  Output,
  Subject,
  catchError,
  debounceTime,
  environment,
  inject,
  of,
  setClassMetadata,
  switchMap,
  ɵsetClassDebugInfo,
  ɵɵNgOnChangesFeature,
  ɵɵadvance,
  ɵɵattribute,
  ɵɵclassProp,
  ɵɵdefineComponent,
  ɵɵdefineInjectable,
  ɵɵelement,
  ɵɵelementContainerEnd,
  ɵɵelementContainerStart,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵgetCurrentView,
  ɵɵlistener,
  ɵɵnamespaceHTML,
  ɵɵnamespaceSVG,
  ɵɵnextContext,
  ɵɵpipe,
  ɵɵpipeBind1,
  ɵɵpipeBind2,
  ɵɵpipeBind4,
  ɵɵpipeBindV,
  ɵɵproperty,
  ɵɵpureFunction1,
  ɵɵresetView,
  ɵɵrestoreView,
  ɵɵtemplate,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1,
  ɵɵtextInterpolate2,
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-CJT2CWFS.js";

// src/app/core/services/admin.service.ts
var AdminService = class _AdminService {
  http = inject(HttpClient);
  apiUrl = `${environment.apiUrl}/api/admin/sincronizacion`;
  apiPrestacionesUrl = `${environment.apiUrl}/api/admin/prestaciones`;
  apiEquivalenciasUrl = `${environment.apiUrl}/api/admin/equivalencias-codigos`;
  apiReportesUrl = `${environment.apiUrl}/api/admin/reportes`;
  /**
   * Obtiene el estado actual de sincronización, salud de conexión a Gestión y métricas operativas.
   */
  obtenerEstado(anio) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    return this.http.get(`${this.apiUrl}/estado`, { params });
  }
  /**
   * Obtiene la previsualización de los comprobantes pendientes de sincronizar con métricas.
   */
  previsualizar(anio, limite, tipo) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    if (limite) {
      params = params.set("limite", limite.toString());
    }
    if (tipo && tipo !== "TODOS") {
      params = params.set("tipo", tipo.trim());
    }
    return this.http.get(`${this.apiUrl}/previsualizar`, { params });
  }
  /**
   * Obtiene la lista completa de comprobantes candidatos a importar (sin límite de muestreo),
   * para su exportación íntegra a archivo Excel.
   */
  obtenerCandidatosAExportar(anio, tipo) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    if (tipo && tipo !== "TODOS") {
      params = params.set("tipo", tipo.trim());
    }
    return this.http.get(`${this.apiUrl}/candidatos-exportar`, { params });
  }
  /**
   * Obtiene la lista completa de comprobantes sin comprobante padre asociado.
   */
  obtenerComprobantesSinAsociar(tipo) {
    let params = new HttpParams();
    if (tipo && tipo !== "TODOS") {
      params = params.set("tipo", tipo.trim());
    }
    return this.http.get(`${this.apiUrl}/sin-asociar`, { params });
  }
  /**
   * Ejecuta el proceso de sincronización para el año especificado (o el actual por defecto).
   */
  ejecutarSincronizacion(anio) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    return this.http.post(`${this.apiUrl}/ejecutar`, {}, { params });
  }
  /**
   * Obtiene el estado y métricas de sincronización de prestaciones (amb_liquidado).
   */
  obtenerEstadoPrestaciones(anio) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    return this.http.get(`${this.apiPrestacionesUrl}/estado`, { params });
  }
  /**
   * Previsualiza prestaciones candidatas a migrar a amb_liquidado.
   */
  previsualizarPrestaciones(anio, limite, tipo, soloReimputaciones = false) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    if (limite) {
      params = params.set("limite", limite.toString());
    }
    if (tipo && tipo !== "TODOS") {
      params = params.set("tipo", tipo.trim());
    }
    if (soloReimputaciones) {
      params = params.set("soloReimputaciones", "true");
    }
    return this.http.get(`${this.apiPrestacionesUrl}/previsualizar`, { params });
  }
  /**
   * Ejecuta la sincronización completa de prestaciones a amb_liquidado para el año.
   */
  sincronizarPrestaciones(anio) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    return this.http.post(`${this.apiPrestacionesUrl}/sincronizar`, {}, { params });
  }
  /**
   * Reconcilia prestaciones huérfanas en amb_liquidado vinculándolas a cabecera.
   */
  reconciliarPrestacionesCabecera(anio) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    return this.http.post(`${this.apiPrestacionesUrl}/reconciliar-cabecera`, {}, { params });
  }
  /**
   * Simula (dryRun=true) o aplica (dryRun=false) la detección y actualización de cambios desde Gestión
   * para el año indicado (y opcionalmente un mes específico).
   */
  refrescarCambiosPrestaciones(anio, dryRun = true, mes) {
    let params = new HttpParams().set("dryRun", dryRun ? "true" : "false");
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    if (mes && mes >= 1 && mes <= 12) {
      params = params.set("mes", mes.toString());
    }
    return this.http.post(`${this.apiPrestacionesUrl}/refrescar-cambios`, {}, { params });
  }
  /**
   * Simula (dryRun=true) o aplica (dryRun=false) el refresco de prestaciones desde Gestión para una factura puntual.
   */
  refrescarFacturaDesdeGestion(idCabecera, dryRun = false) {
    const params = new HttpParams().set("dryRun", dryRun ? "true" : "false");
    return this.http.post(`${this.apiPrestacionesUrl}/refrescar-factura/${idCabecera}`, {}, { params });
  }
  /**
   * Obtiene el historial de ejecuciones de modificación sobre amb_liquidado.
   */
  obtenerHistorialModificaciones(filtros) {
    let params = new HttpParams();
    if (filtros?.fechaDesde) {
      params = params.set("fechaDesde", filtros.fechaDesde);
    }
    if (filtros?.fechaHasta) {
      params = params.set("fechaHasta", filtros.fechaHasta);
    }
    if (filtros?.origen && filtros.origen !== "TODOS") {
      params = params.set("origen", filtros.origen);
    }
    if (filtros?.idCabecera && filtros.idCabecera > 0) {
      params = params.set("idCabecera", filtros.idCabecera.toString());
    }
    if (filtros?.soloConAlertas) {
      params = params.set("soloConAlertas", "true");
    }
    if (filtros?.limite) {
      params = params.set("limite", filtros.limite.toString());
    }
    return this.http.get(`${this.apiPrestacionesUrl}/modificaciones`, { params });
  }
  /**
   * Obtiene el detalle campo por campo de una corrida de modificaciones.
   */
  obtenerDetalleModificacion(idModificacion, estado, tipoModificacion, idCabecera) {
    let params = new HttpParams();
    if (estado && estado !== "TODOS") {
      params = params.set("estado", estado);
    }
    if (tipoModificacion && tipoModificacion !== "TODOS") {
      params = params.set("tipoModificacion", tipoModificacion);
    }
    if (idCabecera && idCabecera > 0) {
      params = params.set("idCabecera", idCabecera.toString());
    }
    return this.http.get(`${this.apiPrestacionesUrl}/modificaciones/${idModificacion}`, { params });
  }
  /**
   * Sanea únicamente campos monetarios de prestaciones de Internados en $0 desde Gestión,
   * preservando códigos internos de la clínica y excluyendo filas con NC/ND.
   */
  refrescarImportesInternadosCero(anio) {
    let params = new HttpParams();
    if (anio) {
      params = params.set("anio", anio.toString());
    }
    return this.http.post(`${this.apiPrestacionesUrl}/refrescar-importes-internados`, {}, { params });
  }
  /**
   * Obtiene métricas del catálogo local de equivalencias de códigos (Opción B).
   */
  obtenerEstadoEquivalenciasCodigos() {
    return this.http.get(`${this.apiEquivalenciasUrl}/estado`);
  }
  /**
   * Lista equivalencias activas de códigos filtradas por cobertura, texto y origen.
   */
  listarEquivalenciasCodigos(filtros) {
    let params = new HttpParams();
    if (filtros?.codigoCobertura && filtros.codigoCobertura.trim()) {
      params = params.set("codigoCobertura", filtros.codigoCobertura.trim());
    }
    if (filtros?.busqueda && filtros.busqueda.trim()) {
      params = params.set("busqueda", filtros.busqueda.trim());
    }
    if (filtros?.origen && filtros.origen !== "TODOS") {
      params = params.set("origen", filtros.origen);
    }
    if (filtros?.limite) {
      params = params.set("limite", filtros.limite.toString());
    }
    return this.http.get(this.apiEquivalenciasUrl, { params });
  }
  /**
   * Crea o actualiza una equivalencia manual de código de prestación.
   */
  guardarEquivalenciaCodigoManual(payload) {
    return this.http.post(this.apiEquivalenciasUrl, payload);
  }
  /**
   * Elimina (desactiva) una equivalencia de código de prestación por ID.
   */
  eliminarEquivalenciaCodigo(id) {
    return this.http.delete(`${this.apiEquivalenciasUrl}/${id}`);
  }
  /**
   * Sincroniza las equivalencias desde Gestión (nom_conv_relaciones) preservando reglas MANUAL.
   */
  sincronizarEquivalenciasCodigos() {
    return this.http.post(`${this.apiEquivalenciasUrl}/sincronizar`, {});
  }
  /**
   * Obtiene el rango de períodos y listado de coberturas disponibles para extraer débitos trabajados.
   */
  obtenerFiltrosDebitosTrabajados() {
    return this.http.get(`${this.apiReportesUrl}/debitos-trabajados/filtros-disponibles`);
  }
  /**
   * Obtiene el conteo y montos previos a la exportación Excel según los filtros aplicados.
   */
  obtenerResumenDebitosTrabajados(filtro) {
    return this.http.post(`${this.apiReportesUrl}/debitos-trabajados/resumen`, filtro);
  }
  /**
   * Descarga el archivo Excel (.xlsx) en streaming con los débitos trabajados filtrados.
   */
  exportarDebitosTrabajadosExcel(filtro) {
    return this.http.post(`${this.apiReportesUrl}/debitos-trabajados/exportar`, filtro, {
      observe: "response",
      responseType: "blob"
    });
  }
  static \u0275fac = function AdminService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AdminService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _AdminService, factory: _AdminService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AdminService, [{
    type: Injectable,
    args: [{
      providedIn: "root"
    }]
  }], null, null);
})();

// src/app/features/admin/historial-modificaciones-modal.component.ts
function HistorialModificacionesModalComponent_div_0_span_9_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 40);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.comprobanteTitulo);
  }
}
function HistorialModificacionesModalComponent_div_0_div_48_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 41);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u26A0\uFE0F ", ctx_r1.errorCarga, " ");
  }
}
function HistorialModificacionesModalComponent_div_0_div_54_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 42);
    \u0275\u0275text(1, " Cargando historial... ");
    \u0275\u0275elementEnd();
  }
}
function HistorialModificacionesModalComponent_div_0_div_55_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 43);
    \u0275\u0275text(1, " No se registran modificaciones con los filtros actuales. ");
    \u0275\u0275elementEnd();
  }
}
function HistorialModificacionesModalComponent_div_0_div_56_button_1_span_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 58);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const lote_r4 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(lote_r4.comprobante);
  }
}
function HistorialModificacionesModalComponent_div_0_div_56_button_1_span_11_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 58);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const lote_r4 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("Proceso anual ", lote_r4.anioProcesado || "");
  }
}
function HistorialModificacionesModalComponent_div_0_div_56_button_1_span_12_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 59);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const lote_r4 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("por ", lote_r4.usuario);
  }
}
function HistorialModificacionesModalComponent_div_0_div_56_button_1_span_18_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 60);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const lote_r4 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u26A0\uFE0F ", lote_r4.cantidadBloqueadas, " bloq. NC/ND ");
  }
}
function HistorialModificacionesModalComponent_div_0_div_56_button_1_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 46);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_div_56_button_1_Template_button_click_0_listener() {
      const lote_r4 = \u0275\u0275restoreView(_r3).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.seleccionarLote(lote_r4));
    });
    \u0275\u0275elementStart(1, "div", 47)(2, "span", 48);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 49);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "span", 50);
    \u0275\u0275text(7);
    \u0275\u0275pipe(8, "date");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "div", 51);
    \u0275\u0275template(10, HistorialModificacionesModalComponent_div_0_div_56_button_1_span_10_Template, 2, 1, "span", 52)(11, HistorialModificacionesModalComponent_div_0_div_56_button_1_span_11_Template, 2, 1, "span", 52)(12, HistorialModificacionesModalComponent_div_0_div_56_button_1_span_12_Template, 2, 1, "span", 53);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "div", 54)(14, "span", 55);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "span", 56);
    \u0275\u0275text(17);
    \u0275\u0275elementEnd();
    \u0275\u0275template(18, HistorialModificacionesModalComponent_div_0_div_56_button_1_span_18_Template, 2, 1, "span", 57);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const lote_r4 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275classProp("activo", (ctx_r1.loteSeleccionado == null ? null : ctx_r1.loteSeleccionado.id) === lote_r4.id);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("#", lote_r4.id);
    \u0275\u0275advance();
    \u0275\u0275attribute("data-origen", lote_r4.origen);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.etiquetaOrigen(lote_r4.origen), " ");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind2(8, 12, lote_r4.fechaHora, "dd/MM/yyyy HH:mm"));
    \u0275\u0275advance(3);
    \u0275\u0275property("ngIf", lote_r4.comprobante);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !lote_r4.comprobante);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", lote_r4.usuario);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("", lote_r4.cantidadPrestaciones, " prest.");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("", lote_r4.cantidadCambios, " campos");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", lote_r4.cantidadBloqueadas > 0);
  }
}
function HistorialModificacionesModalComponent_div_0_div_56_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 44);
    \u0275\u0275template(1, HistorialModificacionesModalComponent_div_0_div_56_button_1_Template, 19, 15, "button", 45);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275property("ngForOf", ctx_r1.lotes);
  }
}
function HistorialModificacionesModalComponent_div_0_div_58_button_7_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 64);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_div_58_button_7_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.filtroEstadoDetalle = "APLICADA_CON_NC_ND");
    });
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275classProp("active", ctx_r1.filtroEstadoDetalle === "APLICADA_CON_NC_ND");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" Con NC/ND (", ctx_r1.totalAplicadasConNcNdEnDetalle, ") ");
  }
}
function HistorialModificacionesModalComponent_div_0_div_58_Template(rf, ctx) {
  if (rf & 1) {
    const _r5 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 61)(1, "div", 62)(2, "div", 63)(3, "button", 64);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_div_58_Template_button_click_3_listener() {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.filtroEstadoDetalle = "TODOS");
    });
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 64);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_div_58_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.filtroEstadoDetalle = "APLICADA");
    });
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275template(7, HistorialModificacionesModalComponent_div_0_div_58_button_7_Template, 2, 3, "button", 65);
    \u0275\u0275elementStart(8, "button", 66);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_div_58_Template_button_click_8_listener() {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.filtroEstadoDetalle = "BLOQUEADA_NC_ND");
    });
    \u0275\u0275text(9);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(10, "input", 67);
    \u0275\u0275twoWayListener("ngModelChange", function HistorialModificacionesModalComponent_div_0_div_58_Template_input_ngModelChange_10_listener($event) {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroTextoDetalle, $event) || (ctx_r1.filtroTextoDetalle = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "button", 68);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_div_58_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.exportarDetalleExcel());
    });
    \u0275\u0275text(12);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(3);
    \u0275\u0275classProp("active", ctx_r1.filtroEstadoDetalle === "TODOS");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" Todos (", ctx_r1.detalles.length, ") ");
    \u0275\u0275advance();
    \u0275\u0275classProp("active", ctx_r1.filtroEstadoDetalle === "APLICADA");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" Aplicadas (", ctx_r1.detalles.length - ctx_r1.totalBloqueadasEnDetalle, ") ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.totalAplicadasConNcNdEnDetalle > 0);
    \u0275\u0275advance();
    \u0275\u0275classProp("active", ctx_r1.filtroEstadoDetalle === "BLOQUEADA_NC_ND");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u26A0\uFE0F Bloqueadas NC/ND (", ctx_r1.totalBloqueadasEnDetalle, ") ");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroTextoDetalle);
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.detallesFiltrados.length === 0 || ctx_r1.exportandoExcel);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.exportandoExcel ? "Generando..." : "\u{1F4CA} Exportar Excel", " ");
  }
}
function HistorialModificacionesModalComponent_div_0_div_59_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 69);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.loteSeleccionado == null ? null : ctx_r1.loteSeleccionado.observaciones, " ");
  }
}
function HistorialModificacionesModalComponent_div_0_div_60_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 42);
    \u0275\u0275text(1, " Cargando detalle de cambios... ");
    \u0275\u0275elementEnd();
  }
}
function HistorialModificacionesModalComponent_div_0_div_61_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 43);
    \u0275\u0275text(1, " Seleccion\xE1 una ejecuci\xF3n a la izquierda para inspeccionar el detalle. ");
    \u0275\u0275elementEnd();
  }
}
function HistorialModificacionesModalComponent_div_0_div_62_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 43);
    \u0275\u0275text(1, " No hay registros de detalle que coincidan con el filtro seleccionado. ");
    \u0275\u0275elementEnd();
  }
}
function HistorialModificacionesModalComponent_div_0_div_63_tr_21_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td")(2, "span", 73);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(4, "td", 74);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "td", 74);
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "td");
    \u0275\u0275text(9);
    \u0275\u0275pipe(10, "date");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "td", 75);
    \u0275\u0275text(12);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "td")(14, "span", 76);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(16, "td", 77);
    \u0275\u0275text(17);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "td", 78);
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const d_r7 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275classProp("row-blocked", d_r7.estado === "BLOQUEADA_NC_ND");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("badge-blocked", d_r7.estado === "BLOQUEADA_NC_ND")("badge-ok", d_r7.estado !== "BLOQUEADA_NC_ND");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.etiquetaEstadoDetalle(d_r7.estado), " ");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r7.comprobante || "-");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r7.idregistro ?? "-");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r7.fechaPrestacion ? \u0275\u0275pipeBind2(10, 15, d_r7.fechaPrestacion, "dd/MM/yyyy") : "-");
    \u0275\u0275advance(2);
    \u0275\u0275property("title", d_r7.paciente || "");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(d_r7.paciente || "-");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(d_r7.tipoModificacion);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r7.valorPrevio || "\u2014");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r7.valorNuevo || "\u2014");
  }
}
function HistorialModificacionesModalComponent_div_0_div_63_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 70)(1, "table", 71)(2, "thead")(3, "tr")(4, "th");
    \u0275\u0275text(5, "Estado");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "th");
    \u0275\u0275text(7, "Comprobante");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "th");
    \u0275\u0275text(9, "ID Reg.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "th");
    \u0275\u0275text(11, "Fecha");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "th");
    \u0275\u0275text(13, "Paciente");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "th");
    \u0275\u0275text(15, "Campo");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "th");
    \u0275\u0275text(17, "Valor Previo");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "th");
    \u0275\u0275text(19, "Valor Nuevo");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(20, "tbody");
    \u0275\u0275template(21, HistorialModificacionesModalComponent_div_0_div_63_tr_21_Template, 20, 18, "tr", 72);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(21);
    \u0275\u0275property("ngForOf", ctx_r1.detallesFiltrados);
  }
}
function HistorialModificacionesModalComponent_div_0_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 1);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.onCerrar());
    });
    \u0275\u0275elementStart(1, "div", 2);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 3)(3, "div", 4)(4, "span", 5);
    \u0275\u0275text(5, "\u{1F4CB}");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "div")(7, "h3", 6);
    \u0275\u0275text(8, " Historial de Modificaciones desde Gesti\xF3n ");
    \u0275\u0275template(9, HistorialModificacionesModalComponent_div_0_span_9_Template, 2, 1, "span", 7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "span", 8);
    \u0275\u0275text(11, " Trazabilidad de actualizaciones en ");
    \u0275\u0275elementStart(12, "code");
    \u0275\u0275text(13, "amb_liquidado");
    \u0275\u0275elementEnd();
    \u0275\u0275text(14, " y alertas bloqueadas por NC/ND ");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(15, "button", 9);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_Template_button_click_15_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.onCerrar());
    });
    \u0275\u0275text(16, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(17, "div", 10)(18, "div", 11)(19, "label", 12);
    \u0275\u0275text(20, "Origen");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "select", 13);
    \u0275\u0275twoWayListener("ngModelChange", function HistorialModificacionesModalComponent_div_0_Template_select_ngModelChange_21_listener($event) {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroOrigen, $event) || (ctx_r1.filtroOrigen = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function HistorialModificacionesModalComponent_div_0_Template_select_change_21_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarHistorial());
    });
    \u0275\u0275elementStart(22, "option", 14);
    \u0275\u0275text(23, "Todos");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(24, "option", 15);
    \u0275\u0275text(25, "Cron Nocturno");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "option", 16);
    \u0275\u0275text(27, "Sync Manual");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "option", 17);
    \u0275\u0275text(29, "Refresco Factura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(30, "option", 18);
    \u0275\u0275text(31, "Saneamiento Amb. OPEN");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(32, "option", 19);
    \u0275\u0275text(33, "Script SQL");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(34, "div", 11)(35, "label", 20);
    \u0275\u0275text(36, "Desde");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(37, "input", 21);
    \u0275\u0275twoWayListener("ngModelChange", function HistorialModificacionesModalComponent_div_0_Template_input_ngModelChange_37_listener($event) {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroFechaDesde, $event) || (ctx_r1.filtroFechaDesde = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function HistorialModificacionesModalComponent_div_0_Template_input_change_37_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarHistorial());
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(38, "div", 11)(39, "label", 22);
    \u0275\u0275text(40, "Hasta");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(41, "input", 23);
    \u0275\u0275twoWayListener("ngModelChange", function HistorialModificacionesModalComponent_div_0_Template_input_ngModelChange_41_listener($event) {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroFechaHasta, $event) || (ctx_r1.filtroFechaHasta = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function HistorialModificacionesModalComponent_div_0_Template_input_change_41_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarHistorial());
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(42, "label", 24)(43, "input", 25);
    \u0275\u0275twoWayListener("ngModelChange", function HistorialModificacionesModalComponent_div_0_Template_input_ngModelChange_43_listener($event) {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.soloConAlertas, $event) || (ctx_r1.soloConAlertas = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function HistorialModificacionesModalComponent_div_0_Template_input_change_43_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarHistorial());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(44, "span");
    \u0275\u0275text(45, "Solo con alertas NC/ND");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(46, "button", 26);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_Template_button_click_46_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarHistorial());
    });
    \u0275\u0275text(47);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(48, HistorialModificacionesModalComponent_div_0_div_48_Template, 2, 1, "div", 27);
    \u0275\u0275elementStart(49, "div", 28)(50, "aside", 29)(51, "div", 30)(52, "strong");
    \u0275\u0275text(53);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(54, HistorialModificacionesModalComponent_div_0_div_54_Template, 2, 0, "div", 31)(55, HistorialModificacionesModalComponent_div_0_div_55_Template, 2, 0, "div", 32)(56, HistorialModificacionesModalComponent_div_0_div_56_Template, 2, 1, "div", 33);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(57, "section", 34);
    \u0275\u0275template(58, HistorialModificacionesModalComponent_div_0_div_58_Template, 13, 13, "div", 35)(59, HistorialModificacionesModalComponent_div_0_div_59_Template, 2, 1, "div", 36)(60, HistorialModificacionesModalComponent_div_0_div_60_Template, 2, 0, "div", 31)(61, HistorialModificacionesModalComponent_div_0_div_61_Template, 2, 0, "div", 32)(62, HistorialModificacionesModalComponent_div_0_div_62_Template, 2, 0, "div", 32)(63, HistorialModificacionesModalComponent_div_0_div_63_Template, 22, 1, "div", 37);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(64, "div", 38)(65, "button", 39);
    \u0275\u0275listener("click", function HistorialModificacionesModalComponent_div_0_Template_button_click_65_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.onCerrar());
    });
    \u0275\u0275text(66, "Cerrar");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(9);
    \u0275\u0275property("ngIf", ctx_r1.comprobanteTitulo);
    \u0275\u0275advance(12);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroOrigen);
    \u0275\u0275advance(16);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroFechaDesde);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroFechaHasta);
    \u0275\u0275advance(2);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.soloConAlertas);
    \u0275\u0275advance(3);
    \u0275\u0275property("disabled", ctx_r1.cargandoLotes);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.cargandoLotes ? "Consultando..." : "Actualizar", " ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.errorCarga);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1("Ejecuciones (", ctx_r1.lotes.length, ")");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.cargandoLotes);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoLotes && ctx_r1.lotes.length === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoLotes && ctx_r1.lotes.length > 0);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.loteSeleccionado);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.loteSeleccionado == null ? null : ctx_r1.loteSeleccionado.observaciones);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.cargandoDetalle);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoDetalle && !ctx_r1.loteSeleccionado);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoDetalle && ctx_r1.loteSeleccionado && ctx_r1.detallesFiltrados.length === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoDetalle && ctx_r1.detallesFiltrados.length > 0);
  }
}
var HistorialModificacionesModalComponent = class _HistorialModificacionesModalComponent {
  adminService = inject(AdminService);
  excelExportService = inject(ExcelExportService);
  cdr = inject(ChangeDetectorRef);
  visible = false;
  idCabeceraFiltro = null;
  comprobanteTitulo = "";
  idModificacionInicial = null;
  cerrar = new EventEmitter();
  // Filtros de cabecera
  filtroOrigen = "TODOS";
  filtroFechaDesde = "";
  filtroFechaHasta = "";
  soloConAlertas = false;
  // Estado listado maestro
  cargandoLotes = false;
  errorCarga = "";
  lotes = [];
  loteSeleccionado = null;
  // Estado detalle
  cargandoDetalle = false;
  detalles = [];
  filtroEstadoDetalle = "TODOS";
  filtroTextoDetalle = "";
  exportandoExcel = false;
  ngOnChanges(changes) {
    if (changes["visible"] && this.visible) {
      this.filtroOrigen = "TODOS";
      this.filtroFechaDesde = "";
      this.filtroFechaHasta = "";
      this.soloConAlertas = false;
      this.filtroEstadoDetalle = "TODOS";
      this.filtroTextoDetalle = "";
      this.loteSeleccionado = null;
      this.detalles = [];
      this.cargarHistorial();
    }
  }
  cargarHistorial() {
    this.cargandoLotes = true;
    this.errorCarga = "";
    this.cdr.markForCheck();
    this.adminService.obtenerHistorialModificaciones({
      fechaDesde: this.filtroFechaDesde || void 0,
      fechaHasta: this.filtroFechaHasta || void 0,
      origen: this.filtroOrigen,
      idCabecera: this.idCabeceraFiltro,
      soloConAlertas: this.soloConAlertas,
      limite: 150
    }).subscribe({
      next: (lista) => {
        this.lotes = lista || [];
        this.cargandoLotes = false;
        if (this.lotes.length > 0) {
          const objetivo = this.idModificacionInicial ? this.lotes.find((l) => l.id === this.idModificacionInicial) || this.lotes[0] : this.lotes[0];
          this.seleccionarLote(objetivo);
        } else {
          this.loteSeleccionado = null;
          this.detalles = [];
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoLotes = false;
        this.errorCarga = "No se pudo cargar el historial de modificaciones desde el servidor.";
        this.cdr.markForCheck();
      }
    });
  }
  seleccionarLote(lote) {
    this.loteSeleccionado = lote;
    this.filtroEstadoDetalle = "TODOS";
    this.filtroTextoDetalle = "";
    this.cargandoDetalle = true;
    this.detalles = [];
    this.cdr.markForCheck();
    this.adminService.obtenerDetalleModificacion(lote.id, void 0, void 0, this.idCabeceraFiltro).subscribe({
      next: (lista) => {
        this.detalles = lista || [];
        this.cargandoDetalle = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoDetalle = false;
        this.errorCarga = "No se pudo obtener el detalle de la ejecuci\xF3n seleccionada.";
        this.cdr.markForCheck();
      }
    });
  }
  get detallesFiltrados() {
    let lista = this.detalles;
    if (this.filtroEstadoDetalle === "APLICADA") {
      lista = lista.filter((d) => {
        const est = (d.estado || "APLICADA").toUpperCase();
        return est === "APLICADA" || est === "APLICADA_CON_NC_ND";
      });
    } else if (this.filtroEstadoDetalle !== "TODOS") {
      lista = lista.filter((d) => (d.estado || "APLICADA").toUpperCase() === this.filtroEstadoDetalle);
    }
    const q = (this.filtroTextoDetalle || "").trim().toLowerCase();
    if (q) {
      lista = lista.filter((d) => String(d.idregistro ?? "").includes(q) || d.codigo && d.codigo.toLowerCase().includes(q) || d.descripcion && d.descripcion.toLowerCase().includes(q) || d.paciente && d.paciente.toLowerCase().includes(q) || d.comprobante && d.comprobante.toLowerCase().includes(q) || d.tipoModificacion && d.tipoModificacion.toLowerCase().includes(q) || d.valorPrevio && d.valorPrevio.toLowerCase().includes(q) || d.valorNuevo && d.valorNuevo.toLowerCase().includes(q));
    }
    return lista;
  }
  get totalBloqueadasEnDetalle() {
    return this.detalles.filter((d) => d.estado === "BLOQUEADA_NC_ND").length;
  }
  get totalAplicadasConNcNdEnDetalle() {
    return this.detalles.filter((d) => d.estado === "APLICADA_CON_NC_ND").length;
  }
  etiquetaEstadoDetalle(estado) {
    switch ((estado || "").toUpperCase()) {
      case "BLOQUEADA_NC_ND":
        return "\u26A0\uFE0F Bloqueada NC/ND";
      case "APLICADA_CON_NC_ND":
        return "\u2713 Aplicada (NC/ND)";
      default:
        return "\u2713 Aplicada";
    }
  }
  etiquetaOrigen(origen) {
    switch ((origen || "").toUpperCase()) {
      case "SYNC_AUTO":
        return "Cron Nocturno";
      case "SYNC_MANUAL":
        return "Sync Manual";
      case "FACTURA_MANUAL":
        return "Refresco Factura";
      case "INT_CERO_AUTO":
        return "Cron Internados $0";
      case "INT_CERO_MANUAL":
        return "Refresco Internados $0";
      case "AMB_LEGACY_MANUAL":
        return "Saneamiento Amb. OPEN";
      case "SQL_MANUAL":
        return "Script SQL";
      default:
        return origen || "-";
    }
  }
  exportarDetalleExcel() {
    const lista = this.detallesFiltrados;
    if (!lista.length || !this.loteSeleccionado || this.exportandoExcel)
      return;
    this.exportandoExcel = true;
    this.cdr.markForCheck();
    const fechaStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
    const titulo = `Modificaci\xF3n #${this.loteSeleccionado.id} (${this.etiquetaOrigen(this.loteSeleccionado.origen)})${this.loteSeleccionado.comprobante ? " - " + this.loteSeleccionado.comprobante : ""}`;
    const filename = `Modificaciones_Prestaciones_Lote_${this.loteSeleccionado.id}_${fechaStr}.xlsx`;
    this.excelExportService.exportarDetalleModificaciones(lista, titulo, filename).then(() => {
      this.exportandoExcel = false;
      this.cdr.markForCheck();
    }).catch(() => {
      this.exportandoExcel = false;
      this.cdr.markForCheck();
    });
  }
  onCerrar() {
    this.cerrar.emit();
  }
  static \u0275fac = function HistorialModificacionesModalComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HistorialModificacionesModalComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _HistorialModificacionesModalComponent, selectors: [["app-historial-modificaciones-modal"]], inputs: { visible: "visible", idCabeceraFiltro: "idCabeceraFiltro", comprobanteTitulo: "comprobanteTitulo", idModificacionInicial: "idModificacionInicial" }, outputs: { cerrar: "cerrar" }, features: [\u0275\u0275NgOnChangesFeature], decls: 1, vars: 1, consts: [["class", "hist-modal-backdrop", 3, "click", 4, "ngIf"], [1, "hist-modal-backdrop", 3, "click"], [1, "hist-modal-dialog", 3, "click"], [1, "hist-modal-header"], [1, "hist-title-group"], [1, "hist-icon"], [1, "hist-title"], ["class", "hist-comprobante-chip", 4, "ngIf"], [1, "hist-subtitle"], ["type", "button", "title", "Cerrar", 1, "btn-close-hist", 3, "click"], [1, "hist-filters-bar"], [1, "hist-filter-field"], ["for", "hist-origen"], ["id", "hist-origen", 3, "ngModelChange", "change", "ngModel"], ["value", "TODOS"], ["value", "SYNC_AUTO"], ["value", "SYNC_MANUAL"], ["value", "FACTURA_MANUAL"], ["value", "AMB_LEGACY_MANUAL"], ["value", "SQL_MANUAL"], ["for", "hist-desde"], ["id", "hist-desde", "type", "date", 3, "ngModelChange", "change", "ngModel"], ["for", "hist-hasta"], ["id", "hist-hasta", "type", "date", 3, "ngModelChange", "change", "ngModel"], [1, "hist-checkbox-label"], ["type", "checkbox", 3, "ngModelChange", "change", "ngModel"], ["type", "button", 1, "btn-hist-buscar", 3, "click", "disabled"], ["class", "hist-error-banner", 4, "ngIf"], [1, "hist-body-split"], [1, "hist-master-col"], [1, "hist-col-header"], ["class", "hist-loading", 4, "ngIf"], ["class", "hist-empty", 4, "ngIf"], ["class", "hist-lotes-list", 4, "ngIf"], [1, "hist-detail-col"], ["class", "hist-detail-toolbar", 4, "ngIf"], ["class", "hist-obs-bar", 4, "ngIf"], ["class", "hist-detail-table-wrap", 4, "ngIf"], [1, "hist-modal-footer"], ["type", "button", 1, "btn-hist-cerrar", 3, "click"], [1, "hist-comprobante-chip"], [1, "hist-error-banner"], [1, "hist-loading"], [1, "hist-empty"], [1, "hist-lotes-list"], ["type", "button", "class", "hist-lote-card", 3, "activo", "click", 4, "ngFor", "ngForOf"], ["type", "button", 1, "hist-lote-card", 3, "click"], [1, "lote-top-row"], [1, "lote-id"], [1, "lote-origen-badge"], [1, "lote-fecha"], [1, "lote-meta-row"], ["class", "lote-scope", 4, "ngIf"], ["class", "lote-user", 4, "ngIf"], [1, "lote-chips-row"], [1, "chip-stat", "chip-ok"], [1, "chip-stat", "chip-neutral"], ["class", "chip-stat chip-warn", 4, "ngIf"], [1, "lote-scope"], [1, "lote-user"], [1, "chip-stat", "chip-warn"], [1, "hist-detail-toolbar"], [1, "detail-filters-left"], [1, "estado-pills"], ["type", "button", 1, "pill-btn", 3, "click"], ["type", "button", "class", "pill-btn", 3, "active", "click", 4, "ngIf"], ["type", "button", 1, "pill-btn", "pill-warn", 3, "click"], ["type", "text", "placeholder", "Filtrar por paciente, idregistro, campo, valor...", 1, "detail-search-input", 3, "ngModelChange", "ngModel"], ["type", "button", 1, "btn-hist-excel", 3, "click", "disabled"], [1, "hist-obs-bar"], [1, "hist-detail-table-wrap"], [1, "hist-detail-table"], [3, "row-blocked", 4, "ngFor", "ngForOf"], [1, "estado-badge"], [1, "mono-cell"], [1, "paciente-cell", 3, "title"], [1, "campo-tag"], [1, "valor-previo"], [1, "valor-nuevo"]], template: function HistorialModificacionesModalComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275template(0, HistorialModificacionesModalComponent_div_0_Template, 67, 18, "div", 0);
    }
    if (rf & 2) {
      \u0275\u0275property("ngIf", ctx.visible);
    }
  }, dependencies: [CommonModule, NgForOf, NgIf, FormsModule, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, CheckboxControlValueAccessor, SelectControlValueAccessor, NgControlStatus, NgModel, DatePipe], styles: ['\n.hist-modal-backdrop[_ngcontent-%COMP%] {\n  position: fixed;\n  inset: 0;\n  background: rgba(15, 23, 42, 0.55);\n  -webkit-backdrop-filter: blur(2px);\n  backdrop-filter: blur(2px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 1200;\n  padding: 20px;\n}\n.hist-modal-dialog[_ngcontent-%COMP%] {\n  background: #ffffff;\n  border-radius: 14px;\n  border: 1px solid #e2e8f0;\n  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);\n  width: min(1320px, 96vw);\n  height: min(86vh, 840px);\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  font-family:\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    sans-serif;\n}\n.hist-modal-header[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 16px 22px;\n  background:\n    linear-gradient(\n      135deg,\n      #f8fafc,\n      #eff6ff);\n  border-bottom: 1px solid #e2e8f0;\n}\n.hist-title-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.hist-icon[_ngcontent-%COMP%] {\n  font-size: 1.5rem;\n}\n.hist-title[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #0f172a;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.hist-comprobante-chip[_ngcontent-%COMP%] {\n  font-size: 0.78rem;\n  font-weight: 600;\n  padding: 2px 10px;\n  border-radius: 999px;\n  background:\n    linear-gradient(\n      135deg,\n      #4f46e5,\n      #7c3aed);\n  color: #ffffff;\n}\n.hist-subtitle[_ngcontent-%COMP%] {\n  font-size: 0.84rem;\n  color: #475569;\n}\n.btn-close-hist[_ngcontent-%COMP%] {\n  border: none;\n  background: #f1f5f9;\n  color: #475569;\n  width: 34px;\n  height: 34px;\n  border-radius: 8px;\n  cursor: pointer;\n  font-size: 1rem;\n  font-weight: 600;\n}\n.btn-close-hist[_ngcontent-%COMP%]:hover {\n  background: #e2e8f0;\n  color: #0f172a;\n}\n.hist-filters-bar[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-end;\n  gap: 14px;\n  flex-wrap: wrap;\n  padding: 12px 22px;\n  background: #f8fafc;\n  border-bottom: 1px solid #e2e8f0;\n}\n.hist-filter-field[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n.hist-filter-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  font-weight: 600;\n  color: #475569;\n}\n.hist-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n.hist-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  padding: 6px 10px;\n  border: 1px solid #cbd5e1;\n  border-radius: 7px;\n  font-size: 0.85rem;\n  color: #0f172a;\n  background: #ffffff;\n}\n.hist-checkbox-label[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 0.84rem;\n  font-weight: 600;\n  color: #92400e;\n  background: #fef3c7;\n  padding: 7px 12px;\n  border-radius: 8px;\n  border: 1px solid #fcd34d;\n  cursor: pointer;\n}\n.btn-hist-buscar[_ngcontent-%COMP%] {\n  margin-left: auto;\n  padding: 7px 16px;\n  border-radius: 8px;\n  border: none;\n  background: #2563eb;\n  color: #ffffff;\n  font-weight: 600;\n  font-size: 0.85rem;\n  cursor: pointer;\n}\n.btn-hist-buscar[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #1d4ed8;\n}\n.btn-hist-buscar[_ngcontent-%COMP%]:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n.hist-error-banner[_ngcontent-%COMP%] {\n  padding: 10px 22px;\n  background: #fef2f2;\n  color: #b91c1c;\n  border-bottom: 1px solid #fecaca;\n  font-size: 0.86rem;\n  font-weight: 500;\n}\n.hist-body-split[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 340px 1fr;\n  flex: 1;\n  min-height: 0;\n  overflow: hidden;\n}\n.hist-master-col[_ngcontent-%COMP%] {\n  border-right: 1px solid #e2e8f0;\n  background: #f5f7fa;\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n}\n.hist-col-header[_ngcontent-%COMP%] {\n  padding: 10px 14px;\n  font-size: 0.82rem;\n  color: #475569;\n  border-bottom: 1px solid #e2e8f0;\n  background: #f8fafc;\n}\n.hist-lotes-list[_ngcontent-%COMP%] {\n  overflow-y: auto;\n  padding: 10px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n.hist-lote-card[_ngcontent-%COMP%] {\n  width: 100%;\n  text-align: left;\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 10px;\n  padding: 10px 12px;\n  cursor: pointer;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  transition: box-shadow 0.15s ease, border-color 0.15s ease;\n}\n.hist-lote-card[_ngcontent-%COMP%]:hover {\n  border-color: #93c5fd;\n  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.08);\n}\n.hist-lote-card.activo[_ngcontent-%COMP%] {\n  border-color: #2563eb;\n  background: #eff6ff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.lote-top-row[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 0.78rem;\n}\n.lote-id[_ngcontent-%COMP%] {\n  font-weight: 700;\n  color: #0f172a;\n}\n.lote-origen-badge[_ngcontent-%COMP%] {\n  padding: 1px 7px;\n  border-radius: 6px;\n  font-size: 0.72rem;\n  font-weight: 600;\n  background: #e2e8f0;\n  color: #334155;\n}\n.lote-origen-badge[data-origen=SYNC_AUTO][_ngcontent-%COMP%] {\n  background: #dbeafe;\n  color: #1d4ed8;\n}\n.lote-origen-badge[data-origen=FACTURA_MANUAL][_ngcontent-%COMP%] {\n  background: #ede9fe;\n  color: #6d28d9;\n}\n.lote-fecha[_ngcontent-%COMP%] {\n  margin-left: auto;\n  color: #64748b;\n}\n.lote-meta-row[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  font-size: 0.82rem;\n  color: #1e293b;\n}\n.lote-scope[_ngcontent-%COMP%] {\n  font-weight: 600;\n}\n.lote-user[_ngcontent-%COMP%] {\n  color: #64748b;\n  font-size: 0.76rem;\n}\n.lote-chips-row[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n.chip-stat[_ngcontent-%COMP%] {\n  font-size: 0.72rem;\n  font-weight: 600;\n  padding: 2px 8px;\n  border-radius: 999px;\n}\n.chip-ok[_ngcontent-%COMP%] {\n  background: #dcfce7;\n  color: #166534;\n}\n.chip-neutral[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  color: #475569;\n}\n.chip-warn[_ngcontent-%COMP%] {\n  background: #fef3c7;\n  color: #92400e;\n}\n.hist-detail-col[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n  background: #ffffff;\n}\n.hist-detail-toolbar[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n  padding: 10px 16px;\n  border-bottom: 1px solid #e2e8f0;\n}\n.detail-filters-left[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  flex: 1;\n}\n.estado-pills[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 6px;\n}\n.pill-btn[_ngcontent-%COMP%] {\n  border: 1px solid #cbd5e1;\n  background: #ffffff;\n  color: #475569;\n  padding: 5px 10px;\n  border-radius: 7px;\n  font-size: 0.78rem;\n  font-weight: 600;\n  cursor: pointer;\n}\n.pill-btn.active[_ngcontent-%COMP%] {\n  background: #2563eb;\n  border-color: #2563eb;\n  color: #ffffff;\n}\n.pill-btn.pill-warn.active[_ngcontent-%COMP%] {\n  background: #d97706;\n  border-color: #d97706;\n  color: #ffffff;\n}\n.detail-search-input[_ngcontent-%COMP%] {\n  flex: 1;\n  min-width: 200px;\n  padding: 6px 10px;\n  border: 1px solid #cbd5e1;\n  border-radius: 7px;\n  font-size: 0.83rem;\n}\n.btn-hist-excel[_ngcontent-%COMP%] {\n  padding: 6px 13px;\n  border-radius: 7px;\n  border: 1px solid #10b981;\n  background: #ecfdf5;\n  color: #065f46;\n  font-weight: 600;\n  font-size: 0.82rem;\n  cursor: pointer;\n}\n.btn-hist-excel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #d1fae5;\n}\n.btn-hist-excel[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.hist-obs-bar[_ngcontent-%COMP%] {\n  padding: 8px 16px;\n  font-size: 0.82rem;\n  color: #334155;\n  background: #f8fafc;\n  border-bottom: 1px solid #e2e8f0;\n}\n.hist-detail-table-wrap[_ngcontent-%COMP%] {\n  flex: 1;\n  overflow: auto;\n}\n.hist-detail-table[_ngcontent-%COMP%] {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.82rem;\n}\n.hist-detail-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  position: sticky;\n  top: 0;\n  background: #f1f5f9;\n  color: #334155;\n  font-weight: 700;\n  text-align: left;\n  padding: 9px 10px;\n  border-bottom: 1px solid #cbd5e1;\n  white-space: nowrap;\n}\n.hist-detail-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  padding: 8px 10px;\n  border-bottom: 1px solid #f1f5f9;\n  color: #1e293b;\n  vertical-align: middle;\n}\n.hist-detail-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr.row-blocked[_ngcontent-%COMP%] {\n  background: #fffbeb;\n}\n.estado-badge[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-size: 0.74rem;\n  font-weight: 600;\n  white-space: nowrap;\n}\n.badge-ok[_ngcontent-%COMP%] {\n  background: #dcfce7;\n  color: #166534;\n}\n.badge-blocked[_ngcontent-%COMP%] {\n  background: #fef3c7;\n  color: #92400e;\n  border: 1px solid #fcd34d;\n}\n.campo-tag[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 6px;\n  border-radius: 5px;\n  background: #f1f5f9;\n  color: #334155;\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    monospace;\n  font-size: 0.76rem;\n  font-weight: 600;\n}\n.mono-cell[_ngcontent-%COMP%] {\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    monospace;\n  white-space: nowrap;\n}\n.paciente-cell[_ngcontent-%COMP%] {\n  max-width: 190px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.valor-previo[_ngcontent-%COMP%] {\n  color: #64748b;\n  text-decoration: line-through;\n}\n.valor-nuevo[_ngcontent-%COMP%] {\n  color: #0f172a;\n  font-weight: 600;\n}\n.hist-loading[_ngcontent-%COMP%], \n.hist-empty[_ngcontent-%COMP%] {\n  padding: 28px 18px;\n  text-align: center;\n  color: #64748b;\n  font-size: 0.88rem;\n}\n.hist-modal-footer[_ngcontent-%COMP%] {\n  padding: 12px 22px;\n  border-top: 1px solid #e2e8f0;\n  background: #f8fafc;\n  display: flex;\n  justify-content: flex-end;\n}\n.btn-hist-cerrar[_ngcontent-%COMP%] {\n  padding: 7px 18px;\n  border-radius: 8px;\n  border: 1px solid #cbd5e1;\n  background: #ffffff;\n  color: #334155;\n  font-weight: 600;\n  cursor: pointer;\n}\n.btn-hist-cerrar[_ngcontent-%COMP%]:hover {\n  background: #f1f5f9;\n}\n@media (max-width: 900px) {\n  .hist-body-split[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n    grid-template-rows: 240px 1fr;\n  }\n  .hist-master-col[_ngcontent-%COMP%] {\n    border-right: none;\n    border-bottom: 1px solid #e2e8f0;\n  }\n}\n/*# sourceMappingURL=historial-modificaciones-modal.component.css.map */'], changeDetection: 0 });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HistorialModificacionesModalComponent, [{
    type: Component,
    args: [{ selector: "app-historial-modificaciones-modal", standalone: true, imports: [CommonModule, FormsModule], changeDetection: ChangeDetectionStrategy.OnPush, template: `<div class="hist-modal-backdrop" *ngIf="visible" (click)="onCerrar()">
  <div class="hist-modal-dialog" (click)="$event.stopPropagation()">

    <div class="hist-modal-header">
      <div class="hist-title-group">
        <span class="hist-icon">\u{1F4CB}</span>
        <div>
          <h3 class="hist-title">
            Historial de Modificaciones desde Gesti\xF3n
            <span class="hist-comprobante-chip" *ngIf="comprobanteTitulo">{{ comprobanteTitulo }}</span>
          </h3>
          <span class="hist-subtitle">
            Trazabilidad de actualizaciones en <code>amb_liquidado</code> y alertas bloqueadas por NC/ND
          </span>
        </div>
      </div>
      <button type="button" class="btn-close-hist" (click)="onCerrar()" title="Cerrar">\u2715</button>
    </div>

    <!-- Barra de filtros superiores -->
    <div class="hist-filters-bar">
      <div class="hist-filter-field">
        <label for="hist-origen">Origen</label>
        <select id="hist-origen" [(ngModel)]="filtroOrigen" (change)="cargarHistorial()">
          <option value="TODOS">Todos</option>
          <option value="SYNC_AUTO">Cron Nocturno</option>
          <option value="SYNC_MANUAL">Sync Manual</option>
          <option value="FACTURA_MANUAL">Refresco Factura</option>
          <option value="AMB_LEGACY_MANUAL">Saneamiento Amb. OPEN</option>
          <option value="SQL_MANUAL">Script SQL</option>
        </select>
      </div>

      <div class="hist-filter-field">
        <label for="hist-desde">Desde</label>
        <input id="hist-desde" type="date" [(ngModel)]="filtroFechaDesde" (change)="cargarHistorial()">
      </div>

      <div class="hist-filter-field">
        <label for="hist-hasta">Hasta</label>
        <input id="hist-hasta" type="date" [(ngModel)]="filtroFechaHasta" (change)="cargarHistorial()">
      </div>

      <label class="hist-checkbox-label">
        <input type="checkbox" [(ngModel)]="soloConAlertas" (change)="cargarHistorial()">
        <span>Solo con alertas NC/ND</span>
      </label>

      <button type="button" class="btn-hist-buscar" (click)="cargarHistorial()" [disabled]="cargandoLotes">
        {{ cargandoLotes ? 'Consultando...' : 'Actualizar' }}
      </button>
    </div>

    <div class="hist-error-banner" *ngIf="errorCarga">
      \u26A0\uFE0F {{ errorCarga }}
    </div>

    <!-- Cuerpo Maestro-Detalle -->
    <div class="hist-body-split">

      <!-- Columna Izquierda: Ejecuciones -->
      <aside class="hist-master-col">
        <div class="hist-col-header">
          <strong>Ejecuciones ({{ lotes.length }})</strong>
        </div>

        <div class="hist-loading" *ngIf="cargandoLotes">
          Cargando historial...
        </div>

        <div class="hist-empty" *ngIf="!cargandoLotes && lotes.length === 0">
          No se registran modificaciones con los filtros actuales.
        </div>

        <div class="hist-lotes-list" *ngIf="!cargandoLotes && lotes.length > 0">
          <button type="button"
                  class="hist-lote-card"
                  *ngFor="let lote of lotes"
                  [class.activo]="loteSeleccionado?.id === lote.id"
                  (click)="seleccionarLote(lote)">
            <div class="lote-top-row">
              <span class="lote-id">#{{ lote.id }}</span>
              <span class="lote-origen-badge" [attr.data-origen]="lote.origen">
                {{ etiquetaOrigen(lote.origen) }}
              </span>
              <span class="lote-fecha">{{ lote.fechaHora | date:'dd/MM/yyyy HH:mm' }}</span>
            </div>

            <div class="lote-meta-row">
              <span class="lote-scope" *ngIf="lote.comprobante">{{ lote.comprobante }}</span>
              <span class="lote-scope" *ngIf="!lote.comprobante">Proceso anual {{ lote.anioProcesado || '' }}</span>
              <span class="lote-user" *ngIf="lote.usuario">por {{ lote.usuario }}</span>
            </div>

            <div class="lote-chips-row">
              <span class="chip-stat chip-ok">{{ lote.cantidadPrestaciones }} prest.</span>
              <span class="chip-stat chip-neutral">{{ lote.cantidadCambios }} campos</span>
              <span class="chip-stat chip-warn" *ngIf="lote.cantidadBloqueadas > 0">
                \u26A0\uFE0F {{ lote.cantidadBloqueadas }} bloq. NC/ND
              </span>
            </div>
          </button>
        </div>
      </aside>

      <!-- Columna Derecha: Detalle de campos -->
      <section class="hist-detail-col">
        <div class="hist-detail-toolbar" *ngIf="loteSeleccionado">
          <div class="detail-filters-left">
            <div class="estado-pills">
              <button type="button" class="pill-btn" [class.active]="filtroEstadoDetalle === 'TODOS'"
                      (click)="filtroEstadoDetalle = 'TODOS'">
                Todos ({{ detalles.length }})
              </button>
              <button type="button" class="pill-btn" [class.active]="filtroEstadoDetalle === 'APLICADA'"
                      (click)="filtroEstadoDetalle = 'APLICADA'">
                Aplicadas ({{ detalles.length - totalBloqueadasEnDetalle }})
              </button>
              <button type="button" class="pill-btn" *ngIf="totalAplicadasConNcNdEnDetalle > 0"
                      [class.active]="filtroEstadoDetalle === 'APLICADA_CON_NC_ND'"
                      (click)="filtroEstadoDetalle = 'APLICADA_CON_NC_ND'">
                Con NC/ND ({{ totalAplicadasConNcNdEnDetalle }})
              </button>
              <button type="button" class="pill-btn pill-warn" [class.active]="filtroEstadoDetalle === 'BLOQUEADA_NC_ND'"
                      (click)="filtroEstadoDetalle = 'BLOQUEADA_NC_ND'">
                \u26A0\uFE0F Bloqueadas NC/ND ({{ totalBloqueadasEnDetalle }})
              </button>
            </div>

            <input type="text"
                   class="detail-search-input"
                   [(ngModel)]="filtroTextoDetalle"
                   placeholder="Filtrar por paciente, idregistro, campo, valor...">
          </div>

          <button type="button"
                  class="btn-hist-excel"
                  (click)="exportarDetalleExcel()"
                  [disabled]="detallesFiltrados.length === 0 || exportandoExcel">
            {{ exportandoExcel ? 'Generando...' : '\u{1F4CA} Exportar Excel' }}
          </button>
        </div>

        <div class="hist-obs-bar" *ngIf="loteSeleccionado?.observaciones">
          {{ loteSeleccionado?.observaciones }}
        </div>

        <div class="hist-loading" *ngIf="cargandoDetalle">
          Cargando detalle de cambios...
        </div>

        <div class="hist-empty" *ngIf="!cargandoDetalle && !loteSeleccionado">
          Seleccion\xE1 una ejecuci\xF3n a la izquierda para inspeccionar el detalle.
        </div>

        <div class="hist-empty" *ngIf="!cargandoDetalle && loteSeleccionado && detallesFiltrados.length === 0">
          No hay registros de detalle que coincidan con el filtro seleccionado.
        </div>

        <div class="hist-detail-table-wrap" *ngIf="!cargandoDetalle && detallesFiltrados.length > 0">
          <table class="hist-detail-table">
            <thead>
              <tr>
                <th>Estado</th>
                <th>Comprobante</th>
                <th>ID Reg.</th>
                <th>Fecha</th>
                <th>Paciente</th>
                <th>Campo</th>
                <th>Valor Previo</th>
                <th>Valor Nuevo</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let d of detallesFiltrados" [class.row-blocked]="d.estado === 'BLOQUEADA_NC_ND'">
                <td>
                  <span class="estado-badge" [class.badge-blocked]="d.estado === 'BLOQUEADA_NC_ND'" [class.badge-ok]="d.estado !== 'BLOQUEADA_NC_ND'">
                    {{ etiquetaEstadoDetalle(d.estado) }}
                  </span>
                </td>
                <td class="mono-cell">{{ d.comprobante || '-' }}</td>
                <td class="mono-cell">{{ d.idregistro ?? '-' }}</td>
                <td>{{ d.fechaPrestacion ? (d.fechaPrestacion | date:'dd/MM/yyyy') : '-' }}</td>
                <td class="paciente-cell" [title]="d.paciente || ''">{{ d.paciente || '-' }}</td>
                <td><span class="campo-tag">{{ d.tipoModificacion }}</span></td>
                <td class="valor-previo">{{ d.valorPrevio || '\u2014' }}</td>
                <td class="valor-nuevo">{{ d.valorNuevo || '\u2014' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <div class="hist-modal-footer">
      <button type="button" class="btn-hist-cerrar" (click)="onCerrar()">Cerrar</button>
    </div>
  </div>
</div>
`, styles: ['/* src/app/features/admin/historial-modificaciones-modal.component.css */\n.hist-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  background: rgba(15, 23, 42, 0.55);\n  -webkit-backdrop-filter: blur(2px);\n  backdrop-filter: blur(2px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 1200;\n  padding: 20px;\n}\n.hist-modal-dialog {\n  background: #ffffff;\n  border-radius: 14px;\n  border: 1px solid #e2e8f0;\n  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);\n  width: min(1320px, 96vw);\n  height: min(86vh, 840px);\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  font-family:\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    sans-serif;\n}\n.hist-modal-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 16px 22px;\n  background:\n    linear-gradient(\n      135deg,\n      #f8fafc,\n      #eff6ff);\n  border-bottom: 1px solid #e2e8f0;\n}\n.hist-title-group {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.hist-icon {\n  font-size: 1.5rem;\n}\n.hist-title {\n  margin: 0;\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #0f172a;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.hist-comprobante-chip {\n  font-size: 0.78rem;\n  font-weight: 600;\n  padding: 2px 10px;\n  border-radius: 999px;\n  background:\n    linear-gradient(\n      135deg,\n      #4f46e5,\n      #7c3aed);\n  color: #ffffff;\n}\n.hist-subtitle {\n  font-size: 0.84rem;\n  color: #475569;\n}\n.btn-close-hist {\n  border: none;\n  background: #f1f5f9;\n  color: #475569;\n  width: 34px;\n  height: 34px;\n  border-radius: 8px;\n  cursor: pointer;\n  font-size: 1rem;\n  font-weight: 600;\n}\n.btn-close-hist:hover {\n  background: #e2e8f0;\n  color: #0f172a;\n}\n.hist-filters-bar {\n  display: flex;\n  align-items: flex-end;\n  gap: 14px;\n  flex-wrap: wrap;\n  padding: 12px 22px;\n  background: #f8fafc;\n  border-bottom: 1px solid #e2e8f0;\n}\n.hist-filter-field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n.hist-filter-field label {\n  font-size: 0.75rem;\n  font-weight: 600;\n  color: #475569;\n}\n.hist-filter-field select,\n.hist-filter-field input {\n  padding: 6px 10px;\n  border: 1px solid #cbd5e1;\n  border-radius: 7px;\n  font-size: 0.85rem;\n  color: #0f172a;\n  background: #ffffff;\n}\n.hist-checkbox-label {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 0.84rem;\n  font-weight: 600;\n  color: #92400e;\n  background: #fef3c7;\n  padding: 7px 12px;\n  border-radius: 8px;\n  border: 1px solid #fcd34d;\n  cursor: pointer;\n}\n.btn-hist-buscar {\n  margin-left: auto;\n  padding: 7px 16px;\n  border-radius: 8px;\n  border: none;\n  background: #2563eb;\n  color: #ffffff;\n  font-weight: 600;\n  font-size: 0.85rem;\n  cursor: pointer;\n}\n.btn-hist-buscar:hover:not(:disabled) {\n  background: #1d4ed8;\n}\n.btn-hist-buscar:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n.hist-error-banner {\n  padding: 10px 22px;\n  background: #fef2f2;\n  color: #b91c1c;\n  border-bottom: 1px solid #fecaca;\n  font-size: 0.86rem;\n  font-weight: 500;\n}\n.hist-body-split {\n  display: grid;\n  grid-template-columns: 340px 1fr;\n  flex: 1;\n  min-height: 0;\n  overflow: hidden;\n}\n.hist-master-col {\n  border-right: 1px solid #e2e8f0;\n  background: #f5f7fa;\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n}\n.hist-col-header {\n  padding: 10px 14px;\n  font-size: 0.82rem;\n  color: #475569;\n  border-bottom: 1px solid #e2e8f0;\n  background: #f8fafc;\n}\n.hist-lotes-list {\n  overflow-y: auto;\n  padding: 10px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n.hist-lote-card {\n  width: 100%;\n  text-align: left;\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 10px;\n  padding: 10px 12px;\n  cursor: pointer;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  transition: box-shadow 0.15s ease, border-color 0.15s ease;\n}\n.hist-lote-card:hover {\n  border-color: #93c5fd;\n  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.08);\n}\n.hist-lote-card.activo {\n  border-color: #2563eb;\n  background: #eff6ff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.lote-top-row {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 0.78rem;\n}\n.lote-id {\n  font-weight: 700;\n  color: #0f172a;\n}\n.lote-origen-badge {\n  padding: 1px 7px;\n  border-radius: 6px;\n  font-size: 0.72rem;\n  font-weight: 600;\n  background: #e2e8f0;\n  color: #334155;\n}\n.lote-origen-badge[data-origen=SYNC_AUTO] {\n  background: #dbeafe;\n  color: #1d4ed8;\n}\n.lote-origen-badge[data-origen=FACTURA_MANUAL] {\n  background: #ede9fe;\n  color: #6d28d9;\n}\n.lote-fecha {\n  margin-left: auto;\n  color: #64748b;\n}\n.lote-meta-row {\n  display: flex;\n  justify-content: space-between;\n  font-size: 0.82rem;\n  color: #1e293b;\n}\n.lote-scope {\n  font-weight: 600;\n}\n.lote-user {\n  color: #64748b;\n  font-size: 0.76rem;\n}\n.lote-chips-row {\n  display: flex;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n.chip-stat {\n  font-size: 0.72rem;\n  font-weight: 600;\n  padding: 2px 8px;\n  border-radius: 999px;\n}\n.chip-ok {\n  background: #dcfce7;\n  color: #166534;\n}\n.chip-neutral {\n  background: #f1f5f9;\n  color: #475569;\n}\n.chip-warn {\n  background: #fef3c7;\n  color: #92400e;\n}\n.hist-detail-col {\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n  background: #ffffff;\n}\n.hist-detail-toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n  padding: 10px 16px;\n  border-bottom: 1px solid #e2e8f0;\n}\n.detail-filters-left {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  flex: 1;\n}\n.estado-pills {\n  display: flex;\n  gap: 6px;\n}\n.pill-btn {\n  border: 1px solid #cbd5e1;\n  background: #ffffff;\n  color: #475569;\n  padding: 5px 10px;\n  border-radius: 7px;\n  font-size: 0.78rem;\n  font-weight: 600;\n  cursor: pointer;\n}\n.pill-btn.active {\n  background: #2563eb;\n  border-color: #2563eb;\n  color: #ffffff;\n}\n.pill-btn.pill-warn.active {\n  background: #d97706;\n  border-color: #d97706;\n  color: #ffffff;\n}\n.detail-search-input {\n  flex: 1;\n  min-width: 200px;\n  padding: 6px 10px;\n  border: 1px solid #cbd5e1;\n  border-radius: 7px;\n  font-size: 0.83rem;\n}\n.btn-hist-excel {\n  padding: 6px 13px;\n  border-radius: 7px;\n  border: 1px solid #10b981;\n  background: #ecfdf5;\n  color: #065f46;\n  font-weight: 600;\n  font-size: 0.82rem;\n  cursor: pointer;\n}\n.btn-hist-excel:hover:not(:disabled) {\n  background: #d1fae5;\n}\n.btn-hist-excel:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.hist-obs-bar {\n  padding: 8px 16px;\n  font-size: 0.82rem;\n  color: #334155;\n  background: #f8fafc;\n  border-bottom: 1px solid #e2e8f0;\n}\n.hist-detail-table-wrap {\n  flex: 1;\n  overflow: auto;\n}\n.hist-detail-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.82rem;\n}\n.hist-detail-table thead th {\n  position: sticky;\n  top: 0;\n  background: #f1f5f9;\n  color: #334155;\n  font-weight: 700;\n  text-align: left;\n  padding: 9px 10px;\n  border-bottom: 1px solid #cbd5e1;\n  white-space: nowrap;\n}\n.hist-detail-table tbody td {\n  padding: 8px 10px;\n  border-bottom: 1px solid #f1f5f9;\n  color: #1e293b;\n  vertical-align: middle;\n}\n.hist-detail-table tbody tr.row-blocked {\n  background: #fffbeb;\n}\n.estado-badge {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-size: 0.74rem;\n  font-weight: 600;\n  white-space: nowrap;\n}\n.badge-ok {\n  background: #dcfce7;\n  color: #166534;\n}\n.badge-blocked {\n  background: #fef3c7;\n  color: #92400e;\n  border: 1px solid #fcd34d;\n}\n.campo-tag {\n  display: inline-block;\n  padding: 2px 6px;\n  border-radius: 5px;\n  background: #f1f5f9;\n  color: #334155;\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    monospace;\n  font-size: 0.76rem;\n  font-weight: 600;\n}\n.mono-cell {\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    monospace;\n  white-space: nowrap;\n}\n.paciente-cell {\n  max-width: 190px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.valor-previo {\n  color: #64748b;\n  text-decoration: line-through;\n}\n.valor-nuevo {\n  color: #0f172a;\n  font-weight: 600;\n}\n.hist-loading,\n.hist-empty {\n  padding: 28px 18px;\n  text-align: center;\n  color: #64748b;\n  font-size: 0.88rem;\n}\n.hist-modal-footer {\n  padding: 12px 22px;\n  border-top: 1px solid #e2e8f0;\n  background: #f8fafc;\n  display: flex;\n  justify-content: flex-end;\n}\n.btn-hist-cerrar {\n  padding: 7px 18px;\n  border-radius: 8px;\n  border: 1px solid #cbd5e1;\n  background: #ffffff;\n  color: #334155;\n  font-weight: 600;\n  cursor: pointer;\n}\n.btn-hist-cerrar:hover {\n  background: #f1f5f9;\n}\n@media (max-width: 900px) {\n  .hist-body-split {\n    grid-template-columns: 1fr;\n    grid-template-rows: 240px 1fr;\n  }\n  .hist-master-col {\n    border-right: none;\n    border-bottom: 1px solid #e2e8f0;\n  }\n}\n/*# sourceMappingURL=historial-modificaciones-modal.component.css.map */\n'] }]
  }], null, { visible: [{
    type: Input
  }], idCabeceraFiltro: [{
    type: Input
  }], comprobanteTitulo: [{
    type: Input
  }], idModificacionInicial: [{
    type: Input
  }], cerrar: [{
    type: Output
  }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(HistorialModificacionesModalComponent, { className: "HistorialModificacionesModalComponent", filePath: "src/app/features/admin/historial-modificaciones-modal.component.ts", lineNumber: 26 });
})();

// src/app/features/admin/equivalencias-codigos-modal.component.ts
function EquivalenciasCodigosModalComponent_div_0__svg_svg_74_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 48);
    \u0275\u0275element(1, "use", 80);
    \u0275\u0275elementEnd();
  }
}
function EquivalenciasCodigosModalComponent_div_0__svg_svg_75_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 81);
    \u0275\u0275element(1, "use", 69);
    \u0275\u0275elementEnd();
  }
}
function EquivalenciasCodigosModalComponent_div_0__svg_svg_85_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 48);
    \u0275\u0275element(1, "use", 82);
    \u0275\u0275elementEnd();
  }
}
function EquivalenciasCodigosModalComponent_div_0__svg_svg_86_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 48);
    \u0275\u0275element(1, "use", 49);
    \u0275\u0275elementEnd();
  }
}
function EquivalenciasCodigosModalComponent_div_0_div_89_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 83);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 48);
    \u0275\u0275element(2, "use", 84);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.errorMsg);
  }
}
function EquivalenciasCodigosModalComponent_div_0_div_90_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 85);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 48);
    \u0275\u0275element(2, "use", 86);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.exitoMsg);
  }
}
function EquivalenciasCodigosModalComponent_div_0_div_91__svg_svg_32_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 48);
    \u0275\u0275element(1, "use", 106);
    \u0275\u0275elementEnd();
  }
}
function EquivalenciasCodigosModalComponent_div_0_div_91__svg_svg_33_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 81);
    \u0275\u0275element(1, "use", 69);
    \u0275\u0275elementEnd();
  }
}
function EquivalenciasCodigosModalComponent_div_0_div_91_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 87)(1, "h4", 88);
    \u0275\u0275text(2, "Nueva Regla de Equivalencia Manual (nunca es pisada por Gesti\xF3n)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 89)(4, "div", 90)(5, "label", 91);
    \u0275\u0275text(6, "C\xF3digo Cobertura *");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "input", 92);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_div_91_Template_input_ngModelChange_7_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevaRegla.codigoCobertura, $event) || (ctx_r1.nuevaRegla.codigoCobertura = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "div", 90)(9, "label", 93);
    \u0275\u0275text(10, "C\xF3digo Instituci\xF3n (PDF/Excel) *");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "input", 94);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_div_91_Template_input_ngModelChange_11_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevaRegla.codigoInstitucion, $event) || (ctx_r1.nuevaRegla.codigoInstitucion = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(12, "div", 90)(13, "label", 95);
    \u0275\u0275text(14, "C\xF3digo Interno Cl\xEDnica *");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "input", 96);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_div_91_Template_input_ngModelChange_15_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevaRegla.codigoInterno, $event) || (ctx_r1.nuevaRegla.codigoInterno = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(16, "div", 90)(17, "label", 97);
    \u0275\u0275text(18, "Especialidad (opcional)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "input", 98);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_div_91_Template_input_ngModelChange_19_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevaRegla.especialidad, $event) || (ctx_r1.nuevaRegla.especialidad = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(20, "div", 90)(21, "label", 99);
    \u0275\u0275text(22, "Descripci\xF3n Instituci\xF3n (opcional)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "input", 100);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_div_91_Template_input_ngModelChange_23_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevaRegla.descripcionInstitucion, $event) || (ctx_r1.nuevaRegla.descripcionInstitucion = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(24, "div", 90)(25, "label", 101);
    \u0275\u0275text(26, "Descripci\xF3n Interna (opcional)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(27, "input", 102);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_div_91_Template_input_ngModelChange_27_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevaRegla.descripcionInterna, $event) || (ctx_r1.nuevaRegla.descripcionInterna = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(28, "div", 103)(29, "button", 104);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_div_91_Template_button_click_29_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.toggleFormularioAlta());
    });
    \u0275\u0275text(30, "Cancelar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(31, "button", 105);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_div_91_Template_button_click_31_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.guardarNuevaManual());
    });
    \u0275\u0275template(32, EquivalenciasCodigosModalComponent_div_0_div_91__svg_svg_32_Template, 2, 0, "svg", 65)(33, EquivalenciasCodigosModalComponent_div_0_div_91__svg_svg_33_Template, 2, 0, "svg", 66);
    \u0275\u0275elementStart(34, "span");
    \u0275\u0275text(35);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(7);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevaRegla.codigoCobertura);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevaRegla.codigoInstitucion);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevaRegla.codigoInterno);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevaRegla.especialidad);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevaRegla.descripcionInstitucion);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevaRegla.descripcionInterna);
    \u0275\u0275advance(4);
    \u0275\u0275property("disabled", ctx_r1.guardando);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.guardando);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.guardando);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.guardando ? "Guardando..." : "Guardar Equivalencia");
  }
}
function EquivalenciasCodigosModalComponent_div_0_div_93_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 107);
    \u0275\u0275element(1, "div", 108);
    \u0275\u0275elementStart(2, "span");
    \u0275\u0275text(3, "Cargando equivalencias...");
    \u0275\u0275elementEnd()();
  }
}
function EquivalenciasCodigosModalComponent_div_0_table_94_tr_22_small_23_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "small");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const eq_r5 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(eq_r5.usuario);
  }
}
function EquivalenciasCodigosModalComponent_div_0_table_94_tr_22__svg_svg_26_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 48);
    \u0275\u0275element(1, "use", 127);
    \u0275\u0275elementEnd();
  }
}
function EquivalenciasCodigosModalComponent_div_0_table_94_tr_22__svg_svg_27_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 81);
    \u0275\u0275element(1, "use", 69);
    \u0275\u0275elementEnd();
  }
}
function EquivalenciasCodigosModalComponent_div_0_table_94_tr_22_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "tr")(1, "td")(2, "strong", 117);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(4, "td")(5, "code", 118);
    \u0275\u0275text(6);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "td", 119);
    \u0275\u0275text(8);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "td")(10, "code", 120);
    \u0275\u0275text(11);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(12, "td", 119);
    \u0275\u0275text(13);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "td", 121);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "td", 122)(17, "span", 123);
    \u0275\u0275text(18);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(19, "td", 124)(20, "span", 125);
    \u0275\u0275text(21);
    \u0275\u0275pipe(22, "date");
    \u0275\u0275elementEnd();
    \u0275\u0275template(23, EquivalenciasCodigosModalComponent_div_0_table_94_tr_22_small_23_Template, 2, 1, "small", 116);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(24, "td", 122)(25, "button", 126);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_table_94_tr_22_Template_button_click_25_listener() {
      const eq_r5 = \u0275\u0275restoreView(_r4).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.eliminarRegla(eq_r5));
    });
    \u0275\u0275template(26, EquivalenciasCodigosModalComponent_div_0_table_94_tr_22__svg_svg_26_Template, 2, 0, "svg", 65)(27, EquivalenciasCodigosModalComponent_div_0_table_94_tr_22__svg_svg_27_Template, 2, 0, "svg", 66);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const eq_r5 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(eq_r5.codigoCobertura);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(eq_r5.codigoInstitucion);
    \u0275\u0275advance();
    \u0275\u0275property("title", eq_r5.descripcionInstitucion || "");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(eq_r5.descripcionInstitucion || "-");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(eq_r5.codigoInterno);
    \u0275\u0275advance();
    \u0275\u0275property("title", eq_r5.descripcionInterna || "");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(eq_r5.descripcionInterna || "-");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(eq_r5.especialidad || "Todas");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("eq-badge-manual", eq_r5.origen === "MANUAL")("eq-badge-gestion", eq_r5.origen !== "MANUAL");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", eq_r5.origen, " ");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(eq_r5.fechaActualizacion ? \u0275\u0275pipeBind2(22, 18, eq_r5.fechaActualizacion, "dd/MM/yyyy HH:mm") : "-");
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", eq_r5.usuario);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.eliminandoId === eq_r5.id);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.eliminandoId !== eq_r5.id);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.eliminandoId === eq_r5.id);
  }
}
function EquivalenciasCodigosModalComponent_div_0_table_94_tr_23_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 128);
    \u0275\u0275text(2, " No se encontraron equivalencias activas con los filtros actuales. ");
    \u0275\u0275elementEnd()();
  }
}
function EquivalenciasCodigosModalComponent_div_0_table_94_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "table", 109)(1, "thead")(2, "tr")(3, "th", 110);
    \u0275\u0275text(4, "Cobertura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "th", 111);
    \u0275\u0275text(6, "C\xF3d. Instituci\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "th");
    \u0275\u0275text(8, "Desc. Instituci\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "th", 112);
    \u0275\u0275text(10, "C\xF3d. Interno");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "th");
    \u0275\u0275text(12, "Desc. Interna");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "th", 111);
    \u0275\u0275text(14, "Especialidad");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "th", 113);
    \u0275\u0275text(16, "Origen");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "th", 112);
    \u0275\u0275text(18, "Actualizado");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "th", 114);
    \u0275\u0275text(20, "Acci\xF3n");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(21, "tbody");
    \u0275\u0275template(22, EquivalenciasCodigosModalComponent_div_0_table_94_tr_22_Template, 28, 21, "tr", 115)(23, EquivalenciasCodigosModalComponent_div_0_table_94_tr_23_Template, 3, 0, "tr", 116);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(22);
    \u0275\u0275property("ngForOf", ctx_r1.equivalencias);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.equivalencias.length === 0);
  }
}
function EquivalenciasCodigosModalComponent_div_0_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 1);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.onCerrar());
    });
    \u0275\u0275elementStart(1, "div", 2);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(2, "svg", 3)(3, "defs")(4, "symbol", 4);
    \u0275\u0275element(5, "path", 5)(6, "path", 6)(7, "path", 7)(8, "path", 8);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "symbol", 9);
    \u0275\u0275element(10, "path", 10)(11, "path", 11);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "symbol", 12);
    \u0275\u0275element(13, "circle", 13)(14, "path", 14);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "symbol", 15);
    \u0275\u0275element(16, "path", 16)(17, "path", 17);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "symbol", 18);
    \u0275\u0275element(19, "path", 19)(20, "path", 20)(21, "path", 21)(22, "path", 22);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "symbol", 23);
    \u0275\u0275element(24, "path", 24)(25, "path", 25)(26, "path", 26);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(27, "symbol", 27);
    \u0275\u0275element(28, "path", 28)(29, "path", 29)(30, "path", 30)(31, "line", 31)(32, "line", 32);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(33, "symbol", 33);
    \u0275\u0275element(34, "path", 34)(35, "path", 35)(36, "path", 36);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(37, "symbol", 37);
    \u0275\u0275element(38, "circle", 38)(39, "path", 39);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(40, "header", 40)(41, "div", 41)(42, "div", 42);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(43, "svg", 43);
    \u0275\u0275element(44, "use", 44);
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(45, "div")(46, "h3", 45);
    \u0275\u0275text(47, "Equivalencias de C\xF3digos de Prestaciones");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(48, "span", 46);
    \u0275\u0275text(49, " Cat\xE1logo bidireccional instituci\xF3n \u2194 c\xF3digo interno cl\xEDnica (Gesti\xF3n + reglas manuales persistentes) ");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(50, "button", 47);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_Template_button_click_50_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.onCerrar());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(51, "svg", 48);
    \u0275\u0275element(52, "use", 49);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(53, "div", 50)(54, "div", 51)(55, "div", 52)(56, "label", 53);
    \u0275\u0275text(57, "Cobertura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(58, "input", 54);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_Template_input_ngModelChange_58_listener($event) {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroCobertura, $event) || (ctx_r1.filtroCobertura = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function EquivalenciasCodigosModalComponent_div_0_Template_input_keyup_enter_58_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarEquivalencias());
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(59, "div", 55)(60, "label", 56);
    \u0275\u0275text(61, "C\xF3digo o Descripci\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(62, "input", 57);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_Template_input_ngModelChange_62_listener($event) {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroBusqueda, $event) || (ctx_r1.filtroBusqueda = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function EquivalenciasCodigosModalComponent_div_0_Template_input_keyup_enter_62_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarEquivalencias());
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(63, "div", 58)(64, "label", 59);
    \u0275\u0275text(65, "Origen");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(66, "select", 60);
    \u0275\u0275twoWayListener("ngModelChange", function EquivalenciasCodigosModalComponent_div_0_Template_select_ngModelChange_66_listener($event) {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroOrigen, $event) || (ctx_r1.filtroOrigen = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function EquivalenciasCodigosModalComponent_div_0_Template_select_change_66_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarEquivalencias());
    });
    \u0275\u0275elementStart(67, "option", 61);
    \u0275\u0275text(68, "Todos");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(69, "option", 62);
    \u0275\u0275text(70, "Solo Manuales");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(71, "option", 63);
    \u0275\u0275text(72, "Solo Gesti\xF3n");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(73, "button", 64);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_Template_button_click_73_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarEquivalencias());
    });
    \u0275\u0275template(74, EquivalenciasCodigosModalComponent_div_0__svg_svg_74_Template, 2, 0, "svg", 65)(75, EquivalenciasCodigosModalComponent_div_0__svg_svg_75_Template, 2, 0, "svg", 66);
    \u0275\u0275elementStart(76, "span");
    \u0275\u0275text(77);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(78, "div", 67)(79, "button", 68);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_Template_button_click_79_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.sincronizarDesdeGestion());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(80, "svg", 48);
    \u0275\u0275element(81, "use", 69);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(82, "span");
    \u0275\u0275text(83);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(84, "button", 70);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_Template_button_click_84_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleFormularioAlta());
    });
    \u0275\u0275template(85, EquivalenciasCodigosModalComponent_div_0__svg_svg_85_Template, 2, 0, "svg", 65)(86, EquivalenciasCodigosModalComponent_div_0__svg_svg_86_Template, 2, 0, "svg", 65);
    \u0275\u0275elementStart(87, "span");
    \u0275\u0275text(88);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275template(89, EquivalenciasCodigosModalComponent_div_0_div_89_Template, 5, 1, "div", 71)(90, EquivalenciasCodigosModalComponent_div_0_div_90_Template, 5, 1, "div", 72)(91, EquivalenciasCodigosModalComponent_div_0_div_91_Template, 36, 10, "div", 73);
    \u0275\u0275elementStart(92, "div", 74);
    \u0275\u0275template(93, EquivalenciasCodigosModalComponent_div_0_div_93_Template, 4, 0, "div", 75)(94, EquivalenciasCodigosModalComponent_div_0_table_94_Template, 24, 2, "table", 76);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(95, "footer", 77)(96, "span", 78);
    \u0275\u0275text(97);
    \u0275\u0275pipe(98, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(99, "button", 79);
    \u0275\u0275listener("click", function EquivalenciasCodigosModalComponent_div_0_Template_button_click_99_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.onCerrar());
    });
    \u0275\u0275text(100, "Cerrar");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(58);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroCobertura);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroBusqueda);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroOrigen);
    \u0275\u0275advance(7);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargando);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.cargando ? "Buscando..." : "Buscar");
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.sincronizando);
    \u0275\u0275advance();
    \u0275\u0275classProp("eq-spin", ctx_r1.sincronizando);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.sincronizando ? "Sincronizando..." : "Sincronizar Gesti\xF3n");
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", !ctx_r1.mostrarFormularioAlta);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.mostrarFormularioAlta);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.mostrarFormularioAlta ? "Ocultar Alta" : "Nueva Manual");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.errorMsg);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.exitoMsg);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.mostrarFormularioAlta);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.cargando);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargando);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(" Mostrando ", \u0275\u0275pipeBind1(98, 20, ctx_r1.equivalencias.length), " equivalencia(s) activa(s) (m\xE1x. 200 por b\xFAsqueda). ");
  }
}
var EquivalenciasCodigosModalComponent = class _EquivalenciasCodigosModalComponent {
  adminService = inject(AdminService);
  cdr = inject(ChangeDetectorRef);
  visible = false;
  cerrar = new EventEmitter();
  actualizado = new EventEmitter();
  // Filtros
  filtroCobertura = "";
  filtroBusqueda = "";
  filtroOrigen = "TODOS";
  // Listado y estados
  cargando = false;
  sincronizando = false;
  guardando = false;
  eliminandoId = null;
  errorMsg = "";
  exitoMsg = "";
  equivalencias = [];
  // Formulario alta manual
  mostrarFormularioAlta = false;
  nuevaRegla = {
    codigoCobertura: "",
    codigoInterno: "",
    codigoInstitucion: "",
    especialidad: "",
    descripcionInterna: "",
    descripcionInstitucion: ""
  };
  ngOnChanges(changes) {
    if (changes["visible"] && this.visible) {
      this.errorMsg = "";
      this.exitoMsg = "";
      this.mostrarFormularioAlta = false;
      this.cargarEquivalencias();
    }
  }
  cargarEquivalencias() {
    this.cargando = true;
    this.errorMsg = "";
    this.cdr.markForCheck();
    this.adminService.listarEquivalenciasCodigos({
      codigoCobertura: this.filtroCobertura,
      busqueda: this.filtroBusqueda,
      origen: this.filtroOrigen,
      limite: 200
    }).subscribe({
      next: (lista) => {
        this.equivalencias = lista || [];
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.errorMsg = err?.error?.message || "No se pudo cargar el cat\xE1logo de equivalencias de c\xF3digos.";
        this.cdr.markForCheck();
      }
    });
  }
  toggleFormularioAlta() {
    this.mostrarFormularioAlta = !this.mostrarFormularioAlta;
    this.errorMsg = "";
    if (this.mostrarFormularioAlta && this.filtroCobertura.trim()) {
      this.nuevaRegla.codigoCobertura = this.filtroCobertura.trim();
    }
    this.cdr.markForCheck();
  }
  guardarNuevaManual() {
    const cob = (this.nuevaRegla.codigoCobertura || "").trim();
    const codInt = (this.nuevaRegla.codigoInterno || "").trim();
    const codInst = (this.nuevaRegla.codigoInstitucion || "").trim();
    if (!cob || !codInt || !codInst) {
      this.errorMsg = "Complet\xE1 Cobertura, C\xF3digo Interno (cl\xEDnica) y C\xF3digo Instituci\xF3n (financiador).";
      this.cdr.markForCheck();
      return;
    }
    this.guardando = true;
    this.errorMsg = "";
    this.exitoMsg = "";
    this.cdr.markForCheck();
    this.adminService.guardarEquivalenciaCodigoManual({
      codigoCobertura: cob,
      codigoInterno: codInt,
      codigoInstitucion: codInst,
      especialidad: (this.nuevaRegla.especialidad || "").trim() || void 0,
      descripcionInterna: (this.nuevaRegla.descripcionInterna || "").trim() || void 0,
      descripcionInstitucion: (this.nuevaRegla.descripcionInstitucion || "").trim() || void 0
    }).subscribe({
      next: (guardada) => {
        this.guardando = false;
        this.exitoMsg = `Equivalencia manual guardada: ${guardada.codigoInstitucion} \u2194 ${guardada.codigoInterno} (Cobertura ${guardada.codigoCobertura}).`;
        this.nuevaRegla = {
          codigoCobertura: cob,
          codigoInterno: "",
          codigoInstitucion: "",
          especialidad: "",
          descripcionInterna: "",
          descripcionInstitucion: ""
        };
        this.actualizado.emit();
        this.cargarEquivalencias();
      },
      error: (err) => {
        this.guardando = false;
        this.errorMsg = err?.error?.message || "Error al guardar la equivalencia manual.";
        this.cdr.markForCheck();
      }
    });
  }
  eliminarRegla(eq) {
    if (!eq.id || this.eliminandoId !== null)
      return;
    this.eliminandoId = eq.id;
    this.errorMsg = "";
    this.exitoMsg = "";
    this.cdr.markForCheck();
    this.adminService.eliminarEquivalenciaCodigo(eq.id).subscribe({
      next: () => {
        this.eliminandoId = null;
        this.exitoMsg = `Se elimin\xF3 la equivalencia ${eq.codigoInstitucion} \u2194 ${eq.codigoInterno} (Cobertura ${eq.codigoCobertura}).`;
        this.equivalencias = this.equivalencias.filter((item) => item.id !== eq.id);
        this.actualizado.emit();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.eliminandoId = null;
        this.errorMsg = err?.error?.message || "No se pudo eliminar la equivalencia.";
        this.cdr.markForCheck();
      }
    });
  }
  sincronizarDesdeGestion() {
    if (this.sincronizando)
      return;
    this.sincronizando = true;
    this.errorMsg = "";
    this.exitoMsg = "";
    this.cdr.markForCheck();
    this.adminService.sincronizarEquivalenciasCodigos().subscribe({
      next: (res) => {
        this.sincronizando = false;
        if (res.exito) {
          this.exitoMsg = res.mensaje || `Sincronizadas ${res.totalSincronizadasGestion} equivalencias de Gesti\xF3n (${res.totalManualesPreservadas} manuales preservadas).`;
          this.actualizado.emit();
          this.cargarEquivalencias();
        } else {
          this.errorMsg = res.mensaje || "No se pudo sincronizar equivalencias desde Gesti\xF3n.";
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.sincronizando = false;
        this.errorMsg = err?.error?.message || "Error de conexi\xF3n al sincronizar equivalencias desde Gesti\xF3n.";
        this.cdr.markForCheck();
      }
    });
  }
  onCerrar() {
    this.cerrar.emit();
  }
  static \u0275fac = function EquivalenciasCodigosModalComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _EquivalenciasCodigosModalComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _EquivalenciasCodigosModalComponent, selectors: [["app-equivalencias-codigos-modal"]], inputs: { visible: "visible" }, outputs: { cerrar: "cerrar", actualizado: "actualizado" }, features: [\u0275\u0275NgOnChangesFeature], decls: 1, vars: 1, consts: [["class", "eq-modal-backdrop", 3, "click", 4, "ngIf"], [1, "eq-modal-backdrop", 3, "click"], ["role", "dialog", "aria-modal", "true", "aria-labelledby", "eq-modal-title", 1, "eq-modal-dialog", 3, "click"], ["width", "0", "height", "0", "aria-hidden", "true", "focusable", "false", 1, "eq-sprite"], ["id", "eq-i-arrows", "viewBox", "0 0 24 24"], ["d", "M8 3 4 7l4 4"], ["d", "M4 7h16"], ["d", "m16 21 4-4-4-4"], ["d", "M20 17H4"], ["id", "eq-i-x", "viewBox", "0 0 24 24"], ["d", "M18 6 6 18"], ["d", "m6 6 12 12"], ["id", "eq-i-search", "viewBox", "0 0 24 24"], ["cx", "11", "cy", "11", "r", "8"], ["d", "m21 21-4.3-4.3"], ["id", "eq-i-plus", "viewBox", "0 0 24 24"], ["d", "M5 12h14"], ["d", "M12 5v14"], ["id", "eq-i-refresh", "viewBox", "0 0 24 24"], ["d", "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"], ["d", "M21 3v5h-5"], ["d", "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"], ["d", "M8 16H3v5"], ["id", "eq-i-save", "viewBox", "0 0 24 24"], ["d", "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"], ["d", "M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"], ["d", "M7 3v4a1 1 0 0 0 1 1h7"], ["id", "eq-i-trash", "viewBox", "0 0 24 24"], ["d", "M3 6h18"], ["d", "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"], ["d", "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"], ["x1", "10", "x2", "10", "y1", "11", "y2", "17"], ["x1", "14", "x2", "14", "y1", "11", "y2", "17"], ["id", "eq-i-alert-triangle", "viewBox", "0 0 24 24"], ["d", "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"], ["d", "M12 9v4"], ["d", "M12 17h.01"], ["id", "eq-i-check-circle", "viewBox", "0 0 24 24"], ["cx", "12", "cy", "12", "r", "10"], ["d", "m9 12 2 2 4-4"], [1, "eq-modal-header"], [1, "eq-title-group"], ["aria-hidden", "true", 1, "eq-icon-box"], [1, "eq-ico", "eq-ico-lg"], ["href", "#eq-i-arrows"], ["id", "eq-modal-title", 1, "eq-title"], [1, "eq-subtitle"], ["type", "button", "title", "Cerrar", "aria-label", "Cerrar", 1, "btn-close-eq", 3, "click"], [1, "eq-ico"], ["href", "#eq-i-x"], [1, "eq-filters-bar"], [1, "eq-filters-left"], [1, "eq-filter-field", "eq-field-cob"], ["for", "eq-filtro-cob"], ["id", "eq-filtro-cob", "type", "text", "placeholder", "Ej. 750, 443", 3, "ngModelChange", "keyup.enter", "ngModel"], [1, "eq-filter-field", "eq-field-grow"], ["for", "eq-filtro-busq"], ["id", "eq-filtro-busq", "type", "text", "placeholder", "Buscar por c\xF3digo interno, instituci\xF3n, descripci\xF3n o especialidad...", 3, "ngModelChange", "keyup.enter", "ngModel"], [1, "eq-filter-field", "eq-field-orig"], ["for", "eq-filtro-origen"], ["id", "eq-filtro-origen", 3, "ngModelChange", "change", "ngModel"], ["value", "TODOS"], ["value", "MANUAL"], ["value", "GESTION"], ["type", "button", 1, "eq-btn", "eq-btn-neutral", 3, "click", "disabled"], ["class", "eq-ico", 4, "ngIf"], ["class", "eq-ico eq-spin", 4, "ngIf"], [1, "eq-actions-right"], ["type", "button", 1, "eq-btn", "eq-btn-secondary", 3, "click", "disabled"], ["href", "#eq-i-refresh"], ["type", "button", 1, "eq-btn", "eq-btn-primary", 3, "click"], ["class", "eq-banner eq-banner-error", 4, "ngIf"], ["class", "eq-banner eq-banner-ok", 4, "ngIf"], ["class", "eq-alta-panel", 4, "ngIf"], [1, "eq-table-container"], ["class", "eq-loading", 4, "ngIf"], ["class", "eq-table", 4, "ngIf"], [1, "eq-modal-footer"], [1, "eq-count-note", "eq-num"], ["type", "button", 1, "eq-btn", "eq-btn-close-footer", 3, "click"], ["href", "#eq-i-search"], [1, "eq-ico", "eq-spin"], ["href", "#eq-i-plus"], [1, "eq-banner", "eq-banner-error"], ["href", "#eq-i-alert-triangle"], [1, "eq-banner", "eq-banner-ok"], ["href", "#eq-i-check-circle"], [1, "eq-alta-panel"], [1, "eq-alta-title"], [1, "eq-alta-grid"], [1, "eq-filter-field"], ["for", "eq-new-cob"], ["id", "eq-new-cob", "type", "text", "placeholder", "Ej. 750", 3, "ngModelChange", "ngModel"], ["for", "eq-new-inst"], ["id", "eq-new-inst", "type", "text", "placeholder", "Ej. 66.70.01 o 667001", 3, "ngModelChange", "ngModel"], ["for", "eq-new-int"], ["id", "eq-new-int", "type", "text", "placeholder", "Ej. 1000", 3, "ngModelChange", "ngModel"], ["for", "eq-new-espe"], ["id", "eq-new-espe", "type", "text", "placeholder", "Ej. LABORATORIO", 3, "ngModelChange", "ngModel"], ["for", "eq-new-desc-inst"], ["id", "eq-new-desc-inst", "type", "text", "placeholder", "Descripci\xF3n en d\xE9bito", 3, "ngModelChange", "ngModel"], ["for", "eq-new-desc-int"], ["id", "eq-new-desc-int", "type", "text", "placeholder", "Descripci\xF3n en amb_liquidado", 3, "ngModelChange", "ngModel"], [1, "eq-alta-footer"], ["type", "button", 1, "eq-btn", "eq-btn-neutral", 3, "click"], ["type", "button", 1, "eq-btn", "eq-btn-primary", 3, "click", "disabled"], ["href", "#eq-i-save"], [1, "eq-loading"], [1, "eq-spinner"], [1, "eq-table"], [2, "width", "90px"], [2, "width", "145px"], [2, "width", "135px"], [2, "width", "95px", "text-align", "center"], [2, "width", "64px", "text-align", "center"], [4, "ngFor", "ngForOf"], [4, "ngIf"], [1, "eq-cob-val", "eq-num"], [1, "eq-code", "eq-code-inst", "eq-num"], [1, "eq-desc-cell", 3, "title"], [1, "eq-code", "eq-code-int", "eq-num"], [1, "eq-text-cell"], [2, "text-align", "center"], [1, "eq-badge"], [1, "eq-meta-cell"], [1, "eq-num"], ["type", "button", "title", "Eliminar equivalencia", "aria-label", "Eliminar equivalencia", 1, "eq-btn-del", 3, "click", "disabled"], ["href", "#eq-i-trash"], ["colspan", "9", 1, "eq-empty-row"]], template: function EquivalenciasCodigosModalComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275template(0, EquivalenciasCodigosModalComponent_div_0_Template, 101, 22, "div", 0);
    }
    if (rf & 2) {
      \u0275\u0275property("ngIf", ctx.visible);
    }
  }, dependencies: [CommonModule, NgForOf, NgIf, FormsModule, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, SelectControlValueAccessor, NgControlStatus, NgModel, DecimalPipe, DatePipe], styles: ['\n.eq-sprite[_ngcontent-%COMP%] {\n  position: absolute;\n  width: 0;\n  height: 0;\n  overflow: hidden;\n}\n.eq-ico[_ngcontent-%COMP%] {\n  width: 15px;\n  height: 15px;\n  flex: none;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n.eq-ico-lg[_ngcontent-%COMP%] {\n  width: 18px;\n  height: 18px;\n}\n.eq-spin[_ngcontent-%COMP%] {\n  animation: _ngcontent-%COMP%_eq-rotate 0.85s linear infinite;\n}\n@keyframes _ngcontent-%COMP%_eq-rotate {\n  to {\n    transform: rotate(360deg);\n  }\n}\n.eq-num[_ngcontent-%COMP%] {\n  font-variant-numeric: tabular-nums;\n}\n.eq-modal-backdrop[_ngcontent-%COMP%] {\n  position: fixed;\n  inset: 0;\n  background: rgba(15, 23, 42, 0.55);\n  -webkit-backdrop-filter: blur(4px);\n  backdrop-filter: blur(4px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 1200;\n  padding: 16px;\n}\n.eq-modal-dialog[_ngcontent-%COMP%] {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25);\n  max-width: 72rem;\n  width: 100%;\n  max-height: 90vh;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  color: #0f172a;\n  font-family:\n    Inter,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    sans-serif;\n}\n.eq-modal-header[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n  padding: 16px 24px;\n  background: rgba(248, 250, 252, 0.85);\n  border-bottom: 1px solid #e2e8f0;\n  flex: none;\n}\n.eq-title-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  min-width: 0;\n}\n.eq-icon-box[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 8px;\n  border-radius: 8px;\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  color: #475569;\n  flex: none;\n}\n.eq-title[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.125rem;\n  line-height: 1.5rem;\n  font-weight: 600;\n  color: #0f172a;\n}\n.eq-subtitle[_ngcontent-%COMP%] {\n  display: block;\n  margin-top: 2px;\n  font-size: 12px;\n  line-height: 1.4;\n  color: #64748b;\n}\n.btn-close-eq[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 6px;\n  border-radius: 8px;\n  border: 0;\n  background: transparent;\n  color: #94a3b8;\n  cursor: pointer;\n  transition: background-color 0.15s, color 0.15s;\n  flex: none;\n}\n.btn-close-eq[_ngcontent-%COMP%]:hover {\n  background: #f1f5f9;\n  color: #334155;\n}\n.btn-close-eq[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: 2px;\n}\n.eq-filters-bar[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-end;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 14px 24px;\n  background: #ffffff;\n  border-bottom: 1px solid #e2e8f0;\n  flex: none;\n}\n.eq-filters-left[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-end;\n  gap: 10px;\n  flex: 1;\n  min-width: 0;\n}\n.eq-actions-right[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  flex: none;\n}\n.eq-filter-field[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n.eq-field-cob[_ngcontent-%COMP%] {\n  width: 112px;\n}\n.eq-field-grow[_ngcontent-%COMP%] {\n  flex: 1 1 240px;\n}\n.eq-field-orig[_ngcontent-%COMP%] {\n  width: 144px;\n}\n.eq-filter-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  margin-bottom: 4px;\n  font-size: 11px;\n  font-weight: 500;\n  color: #64748b;\n}\n.eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n.eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  width: 100%;\n  box-sizing: border-box;\n  padding: 8px 12px;\n  border: 1px solid #e2e8f0;\n  border-radius: 8px;\n  font-family: inherit;\n  font-size: 12px;\n  line-height: 1.4;\n  color: #1e293b;\n  background: #ffffff;\n  transition: border-color 0.15s;\n}\n.eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder {\n  color: #94a3b8;\n}\n.eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n.eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]:focus {\n  outline: none;\n  border-color: #2563eb;\n}\n.eq-btn[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 8px 14px;\n  border-radius: 8px;\n  border: 1px solid transparent;\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 1.4;\n  cursor: pointer;\n  white-space: nowrap;\n  transition:\n    background-color 0.15s,\n    border-color 0.15s,\n    color 0.15s;\n}\n.eq-btn[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.eq-btn[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: 2px;\n}\n.eq-btn-neutral[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  border-color: #e2e8f0;\n  color: #334155;\n}\n.eq-btn-neutral[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #e2e8f0;\n}\n.eq-btn-secondary[_ngcontent-%COMP%] {\n  background: #ffffff;\n  border-color: #e2e8f0;\n  color: #334155;\n}\n.eq-btn-secondary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #f8fafc;\n}\n.eq-btn-primary[_ngcontent-%COMP%] {\n  background: #2563eb;\n  border-color: #2563eb;\n  color: #ffffff;\n  padding: 8px 16px;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);\n}\n.eq-btn-primary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #1d4ed8;\n  border-color: #1d4ed8;\n}\n.eq-btn-close-footer[_ngcontent-%COMP%] {\n  background: #ffffff;\n  border-color: #cbd5e1;\n  color: #334155;\n  padding: 8px 16px;\n}\n.eq-btn-close-footer[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #f8fafc;\n}\n.eq-banner[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 24px;\n  font-size: 12px;\n  font-weight: 500;\n  border-bottom: 1px solid transparent;\n  flex: none;\n}\n.eq-banner-error[_ngcontent-%COMP%] {\n  background: #fef2f2;\n  color: #b91c1c;\n  border-bottom-color: #fecaca;\n}\n.eq-banner-ok[_ngcontent-%COMP%] {\n  background: #ecfdf5;\n  color: #047857;\n  border-bottom-color: #a7f3d0;\n}\n.eq-alta-panel[_ngcontent-%COMP%] {\n  margin: 12px 24px 0;\n  padding: 16px;\n  border-radius: 12px;\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  flex: none;\n}\n.eq-alta-title[_ngcontent-%COMP%] {\n  margin: 0 0 12px 0;\n  font-size: 13px;\n  font-weight: 600;\n  color: #0f172a;\n}\n.eq-alta-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 10px 14px;\n}\n@media (max-width: 768px) {\n  .eq-alta-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\n.eq-alta-footer[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n  margin-top: 14px;\n}\n.eq-table-container[_ngcontent-%COMP%] {\n  flex: 1;\n  min-height: 160px;\n  overflow-y: auto;\n  overflow-x: auto;\n}\n.eq-loading[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  padding: 48px 24px;\n  color: #64748b;\n  font-size: 12px;\n}\n.eq-spinner[_ngcontent-%COMP%] {\n  width: 18px;\n  height: 18px;\n  border-radius: 50%;\n  border: 2px solid #cbd5e1;\n  border-top-color: #2563eb;\n  animation: _ngcontent-%COMP%_eq-rotate 0.8s linear infinite;\n}\n.eq-table[_ngcontent-%COMP%] {\n  width: 100%;\n  border-collapse: collapse;\n}\n.eq-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  position: sticky;\n  top: 0;\n  z-index: 2;\n  background: rgba(241, 245, 249, 0.92);\n  -webkit-backdrop-filter: blur(4px);\n  backdrop-filter: blur(4px);\n  border-bottom: 1px solid #e2e8f0;\n  padding: 10px 12px;\n  text-align: left;\n  font-size: 12px;\n  font-weight: 600;\n  color: #475569;\n  white-space: nowrap;\n}\n.eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%] {\n  border-bottom: 1px solid #f1f5f9;\n  transition: background-color 0.12s;\n}\n.eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(odd) {\n  background: #ffffff;\n}\n.eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even) {\n  background: rgba(248, 250, 252, 0.55);\n}\n.eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover {\n  background: #f8fafc;\n}\n.eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  padding: 9px 12px;\n  vertical-align: middle;\n  font-size: 12px;\n  color: #334155;\n}\n.eq-cob-val[_ngcontent-%COMP%] {\n  font-weight: 600;\n  color: #0f172a;\n}\n.eq-code[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    Monaco,\n    Consolas,\n    monospace;\n  font-size: 12px;\n  font-weight: 500;\n  border: 1px solid transparent;\n}\n.eq-code-inst[_ngcontent-%COMP%] {\n  background: #f0f9ff;\n  border-color: #bae6fd;\n  color: #0369a1;\n}\n.eq-code-int[_ngcontent-%COMP%] {\n  background: #ecfdf5;\n  border-color: #a7f3d0;\n  color: #047857;\n}\n.eq-desc-cell[_ngcontent-%COMP%] {\n  max-width: 240px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: #334155;\n}\n.eq-text-cell[_ngcontent-%COMP%] {\n  color: #334155;\n}\n.eq-badge[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  border: 1px solid transparent;\n  font-size: 11px;\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n.eq-badge-manual[_ngcontent-%COMP%] {\n  background: #fffbeb;\n  border-color: #fde68a;\n  color: #b45309;\n}\n.eq-badge-gestion[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  border-color: #e2e8f0;\n  color: #475569;\n}\n.eq-meta-cell[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  font-size: 12px;\n  color: #334155;\n  white-space: nowrap;\n}\n.eq-meta-cell[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  font-size: 11px;\n  color: #94a3b8;\n}\n.eq-btn-del[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 6px;\n  border: 0;\n  border-radius: 8px;\n  background: transparent;\n  color: #94a3b8;\n  cursor: pointer;\n  transition: background-color 0.15s, color 0.15s;\n}\n.eq-btn-del[_ngcontent-%COMP%]:hover:not(:disabled) {\n  color: #e11d48;\n  background: #fff1f2;\n}\n.eq-btn-del[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.eq-btn-del[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #e11d48;\n  outline-offset: 2px;\n}\n.eq-empty-row[_ngcontent-%COMP%] {\n  text-align: center;\n  padding: 40px 16px !important;\n  color: #64748b !important;\n  font-size: 12px;\n}\n.eq-modal-footer[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 14px 24px;\n  background: rgba(248, 250, 252, 0.85);\n  border-top: 1px solid #e2e8f0;\n  flex: none;\n}\n.eq-count-note[_ngcontent-%COMP%] {\n  font-size: 12px;\n  color: #64748b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-modal-backdrop[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-modal-backdrop[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-modal-backdrop[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-modal-backdrop[_ngcontent-%COMP%] {\n  background: rgba(2, 6, 23, 0.78);\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-modal-dialog[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-modal-dialog[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-modal-dialog[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-modal-dialog[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border-color: #1e293b;\n  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-modal-header[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-modal-header[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-modal-header[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-modal-header[_ngcontent-%COMP%] {\n  background: #111827;\n  border-bottom-color: #1e293b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-icon-box[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-icon-box[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-icon-box[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-icon-box[_ngcontent-%COMP%] {\n  background: rgba(30, 41, 59, 0.8);\n  border-color: #334155;\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-title[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-title[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-title[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-title[_ngcontent-%COMP%] {\n  color: #f1f5f9;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-subtitle[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-subtitle[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-subtitle[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-subtitle[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-close-eq[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .btn-close-eq[_ngcontent-%COMP%]:hover, \n.dark[_nghost-%COMP%]   .btn-close-eq[_ngcontent-%COMP%]:hover, .dark   [_nghost-%COMP%]   .btn-close-eq[_ngcontent-%COMP%]:hover {\n  background: #1e293b;\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-filters-bar[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-filters-bar[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-filters-bar[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-filters-bar[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border-bottom-color: #1e293b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  background: #0b0f19;\n  border-color: rgba(51, 65, 85, 0.8);\n  color: #f1f5f9;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, [data-theme="dark"]   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, \n.dark[_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, .dark   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder {\n  color: #64748b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-filter-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%] {\n  background: #111827;\n  color: #f1f5f9;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-btn-neutral[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-btn-neutral[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-btn-neutral[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-btn-neutral[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .eq-btn-secondary[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-btn-secondary[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-btn-secondary[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-btn-secondary[_ngcontent-%COMP%] {\n  background: #111827;\n  border-color: #334155;\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-btn-neutral[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .eq-btn-neutral[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .eq-btn-neutral[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .eq-btn-neutral[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme="dark"][_nghost-%COMP%]   .eq-btn-secondary[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .eq-btn-secondary[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .eq-btn-secondary[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .eq-btn-secondary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #1e293b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-btn-primary[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .eq-btn-primary[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .eq-btn-primary[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .eq-btn-primary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #3b82f6;\n  border-color: #3b82f6;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-btn-close-footer[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-btn-close-footer[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-btn-close-footer[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-btn-close-footer[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-btn-close-footer[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .eq-btn-close-footer[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .eq-btn-close-footer[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .eq-btn-close-footer[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #334155;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-banner-error[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-banner-error[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-banner-error[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-banner-error[_ngcontent-%COMP%] {\n  background: rgba(76, 5, 25, 0.4);\n  color: #fda4af;\n  border-bottom-color: rgba(159, 18, 57, 0.6);\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-banner-ok[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-banner-ok[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-banner-ok[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-banner-ok[_ngcontent-%COMP%] {\n  background: rgba(2, 44, 34, 0.4);\n  color: #6ee7b7;\n  border-bottom-color: rgba(6, 95, 70, 0.6);\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-alta-panel[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-alta-panel[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-alta-panel[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-alta-panel[_ngcontent-%COMP%] {\n  background: #111827;\n  border-color: #1e293b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-alta-title[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-alta-title[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-alta-title[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-alta-title[_ngcontent-%COMP%] {\n  color: #f1f5f9;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-loading[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-loading[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-loading[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-loading[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-spinner[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-spinner[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-spinner[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-spinner[_ngcontent-%COMP%] {\n  border-color: #1e293b;\n  border-top-color: #3b82f6;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  background: #131c31;\n  border-bottom-color: #1e293b;\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%] {\n  border-bottom-color: rgba(30, 41, 59, 0.6);\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(odd), [data-theme="dark"]   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(odd), \n.dark[_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(odd), .dark   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(odd) {\n  background: #0f172a;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even), [data-theme="dark"]   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even), \n.dark[_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even), .dark   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even) {\n  background: rgba(19, 28, 49, 0.6);\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover, \n.dark[_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover, .dark   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover {\n  background: rgba(30, 41, 59, 0.4);\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .eq-desc-cell[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-desc-cell[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-desc-cell[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-desc-cell[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .eq-text-cell[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-text-cell[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-text-cell[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-text-cell[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .eq-meta-cell[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-meta-cell[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-meta-cell[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-meta-cell[_ngcontent-%COMP%] {\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-cob-val[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-cob-val[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-cob-val[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-cob-val[_ngcontent-%COMP%] {\n  color: #f1f5f9;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-code-inst[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-code-inst[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-code-inst[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-code-inst[_ngcontent-%COMP%] {\n  background: rgba(8, 47, 73, 0.5);\n  border-color: rgba(7, 89, 133, 0.6);\n  color: #7dd3fc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-code-int[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-code-int[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-code-int[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-code-int[_ngcontent-%COMP%] {\n  background: rgba(2, 44, 34, 0.5);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #6ee7b7;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-badge-manual[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-badge-manual[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-badge-manual[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-badge-manual[_ngcontent-%COMP%] {\n  background: rgba(69, 26, 3, 0.5);\n  border-color: rgba(146, 64, 14, 0.6);\n  color: #fcd34d;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-badge-gestion[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-badge-gestion[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-badge-gestion[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-badge-gestion[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-btn-del[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .eq-btn-del[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .eq-btn-del[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .eq-btn-del[_ngcontent-%COMP%]:hover:not(:disabled) {\n  color: #fb7185;\n  background: rgba(76, 5, 25, 0.4);\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-empty-row[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-empty-row[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-empty-row[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-empty-row[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-modal-footer[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-modal-footer[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-modal-footer[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-modal-footer[_ngcontent-%COMP%] {\n  background: #111827;\n  border-top-color: #1e293b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .eq-count-note[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .eq-count-note[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .eq-count-note[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .eq-count-note[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n@media (max-width: 768px) {\n  .eq-modal-header[_ngcontent-%COMP%], \n   .eq-filters-bar[_ngcontent-%COMP%], \n   .eq-modal-footer[_ngcontent-%COMP%] {\n    padding-left: 16px;\n    padding-right: 16px;\n  }\n  .eq-alta-panel[_ngcontent-%COMP%] {\n    margin-left: 16px;\n    margin-right: 16px;\n  }\n}\n/*# sourceMappingURL=equivalencias-codigos-modal.component.css.map */'], changeDetection: 0 });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(EquivalenciasCodigosModalComponent, [{
    type: Component,
    args: [{ selector: "app-equivalencias-codigos-modal", standalone: true, imports: [CommonModule, FormsModule], changeDetection: ChangeDetectionStrategy.OnPush, template: `<div class="eq-modal-backdrop" *ngIf="visible" (click)="onCerrar()">
  <div class="eq-modal-dialog" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" aria-labelledby="eq-modal-title">

    <!-- Sprite de iconos vectoriales monocrom\xE1ticos (estilo Lucide) -->
    <svg class="eq-sprite" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <symbol id="eq-i-arrows" viewBox="0 0 24 24"><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></symbol>
        <symbol id="eq-i-x" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></symbol>
        <symbol id="eq-i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></symbol>
        <symbol id="eq-i-plus" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M12 5v14"/></symbol>
        <symbol id="eq-i-refresh" viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></symbol>
        <symbol id="eq-i-save" viewBox="0 0 24 24"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/></symbol>
        <symbol id="eq-i-trash" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></symbol>
        <symbol id="eq-i-alert-triangle" viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></symbol>
        <symbol id="eq-i-check-circle" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></symbol>
      </defs>
    </svg>

    <!-- Encabezado -->
    <header class="eq-modal-header">
      <div class="eq-title-group">
        <div class="eq-icon-box" aria-hidden="true">
          <svg class="eq-ico eq-ico-lg"><use href="#eq-i-arrows"/></svg>
        </div>
        <div>
          <h3 id="eq-modal-title" class="eq-title">Equivalencias de C\xF3digos de Prestaciones</h3>
          <span class="eq-subtitle">
            Cat\xE1logo bidireccional instituci\xF3n \u2194 c\xF3digo interno cl\xEDnica (Gesti\xF3n + reglas manuales persistentes)
          </span>
        </div>
      </div>
      <button type="button" class="btn-close-eq" (click)="onCerrar()" title="Cerrar" aria-label="Cerrar">
        <svg class="eq-ico"><use href="#eq-i-x"/></svg>
      </button>
    </header>

    <!-- Barra de filtros y acciones separadas en dos grupos -->
    <div class="eq-filters-bar">
      <div class="eq-filters-left">
        <div class="eq-filter-field eq-field-cob">
          <label for="eq-filtro-cob">Cobertura</label>
          <input id="eq-filtro-cob" type="text" [(ngModel)]="filtroCobertura"
                 placeholder="Ej. 750, 443" (keyup.enter)="cargarEquivalencias()">
        </div>

        <div class="eq-filter-field eq-field-grow">
          <label for="eq-filtro-busq">C\xF3digo o Descripci\xF3n</label>
          <input id="eq-filtro-busq" type="text" [(ngModel)]="filtroBusqueda"
                 placeholder="Buscar por c\xF3digo interno, instituci\xF3n, descripci\xF3n o especialidad..."
                 (keyup.enter)="cargarEquivalencias()">
        </div>

        <div class="eq-filter-field eq-field-orig">
          <label for="eq-filtro-origen">Origen</label>
          <select id="eq-filtro-origen" [(ngModel)]="filtroOrigen" (change)="cargarEquivalencias()">
            <option value="TODOS">Todos</option>
            <option value="MANUAL">Solo Manuales</option>
            <option value="GESTION">Solo Gesti\xF3n</option>
          </select>
        </div>

        <button type="button" class="eq-btn eq-btn-neutral" (click)="cargarEquivalencias()" [disabled]="cargando">
          <svg class="eq-ico" *ngIf="!cargando"><use href="#eq-i-search"/></svg>
          <svg class="eq-ico eq-spin" *ngIf="cargando"><use href="#eq-i-refresh"/></svg>
          <span>{{ cargando ? 'Buscando...' : 'Buscar' }}</span>
        </button>
      </div>

      <div class="eq-actions-right">
        <button type="button" class="eq-btn eq-btn-secondary" (click)="sincronizarDesdeGestion()" [disabled]="sincronizando">
          <svg class="eq-ico" [class.eq-spin]="sincronizando"><use href="#eq-i-refresh"/></svg>
          <span>{{ sincronizando ? 'Sincronizando...' : 'Sincronizar Gesti\xF3n' }}</span>
        </button>

        <button type="button" class="eq-btn eq-btn-primary" (click)="toggleFormularioAlta()">
          <svg class="eq-ico" *ngIf="!mostrarFormularioAlta"><use href="#eq-i-plus"/></svg>
          <svg class="eq-ico" *ngIf="mostrarFormularioAlta"><use href="#eq-i-x"/></svg>
          <span>{{ mostrarFormularioAlta ? 'Ocultar Alta' : 'Nueva Manual' }}</span>
        </button>
      </div>
    </div>

    <!-- Mensajes de feedback -->
    <div class="eq-banner eq-banner-error" *ngIf="errorMsg">
      <svg class="eq-ico"><use href="#eq-i-alert-triangle"/></svg>
      <span>{{ errorMsg }}</span>
    </div>
    <div class="eq-banner eq-banner-ok" *ngIf="exitoMsg">
      <svg class="eq-ico"><use href="#eq-i-check-circle"/></svg>
      <span>{{ exitoMsg }}</span>
    </div>

    <!-- Formulario de Alta Manual -->
    <div class="eq-alta-panel" *ngIf="mostrarFormularioAlta">
      <h4 class="eq-alta-title">Nueva Regla de Equivalencia Manual (nunca es pisada por Gesti\xF3n)</h4>
      <div class="eq-alta-grid">
        <div class="eq-filter-field">
          <label for="eq-new-cob">C\xF3digo Cobertura *</label>
          <input id="eq-new-cob" type="text" [(ngModel)]="nuevaRegla.codigoCobertura" placeholder="Ej. 750">
        </div>
        <div class="eq-filter-field">
          <label for="eq-new-inst">C\xF3digo Instituci\xF3n (PDF/Excel) *</label>
          <input id="eq-new-inst" type="text" [(ngModel)]="nuevaRegla.codigoInstitucion" placeholder="Ej. 66.70.01 o 667001">
        </div>
        <div class="eq-filter-field">
          <label for="eq-new-int">C\xF3digo Interno Cl\xEDnica *</label>
          <input id="eq-new-int" type="text" [(ngModel)]="nuevaRegla.codigoInterno" placeholder="Ej. 1000">
        </div>
        <div class="eq-filter-field">
          <label for="eq-new-espe">Especialidad (opcional)</label>
          <input id="eq-new-espe" type="text" [(ngModel)]="nuevaRegla.especialidad" placeholder="Ej. LABORATORIO">
        </div>
        <div class="eq-filter-field">
          <label for="eq-new-desc-inst">Descripci\xF3n Instituci\xF3n (opcional)</label>
          <input id="eq-new-desc-inst" type="text" [(ngModel)]="nuevaRegla.descripcionInstitucion" placeholder="Descripci\xF3n en d\xE9bito">
        </div>
        <div class="eq-filter-field">
          <label for="eq-new-desc-int">Descripci\xF3n Interna (opcional)</label>
          <input id="eq-new-desc-int" type="text" [(ngModel)]="nuevaRegla.descripcionInterna" placeholder="Descripci\xF3n en amb_liquidado">
        </div>
      </div>
      <div class="eq-alta-footer">
        <button type="button" class="eq-btn eq-btn-neutral" (click)="toggleFormularioAlta()">Cancelar</button>
        <button type="button" class="eq-btn eq-btn-primary" (click)="guardarNuevaManual()" [disabled]="guardando">
          <svg class="eq-ico" *ngIf="!guardando"><use href="#eq-i-save"/></svg>
          <svg class="eq-ico eq-spin" *ngIf="guardando"><use href="#eq-i-refresh"/></svg>
          <span>{{ guardando ? 'Guardando...' : 'Guardar Equivalencia' }}</span>
        </button>
      </div>
    </div>

    <!-- Tabla de resultados -->
    <div class="eq-table-container">
      <div class="eq-loading" *ngIf="cargando">
        <div class="eq-spinner"></div>
        <span>Cargando equivalencias...</span>
      </div>

      <table class="eq-table" *ngIf="!cargando">
        <thead>
          <tr>
            <th style="width: 90px;">Cobertura</th>
            <th style="width: 145px;">C\xF3d. Instituci\xF3n</th>
            <th>Desc. Instituci\xF3n</th>
            <th style="width: 135px;">C\xF3d. Interno</th>
            <th>Desc. Interna</th>
            <th style="width: 145px;">Especialidad</th>
            <th style="width: 95px; text-align: center;">Origen</th>
            <th style="width: 135px;">Actualizado</th>
            <th style="width: 64px; text-align: center;">Acci\xF3n</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let eq of equivalencias">
            <td><strong class="eq-cob-val eq-num">{{ eq.codigoCobertura }}</strong></td>
            <td><code class="eq-code eq-code-inst eq-num">{{ eq.codigoInstitucion }}</code></td>
            <td class="eq-desc-cell" [title]="eq.descripcionInstitucion || ''">{{ eq.descripcionInstitucion || '-' }}</td>
            <td><code class="eq-code eq-code-int eq-num">{{ eq.codigoInterno }}</code></td>
            <td class="eq-desc-cell" [title]="eq.descripcionInterna || ''">{{ eq.descripcionInterna || '-' }}</td>
            <td class="eq-text-cell">{{ eq.especialidad || 'Todas' }}</td>
            <td style="text-align: center;">
              <span class="eq-badge" [class.eq-badge-manual]="eq.origen === 'MANUAL'" [class.eq-badge-gestion]="eq.origen !== 'MANUAL'">
                {{ eq.origen }}
              </span>
            </td>
            <td class="eq-meta-cell">
              <span class="eq-num">{{ eq.fechaActualizacion ? (eq.fechaActualizacion | date:'dd/MM/yyyy HH:mm') : '-' }}</span>
              <small *ngIf="eq.usuario">{{ eq.usuario }}</small>
            </td>
            <td style="text-align: center;">
              <button type="button"
                      class="eq-btn-del"
                      (click)="eliminarRegla(eq)"
                      [disabled]="eliminandoId === eq.id"
                      title="Eliminar equivalencia"
                      aria-label="Eliminar equivalencia">
                <svg class="eq-ico" *ngIf="eliminandoId !== eq.id"><use href="#eq-i-trash"/></svg>
                <svg class="eq-ico eq-spin" *ngIf="eliminandoId === eq.id"><use href="#eq-i-refresh"/></svg>
              </button>
            </td>
          </tr>
          <tr *ngIf="equivalencias.length === 0">
            <td colspan="9" class="eq-empty-row">
              No se encontraron equivalencias activas con los filtros actuales.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pie -->
    <footer class="eq-modal-footer">
      <span class="eq-count-note eq-num">
        Mostrando {{ equivalencias.length | number }} equivalencia(s) activa(s) (m\xE1x. 200 por b\xFAsqueda).
      </span>
      <button type="button" class="eq-btn eq-btn-close-footer" (click)="onCerrar()">Cerrar</button>
    </footer>

  </div>
</div>
`, styles: ['/* src/app/features/admin/equivalencias-codigos-modal.component.css */\n.eq-sprite {\n  position: absolute;\n  width: 0;\n  height: 0;\n  overflow: hidden;\n}\n.eq-ico {\n  width: 15px;\n  height: 15px;\n  flex: none;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n.eq-ico-lg {\n  width: 18px;\n  height: 18px;\n}\n.eq-spin {\n  animation: eq-rotate 0.85s linear infinite;\n}\n@keyframes eq-rotate {\n  to {\n    transform: rotate(360deg);\n  }\n}\n.eq-num {\n  font-variant-numeric: tabular-nums;\n}\n.eq-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  background: rgba(15, 23, 42, 0.55);\n  -webkit-backdrop-filter: blur(4px);\n  backdrop-filter: blur(4px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 1200;\n  padding: 16px;\n}\n.eq-modal-dialog {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25);\n  max-width: 72rem;\n  width: 100%;\n  max-height: 90vh;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  color: #0f172a;\n  font-family:\n    Inter,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    sans-serif;\n}\n.eq-modal-header {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n  padding: 16px 24px;\n  background: rgba(248, 250, 252, 0.85);\n  border-bottom: 1px solid #e2e8f0;\n  flex: none;\n}\n.eq-title-group {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  min-width: 0;\n}\n.eq-icon-box {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 8px;\n  border-radius: 8px;\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  color: #475569;\n  flex: none;\n}\n.eq-title {\n  margin: 0;\n  font-size: 1.125rem;\n  line-height: 1.5rem;\n  font-weight: 600;\n  color: #0f172a;\n}\n.eq-subtitle {\n  display: block;\n  margin-top: 2px;\n  font-size: 12px;\n  line-height: 1.4;\n  color: #64748b;\n}\n.btn-close-eq {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 6px;\n  border-radius: 8px;\n  border: 0;\n  background: transparent;\n  color: #94a3b8;\n  cursor: pointer;\n  transition: background-color 0.15s, color 0.15s;\n  flex: none;\n}\n.btn-close-eq:hover {\n  background: #f1f5f9;\n  color: #334155;\n}\n.btn-close-eq:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: 2px;\n}\n.eq-filters-bar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-end;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 14px 24px;\n  background: #ffffff;\n  border-bottom: 1px solid #e2e8f0;\n  flex: none;\n}\n.eq-filters-left {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-end;\n  gap: 10px;\n  flex: 1;\n  min-width: 0;\n}\n.eq-actions-right {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  flex: none;\n}\n.eq-filter-field {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n.eq-field-cob {\n  width: 112px;\n}\n.eq-field-grow {\n  flex: 1 1 240px;\n}\n.eq-field-orig {\n  width: 144px;\n}\n.eq-filter-field label {\n  margin-bottom: 4px;\n  font-size: 11px;\n  font-weight: 500;\n  color: #64748b;\n}\n.eq-filter-field input,\n.eq-filter-field select {\n  width: 100%;\n  box-sizing: border-box;\n  padding: 8px 12px;\n  border: 1px solid #e2e8f0;\n  border-radius: 8px;\n  font-family: inherit;\n  font-size: 12px;\n  line-height: 1.4;\n  color: #1e293b;\n  background: #ffffff;\n  transition: border-color 0.15s;\n}\n.eq-filter-field input::placeholder {\n  color: #94a3b8;\n}\n.eq-filter-field input:focus,\n.eq-filter-field select:focus {\n  outline: none;\n  border-color: #2563eb;\n}\n.eq-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 8px 14px;\n  border-radius: 8px;\n  border: 1px solid transparent;\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 1.4;\n  cursor: pointer;\n  white-space: nowrap;\n  transition:\n    background-color 0.15s,\n    border-color 0.15s,\n    color 0.15s;\n}\n.eq-btn:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.eq-btn:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: 2px;\n}\n.eq-btn-neutral {\n  background: #f1f5f9;\n  border-color: #e2e8f0;\n  color: #334155;\n}\n.eq-btn-neutral:hover:not(:disabled) {\n  background: #e2e8f0;\n}\n.eq-btn-secondary {\n  background: #ffffff;\n  border-color: #e2e8f0;\n  color: #334155;\n}\n.eq-btn-secondary:hover:not(:disabled) {\n  background: #f8fafc;\n}\n.eq-btn-primary {\n  background: #2563eb;\n  border-color: #2563eb;\n  color: #ffffff;\n  padding: 8px 16px;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);\n}\n.eq-btn-primary:hover:not(:disabled) {\n  background: #1d4ed8;\n  border-color: #1d4ed8;\n}\n.eq-btn-close-footer {\n  background: #ffffff;\n  border-color: #cbd5e1;\n  color: #334155;\n  padding: 8px 16px;\n}\n.eq-btn-close-footer:hover:not(:disabled) {\n  background: #f8fafc;\n}\n.eq-banner {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 24px;\n  font-size: 12px;\n  font-weight: 500;\n  border-bottom: 1px solid transparent;\n  flex: none;\n}\n.eq-banner-error {\n  background: #fef2f2;\n  color: #b91c1c;\n  border-bottom-color: #fecaca;\n}\n.eq-banner-ok {\n  background: #ecfdf5;\n  color: #047857;\n  border-bottom-color: #a7f3d0;\n}\n.eq-alta-panel {\n  margin: 12px 24px 0;\n  padding: 16px;\n  border-radius: 12px;\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  flex: none;\n}\n.eq-alta-title {\n  margin: 0 0 12px 0;\n  font-size: 13px;\n  font-weight: 600;\n  color: #0f172a;\n}\n.eq-alta-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 10px 14px;\n}\n@media (max-width: 768px) {\n  .eq-alta-grid {\n    grid-template-columns: 1fr;\n  }\n}\n.eq-alta-footer {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n  margin-top: 14px;\n}\n.eq-table-container {\n  flex: 1;\n  min-height: 160px;\n  overflow-y: auto;\n  overflow-x: auto;\n}\n.eq-loading {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  padding: 48px 24px;\n  color: #64748b;\n  font-size: 12px;\n}\n.eq-spinner {\n  width: 18px;\n  height: 18px;\n  border-radius: 50%;\n  border: 2px solid #cbd5e1;\n  border-top-color: #2563eb;\n  animation: eq-rotate 0.8s linear infinite;\n}\n.eq-table {\n  width: 100%;\n  border-collapse: collapse;\n}\n.eq-table thead th {\n  position: sticky;\n  top: 0;\n  z-index: 2;\n  background: rgba(241, 245, 249, 0.92);\n  -webkit-backdrop-filter: blur(4px);\n  backdrop-filter: blur(4px);\n  border-bottom: 1px solid #e2e8f0;\n  padding: 10px 12px;\n  text-align: left;\n  font-size: 12px;\n  font-weight: 600;\n  color: #475569;\n  white-space: nowrap;\n}\n.eq-table tbody tr {\n  border-bottom: 1px solid #f1f5f9;\n  transition: background-color 0.12s;\n}\n.eq-table tbody tr:nth-child(odd) {\n  background: #ffffff;\n}\n.eq-table tbody tr:nth-child(even) {\n  background: rgba(248, 250, 252, 0.55);\n}\n.eq-table tbody tr:hover {\n  background: #f8fafc;\n}\n.eq-table tbody td {\n  padding: 9px 12px;\n  vertical-align: middle;\n  font-size: 12px;\n  color: #334155;\n}\n.eq-cob-val {\n  font-weight: 600;\n  color: #0f172a;\n}\n.eq-code {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    Monaco,\n    Consolas,\n    monospace;\n  font-size: 12px;\n  font-weight: 500;\n  border: 1px solid transparent;\n}\n.eq-code-inst {\n  background: #f0f9ff;\n  border-color: #bae6fd;\n  color: #0369a1;\n}\n.eq-code-int {\n  background: #ecfdf5;\n  border-color: #a7f3d0;\n  color: #047857;\n}\n.eq-desc-cell {\n  max-width: 240px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: #334155;\n}\n.eq-text-cell {\n  color: #334155;\n}\n.eq-badge {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  border: 1px solid transparent;\n  font-size: 11px;\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n.eq-badge-manual {\n  background: #fffbeb;\n  border-color: #fde68a;\n  color: #b45309;\n}\n.eq-badge-gestion {\n  background: #f1f5f9;\n  border-color: #e2e8f0;\n  color: #475569;\n}\n.eq-meta-cell {\n  display: flex;\n  flex-direction: column;\n  font-size: 12px;\n  color: #334155;\n  white-space: nowrap;\n}\n.eq-meta-cell small {\n  font-size: 11px;\n  color: #94a3b8;\n}\n.eq-btn-del {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 6px;\n  border: 0;\n  border-radius: 8px;\n  background: transparent;\n  color: #94a3b8;\n  cursor: pointer;\n  transition: background-color 0.15s, color 0.15s;\n}\n.eq-btn-del:hover:not(:disabled) {\n  color: #e11d48;\n  background: #fff1f2;\n}\n.eq-btn-del:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.eq-btn-del:focus-visible {\n  outline: 2px solid #e11d48;\n  outline-offset: 2px;\n}\n.eq-empty-row {\n  text-align: center;\n  padding: 40px 16px !important;\n  color: #64748b !important;\n  font-size: 12px;\n}\n.eq-modal-footer {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 14px 24px;\n  background: rgba(248, 250, 252, 0.85);\n  border-top: 1px solid #e2e8f0;\n  flex: none;\n}\n.eq-count-note {\n  font-size: 12px;\n  color: #64748b;\n}\n:host-context([data-theme="dark"]) .eq-modal-backdrop,\n:host-context(.dark) .eq-modal-backdrop {\n  background: rgba(2, 6, 23, 0.78);\n}\n:host-context([data-theme="dark"]) .eq-modal-dialog,\n:host-context(.dark) .eq-modal-dialog {\n  background: #0f172a;\n  border-color: #1e293b;\n  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .eq-modal-header,\n:host-context(.dark) .eq-modal-header {\n  background: #111827;\n  border-bottom-color: #1e293b;\n}\n:host-context([data-theme="dark"]) .eq-icon-box,\n:host-context(.dark) .eq-icon-box {\n  background: rgba(30, 41, 59, 0.8);\n  border-color: #334155;\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .eq-title,\n:host-context(.dark) .eq-title {\n  color: #f1f5f9;\n}\n:host-context([data-theme="dark"]) .eq-subtitle,\n:host-context(.dark) .eq-subtitle {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .btn-close-eq:hover,\n:host-context(.dark) .btn-close-eq:hover {\n  background: #1e293b;\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .eq-filters-bar,\n:host-context(.dark) .eq-filters-bar {\n  background: #0f172a;\n  border-bottom-color: #1e293b;\n}\n:host-context([data-theme="dark"]) .eq-filter-field label,\n:host-context(.dark) .eq-filter-field label {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .eq-filter-field input,\n:host-context(.dark) .eq-filter-field input,\n:host-context([data-theme="dark"]) .eq-filter-field select,\n:host-context(.dark) .eq-filter-field select {\n  background: #0b0f19;\n  border-color: rgba(51, 65, 85, 0.8);\n  color: #f1f5f9;\n}\n:host-context([data-theme="dark"]) .eq-filter-field input::placeholder,\n:host-context(.dark) .eq-filter-field input::placeholder {\n  color: #64748b;\n}\n:host-context([data-theme="dark"]) .eq-filter-field select option,\n:host-context(.dark) .eq-filter-field select option {\n  background: #111827;\n  color: #f1f5f9;\n}\n:host-context([data-theme="dark"]) .eq-btn-neutral,\n:host-context(.dark) .eq-btn-neutral,\n:host-context([data-theme="dark"]) .eq-btn-secondary,\n:host-context(.dark) .eq-btn-secondary {\n  background: #111827;\n  border-color: #334155;\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .eq-btn-neutral:hover:not(:disabled),\n:host-context(.dark) .eq-btn-neutral:hover:not(:disabled),\n:host-context([data-theme="dark"]) .eq-btn-secondary:hover:not(:disabled),\n:host-context(.dark) .eq-btn-secondary:hover:not(:disabled) {\n  background: #1e293b;\n}\n:host-context([data-theme="dark"]) .eq-btn-primary:hover:not(:disabled),\n:host-context(.dark) .eq-btn-primary:hover:not(:disabled) {\n  background: #3b82f6;\n  border-color: #3b82f6;\n}\n:host-context([data-theme="dark"]) .eq-btn-close-footer,\n:host-context(.dark) .eq-btn-close-footer {\n  background: #1e293b;\n  border-color: #334155;\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .eq-btn-close-footer:hover:not(:disabled),\n:host-context(.dark) .eq-btn-close-footer:hover:not(:disabled) {\n  background: #334155;\n}\n:host-context([data-theme="dark"]) .eq-banner-error,\n:host-context(.dark) .eq-banner-error {\n  background: rgba(76, 5, 25, 0.4);\n  color: #fda4af;\n  border-bottom-color: rgba(159, 18, 57, 0.6);\n}\n:host-context([data-theme="dark"]) .eq-banner-ok,\n:host-context(.dark) .eq-banner-ok {\n  background: rgba(2, 44, 34, 0.4);\n  color: #6ee7b7;\n  border-bottom-color: rgba(6, 95, 70, 0.6);\n}\n:host-context([data-theme="dark"]) .eq-alta-panel,\n:host-context(.dark) .eq-alta-panel {\n  background: #111827;\n  border-color: #1e293b;\n}\n:host-context([data-theme="dark"]) .eq-alta-title,\n:host-context(.dark) .eq-alta-title {\n  color: #f1f5f9;\n}\n:host-context([data-theme="dark"]) .eq-loading,\n:host-context(.dark) .eq-loading {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .eq-spinner,\n:host-context(.dark) .eq-spinner {\n  border-color: #1e293b;\n  border-top-color: #3b82f6;\n}\n:host-context([data-theme="dark"]) .eq-table thead th,\n:host-context(.dark) .eq-table thead th {\n  background: #131c31;\n  border-bottom-color: #1e293b;\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .eq-table tbody tr,\n:host-context(.dark) .eq-table tbody tr {\n  border-bottom-color: rgba(30, 41, 59, 0.6);\n}\n:host-context([data-theme="dark"]) .eq-table tbody tr:nth-child(odd),\n:host-context(.dark) .eq-table tbody tr:nth-child(odd) {\n  background: #0f172a;\n}\n:host-context([data-theme="dark"]) .eq-table tbody tr:nth-child(even),\n:host-context(.dark) .eq-table tbody tr:nth-child(even) {\n  background: rgba(19, 28, 49, 0.6);\n}\n:host-context([data-theme="dark"]) .eq-table tbody tr:hover,\n:host-context(.dark) .eq-table tbody tr:hover {\n  background: rgba(30, 41, 59, 0.4);\n}\n:host-context([data-theme="dark"]) .eq-table tbody td,\n:host-context(.dark) .eq-table tbody td,\n:host-context([data-theme="dark"]) .eq-desc-cell,\n:host-context(.dark) .eq-desc-cell,\n:host-context([data-theme="dark"]) .eq-text-cell,\n:host-context(.dark) .eq-text-cell,\n:host-context([data-theme="dark"]) .eq-meta-cell,\n:host-context(.dark) .eq-meta-cell {\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .eq-cob-val,\n:host-context(.dark) .eq-cob-val {\n  color: #f1f5f9;\n}\n:host-context([data-theme="dark"]) .eq-code-inst,\n:host-context(.dark) .eq-code-inst {\n  background: rgba(8, 47, 73, 0.5);\n  border-color: rgba(7, 89, 133, 0.6);\n  color: #7dd3fc;\n}\n:host-context([data-theme="dark"]) .eq-code-int,\n:host-context(.dark) .eq-code-int {\n  background: rgba(2, 44, 34, 0.5);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #6ee7b7;\n}\n:host-context([data-theme="dark"]) .eq-badge-manual,\n:host-context(.dark) .eq-badge-manual {\n  background: rgba(69, 26, 3, 0.5);\n  border-color: rgba(146, 64, 14, 0.6);\n  color: #fcd34d;\n}\n:host-context([data-theme="dark"]) .eq-badge-gestion,\n:host-context(.dark) .eq-badge-gestion {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .eq-btn-del:hover:not(:disabled),\n:host-context(.dark) .eq-btn-del:hover:not(:disabled) {\n  color: #fb7185;\n  background: rgba(76, 5, 25, 0.4);\n}\n:host-context([data-theme="dark"]) .eq-empty-row,\n:host-context(.dark) .eq-empty-row {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .eq-modal-footer,\n:host-context(.dark) .eq-modal-footer {\n  background: #111827;\n  border-top-color: #1e293b;\n}\n:host-context([data-theme="dark"]) .eq-count-note,\n:host-context(.dark) .eq-count-note {\n  color: #94a3b8;\n}\n@media (max-width: 768px) {\n  .eq-modal-header,\n  .eq-filters-bar,\n  .eq-modal-footer {\n    padding-left: 16px;\n    padding-right: 16px;\n  }\n  .eq-alta-panel {\n    margin-left: 16px;\n    margin-right: 16px;\n  }\n}\n/*# sourceMappingURL=equivalencias-codigos-modal.component.css.map */\n'] }]
  }], null, { visible: [{
    type: Input
  }], cerrar: [{
    type: Output
  }], actualizado: [{
    type: Output
  }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(EquivalenciasCodigosModalComponent, { className: "EquivalenciasCodigosModalComponent", filePath: "src/app/features/admin/equivalencias-codigos-modal.component.ts", lineNumber: 28 });
})();

// src/app/features/admin/extraer-debitos-modal.component.ts
function ExtraerDebitosModalComponent_div_0_div_22_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 29);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 30);
    \u0275\u0275element(2, "path", 31);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Cargando per\xEDodos y coberturas disponibles...");
    \u0275\u0275elementEnd()();
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_div_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 85);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 86);
    \u0275\u0275element(2, "path", 87)(3, "path", 88)(4, "path", 89);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(5, "span");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(ctx_r1.errorOperacion);
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_span_6_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 90);
    \u0275\u0275text(1, " Disponible en base: ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275text(4, " a ");
    \u0275\u0275elementStart(5, "strong");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearPeriodoLegible(ctx_r1.periodoMin));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearPeriodoLegible(ctx_r1.periodoMax));
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_div_37_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 91);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 86);
    \u0275\u0275element(2, "path", 87)(3, "path", 88)(4, "path", 89);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(5, "span");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(ctx_r1.errorValidacion);
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_div_63_span_1_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "span", 95)(1, "span", 96);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "button", 97);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_div_63_span_1_Template_button_click_3_listener() {
      const c_r5 = \u0275\u0275restoreView(_r4).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(4);
      return \u0275\u0275resetView(ctx_r1.quitarCobertura(c_r5.codigo));
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(4, "svg", 98);
    \u0275\u0275element(5, "path", 18)(6, "path", 19);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const c_r5 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(4);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2("", c_r5.nombre, " (", c_r5.codigo, ")");
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.exportando);
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_div_63_button_2_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 99);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_div_63_button_2_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r1 = \u0275\u0275nextContext(4);
      return \u0275\u0275resetView(ctx_r1.toggleChipsExpandidos());
    });
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(4);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.chipsExpandidos ? "Mostrar menos" : "+" + ctx_r1.cantidadChipsOcultos + " m\xE1s", " ");
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_div_63_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 92);
    \u0275\u0275template(1, ExtraerDebitosModalComponent_div_0_ng_container_23_div_63_span_1_Template, 7, 3, "span", 93)(2, ExtraerDebitosModalComponent_div_0_ng_container_23_div_63_button_2_Template, 2, 1, "button", 94);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275property("ngForOf", ctx_r1.coberturasChipsVisibles);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.cantidadChipsOcultos > 0);
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_tr_100_Template(rf, ctx) {
  if (rf & 1) {
    const _r7 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "tr", 100);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_tr_100_Template_tr_click_0_listener() {
      const c_r8 = \u0275\u0275restoreView(_r7).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(!ctx_r1.exportando && ctx_r1.toggleCobertura(c_r8.codigo));
    });
    \u0275\u0275elementStart(1, "td", 101);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_tr_100_Template_td_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "input", 102);
    \u0275\u0275listener("change", function ExtraerDebitosModalComponent_div_0_ng_container_23_tr_100_Template_input_change_2_listener() {
      const c_r8 = \u0275\u0275restoreView(_r7).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.toggleCobertura(c_r8.codigo));
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(3, "td", 78)(4, "span", 103);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "td", 80)(7, "span", 104);
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "td", 81)(10, "span", 105);
    \u0275\u0275text(11);
    \u0275\u0275pipe(12, "number");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const c_r8 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275classProp("selected", ctx_r1.estaSeleccionada(c_r8.codigo));
    \u0275\u0275advance(2);
    \u0275\u0275property("checked", ctx_r1.estaSeleccionada(c_r8.codigo))("disabled", ctx_r1.exportando);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(c_r8.codigo);
    \u0275\u0275advance(2);
    \u0275\u0275property("title", c_r8.nombre);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(c_r8.nombre);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("", \u0275\u0275pipeBind1(12, 8, c_r8.cantidadRegistros), " reg.");
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_tr_101_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 106);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(' No se encontraron instituciones que coincidan con "', ctx_r1.busquedaCobertura, '". ');
  }
}
function ExtraerDebitosModalComponent_div_0_ng_container_23_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275template(1, ExtraerDebitosModalComponent_div_0_ng_container_23_div_1_Template, 7, 1, "div", 32);
    \u0275\u0275elementStart(2, "section", 33)(3, "div", 34)(4, "h4", 35);
    \u0275\u0275text(5, "1. Per\xEDodo de Factura Madre");
    \u0275\u0275elementEnd();
    \u0275\u0275template(6, ExtraerDebitosModalComponent_div_0_ng_container_23_span_6_Template, 7, 2, "span", 36);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "label", 37)(8, "input", 38);
    \u0275\u0275twoWayListener("ngModelChange", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_input_ngModelChange_8_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.todosLosPeriodos, $event) || (ctx_r1.todosLosPeriodos = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("ngModelChange", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_input_ngModelChange_8_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.onCambioTodosLosPeriodos());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "span")(10, "span", 39);
    \u0275\u0275text(11, "Todos los per\xEDodos (hist\xF3rico completo)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "span", 40);
    \u0275\u0275text(13, " \u2014 exporta la totalidad sin filtro de fechas");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(14, "div", 41)(15, "div", 42)(16, "label", 43);
    \u0275\u0275text(17, "Per\xEDodo Desde (Mes / A\xF1o)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "div", 44)(19, "input", 45);
    \u0275\u0275twoWayListener("ngModelChange", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_input_ngModelChange_19_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.periodoDesde, $event) || (ctx_r1.periodoDesde = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("ngModelChange", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_input_ngModelChange_19_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.onCambioPeriodo());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(20, "span", 46);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(21, "svg", 47);
    \u0275\u0275element(22, "path", 48)(23, "path", 49)(24, "rect", 50)(25, "path", 51);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(26, "div", 42)(27, "label", 52);
    \u0275\u0275text(28, "Per\xEDodo Hasta (Mes / A\xF1o)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(29, "div", 44)(30, "input", 53);
    \u0275\u0275twoWayListener("ngModelChange", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_input_ngModelChange_30_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.periodoHasta, $event) || (ctx_r1.periodoHasta = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("ngModelChange", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_input_ngModelChange_30_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.onCambioPeriodo());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(31, "span", 46);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(32, "svg", 47);
    \u0275\u0275element(33, "path", 48)(34, "path", 49)(35, "rect", 50)(36, "path", 51);
    \u0275\u0275elementEnd()()()()();
    \u0275\u0275template(37, ExtraerDebitosModalComponent_div_0_ng_container_23_div_37_Template, 7, 1, "div", 54);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(38, "section", 55)(39, "h4", 35);
    \u0275\u0275text(40, "2. Modalidad (Tipo de Registro)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(41, "div", 56)(42, "button", 57);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_button_click_42_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.onSeleccionarTipoRegistro("TODOS"));
    });
    \u0275\u0275text(43, " Todos ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(44, "button", 57);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_button_click_44_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.onSeleccionarTipoRegistro("AMBULATORIOS"));
    });
    \u0275\u0275text(45, " Ambulatorios ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(46, "button", 57);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_button_click_46_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.onSeleccionarTipoRegistro("INTERNADOS"));
    });
    \u0275\u0275text(47, " Internados ");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(48, "section", 58)(49, "div", 34)(50, "h4", 35);
    \u0275\u0275text(51, "3. Coberturas / Instituciones (Opcional \u2014 Multi-selecci\xF3n)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(52, "span", 59);
    \u0275\u0275text(53);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(54, "div", 60)(55, "div", 61)(56, "span", 62);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(57, "svg", 17);
    \u0275\u0275element(58, "circle", 63)(59, "path", 64);
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(60, "input", 65);
    \u0275\u0275twoWayListener("ngModelChange", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_input_ngModelChange_60_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaCobertura, $event) || (ctx_r1.busquedaCobertura = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(61, "button", 66);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_button_click_61_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.limpiarCoberturas());
    });
    \u0275\u0275text(62);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(63, ExtraerDebitosModalComponent_div_0_ng_container_23_div_63_Template, 3, 2, "div", 67);
    \u0275\u0275elementStart(64, "div", 68)(65, "div", 69)(66, "table", 70)(67, "thead")(68, "tr")(69, "th", 71)(70, "div", 72)(71, "input", 73);
    \u0275\u0275listener("change", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_input_change_71_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.toggleSeleccionarTodasVisibles());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(72, "button", 74);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_button_click_72_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.ordenarPor("seleccionada"));
    });
    \u0275\u0275elementStart(73, "span");
    \u0275\u0275text(74, "Sel.");
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(75, "svg", 75);
    \u0275\u0275element(76, "path", 76)(77, "path", 77);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(78, "th", 78)(79, "button", 79);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_button_click_79_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.ordenarPor("codigo"));
    });
    \u0275\u0275elementStart(80, "span");
    \u0275\u0275text(81, "C\xF3digo");
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(82, "svg", 75);
    \u0275\u0275element(83, "path", 76)(84, "path", 77);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(85, "th", 80)(86, "button", 79);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_button_click_86_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.ordenarPor("nombre"));
    });
    \u0275\u0275elementStart(87, "span");
    \u0275\u0275text(88, "Descripci\xF3n de Instituci\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(89, "svg", 75);
    \u0275\u0275element(90, "path", 76)(91, "path", 77);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(92, "th", 81)(93, "button", 82);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_ng_container_23_Template_button_click_93_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.ordenarPor("cantidadRegistros"));
    });
    \u0275\u0275elementStart(94, "span");
    \u0275\u0275text(95, "Reg.");
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(96, "svg", 75);
    \u0275\u0275element(97, "path", 76)(98, "path", 77);
    \u0275\u0275elementEnd()()()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(99, "tbody");
    \u0275\u0275template(100, ExtraerDebitosModalComponent_div_0_ng_container_23_tr_100_Template, 13, 10, "tr", 83)(101, ExtraerDebitosModalComponent_div_0_ng_container_23_tr_101_Template, 3, 1, "tr", 22);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(102, "p", 84);
    \u0275\u0275text(103, " Si no seleccion\xE1s ninguna instituci\xF3n, se exportar\xE1n ");
    \u0275\u0275elementStart(104, "strong");
    \u0275\u0275text(105, "todas");
    \u0275\u0275elementEnd();
    \u0275\u0275text(106, ". Si tild\xE1s una o m\xE1s, el Excel contendr\xE1 \xFAnicamente esas coberturas. ");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementContainerEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.errorOperacion);
    \u0275\u0275advance(5);
    \u0275\u0275property("ngIf", ctx_r1.periodoMin && ctx_r1.periodoMax);
    \u0275\u0275advance(2);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.todosLosPeriodos);
    \u0275\u0275property("disabled", ctx_r1.exportando);
    \u0275\u0275advance(6);
    \u0275\u0275classProp("ext-disabled-group", ctx_r1.todosLosPeriodos);
    \u0275\u0275advance(5);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.periodoDesde);
    \u0275\u0275property("disabled", ctx_r1.todosLosPeriodos || ctx_r1.exportando);
    \u0275\u0275advance(11);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.periodoHasta);
    \u0275\u0275property("disabled", ctx_r1.todosLosPeriodos || ctx_r1.exportando);
    \u0275\u0275advance(7);
    \u0275\u0275property("ngIf", ctx_r1.errorValidacion);
    \u0275\u0275advance(5);
    \u0275\u0275classProp("active", ctx_r1.tipoRegistro === "TODOS");
    \u0275\u0275property("disabled", ctx_r1.exportando);
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.tipoRegistro === "AMBULATORIOS");
    \u0275\u0275property("disabled", ctx_r1.exportando);
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.tipoRegistro === "INTERNADOS");
    \u0275\u0275property("disabled", ctx_r1.exportando);
    \u0275\u0275advance(6);
    \u0275\u0275classProp("has-selection", ctx_r1.codigosSeleccionados.size > 0);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.codigosSeleccionados.size === 0 ? "Todas las instituciones" : ctx_r1.codigosSeleccionados.size + " seleccionada(s)", " ");
    \u0275\u0275advance(7);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaCobertura);
    \u0275\u0275property("disabled", ctx_r1.exportando);
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.exportando || ctx_r1.codigosSeleccionados.size === 0);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" Limpiar (", ctx_r1.codigosSeleccionados.size, ") ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.coberturasSeleccionadasLista.length > 0);
    \u0275\u0275advance(8);
    \u0275\u0275property("checked", ctx_r1.todasVisiblesSeleccionadas)("indeterminate", ctx_r1.algunasVisiblesSeleccionadas)("disabled", ctx_r1.exportando || ctx_r1.coberturasFiltradas.length === 0);
    \u0275\u0275advance();
    \u0275\u0275classProp("active", ctx_r1.sortColumna === "seleccionada");
    \u0275\u0275advance(7);
    \u0275\u0275classProp("active", ctx_r1.sortColumna === "codigo");
    \u0275\u0275advance(7);
    \u0275\u0275classProp("active", ctx_r1.sortColumna === "nombre");
    \u0275\u0275advance(7);
    \u0275\u0275classProp("active", ctx_r1.sortColumna === "cantidadRegistros");
    \u0275\u0275advance(7);
    \u0275\u0275property("ngForOf", ctx_r1.coberturasFiltradas);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.coberturasFiltradas.length === 0);
  }
}
function ExtraerDebitosModalComponent_div_0_section_24_div_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 109);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 30);
    \u0275\u0275element(2, "path", 31);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Calculando registros y montos para los filtros seleccionados...");
    \u0275\u0275elementEnd()();
  }
}
function ExtraerDebitosModalComponent_div_0_section_24_ng_container_2_div_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 112)(1, "div", 113)(2, "span", 114);
    \u0275\u0275text(3, "REGISTROS A EXPORTAR");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 115);
    \u0275\u0275text(5);
    \u0275\u0275pipe(6, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "span", 116);
    \u0275\u0275text(8);
    \u0275\u0275pipe(9, "number");
    \u0275\u0275pipe(10, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "div", 113)(12, "span", 114);
    \u0275\u0275text(13, "TOTAL DEBITADO");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "span", 117);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "span", 118);
    \u0275\u0275text(17, "Suma de importe debitado");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(18, "div", 113)(19, "span", 114);
    \u0275\u0275text(20, "TOTAL A REFACTURAR");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "span", 119);
    \u0275\u0275text(22);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "span", 118);
    \u0275\u0275text(24, "Monto disputado en selecci\xF3n");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(4);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(6, 5, ctx_r1.resumen.totalRegistros));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2(" Con NC: ", \u0275\u0275pipeBind1(9, 7, ctx_r1.resumen.cantidadConNc), " \xB7 Pendientes NC: ", \u0275\u0275pipeBind1(10, 9, ctx_r1.resumen.cantidadSinNc), " ");
    \u0275\u0275advance(7);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(ctx_r1.resumen.totalDebitado));
    \u0275\u0275advance(7);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(ctx_r1.resumen.totalRefacturar));
  }
}
function ExtraerDebitosModalComponent_div_0_section_24_ng_container_2_div_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 120);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 86);
    \u0275\u0275element(2, "circle", 121)(3, "path", 122)(4, "path", 123);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(5, "span");
    \u0275\u0275text(6, "No se encontraron d\xE9bitos trabajados para los filtros seleccionados. Ajust\xE1 el rango de per\xEDodos o las instituciones.");
    \u0275\u0275elementEnd()();
  }
}
function ExtraerDebitosModalComponent_div_0_section_24_ng_container_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275template(1, ExtraerDebitosModalComponent_div_0_section_24_ng_container_2_div_1_Template, 25, 11, "div", 110)(2, ExtraerDebitosModalComponent_div_0_section_24_ng_container_2_div_2_Template, 7, 0, "div", 111);
    \u0275\u0275elementContainerEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.resumen.totalRegistros > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.resumen.totalRegistros === 0);
  }
}
function ExtraerDebitosModalComponent_div_0_section_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 107);
    \u0275\u0275template(1, ExtraerDebitosModalComponent_div_0_section_24_div_1_Template, 5, 0, "div", 108)(2, ExtraerDebitosModalComponent_div_0_section_24_ng_container_2_Template, 3, 2, "ng-container", 22);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.cargandoResumen);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoResumen && ctx_r1.resumen);
  }
}
function ExtraerDebitosModalComponent_div_0__svg_svg_29_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 17);
    \u0275\u0275element(1, "path", 124)(2, "polyline", 125)(3, "line", 126);
    \u0275\u0275elementEnd();
  }
}
function ExtraerDebitosModalComponent_div_0__svg_svg_30_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 30);
    \u0275\u0275element(1, "path", 31);
    \u0275\u0275elementEnd();
  }
}
function ExtraerDebitosModalComponent_div_0_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 1);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModal());
    });
    \u0275\u0275elementStart(1, "div", 2);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "header", 3)(3, "div", 4)(4, "div", 5);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(5, "svg", 6);
    \u0275\u0275element(6, "path", 7)(7, "path", 8)(8, "path", 9)(9, "path", 10)(10, "path", 11)(11, "path", 12);
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(12, "div", 13)(13, "h3", 14);
    \u0275\u0275text(14, "Extraer D\xE9bitos Trabajados a Excel");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "p", 15);
    \u0275\u0275text(16, " Exportaci\xF3n completa (65 columnas, formato Tablero de Control) con respaldo de instituci\xF3n y modalidad desde factura. ");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(17, "button", 16);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_Template_button_click_17_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModal());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(18, "svg", 17);
    \u0275\u0275element(19, "path", 18)(20, "path", 19);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(21, "div", 20);
    \u0275\u0275template(22, ExtraerDebitosModalComponent_div_0_div_22_Template, 5, 0, "div", 21)(23, ExtraerDebitosModalComponent_div_0_ng_container_23_Template, 107, 41, "ng-container", 22);
    \u0275\u0275elementEnd();
    \u0275\u0275template(24, ExtraerDebitosModalComponent_div_0_section_24_Template, 3, 2, "section", 23);
    \u0275\u0275elementStart(25, "footer", 24)(26, "button", 25);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_Template_button_click_26_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModal());
    });
    \u0275\u0275text(27, " Cancelar ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "button", 26);
    \u0275\u0275listener("click", function ExtraerDebitosModalComponent_div_0_Template_button_click_28_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.confirmarYExportar());
    });
    \u0275\u0275template(29, ExtraerDebitosModalComponent_div_0__svg_svg_29_Template, 4, 0, "svg", 27)(30, ExtraerDebitosModalComponent_div_0__svg_svg_30_Template, 2, 0, "svg", 28);
    \u0275\u0275elementStart(31, "span");
    \u0275\u0275text(32);
    \u0275\u0275elementEnd()()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(17);
    \u0275\u0275property("disabled", ctx_r1.exportando);
    \u0275\u0275advance(5);
    \u0275\u0275property("ngIf", ctx_r1.cargandoFiltros);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoFiltros);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoFiltros);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.exportando);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", !ctx_r1.puedeExportar);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.exportando);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.exportando);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.exportando ? "Generando Excel..." : "Confirmar y Exportar Excel (.xlsx)");
  }
}
var ExtraerDebitosModalComponent = class _ExtraerDebitosModalComponent {
  adminService = inject(AdminService);
  cdr = inject(ChangeDetectorRef);
  visible = false;
  cerrar = new EventEmitter();
  exportacionExitosa = new EventEmitter();
  maxChipsVisibles = 3;
  // Metadatos disponibles desde backend
  cargandoFiltros = false;
  periodoMin = null;
  periodoMax = null;
  coberturasDisponibles = [];
  // Estado del formulario
  todosLosPeriodos = false;
  periodoDesde = "";
  periodoHasta = "";
  tipoRegistro = "TODOS";
  busquedaCobertura = "";
  codigosSeleccionados = /* @__PURE__ */ new Set();
  // Estado de UI para chips colapsables y ordenamiento de tabla
  chipsExpandidos = false;
  sortColumna = "nombre";
  sortDireccion = "asc";
  // Estado de resumen previo y exportación
  cargandoResumen = false;
  resumen = null;
  exportando = false;
  errorValidacion = null;
  errorOperacion = null;
  resumenTrigger$ = new Subject();
  resumenSub;
  filtrosCargados = false;
  constructor() {
    this.resumenSub = this.resumenTrigger$.pipe(debounceTime(300), switchMap(() => {
      if (!this.visible || this.validarRangoPeriodos()) {
        this.cargandoResumen = false;
        this.resumen = null;
        this.cdr.markForCheck();
        return of(null);
      }
      this.cargandoResumen = true;
      this.errorOperacion = null;
      this.cdr.markForCheck();
      return this.adminService.obtenerResumenDebitosTrabajados(this.construirPayload()).pipe(catchError((err) => {
        this.errorOperacion = err?.error?.error || "No se pudo consultar la cantidad de registros para los filtros seleccionados.";
        this.cargandoResumen = false;
        this.resumen = null;
        this.cdr.markForCheck();
        return of(null);
      }));
    })).subscribe((res) => {
      if (res !== null) {
        this.resumen = res;
        this.cargandoResumen = false;
        this.cdr.markForCheck();
      }
    });
  }
  ngOnChanges(changes) {
    if (changes["visible"] && this.visible) {
      this.errorOperacion = null;
      this.errorValidacion = null;
      this.chipsExpandidos = false;
      if (!this.filtrosCargados) {
        this.cargarFiltrosDisponibles();
      } else {
        this.solicitarResumen();
      }
    }
  }
  ngOnDestroy() {
    this.resumenSub?.unsubscribe();
    this.resumenTrigger$.complete();
  }
  cargarFiltrosDisponibles() {
    this.cargandoFiltros = true;
    this.errorOperacion = null;
    this.cdr.markForCheck();
    this.adminService.obtenerFiltrosDebitosTrabajados().subscribe({
      next: (data) => {
        this.filtrosCargados = true;
        this.periodoMin = data.periodoMin || null;
        this.periodoMax = data.periodoMax || null;
        this.coberturasDisponibles = data.coberturas || [];
        if (!this.periodoDesde && this.periodoMin) {
          this.periodoDesde = this.periodoMin;
        }
        if (!this.periodoHasta && this.periodoMax) {
          this.periodoHasta = this.periodoMax;
        }
        if (!this.periodoDesde && !this.periodoHasta) {
          this.todosLosPeriodos = true;
        }
        this.cargandoFiltros = false;
        this.cdr.markForCheck();
        this.solicitarResumen();
      },
      error: (err) => {
        this.cargandoFiltros = false;
        this.errorOperacion = err?.error?.error || "No se pudieron cargar los filtros disponibles desde el servidor.";
        this.cdr.markForCheck();
      }
    });
  }
  get coberturasFiltradas() {
    const q = (this.busquedaCobertura || "").trim().toLowerCase();
    const base = !q ? [...this.coberturasDisponibles] : this.coberturasDisponibles.filter((c) => c.codigo.toLowerCase().includes(q) || c.nombre.toLowerCase().includes(q));
    const dir = this.sortDireccion === "asc" ? 1 : -1;
    base.sort((a, b) => {
      switch (this.sortColumna) {
        case "seleccionada": {
          const sa = this.codigosSeleccionados.has(a.codigo) ? 1 : 0;
          const sb = this.codigosSeleccionados.has(b.codigo) ? 1 : 0;
          if (sa !== sb)
            return (sb - sa) * dir;
          return a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
        }
        case "codigo":
          return a.codigo.localeCompare(b.codigo, "es", { numeric: true, sensitivity: "base" }) * dir;
        case "cantidadRegistros": {
          const diff = (a.cantidadRegistros || 0) - (b.cantidadRegistros || 0);
          if (diff !== 0)
            return diff * dir;
          return a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
        }
        case "nombre":
        default:
          return a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }) * dir;
      }
    });
    return base;
  }
  get coberturasSeleccionadasLista() {
    if (this.codigosSeleccionados.size === 0)
      return [];
    return this.coberturasDisponibles.filter((c) => this.codigosSeleccionados.has(c.codigo));
  }
  get coberturasChipsVisibles() {
    const lista = this.coberturasSeleccionadasLista;
    if (this.chipsExpandidos || lista.length <= this.maxChipsVisibles) {
      return lista;
    }
    return lista.slice(0, this.maxChipsVisibles);
  }
  get cantidadChipsOcultos() {
    return Math.max(0, this.coberturasSeleccionadasLista.length - this.maxChipsVisibles);
  }
  get todasVisiblesSeleccionadas() {
    const visibles = this.coberturasFiltradas;
    return visibles.length > 0 && visibles.every((c) => this.codigosSeleccionados.has(c.codigo));
  }
  get algunasVisiblesSeleccionadas() {
    const visibles = this.coberturasFiltradas;
    if (visibles.length === 0)
      return false;
    const count = visibles.filter((c) => this.codigosSeleccionados.has(c.codigo)).length;
    return count > 0 && count < visibles.length;
  }
  get puedeExportar() {
    return !this.cargandoFiltros && !this.cargandoResumen && !this.exportando && !this.errorValidacion && this.resumen !== null && this.resumen.totalRegistros > 0;
  }
  ordenarPor(columna) {
    if (this.sortColumna === columna) {
      this.sortDireccion = this.sortDireccion === "asc" ? "desc" : "asc";
    } else {
      this.sortColumna = columna;
      this.sortDireccion = columna === "cantidadRegistros" ? "desc" : "asc";
    }
  }
  toggleChipsExpandidos() {
    this.chipsExpandidos = !this.chipsExpandidos;
  }
  toggleSeleccionarTodasVisibles() {
    const visibles = this.coberturasFiltradas;
    if (visibles.length === 0)
      return;
    if (this.todasVisiblesSeleccionadas) {
      for (const c of visibles) {
        this.codigosSeleccionados.delete(c.codigo);
      }
    } else {
      for (const c of visibles) {
        this.codigosSeleccionados.add(c.codigo);
      }
    }
    if (this.codigosSeleccionados.size <= this.maxChipsVisibles) {
      this.chipsExpandidos = false;
    }
    this.solicitarResumen();
  }
  onCambioTodosLosPeriodos() {
    this.validarRangoPeriodos();
    this.solicitarResumen();
  }
  onCambioPeriodo() {
    this.validarRangoPeriodos();
    this.solicitarResumen();
  }
  onSeleccionarTipoRegistro(tipo) {
    if (this.tipoRegistro === tipo)
      return;
    this.tipoRegistro = tipo;
    this.solicitarResumen();
  }
  toggleCobertura(codigo) {
    if (this.codigosSeleccionados.has(codigo)) {
      this.codigosSeleccionados.delete(codigo);
    } else {
      this.codigosSeleccionados.add(codigo);
    }
    if (this.codigosSeleccionados.size <= this.maxChipsVisibles) {
      this.chipsExpandidos = false;
    }
    this.solicitarResumen();
  }
  estaSeleccionada(codigo) {
    return this.codigosSeleccionados.has(codigo);
  }
  limpiarCoberturas() {
    if (this.codigosSeleccionados.size === 0)
      return;
    this.codigosSeleccionados.clear();
    this.chipsExpandidos = false;
    this.solicitarResumen();
  }
  quitarCobertura(codigo) {
    if (this.codigosSeleccionados.delete(codigo)) {
      if (this.codigosSeleccionados.size <= this.maxChipsVisibles) {
        this.chipsExpandidos = false;
      }
      this.solicitarResumen();
    }
  }
  validarRangoPeriodos() {
    if (this.todosLosPeriodos) {
      this.errorValidacion = null;
      return null;
    }
    if (!this.periodoDesde && !this.periodoHasta) {
      this.errorValidacion = 'Seleccion\xE1 al menos un Per\xEDodo Desde/Hasta o marc\xE1 "Todos los per\xEDodos".';
      return this.errorValidacion;
    }
    if (this.periodoDesde && this.periodoHasta && this.periodoDesde > this.periodoHasta) {
      this.errorValidacion = "El Per\xEDodo Desde no puede ser posterior al Per\xEDodo Hasta.";
      return this.errorValidacion;
    }
    this.errorValidacion = null;
    return null;
  }
  solicitarResumen() {
    if (this.validarRangoPeriodos()) {
      this.resumen = null;
      this.cargandoResumen = false;
      this.cdr.markForCheck();
      return;
    }
    this.cargandoResumen = true;
    this.cdr.markForCheck();
    this.resumenTrigger$.next();
  }
  construirPayload() {
    return {
      todosLosPeriodos: this.todosLosPeriodos,
      periodoDesde: this.todosLosPeriodos ? null : this.periodoDesde || null,
      periodoHasta: this.todosLosPeriodos ? null : this.periodoHasta || null,
      codigosCobertura: Array.from(this.codigosSeleccionados),
      tipoRegistro: this.tipoRegistro
    };
  }
  confirmarYExportar() {
    if (!this.puedeExportar)
      return;
    this.exportando = true;
    this.errorOperacion = null;
    this.cdr.markForCheck();
    const payload = this.construirPayload();
    this.adminService.exportarDebitosTrabajadosExcel(payload).subscribe({
      next: (resp) => {
        const blob = resp.body;
        if (!blob) {
          this.exportando = false;
          this.errorOperacion = "El servidor devolvi\xF3 una respuesta vac\xEDa al generar el archivo Excel.";
          this.cdr.markForCheck();
          return;
        }
        const filename = this.extraerNombreArchivo(resp.headers.get("Content-Disposition")) || this.generarNombreFallback();
        this.dispararDescarga(blob, filename);
        const totalReg = this.resumen?.totalRegistros ?? 0;
        this.exportando = false;
        this.cdr.markForCheck();
        this.exportacionExitosa.emit(`Excel "${filename}" descargado correctamente (${totalReg.toLocaleString("es-AR")} d\xE9bitos trabajados).`);
        this.cerrar.emit();
      },
      error: (err) => {
        this.exportando = false;
        if (err?.error instanceof Blob) {
          err.error.text().then((texto) => {
            try {
              const parsed = JSON.parse(texto);
              this.errorOperacion = parsed.error || "Ocurri\xF3 un error al generar el archivo Excel.";
            } catch {
              this.errorOperacion = "Ocurri\xF3 un error al generar el archivo Excel.";
            }
            this.cdr.markForCheck();
          });
        } else {
          this.errorOperacion = err?.error?.error || "Ocurri\xF3 un error al generar el archivo Excel.";
          this.cdr.markForCheck();
        }
      }
    });
  }
  cerrarModal() {
    if (this.exportando)
      return;
    this.cerrar.emit();
  }
  formatearPeriodoLegible(ym) {
    if (!ym)
      return "\u2014";
    const [anio, mes] = ym.split("-");
    return anio && mes ? `${mes}/${anio}` : ym;
  }
  formatearMoneda(valor) {
    const n = Number(valor || 0);
    return n.toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }
  extraerNombreArchivo(contentDisposition) {
    if (!contentDisposition)
      return null;
    const matchUtf8 = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
    if (matchUtf8 && matchUtf8[1]) {
      try {
        return decodeURIComponent(matchUtf8[1].trim());
      } catch {
        return matchUtf8[1].trim();
      }
    }
    const matchBasic = /filename="?([^";]+)"?/i.exec(contentDisposition);
    return matchBasic && matchBasic[1] ? matchBasic[1].trim() : null;
  }
  generarNombreFallback() {
    const hoy = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    if (this.todosLosPeriodos) {
      return `Debitos_Trabajados_Historico_${hoy}.xlsx`;
    }
    return `Debitos_Trabajados_${this.periodoDesde || "Inicio"}_a_${this.periodoHasta || "Actual"}.xlsx`;
  }
  dispararDescarga(blob, filename) {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
  static \u0275fac = function ExtraerDebitosModalComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _ExtraerDebitosModalComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _ExtraerDebitosModalComponent, selectors: [["app-extraer-debitos-modal"]], inputs: { visible: "visible" }, outputs: { cerrar: "cerrar", exportacionExitosa: "exportacionExitosa" }, features: [\u0275\u0275NgOnChangesFeature], decls: 1, vars: 1, consts: [["class", "ext-modal-backdrop", 3, "click", 4, "ngIf"], [1, "ext-modal-backdrop", 3, "click"], ["role", "dialog", "aria-modal", "true", "aria-labelledby", "ext-modal-title", 1, "ext-modal-dialog", 3, "click"], [1, "ext-modal-header"], [1, "ext-title-group"], ["aria-hidden", "true", 1, "ext-header-badge"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round", "stroke-linejoin", "round", 1, "icon-18"], ["d", "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"], ["d", "M14 2v4a2 2 0 0 0 2 2h4"], ["d", "M8 13h2"], ["d", "M14 13h2"], ["d", "M8 17h2"], ["d", "M14 17h2"], [1, "ext-title-text"], ["id", "ext-modal-title", 1, "ext-title"], [1, "ext-subtitle"], ["type", "button", "aria-label", "Cerrar modal", "title", "Cerrar", 1, "btn-close-ext", 3, "click", "disabled"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round", "stroke-linejoin", "round", 1, "icon-16"], ["d", "M18 6 6 18"], ["d", "m6 6 12 12"], [1, "ext-modal-body"], ["class", "ext-loading-box", 4, "ngIf"], [4, "ngIf"], ["class", "ext-kpi-bar", 4, "ngIf"], [1, "ext-modal-footer"], ["type", "button", 1, "ext-btn-cancel", 3, "click", "disabled"], ["type", "button", "id", "btn-confirmar-exportar-debitos", 1, "ext-btn-export", 3, "click", "disabled"], ["class", "icon-16", "viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round", "stroke-linejoin", "round", 4, "ngIf"], ["class", "icon-16 ext-spin", "viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round", "stroke-linejoin", "round", 4, "ngIf"], [1, "ext-loading-box"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round", "stroke-linejoin", "round", 1, "icon-16", "ext-spin"], ["d", "M21 12a9 9 0 1 1-6.219-8.56"], ["class", "ext-alert ext-alert-error", 4, "ngIf"], [1, "ext-section"], [1, "ext-section-header"], [1, "ext-section-title"], ["class", "ext-range-hint tabular-nums", 4, "ngIf"], ["for", "chk-todos-periodos", 1, "ext-checkbox-row"], ["id", "chk-todos-periodos", "type", "checkbox", 1, "ext-checkbox", 3, "ngModelChange", "ngModel", "disabled"], [1, "ext-check-label-main"], [1, "ext-check-label-sub"], [1, "ext-period-grid"], [1, "ext-field"], ["for", "input-periodo-desde"], [1, "ext-input-with-icon"], ["id", "input-periodo-desde", "type", "month", 1, "ext-input", "ext-month-input", 3, "ngModelChange", "ngModel", "disabled"], ["aria-hidden", "true", 1, "ext-input-trailing-icon"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round", "stroke-linejoin", "round", 1, "icon-15"], ["d", "M8 2v4"], ["d", "M16 2v4"], ["width", "18", "height", "18", "x", "3", "y", "4", "rx", "2"], ["d", "M3 10h18"], ["for", "input-periodo-hasta"], ["id", "input-periodo-hasta", "type", "month", 1, "ext-input", "ext-month-input", 3, "ngModelChange", "ngModel", "disabled"], ["class", "ext-alert ext-alert-warn", 4, "ngIf"], [1, "ext-section", "ext-section-inline"], ["role", "group", "aria-label", "Modalidad de registro", 1, "ext-segmented"], ["type", "button", 1, "ext-seg-btn", 3, "click", "disabled"], [1, "ext-section", "ext-section-coberturas"], [1, "ext-selection-badge", "tabular-nums"], [1, "ext-cob-toolbar"], [1, "ext-search-wrapper"], ["aria-hidden", "true", 1, "ext-search-icon"], ["cx", "11", "cy", "11", "r", "8"], ["d", "m21 21-4.3-4.3"], ["type", "text", "placeholder", "Buscar obra social o prepaga por nombre o c\xF3digo...", 1, "ext-input", "ext-search-input", 3, "ngModelChange", "ngModel", "disabled"], ["type", "button", 1, "ext-btn-clear-rose", 3, "click", "disabled"], ["class", "ext-chips", 4, "ngIf"], [1, "ext-table-card"], [1, "ext-table-scroll"], [1, "ext-cob-table"], [1, "col-sel"], [1, "th-sel-wrap"], ["type", "checkbox", "aria-label", "Seleccionar o deseleccionar todas las instituciones visibles", "title", "Seleccionar / deseleccionar visibles", 1, "ext-checkbox", 3, "change", "checked", "indeterminate", "disabled"], ["type", "button", "title", "Ordenar por seleccionadas", 1, "th-sort-btn", 3, "click"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round", "stroke-linejoin", "round", 1, "icon-13"], ["d", "m7 15 5 5 5-5"], ["d", "m7 9 5-5 5 5"], [1, "col-codigo"], ["type", "button", 1, "th-sort-btn", 3, "click"], [1, "col-nombre"], [1, "col-reg"], ["type", "button", 1, "th-sort-btn", "th-sort-right", 3, "click"], ["class", "ext-cob-row", 3, "selected", "click", 4, "ngFor", "ngForOf"], [1, "ext-help-note"], [1, "ext-alert", "ext-alert-error"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round", "stroke-linejoin", "round", 1, "icon-16", "ext-alert-icon"], ["d", "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"], ["d", "M12 9v4"], ["d", "M12 17h.01"], [1, "ext-range-hint", "tabular-nums"], [1, "ext-alert", "ext-alert-warn"], [1, "ext-chips"], ["class", "ext-chip", 4, "ngFor", "ngForOf"], ["type", "button", "class", "ext-chip-toggle", 3, "click", 4, "ngIf"], [1, "ext-chip"], [1, "ext-chip-text"], ["type", "button", "aria-label", "Quitar instituci\xF3n", "title", "Quitar instituci\xF3n", 1, "ext-chip-remove", 3, "click", "disabled"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2.2", "stroke-linecap", "round", "stroke-linejoin", "round", 1, "icon-12"], ["type", "button", 1, "ext-chip-toggle", 3, "click"], [1, "ext-cob-row", 3, "click"], [1, "col-sel", 3, "click"], ["type", "checkbox", 1, "ext-checkbox", 3, "change", "checked", "disabled"], [1, "ext-cob-code", "tabular-nums"], [1, "ext-cob-name", 3, "title"], [1, "ext-cob-count", "tabular-nums"], ["colspan", "4", 1, "ext-cob-empty"], [1, "ext-kpi-bar"], ["class", "ext-summary-loading", 4, "ngIf"], [1, "ext-summary-loading"], ["class", "ext-kpi-grid", 4, "ngIf"], ["class", "ext-empty-warning", 4, "ngIf"], [1, "ext-kpi-grid"], [1, "ext-kpi-card"], [1, "ext-kpi-label"], [1, "ext-kpi-value", "ext-kpi-neutral", "tabular-nums"], [1, "ext-kpi-sub", "tabular-nums"], [1, "ext-kpi-value", "ext-kpi-danger", "tabular-nums"], [1, "ext-kpi-sub"], [1, "ext-kpi-value", "ext-kpi-success", "tabular-nums"], [1, "ext-empty-warning"], ["cx", "12", "cy", "12", "r", "10"], ["d", "M12 16v-4"], ["d", "M12 8h.01"], ["d", "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"], ["points", "7 10 12 15 17 10"], ["x1", "12", "x2", "12", "y1", "15", "y2", "3"]], template: function ExtraerDebitosModalComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275template(0, ExtraerDebitosModalComponent_div_0_Template, 33, 9, "div", 0);
    }
    if (rf & 2) {
      \u0275\u0275property("ngIf", ctx.visible);
    }
  }, dependencies: [CommonModule, NgForOf, NgIf, FormsModule, DefaultValueAccessor, CheckboxControlValueAccessor, NgControlStatus, NgModel, DecimalPipe], styles: ['\n.tabular-nums[_ngcontent-%COMP%] {\n  font-variant-numeric: tabular-nums;\n}\n.icon-18[_ngcontent-%COMP%] {\n  width: 18px;\n  height: 18px;\n  flex-shrink: 0;\n}\n.icon-16[_ngcontent-%COMP%] {\n  width: 16px;\n  height: 16px;\n  flex-shrink: 0;\n}\n.icon-15[_ngcontent-%COMP%] {\n  width: 15px;\n  height: 15px;\n  flex-shrink: 0;\n}\n.icon-13[_ngcontent-%COMP%] {\n  width: 13px;\n  height: 13px;\n  flex-shrink: 0;\n}\n.icon-12[_ngcontent-%COMP%] {\n  width: 12px;\n  height: 12px;\n  flex-shrink: 0;\n}\n.ext-spin[_ngcontent-%COMP%] {\n  animation: _ngcontent-%COMP%_extSpin 0.9s linear infinite;\n}\n@keyframes _ngcontent-%COMP%_extSpin {\n  from {\n    transform: rotate(0deg);\n  }\n  to {\n    transform: rotate(360deg);\n  }\n}\n.ext-modal-backdrop[_ngcontent-%COMP%] {\n  position: fixed;\n  inset: 0;\n  background: rgba(15, 23, 42, 0.56);\n  -webkit-backdrop-filter: blur(3px);\n  backdrop-filter: blur(3px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 1250;\n  padding: 16px;\n}\n.ext-modal-dialog[_ngcontent-%COMP%] {\n  width: min(880px, 96vw);\n  max-height: 90vh;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n  background: #ffffff;\n  color: #0f172a;\n  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25);\n  font-family:\n    Inter,\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    sans-serif;\n}\n.ext-modal-header[_ngcontent-%COMP%] {\n  flex-shrink: 0;\n  padding: 16px 24px;\n  border-bottom: 1px solid #e2e8f0;\n  background: rgba(248, 250, 252, 0.7);\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n}\n.ext-title-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n}\n.ext-header-badge[_ngcontent-%COMP%] {\n  padding: 10px;\n  border-radius: 12px;\n  background: #ecfdf5;\n  border: 1px solid #a7f3d0;\n  color: #059669;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex-shrink: 0;\n}\n.ext-title-text[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n}\n.ext-title[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.125rem;\n  line-height: 1.35;\n  font-weight: 600;\n  color: #0f172a;\n}\n.ext-subtitle[_ngcontent-%COMP%] {\n  margin: 2px 0 0 0;\n  font-size: 0.75rem;\n  line-height: 1.4;\n  color: #64748b;\n}\n.btn-close-ext[_ngcontent-%COMP%] {\n  padding: 6px;\n  border-radius: 8px;\n  border: none;\n  background: transparent;\n  color: #94a3b8;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n  transition: background-color 0.15s ease, color 0.15s ease;\n  flex-shrink: 0;\n}\n.btn-close-ext[_ngcontent-%COMP%]:hover:not(:disabled) {\n  color: #334155;\n  background: #f1f5f9;\n}\n.btn-close-ext[_ngcontent-%COMP%]:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n}\n.ext-modal-body[_ngcontent-%COMP%] {\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow-y: auto;\n  padding: 20px;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n.ext-loading-box[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  padding: 44px 20px;\n  color: #64748b;\n  font-size: 0.875rem;\n}\n.ext-section[_ngcontent-%COMP%] {\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n  background: rgba(248, 250, 252, 0.4);\n  padding: 16px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.ext-section-inline[_ngcontent-%COMP%] {\n  padding: 12px 16px;\n  flex-direction: row;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n}\n.ext-section-coberturas[_ngcontent-%COMP%] {\n  gap: 12px;\n}\n.ext-section-header[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n}\n.ext-section-title[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 0.875rem;\n  font-weight: 600;\n  color: #0f172a;\n}\n.ext-range-hint[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.ext-range-hint[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #334155;\n  font-weight: 600;\n}\n.ext-checkbox-row[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 0.8125rem;\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n}\n.ext-checkbox[_ngcontent-%COMP%] {\n  width: 15px;\n  height: 15px;\n  accent-color: #2563eb;\n  cursor: pointer;\n  flex-shrink: 0;\n}\n.ext-check-label-main[_ngcontent-%COMP%] {\n  font-weight: 500;\n  color: #1e293b;\n}\n.ext-check-label-sub[_ngcontent-%COMP%] {\n  color: #64748b;\n}\n.ext-period-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px;\n  margin-top: 2px;\n}\n.ext-disabled-group[_ngcontent-%COMP%] {\n  opacity: 0.5;\n}\n.ext-field[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n}\n.ext-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  font-weight: 500;\n  color: #475569;\n}\n.ext-input-with-icon[_ngcontent-%COMP%] {\n  position: relative;\n  display: flex;\n  align-items: center;\n}\n.ext-input[_ngcontent-%COMP%] {\n  width: 100%;\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  color: #1e293b;\n  border-radius: 8px;\n  padding: 8px 12px;\n  font-size: 0.875rem;\n  line-height: 1.25rem;\n  transition: border-color 0.15s ease, box-shadow 0.15s ease;\n}\n.ext-input[_ngcontent-%COMP%]::placeholder {\n  color: #94a3b8;\n}\n.ext-input[_ngcontent-%COMP%]:focus {\n  outline: none;\n  border-color: #2563eb;\n  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);\n}\n.ext-input[_ngcontent-%COMP%]:disabled {\n  cursor: not-allowed;\n}\n.ext-month-input[_ngcontent-%COMP%] {\n  padding-right: 34px;\n}\n.ext-month-input[_ngcontent-%COMP%]::-webkit-calendar-picker-indicator {\n  opacity: 0;\n  position: absolute;\n  right: 8px;\n  width: 24px;\n  height: 24px;\n  cursor: pointer;\n  z-index: 2;\n}\n.ext-input-trailing-icon[_ngcontent-%COMP%] {\n  position: absolute;\n  right: 10px;\n  color: #94a3b8;\n  pointer-events: none;\n  display: inline-flex;\n  align-items: center;\n}\n.ext-segmented[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  border: 1px solid #e2e8f0;\n  padding: 4px;\n  border-radius: 8px;\n  display: inline-flex;\n  gap: 2px;\n}\n.ext-seg-btn[_ngcontent-%COMP%] {\n  border: none;\n  background: transparent;\n  padding: 6px 14px;\n  border-radius: 6px;\n  font-size: 0.75rem;\n  font-weight: 500;\n  color: #475569;\n  cursor: pointer;\n  transition:\n    background-color 0.15s ease,\n    color 0.15s ease,\n    box-shadow 0.15s ease;\n}\n.ext-seg-btn[_ngcontent-%COMP%]:hover:not(.active):not(:disabled) {\n  color: #0f172a;\n}\n.ext-seg-btn.active[_ngcontent-%COMP%] {\n  background: #2563eb;\n  color: #ffffff;\n  font-weight: 500;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12);\n}\n.ext-seg-btn[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.ext-selection-badge[_ngcontent-%COMP%] {\n  padding: 2px 10px;\n  border-radius: 9999px;\n  font-size: 0.75rem;\n  font-weight: 500;\n  background: #f1f5f9;\n  border: 1px solid #e2e8f0;\n  color: #475569;\n}\n.ext-selection-badge.has-selection[_ngcontent-%COMP%] {\n  background: #f0f9ff;\n  border-color: #bae6fd;\n  color: #0369a1;\n}\n.ext-cob-toolbar[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.ext-search-wrapper[_ngcontent-%COMP%] {\n  position: relative;\n  flex: 1 1 auto;\n  display: flex;\n  align-items: center;\n}\n.ext-search-icon[_ngcontent-%COMP%] {\n  position: absolute;\n  left: 11px;\n  color: #94a3b8;\n  pointer-events: none;\n  display: inline-flex;\n  align-items: center;\n}\n.ext-search-input[_ngcontent-%COMP%] {\n  padding-left: 34px;\n  font-size: 0.8125rem;\n}\n.ext-btn-clear-rose[_ngcontent-%COMP%] {\n  padding: 8px 12px;\n  border-radius: 8px;\n  font-size: 0.75rem;\n  font-weight: 500;\n  background: #fff1f2;\n  border: 1px solid #fecdd3;\n  color: #e11d48;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color 0.15s ease, border-color 0.15s ease;\n}\n.ext-btn-clear-rose[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #ffe4e6;\n}\n.ext-btn-clear-rose[_ngcontent-%COMP%]:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n}\n.ext-chips[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n.ext-chip[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  background: #f0f9ff;\n  border: 1px solid #bae6fd;\n  color: #0369a1;\n  font-size: 0.75rem;\n  font-weight: 500;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  max-width: 240px;\n}\n.ext-chip-text[_ngcontent-%COMP%] {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ext-chip-remove[_ngcontent-%COMP%] {\n  border: none;\n  background: transparent;\n  color: inherit;\n  opacity: 0.75;\n  cursor: pointer;\n  padding: 0;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n.ext-chip-remove[_ngcontent-%COMP%]:hover:not(:disabled) {\n  opacity: 1;\n}\n.ext-chip-toggle[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  border: 1px solid #e2e8f0;\n  color: #475569;\n  font-size: 0.75rem;\n  font-weight: 500;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  cursor: pointer;\n  transition: background-color 0.15s ease;\n}\n.ext-chip-toggle[_ngcontent-%COMP%]:hover {\n  background: #e2e8f0;\n}\n.ext-table-card[_ngcontent-%COMP%] {\n  border-radius: 8px;\n  border: 1px solid #e2e8f0;\n  background: #ffffff;\n  overflow: hidden;\n}\n.ext-table-scroll[_ngcontent-%COMP%] {\n  max-height: 210px;\n  overflow-y: auto;\n}\n.ext-cob-table[_ngcontent-%COMP%] {\n  width: 100%;\n  border-collapse: collapse;\n  table-layout: fixed;\n}\n.ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%] {\n  position: sticky;\n  top: 0;\n  z-index: 2;\n  background: rgba(241, 245, 249, 0.94);\n  -webkit-backdrop-filter: blur(4px);\n  backdrop-filter: blur(4px);\n}\n.ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  border-bottom: 1px solid #e2e8f0;\n  padding: 8px 10px;\n  text-align: left;\n  font-size: 0.75rem;\n  font-weight: 600;\n  color: #475569;\n  white-space: nowrap;\n}\n.ext-cob-table[_ngcontent-%COMP%]   th.col-sel[_ngcontent-%COMP%], \n.ext-cob-table[_ngcontent-%COMP%]   td.col-sel[_ngcontent-%COMP%] {\n  width: 78px;\n}\n.ext-cob-table[_ngcontent-%COMP%]   th.col-codigo[_ngcontent-%COMP%], \n.ext-cob-table[_ngcontent-%COMP%]   td.col-codigo[_ngcontent-%COMP%] {\n  width: 96px;\n}\n.ext-cob-table[_ngcontent-%COMP%]   th.col-reg[_ngcontent-%COMP%], \n.ext-cob-table[_ngcontent-%COMP%]   td.col-reg[_ngcontent-%COMP%] {\n  width: 112px;\n  text-align: right;\n}\n.th-sel-wrap[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n}\n.th-sort-btn[_ngcontent-%COMP%] {\n  border: none;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  padding: 0;\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  cursor: pointer;\n  transition: color 0.15s ease;\n}\n.th-sort-btn[_ngcontent-%COMP%]:hover, \n.th-sort-btn.active[_ngcontent-%COMP%] {\n  color: #0284c7;\n}\n.th-sort-right[_ngcontent-%COMP%] {\n  margin-left: auto;\n}\n.ext-cob-row[_ngcontent-%COMP%] {\n  cursor: pointer;\n  border-bottom: 1px solid #f1f5f9;\n  transition: background-color 0.12s ease;\n}\n.ext-cob-row[_ngcontent-%COMP%]:nth-child(odd) {\n  background: #ffffff;\n}\n.ext-cob-row[_ngcontent-%COMP%]:nth-child(even) {\n  background: rgba(248, 250, 252, 0.5);\n}\n.ext-cob-row[_ngcontent-%COMP%]:hover {\n  background: rgba(240, 249, 255, 0.55);\n}\n.ext-cob-row.selected[_ngcontent-%COMP%] {\n  background: rgba(224, 242, 254, 0.45);\n}\n.ext-cob-row[_ngcontent-%COMP%]:last-child {\n  border-bottom: none;\n}\n.ext-cob-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  padding: 7px 10px;\n  vertical-align: middle;\n}\n.ext-cob-code[_ngcontent-%COMP%] {\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    Monaco,\n    Consolas,\n    monospace;\n  font-size: 0.75rem;\n  font-weight: 500;\n  color: #0284c7;\n}\n.ext-cob-name[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 0.75rem;\n  color: #1e293b;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ext-cob-count[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.ext-cob-empty[_ngcontent-%COMP%] {\n  padding: 20px 12px;\n  text-align: center;\n  font-size: 0.8125rem;\n  color: #64748b;\n}\n.ext-help-note[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.ext-kpi-bar[_ngcontent-%COMP%] {\n  flex-shrink: 0;\n  padding: 12px 20px 10px 20px;\n  background: #ffffff;\n  border-top: 1px solid #e2e8f0;\n}\n.ext-summary-loading[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  padding: 16px 0;\n  font-size: 0.8125rem;\n  color: #475569;\n  font-weight: 500;\n}\n.ext-kpi-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 12px;\n}\n.ext-kpi-card[_ngcontent-%COMP%] {\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n  background: rgba(248, 250, 252, 0.6);\n  padding: 14px;\n  display: flex;\n  flex-direction: column;\n}\n.ext-kpi-label[_ngcontent-%COMP%] {\n  font-size: 0.6875rem;\n  font-weight: 600;\n  letter-spacing: 0.04em;\n  text-transform: uppercase;\n  color: #64748b;\n}\n.ext-kpi-value[_ngcontent-%COMP%] {\n  margin-top: 4px;\n  font-size: clamp(1.125rem, 1.85vw, 1.5rem);\n  line-height: 1.2;\n  font-weight: 700;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.ext-kpi-neutral[_ngcontent-%COMP%] {\n  color: #0f172a;\n}\n.ext-kpi-danger[_ngcontent-%COMP%] {\n  color: #dc2626;\n}\n.ext-kpi-success[_ngcontent-%COMP%] {\n  color: #059669;\n}\n.ext-kpi-sub[_ngcontent-%COMP%] {\n  margin-top: 4px;\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.ext-empty-warning[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 12px;\n  border-radius: 8px;\n  background: #fffbeb;\n  border: 1px solid #fde68a;\n  color: #92400e;\n  font-size: 0.8125rem;\n  font-weight: 500;\n}\n.ext-alert[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 12px;\n  border-radius: 8px;\n  font-size: 0.8125rem;\n  font-weight: 500;\n}\n.ext-alert-icon[_ngcontent-%COMP%] {\n  flex-shrink: 0;\n}\n.ext-alert-error[_ngcontent-%COMP%] {\n  background: #fef2f2;\n  border: 1px solid #fecaca;\n  color: #991b1b;\n}\n.ext-alert-warn[_ngcontent-%COMP%] {\n  background: #fffbeb;\n  border: 1px solid #fde68a;\n  color: #92400e;\n}\n.ext-modal-footer[_ngcontent-%COMP%] {\n  flex-shrink: 0;\n  padding: 16px 24px;\n  border-top: 1px solid #e2e8f0;\n  background: rgba(248, 250, 252, 0.7);\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 12px;\n}\n.ext-btn-cancel[_ngcontent-%COMP%] {\n  padding: 8px 16px;\n  border-radius: 8px;\n  font-size: 0.75rem;\n  font-weight: 500;\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n  color: #334155;\n  cursor: pointer;\n  transition: background-color 0.15s ease, border-color 0.15s ease;\n}\n.ext-btn-cancel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #f8fafc;\n}\n.ext-btn-export[_ngcontent-%COMP%] {\n  padding: 8px 16px;\n  border-radius: 8px;\n  border: none;\n  font-size: 0.75rem;\n  font-weight: 500;\n  background: #059669;\n  color: #ffffff;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12);\n  cursor: pointer;\n  transition: background-color 0.15s ease, opacity 0.15s ease;\n}\n.ext-btn-export[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #047857;\n}\n.ext-btn-export[_ngcontent-%COMP%]:disabled, \n.ext-btn-cancel[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-modal-backdrop[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-modal-backdrop[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-modal-backdrop[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-modal-backdrop[_ngcontent-%COMP%] {\n  background: rgba(2, 6, 23, 0.74);\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-modal-dialog[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-modal-dialog[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-modal-dialog[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-modal-dialog[_ngcontent-%COMP%] {\n  border-color: #1e293b;\n  background: #0f172a;\n  color: #f1f5f9;\n  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.65);\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-modal-header[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-modal-header[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-modal-header[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-modal-header[_ngcontent-%COMP%] {\n  border-bottom-color: #1e293b;\n  background: #111827;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-header-badge[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-header-badge[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-header-badge[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-header-badge[_ngcontent-%COMP%] {\n  background: rgba(2, 44, 34, 0.55);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #34d399;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-title[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-title[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-title[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-title[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-section-title[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-section-title[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-section-title[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-section-title[_ngcontent-%COMP%] {\n  color: #f1f5f9;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-subtitle[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-subtitle[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-subtitle[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-subtitle[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-range-hint[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-range-hint[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-range-hint[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-range-hint[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-check-label-sub[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-check-label-sub[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-check-label-sub[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-check-label-sub[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-help-note[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-help-note[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-help-note[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-help-note[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-kpi-sub[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-kpi-sub[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-kpi-sub[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-kpi-sub[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-count[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-count[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-cob-count[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-cob-count[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-empty[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-empty[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-cob-empty[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-cob-empty[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-range-hint[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-range-hint[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-range-hint[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-range-hint[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-check-label-main[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-check-label-main[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-check-label-main[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-check-label-main[_ngcontent-%COMP%] {\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-close-ext[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-close-ext[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .btn-close-ext[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .btn-close-ext[_ngcontent-%COMP%]:hover:not(:disabled) {\n  color: #e2e8f0;\n  background: #1e293b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-section[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-section[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-section[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-section[_ngcontent-%COMP%] {\n  border-color: #1e293b;\n  background: rgba(17, 24, 39, 0.8);\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border-color: rgba(51, 65, 85, 0.8);\n  color: #f1f5f9;\n  color-scheme: dark;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%]::placeholder, [data-theme="dark"]   [_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%]::placeholder, \n.dark[_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%]::placeholder, .dark   [_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%]::placeholder {\n  color: #64748b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%]:focus, \n.dark[_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%]:focus, .dark   [_nghost-%COMP%]   .ext-input[_ngcontent-%COMP%]:focus {\n  border-color: #3b82f6;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-segmented[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-segmented[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-segmented[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-segmented[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border-color: #1e293b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-seg-btn[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-seg-btn[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-seg-btn[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-seg-btn[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-seg-btn[_ngcontent-%COMP%]:hover:not(.active):not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .ext-seg-btn[_ngcontent-%COMP%]:hover:not(.active):not(:disabled), \n.dark[_nghost-%COMP%]   .ext-seg-btn[_ngcontent-%COMP%]:hover:not(.active):not(:disabled), .dark   [_nghost-%COMP%]   .ext-seg-btn[_ngcontent-%COMP%]:hover:not(.active):not(:disabled) {\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-seg-btn.active[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-seg-btn.active[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-seg-btn.active[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-seg-btn.active[_ngcontent-%COMP%] {\n  background: #2563eb;\n  color: #ffffff;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-selection-badge[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-selection-badge[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-selection-badge[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-selection-badge[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-selection-badge.has-selection[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-selection-badge.has-selection[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-selection-badge.has-selection[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-selection-badge.has-selection[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-chip[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-chip[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-chip[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-chip[_ngcontent-%COMP%] {\n  background: rgba(8, 47, 73, 0.5);\n  border-color: rgba(7, 89, 133, 0.6);\n  color: #7dd3fc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-btn-clear-rose[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-btn-clear-rose[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-btn-clear-rose[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-btn-clear-rose[_ngcontent-%COMP%] {\n  background: rgba(76, 5, 25, 0.4);\n  border-color: rgba(159, 18, 57, 0.5);\n  color: #fb7185;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-btn-clear-rose[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .ext-btn-clear-rose[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .ext-btn-clear-rose[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .ext-btn-clear-rose[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(76, 5, 25, 0.7);\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-chip-toggle[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-chip-toggle[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-chip-toggle[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-chip-toggle[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-chip-toggle[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .ext-chip-toggle[_ngcontent-%COMP%]:hover, \n.dark[_nghost-%COMP%]   .ext-chip-toggle[_ngcontent-%COMP%]:hover, .dark   [_nghost-%COMP%]   .ext-chip-toggle[_ngcontent-%COMP%]:hover {\n  background: #334155;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-table-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-table-card[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-table-card[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-table-card[_ngcontent-%COMP%] {\n  border-color: #1e293b;\n  background: #0f172a;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%] {\n  background: #161f33;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-cob-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  border-bottom-color: #1e293b;\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .th-sort-btn[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .th-sort-btn[_ngcontent-%COMP%]:hover, \n.dark[_nghost-%COMP%]   .th-sort-btn[_ngcontent-%COMP%]:hover, .dark   [_nghost-%COMP%]   .th-sort-btn[_ngcontent-%COMP%]:hover, \n[data-theme="dark"][_nghost-%COMP%]   .th-sort-btn.active[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .th-sort-btn.active[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .th-sort-btn.active[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .th-sort-btn.active[_ngcontent-%COMP%] {\n  color: #38bdf8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%] {\n  border-bottom-color: rgba(30, 41, 59, 0.55);\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:nth-child(odd), [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:nth-child(odd), \n.dark[_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:nth-child(odd), .dark   [_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:nth-child(odd) {\n  background: #0f172a;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:nth-child(even), [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:nth-child(even), \n.dark[_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:nth-child(even), .dark   [_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:nth-child(even) {\n  background: #131c31;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:hover, \n.dark[_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:hover, .dark   [_nghost-%COMP%]   .ext-cob-row[_ngcontent-%COMP%]:hover {\n  background: rgba(30, 41, 59, 0.55);\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-row.selected[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-row.selected[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-cob-row.selected[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-cob-row.selected[_ngcontent-%COMP%] {\n  background: rgba(12, 74, 110, 0.28);\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-code[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-code[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-cob-code[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-cob-code[_ngcontent-%COMP%] {\n  color: #38bdf8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-cob-name[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-cob-name[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-cob-name[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-cob-name[_ngcontent-%COMP%] {\n  color: #f1f5f9;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-kpi-bar[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-kpi-bar[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-kpi-bar[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-kpi-bar[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border-top-color: #1e293b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-kpi-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-kpi-card[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-kpi-card[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-kpi-card[_ngcontent-%COMP%] {\n  border-color: #1e293b;\n  background: #111827;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-kpi-label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-kpi-label[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-kpi-label[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-kpi-label[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-kpi-neutral[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-kpi-neutral[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-kpi-neutral[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-kpi-neutral[_ngcontent-%COMP%] {\n  color: #ffffff;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-kpi-danger[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-kpi-danger[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-kpi-danger[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-kpi-danger[_ngcontent-%COMP%] {\n  color: #f87171;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-kpi-success[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-kpi-success[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-kpi-success[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-kpi-success[_ngcontent-%COMP%] {\n  color: #34d399;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-summary-loading[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-summary-loading[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-summary-loading[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-summary-loading[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-empty-warning[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-empty-warning[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-empty-warning[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-empty-warning[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .ext-alert-warn[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-alert-warn[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-alert-warn[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-alert-warn[_ngcontent-%COMP%] {\n  background: rgba(69, 26, 3, 0.45);\n  border-color: rgba(146, 64, 14, 0.55);\n  color: #fcd34d;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-alert-error[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-alert-error[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-alert-error[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-alert-error[_ngcontent-%COMP%] {\n  background: rgba(69, 10, 10, 0.5);\n  border-color: rgba(153, 27, 27, 0.6);\n  color: #fca5a5;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-modal-footer[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-modal-footer[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-modal-footer[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-modal-footer[_ngcontent-%COMP%] {\n  border-top-color: #1e293b;\n  background: #111827;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-btn-cancel[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .ext-btn-cancel[_ngcontent-%COMP%], \n.dark[_nghost-%COMP%]   .ext-btn-cancel[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .ext-btn-cancel[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-btn-cancel[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .ext-btn-cancel[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .ext-btn-cancel[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .ext-btn-cancel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #334155;\n}\n[data-theme="dark"][_nghost-%COMP%]   .ext-btn-export[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .ext-btn-export[_ngcontent-%COMP%]:hover:not(:disabled), \n.dark[_nghost-%COMP%]   .ext-btn-export[_ngcontent-%COMP%]:hover:not(:disabled), .dark   [_nghost-%COMP%]   .ext-btn-export[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #10b981;\n}\n@media (max-width: 640px) {\n  .ext-period-grid[_ngcontent-%COMP%], \n   .ext-kpi-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .ext-section-inline[_ngcontent-%COMP%] {\n    flex-direction: column;\n    align-items: flex-start;\n  }\n}\n/*# sourceMappingURL=extraer-debitos-modal.component.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(ExtraerDebitosModalComponent, [{
    type: Component,
    args: [{ selector: "app-extraer-debitos-modal", standalone: true, imports: [CommonModule, FormsModule], template: `<div class="ext-modal-backdrop" *ngIf="visible" (click)="cerrarModal()">
  <div class="ext-modal-dialog" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" aria-labelledby="ext-modal-title">

    <!-- 1. CABECERA FIJA -->
    <header class="ext-modal-header">
      <div class="ext-title-group">
        <div class="ext-header-badge" aria-hidden="true">
          <!-- Lucide FileSpreadsheet -->
          <svg class="icon-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
            <path d="M14 2v4a2 2 0 0 0 2 2h4" />
            <path d="M8 13h2" />
            <path d="M14 13h2" />
            <path d="M8 17h2" />
            <path d="M14 17h2" />
          </svg>
        </div>
        <div class="ext-title-text">
          <h3 id="ext-modal-title" class="ext-title">Extraer D\xE9bitos Trabajados a Excel</h3>
          <p class="ext-subtitle">
            Exportaci\xF3n completa (65 columnas, formato Tablero de Control) con respaldo de instituci\xF3n y modalidad desde factura.
          </p>
        </div>
      </div>

      <button type="button" class="btn-close-ext" (click)="cerrarModal()" [disabled]="exportando" aria-label="Cerrar modal" title="Cerrar">
        <!-- Lucide X -->
        <svg class="icon-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
    </header>

    <!-- 2. CUERPO CENTRAL SCROLLEABLE \xDANICO (3 SECCIONES DE FILTROS) -->
    <div class="ext-modal-body">

      <!-- Estado de carga inicial -->
      <div class="ext-loading-box" *ngIf="cargandoFiltros">
        <svg class="icon-16 ext-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
        <span>Cargando per\xEDodos y coberturas disponibles...</span>
      </div>

      <ng-container *ngIf="!cargandoFiltros">

        <!-- Alerta de error de operaci\xF3n -->
        <div class="ext-alert ext-alert-error" *ngIf="errorOperacion">
          <svg class="icon-16 ext-alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
          <span>{{ errorOperacion }}</span>
        </div>

        <!-- SECCI\xD3N 1: PER\xCDODO DE FACTURA MADRE -->
        <section class="ext-section">
          <div class="ext-section-header">
            <h4 class="ext-section-title">1. Per\xEDodo de Factura Madre</h4>
            <span class="ext-range-hint tabular-nums" *ngIf="periodoMin && periodoMax">
              Disponible en base: <strong>{{ formatearPeriodoLegible(periodoMin) }}</strong> a <strong>{{ formatearPeriodoLegible(periodoMax) }}</strong>
            </span>
          </div>

          <label class="ext-checkbox-row" for="chk-todos-periodos">
            <input
              id="chk-todos-periodos"
              type="checkbox"
              class="ext-checkbox"
              [(ngModel)]="todosLosPeriodos"
              (ngModelChange)="onCambioTodosLosPeriodos()"
              [disabled]="exportando" />
            <span>
              <span class="ext-check-label-main">Todos los per\xEDodos (hist\xF3rico completo)</span>
              <span class="ext-check-label-sub"> \u2014 exporta la totalidad sin filtro de fechas</span>
            </span>
          </label>

          <div class="ext-period-grid" [class.ext-disabled-group]="todosLosPeriodos">
            <div class="ext-field">
              <label for="input-periodo-desde">Per\xEDodo Desde (Mes / A\xF1o)</label>
              <div class="ext-input-with-icon">
                <input
                  id="input-periodo-desde"
                  type="month"
                  class="ext-input ext-month-input"
                  [(ngModel)]="periodoDesde"
                  (ngModelChange)="onCambioPeriodo()"
                  [disabled]="todosLosPeriodos || exportando" />
                <span class="ext-input-trailing-icon" aria-hidden="true">
                  <!-- Lucide Calendar 15px -->
                  <svg class="icon-15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M8 2v4" />
                    <path d="M16 2v4" />
                    <rect width="18" height="18" x="3" y="4" rx="2" />
                    <path d="M3 10h18" />
                  </svg>
                </span>
              </div>
            </div>

            <div class="ext-field">
              <label for="input-periodo-hasta">Per\xEDodo Hasta (Mes / A\xF1o)</label>
              <div class="ext-input-with-icon">
                <input
                  id="input-periodo-hasta"
                  type="month"
                  class="ext-input ext-month-input"
                  [(ngModel)]="periodoHasta"
                  (ngModelChange)="onCambioPeriodo()"
                  [disabled]="todosLosPeriodos || exportando" />
                <span class="ext-input-trailing-icon" aria-hidden="true">
                  <!-- Lucide Calendar 15px -->
                  <svg class="icon-15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M8 2v4" />
                    <path d="M16 2v4" />
                    <rect width="18" height="18" x="3" y="4" rx="2" />
                    <path d="M3 10h18" />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          <div class="ext-alert ext-alert-warn" *ngIf="errorValidacion">
            <svg class="icon-16 ext-alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
            <span>{{ errorValidacion }}</span>
          </div>
        </section>

        <!-- SECCI\xD3N 2: MODALIDAD (ALINEACI\xD3N HORIZONTAL COMPACTA) -->
        <section class="ext-section ext-section-inline">
          <h4 class="ext-section-title">2. Modalidad (Tipo de Registro)</h4>
          <div class="ext-segmented" role="group" aria-label="Modalidad de registro">
            <button
              type="button"
              class="ext-seg-btn"
              [class.active]="tipoRegistro === 'TODOS'"
              (click)="onSeleccionarTipoRegistro('TODOS')"
              [disabled]="exportando">
              Todos
            </button>
            <button
              type="button"
              class="ext-seg-btn"
              [class.active]="tipoRegistro === 'AMBULATORIOS'"
              (click)="onSeleccionarTipoRegistro('AMBULATORIOS')"
              [disabled]="exportando">
              Ambulatorios
            </button>
            <button
              type="button"
              class="ext-seg-btn"
              [class.active]="tipoRegistro === 'INTERNADOS'"
              (click)="onSeleccionarTipoRegistro('INTERNADOS')"
              [disabled]="exportando">
              Internados
            </button>
          </div>
        </section>

        <!-- SECCI\xD3N 3: COBERTURAS / INSTITUCIONES (CHIPS COLAPSABLES + TABLA ORDENABLE) -->
        <section class="ext-section ext-section-coberturas">
          <div class="ext-section-header">
            <h4 class="ext-section-title">3. Coberturas / Instituciones (Opcional \u2014 Multi-selecci\xF3n)</h4>
            <span class="ext-selection-badge tabular-nums" [class.has-selection]="codigosSeleccionados.size > 0">
              {{ codigosSeleccionados.size === 0 ? 'Todas las instituciones' : (codigosSeleccionados.size + ' seleccionada(s)') }}
            </span>
          </div>

          <!-- Buscador + Bot\xF3n Limpiar \xFAnicamente -->
          <div class="ext-cob-toolbar">
            <div class="ext-search-wrapper">
              <span class="ext-search-icon" aria-hidden="true">
                <!-- Lucide Search 16px -->
                <svg class="icon-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </span>
              <input
                type="text"
                class="ext-input ext-search-input"
                [(ngModel)]="busquedaCobertura"
                placeholder="Buscar obra social o prepaga por nombre o c\xF3digo..."
                [disabled]="exportando" />
            </div>

            <button
              type="button"
              class="ext-btn-clear-rose"
              (click)="limpiarCoberturas()"
              [disabled]="exportando || codigosSeleccionados.size === 0">
              Limpiar ({{ codigosSeleccionados.size }})
            </button>
          </div>

          <!-- Chips colapsables en una sola fila (sin scroll interno) -->
          <div class="ext-chips" *ngIf="coberturasSeleccionadasLista.length > 0">
            <span class="ext-chip" *ngFor="let c of coberturasChipsVisibles">
              <span class="ext-chip-text">{{ c.nombre }} ({{ c.codigo }})</span>
              <button
                type="button"
                class="ext-chip-remove"
                (click)="quitarCobertura(c.codigo)"
                [disabled]="exportando"
                aria-label="Quitar instituci\xF3n"
                title="Quitar instituci\xF3n">
                <svg class="icon-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </span>

            <button
              type="button"
              class="ext-chip-toggle"
              *ngIf="cantidadChipsOcultos > 0"
              (click)="toggleChipsExpandidos()">
              {{ chipsExpandidos ? 'Mostrar menos' : ('+' + cantidadChipsOcultos + ' m\xE1s') }}
            </button>
          </div>

          <!-- Tabla de Instituciones con thead sticky y 4 columnas ordenables -->
          <div class="ext-table-card">
            <div class="ext-table-scroll">
              <table class="ext-cob-table">
                <thead>
                  <tr>
                    <th class="col-sel">
                      <div class="th-sel-wrap">
                        <input
                          type="checkbox"
                          class="ext-checkbox"
                          [checked]="todasVisiblesSeleccionadas"
                          [indeterminate]="algunasVisiblesSeleccionadas"
                          (change)="toggleSeleccionarTodasVisibles()"
                          [disabled]="exportando || coberturasFiltradas.length === 0"
                          aria-label="Seleccionar o deseleccionar todas las instituciones visibles"
                          title="Seleccionar / deseleccionar visibles" />
                        <button
                          type="button"
                          class="th-sort-btn"
                          [class.active]="sortColumna === 'seleccionada'"
                          (click)="ordenarPor('seleccionada')"
                          title="Ordenar por seleccionadas">
                          <span>Sel.</span>
                          <svg class="icon-13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="m7 15 5 5 5-5" />
                            <path d="m7 9 5-5 5 5" />
                          </svg>
                        </button>
                      </div>
                    </th>
                    <th class="col-codigo">
                      <button
                        type="button"
                        class="th-sort-btn"
                        [class.active]="sortColumna === 'codigo'"
                        (click)="ordenarPor('codigo')">
                        <span>C\xF3digo</span>
                        <svg class="icon-13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="m7 15 5 5 5-5" />
                          <path d="m7 9 5-5 5 5" />
                        </svg>
                      </button>
                    </th>
                    <th class="col-nombre">
                      <button
                        type="button"
                        class="th-sort-btn"
                        [class.active]="sortColumna === 'nombre'"
                        (click)="ordenarPor('nombre')">
                        <span>Descripci\xF3n de Instituci\xF3n</span>
                        <svg class="icon-13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="m7 15 5 5 5-5" />
                          <path d="m7 9 5-5 5 5" />
                        </svg>
                      </button>
                    </th>
                    <th class="col-reg">
                      <button
                        type="button"
                        class="th-sort-btn th-sort-right"
                        [class.active]="sortColumna === 'cantidadRegistros'"
                        (click)="ordenarPor('cantidadRegistros')">
                        <span>Reg.</span>
                        <svg class="icon-13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="m7 15 5 5 5-5" />
                          <path d="m7 9 5-5 5 5" />
                        </svg>
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    *ngFor="let c of coberturasFiltradas"
                    class="ext-cob-row"
                    [class.selected]="estaSeleccionada(c.codigo)"
                    (click)="!exportando && toggleCobertura(c.codigo)">
                    <td class="col-sel" (click)="$event.stopPropagation()">
                      <input
                        type="checkbox"
                        class="ext-checkbox"
                        [checked]="estaSeleccionada(c.codigo)"
                        (change)="toggleCobertura(c.codigo)"
                        [disabled]="exportando" />
                    </td>
                    <td class="col-codigo">
                      <span class="ext-cob-code tabular-nums">{{ c.codigo }}</span>
                    </td>
                    <td class="col-nombre">
                      <span class="ext-cob-name" [title]="c.nombre">{{ c.nombre }}</span>
                    </td>
                    <td class="col-reg">
                      <span class="ext-cob-count tabular-nums">{{ c.cantidadRegistros | number }} reg.</span>
                    </td>
                  </tr>
                  <tr *ngIf="coberturasFiltradas.length === 0">
                    <td colspan="4" class="ext-cob-empty">
                      No se encontraron instituciones que coincidan con "{{ busquedaCobertura }}".
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <p class="ext-help-note">
            Si no seleccion\xE1s ninguna instituci\xF3n, se exportar\xE1n <strong>todas</strong>. Si tild\xE1s una o m\xE1s, el Excel contendr\xE1 \xFAnicamente esas coberturas.
          </p>
        </section>

      </ng-container>
    </div>

    <!-- 3. TARJETAS DE RESUMEN ANCLADAS ABAJO (SIN RECUADRO VERDE AGUA) -->
    <section class="ext-kpi-bar" *ngIf="!cargandoFiltros">
      <div class="ext-summary-loading" *ngIf="cargandoResumen">
        <svg class="icon-16 ext-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
        <span>Calculando registros y montos para los filtros seleccionados...</span>
      </div>

      <ng-container *ngIf="!cargandoResumen && resumen">
        <div class="ext-kpi-grid" *ngIf="resumen.totalRegistros > 0">
          <div class="ext-kpi-card">
            <span class="ext-kpi-label">REGISTROS A EXPORTAR</span>
            <span class="ext-kpi-value ext-kpi-neutral tabular-nums">{{ resumen.totalRegistros | number }}</span>
            <span class="ext-kpi-sub tabular-nums">
              Con NC: {{ resumen.cantidadConNc | number }} \xB7 Pendientes NC: {{ resumen.cantidadSinNc | number }}
            </span>
          </div>

          <div class="ext-kpi-card">
            <span class="ext-kpi-label">TOTAL DEBITADO</span>
            <span class="ext-kpi-value ext-kpi-danger tabular-nums">{{ formatearMoneda(resumen.totalDebitado) }}</span>
            <span class="ext-kpi-sub">Suma de importe debitado</span>
          </div>

          <div class="ext-kpi-card">
            <span class="ext-kpi-label">TOTAL A REFACTURAR</span>
            <span class="ext-kpi-value ext-kpi-success tabular-nums">{{ formatearMoneda(resumen.totalRefacturar) }}</span>
            <span class="ext-kpi-sub">Monto disputado en selecci\xF3n</span>
          </div>
        </div>

        <div class="ext-empty-warning" *ngIf="resumen.totalRegistros === 0">
          <svg class="icon-16 ext-alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
          <span>No se encontraron d\xE9bitos trabajados para los filtros seleccionados. Ajust\xE1 el rango de per\xEDodos o las instituciones.</span>
        </div>
      </ng-container>
    </section>

    <!-- 4. PIE DE P\xC1GINA FIJO -->
    <footer class="ext-modal-footer">
      <button type="button" class="ext-btn-cancel" (click)="cerrarModal()" [disabled]="exportando">
        Cancelar
      </button>

      <button
        type="button"
        id="btn-confirmar-exportar-debitos"
        class="ext-btn-export"
        (click)="confirmarYExportar()"
        [disabled]="!puedeExportar">
        <svg *ngIf="!exportando" class="icon-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" x2="12" y1="15" y2="3" />
        </svg>
        <svg *ngIf="exportando" class="icon-16 ext-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
        <span>{{ exportando ? 'Generando Excel...' : 'Confirmar y Exportar Excel (.xlsx)' }}</span>
      </button>
    </footer>

  </div>
</div>
`, styles: ['/* src/app/features/admin/extraer-debitos-modal.component.css */\n.tabular-nums {\n  font-variant-numeric: tabular-nums;\n}\n.icon-18 {\n  width: 18px;\n  height: 18px;\n  flex-shrink: 0;\n}\n.icon-16 {\n  width: 16px;\n  height: 16px;\n  flex-shrink: 0;\n}\n.icon-15 {\n  width: 15px;\n  height: 15px;\n  flex-shrink: 0;\n}\n.icon-13 {\n  width: 13px;\n  height: 13px;\n  flex-shrink: 0;\n}\n.icon-12 {\n  width: 12px;\n  height: 12px;\n  flex-shrink: 0;\n}\n.ext-spin {\n  animation: extSpin 0.9s linear infinite;\n}\n@keyframes extSpin {\n  from {\n    transform: rotate(0deg);\n  }\n  to {\n    transform: rotate(360deg);\n  }\n}\n.ext-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  background: rgba(15, 23, 42, 0.56);\n  -webkit-backdrop-filter: blur(3px);\n  backdrop-filter: blur(3px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 1250;\n  padding: 16px;\n}\n.ext-modal-dialog {\n  width: min(880px, 96vw);\n  max-height: 90vh;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n  background: #ffffff;\n  color: #0f172a;\n  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25);\n  font-family:\n    Inter,\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    sans-serif;\n}\n.ext-modal-header {\n  flex-shrink: 0;\n  padding: 16px 24px;\n  border-bottom: 1px solid #e2e8f0;\n  background: rgba(248, 250, 252, 0.7);\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n}\n.ext-title-group {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n}\n.ext-header-badge {\n  padding: 10px;\n  border-radius: 12px;\n  background: #ecfdf5;\n  border: 1px solid #a7f3d0;\n  color: #059669;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex-shrink: 0;\n}\n.ext-title-text {\n  display: flex;\n  flex-direction: column;\n}\n.ext-title {\n  margin: 0;\n  font-size: 1.125rem;\n  line-height: 1.35;\n  font-weight: 600;\n  color: #0f172a;\n}\n.ext-subtitle {\n  margin: 2px 0 0 0;\n  font-size: 0.75rem;\n  line-height: 1.4;\n  color: #64748b;\n}\n.btn-close-ext {\n  padding: 6px;\n  border-radius: 8px;\n  border: none;\n  background: transparent;\n  color: #94a3b8;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n  transition: background-color 0.15s ease, color 0.15s ease;\n  flex-shrink: 0;\n}\n.btn-close-ext:hover:not(:disabled) {\n  color: #334155;\n  background: #f1f5f9;\n}\n.btn-close-ext:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n}\n.ext-modal-body {\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow-y: auto;\n  padding: 20px;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n.ext-loading-box {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  padding: 44px 20px;\n  color: #64748b;\n  font-size: 0.875rem;\n}\n.ext-section {\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n  background: rgba(248, 250, 252, 0.4);\n  padding: 16px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.ext-section-inline {\n  padding: 12px 16px;\n  flex-direction: row;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n}\n.ext-section-coberturas {\n  gap: 12px;\n}\n.ext-section-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n}\n.ext-section-title {\n  margin: 0;\n  font-size: 0.875rem;\n  font-weight: 600;\n  color: #0f172a;\n}\n.ext-range-hint {\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.ext-range-hint strong {\n  color: #334155;\n  font-weight: 600;\n}\n.ext-checkbox-row {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 0.8125rem;\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n}\n.ext-checkbox {\n  width: 15px;\n  height: 15px;\n  accent-color: #2563eb;\n  cursor: pointer;\n  flex-shrink: 0;\n}\n.ext-check-label-main {\n  font-weight: 500;\n  color: #1e293b;\n}\n.ext-check-label-sub {\n  color: #64748b;\n}\n.ext-period-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px;\n  margin-top: 2px;\n}\n.ext-disabled-group {\n  opacity: 0.5;\n}\n.ext-field {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n}\n.ext-field label {\n  font-size: 0.75rem;\n  font-weight: 500;\n  color: #475569;\n}\n.ext-input-with-icon {\n  position: relative;\n  display: flex;\n  align-items: center;\n}\n.ext-input {\n  width: 100%;\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  color: #1e293b;\n  border-radius: 8px;\n  padding: 8px 12px;\n  font-size: 0.875rem;\n  line-height: 1.25rem;\n  transition: border-color 0.15s ease, box-shadow 0.15s ease;\n}\n.ext-input::placeholder {\n  color: #94a3b8;\n}\n.ext-input:focus {\n  outline: none;\n  border-color: #2563eb;\n  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);\n}\n.ext-input:disabled {\n  cursor: not-allowed;\n}\n.ext-month-input {\n  padding-right: 34px;\n}\n.ext-month-input::-webkit-calendar-picker-indicator {\n  opacity: 0;\n  position: absolute;\n  right: 8px;\n  width: 24px;\n  height: 24px;\n  cursor: pointer;\n  z-index: 2;\n}\n.ext-input-trailing-icon {\n  position: absolute;\n  right: 10px;\n  color: #94a3b8;\n  pointer-events: none;\n  display: inline-flex;\n  align-items: center;\n}\n.ext-segmented {\n  background: #f1f5f9;\n  border: 1px solid #e2e8f0;\n  padding: 4px;\n  border-radius: 8px;\n  display: inline-flex;\n  gap: 2px;\n}\n.ext-seg-btn {\n  border: none;\n  background: transparent;\n  padding: 6px 14px;\n  border-radius: 6px;\n  font-size: 0.75rem;\n  font-weight: 500;\n  color: #475569;\n  cursor: pointer;\n  transition:\n    background-color 0.15s ease,\n    color 0.15s ease,\n    box-shadow 0.15s ease;\n}\n.ext-seg-btn:hover:not(.active):not(:disabled) {\n  color: #0f172a;\n}\n.ext-seg-btn.active {\n  background: #2563eb;\n  color: #ffffff;\n  font-weight: 500;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12);\n}\n.ext-seg-btn:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.ext-selection-badge {\n  padding: 2px 10px;\n  border-radius: 9999px;\n  font-size: 0.75rem;\n  font-weight: 500;\n  background: #f1f5f9;\n  border: 1px solid #e2e8f0;\n  color: #475569;\n}\n.ext-selection-badge.has-selection {\n  background: #f0f9ff;\n  border-color: #bae6fd;\n  color: #0369a1;\n}\n.ext-cob-toolbar {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.ext-search-wrapper {\n  position: relative;\n  flex: 1 1 auto;\n  display: flex;\n  align-items: center;\n}\n.ext-search-icon {\n  position: absolute;\n  left: 11px;\n  color: #94a3b8;\n  pointer-events: none;\n  display: inline-flex;\n  align-items: center;\n}\n.ext-search-input {\n  padding-left: 34px;\n  font-size: 0.8125rem;\n}\n.ext-btn-clear-rose {\n  padding: 8px 12px;\n  border-radius: 8px;\n  font-size: 0.75rem;\n  font-weight: 500;\n  background: #fff1f2;\n  border: 1px solid #fecdd3;\n  color: #e11d48;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color 0.15s ease, border-color 0.15s ease;\n}\n.ext-btn-clear-rose:hover:not(:disabled) {\n  background: #ffe4e6;\n}\n.ext-btn-clear-rose:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n}\n.ext-chips {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n.ext-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  background: #f0f9ff;\n  border: 1px solid #bae6fd;\n  color: #0369a1;\n  font-size: 0.75rem;\n  font-weight: 500;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  max-width: 240px;\n}\n.ext-chip-text {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ext-chip-remove {\n  border: none;\n  background: transparent;\n  color: inherit;\n  opacity: 0.75;\n  cursor: pointer;\n  padding: 0;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n.ext-chip-remove:hover:not(:disabled) {\n  opacity: 1;\n}\n.ext-chip-toggle {\n  background: #f1f5f9;\n  border: 1px solid #e2e8f0;\n  color: #475569;\n  font-size: 0.75rem;\n  font-weight: 500;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  cursor: pointer;\n  transition: background-color 0.15s ease;\n}\n.ext-chip-toggle:hover {\n  background: #e2e8f0;\n}\n.ext-table-card {\n  border-radius: 8px;\n  border: 1px solid #e2e8f0;\n  background: #ffffff;\n  overflow: hidden;\n}\n.ext-table-scroll {\n  max-height: 210px;\n  overflow-y: auto;\n}\n.ext-cob-table {\n  width: 100%;\n  border-collapse: collapse;\n  table-layout: fixed;\n}\n.ext-cob-table thead {\n  position: sticky;\n  top: 0;\n  z-index: 2;\n  background: rgba(241, 245, 249, 0.94);\n  -webkit-backdrop-filter: blur(4px);\n  backdrop-filter: blur(4px);\n}\n.ext-cob-table thead th {\n  border-bottom: 1px solid #e2e8f0;\n  padding: 8px 10px;\n  text-align: left;\n  font-size: 0.75rem;\n  font-weight: 600;\n  color: #475569;\n  white-space: nowrap;\n}\n.ext-cob-table th.col-sel,\n.ext-cob-table td.col-sel {\n  width: 78px;\n}\n.ext-cob-table th.col-codigo,\n.ext-cob-table td.col-codigo {\n  width: 96px;\n}\n.ext-cob-table th.col-reg,\n.ext-cob-table td.col-reg {\n  width: 112px;\n  text-align: right;\n}\n.th-sel-wrap {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n}\n.th-sort-btn {\n  border: none;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  padding: 0;\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  cursor: pointer;\n  transition: color 0.15s ease;\n}\n.th-sort-btn:hover,\n.th-sort-btn.active {\n  color: #0284c7;\n}\n.th-sort-right {\n  margin-left: auto;\n}\n.ext-cob-row {\n  cursor: pointer;\n  border-bottom: 1px solid #f1f5f9;\n  transition: background-color 0.12s ease;\n}\n.ext-cob-row:nth-child(odd) {\n  background: #ffffff;\n}\n.ext-cob-row:nth-child(even) {\n  background: rgba(248, 250, 252, 0.5);\n}\n.ext-cob-row:hover {\n  background: rgba(240, 249, 255, 0.55);\n}\n.ext-cob-row.selected {\n  background: rgba(224, 242, 254, 0.45);\n}\n.ext-cob-row:last-child {\n  border-bottom: none;\n}\n.ext-cob-table tbody td {\n  padding: 7px 10px;\n  vertical-align: middle;\n}\n.ext-cob-code {\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    Monaco,\n    Consolas,\n    monospace;\n  font-size: 0.75rem;\n  font-weight: 500;\n  color: #0284c7;\n}\n.ext-cob-name {\n  display: block;\n  font-size: 0.75rem;\n  color: #1e293b;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ext-cob-count {\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.ext-cob-empty {\n  padding: 20px 12px;\n  text-align: center;\n  font-size: 0.8125rem;\n  color: #64748b;\n}\n.ext-help-note {\n  margin: 0;\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.ext-kpi-bar {\n  flex-shrink: 0;\n  padding: 12px 20px 10px 20px;\n  background: #ffffff;\n  border-top: 1px solid #e2e8f0;\n}\n.ext-summary-loading {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  padding: 16px 0;\n  font-size: 0.8125rem;\n  color: #475569;\n  font-weight: 500;\n}\n.ext-kpi-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 12px;\n}\n.ext-kpi-card {\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n  background: rgba(248, 250, 252, 0.6);\n  padding: 14px;\n  display: flex;\n  flex-direction: column;\n}\n.ext-kpi-label {\n  font-size: 0.6875rem;\n  font-weight: 600;\n  letter-spacing: 0.04em;\n  text-transform: uppercase;\n  color: #64748b;\n}\n.ext-kpi-value {\n  margin-top: 4px;\n  font-size: clamp(1.125rem, 1.85vw, 1.5rem);\n  line-height: 1.2;\n  font-weight: 700;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.ext-kpi-neutral {\n  color: #0f172a;\n}\n.ext-kpi-danger {\n  color: #dc2626;\n}\n.ext-kpi-success {\n  color: #059669;\n}\n.ext-kpi-sub {\n  margin-top: 4px;\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.ext-empty-warning {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 12px;\n  border-radius: 8px;\n  background: #fffbeb;\n  border: 1px solid #fde68a;\n  color: #92400e;\n  font-size: 0.8125rem;\n  font-weight: 500;\n}\n.ext-alert {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 12px;\n  border-radius: 8px;\n  font-size: 0.8125rem;\n  font-weight: 500;\n}\n.ext-alert-icon {\n  flex-shrink: 0;\n}\n.ext-alert-error {\n  background: #fef2f2;\n  border: 1px solid #fecaca;\n  color: #991b1b;\n}\n.ext-alert-warn {\n  background: #fffbeb;\n  border: 1px solid #fde68a;\n  color: #92400e;\n}\n.ext-modal-footer {\n  flex-shrink: 0;\n  padding: 16px 24px;\n  border-top: 1px solid #e2e8f0;\n  background: rgba(248, 250, 252, 0.7);\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 12px;\n}\n.ext-btn-cancel {\n  padding: 8px 16px;\n  border-radius: 8px;\n  font-size: 0.75rem;\n  font-weight: 500;\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n  color: #334155;\n  cursor: pointer;\n  transition: background-color 0.15s ease, border-color 0.15s ease;\n}\n.ext-btn-cancel:hover:not(:disabled) {\n  background: #f8fafc;\n}\n.ext-btn-export {\n  padding: 8px 16px;\n  border-radius: 8px;\n  border: none;\n  font-size: 0.75rem;\n  font-weight: 500;\n  background: #059669;\n  color: #ffffff;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12);\n  cursor: pointer;\n  transition: background-color 0.15s ease, opacity 0.15s ease;\n}\n.ext-btn-export:hover:not(:disabled) {\n  background: #047857;\n}\n.ext-btn-export:disabled,\n.ext-btn-cancel:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n:host-context([data-theme="dark"]) .ext-modal-backdrop,\n:host-context(.dark) .ext-modal-backdrop {\n  background: rgba(2, 6, 23, 0.74);\n}\n:host-context([data-theme="dark"]) .ext-modal-dialog,\n:host-context(.dark) .ext-modal-dialog {\n  border-color: #1e293b;\n  background: #0f172a;\n  color: #f1f5f9;\n  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.65);\n}\n:host-context([data-theme="dark"]) .ext-modal-header,\n:host-context(.dark) .ext-modal-header {\n  border-bottom-color: #1e293b;\n  background: #111827;\n}\n:host-context([data-theme="dark"]) .ext-header-badge,\n:host-context(.dark) .ext-header-badge {\n  background: rgba(2, 44, 34, 0.55);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #34d399;\n}\n:host-context([data-theme="dark"]) .ext-title,\n:host-context(.dark) .ext-title,\n:host-context([data-theme="dark"]) .ext-section-title,\n:host-context(.dark) .ext-section-title {\n  color: #f1f5f9;\n}\n:host-context([data-theme="dark"]) .ext-subtitle,\n:host-context(.dark) .ext-subtitle,\n:host-context([data-theme="dark"]) .ext-range-hint,\n:host-context(.dark) .ext-range-hint,\n:host-context([data-theme="dark"]) .ext-check-label-sub,\n:host-context(.dark) .ext-check-label-sub,\n:host-context([data-theme="dark"]) .ext-help-note,\n:host-context(.dark) .ext-help-note,\n:host-context([data-theme="dark"]) .ext-kpi-sub,\n:host-context(.dark) .ext-kpi-sub,\n:host-context([data-theme="dark"]) .ext-cob-count,\n:host-context(.dark) .ext-cob-count,\n:host-context([data-theme="dark"]) .ext-cob-empty,\n:host-context(.dark) .ext-cob-empty {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .ext-range-hint strong,\n:host-context(.dark) .ext-range-hint strong,\n:host-context([data-theme="dark"]) .ext-check-label-main,\n:host-context(.dark) .ext-check-label-main {\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .btn-close-ext:hover:not(:disabled),\n:host-context(.dark) .btn-close-ext:hover:not(:disabled) {\n  color: #e2e8f0;\n  background: #1e293b;\n}\n:host-context([data-theme="dark"]) .ext-section,\n:host-context(.dark) .ext-section {\n  border-color: #1e293b;\n  background: rgba(17, 24, 39, 0.8);\n}\n:host-context([data-theme="dark"]) .ext-field label,\n:host-context(.dark) .ext-field label {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .ext-input,\n:host-context(.dark) .ext-input {\n  background: #0f172a;\n  border-color: rgba(51, 65, 85, 0.8);\n  color: #f1f5f9;\n  color-scheme: dark;\n}\n:host-context([data-theme="dark"]) .ext-input::placeholder,\n:host-context(.dark) .ext-input::placeholder {\n  color: #64748b;\n}\n:host-context([data-theme="dark"]) .ext-input:focus,\n:host-context(.dark) .ext-input:focus {\n  border-color: #3b82f6;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);\n}\n:host-context([data-theme="dark"]) .ext-segmented,\n:host-context(.dark) .ext-segmented {\n  background: #0f172a;\n  border-color: #1e293b;\n}\n:host-context([data-theme="dark"]) .ext-seg-btn,\n:host-context(.dark) .ext-seg-btn {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .ext-seg-btn:hover:not(.active):not(:disabled),\n:host-context(.dark) .ext-seg-btn:hover:not(.active):not(:disabled) {\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .ext-seg-btn.active,\n:host-context(.dark) .ext-seg-btn.active {\n  background: #2563eb;\n  color: #ffffff;\n}\n:host-context([data-theme="dark"]) .ext-selection-badge,\n:host-context(.dark) .ext-selection-badge {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .ext-selection-badge.has-selection,\n:host-context(.dark) .ext-selection-badge.has-selection,\n:host-context([data-theme="dark"]) .ext-chip,\n:host-context(.dark) .ext-chip {\n  background: rgba(8, 47, 73, 0.5);\n  border-color: rgba(7, 89, 133, 0.6);\n  color: #7dd3fc;\n}\n:host-context([data-theme="dark"]) .ext-btn-clear-rose,\n:host-context(.dark) .ext-btn-clear-rose {\n  background: rgba(76, 5, 25, 0.4);\n  border-color: rgba(159, 18, 57, 0.5);\n  color: #fb7185;\n}\n:host-context([data-theme="dark"]) .ext-btn-clear-rose:hover:not(:disabled),\n:host-context(.dark) .ext-btn-clear-rose:hover:not(:disabled) {\n  background: rgba(76, 5, 25, 0.7);\n}\n:host-context([data-theme="dark"]) .ext-chip-toggle,\n:host-context(.dark) .ext-chip-toggle {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .ext-chip-toggle:hover,\n:host-context(.dark) .ext-chip-toggle:hover {\n  background: #334155;\n}\n:host-context([data-theme="dark"]) .ext-table-card,\n:host-context(.dark) .ext-table-card {\n  border-color: #1e293b;\n  background: #0f172a;\n}\n:host-context([data-theme="dark"]) .ext-cob-table thead,\n:host-context(.dark) .ext-cob-table thead {\n  background: #161f33;\n}\n:host-context([data-theme="dark"]) .ext-cob-table thead th,\n:host-context(.dark) .ext-cob-table thead th {\n  border-bottom-color: #1e293b;\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .th-sort-btn:hover,\n:host-context(.dark) .th-sort-btn:hover,\n:host-context([data-theme="dark"]) .th-sort-btn.active,\n:host-context(.dark) .th-sort-btn.active {\n  color: #38bdf8;\n}\n:host-context([data-theme="dark"]) .ext-cob-row,\n:host-context(.dark) .ext-cob-row {\n  border-bottom-color: rgba(30, 41, 59, 0.55);\n}\n:host-context([data-theme="dark"]) .ext-cob-row:nth-child(odd),\n:host-context(.dark) .ext-cob-row:nth-child(odd) {\n  background: #0f172a;\n}\n:host-context([data-theme="dark"]) .ext-cob-row:nth-child(even),\n:host-context(.dark) .ext-cob-row:nth-child(even) {\n  background: #131c31;\n}\n:host-context([data-theme="dark"]) .ext-cob-row:hover,\n:host-context(.dark) .ext-cob-row:hover {\n  background: rgba(30, 41, 59, 0.55);\n}\n:host-context([data-theme="dark"]) .ext-cob-row.selected,\n:host-context(.dark) .ext-cob-row.selected {\n  background: rgba(12, 74, 110, 0.28);\n}\n:host-context([data-theme="dark"]) .ext-cob-code,\n:host-context(.dark) .ext-cob-code {\n  color: #38bdf8;\n}\n:host-context([data-theme="dark"]) .ext-cob-name,\n:host-context(.dark) .ext-cob-name {\n  color: #f1f5f9;\n}\n:host-context([data-theme="dark"]) .ext-kpi-bar,\n:host-context(.dark) .ext-kpi-bar {\n  background: #0f172a;\n  border-top-color: #1e293b;\n}\n:host-context([data-theme="dark"]) .ext-kpi-card,\n:host-context(.dark) .ext-kpi-card {\n  border-color: #1e293b;\n  background: #111827;\n}\n:host-context([data-theme="dark"]) .ext-kpi-label,\n:host-context(.dark) .ext-kpi-label {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .ext-kpi-neutral,\n:host-context(.dark) .ext-kpi-neutral {\n  color: #ffffff;\n}\n:host-context([data-theme="dark"]) .ext-kpi-danger,\n:host-context(.dark) .ext-kpi-danger {\n  color: #f87171;\n}\n:host-context([data-theme="dark"]) .ext-kpi-success,\n:host-context(.dark) .ext-kpi-success {\n  color: #34d399;\n}\n:host-context([data-theme="dark"]) .ext-summary-loading,\n:host-context(.dark) .ext-summary-loading {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .ext-empty-warning,\n:host-context(.dark) .ext-empty-warning,\n:host-context([data-theme="dark"]) .ext-alert-warn,\n:host-context(.dark) .ext-alert-warn {\n  background: rgba(69, 26, 3, 0.45);\n  border-color: rgba(146, 64, 14, 0.55);\n  color: #fcd34d;\n}\n:host-context([data-theme="dark"]) .ext-alert-error,\n:host-context(.dark) .ext-alert-error {\n  background: rgba(69, 10, 10, 0.5);\n  border-color: rgba(153, 27, 27, 0.6);\n  color: #fca5a5;\n}\n:host-context([data-theme="dark"]) .ext-modal-footer,\n:host-context(.dark) .ext-modal-footer {\n  border-top-color: #1e293b;\n  background: #111827;\n}\n:host-context([data-theme="dark"]) .ext-btn-cancel,\n:host-context(.dark) .ext-btn-cancel {\n  background: #1e293b;\n  border-color: #334155;\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .ext-btn-cancel:hover:not(:disabled),\n:host-context(.dark) .ext-btn-cancel:hover:not(:disabled) {\n  background: #334155;\n}\n:host-context([data-theme="dark"]) .ext-btn-export:hover:not(:disabled),\n:host-context(.dark) .ext-btn-export:hover:not(:disabled) {\n  background: #10b981;\n}\n@media (max-width: 640px) {\n  .ext-period-grid,\n  .ext-kpi-grid {\n    grid-template-columns: 1fr;\n  }\n  .ext-section-inline {\n    flex-direction: column;\n    align-items: flex-start;\n  }\n}\n/*# sourceMappingURL=extraer-debitos-modal.component.css.map */\n'] }]
  }], () => [], { visible: [{
    type: Input
  }], cerrar: [{
    type: Output
  }], exportacionExitosa: [{
    type: Output
  }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(ExtraerDebitosModalComponent, { className: "ExtraerDebitosModalComponent", filePath: "src/app/features/admin/extraer-debitos-modal.component.ts", lineNumber: 33 });
})();

// src/app/features/admin/admin-home.component.ts
var _c0 = (a0) => [a0, "ARS", "symbol-narrow", "1.2-2", "es-AR"];
function AdminHomeComponent_option_116_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 199);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const anio_r1 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275property("value", anio_r1);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" ", anio_r1, " ", anio_r1 === ctx_r1.anioActual ? "(A\xF1o en curso)" : "", " ");
  }
}
function AdminHomeComponent_div_122_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 200);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 111);
    \u0275\u0275element(2, "use", 201);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span", 202);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 203);
    \u0275\u0275listener("click", function AdminHomeComponent_div_122_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cargarEstado());
    });
    \u0275\u0275text(6, "Reintentar");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.errorCarga);
  }
}
function AdminHomeComponent_div_123_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 204);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 111);
    \u0275\u0275element(2, "use", 205);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span", 202);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.mensajeExitoExportacion);
  }
}
function AdminHomeComponent__svg_svg_137_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 205);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent__svg_svg_138_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 206);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_ng_container_195_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 111);
    \u0275\u0275element(2, "use", 183);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Exportar a Excel");
    \u0275\u0275elementEnd();
    \u0275\u0275elementContainerEnd();
  }
}
function AdminHomeComponent_ng_container_196_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 207);
    \u0275\u0275element(2, "use", 112);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Generando Excel...");
    \u0275\u0275elementEnd();
    \u0275\u0275elementContainerEnd();
  }
}
function AdminHomeComponent_span_206_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1, "Verificando...");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_207_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1, "Conexi\xF3n Inactiva");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_208_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1, "Al D\xEDa");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_209_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.estado == null ? null : ctx_r1.estado.pendientes, " comprobantes pendientes ");
  }
}
function AdminHomeComponent_span_230_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 208);
    \u0275\u0275text(1);
    \u0275\u0275pipe(2, "date");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", \u0275\u0275pipeBind2(2, 1, ctx_r1.estado == null ? null : ctx_r1.estado.ultimaSincronizacion, "dd/MM/yyyy HH:mm"), " ");
  }
}
function AdminHomeComponent_span_231_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 209);
    \u0275\u0275text(1, " Sin registros previos ");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_232_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 155);
    \u0275\u0275text(1, " Por: ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.estado == null ? null : ctx_r1.estado.ultimoUsuario);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" (+", ctx_r1.estado == null ? null : ctx_r1.estado.ultimosInsertados, " docs) ");
  }
}
function AdminHomeComponent_div_233_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 210)(1, "div", 211);
    \u0275\u0275element(2, "div", 212);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p", 213);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(4, "svg", 207);
    \u0275\u0275element(5, "use", 112);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(6, "span");
    \u0275\u0275text(7, "Conectando con Gesti\xF3n, leyendo comprobantes e insertando en cabecera... Por favor espere.");
    \u0275\u0275elementEnd()()();
  }
}
function AdminHomeComponent__svg_svg_242_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 183);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent__svg_svg_243_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 207);
    \u0275\u0275element(1, "use", 112);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_263_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1, "Consultando estado...");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_264_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1, "Conexi\xF3n Inactiva");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_265_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1, "Al D\xEDa");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_266_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1);
    \u0275\u0275pipe(2, "number");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", \u0275\u0275pipeBind1(2, 1, ctx_r1.estadoPrestaciones == null ? null : ctx_r1.estadoPrestaciones.pendientes), " prestaciones pendientes ");
  }
}
function AdminHomeComponent_span_301_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 208);
    \u0275\u0275text(1);
    \u0275\u0275pipe(2, "date");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", \u0275\u0275pipeBind2(2, 1, ctx_r1.estadoPrestaciones == null ? null : ctx_r1.estadoPrestaciones.ultimaSincronizacion, "dd/MM/yyyy HH:mm"), " ");
  }
}
function AdminHomeComponent_span_302_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 209);
    \u0275\u0275text(1, " Consultando... ");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_303_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 209);
    \u0275\u0275text(1, " Sin registros previos ");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_304_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 155);
    \u0275\u0275text(1, " Por: ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.estadoPrestaciones == null ? null : ctx_r1.estadoPrestaciones.ultimoUsuario);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" (+", \u0275\u0275pipeBind1(5, 2, ctx_r1.estadoPrestaciones == null ? null : ctx_r1.estadoPrestaciones.ultimasInsertadas), " filas) ");
  }
}
function AdminHomeComponent_div_305_p_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 213);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 207);
    \u0275\u0275element(2, "use", 112);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Extrayendo prestaciones desde Gesti\xF3n, vinculando con facturas en D\xE9bitos e insertando en amb_liquidado... Por favor espere.");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_305_p_4_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 213);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 207);
    \u0275\u0275element(2, "use", 112);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Reconciliando prestaciones hu\xE9rfanas con facturas en cabecera... Por favor espere.");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_305_p_5_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 213);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 207);
    \u0275\u0275element(2, "use", 112);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Comparando prestaciones existentes contra Gesti\xF3n y registrando modificaciones/alertas... Por favor espere.");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_305_p_6_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 213);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 207);
    \u0275\u0275element(2, "use", 112);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Saneando importes de Internados en $0 desde Gesti\xF3n (preservando c\xF3digos internos de la cl\xEDnica)... Por favor espere.");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_305_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 210)(1, "div", 211);
    \u0275\u0275element(2, "div", 212);
    \u0275\u0275elementEnd();
    \u0275\u0275template(3, AdminHomeComponent_div_305_p_3_Template, 5, 0, "p", 214)(4, AdminHomeComponent_div_305_p_4_Template, 5, 0, "p", 214)(5, AdminHomeComponent_div_305_p_5_Template, 5, 0, "p", 214)(6, AdminHomeComponent_div_305_p_6_Template, 5, 0, "p", 214);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275property("ngIf", ctx_r1.sincronizandoPrestaciones);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.reconciliandoPrestaciones);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.refrescandoCambiosPrestaciones);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.refrescandoInternadosCero);
  }
}
function AdminHomeComponent__svg_svg_315_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 183);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent__svg_svg_316_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 207);
    \u0275\u0275element(1, "use", 112);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent__svg_svg_322_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 215);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent__svg_svg_323_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 207);
    \u0275\u0275element(1, "use", 112);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent__svg_svg_333_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 201);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent__svg_svg_334_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 207);
    \u0275\u0275element(1, "use", 112);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_342_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 216);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.estadoPrestaciones == null ? null : ctx_r1.estadoPrestaciones.alertasBloqueadasRecientes, " ");
  }
}
function AdminHomeComponent__svg_svg_344_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 217);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent__svg_svg_345_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 207);
    \u0275\u0275element(1, "use", 112);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_375_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1, "Cargando cat\xE1logo...");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_376_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1);
    \u0275\u0275pipe(2, "number");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", \u0275\u0275pipeBind1(2, 1, ctx_r1.estadoEquivalencias == null ? null : ctx_r1.estadoEquivalencias.totalActivas), " reglas activas ");
  }
}
function AdminHomeComponent_span_377_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 148);
    \u0275\u0275text(1, " Sin sincronizar desde Gesti\xF3n ");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_span_407_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 208);
    \u0275\u0275text(1);
    \u0275\u0275pipe(2, "date");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", \u0275\u0275pipeBind2(2, 1, ctx_r1.estadoEquivalencias == null ? null : ctx_r1.estadoEquivalencias.ultimaSincronizacionGestion, "dd/MM/yyyy HH:mm"), " ");
  }
}
function AdminHomeComponent_span_408_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 209);
    \u0275\u0275text(1, " Pendiente de sincronizaci\xF3n ");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_411_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 210)(1, "div", 211);
    \u0275\u0275element(2, "div", 212);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p", 213);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(4, "svg", 207);
    \u0275\u0275element(5, "use", 112);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(6, "span");
    \u0275\u0275text(7, "Sincronizando nom_conv_relaciones desde Gesti\xF3n y preservando reglas manuales... Por favor espere.");
    \u0275\u0275elementEnd()()();
  }
}
function AdminHomeComponent_div_492_div_15_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 235);
    \u0275\u0275element(1, "div", 236);
    \u0275\u0275elementStart(2, "p", 237);
    \u0275\u0275text(3, "Analizando comprobantes en Gesti\xF3n y detectando faltantes en D\xE9bitos...");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 238);
    \u0275\u0275text(5, "Esto puede demorar unos segundos debido al volumen de documentos.");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_492_div_16_button_12_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 245);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_div_16_button_12_Template_button_click_0_listener() {
      const tipo_r7 = \u0275\u0275restoreView(_r6).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.seleccionarTipo(tipo_r7));
    });
    \u0275\u0275text(1);
    \u0275\u0275pipe(2, "number");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const tipo_r7 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275classProp("ac-m-chip-active", ctx_r1.filtroTipoPrev === tipo_r7)("chip-fc", tipo_r7 === "FC" || tipo_r7 === "FAC" || tipo_r7 === "FCE" || tipo_r7 === "FR")("chip-nc", tipo_r7 === "NC" || tipo_r7 === "NCE")("chip-rc", tipo_r7 === "RC" || tipo_r7 === "REC" || tipo_r7 === "RCA" || tipo_r7 === "RCB" || tipo_r7 === "OP")("chip-nd", tipo_r7 === "ND" || tipo_r7 === "NDE");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" ", tipo_r7, ": ", \u0275\u0275pipeBind1(2, 12, ctx_r1.datosPrevisualizacion.desglosePorTipo[tipo_r7]), " ");
  }
}
function AdminHomeComponent_div_492_div_16_button_31_Template(rf, ctx) {
  if (rf & 1) {
    const _r8 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 271);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_div_16_button_31_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.filtroTextoPrev = "");
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 272);
    \u0275\u0275element(2, "use", 227);
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_492_div_16_span_37_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 273);
    \u0275\u0275text(1);
    \u0275\u0275pipe(2, "number");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" (Total general: ", \u0275\u0275pipeBind1(2, 1, ctx_r1.datosPrevisualizacion.totalPendientes), ") ");
  }
}
function AdminHomeComponent_div_492_div_16_div_39_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 274);
    \u0275\u0275element(1, "span", 275);
    \u0275\u0275elementStart(2, "span");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("Cargando muestra de tipo ", ctx_r1.filtroTipoPrev, "...");
  }
}
function AdminHomeComponent_div_492_div_16_tr_62_span_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 286);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const c_r9 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("(", c_r9.codigoCobertura, ")");
  }
}
function AdminHomeComponent_div_492_div_16_tr_62_span_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 287);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 288);
    \u0275\u0275element(2, "use", 289);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const c_r9 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(c_r9.comprobanteAsociado);
  }
}
function AdminHomeComponent_div_492_div_16_tr_62_span_25_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 273);
    \u0275\u0275text(1, "-");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_492_div_16_tr_62_span_27_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 290);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const c_r9 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("#", c_r9.asociadogrupo);
  }
}
function AdminHomeComponent_div_492_div_16_tr_62_span_28_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 273);
    \u0275\u0275text(1, "-");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_492_div_16_tr_62_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td")(2, "span", 276);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(4, "td", 277);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "td", 278);
    \u0275\u0275text(7);
    \u0275\u0275pipe(8, "date");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "td", 278);
    \u0275\u0275text(10);
    \u0275\u0275pipe(11, "date");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "td", 266)(13, "div", 279)(14, "span", 280);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd();
    \u0275\u0275template(16, AdminHomeComponent_div_492_div_16_tr_62_span_16_Template, 2, 1, "span", 281);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(17, "td", 282);
    \u0275\u0275text(18);
    \u0275\u0275pipe(19, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(20, "td", 282);
    \u0275\u0275text(21);
    \u0275\u0275pipe(22, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "td", 268);
    \u0275\u0275template(24, AdminHomeComponent_div_492_div_16_tr_62_span_24_Template, 5, 1, "span", 283)(25, AdminHomeComponent_div_492_div_16_tr_62_span_25_Template, 2, 0, "span", 258);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "td", 284);
    \u0275\u0275template(27, AdminHomeComponent_div_492_div_16_tr_62_span_27_Template, 2, 1, "span", 285)(28, AdminHomeComponent_div_492_div_16_tr_62_span_28_Template, 2, 0, "span", 258);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const c_r9 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275classProp("ac-tbadge-sky", c_r9.tipo === "FC" || c_r9.tipo === "FAC" || c_r9.tipo === "FCE" || c_r9.tipo === "FR")("ac-tbadge-rose", c_r9.tipo === "NC" || c_r9.tipo === "NCE")("ac-tbadge-emerald", c_r9.tipo === "RC" || c_r9.tipo === "REC" || c_r9.tipo === "RCA" || c_r9.tipo === "RCB" || c_r9.tipo === "OP")("ac-tbadge-amber", c_r9.tipo === "ND" || c_r9.tipo === "NDE");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", c_r9.tipo, " ");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(c_r9.comprobante);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind2(8, 25, c_r9.fecha, "dd/MM/yyyy"));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind2(11, 28, c_r9.periodo, "MM/yyyy"));
    \u0275\u0275advance(4);
    \u0275\u0275property("title", c_r9.cobertura || "");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(c_r9.cobertura || "-");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", c_r9.codigoCobertura);
    \u0275\u0275advance();
    \u0275\u0275classProp("ac-text-sky", c_r9.debe > 0);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", c_r9.debe > 0 ? "$" + \u0275\u0275pipeBind2(19, 31, c_r9.debe, "1.2-2") : "-", " ");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("ac-text-emerald", c_r9.haber > 0);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", c_r9.haber > 0 ? "$" + \u0275\u0275pipeBind2(22, 34, c_r9.haber, "1.2-2") : "-", " ");
    \u0275\u0275advance(3);
    \u0275\u0275property("ngIf", c_r9.comprobanteAsociado);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !c_r9.comprobanteAsociado);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", c_r9.asociadogrupo);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !c_r9.asociadogrupo);
  }
}
function AdminHomeComponent_div_492_div_16_tr_63_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 291);
    \u0275\u0275text(2, " No se encontraron comprobantes que coincidan con el filtro ingresado. ");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_492_div_16_Template(rf, ctx) {
  if (rf & 1) {
    const _r5 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 239)(1, "div", 240)(2, "div", 241)(3, "span", 242);
    \u0275\u0275text(4, "Total a Importar:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "span", 243);
    \u0275\u0275text(6);
    \u0275\u0275pipe(7, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "div", 244)(9, "button", 245);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_div_16_Template_button_click_9_listener() {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.seleccionarTipo("TODOS"));
    });
    \u0275\u0275text(10);
    \u0275\u0275pipe(11, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275template(12, AdminHomeComponent_div_492_div_16_button_12_Template, 3, 14, "button", 246);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "div", 247)(14, "div", 248)(15, "span", 249);
    \u0275\u0275text(16, "Total Debe");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "span", 250);
    \u0275\u0275text(18);
    \u0275\u0275pipe(19, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(20, "div", 248)(21, "span", 249);
    \u0275\u0275text(22, "Total Haber");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "span", 251);
    \u0275\u0275text(24);
    \u0275\u0275pipe(25, "number");
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(26, "div", 252)(27, "div", 253);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(28, "svg", 254);
    \u0275\u0275element(29, "use", 188);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(30, "input", 255);
    \u0275\u0275twoWayListener("ngModelChange", function AdminHomeComponent_div_492_div_16_Template_input_ngModelChange_30_listener($event) {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroTextoPrev, $event) || (ctx_r1.filtroTextoPrev = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275template(31, AdminHomeComponent_div_492_div_16_button_31_Template, 3, 0, "button", 256);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(32, "div", 257);
    \u0275\u0275text(33, " Mostrando ");
    \u0275\u0275elementStart(34, "strong");
    \u0275\u0275text(35);
    \u0275\u0275elementEnd();
    \u0275\u0275text(36);
    \u0275\u0275template(37, AdminHomeComponent_div_492_div_16_span_37_Template, 3, 3, "span", 258);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(38, "div", 259);
    \u0275\u0275template(39, AdminHomeComponent_div_492_div_16_div_39_Template, 4, 1, "div", 260);
    \u0275\u0275elementStart(40, "table", 261)(41, "thead")(42, "tr")(43, "th", 262);
    \u0275\u0275text(44, "Tipo");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(45, "th", 263);
    \u0275\u0275text(46, "Comprobante");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(47, "th", 264);
    \u0275\u0275text(48, "Fecha");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(49, "th", 265);
    \u0275\u0275text(50, "Per\xEDodo");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(51, "th", 266);
    \u0275\u0275text(52, "Financiador / Cobertura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(53, "th", 267);
    \u0275\u0275text(54, "Debe");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(55, "th", 267);
    \u0275\u0275text(56, "Haber");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(57, "th", 268);
    \u0275\u0275text(58, "Asociado (Padre)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(59, "th", 269);
    \u0275\u0275text(60, "Grupo");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(61, "tbody");
    \u0275\u0275template(62, AdminHomeComponent_div_492_div_16_tr_62_Template, 29, 37, "tr", 270)(63, AdminHomeComponent_div_492_div_16_tr_63_Template, 3, 0, "tr", 137);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(7, 17, ctx_r1.datosPrevisualizacion.totalPendientes));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("ac-m-chip-active", ctx_r1.filtroTipoPrev === "TODOS");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" TODOS (", \u0275\u0275pipeBind1(11, 19, ctx_r1.datosPrevisualizacion.totalPendientes), ") ");
    \u0275\u0275advance(2);
    \u0275\u0275property("ngForOf", ctx_r1.tiposDisponiblesPrev);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate1("$", \u0275\u0275pipeBind2(19, 21, ctx_r1.datosPrevisualizacion.totalDebe, "1.2-2"));
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate1("$", \u0275\u0275pipeBind2(25, 24, ctx_r1.datosPrevisualizacion.totalHaber, "1.2-2"));
    \u0275\u0275advance(6);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroTextoPrev);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.filtroTextoPrev);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.comprobantesFiltrados.length);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" de ", ctx_r1.datosPrevisualizacion.comprobantes.length, " en muestra ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.datosPrevisualizacion.totalPendientes > ctx_r1.datosPrevisualizacion.comprobantes.length);
    \u0275\u0275advance();
    \u0275\u0275classProp("ac-m-table-loading", ctx_r1.cargandoMuestraTipo);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.cargandoMuestraTipo);
    \u0275\u0275advance(23);
    \u0275\u0275property("ngForOf", ctx_r1.comprobantesFiltrados);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.comprobantesFiltrados.length === 0);
  }
}
function AdminHomeComponent_div_492__svg_svg_19_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 183);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_492__svg_svg_20_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 207);
    \u0275\u0275element(1, "use", 112);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_492_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 218);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalPrevisualizacion());
    });
    \u0275\u0275elementStart(1, "div", 219);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 220)(3, "div", 221)(4, "div", 222);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(5, "svg", 223);
    \u0275\u0275element(6, "use", 147);
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(7, "div")(8, "h3", 224);
    \u0275\u0275text(9, "Previsualizaci\xF3n de Comprobantes a Importar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "span", 225);
    \u0275\u0275text(11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(12, "button", 226);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_Template_button_click_12_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalPrevisualizacion());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(13, "svg", 111);
    \u0275\u0275element(14, "use", 227);
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(15, AdminHomeComponent_div_492_div_15_Template, 6, 0, "div", 228)(16, AdminHomeComponent_div_492_div_16_Template, 64, 27, "div", 229);
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(17, "div", 230)(18, "button", 231);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_Template_button_click_18_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.exportarComprobantesExcel());
    });
    \u0275\u0275template(19, AdminHomeComponent_div_492__svg_svg_19_Template, 2, 0, "svg", 124)(20, AdminHomeComponent_div_492__svg_svg_20_Template, 2, 0, "svg", 150);
    \u0275\u0275elementStart(21, "span");
    \u0275\u0275text(22);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(23, "div", 232)(24, "button", 233);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_Template_button_click_24_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalPrevisualizacion());
    });
    \u0275\u0275text(25, " Cancelar ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "button", 234);
    \u0275\u0275listener("click", function AdminHomeComponent_div_492_Template_button_click_26_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.confirmarDesdePrevisualizacion());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(27, "svg", 111);
    \u0275\u0275element(28, "use", 181);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(29, "span", 148);
    \u0275\u0275text(30);
    \u0275\u0275pipe(31, "number");
    \u0275\u0275elementEnd()()()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(11);
    \u0275\u0275textInterpolate1(" Documentos de Gesti\xF3n que a\xFAn no existen en la tabla cabecera (A\xF1o ", ctx_r1.anioSeleccionado, ") ");
    \u0275\u0275advance(4);
    \u0275\u0275property("ngIf", ctx_r1.cargandoPrevisualizacion);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoPrevisualizacion && ctx_r1.datosPrevisualizacion);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.exportandoComprobantes || !ctx_r1.datosPrevisualizacion || ctx_r1.datosPrevisualizacion.totalPendientes === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.exportandoComprobantes);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.exportandoComprobantes);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.exportandoComprobantes ? "Generando Excel..." : "Exportar a Excel (.xlsx)", " ");
    \u0275\u0275advance(4);
    \u0275\u0275property("disabled", ctx_r1.cargandoPrevisualizacion || ctx_r1.exportandoComprobantes || !ctx_r1.datosPrevisualizacion || ctx_r1.datosPrevisualizacion.totalPendientes === 0);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1(" Confirmar e Importar Ahora (", \u0275\u0275pipeBind1(31, 9, ctx_r1.datosPrevisualizacion == null ? null : ctx_r1.datosPrevisualizacion.totalPendientes), " comprobantes) ");
  }
}
function AdminHomeComponent_div_493_div_16_div_21_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 309)(1, "span", 307);
    \u0275\u0275text(2, "Hu\xE9rfanos Hist\xF3ricos Reconciliados:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 308);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("+", ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.huerfanosReconciliados);
  }
}
function AdminHomeComponent_div_493_div_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 305)(1, "div", 306)(2, "span", 307);
    \u0275\u0275text(3, "Le\xEDdos en Gesti\xF3n:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 308);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 309)(7, "span", 307);
    \u0275\u0275text(8, "Nuevos Insertados:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "span", 308);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "div", 306)(12, "span", 307);
    \u0275\u0275text(13, "Omitidos (Ya Exist\xEDan):");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "span", 308);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(16, "div", 310)(17, "span", 307);
    \u0275\u0275text(18, "V\xEDnculos de la Tanda:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "span", 308);
    \u0275\u0275text(20);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(21, AdminHomeComponent_div_493_div_16_div_21_Template, 5, 1, "div", 311);
    \u0275\u0275elementStart(22, "div", 306)(23, "span", 307);
    \u0275\u0275text(24, "Tiempo de Ejecuci\xF3n:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(25, "span", 308);
    \u0275\u0275text(26);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.totalLeidosGestion);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1("+", ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.nuevosInsertados);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.existentesOmitidos);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.asociadosActualizados);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", (ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.huerfanosReconciliados) && ((ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.huerfanosReconciliados) || 0) > 0);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1("", ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.duracionMs, " ms");
  }
}
function AdminHomeComponent_div_493_Template(rf, ctx) {
  if (rf & 1) {
    const _r10 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 292);
    \u0275\u0275listener("click", function AdminHomeComponent_div_493_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r10);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalResultado());
    });
    \u0275\u0275elementStart(1, "div", 293);
    \u0275\u0275listener("click", function AdminHomeComponent_div_493_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 294)(3, "div", 295)(4, "span", 296);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "div")(7, "h3", 297);
    \u0275\u0275text(8);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "span", 298);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(11, "button", 299);
    \u0275\u0275listener("click", function AdminHomeComponent_div_493_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r10);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalResultado());
    });
    \u0275\u0275text(12, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(13, "div", 300)(14, "p", 301);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd();
    \u0275\u0275template(16, AdminHomeComponent_div_493_div_16_Template, 27, 6, "div", 302);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "div", 303)(18, "button", 304);
    \u0275\u0275listener("click", function AdminHomeComponent_div_493_Template_button_click_18_listener() {
      \u0275\u0275restoreView(_r10);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalResultado());
    });
    \u0275\u0275text(19, "Aceptar");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(2);
    \u0275\u0275classProp("header-success", ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.exito)("header-error", !(ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.exito));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate((ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.exito) ? "\u2705" : "\u274C");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate((ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.exito) ? "Sincronizaci\xF3n Exitosa" : "Aviso de Sincronizaci\xF3n");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("Proceso finalizado para el a\xF1o ", ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.anioProcesado);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.mensaje);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.resumenResultado == null ? null : ctx_r1.resumenResultado.exito);
  }
}
function AdminHomeComponent_div_494_div_15_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 235);
    \u0275\u0275element(1, "div", 236);
    \u0275\u0275elementStart(2, "p", 237);
    \u0275\u0275text(3, "Extrayendo prestaciones desde Gesti\xF3n y verificando existencia en D\xE9bitos...");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 238);
    \u0275\u0275text(5, "Consultando tur_prestaciones e int_prestaciones. Esto puede tomar unos segundos.");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_494_div_16_button_24_Template(rf, ctx) {
  if (rf & 1) {
    const _r13 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 326);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_div_16_button_24_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.toggleFiltroReimputaciones());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 288);
    \u0275\u0275element(2, "use", 327);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275classProp("ac-m-chip-active", ctx_r1.soloReimputacionesPrev);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("Reimputaciones: ", \u0275\u0275pipeBind1(5, 3, ctx_r1.datosPrevPrestaciones.totalReimputaciones));
  }
}
function AdminHomeComponent_div_494_div_16_button_43_Template(rf, ctx) {
  if (rf & 1) {
    const _r14 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 271);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_div_16_button_43_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r14);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.filtroTextoPrevPrestaciones = "");
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 272);
    \u0275\u0275element(2, "use", 227);
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_494_div_16_tr_72_span_5_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 344);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(1, "svg", 345);
    \u0275\u0275element(2, "use", 327);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4, "Reimputaci\xF3n");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_494_div_16_tr_72_span_13_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 346);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const p_r15 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("Carnet: ", p_r15.carnet);
  }
}
function AdminHomeComponent_div_494_div_16_tr_72_span_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 347);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const p_r15 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(p_r15.facturaComprobante);
  }
}
function AdminHomeComponent_div_494_div_16_tr_72_span_25_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 348);
    \u0275\u0275text(1, "Sin factura");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_494_div_16_tr_72__svg_svg_28_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 288);
    \u0275\u0275element(1, "use", 205);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_494_div_16_tr_72__svg_svg_29_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 288);
    \u0275\u0275element(1, "use", 201);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_494_div_16_tr_72_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 318)(2, "div", 328)(3, "span", 329);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275template(5, AdminHomeComponent_div_494_div_16_tr_72_span_5_Template, 5, 0, "span", 330);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "td", 278);
    \u0275\u0275text(7);
    \u0275\u0275pipe(8, "date");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "td", 320)(10, "div", 331)(11, "span", 332);
    \u0275\u0275text(12);
    \u0275\u0275elementEnd();
    \u0275\u0275template(13, AdminHomeComponent_div_494_div_16_tr_72_span_13_Template, 2, 1, "span", 333);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(14, "td", 321)(15, "div", 331)(16, "span", 334);
    \u0275\u0275text(17);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "span", 335);
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(20, "td", 322)(21, "span", 336);
    \u0275\u0275text(22);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(23, "td", 337);
    \u0275\u0275template(24, AdminHomeComponent_div_494_div_16_tr_72_span_24_Template, 2, 1, "span", 338)(25, AdminHomeComponent_div_494_div_16_tr_72_span_25_Template, 2, 0, "span", 339);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "td", 340)(27, "span", 341);
    \u0275\u0275template(28, AdminHomeComponent_div_494_div_16_tr_72__svg_svg_28_Template, 2, 0, "svg", 342)(29, AdminHomeComponent_div_494_div_16_tr_72__svg_svg_29_Template, 2, 0, "svg", 342);
    \u0275\u0275elementStart(30, "span");
    \u0275\u0275text(31);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(32, "td", 282);
    \u0275\u0275text(33);
    \u0275\u0275pipe(34, "currency");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(35, "td", 343);
    \u0275\u0275text(36);
    \u0275\u0275pipe(37, "currency");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const p_r15 = ctx.$implicit;
    \u0275\u0275advance(3);
    \u0275\u0275classProp("ac-tbadge-sky", p_r15.tiporegistro === "Ambulatorios")("ac-tbadge-indigo", p_r15.tiporegistro === "Internados");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", p_r15.tiporegistro, " ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", p_r15.esReimputacionOtraFactura);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind2(8, 26, p_r15.fecha, "dd/MM/yyyy"));
    \u0275\u0275advance(4);
    \u0275\u0275property("title", p_r15.paciente || "");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(p_r15.paciente || "-");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", p_r15.carnet);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(p_r15.codigo || "-");
    \u0275\u0275advance();
    \u0275\u0275property("title", p_r15.descripcion);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(p_r15.descripcion || "-");
    \u0275\u0275advance(2);
    \u0275\u0275property("title", p_r15.medico || "");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(p_r15.medico || "-");
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", p_r15.facturaComprobante);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !p_r15.facturaComprobante);
    \u0275\u0275advance(2);
    \u0275\u0275classProp("ac-vinc-ok", p_r15.facturaExisteEnDebitos)("ac-vinc-warn", !p_r15.facturaExisteEnDebitos);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", p_r15.facturaExisteEnDebitos);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !p_r15.facturaExisteEnDebitos);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(p_r15.facturaExisteEnDebitos ? "Enlazada" : "Sin Factura");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind4(34, 29, p_r15.totalNeto, "ARS", "symbol-narrow", "1.2-2"));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind4(37, 34, p_r15.total, "ARS", "symbol-narrow", "1.2-2"));
  }
}
function AdminHomeComponent_div_494_div_16_tr_73_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 291);
    \u0275\u0275text(2, " No se encontraron prestaciones que coincidan con los filtros aplicados. ");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_494_div_16_Template(rf, ctx) {
  if (rf & 1) {
    const _r12 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 239)(1, "div", 240)(2, "div", 241)(3, "span", 242);
    \u0275\u0275text(4, "Total a Importar:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "span", 243);
    \u0275\u0275text(6);
    \u0275\u0275pipe(7, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "div", 244)(9, "button", 245);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_div_16_Template_button_click_9_listener() {
      \u0275\u0275restoreView(_r12);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.seleccionarTipoPrestacion("TODOS"));
    });
    \u0275\u0275text(10);
    \u0275\u0275pipe(11, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "button", 245);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_div_16_Template_button_click_12_listener() {
      \u0275\u0275restoreView(_r12);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.seleccionarTipoPrestacion("Ambulatorios"));
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(13, "svg", 288);
    \u0275\u0275element(14, "use", 313);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(15, "span");
    \u0275\u0275text(16);
    \u0275\u0275pipe(17, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(18, "button", 245);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_div_16_Template_button_click_18_listener() {
      \u0275\u0275restoreView(_r12);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.seleccionarTipoPrestacion("Internados"));
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(19, "svg", 288);
    \u0275\u0275element(20, "use", 314);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(21, "span");
    \u0275\u0275text(22);
    \u0275\u0275pipe(23, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275template(24, AdminHomeComponent_div_494_div_16_button_24_Template, 6, 5, "button", 315);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(25, "div", 247)(26, "div", 248)(27, "span", 249);
    \u0275\u0275text(28, "Total Neto");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(29, "span", 250);
    \u0275\u0275text(30);
    \u0275\u0275pipe(31, "currency");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(32, "div", 248)(33, "span", 249);
    \u0275\u0275text(34, "Total General");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(35, "span", 251);
    \u0275\u0275text(36);
    \u0275\u0275pipe(37, "currency");
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(38, "div", 252)(39, "div", 253);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(40, "svg", 254);
    \u0275\u0275element(41, "use", 188);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(42, "input", 316);
    \u0275\u0275twoWayListener("ngModelChange", function AdminHomeComponent_div_494_div_16_Template_input_ngModelChange_42_listener($event) {
      \u0275\u0275restoreView(_r12);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroTextoPrevPrestaciones, $event) || (ctx_r1.filtroTextoPrevPrestaciones = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275template(43, AdminHomeComponent_div_494_div_16_button_43_Template, 3, 0, "button", 256);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(44, "div", 257);
    \u0275\u0275text(45, " Mostrando ");
    \u0275\u0275elementStart(46, "strong");
    \u0275\u0275text(47);
    \u0275\u0275elementEnd();
    \u0275\u0275text(48);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(49, "div", 259)(50, "table", 317)(51, "thead")(52, "tr")(53, "th", 318);
    \u0275\u0275text(54, "Tipo");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(55, "th", 319);
    \u0275\u0275text(56, "Fecha");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(57, "th", 320);
    \u0275\u0275text(58, "Paciente");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(59, "th", 321);
    \u0275\u0275text(60, "C\xF3digo / Descripci\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(61, "th", 322);
    \u0275\u0275text(62, "M\xE9dico Prestador");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(63, "th", 323);
    \u0275\u0275text(64, "Factura Gesti\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(65, "th", 324);
    \u0275\u0275text(66, "V\xEDnculo D\xE9bitos");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(67, "th", 325);
    \u0275\u0275text(68, "Total Neto");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(69, "th", 325);
    \u0275\u0275text(70, "Total");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(71, "tbody");
    \u0275\u0275template(72, AdminHomeComponent_div_494_div_16_tr_72_Template, 38, 39, "tr", 270)(73, AdminHomeComponent_div_494_div_16_tr_73_Template, 3, 0, "tr", 137);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(7, 19, ctx_r1.datosPrevPrestaciones.totalPendientes));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("ac-m-chip-active", ctx_r1.filtroTipoPrevPrestaciones === "TODOS" && !ctx_r1.soloReimputacionesPrev);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" TODOS (", \u0275\u0275pipeBind1(11, 21, ctx_r1.datosPrevPrestaciones.totalPendientes), ") ");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("ac-m-chip-active", ctx_r1.filtroTipoPrevPrestaciones === "Ambulatorios");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("Ambulatorios: ", \u0275\u0275pipeBind1(17, 23, ctx_r1.datosPrevPrestaciones.totalAmbulatorios));
    \u0275\u0275advance(2);
    \u0275\u0275classProp("ac-m-chip-active", ctx_r1.filtroTipoPrevPrestaciones === "Internados");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("Internados: ", \u0275\u0275pipeBind1(23, 25, ctx_r1.datosPrevPrestaciones.totalInternados));
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", (ctx_r1.datosPrevPrestaciones.totalReimputaciones || 0) > 0);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind4(31, 27, ctx_r1.datosPrevPrestaciones.sumaTotalNeto, "ARS", "symbol-narrow", "1.2-2"));
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind4(37, 32, ctx_r1.datosPrevPrestaciones.sumaTotal, "ARS", "symbol-narrow", "1.2-2"));
    \u0275\u0275advance(6);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroTextoPrevPrestaciones);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.filtroTextoPrevPrestaciones);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.prestacionesFiltradas.length);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" de ", ctx_r1.datosPrevPrestaciones.prestaciones.length, " prestaciones de la muestra ");
    \u0275\u0275advance(24);
    \u0275\u0275property("ngForOf", ctx_r1.prestacionesFiltradas);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.prestacionesFiltradas.length === 0);
  }
}
function AdminHomeComponent_div_494__svg_svg_19_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 111);
    \u0275\u0275element(1, "use", 183);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_494__svg_svg_20_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(0, "svg", 207);
    \u0275\u0275element(1, "use", 112);
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_494_Template(rf, ctx) {
  if (rf & 1) {
    const _r11 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 218);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalPrevPrestaciones());
    });
    \u0275\u0275elementStart(1, "div", 219);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 220)(3, "div", 221)(4, "div", 222);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(5, "svg", 223);
    \u0275\u0275element(6, "use", 180);
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(7, "div")(8, "h3", 224);
    \u0275\u0275text(9, "Previsualizaci\xF3n de Prestaciones a Importar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "span", 225);
    \u0275\u0275text(11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(12, "button", 226);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_Template_button_click_12_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalPrevPrestaciones());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(13, "svg", 111);
    \u0275\u0275element(14, "use", 227);
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(15, AdminHomeComponent_div_494_div_15_Template, 6, 0, "div", 228)(16, AdminHomeComponent_div_494_div_16_Template, 74, 37, "div", 229);
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(17, "div", 230)(18, "button", 312);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_Template_button_click_18_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.exportarPrestacionesExcel());
    });
    \u0275\u0275template(19, AdminHomeComponent_div_494__svg_svg_19_Template, 2, 0, "svg", 124)(20, AdminHomeComponent_div_494__svg_svg_20_Template, 2, 0, "svg", 150);
    \u0275\u0275elementStart(21, "span");
    \u0275\u0275text(22);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(23, "div", 232)(24, "button", 233);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_Template_button_click_24_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalPrevPrestaciones());
    });
    \u0275\u0275text(25, " Cerrar ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "button", 234);
    \u0275\u0275listener("click", function AdminHomeComponent_div_494_Template_button_click_26_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.confirmarDesdePrevisualizacionPrestaciones());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(27, "svg", 111);
    \u0275\u0275element(28, "use", 181);
    \u0275\u0275elementEnd();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(29, "span", 148);
    \u0275\u0275text(30);
    \u0275\u0275pipe(31, "number");
    \u0275\u0275elementEnd()()()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(11);
    \u0275\u0275textInterpolate1(" Turnos ambulatorios e internaciones de Gesti\xF3n pendientes de migraci\xF3n a amb_liquidado (A\xF1o ", ctx_r1.anioSeleccionado, ") ");
    \u0275\u0275advance(4);
    \u0275\u0275property("ngIf", ctx_r1.cargandoPrevPrestaciones);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoPrevPrestaciones && ctx_r1.datosPrevPrestaciones);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.exportandoPrestaciones || !ctx_r1.prestacionesFiltradas.length);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.exportandoPrestaciones);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.exportandoPrestaciones);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.exportandoPrestaciones ? "Generando Excel..." : "Exportar a Excel (.xlsx)", " ");
    \u0275\u0275advance(4);
    \u0275\u0275property("disabled", ctx_r1.cargandoPrevPrestaciones || !ctx_r1.datosPrevPrestaciones || ctx_r1.datosPrevPrestaciones.totalPendientes === 0);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1(" Confirmar e Importar Ahora (", \u0275\u0275pipeBind1(31, 9, ctx_r1.datosPrevPrestaciones == null ? null : ctx_r1.datosPrevPrestaciones.totalPendientes), " prestaciones) ");
  }
}
function AdminHomeComponent_div_495_div_16_div_25_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 352)(1, "span", 307);
    \u0275\u0275text(2, "Sin Factura en Cabecera (Hu\xE9rfanas):");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 308);
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(5, 1, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.huerfanasSinCabecera));
  }
}
function AdminHomeComponent_div_495_div_16_div_26_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 309)(1, "span", 307);
    \u0275\u0275text(2, "Hu\xE9rfanas Previas Reconciliadas:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 308);
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("+", \u0275\u0275pipeBind1(5, 1, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.huerfanasPreviasReconciliadas));
  }
}
function AdminHomeComponent_div_495_div_16_div_27_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 310)(1, "span", 307);
    \u0275\u0275text(2, "Importadas Re-vinculadas a Fila Nativa:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 308);
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(5, 1, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.importadasRevinculadas));
  }
}
function AdminHomeComponent_div_495_div_16_div_28_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 352)(1, "span", 307);
    \u0275\u0275text(2, "Manuales Coincidentes (A Revisar):");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 308);
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(5, 1, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.manualesCoincidentesDetectadas));
  }
}
function AdminHomeComponent_div_495_div_16_div_29_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 309)(1, "span", 307);
    \u0275\u0275text(2, "Existentes Actualizadas desde Gesti\xF3n:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 308);
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275pipe(6, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate2("", \u0275\u0275pipeBind1(5, 2, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.prestacionesActualizadas), " (", \u0275\u0275pipeBind1(6, 4, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.camposActualizados), " campos)");
  }
}
function AdminHomeComponent_div_495_div_16_div_30_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 352)(1, "span", 307);
    \u0275\u0275text(2, "Bloqueadas por NC/ND (Alertas):");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 308);
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("\u26A0\uFE0F ", \u0275\u0275pipeBind1(5, 1, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.prestacionesBloqueadasNcNd));
  }
}
function AdminHomeComponent_div_495_div_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 305)(1, "div", 306)(2, "span", 307);
    \u0275\u0275text(3, "Le\xEDdas en Gesti\xF3n:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 308);
    \u0275\u0275text(5);
    \u0275\u0275pipe(6, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "div", 309)(8, "span", 307);
    \u0275\u0275text(9, "Nuevas Insertadas en amb_liquidado:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "span", 308);
    \u0275\u0275text(11);
    \u0275\u0275pipe(12, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(13, "div", 306)(14, "span", 307);
    \u0275\u0275text(15, "Omitidas (Ya Exist\xEDan):");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "span", 308);
    \u0275\u0275text(17);
    \u0275\u0275pipe(18, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(19, "div", 310)(20, "span", 307);
    \u0275\u0275text(21, "Vinculadas a Factura en Cabecera:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(22, "span", 308);
    \u0275\u0275text(23);
    \u0275\u0275pipe(24, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275template(25, AdminHomeComponent_div_495_div_16_div_25_Template, 6, 3, "div", 350)(26, AdminHomeComponent_div_495_div_16_div_26_Template, 6, 3, "div", 311)(27, AdminHomeComponent_div_495_div_16_div_27_Template, 6, 3, "div", 351)(28, AdminHomeComponent_div_495_div_16_div_28_Template, 6, 3, "div", 350)(29, AdminHomeComponent_div_495_div_16_div_29_Template, 7, 6, "div", 311)(30, AdminHomeComponent_div_495_div_16_div_30_Template, 6, 3, "div", 350);
    \u0275\u0275elementStart(31, "div", 306)(32, "span", 307);
    \u0275\u0275text(33, "Tiempo de Ejecuci\xF3n:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(34, "span", 308);
    \u0275\u0275text(35);
    \u0275\u0275pipe(36, "number");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(6, 11, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.totalLeidosGestion));
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate1("+", \u0275\u0275pipeBind1(12, 13, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.nuevasInsertadas));
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(18, 15, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.existentesOmitidas));
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(24, 17, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.vinculadasCabecera));
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ((ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.huerfanasSinCabecera) || 0) > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ((ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.huerfanasPreviasReconciliadas) || 0) > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ((ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.importadasRevinculadas) || 0) > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ((ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.manualesCoincidentesDetectadas) || 0) > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ((ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.prestacionesActualizadas) || 0) > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ((ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.prestacionesBloqueadasNcNd) || 0) > 0);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1("", \u0275\u0275pipeBind1(36, 19, ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.duracionMs), " ms");
  }
}
function AdminHomeComponent_div_495_button_18_Template(rf, ctx) {
  if (rf & 1) {
    const _r17 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 353);
    \u0275\u0275listener("click", function AdminHomeComponent_div_495_button_18_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r17);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.verModificacionDesdeResultado(ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.idModificacion));
    });
    \u0275\u0275text(1, " \u{1F4CB} Ver Detalle de Modificaciones ");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_495_Template(rf, ctx) {
  if (rf & 1) {
    const _r16 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 292);
    \u0275\u0275listener("click", function AdminHomeComponent_div_495_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r16);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalResultadoPrestaciones());
    });
    \u0275\u0275elementStart(1, "div", 293);
    \u0275\u0275listener("click", function AdminHomeComponent_div_495_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 294)(3, "div", 295)(4, "span", 296);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "div")(7, "h3", 297);
    \u0275\u0275text(8);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "span", 298);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(11, "button", 299);
    \u0275\u0275listener("click", function AdminHomeComponent_div_495_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r16);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalResultadoPrestaciones());
    });
    \u0275\u0275text(12, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(13, "div", 300)(14, "p", 301);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd();
    \u0275\u0275template(16, AdminHomeComponent_div_495_div_16_Template, 37, 21, "div", 302);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "div", 303);
    \u0275\u0275template(18, AdminHomeComponent_div_495_button_18_Template, 2, 0, "button", 349);
    \u0275\u0275elementStart(19, "button", 304);
    \u0275\u0275listener("click", function AdminHomeComponent_div_495_Template_button_click_19_listener() {
      \u0275\u0275restoreView(_r16);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalResultadoPrestaciones());
    });
    \u0275\u0275text(20, "Aceptar");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(2);
    \u0275\u0275classProp("header-success", ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.exito)("header-error", !(ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.exito));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate((ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.exito) ? "\u2705" : "\u274C");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate((ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.exito) ? "Sincronizaci\xF3n de Prestaciones Exitosa" : "Aviso de Sincronizaci\xF3n");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("Proceso de amb_liquidado finalizado para el a\xF1o ", ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.anioProcesado);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.mensaje);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.exito);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.resumenResultadoPrestaciones == null ? null : ctx_r1.resumenResultadoPrestaciones.idModificacion);
  }
}
function AdminHomeComponent_div_496_select_27_option_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 378);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const m_r20 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275property("ngValue", m_r20.valor);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2("", m_r20.nombre, " ", ctx_r1.anioSeleccionado);
  }
}
function AdminHomeComponent_div_496_select_27_Template(rf, ctx) {
  if (rf & 1) {
    const _r19 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "select", 376);
    \u0275\u0275twoWayListener("ngModelChange", function AdminHomeComponent_div_496_select_27_Template_select_ngModelChange_0_listener($event) {
      \u0275\u0275restoreView(_r19);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.mesRefrescoSeleccionado, $event) || (ctx_r1.mesRefrescoSeleccionado = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275template(1, AdminHomeComponent_div_496_select_27_option_1_Template, 2, 3, "option", 377);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.mesRefrescoSeleccionado);
    \u0275\u0275property("disabled", ctx_r1.simulandoRefrescoCambios || ctx_r1.aplicandoRefrescoCambios);
    \u0275\u0275advance();
    \u0275\u0275property("ngForOf", ctx_r1.mesesOpciones);
  }
}
function AdminHomeComponent_div_496_div_53_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 379);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u26A0\uFE0F ", ctx_r1.errorRefrescoCambios, " ");
  }
}
function AdminHomeComponent_div_496_div_54_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 380)(1, "div", 381);
    \u0275\u0275text(2, "\u{1F50D}");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p", 382);
    \u0275\u0275text(4, "Seleccion\xE1 el alcance y presion\xE1 ");
    \u0275\u0275elementStart(5, "strong");
    \u0275\u0275text(6, "Simular Cambios");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "span", 383);
    \u0275\u0275text(8, " Se consultar\xE1 la base Gesti\xF3n en modo solo lectura para previsualizar cada campo modificado antes de aplicar cambios. ");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_496_div_55_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 384);
    \u0275\u0275element(1, "div", 385);
    \u0275\u0275elementStart(2, "p", 386);
    \u0275\u0275text(3, "Consultando Gesti\xF3n y comparando prestaciones...");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 387);
    \u0275\u0275text(5, "Verificando c\xF3digos, coseguros e importes del per\xEDodo seleccionado. Esto puede demorar unos segundos.");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_39_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 400);
    \u0275\u0275text(1, " \u26A0\uFE0F Se muestran los primeros ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3);
    \u0275\u0275pipe(4, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275text(5, " campos en pantalla de ");
    \u0275\u0275elementStart(6, "strong");
    \u0275\u0275text(7);
    \u0275\u0275pipe(8, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275text(9, " detectados. Al confirmar se aplicar\xE1n ");
    \u0275\u0275elementStart(10, "strong");
    \u0275\u0275text(11, "todos");
    \u0275\u0275elementEnd();
    \u0275\u0275text(12, " los cambios; si quer\xE9s inspeccionar un subconjunto completo, filtr\xE1 por ");
    \u0275\u0275elementStart(13, "strong");
    \u0275\u0275text(14, "Mes puntual");
    \u0275\u0275elementEnd();
    \u0275\u0275text(15, ". ");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(4, 2, ctx_r1.datosSimulacionRefresco.detalles.length));
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(8, 4, ctx_r1.datosSimulacionRefresco.totalDetallesDetectados));
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_40_button_15_Template(rf, ctx) {
  if (rf & 1) {
    const _r22 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 415);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_40_button_15_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext(4);
      return \u0275\u0275resetView(ctx_r1.filtroPrestacionRefresco = "");
    });
    \u0275\u0275text(1, "\u2715");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_40_button_20_Template(rf, ctx) {
  if (rf & 1) {
    const _r23 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 415);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_40_button_20_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r23);
      const ctx_r1 = \u0275\u0275nextContext(4);
      return \u0275\u0275resetView(ctx_r1.filtroPacienteRefresco = "");
    });
    \u0275\u0275text(1, "\u2715");
    \u0275\u0275elementEnd();
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_40_div_23_label_18_Template(rf, ctx) {
  if (rf & 1) {
    const _r25 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label", 424)(1, "input", 425);
    \u0275\u0275listener("change", function AdminHomeComponent_div_496_ng_container_56_div_40_div_23_label_18_Template_input_change_1_listener() {
      const c_r26 = \u0275\u0275restoreView(_r25).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(5);
      return \u0275\u0275resetView(ctx_r1.toggleCampoRefresco(c_r26.tipo));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(2, "span");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 426);
    \u0275\u0275text(5);
    \u0275\u0275pipe(6, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const c_r26 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(5);
    \u0275\u0275classProp("checked", ctx_r1.camposSeleccionadosRefresco.has(c_r26.tipo));
    \u0275\u0275advance();
    \u0275\u0275property("checked", ctx_r1.camposSeleccionadosRefresco.has(c_r26.tipo));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(c_r26.label);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(6, 5, c_r26.count));
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_40_div_23_Template(rf, ctx) {
  if (rf & 1) {
    const _r24 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 416)(1, "div", 417)(2, "span", 418);
    \u0275\u0275text(3, "Campos detectados:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "button", 419);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_40_div_23_Template_button_click_4_listener() {
      \u0275\u0275restoreView(_r24);
      const ctx_r1 = \u0275\u0275nextContext(4);
      return \u0275\u0275resetView(ctx_r1.seleccionarTodosCamposRefresco(true));
    });
    \u0275\u0275text(5, "Todos");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "span", 420);
    \u0275\u0275text(7, "\xB7");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "button", 419);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_40_div_23_Template_button_click_8_listener() {
      \u0275\u0275restoreView(_r24);
      const ctx_r1 = \u0275\u0275nextContext(4);
      return \u0275\u0275resetView(ctx_r1.seleccionarTodosCamposRefresco(false));
    });
    \u0275\u0275text(9, "Ninguno");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "span", 421);
    \u0275\u0275text(11, " Mostrando ");
    \u0275\u0275elementStart(12, "strong");
    \u0275\u0275text(13);
    \u0275\u0275pipe(14, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275text(15);
    \u0275\u0275pipe(16, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(17, "div", 422);
    \u0275\u0275template(18, AdminHomeComponent_div_496_ng_container_56_div_40_div_23_label_18_Template, 7, 7, "label", 423);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(4);
    \u0275\u0275advance(13);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(14, 3, ctx_r1.detallesRefrescoFiltrados.length));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" de ", \u0275\u0275pipeBind1(16, 5, ctx_r1.datosSimulacionRefresco.detalles.length), " ");
    \u0275\u0275advance(3);
    \u0275\u0275property("ngForOf", ctx_r1.camposDetectadosRefresco);
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_40_Template(rf, ctx) {
  if (rf & 1) {
    const _r21 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 401)(1, "div", 402)(2, "div", 403)(3, "button", 404);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_40_Template_button_click_3_listener() {
      \u0275\u0275restoreView(_r21);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.filtroEstadoRefresco = "TODOS");
    });
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "button", 405);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_40_Template_button_click_6_listener() {
      \u0275\u0275restoreView(_r21);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.filtroEstadoRefresco = "SIN_NC_ND");
    });
    \u0275\u0275text(7, " Sin NC/ND ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "button", 406);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_40_Template_button_click_8_listener() {
      \u0275\u0275restoreView(_r21);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.filtroEstadoRefresco = "CON_NC_ND");
    });
    \u0275\u0275text(9, " Con NC/ND (preservada) ");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(10, "div", 407)(11, "div", 408)(12, "span", 409);
    \u0275\u0275text(13, "\u{1FA7A}");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "input", 410);
    \u0275\u0275twoWayListener("ngModelChange", function AdminHomeComponent_div_496_ng_container_56_div_40_Template_input_ngModelChange_14_listener($event) {
      \u0275\u0275restoreView(_r21);
      const ctx_r1 = \u0275\u0275nextContext(3);
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroPrestacionRefresco, $event) || (ctx_r1.filtroPrestacionRefresco = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275template(15, AdminHomeComponent_div_496_ng_container_56_div_40_button_15_Template, 2, 0, "button", 411);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "div", 408)(17, "span", 409);
    \u0275\u0275text(18, "\u{1F464}");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "input", 412);
    \u0275\u0275twoWayListener("ngModelChange", function AdminHomeComponent_div_496_ng_container_56_div_40_Template_input_ngModelChange_19_listener($event) {
      \u0275\u0275restoreView(_r21);
      const ctx_r1 = \u0275\u0275nextContext(3);
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroPacienteRefresco, $event) || (ctx_r1.filtroPacienteRefresco = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275template(20, AdminHomeComponent_div_496_ng_container_56_div_40_button_20_Template, 2, 0, "button", 411);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "button", 413);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_40_Template_button_click_21_listener() {
      \u0275\u0275restoreView(_r21);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.limpiarFiltrosRefresco());
    });
    \u0275\u0275text(22, " Limpiar filtros ");
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(23, AdminHomeComponent_div_496_ng_container_56_div_40_div_23_Template, 19, 7, "div", 414);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275classProp("type-chip-active", ctx_r1.filtroEstadoRefresco === "TODOS");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" Todos (", \u0275\u0275pipeBind1(5, 12, ctx_r1.datosSimulacionRefresco.detalles.length), ") ");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("type-chip-active", ctx_r1.filtroEstadoRefresco === "SIN_NC_ND");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("type-chip-active", ctx_r1.filtroEstadoRefresco === "CON_NC_ND");
    \u0275\u0275advance(6);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroPrestacionRefresco);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.filtroPrestacionRefresco);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroPacienteRefresco);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.filtroPacienteRefresco);
    \u0275\u0275advance(3);
    \u0275\u0275property("ngIf", ctx_r1.camposDetectadosRefresco.length > 0);
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_41_tr_41_span_14_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 441);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const d_r28 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(d_r28.codigo);
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_41_tr_41_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td")(2, "span", 432);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(4, "td", 433);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "td", 433);
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "td", 433);
    \u0275\u0275text(9);
    \u0275\u0275pipe(10, "date");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "td", 434);
    \u0275\u0275text(12);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "td", 435);
    \u0275\u0275template(14, AdminHomeComponent_div_496_ng_container_56_div_41_tr_41_span_14_Template, 2, 1, "span", 436);
    \u0275\u0275elementStart(15, "span", 437);
    \u0275\u0275text(16);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(17, "td")(18, "span", 438);
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(20, "td", 439);
    \u0275\u0275text(21);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(22, "td", 440);
    \u0275\u0275text(23);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const d_r28 = ctx.$implicit;
    \u0275\u0275classProp("row-con-nc", d_r28.estado === "ACTUALIZABLE_CON_NC_ND");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("badge-sim-nc", d_r28.estado === "ACTUALIZABLE_CON_NC_ND")("badge-sim-ok", d_r28.estado !== "ACTUALIZABLE_CON_NC_ND");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", d_r28.estado === "ACTUALIZABLE_CON_NC_ND" ? "\u{1F4DD} Con NC/ND (preservada)" : "\u2713 Actualizable", " ");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r28.comprobante || "-");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r28.idregistro ?? "-");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r28.fechaPrestacion ? \u0275\u0275pipeBind2(10, 18, d_r28.fechaPrestacion, "dd/MM/yyyy") : "-");
    \u0275\u0275advance(2);
    \u0275\u0275property("title", d_r28.paciente || "");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(d_r28.paciente || "-");
    \u0275\u0275advance();
    \u0275\u0275property("title", (d_r28.codigo || "") + " - " + (d_r28.descripcion || ""));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", d_r28.codigo);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r28.descripcion || "-");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(d_r28.tipoModificacion);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r28.valorPrevio || "\u2014");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(d_r28.valorNuevo || "\u2014");
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_41_tr_42_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 442);
    \u0275\u0275text(2, " No hay cambios que coincidan con los filtros aplicados. ");
    \u0275\u0275elementEnd()();
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_41_Template(rf, ctx) {
  if (rf & 1) {
    const _r27 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 427)(1, "table", 428)(2, "thead")(3, "tr")(4, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_4_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("estado"));
    });
    \u0275\u0275text(5, " Estado ");
    \u0275\u0275elementStart(6, "span", 430);
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_8_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("comprobante"));
    });
    \u0275\u0275text(9, " Comprobante ");
    \u0275\u0275elementStart(10, "span", 430);
    \u0275\u0275text(11);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(12, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_12_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("idregistro"));
    });
    \u0275\u0275text(13, " ID Reg. ");
    \u0275\u0275elementStart(14, "span", 430);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(16, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_16_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("fechaPrestacion"));
    });
    \u0275\u0275text(17, " Fecha ");
    \u0275\u0275elementStart(18, "span", 430);
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(20, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_20_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("paciente"));
    });
    \u0275\u0275text(21, " Paciente ");
    \u0275\u0275elementStart(22, "span", 430);
    \u0275\u0275text(23);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(24, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_24_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("codigo"));
    });
    \u0275\u0275text(25, " Prestaci\xF3n ");
    \u0275\u0275elementStart(26, "span", 430);
    \u0275\u0275text(27);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(28, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_28_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("tipoModificacion"));
    });
    \u0275\u0275text(29, " Campo ");
    \u0275\u0275elementStart(30, "span", 430);
    \u0275\u0275text(31);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(32, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_32_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("valorPrevio"));
    });
    \u0275\u0275text(33, " Valor Actual ");
    \u0275\u0275elementStart(34, "span", 430);
    \u0275\u0275text(35);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(36, "th", 429);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_ng_container_56_div_41_Template_th_click_36_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.ordenarTablaRefresco("valorNuevo"));
    });
    \u0275\u0275text(37, " Valor Gesti\xF3n ");
    \u0275\u0275elementStart(38, "span", 430);
    \u0275\u0275text(39);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(40, "tbody");
    \u0275\u0275template(41, AdminHomeComponent_div_496_ng_container_56_div_41_tr_41_Template, 24, 21, "tr", 431)(42, AdminHomeComponent_div_496_ng_container_56_div_41_tr_42_Template, 3, 0, "tr", 137);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(7);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "estado" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "comprobante" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "idregistro" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "fechaPrestacion" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "paciente" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "codigo" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "tipoModificacion" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "valorPrevio" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.ordenColumnaRefresco === "valorNuevo" ? ctx_r1.ordenDireccionRefresco === "asc" ? "\u25B2" : "\u25BC" : "\u21C5");
    \u0275\u0275advance(2);
    \u0275\u0275property("ngForOf", ctx_r1.detallesRefrescoFiltrados);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.detallesRefrescoFiltrados.length === 0);
  }
}
function AdminHomeComponent_div_496_ng_container_56_div_42_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 443);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u2705 ", ctx_r1.datosSimulacionRefresco.mensaje, " ");
  }
}
function AdminHomeComponent_div_496_ng_container_56_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275elementStart(1, "div", 388)(2, "div", 389)(3, "span", 390);
    \u0275\u0275text(4, "Facturas Evaluadas");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "strong", 391);
    \u0275\u0275text(6);
    \u0275\u0275pipe(7, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "span", 392);
    \u0275\u0275text(9);
    \u0275\u0275pipe(10, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "div", 393)(12, "span", 390);
    \u0275\u0275text(13, "Prestaciones a Actualizar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "strong", 391);
    \u0275\u0275text(15);
    \u0275\u0275pipe(16, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "span", 392);
    \u0275\u0275text(18);
    \u0275\u0275pipe(19, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(20, "div", 394)(21, "span", 390);
    \u0275\u0275text(22, "Con NC/ND (Preservada)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "strong", 391);
    \u0275\u0275text(24);
    \u0275\u0275pipe(25, "number");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "span", 392);
    \u0275\u0275text(27);
    \u0275\u0275pipe(28, "number");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(29, "div", 389)(30, "span", 390);
    \u0275\u0275text(31, "Total Actual \u2192 Proyectado");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(32, "strong", 395);
    \u0275\u0275text(33);
    \u0275\u0275pipe(34, "currency");
    \u0275\u0275pipe(35, "currency");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(36, "span", 392);
    \u0275\u0275text(37);
    \u0275\u0275pipe(38, "number");
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(39, AdminHomeComponent_div_496_ng_container_56_div_39_Template, 16, 6, "div", 396)(40, AdminHomeComponent_div_496_ng_container_56_div_40_Template, 24, 14, "div", 397)(41, AdminHomeComponent_div_496_ng_container_56_div_41_Template, 43, 11, "div", 398)(42, AdminHomeComponent_div_496_ng_container_56_div_42_Template, 2, 1, "div", 399);
    \u0275\u0275elementContainerEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(7, 13, ctx_r1.datosSimulacionRefresco.facturasEvaluadas));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("", \u0275\u0275pipeBind1(10, 15, ctx_r1.datosSimulacionRefresco.prestacionesEvaluadas), " prestaciones revisadas");
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(16, 17, ctx_r1.datosSimulacionRefresco.prestacionesActualizadas));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("", \u0275\u0275pipeBind1(19, 19, ctx_r1.datosSimulacionRefresco.camposActualizados), " campos en total");
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(25, 21, ctx_r1.datosSimulacionRefresco.prestacionesConNcNdActualizadas || 0));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("", \u0275\u0275pipeBind1(28, 23, ctx_r1.conteoSinNcNdSimulacion), " sin NC/ND");
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate2(" ", \u0275\u0275pipeBindV(34, 25, \u0275\u0275pureFunction1(39, _c0, ctx_r1.datosSimulacionRefresco.totalAntes)), " \u2192 ", \u0275\u0275pipeBindV(35, 31, \u0275\u0275pureFunction1(41, _c0, ctx_r1.datosSimulacionRefresco.totalDespues)), " ");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("", \u0275\u0275pipeBind1(38, 37, ctx_r1.datosSimulacionRefresco.duracionMs), " ms");
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.datosSimulacionRefresco.detallesTruncados);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.datosSimulacionRefresco.detalles.length > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.datosSimulacionRefresco.detalles.length > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.datosSimulacionRefresco.detalles.length === 0);
  }
}
function AdminHomeComponent_div_496_button_61_Template(rf, ctx) {
  if (rf & 1) {
    const _r29 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 444);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_button_61_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r29);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.exportarSimulacionRefrescoExcel());
    });
    \u0275\u0275elementStart(1, "span", 366);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("disabled", ctx_r1.exportandoRefrescoExcel || ctx_r1.aplicandoRefrescoCambios);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.exportandoRefrescoExcel ? "\u23F3" : "\u{1F4CA}");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.exportandoRefrescoExcel ? "Exportando..." : "Exportar Muestra a Excel");
  }
}
function AdminHomeComponent_div_496_button_62_Template(rf, ctx) {
  if (rf & 1) {
    const _r30 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 445);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_button_62_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r30);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.confirmarRefrescoCambios());
    });
    \u0275\u0275elementStart(1, "span", 366);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4);
    \u0275\u0275pipe(5, "number");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("disabled", ctx_r1.aplicandoRefrescoCambios || ctx_r1.simulandoRefrescoCambios);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.aplicandoRefrescoCambios ? "\u23F3" : "\u2705");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.aplicandoRefrescoCambios ? "Aplicando cambios..." : "Confirmar y Actualizar (" + \u0275\u0275pipeBind1(5, 3, ctx_r1.datosSimulacionRefresco.prestacionesActualizadas) + " prest.)", " ");
  }
}
function AdminHomeComponent_div_496_Template(rf, ctx) {
  if (rf & 1) {
    const _r18 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 354);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRefrescoCambios());
    });
    \u0275\u0275elementStart(1, "div", 355);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 356)(3, "div", 295)(4, "span", 296);
    \u0275\u0275text(5, "\u{1F504}");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "div")(7, "h3", 297);
    \u0275\u0275text(8, "Detectar y Actualizar Cambios desde Gesti\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "span", 298);
    \u0275\u0275text(10, " A\xF1o seleccionado: ");
    \u0275\u0275elementStart(11, "strong");
    \u0275\u0275text(12);
    \u0275\u0275elementEnd();
    \u0275\u0275text(13, " \u2014 Simulaci\xF3n previa y confirmaci\xF3n controlada ");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(14, "button", 357);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_Template_button_click_14_listener() {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRefrescoCambios());
    });
    \u0275\u0275text(15, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(16, "div", 358)(17, "div", 359)(18, "div", 360)(19, "label", 361)(20, "input", 362);
    \u0275\u0275twoWayListener("ngModelChange", function AdminHomeComponent_div_496_Template_input_ngModelChange_20_listener($event) {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.alcanceRefrescoModo, $event) || (ctx_r1.alcanceRefrescoModo = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "span");
    \u0275\u0275text(22);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(23, "label", 361)(24, "input", 363);
    \u0275\u0275twoWayListener("ngModelChange", function AdminHomeComponent_div_496_Template_input_ngModelChange_24_listener($event) {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.alcanceRefrescoModo, $event) || (ctx_r1.alcanceRefrescoModo = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(25, "span");
    \u0275\u0275text(26, "\u{1F5D3}\uFE0F Mes puntual");
    \u0275\u0275elementEnd()();
    \u0275\u0275template(27, AdminHomeComponent_div_496_select_27_Template, 2, 3, "select", 364);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "button", 365);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_Template_button_click_28_listener() {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.simularRefrescoCambios());
    });
    \u0275\u0275elementStart(29, "span", 366);
    \u0275\u0275text(30);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(31, "span");
    \u0275\u0275text(32);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(33, "div", 367);
    \u0275\u0275text(34, " \u2139\uFE0F Revisa diferencias de ");
    \u0275\u0275elementStart(35, "strong");
    \u0275\u0275text(36, "c\xF3digo, descripci\xF3n, cantidad, coseguro e importes");
    \u0275\u0275elementEnd();
    \u0275\u0275text(37, " contra Gesti\xF3n. Las prestaciones ");
    \u0275\u0275elementStart(38, "strong");
    \u0275\u0275text(39, "refacturadas en m\xE1s de una factura");
    \u0275\u0275elementEnd();
    \u0275\u0275text(40, " conservan intacta la factura anterior, las ");
    \u0275\u0275elementStart(41, "strong");
    \u0275\u0275text(42, "manuales / forzadas");
    \u0275\u0275elementEnd();
    \u0275\u0275text(43, " no se tocan, y las filas con ");
    \u0275\u0275elementStart(44, "strong");
    \u0275\u0275text(45, "NC o ND");
    \u0275\u0275elementEnd();
    \u0275\u0275text(46, " actualizan sus valores de liquidaci\xF3n protegiendo 100% lo cargado por los operadores en ");
    \u0275\u0275elementStart(47, "code");
    \u0275\u0275text(48, "notadecredito");
    \u0275\u0275elementEnd();
    \u0275\u0275text(49, " / ");
    \u0275\u0275elementStart(50, "code");
    \u0275\u0275text(51, "notadedebito");
    \u0275\u0275elementEnd();
    \u0275\u0275text(52, ". ");
    \u0275\u0275elementEnd();
    \u0275\u0275template(53, AdminHomeComponent_div_496_div_53_Template, 2, 1, "div", 368)(54, AdminHomeComponent_div_496_div_54_Template, 9, 0, "div", 369)(55, AdminHomeComponent_div_496_div_55_Template, 6, 0, "div", 370)(56, AdminHomeComponent_div_496_ng_container_56_Template, 43, 43, "ng-container", 137);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(57, "div", 371)(58, "button", 372);
    \u0275\u0275listener("click", function AdminHomeComponent_div_496_Template_button_click_58_listener() {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRefrescoCambios());
    });
    \u0275\u0275text(59, " Cerrar ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(60, "div", 373);
    \u0275\u0275template(61, AdminHomeComponent_div_496_button_61_Template, 5, 3, "button", 374)(62, AdminHomeComponent_div_496_button_62_Template, 6, 5, "button", 375);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(12);
    \u0275\u0275textInterpolate(ctx_r1.anioSeleccionado);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.simulandoRefrescoCambios || ctx_r1.aplicandoRefrescoCambios);
    \u0275\u0275advance(5);
    \u0275\u0275classProp("active", ctx_r1.alcanceRefrescoModo === "ANIO");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.alcanceRefrescoModo);
    \u0275\u0275property("disabled", ctx_r1.simulandoRefrescoCambios || ctx_r1.aplicandoRefrescoCambios);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("\u{1F4C5} Todo el a\xF1o ", ctx_r1.anioSeleccionado);
    \u0275\u0275advance();
    \u0275\u0275classProp("active", ctx_r1.alcanceRefrescoModo === "MES");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.alcanceRefrescoModo);
    \u0275\u0275property("disabled", ctx_r1.simulandoRefrescoCambios || ctx_r1.aplicandoRefrescoCambios);
    \u0275\u0275advance(3);
    \u0275\u0275property("ngIf", ctx_r1.alcanceRefrescoModo === "MES");
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.simulandoRefrescoCambios || ctx_r1.aplicandoRefrescoCambios);
    \u0275\u0275advance();
    \u0275\u0275classProp("spinner", ctx_r1.simulandoRefrescoCambios);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.simulandoRefrescoCambios ? "\u23F3" : "\u{1F50D}");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.simulandoRefrescoCambios ? "Simulando..." : "Simular Cambios");
    \u0275\u0275advance(21);
    \u0275\u0275property("ngIf", ctx_r1.errorRefrescoCambios);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.simulandoRefrescoCambios && !ctx_r1.datosSimulacionRefresco && !ctx_r1.errorRefrescoCambios);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.simulandoRefrescoCambios);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.simulandoRefrescoCambios && ctx_r1.datosSimulacionRefresco && ctx_r1.datosSimulacionRefresco.exito);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.simulandoRefrescoCambios || ctx_r1.aplicandoRefrescoCambios);
    \u0275\u0275advance(3);
    \u0275\u0275property("ngIf", ctx_r1.datosSimulacionRefresco && ctx_r1.detallesRefrescoFiltrados.length > 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.datosSimulacionRefresco && ctx_r1.datosSimulacionRefresco.exito && ctx_r1.datosSimulacionRefresco.prestacionesActualizadas > 0);
  }
}
var AdminHomeComponent = class _AdminHomeComponent {
  adminService = inject(AdminService);
  authService = inject(AuthService);
  excelExportService = inject(ExcelExportService);
  router = inject(Router);
  cdr = inject(ChangeDetectorRef);
  usuarioLogueado = "";
  anioActual = (/* @__PURE__ */ new Date()).getFullYear();
  anioSeleccionado = (/* @__PURE__ */ new Date()).getFullYear();
  aniosDisponibles = [];
  estado = null;
  cargandoEstado = false;
  sincronizando = false;
  exportandoSinAsociar = false;
  mensajeExitoExportacion = "";
  errorCarga = "";
  // Modal de Previsualización
  mostrarModalPrevisualizacion = false;
  cargandoPrevisualizacion = false;
  datosPrevisualizacion = null;
  filtroTextoPrev = "";
  filtroTipoPrev = "TODOS";
  // Modal de resultado
  mostrarModalResultado = false;
  resumenResultado = null;
  // Estado Prestaciones (amb_liquidado)
  estadoPrestaciones = null;
  cargandoEstadoPrestaciones = false;
  sincronizandoPrestaciones = false;
  reconciliandoPrestaciones = false;
  refrescandoCambiosPrestaciones = false;
  refrescandoInternadosCero = false;
  // Equivalencias de Códigos de Prestaciones (Opción B)
  estadoEquivalencias = null;
  cargandoEquivalencias = false;
  sincronizandoEquivalencias = false;
  mostrarModalEquivalencias = false;
  // Modal de Extracción de Débitos Trabajados a Excel
  mostrarModalExtraerDebitos = false;
  // Modal de Historial de Modificaciones
  mostrarModalHistorialModificaciones = false;
  idModificacionInicialHistorial = null;
  resumenRefrescoAnual = null;
  // Modal unificado de Simulación y Confirmación de Cambios desde Gestión
  mostrarModalRefrescoCambios = false;
  alcanceRefrescoModo = "ANIO";
  mesRefrescoSeleccionado = (/* @__PURE__ */ new Date()).getMonth() + 1;
  mesesOpciones = [
    { valor: 1, nombre: "Enero" },
    { valor: 2, nombre: "Febrero" },
    { valor: 3, nombre: "Marzo" },
    { valor: 4, nombre: "Abril" },
    { valor: 5, nombre: "Mayo" },
    { valor: 6, nombre: "Junio" },
    { valor: 7, nombre: "Julio" },
    { valor: 8, nombre: "Agosto" },
    { valor: 9, nombre: "Septiembre" },
    { valor: 10, nombre: "Octubre" },
    { valor: 11, nombre: "Noviembre" },
    { valor: 12, nombre: "Diciembre" }
  ];
  simulandoRefrescoCambios = false;
  aplicandoRefrescoCambios = false;
  errorRefrescoCambios = "";
  datosSimulacionRefresco = null;
  filtroEstadoRefresco = "TODOS";
  filtroPrestacionRefresco = "";
  filtroPacienteRefresco = "";
  camposDetectadosRefresco = [];
  camposSeleccionadosRefresco = /* @__PURE__ */ new Set();
  ordenColumnaRefresco = "";
  ordenDireccionRefresco = "asc";
  exportandoRefrescoExcel = false;
  // Modal de Previsualización Prestaciones
  mostrarModalPrevPrestaciones = false;
  cargandoPrevPrestaciones = false;
  datosPrevPrestaciones = null;
  filtroTipoPrevPrestaciones = "TODOS";
  soloReimputacionesPrev = false;
  filtroTextoPrevPrestaciones = "";
  // Modal de resultado Prestaciones
  mostrarModalResultadoPrestaciones = false;
  resumenResultadoPrestaciones = null;
  ngOnInit() {
    this.usuarioLogueado = this.authService.obtenerUsuario() || "Administrador";
    this.generarAniosDisponibles();
    this.cargarEstado();
    this.cargarEstadoPrestaciones();
    this.cargarEstadoEquivalencias();
  }
  generarAniosDisponibles() {
    const anioBase = (/* @__PURE__ */ new Date()).getFullYear();
    this.aniosDisponibles = [];
    for (let y = anioBase; y >= anioBase - 4; y--) {
      this.aniosDisponibles.push(y);
    }
  }
  cargarEstado() {
    this.cargandoEstado = true;
    this.errorCarga = "";
    this.cdr.markForCheck();
    this.adminService.obtenerEstado(this.anioSeleccionado).subscribe({
      next: (resp) => {
        this.estado = resp;
        this.cargandoEstado = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargandoEstado = false;
        this.errorCarga = "No se pudo obtener el estado del servidor. Verifique que el servicio est\xE9 activo.";
        this.cdr.markForCheck();
      }
    });
  }
  onCambioAnio() {
    this.cargarEstado();
    this.cargarEstadoPrestaciones();
  }
  abrirPrevisualizacion() {
    this.cargandoPrevisualizacion = true;
    this.filtroTextoPrev = "";
    this.filtroTipoPrev = "TODOS";
    this.mostrarModalPrevisualizacion = true;
    this.cdr.markForCheck();
    this.adminService.previsualizar(this.anioSeleccionado, 300).subscribe({
      next: (prev) => {
        this.datosPrevisualizacion = prev;
        this.cargandoPrevisualizacion = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargandoPrevisualizacion = false;
        this.errorCarga = "No se pudo cargar la previsualizaci\xF3n de comprobantes.";
        this.cdr.markForCheck();
      }
    });
  }
  cerrarModalPrevisualizacion() {
    this.mostrarModalPrevisualizacion = false;
    this.datosPrevisualizacion = null;
    this.cdr.markForCheck();
  }
  exportandoComprobantes = false;
  exportarComprobantesExcel() {
    if (this.exportandoComprobantes)
      return;
    this.exportandoComprobantes = true;
    this.cdr.markForCheck();
    this.adminService.obtenerCandidatosAExportar(this.anioSeleccionado, this.filtroTipoPrev).subscribe({
      next: (lista) => {
        if (!lista || lista.length === 0) {
          this.exportandoComprobantes = false;
          this.cdr.markForCheck();
          return;
        }
        const fechaStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
        const tipoStr = this.filtroTipoPrev || "TODOS";
        const filename = `Comprobantes_A_Importar_${tipoStr}_${this.anioSeleccionado}_${fechaStr}.xlsx`;
        this.excelExportService.exportarComprobantesCandidatos(lista, this.anioSeleccionado, filename).then(() => {
          this.exportandoComprobantes = false;
          this.cdr.markForCheck();
        }).catch((err) => {
          console.error("Error al generar Excel de comprobantes:", err);
          this.exportandoComprobantes = false;
          this.cdr.markForCheck();
        });
      },
      error: (err) => {
        console.error("Error al obtener comprobantes candidatos para Excel:", err);
        this.exportandoComprobantes = false;
        this.cdr.markForCheck();
      }
    });
  }
  confirmarDesdePrevisualizacion() {
    this.cerrarModalPrevisualizacion();
    this.ejecutarSincronizacion();
  }
  seleccionarTipo(tipo) {
    if (this.filtroTipoPrev === tipo)
      return;
    this.filtroTipoPrev = tipo;
    this.cargandoMuestraTipo = true;
    this.cdr.markForCheck();
    this.adminService.previsualizar(this.anioSeleccionado, 300, tipo).subscribe({
      next: (data) => {
        this.cargandoMuestraTipo = false;
        if (data && this.datosPrevisualizacion) {
          this.datosPrevisualizacion.comprobantes = data.comprobantes || [];
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoMuestraTipo = false;
        this.cdr.markForCheck();
      }
    });
  }
  cargandoMuestraTipo = false;
  get comprobantesFiltrados() {
    if (!this.datosPrevisualizacion?.comprobantes)
      return [];
    let lista = this.datosPrevisualizacion.comprobantes;
    if (this.filtroTipoPrev !== "TODOS") {
      lista = lista.filter((c) => (c.tipo || "").toUpperCase() === this.filtroTipoPrev.toUpperCase());
    }
    if (this.filtroTextoPrev.trim()) {
      const q = this.filtroTextoPrev.trim().toLowerCase();
      lista = lista.filter((c) => c.comprobante && c.comprobante.toLowerCase().includes(q) || c.cobertura && c.cobertura.toLowerCase().includes(q) || c.codigoCobertura && c.codigoCobertura.toLowerCase().includes(q) || c.comprobanteAsociado && c.comprobanteAsociado.toLowerCase().includes(q));
    }
    return lista;
  }
  get tiposDisponiblesPrev() {
    if (!this.datosPrevisualizacion?.desglosePorTipo)
      return [];
    return Object.keys(this.datosPrevisualizacion.desglosePorTipo);
  }
  ejecutarSincronizacion() {
    if (this.sincronizando)
      return;
    this.sincronizando = true;
    this.cdr.markForCheck();
    this.adminService.ejecutarSincronizacion(this.anioSeleccionado).subscribe({
      next: (resumen) => {
        this.sincronizando = false;
        this.resumenResultado = resumen;
        this.mostrarModalResultado = true;
        this.cargarEstado();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.sincronizando = false;
        this.resumenResultado = {
          exito: false,
          mensaje: err?.error?.message || "Error al ejecutar la sincronizaci\xF3n. Verifique la conexi\xF3n con Gesti\xF3n.",
          anioProcesado: this.anioSeleccionado,
          totalLeidosGestion: 0,
          nuevosInsertados: 0,
          existentesOmitidos: 0,
          asociadosActualizados: 0,
          duracionMs: 0,
          fechaHora: (/* @__PURE__ */ new Date()).toISOString()
        };
        this.mostrarModalResultado = true;
        this.cdr.markForCheck();
      }
    });
  }
  cerrarModalResultado() {
    this.mostrarModalResultado = false;
    this.resumenResultado = null;
    this.cdr.markForCheck();
  }
  irAAuditoria() {
    this.router.navigate(["/auditoria"]);
  }
  irADirectorio() {
    this.router.navigate(["/directorio"]);
  }
  exportarSinAsociar() {
    if (this.exportandoSinAsociar)
      return;
    this.exportandoSinAsociar = true;
    this.mensajeExitoExportacion = "";
    this.cdr.markForCheck();
    this.adminService.obtenerComprobantesSinAsociar().subscribe({
      next: async (docs) => {
        if (!docs || docs.length === 0) {
          this.exportandoSinAsociar = false;
          this.cdr.markForCheck();
          return;
        }
        const fechaStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
        const filename = `Comprobantes_Sin_Asociar_${fechaStr}.xlsx`;
        await this.excelExportService.exportarComprobantesSinAsociar(docs, filename);
        this.exportandoSinAsociar = false;
        this.mensajeExitoExportacion = `Se descarg\xF3 con \xE9xito el archivo Excel con ${docs.length} comprobantes sin asociar.`;
        setTimeout(() => {
          this.mensajeExitoExportacion = "";
          this.cdr.markForCheck();
        }, 6e3);
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error("Error al exportar comprobantes sin asociar:", err);
        this.exportandoSinAsociar = false;
        this.errorCarga = "Ocurri\xF3 un error al consultar los comprobantes para la exportaci\xF3n.";
        this.cdr.markForCheck();
      }
    });
  }
  // --- MÉTODOS DE SINCRONIZACIÓN DE PRESTACIONES (amb_liquidado) ---
  cargarEstadoPrestaciones() {
    this.cargandoEstadoPrestaciones = true;
    this.cdr.markForCheck();
    this.adminService.obtenerEstadoPrestaciones(this.anioSeleccionado).subscribe({
      next: (resp) => {
        this.estadoPrestaciones = resp;
        this.cargandoEstadoPrestaciones = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoEstadoPrestaciones = false;
        this.cdr.markForCheck();
      }
    });
  }
  abrirPrevisualizacionPrestaciones() {
    this.cargandoPrevPrestaciones = true;
    this.filtroTextoPrevPrestaciones = "";
    this.filtroTipoPrevPrestaciones = "TODOS";
    this.soloReimputacionesPrev = false;
    this.mostrarModalPrevPrestaciones = true;
    this.cdr.markForCheck();
    this.adminService.previsualizarPrestaciones(this.anioSeleccionado, 300, "TODOS", false).subscribe({
      next: (prev) => {
        this.datosPrevPrestaciones = prev;
        this.cargandoPrevPrestaciones = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoPrevPrestaciones = false;
        this.cdr.markForCheck();
      }
    });
  }
  seleccionarTipoPrestacion(tipo) {
    const esResetTodos = tipo === "TODOS" && this.soloReimputacionesPrev;
    if (this.filtroTipoPrevPrestaciones === tipo && !esResetTodos)
      return;
    this.filtroTipoPrevPrestaciones = tipo;
    if (tipo === "TODOS") {
      this.soloReimputacionesPrev = false;
    }
    this.cargarMuestraPrestaciones();
  }
  toggleFiltroReimputaciones() {
    this.soloReimputacionesPrev = !this.soloReimputacionesPrev;
    this.cargarMuestraPrestaciones();
  }
  cargarMuestraPrestaciones() {
    this.cargandoPrevPrestaciones = true;
    this.cdr.markForCheck();
    this.adminService.previsualizarPrestaciones(this.anioSeleccionado, 300, this.filtroTipoPrevPrestaciones, this.soloReimputacionesPrev).subscribe({
      next: (data) => {
        this.cargandoPrevPrestaciones = false;
        if (data && this.datosPrevPrestaciones) {
          this.datosPrevPrestaciones.prestaciones = data.prestaciones || [];
          this.datosPrevPrestaciones.sumaTotalNeto = data.sumaTotalNeto;
          this.datosPrevPrestaciones.sumaIva = data.sumaIva;
          this.datosPrevPrestaciones.sumaTotal = data.sumaTotal;
          this.datosPrevPrestaciones.conFacturaEnCabecera = data.conFacturaEnCabecera;
          this.datosPrevPrestaciones.sinFacturaEnCabecera = data.sinFacturaEnCabecera;
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoPrevPrestaciones = false;
        this.cdr.markForCheck();
      }
    });
  }
  cerrarModalPrevPrestaciones() {
    this.mostrarModalPrevPrestaciones = false;
    this.datosPrevPrestaciones = null;
    this.cdr.markForCheck();
  }
  confirmarDesdePrevisualizacionPrestaciones() {
    this.cerrarModalPrevPrestaciones();
    this.ejecutarSincronizacionPrestaciones();
  }
  ejecutarSincronizacionPrestaciones() {
    if (this.sincronizandoPrestaciones)
      return;
    this.sincronizandoPrestaciones = true;
    this.cdr.markForCheck();
    this.adminService.sincronizarPrestaciones(this.anioSeleccionado).subscribe({
      next: (res) => {
        this.sincronizandoPrestaciones = false;
        this.resumenResultadoPrestaciones = res;
        this.mostrarModalResultadoPrestaciones = true;
        this.cargarEstadoPrestaciones();
        this.cargarEstado();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.sincronizandoPrestaciones = false;
        this.resumenResultadoPrestaciones = {
          exito: false,
          mensaje: err?.error?.message || "Error al ejecutar sincronizaci\xF3n de prestaciones.",
          anioProcesado: this.anioSeleccionado,
          totalLeidosGestion: 0,
          nuevasInsertadas: 0,
          existentesOmitidas: 0,
          vinculadasCabecera: 0,
          huerfanasSinCabecera: 0,
          huerfanasPreviasReconciliadas: 0,
          duracionMs: 0,
          fechaHora: (/* @__PURE__ */ new Date()).toISOString()
        };
        this.mostrarModalResultadoPrestaciones = true;
        this.cdr.markForCheck();
      }
    });
  }
  reconciliarPrestaciones() {
    if (this.reconciliandoPrestaciones)
      return;
    this.reconciliandoPrestaciones = true;
    this.cdr.markForCheck();
    this.adminService.reconciliarPrestacionesCabecera(this.anioSeleccionado).subscribe({
      next: (resp) => {
        this.reconciliandoPrestaciones = false;
        this.mensajeExitoExportacion = resp?.mensaje || "Reconciliaci\xF3n de prestaciones completada.";
        setTimeout(() => {
          this.mensajeExitoExportacion = "";
          this.cdr.markForCheck();
        }, 8e3);
        this.cargarEstadoPrestaciones();
        this.cdr.markForCheck();
      },
      error: () => {
        this.reconciliandoPrestaciones = false;
        this.cdr.markForCheck();
      }
    });
  }
  cerrarModalResultadoPrestaciones() {
    this.mostrarModalResultadoPrestaciones = false;
    this.resumenResultadoPrestaciones = null;
    this.cdr.markForCheck();
  }
  abrirModalRefrescoCambios() {
    this.mostrarModalRefrescoCambios = true;
    this.errorRefrescoCambios = "";
    this.cdr.markForCheck();
  }
  cerrarModalRefrescoCambios() {
    if (this.simulandoRefrescoCambios || this.aplicandoRefrescoCambios)
      return;
    this.mostrarModalRefrescoCambios = false;
    this.errorRefrescoCambios = "";
    this.cdr.markForCheck();
  }
  simularRefrescoCambios() {
    if (this.simulandoRefrescoCambios || this.aplicandoRefrescoCambios)
      return;
    const mes = this.alcanceRefrescoModo === "MES" ? this.mesRefrescoSeleccionado : null;
    this.simulandoRefrescoCambios = true;
    this.errorRefrescoCambios = "";
    this.datosSimulacionRefresco = null;
    this.cdr.markForCheck();
    this.adminService.refrescarCambiosPrestaciones(this.anioSeleccionado, true, mes).subscribe({
      next: (res) => {
        this.simulandoRefrescoCambios = false;
        this.datosSimulacionRefresco = res;
        if (!res?.exito) {
          this.errorRefrescoCambios = res?.mensaje || "No se pudo completar la simulaci\xF3n contra Gesti\xF3n.";
        }
        this.inicializarFiltrosSimulacion(res?.detalles || []);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.simulandoRefrescoCambios = false;
        this.errorRefrescoCambios = err?.error?.message || "Error al consultar Gesti\xF3n para simular cambios.";
        this.cdr.markForCheck();
      }
    });
  }
  confirmarRefrescoCambios() {
    if (this.aplicandoRefrescoCambios || this.simulandoRefrescoCambios)
      return;
    const mes = this.alcanceRefrescoModo === "MES" ? this.mesRefrescoSeleccionado : null;
    this.aplicandoRefrescoCambios = true;
    this.refrescandoCambiosPrestaciones = true;
    this.errorRefrescoCambios = "";
    this.cdr.markForCheck();
    this.adminService.refrescarCambiosPrestaciones(this.anioSeleccionado, false, mes).subscribe({
      next: (res) => {
        this.aplicandoRefrescoCambios = false;
        this.refrescandoCambiosPrestaciones = false;
        this.resumenRefrescoAnual = res;
        if (!res?.exito) {
          this.errorRefrescoCambios = res?.mensaje || "No se pudieron aplicar las actualizaciones desde Gesti\xF3n.";
          this.cdr.markForCheck();
          return;
        }
        this.mostrarModalRefrescoCambios = false;
        this.datosSimulacionRefresco = null;
        this.mensajeExitoExportacion = res?.mensaje || "Actualizaci\xF3n de cambios completada.";
        setTimeout(() => {
          this.mensajeExitoExportacion = "";
          this.cdr.markForCheck();
        }, 1e4);
        this.cargarEstadoPrestaciones();
        if (res?.idModificacion) {
          this.abrirHistorialModificaciones(res.idModificacion);
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.aplicandoRefrescoCambios = false;
        this.refrescandoCambiosPrestaciones = false;
        this.errorRefrescoCambios = err?.error?.message || "Error al aplicar cambios desde Gesti\xF3n.";
        this.cdr.markForCheck();
      }
    });
  }
  inicializarFiltrosSimulacion(detalles) {
    this.filtroEstadoRefresco = "TODOS";
    this.filtroPrestacionRefresco = "";
    this.filtroPacienteRefresco = "";
    this.ordenColumnaRefresco = "";
    this.ordenDireccionRefresco = "asc";
    const conteos = /* @__PURE__ */ new Map();
    for (const d of detalles) {
      const tipo = (d.tipoModificacion || "").toUpperCase();
      if (!tipo)
        continue;
      conteos.set(tipo, (conteos.get(tipo) || 0) + 1);
    }
    const ordenPreferido = [
      "COSEGURO",
      "CODIGO",
      "DESCRIPCION",
      "CANTIDAD",
      "ESPECIALISTA",
      "AYUDANTES",
      "ANESTESISTA",
      "GASTOS",
      "IVA",
      "TOTAL_NETO",
      "TOTAL"
    ];
    const tiposOrdenados = Array.from(conteos.keys()).sort((a, b) => {
      const ia = ordenPreferido.indexOf(a);
      const ib = ordenPreferido.indexOf(b);
      if (ia !== -1 && ib !== -1)
        return ia - ib;
      if (ia !== -1)
        return -1;
      if (ib !== -1)
        return 1;
      return a.localeCompare(b);
    });
    this.camposDetectadosRefresco = tiposOrdenados.map((tipo) => ({
      tipo,
      label: this.etiquetaCampoModificacion(tipo),
      count: conteos.get(tipo) || 0
    }));
    this.camposSeleccionadosRefresco = new Set(tiposOrdenados);
  }
  etiquetaCampoModificacion(tipo) {
    switch ((tipo || "").toUpperCase()) {
      case "CODIGO":
        return "C\xF3digo";
      case "DESCRIPCION":
        return "Descripci\xF3n";
      case "CANTIDAD":
        return "Cantidad";
      case "COSEGURO":
        return "Coseguro";
      case "ESPECIALISTA":
        return "Especialista";
      case "AYUDANTES":
        return "Ayudantes";
      case "ANESTESISTA":
        return "Anestesista";
      case "GASTOS":
        return "Gastos";
      case "IVA":
        return "IVA";
      case "TOTAL_NETO":
        return "Total Neto";
      case "TOTAL":
        return "Total";
      default:
        return tipo;
    }
  }
  toggleCampoRefresco(tipo) {
    const t = (tipo || "").toUpperCase();
    if (this.camposSeleccionadosRefresco.has(t)) {
      this.camposSeleccionadosRefresco.delete(t);
    } else {
      this.camposSeleccionadosRefresco.add(t);
    }
    this.cdr.markForCheck();
  }
  seleccionarTodosCamposRefresco(todos) {
    if (todos) {
      this.camposSeleccionadosRefresco = new Set(this.camposDetectadosRefresco.map((c) => c.tipo));
    } else {
      this.camposSeleccionadosRefresco = /* @__PURE__ */ new Set();
    }
    this.cdr.markForCheck();
  }
  limpiarFiltrosRefresco() {
    this.filtroEstadoRefresco = "TODOS";
    this.filtroPrestacionRefresco = "";
    this.filtroPacienteRefresco = "";
    this.camposSeleccionadosRefresco = new Set(this.camposDetectadosRefresco.map((c) => c.tipo));
    this.cdr.markForCheck();
  }
  ordenarTablaRefresco(columna) {
    if (this.ordenColumnaRefresco === columna) {
      this.ordenDireccionRefresco = this.ordenDireccionRefresco === "asc" ? "desc" : "asc";
    } else {
      this.ordenColumnaRefresco = columna;
      this.ordenDireccionRefresco = "asc";
    }
    this.cdr.markForCheck();
  }
  get detallesRefrescoFiltrados() {
    const listaBase = this.datosSimulacionRefresco?.detalles || [];
    if (listaBase.length === 0)
      return [];
    const qPrest = (this.filtroPrestacionRefresco || "").trim().toLowerCase();
    const qPac = (this.filtroPacienteRefresco || "").trim().toLowerCase();
    let filtrada = listaBase.filter((d) => {
      const est = (d.estado || "").toUpperCase();
      if (this.filtroEstadoRefresco === "SIN_NC_ND" && est !== "ACTUALIZABLE" && est !== "APLICADA") {
        return false;
      }
      if (this.filtroEstadoRefresco === "CON_NC_ND" && est !== "ACTUALIZABLE_CON_NC_ND" && est !== "APLICADA_CON_NC_ND") {
        return false;
      }
      const campo = (d.tipoModificacion || "").toUpperCase();
      if (this.camposDetectadosRefresco.length > 0 && !this.camposSeleccionadosRefresco.has(campo)) {
        return false;
      }
      if (qPac) {
        const pac = (d.paciente || "").toLowerCase();
        if (!pac.includes(qPac))
          return false;
      }
      if (qPrest) {
        const cod = (d.codigo || "").toLowerCase();
        const desc = (d.descripcion || "").toLowerCase();
        const idReg = String(d.idregistro ?? "");
        const prev = (d.valorPrevio || "").toLowerCase();
        const nuevo = (d.valorNuevo || "").toLowerCase();
        const matchPrest = cod.includes(qPrest) || desc.includes(qPrest) || idReg.includes(qPrest) || (campo === "CODIGO" || campo === "DESCRIPCION") && (prev.includes(qPrest) || nuevo.includes(qPrest));
        if (!matchPrest)
          return false;
      }
      return true;
    });
    if (this.ordenColumnaRefresco) {
      const col = this.ordenColumnaRefresco;
      const dir = this.ordenDireccionRefresco === "asc" ? 1 : -1;
      filtrada = [...filtrada].sort((a, b) => this.compararDetallesRefresco(a, b, col) * dir);
    }
    return filtrada;
  }
  compararDetallesRefresco(a, b, col) {
    switch (col) {
      case "idregistro":
        return (a.idregistro || 0) - (b.idregistro || 0);
      case "valorPrevio":
      case "valorNuevo": {
        const va = col === "valorPrevio" ? a.valorPrevio || "" : a.valorNuevo || "";
        const vb = col === "valorPrevio" ? b.valorPrevio || "" : b.valorNuevo || "";
        const na = Number(va);
        const nb = Number(vb);
        if (va !== "" && vb !== "" && !isNaN(na) && !isNaN(nb)) {
          return na - nb;
        }
        return va.localeCompare(vb, "es-AR", { numeric: true });
      }
      case "codigo": {
        const pa = `${a.codigo || ""} ${a.descripcion || ""}`.trim();
        const pb = `${b.codigo || ""} ${b.descripcion || ""}`.trim();
        return pa.localeCompare(pb, "es-AR", { numeric: true });
      }
      default: {
        const va = String(a[col] ?? "");
        const vb = String(b[col] ?? "");
        return va.localeCompare(vb, "es-AR", { numeric: true });
      }
    }
  }
  get conteoSinNcNdSimulacion() {
    if (!this.datosSimulacionRefresco)
      return 0;
    const total = this.datosSimulacionRefresco.prestacionesActualizadas || 0;
    const conNc = this.datosSimulacionRefresco.prestacionesConNcNdActualizadas || 0;
    return Math.max(0, total - conNc);
  }
  exportarSimulacionRefrescoExcel() {
    const lista = this.detallesRefrescoFiltrados;
    if (!lista.length || this.exportandoRefrescoExcel)
      return;
    this.exportandoRefrescoExcel = true;
    this.cdr.markForCheck();
    const fechaStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
    const periodo = this.alcanceRefrescoModo === "MES" ? `${String(this.mesRefrescoSeleccionado).padStart(2, "0")}_${this.anioSeleccionado}` : `${this.anioSeleccionado}`;
    const titulo = `Simulaci\xF3n Cambios desde Gesti\xF3n (${periodo.replace("_", "/")})`;
    const filename = `Simulacion_Cambios_Gestion_${periodo}_${fechaStr}.xlsx`;
    this.excelExportService.exportarDetalleModificaciones(lista, titulo, filename).then(() => {
      this.exportandoRefrescoExcel = false;
      this.cdr.markForCheck();
    }).catch(() => {
      this.exportandoRefrescoExcel = false;
      this.cdr.markForCheck();
    });
  }
  abrirHistorialModificaciones(idModInicial = null) {
    this.idModificacionInicialHistorial = idModInicial;
    this.mostrarModalHistorialModificaciones = true;
    this.cdr.markForCheck();
  }
  verModificacionDesdeResultado(idModificacion) {
    this.cerrarModalResultadoPrestaciones();
    this.abrirHistorialModificaciones(idModificacion ?? null);
  }
  cerrarHistorialModificaciones() {
    this.mostrarModalHistorialModificaciones = false;
    this.idModificacionInicialHistorial = null;
    this.cdr.markForCheck();
  }
  ejecutarRefrescoInternadosCero() {
    if (this.refrescandoInternadosCero)
      return;
    this.refrescandoInternadosCero = true;
    this.errorCarga = "";
    this.cdr.markForCheck();
    this.adminService.refrescarImportesInternadosCero(this.anioSeleccionado).subscribe({
      next: (res) => {
        this.refrescandoInternadosCero = false;
        this.mensajeExitoExportacion = res?.mensaje || "Refresco de importes en $0 de Internados completado.";
        setTimeout(() => {
          this.mensajeExitoExportacion = "";
          this.cdr.markForCheck();
        }, 1e4);
        this.cargarEstadoPrestaciones();
        if (res?.idModificacion) {
          this.abrirHistorialModificaciones(res.idModificacion);
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.refrescandoInternadosCero = false;
        this.errorCarga = err?.error?.message || "Error al refrescar importes en $0 de Internados desde Gesti\xF3n.";
        this.cdr.markForCheck();
      }
    });
  }
  // --- EQUIVALENCIAS DE CÓDIGOS DE PRESTACIONES (Opción B) ---
  cargarEstadoEquivalencias() {
    this.cargandoEquivalencias = true;
    this.cdr.markForCheck();
    this.adminService.obtenerEstadoEquivalenciasCodigos().subscribe({
      next: (resp) => {
        this.estadoEquivalencias = resp;
        this.cargandoEquivalencias = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoEquivalencias = false;
        this.cdr.markForCheck();
      }
    });
  }
  sincronizarEquivalenciasDesdeCard() {
    if (this.sincronizandoEquivalencias)
      return;
    this.sincronizandoEquivalencias = true;
    this.errorCarga = "";
    this.cdr.markForCheck();
    this.adminService.sincronizarEquivalenciasCodigos().subscribe({
      next: (res) => {
        this.sincronizandoEquivalencias = false;
        if (res.exito) {
          this.mensajeExitoExportacion = res.mensaje || `Equivalencias sincronizadas: ${res.totalSincronizadasGestion} de Gesti\xF3n (${res.totalManualesPreservadas} manuales preservadas).`;
          setTimeout(() => {
            this.mensajeExitoExportacion = "";
            this.cdr.markForCheck();
          }, 1e4);
          this.cargarEstadoEquivalencias();
        } else {
          this.errorCarga = res.mensaje || "No se pudo sincronizar las equivalencias de c\xF3digos desde Gesti\xF3n.";
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.sincronizandoEquivalencias = false;
        this.errorCarga = err?.error?.message || "Error al sincronizar equivalencias de c\xF3digos desde Gesti\xF3n.";
        this.cdr.markForCheck();
      }
    });
  }
  abrirModalEquivalencias() {
    this.mostrarModalEquivalencias = true;
    this.cdr.markForCheck();
  }
  cerrarModalEquivalencias() {
    this.mostrarModalEquivalencias = false;
    this.cdr.markForCheck();
  }
  abrirModalExtraerDebitos() {
    this.mostrarModalExtraerDebitos = true;
    this.cdr.markForCheck();
  }
  cerrarModalExtraerDebitos() {
    this.mostrarModalExtraerDebitos = false;
    this.cdr.markForCheck();
  }
  onExportacionDebitosExitosa(mensaje) {
    this.mensajeExitoExportacion = mensaje;
    this.cdr.markForCheck();
    setTimeout(() => {
      this.mensajeExitoExportacion = "";
      this.cdr.markForCheck();
    }, 8e3);
  }
  exportandoPrestaciones = false;
  mensajeExitoExportacionPrestaciones = "";
  exportarPrestacionesExcel() {
    if (this.exportandoPrestaciones)
      return;
    const lista = this.prestacionesFiltradas;
    if (!lista || lista.length === 0)
      return;
    this.exportandoPrestaciones = true;
    this.cdr.markForCheck();
    try {
      const fechaStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
      const tipo = this.filtroTipoPrevPrestaciones || "TODOS";
      const sufijoReimp = this.soloReimputacionesPrev ? "_Reimputaciones" : "";
      const filename = `Prestaciones_A_Importar_${tipo}${sufijoReimp}_${this.anioSeleccionado}_${fechaStr}.xlsx`;
      this.excelExportService.exportarPrestacionesCandidatas(lista, this.anioSeleccionado, filename).then(() => {
        this.exportandoPrestaciones = false;
        this.mensajeExitoExportacionPrestaciones = `Se descarg\xF3 con \xE9xito el archivo Excel con ${lista.length} prestaciones a importar.`;
        setTimeout(() => {
          this.mensajeExitoExportacionPrestaciones = "";
          this.cdr.markForCheck();
        }, 5e3);
        this.cdr.markForCheck();
      }).catch((err) => {
        console.error("Error al exportar prestaciones a Excel:", err);
        this.exportandoPrestaciones = false;
        this.cdr.markForCheck();
      });
    } catch (e) {
      console.error("Error al generar Excel de prestaciones:", e);
      this.exportandoPrestaciones = false;
      this.cdr.markForCheck();
    }
  }
  exportarPrestacionesDesdeCard() {
    if (this.exportandoPrestaciones)
      return;
    this.exportandoPrestaciones = true;
    this.cdr.markForCheck();
    if (this.datosPrevPrestaciones?.prestaciones && this.datosPrevPrestaciones.prestaciones.length > 0) {
      const fechaStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
      const filename = `Prestaciones_A_Importar_${this.anioSeleccionado}_${fechaStr}.xlsx`;
      this.excelExportService.exportarPrestacionesCandidatas(this.datosPrevPrestaciones.prestaciones, this.anioSeleccionado, filename).then(() => {
        this.exportandoPrestaciones = false;
        this.cdr.markForCheck();
      }).catch(() => {
        this.exportandoPrestaciones = false;
        this.cdr.markForCheck();
      });
    } else {
      this.adminService.previsualizarPrestaciones(this.anioSeleccionado, 500, "TODOS").subscribe({
        next: (data) => {
          const lista = data?.prestaciones || [];
          if (lista.length === 0) {
            this.exportandoPrestaciones = false;
            this.cdr.markForCheck();
            return;
          }
          const fechaStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, "");
          const filename = `Prestaciones_A_Importar_${this.anioSeleccionado}_${fechaStr}.xlsx`;
          this.excelExportService.exportarPrestacionesCandidatas(lista, this.anioSeleccionado, filename).then(() => {
            this.exportandoPrestaciones = false;
            this.cdr.markForCheck();
          }).catch(() => {
            this.exportandoPrestaciones = false;
            this.cdr.markForCheck();
          });
        },
        error: () => {
          this.exportandoPrestaciones = false;
          this.cdr.markForCheck();
        }
      });
    }
  }
  get prestacionesFiltradas() {
    if (!this.datosPrevPrestaciones?.prestaciones)
      return [];
    let lista = this.datosPrevPrestaciones.prestaciones;
    if (this.filtroTipoPrevPrestaciones !== "TODOS") {
      lista = lista.filter((p) => p.tiporegistro === this.filtroTipoPrevPrestaciones);
    }
    if (this.soloReimputacionesPrev) {
      lista = lista.filter((p) => !!p.esReimputacionOtraFactura);
    }
    if (this.filtroTextoPrevPrestaciones && this.filtroTextoPrevPrestaciones.trim() !== "") {
      const q = this.filtroTextoPrevPrestaciones.trim().toLowerCase();
      lista = lista.filter((p) => p.codigo && p.codigo.toLowerCase().includes(q) || p.descripcion && p.descripcion.toLowerCase().includes(q) || p.paciente && p.paciente.toLowerCase().includes(q) || p.medico && p.medico.toLowerCase().includes(q) || p.facturaComprobante && p.facturaComprobante.toLowerCase().includes(q) || p.codigoCobertura && p.codigoCobertura.toLowerCase().includes(q));
    }
    return lista;
  }
  static \u0275fac = function AdminHomeComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AdminHomeComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AdminHomeComponent, selectors: [["app-admin-home"]], decls: 500, vars: 187, consts: [[1, "admin-dashboard-container"], ["width", "0", "height", "0", "aria-hidden", "true", "focusable", "false", 1, "ac-sprite"], ["id", "ac-i-refresh", "viewBox", "0 0 24 24"], ["d", "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"], ["d", "M21 3v5h-5"], ["d", "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"], ["d", "M8 16H3v5"], ["id", "ac-i-check-circle", "viewBox", "0 0 24 24"], ["cx", "12", "cy", "12", "r", "10"], ["d", "m9 12 2 2 4-4"], ["id", "ac-i-alert-circle", "viewBox", "0 0 24 24"], ["x1", "12", "x2", "12", "y1", "8", "y2", "12"], ["x1", "12", "x2", "12.01", "y1", "16", "y2", "16"], ["id", "ac-i-alert-triangle", "viewBox", "0 0 24 24"], ["d", "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"], ["d", "M12 9v4"], ["d", "M12 17h.01"], ["id", "ac-i-info", "viewBox", "0 0 24 24"], ["d", "M12 16v-4"], ["d", "M12 8h.01"], ["id", "ac-i-eye", "viewBox", "0 0 24 24"], ["d", "M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"], ["cx", "12", "cy", "12", "r", "3"], ["id", "ac-i-download", "viewBox", "0 0 24 24"], ["d", "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"], ["points", "7 10 12 15 17 10"], ["x1", "12", "x2", "12", "y1", "15", "y2", "3"], ["id", "ac-i-link", "viewBox", "0 0 24 24"], ["d", "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"], ["d", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"], ["id", "ac-i-clipboard", "viewBox", "0 0 24 24"], ["width", "8", "height", "4", "x", "8", "y", "2", "rx", "1"], ["d", "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"], ["d", "M12 11h4"], ["d", "M12 16h4"], ["d", "M8 11h.01"], ["d", "M8 16h.01"], ["id", "ac-i-sheet", "viewBox", "0 0 24 24"], ["d", "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"], ["d", "M14 2v4a2 2 0 0 0 2 2h4"], ["d", "M8 13h2"], ["d", "M14 13h2"], ["d", "M8 17h2"], ["d", "M14 17h2"], ["id", "ac-i-list", "viewBox", "0 0 24 24"], ["x1", "8", "x2", "21", "y1", "6", "y2", "6"], ["x1", "8", "x2", "21", "y1", "12", "y2", "12"], ["x1", "8", "x2", "21", "y1", "18", "y2", "18"], ["x1", "3", "x2", "3.01", "y1", "6", "y2", "6"], ["x1", "3", "x2", "3.01", "y1", "12", "y2", "12"], ["x1", "3", "x2", "3.01", "y1", "18", "y2", "18"], ["id", "ac-i-search", "viewBox", "0 0 24 24"], ["cx", "11", "cy", "11", "r", "8"], ["d", "m21 21-4.3-4.3"], ["id", "ac-i-chart", "viewBox", "0 0 24 24"], ["x1", "12", "x2", "12", "y1", "20", "y2", "10"], ["x1", "18", "x2", "18", "y1", "20", "y2", "4"], ["x1", "6", "x2", "6", "y1", "20", "y2", "16"], ["id", "ac-i-arrow-right", "viewBox", "0 0 24 24"], ["d", "M5 12h14"], ["d", "m12 5 7 7-7 7"], ["id", "ac-i-calendar", "viewBox", "0 0 24 24"], ["d", "M8 2v4"], ["d", "M16 2v4"], ["width", "18", "height", "18", "x", "3", "y", "4", "rx", "2"], ["d", "M3 10h18"], ["id", "ac-i-building", "viewBox", "0 0 24 24"], ["width", "16", "height", "20", "x", "4", "y", "2", "rx", "2"], ["d", "M9 22v-4h6v4"], ["d", "M8 6h.01"], ["d", "M12 6h.01"], ["d", "M16 6h.01"], ["d", "M8 10h.01"], ["d", "M12 10h.01"], ["d", "M16 10h.01"], ["id", "ac-i-activity", "viewBox", "0 0 24 24"], ["d", "M22 12h-4l-3 9L9 3l-3 9H2"], ["id", "ac-i-check", "viewBox", "0 0 24 24"], ["d", "M20 6 9 17l-5-5"], ["id", "ac-i-x", "viewBox", "0 0 24 24"], ["d", "M18 6 6 18"], ["d", "m6 6 12 12"], ["id", "ac-i-link2", "viewBox", "0 0 24 24"], ["d", "M9 17H7A5 5 0 0 1 7 7h2"], ["d", "M15 7h2a5 5 0 1 1 0 10h-2"], ["x1", "8", "x2", "16", "y1", "12", "y2", "12"], ["id", "ac-i-stethoscope", "viewBox", "0 0 24 24"], ["d", "M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"], ["d", "M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"], ["cx", "20", "cy", "10", "r", "2"], ["id", "ac-i-bed", "viewBox", "0 0 24 24"], ["d", "M2 4v16"], ["d", "M2 8h18a2 2 0 0 1 2 2v10"], ["d", "M2 17h20"], ["d", "M6 8v9"], ["id", "ac-i-repeat", "viewBox", "0 0 24 24"], ["d", "m17 2 4 4-4 4"], ["d", "M3 11v-1a4 4 0 0 1 4-4h14"], ["d", "m7 22-4-4 4-4"], ["d", "M21 13v1a4 4 0 0 1-4 4H3"], [1, "ac-header"], [1, "ac-header-left"], [1, "ac-eyebrow"], [1, "ac-h1"], [1, "ac-lead"], [1, "ac-header-controls"], [1, "ac-year-control"], ["for", "select-anio"], ["id", "select-anio", 1, "ac-select", 3, "ngModelChange", "change", "ngModel", "disabled"], [3, "value", 4, "ngFor", "ngForOf"], ["type", "button", "title", "Recargar m\xE9tricas y estado", 1, "ac-btn", "ac-btn-surface", 3, "click", "disabled"], [1, "ac-ico"], ["href", "#ac-i-refresh"], ["class", "ac-banner ac-banner-error", 4, "ngIf"], ["class", "ac-banner ac-banner-success", 4, "ngIf"], [1, "ac-stack"], [1, "ac-grid-2"], [1, "ac-card", "card-health"], [1, "ac-card-head"], [1, "ac-card-title"], [1, "ac-card-sub", "ac-mono"], [1, "ac-badge"], [1, "ac-dot"], [1, "ac-health-msg"], ["class", "ac-ico", 4, "ngIf"], [1, "ac-specs"], [1, "ac-spec"], [1, "ac-spec-label"], [1, "ac-spec-value", "ac-mono", "ac-num"], [1, "ac-card", "card-integrity"], [1, "ac-card-sub"], [1, "ac-grid-3"], [1, "ac-kpi"], [1, "ac-kpi-label"], [1, "ac-kpi-value", "ac-num"], [1, "ac-kpi-hint"], ["type", "button", "title", "Descargar lista completa en archivo Excel (.xlsx)", 1, "ac-btn", "ac-btn-compact", "ac-btn-block", 3, "click", "disabled"], [4, "ngIf"], [1, "ac-card", "card-sync"], ["class", "ac-num", 4, "ngIf"], [1, "ac-grid-kpi-3"], ["class", "ac-kpi-value ac-kpi-value-sm ac-num", 4, "ngIf"], ["class", "ac-kpi-value ac-kpi-value-sm ac-text-muted", 4, "ngIf"], ["class", "ac-kpi-hint ac-num", 4, "ngIf"], ["class", "ac-progress", 4, "ngIf"], [1, "ac-actions"], ["type", "button", 1, "ac-btn", "ac-btn-primary", 3, "click", "disabled"], ["href", "#ac-i-eye"], [1, "ac-num"], ["type", "button", 1, "ac-btn", "ac-btn-secondary", 3, "click", "disabled"], ["class", "ac-ico ac-spin", 4, "ngIf"], [1, "ac-note"], ["href", "#ac-i-info"], [1, "ac-card", "card-prestaciones"], [1, "ac-grid-kpi-4"], [1, "ac-kpi-hint", "ac-num"], [1, "ac-kpi-value", "ac-num", "ac-text-amber"], [1, "ac-actions-stack"], ["type", "button", "title", "Sincronizar delta de prestaciones m\xE9dicas desde Gesti\xF3n hacia amb_liquidado", 1, "ac-btn", "ac-btn-secondary", 3, "click", "disabled"], [1, "ac-actions", "ac-actions-tight"], ["type", "button", "title", "Buscar comprobantes en cabecera para vincular aquellas prestaciones de amb_liquidado que no tengan idcabecera asignado. Las internaciones en curso se vincular\xE1n autom\xE1ticamente cuando Gesti\xF3n emita sus facturas.", 1, "ac-btn", "ac-btn-tech", 3, "click", "disabled"], ["type", "button", "title", "Simula y actualiza prestaciones del a\xF1o o mes seleccionado desde Gesti\xF3n (c\xF3digo, descripci\xF3n, coseguro e importes), preservando lo cargado en NC/ND.", 1, "ac-btn", "ac-btn-tech", 3, "click", "disabled"], ["type", "button", "title", "Actualiza \xFAnicamente los campos monetarios de prestaciones de Internados que quedaron en $0,00 manteniendo los c\xF3digos internos de la cl\xEDnica y excluyendo filas con NC/ND.", 1, "ac-btn", "ac-btn-caution", 3, "click", "disabled"], ["type", "button", "title", "Consultar historial de actualizaciones desde Gesti\xF3n y alertas bloqueadas por NC/ND", 1, "ac-btn", "ac-btn-tech", 3, "click"], ["href", "#ac-i-clipboard"], ["class", "ac-pill-count ac-num", 4, "ngIf"], ["type", "button", "title", "Descargar lista de prestaciones pendientes a importar en archivo Excel (.xlsx)", 1, "ac-btn", "ac-btn-tech", 3, "click", "disabled"], [1, "ac-grid-2", "ac-grid-2-start"], [1, "ac-card", "card-equivalencias"], [1, "ac-grid-kpi-2"], [1, "ac-kpi-value", "ac-num", "ac-text-emerald"], ["href", "#ac-i-list"], ["type", "button", "title", "Sincronizar relaciones de convenios desde Gesti\xF3n (nom_conv_relaciones) sin alterar reglas manuales", 1, "ac-btn", "ac-btn-secondary", 3, "click", "disabled"], [1, "ac-col"], [1, "ac-card", "card-reportes-debitos"], [1, "ac-badge", "ac-badge-neutral"], [1, "ac-pills"], [1, "ac-pill"], ["href", "#ac-i-calendar"], ["href", "#ac-i-building"], ["href", "#ac-i-activity"], ["href", "#ac-i-check"], ["type", "button", "id", "btn-abrir-extraer-debitos", 1, "ac-btn", "ac-btn-emerald", 3, "click"], ["href", "#ac-i-download"], [1, "ac-card", "card-shortcuts"], [1, "ac-shortcuts"], ["type", "button", 1, "ac-shortcut", 3, "click"], [1, "ac-ico", "ac-ico-lg", "ac-shortcut-lead"], ["href", "#ac-i-search"], [1, "ac-shortcut-text"], [1, "ac-ico", "ac-shortcut-arrow"], ["href", "#ac-i-arrow-right"], ["href", "#ac-i-chart"], ["class", "modal-backdrop modal-preview-backdrop ac-m-backdrop", 3, "click", 4, "ngIf"], ["class", "modal-backdrop", 3, "click", 4, "ngIf"], ["class", "modal-backdrop modal-preview-backdrop", 3, "click", 4, "ngIf"], [3, "cerrar", "visible", "idModificacionInicial"], [3, "cerrar", "actualizado", "visible"], [3, "cerrar", "exportacionExitosa", "visible"], [3, "value"], [1, "ac-banner", "ac-banner-error"], ["href", "#ac-i-alert-triangle"], [1, "ac-banner-text"], [1, "ac-banner-btn", 3, "click"], [1, "ac-banner", "ac-banner-success"], ["href", "#ac-i-check-circle"], ["href", "#ac-i-alert-circle"], [1, "ac-ico", "ac-spin"], [1, "ac-kpi-value", "ac-kpi-value-sm", "ac-num"], [1, "ac-kpi-value", "ac-kpi-value-sm", "ac-text-muted"], [1, "ac-progress"], [1, "ac-progress-track"], [1, "ac-progress-bar"], [1, "ac-progress-caption"], ["class", "ac-progress-caption", 4, "ngIf"], ["href", "#ac-i-link"], [1, "ac-pill-count", "ac-num"], ["href", "#ac-i-sheet"], [1, "modal-backdrop", "modal-preview-backdrop", "ac-m-backdrop", 3, "click"], [1, "ac-m-dialog", 3, "click"], [1, "ac-m-header"], [1, "ac-m-title-group"], ["aria-hidden", "true", 1, "ac-m-icon-box"], [1, "ac-ico", "ac-ico-lg"], [1, "ac-m-title"], [1, "ac-m-subtitle", "ac-num"], ["type", "button", "aria-label", "Cerrar", "title", "Cerrar", 1, "ac-m-close", 3, "click"], ["href", "#ac-i-x"], ["class", "ac-m-loading", 4, "ngIf"], ["class", "ac-m-body", 4, "ngIf"], [1, "ac-m-footer"], ["type", "button", "title", "Descargar todos los comprobantes candidatos a importar en archivo Excel (.xlsx)", 1, "ac-btn", "ac-m-btn-export", 3, "click", "disabled"], [1, "ac-m-footer-right"], ["type", "button", 1, "ac-btn", "ac-m-btn-cancel", 3, "click"], ["type", "button", 1, "ac-btn", "ac-btn-primary", "ac-m-btn-confirm", 3, "click", "disabled"], [1, "ac-m-loading"], [1, "ac-m-spinner"], [1, "ac-m-loading-text"], [1, "ac-m-loading-sub"], [1, "ac-m-body"], [1, "ac-m-summary"], [1, "ac-m-total"], [1, "ac-m-total-label"], [1, "ac-m-total-value", "ac-num"], [1, "ac-m-chips"], ["type", "button", 1, "ac-m-chip", "ac-num", 3, "click"], ["type", "button", "class", "ac-m-chip ac-num", 3, "ac-m-chip-active", "chip-fc", "chip-nc", "chip-rc", "chip-nd", "click", 4, "ngFor", "ngForOf"], [1, "ac-m-totals"], [1, "ac-m-tot-item"], [1, "ac-m-tot-lbl"], [1, "ac-m-tot-val", "ac-text-sky", "ac-num"], [1, "ac-m-tot-val", "ac-text-emerald", "ac-num"], [1, "ac-m-search-row"], [1, "ac-m-search-wrap"], [1, "ac-ico", "ac-m-search-ico"], ["type", "text", "placeholder", "Filtrar por comprobante, cobertura, o documento asociado...", 1, "ac-m-search-input", 3, "ngModelChange", "ngModel"], ["type", "button", "class", "ac-m-search-clear", "aria-label", "Limpiar b\xFAsqueda", 3, "click", 4, "ngIf"], [1, "ac-m-count", "ac-num"], ["class", "ac-text-muted", 4, "ngIf"], [1, "ac-m-table-wrap"], ["class", "ac-m-table-overlay", 4, "ngIf"], [1, "ac-m-table", "ac-m-table-comp"], [1, "col-comp-tipo"], [1, "col-comp-num"], [1, "col-comp-fecha"], [1, "col-comp-per"], [1, "col-comp-cob"], [1, "col-comp-monto", "text-right"], [1, "col-comp-asoc"], [1, "col-comp-grp"], [4, "ngFor", "ngForOf"], ["type", "button", "aria-label", "Limpiar b\xFAsqueda", 1, "ac-m-search-clear", 3, "click"], [1, "ac-ico", "ac-ico-sm"], [1, "ac-text-muted"], [1, "ac-m-table-overlay"], [1, "ac-m-mini-spinner"], [1, "ac-tbadge"], [1, "ac-mono", "ac-cell-strong", "ac-nowrap"], [1, "ac-cell-dim", "ac-num", "ac-nowrap"], [1, "ac-cob-cell"], [1, "ac-cob-name", 3, "title"], ["class", "ac-cob-code ac-mono", 4, "ngIf"], [1, "text-right", "ac-cell-amount", "ac-num", "ac-nowrap"], ["class", "ac-asoc-pill ac-mono", 4, "ngIf"], [1, "ac-nowrap"], ["class", "ac-mono ac-text-muted ac-cell-xs", 4, "ngIf"], [1, "ac-cob-code", "ac-mono"], [1, "ac-asoc-pill", "ac-mono"], [1, "ac-ico", "ac-ico-xs"], ["href", "#ac-i-link2"], [1, "ac-mono", "ac-text-muted", "ac-cell-xs"], ["colspan", "9", 1, "ac-m-empty"], [1, "modal-backdrop", 3, "click"], [1, "modal-dialog", 3, "click"], [1, "modal-header"], [1, "modal-title-group"], [1, "modal-icon"], [1, "modal-title"], [1, "modal-subtitle"], ["type", "button", 1, "btn-close-modal", 3, "click"], [1, "modal-body"], [1, "modal-message"], ["class", "results-summary-grid", 4, "ngIf"], [1, "modal-footer"], ["type", "button", 1, "btn-modal-primary", 3, "click"], [1, "results-summary-grid"], [1, "summary-item"], [1, "summary-label"], [1, "summary-value"], [1, "summary-item", "item-highlight-success"], [1, "summary-item", "item-highlight-info"], ["class", "summary-item item-highlight-success", 4, "ngIf"], ["type", "button", "title", "Descargar las prestaciones candidatas a importar en archivo Excel (.xlsx)", 1, "ac-btn", "ac-m-btn-export", 3, "click", "disabled"], ["href", "#ac-i-stethoscope"], ["href", "#ac-i-bed"], ["type", "button", "class", "ac-m-chip ac-num", "title", "Filtrar solo prestaciones cuyo idregistro ya existe en otra factura anterior (combinable con Ambulatorios o Internados)", 3, "ac-m-chip-active", "click", 4, "ngIf"], ["type", "text", "placeholder", "Buscar en la muestra por c\xF3digo, pr\xE1ctica, paciente, m\xE9dico, factura o cobertura...", 1, "ac-m-search-input", 3, "ngModelChange", "ngModel"], [1, "ac-m-table", "ac-m-table-prest"], [1, "col-prest-tipo"], [1, "col-prest-fecha"], [1, "col-prest-pac"], [1, "col-prest-cod"], [1, "col-prest-med"], [1, "col-prest-fac"], [1, "col-prest-vinc"], [1, "col-prest-monto", "text-right"], ["type", "button", "title", "Filtrar solo prestaciones cuyo idregistro ya existe en otra factura anterior (combinable con Ambulatorios o Internados)", 1, "ac-m-chip", "ac-num", 3, "click"], ["href", "#ac-i-repeat"], [1, "ac-prest-badges"], [1, "ac-tbadge", "ac-tbadge-upper", "ac-nowrap"], ["class", "ac-tbadge ac-tbadge-amber ac-tbadge-inline ac-nowrap", "title", "Este idregistro ya exist\xEDa en otra factura y fue reimputado a esta factura en Gesti\xF3n", 4, "ngIf"], [1, "ac-cell-stack"], [1, "ac-cell-strong", "ac-truncate", 3, "title"], ["class", "ac-cell-sub ac-mono", 4, "ngIf"], [1, "ac-mono", "ac-text-sky", "ac-cell-code"], [1, "ac-cell-desc", "ac-line-clamp-1", 3, "title"], [1, "ac-cell-med", "ac-truncate", 3, "title"], [1, "col-prest-fac", "ac-nowrap"], ["class", "ac-mono ac-cell-fac", 4, "ngIf"], ["class", "ac-text-muted ac-cell-xs", 4, "ngIf"], [1, "col-prest-vinc", "ac-nowrap"], [1, "ac-vinc-badge", "ac-nowrap"], ["class", "ac-ico ac-ico-xs", 4, "ngIf"], [1, "text-right", "ac-cell-amount", "ac-cell-strong", "ac-num", "ac-nowrap"], ["title", "Este idregistro ya exist\xEDa en otra factura y fue reimputado a esta factura en Gesti\xF3n", 1, "ac-tbadge", "ac-tbadge-amber", "ac-tbadge-inline", "ac-nowrap"], [1, "ac-ico", "ac-ico-2xs"], [1, "ac-cell-sub", "ac-mono"], [1, "ac-mono", "ac-cell-fac"], [1, "ac-text-muted", "ac-cell-xs"], ["type", "button", "class", "btn-modal-cancel", 3, "click", 4, "ngIf"], ["class", "summary-item item-highlight-warning", 4, "ngIf"], ["class", "summary-item item-highlight-info", 4, "ngIf"], [1, "summary-item", "item-highlight-warning"], ["type", "button", 1, "btn-modal-cancel", 3, "click"], [1, "modal-backdrop", "modal-preview-backdrop", 3, "click"], [1, "modal-dialog", "modal-dialog-xl", "modal-refresco-anual", 3, "click"], [1, "modal-header", "header-preview", "header-refresco-cambios"], ["type", "button", 1, "btn-close-modal", 3, "click", "disabled"], [1, "modal-body", "modal-preview-body"], [1, "refresco-scope-bar"], [1, "scope-options-group"], [1, "scope-radio-chip"], ["type", "radio", "name", "alcanceRefresco", "value", "ANIO", 3, "ngModelChange", "ngModel", "disabled"], ["type", "radio", "name", "alcanceRefresco", "value", "MES", 3, "ngModelChange", "ngModel", "disabled"], ["class", "scope-month-select", 3, "ngModel", "disabled", "ngModelChange", 4, "ngIf"], ["type", "button", 1, "btn-preview-action", "btn-simular-refresco", 3, "click", "disabled"], [1, "btn-icon"], [1, "refresco-info-note"], ["class", "refresco-error-banner", 4, "ngIf"], ["class", "refresco-initial-state", 4, "ngIf"], ["class", "modal-preview-loading", 4, "ngIf"], [1, "modal-footer", "footer-preview-flex"], ["type", "button", 1, "btn-modal-cancel", 3, "click", "disabled"], [1, "footer-actions-right"], ["type", "button", "class", "btn-modal-export-excel", 3, "disabled", "click", 4, "ngIf"], ["type", "button", "class", "btn-modal-confirm-import", 3, "disabled", "click", 4, "ngIf"], [1, "scope-month-select", 3, "ngModelChange", "ngModel", "disabled"], [3, "ngValue", 4, "ngFor", "ngForOf"], [3, "ngValue"], [1, "refresco-error-banner"], [1, "refresco-initial-state"], [1, "initial-icon"], [1, "initial-title"], [1, "initial-sub"], [1, "modal-preview-loading"], [1, "preview-spinner"], [1, "loading-preview-text"], [1, "loading-preview-sub"], [1, "refresco-kpis-grid"], [1, "refresco-kpi-card"], [1, "kpi-lbl"], [1, "kpi-val"], [1, "kpi-hint"], [1, "refresco-kpi-card", "kpi-ok"], [1, "refresco-kpi-card", "kpi-nc"], [1, "kpi-val", "kpi-val-mono"], ["class", "refresco-truncado-banner", 4, "ngIf"], ["class", "refresco-filters-panel", 4, "ngIf"], ["class", "preview-table-container refresco-sim-table-wrap", 4, "ngIf"], ["class", "refresco-sin-cambios-ok", 4, "ngIf"], [1, "refresco-truncado-banner"], [1, "refresco-filters-panel"], [1, "refresco-filters-top-row"], [1, "summary-chips-types"], ["type", "button", 1, "type-chip", 3, "click"], ["type", "button", 1, "type-chip", "chip-rc", 3, "click"], ["type", "button", 1, "type-chip", "chip-nd", 3, "click"], [1, "refresco-inputs-row"], [1, "refresco-filter-input-box"], [1, "filter-mini-icon"], ["type", "text", "placeholder", "Filtrar por prestaci\xF3n (c\xF3digo, descripci\xF3n o ID reg.)...", 1, "input-refresco-filter", 3, "ngModelChange", "ngModel"], ["type", "button", "class", "btn-clear-mini", 3, "click", 4, "ngIf"], ["type", "text", "placeholder", "Filtrar por paciente...", 1, "input-refresco-filter", 3, "ngModelChange", "ngModel"], ["type", "button", 1, "btn-refresco-clear-all", 3, "click"], ["class", "refresco-campos-checkboxes", 4, "ngIf"], ["type", "button", 1, "btn-clear-mini", 3, "click"], [1, "refresco-campos-checkboxes"], [1, "campos-cb-header"], [1, "campos-cb-title"], ["type", "button", 1, "btn-link-cb", 3, "click"], [1, "cb-sep"], [1, "campos-cb-count"], [1, "campos-cb-list"], ["class", "campo-checkbox-pill", 3, "checked", 4, "ngFor", "ngForOf"], [1, "campo-checkbox-pill"], ["type", "checkbox", 3, "change", "checked"], [1, "cb-badge"], [1, "preview-table-container", "refresco-sim-table-wrap"], [1, "preview-table", "refresco-sim-table"], [1, "sortable-col", 3, "click"], [1, "sort-indicator"], [3, "row-con-nc", 4, "ngFor", "ngForOf"], [1, "badge-estado-sim"], [1, "font-mono"], [1, "td-paciente-clip", 3, "title"], [1, "td-prest-clip", 3, "title"], ["class", "codigo-mono", 4, "ngIf"], [1, "desc-prest-mini"], [1, "campo-chip"], [1, "val-previo-sim"], [1, "val-nuevo-sim"], [1, "codigo-mono"], ["colspan", "9", 1, "td-empty"], [1, "refresco-sin-cambios-ok"], ["type", "button", 1, "btn-modal-export-excel", 3, "click", "disabled"], ["type", "button", 1, "btn-modal-confirm-import", 3, "click", "disabled"]], template: function AdminHomeComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "div", 0);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(1, "svg", 1)(2, "defs")(3, "symbol", 2);
      \u0275\u0275element(4, "path", 3)(5, "path", 4)(6, "path", 5)(7, "path", 6);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(8, "symbol", 7);
      \u0275\u0275element(9, "circle", 8)(10, "path", 9);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(11, "symbol", 10);
      \u0275\u0275element(12, "circle", 8)(13, "line", 11)(14, "line", 12);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(15, "symbol", 13);
      \u0275\u0275element(16, "path", 14)(17, "path", 15)(18, "path", 16);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(19, "symbol", 17);
      \u0275\u0275element(20, "circle", 8)(21, "path", 18)(22, "path", 19);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(23, "symbol", 20);
      \u0275\u0275element(24, "path", 21)(25, "circle", 22);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(26, "symbol", 23);
      \u0275\u0275element(27, "path", 24)(28, "polyline", 25)(29, "line", 26);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(30, "symbol", 27);
      \u0275\u0275element(31, "path", 28)(32, "path", 29);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(33, "symbol", 30);
      \u0275\u0275element(34, "rect", 31)(35, "path", 32)(36, "path", 33)(37, "path", 34)(38, "path", 35)(39, "path", 36);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(40, "symbol", 37);
      \u0275\u0275element(41, "path", 38)(42, "path", 39)(43, "path", 40)(44, "path", 41)(45, "path", 42)(46, "path", 43);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(47, "symbol", 44);
      \u0275\u0275element(48, "line", 45)(49, "line", 46)(50, "line", 47)(51, "line", 48)(52, "line", 49)(53, "line", 50);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(54, "symbol", 51);
      \u0275\u0275element(55, "circle", 52)(56, "path", 53);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(57, "symbol", 54);
      \u0275\u0275element(58, "line", 55)(59, "line", 56)(60, "line", 57);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(61, "symbol", 58);
      \u0275\u0275element(62, "path", 59)(63, "path", 60);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(64, "symbol", 61);
      \u0275\u0275element(65, "path", 62)(66, "path", 63)(67, "rect", 64)(68, "path", 65);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(69, "symbol", 66);
      \u0275\u0275element(70, "rect", 67)(71, "path", 68)(72, "path", 69)(73, "path", 70)(74, "path", 71)(75, "path", 72)(76, "path", 73)(77, "path", 74);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(78, "symbol", 75);
      \u0275\u0275element(79, "path", 76);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(80, "symbol", 77);
      \u0275\u0275element(81, "path", 78);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(82, "symbol", 79);
      \u0275\u0275element(83, "path", 80)(84, "path", 81);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(85, "symbol", 82);
      \u0275\u0275element(86, "path", 83)(87, "path", 84)(88, "line", 85);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(89, "symbol", 86);
      \u0275\u0275element(90, "path", 87)(91, "path", 88)(92, "circle", 89);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(93, "symbol", 90);
      \u0275\u0275element(94, "path", 91)(95, "path", 92)(96, "path", 93)(97, "path", 94);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(98, "symbol", 95);
      \u0275\u0275element(99, "path", 96)(100, "path", 97)(101, "path", 98)(102, "path", 99);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(103, "header", 100)(104, "div", 101)(105, "span", 102);
      \u0275\u0275text(106, "Panel de Administraci\xF3n");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(107, "h1", 103);
      \u0275\u0275text(108, "Centro Operativo & Integraci\xF3n");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(109, "p", 104);
      \u0275\u0275text(110, " Gesti\xF3n de sincronizaci\xF3n de cuentas corrientes externas, control de consistencia de documentos y monitoreo de servicios. ");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(111, "div", 105)(112, "div", 106)(113, "label", 107);
      \u0275\u0275text(114, "A\xF1o de Proceso:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(115, "select", 108);
      \u0275\u0275twoWayListener("ngModelChange", function AdminHomeComponent_Template_select_ngModelChange_115_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.anioSeleccionado, $event) || (ctx.anioSeleccionado = $event);
        return $event;
      });
      \u0275\u0275listener("change", function AdminHomeComponent_Template_select_change_115_listener() {
        return ctx.onCambioAnio();
      });
      \u0275\u0275template(116, AdminHomeComponent_option_116_Template, 2, 3, "option", 109);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(117, "button", 110);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_117_listener() {
        return ctx.cargarEstado();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(118, "svg", 111);
      \u0275\u0275element(119, "use", 112);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(120, "span");
      \u0275\u0275text(121);
      \u0275\u0275elementEnd()()()();
      \u0275\u0275template(122, AdminHomeComponent_div_122_Template, 7, 1, "div", 113)(123, AdminHomeComponent_div_123_Template, 5, 1, "div", 114);
      \u0275\u0275elementStart(124, "div", 115)(125, "div", 116)(126, "section", 117)(127, "div", 118)(128, "div")(129, "h3", 119);
      \u0275\u0275text(130, "Salud de Enlace con Gesti\xF3n");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(131, "p", 120);
      \u0275\u0275text(132, "PostgreSQL 172.16.15.41:9090 / gestion");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(133, "span", 121);
      \u0275\u0275element(134, "span", 122);
      \u0275\u0275text(135);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(136, "div", 123);
      \u0275\u0275template(137, AdminHomeComponent__svg_svg_137_Template, 2, 0, "svg", 124)(138, AdminHomeComponent__svg_svg_138_Template, 2, 0, "svg", 124);
      \u0275\u0275elementStart(139, "span");
      \u0275\u0275text(140);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(141, "div", 125)(142, "div", 126)(143, "span", 127);
      \u0275\u0275text(144, "Host:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(145, "span", 128);
      \u0275\u0275text(146, "172.16.15.41");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(147, "div", 126)(148, "span", 127);
      \u0275\u0275text(149, "Puerto:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(150, "span", 128);
      \u0275\u0275text(151, "9090");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(152, "div", 126)(153, "span", 127);
      \u0275\u0275text(154, "Base de datos:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(155, "span", 128);
      \u0275\u0275text(156, "gestion");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(157, "div", 126)(158, "span", 127);
      \u0275\u0275text(159, "Modo:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(160, "span", 128);
      \u0275\u0275text(161, "S\xF3lo Lectura (Read-Only)");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(162, "section", 129)(163, "div", 118)(164, "div")(165, "h3", 119);
      \u0275\u0275text(166, "Comprobantes en D\xE9bitos");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(167, "p", 130);
      \u0275\u0275text(168, "Distribuci\xF3n hist\xF3rica por origen e integridad");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(169, "div", 131)(170, "div", 132)(171, "span", 133);
      \u0275\u0275text(172, "Origen Gesti\xF3n (Auto)");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(173, "span", 134);
      \u0275\u0275text(174);
      \u0275\u0275pipe(175, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(176, "span", 135);
      \u0275\u0275text(177, "Importados autom\xE1ticamente (APP_AUTO_ADMIN / BDD)");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(178, "div", 132)(179, "span", 133);
      \u0275\u0275text(180, "Origen Aplicaci\xF3n (APP)");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(181, "span", 134);
      \u0275\u0275text(182);
      \u0275\u0275pipe(183, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(184, "span", 135);
      \u0275\u0275text(185, "Cargados manualmente en sistema");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(186, "div", 132)(187, "span", 133);
      \u0275\u0275text(188, "NC/RC Sin Asociar");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(189, "span", 134);
      \u0275\u0275text(190);
      \u0275\u0275pipe(191, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(192, "span", 135);
      \u0275\u0275text(193, "Documentos cr\xE9dito sin comprobante padre");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(194, "button", 136);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_194_listener() {
        return ctx.exportarSinAsociar();
      });
      \u0275\u0275template(195, AdminHomeComponent_ng_container_195_Template, 5, 0, "ng-container", 137)(196, AdminHomeComponent_ng_container_196_Template, 5, 0, "ng-container", 137);
      \u0275\u0275elementEnd()()()()();
      \u0275\u0275elementStart(197, "section", 138)(198, "div", 118)(199, "div")(200, "h2", 119);
      \u0275\u0275text(201, "Sincronizaci\xF3n de Cuenta Corriente (cct_comprobantes)");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(202, "p", 130);
      \u0275\u0275text(203, "Extracci\xF3n y migraci\xF3n autom\xE1tica hacia la tabla cabecera de D\xE9bitos.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(204, "div", 121);
      \u0275\u0275element(205, "span", 122);
      \u0275\u0275template(206, AdminHomeComponent_span_206_Template, 2, 0, "span", 139)(207, AdminHomeComponent_span_207_Template, 2, 0, "span", 139)(208, AdminHomeComponent_span_208_Template, 2, 0, "span", 139)(209, AdminHomeComponent_span_209_Template, 2, 1, "span", 139);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(210, "div", 140)(211, "div", 132)(212, "span", 133);
      \u0275\u0275text(213);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(214, "span", 134);
      \u0275\u0275text(215);
      \u0275\u0275pipe(216, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(217, "span", 135);
      \u0275\u0275text(218, "Registros en cct_comprobantes");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(219, "div", 132)(220, "span", 133);
      \u0275\u0275text(221, "Pendientes de Importar");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(222, "span", 134);
      \u0275\u0275text(223);
      \u0275\u0275pipe(224, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(225, "span", 135);
      \u0275\u0275text(226, "No presentes en cabecera");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(227, "div", 132)(228, "span", 133);
      \u0275\u0275text(229, "\xDAltima Sincronizaci\xF3n");
      \u0275\u0275elementEnd();
      \u0275\u0275template(230, AdminHomeComponent_span_230_Template, 3, 4, "span", 141)(231, AdminHomeComponent_span_231_Template, 2, 0, "span", 142)(232, AdminHomeComponent_span_232_Template, 5, 2, "span", 143);
      \u0275\u0275elementEnd()();
      \u0275\u0275template(233, AdminHomeComponent_div_233_Template, 8, 0, "div", 144);
      \u0275\u0275elementStart(234, "div", 145)(235, "button", 146);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_235_listener() {
        return ctx.abrirPrevisualizacion();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(236, "svg", 111);
      \u0275\u0275element(237, "use", 147);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(238, "span", 148);
      \u0275\u0275text(239);
      \u0275\u0275pipe(240, "number");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(241, "button", 149);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_241_listener() {
        return ctx.ejecutarSincronizacion();
      });
      \u0275\u0275template(242, AdminHomeComponent__svg_svg_242_Template, 2, 0, "svg", 124)(243, AdminHomeComponent__svg_svg_243_Template, 2, 0, "svg", 150);
      \u0275\u0275elementStart(244, "span");
      \u0275\u0275text(245);
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(246, "div", 151);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(247, "svg", 111);
      \u0275\u0275element(248, "use", 152);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(249, "span");
      \u0275\u0275text(250, "La sincronizaci\xF3n es ");
      \u0275\u0275elementStart(251, "strong");
      \u0275\u0275text(252, "idempotente");
      \u0275\u0275elementEnd();
      \u0275\u0275text(253, ": solo inserta documentos nuevos y no duplicar\xE1 comprobantes existentes.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(254, "section", 153)(255, "div", 118)(256, "div")(257, "h2", 119);
      \u0275\u0275text(258, "Sincronizaci\xF3n de Prestaciones M\xE9dicas (amb_liquidado)");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(259, "p", 130);
      \u0275\u0275text(260, "Extracci\xF3n y migraci\xF3n autom\xE1tica de turnos ambulatorios e internaciones hacia la tabla amb_liquidado.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(261, "div", 121);
      \u0275\u0275element(262, "span", 122);
      \u0275\u0275template(263, AdminHomeComponent_span_263_Template, 2, 0, "span", 139)(264, AdminHomeComponent_span_264_Template, 2, 0, "span", 139)(265, AdminHomeComponent_span_265_Template, 2, 0, "span", 139)(266, AdminHomeComponent_span_266_Template, 3, 3, "span", 139);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(267, "div", 154)(268, "div", 132)(269, "span", 133);
      \u0275\u0275text(270);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(271, "span", 134);
      \u0275\u0275text(272);
      \u0275\u0275pipe(273, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(274, "span", 155);
      \u0275\u0275text(275);
      \u0275\u0275pipe(276, "number");
      \u0275\u0275pipe(277, "number");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(278, "div", 132)(279, "span", 133);
      \u0275\u0275text(280);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(281, "span", 134);
      \u0275\u0275text(282);
      \u0275\u0275pipe(283, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(284, "span", 155);
      \u0275\u0275text(285);
      \u0275\u0275pipe(286, "number");
      \u0275\u0275pipe(287, "number");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(288, "div", 132)(289, "span", 133);
      \u0275\u0275text(290, "Pendientes de Importar");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(291, "span", 156);
      \u0275\u0275text(292);
      \u0275\u0275pipe(293, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(294, "span", 155);
      \u0275\u0275text(295);
      \u0275\u0275pipe(296, "number");
      \u0275\u0275pipe(297, "number");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(298, "div", 132)(299, "span", 133);
      \u0275\u0275text(300, "\xDAltima Sincronizaci\xF3n");
      \u0275\u0275elementEnd();
      \u0275\u0275template(301, AdminHomeComponent_span_301_Template, 3, 4, "span", 141)(302, AdminHomeComponent_span_302_Template, 2, 0, "span", 142)(303, AdminHomeComponent_span_303_Template, 2, 0, "span", 142)(304, AdminHomeComponent_span_304_Template, 6, 4, "span", 143);
      \u0275\u0275elementEnd()();
      \u0275\u0275template(305, AdminHomeComponent_div_305_Template, 7, 4, "div", 144);
      \u0275\u0275elementStart(306, "div", 157)(307, "div", 145)(308, "button", 146);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_308_listener() {
        return ctx.abrirPrevisualizacionPrestaciones();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(309, "svg", 111);
      \u0275\u0275element(310, "use", 147);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(311, "span", 148);
      \u0275\u0275text(312);
      \u0275\u0275pipe(313, "number");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(314, "button", 158);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_314_listener() {
        return ctx.ejecutarSincronizacionPrestaciones();
      });
      \u0275\u0275template(315, AdminHomeComponent__svg_svg_315_Template, 2, 0, "svg", 124)(316, AdminHomeComponent__svg_svg_316_Template, 2, 0, "svg", 150);
      \u0275\u0275elementStart(317, "span", 148);
      \u0275\u0275text(318);
      \u0275\u0275pipe(319, "number");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(320, "div", 159)(321, "button", 160);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_321_listener() {
        return ctx.reconciliarPrestaciones();
      });
      \u0275\u0275template(322, AdminHomeComponent__svg_svg_322_Template, 2, 0, "svg", 124)(323, AdminHomeComponent__svg_svg_323_Template, 2, 0, "svg", 150);
      \u0275\u0275elementStart(324, "span", 148);
      \u0275\u0275text(325);
      \u0275\u0275pipe(326, "number");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(327, "button", 161);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_327_listener() {
        return ctx.abrirModalRefrescoCambios();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(328, "svg", 111);
      \u0275\u0275element(329, "use", 112);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(330, "span");
      \u0275\u0275text(331);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(332, "button", 162);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_332_listener() {
        return ctx.ejecutarRefrescoInternadosCero();
      });
      \u0275\u0275template(333, AdminHomeComponent__svg_svg_333_Template, 2, 0, "svg", 124)(334, AdminHomeComponent__svg_svg_334_Template, 2, 0, "svg", 150);
      \u0275\u0275elementStart(335, "span");
      \u0275\u0275text(336);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(337, "button", 163);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_337_listener() {
        return ctx.abrirHistorialModificaciones();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(338, "svg", 111);
      \u0275\u0275element(339, "use", 164);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(340, "span");
      \u0275\u0275text(341, "Historial de Modificaciones");
      \u0275\u0275elementEnd();
      \u0275\u0275template(342, AdminHomeComponent_span_342_Template, 2, 1, "span", 165);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(343, "button", 166);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_343_listener() {
        return ctx.exportarPrestacionesDesdeCard();
      });
      \u0275\u0275template(344, AdminHomeComponent__svg_svg_344_Template, 2, 0, "svg", 124)(345, AdminHomeComponent__svg_svg_345_Template, 2, 0, "svg", 150);
      \u0275\u0275elementStart(346, "span");
      \u0275\u0275text(347);
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(348, "div", 151);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(349, "svg", 111);
      \u0275\u0275element(350, "use", 152);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(351, "span");
      \u0275\u0275text(352, "Migraci\xF3n ");
      \u0275\u0275elementStart(353, "strong");
      \u0275\u0275text(354, "idempotente");
      \u0275\u0275elementEnd();
      \u0275\u0275text(355, " por ");
      \u0275\u0275elementStart(356, "code");
      \u0275\u0275text(357, "idregistro");
      \u0275\u0275elementEnd();
      \u0275\u0275text(358, ", tipo y factura (");
      \u0275\u0275elementStart(359, "code");
      \u0275\u0275text(360, "idcabecera");
      \u0275\u0275elementEnd();
      \u0275\u0275text(361, "). Permite registrar el mismo ");
      \u0275\u0275elementStart(362, "code");
      \u0275\u0275text(363, "idregistro");
      \u0275\u0275elementEnd();
      \u0275\u0275text(364, " si fue reimputado en otra factura, conservando el hist\xF3rico anterior y re-vinculando autom\xE1ticamente las importadas.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(365, "div", 167)(366, "section", 168)(367, "div", 118)(368, "div")(369, "h2", 119);
      \u0275\u0275text(370, "Equivalencias de C\xF3digos de Prestaciones");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(371, "p", 130);
      \u0275\u0275text(372, "Conversor bidireccional entre c\xF3digos internos de la cl\xEDnica y c\xF3digos de cada financiador para mejorar el matcheo de d\xE9bitos.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(373, "div", 121);
      \u0275\u0275element(374, "span", 122);
      \u0275\u0275template(375, AdminHomeComponent_span_375_Template, 2, 0, "span", 139)(376, AdminHomeComponent_span_376_Template, 3, 3, "span", 139)(377, AdminHomeComponent_span_377_Template, 2, 0, "span", 139);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(378, "div", 169)(379, "div", 132)(380, "span", 133);
      \u0275\u0275text(381, "Total Activas");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(382, "span", 134);
      \u0275\u0275text(383);
      \u0275\u0275pipe(384, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(385, "span", 155);
      \u0275\u0275text(386);
      \u0275\u0275pipe(387, "number");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(388, "div", 132)(389, "span", 133);
      \u0275\u0275text(390, "Desde Gesti\xF3n (nom_conv_relaciones)");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(391, "span", 134);
      \u0275\u0275text(392);
      \u0275\u0275pipe(393, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(394, "span", 135);
      \u0275\u0275text(395, "Actualizadas autom\xE1ticamente en cron nocturno");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(396, "div", 132)(397, "span", 133);
      \u0275\u0275text(398, "Reglas Manuales / Aprendidas");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(399, "span", 170);
      \u0275\u0275text(400);
      \u0275\u0275pipe(401, "number");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(402, "span", 135);
      \u0275\u0275text(403, "Nunca sobrescritas al sincronizar Gesti\xF3n");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(404, "div", 132)(405, "span", 133);
      \u0275\u0275text(406, "\xDAltima Sync Gesti\xF3n");
      \u0275\u0275elementEnd();
      \u0275\u0275template(407, AdminHomeComponent_span_407_Template, 3, 4, "span", 141)(408, AdminHomeComponent_span_408_Template, 2, 0, "span", 142);
      \u0275\u0275elementStart(409, "span", 135);
      \u0275\u0275text(410, "Cach\xE9 Caffeine en memoria");
      \u0275\u0275elementEnd()()();
      \u0275\u0275template(411, AdminHomeComponent_div_411_Template, 8, 0, "div", 144);
      \u0275\u0275elementStart(412, "div", 145)(413, "button", 146);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_413_listener() {
        return ctx.abrirModalEquivalencias();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(414, "svg", 111);
      \u0275\u0275element(415, "use", 171);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(416, "span");
      \u0275\u0275text(417, "Administrar Equivalencias");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(418, "button", 172);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_418_listener() {
        return ctx.sincronizarEquivalenciasDesdeCard();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(419, "svg", 111);
      \u0275\u0275element(420, "use", 112);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(421, "span");
      \u0275\u0275text(422);
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(423, "div", 151);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(424, "svg", 111);
      \u0275\u0275element(425, "use", 152);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(426, "span");
      \u0275\u0275text(427, "Las reglas con ");
      \u0275\u0275elementStart(428, "code");
      \u0275\u0275text(429, "origen = MANUAL");
      \u0275\u0275elementEnd();
      \u0275\u0275text(430, " (como c\xF3digos NBU de OMINT o homologaciones creadas desde Auditor\xEDa) se preservan intactas en cada sincronizaci\xF3n.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(431, "div", 173)(432, "section", 174)(433, "div", 118)(434, "div")(435, "h2", 119);
      \u0275\u0275text(436, "Extracci\xF3n de Reportes \u2014 D\xE9bitos Trabajados");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(437, "p", 130);
      \u0275\u0275text(438, " Descarg\xE1 en Excel (.xlsx) el detalle completo de d\xE9bitos trabajados combinados con prestaciones y facturaci\xF3n (65 columnas, formato Tablero de Control). ");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(439, "span", 175);
      \u0275\u0275text(440, "Exclusivo ADMIN");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(441, "div", 176)(442, "span", 177);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(443, "svg", 111);
      \u0275\u0275element(444, "use", 178);
      \u0275\u0275elementEnd();
      \u0275\u0275text(445, "Filtro por rango de Per\xEDodos de Factura Madre o Hist\xF3rico");
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(446, "span", 177);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(447, "svg", 111);
      \u0275\u0275element(448, "use", 179);
      \u0275\u0275elementEnd();
      \u0275\u0275text(449, "Multi-selecci\xF3n de Instituciones");
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(450, "span", 177);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(451, "svg", 111);
      \u0275\u0275element(452, "use", 180);
      \u0275\u0275elementEnd();
      \u0275\u0275text(453, "Ambulatorios / Internados");
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(454, "span", 177);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(455, "svg", 111);
      \u0275\u0275element(456, "use", 181);
      \u0275\u0275elementEnd();
      \u0275\u0275text(457, "Columna Estado NC y ceros a la izquierda preservados");
      \u0275\u0275elementEnd()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(458, "div", 145)(459, "button", 182);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_459_listener() {
        return ctx.abrirModalExtraerDebitos();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(460, "svg", 111);
      \u0275\u0275element(461, "use", 183);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(462, "span");
      \u0275\u0275text(463, "Extraer D\xE9bitos Trabajados (Excel)");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(464, "section", 184)(465, "div", 118)(466, "div")(467, "h3", 119);
      \u0275\u0275text(468, "Accesos R\xE1pidos del Sistema");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(469, "p", 130);
      \u0275\u0275text(470, "Navegaci\xF3n directa para perfil Administrador");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(471, "div", 185)(472, "button", 186);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_472_listener() {
        return ctx.irAAuditoria();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(473, "svg", 187);
      \u0275\u0275element(474, "use", 188);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(475, "span", 189)(476, "strong");
      \u0275\u0275text(477, "Buscador de Documentos");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(478, "span");
      \u0275\u0275text(479, "Auditor\xEDa de prestaciones, d\xE9bitos y refacturaciones");
      \u0275\u0275elementEnd()();
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(480, "svg", 190);
      \u0275\u0275element(481, "use", 191);
      \u0275\u0275elementEnd()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(482, "button", 186);
      \u0275\u0275listener("click", function AdminHomeComponent_Template_button_click_482_listener() {
        return ctx.irADirectorio();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(483, "svg", 187);
      \u0275\u0275element(484, "use", 192);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(485, "span", 189)(486, "strong");
      \u0275\u0275text(487, "Tablero de Control Financiero");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(488, "span");
      \u0275\u0275text(489, "M\xE9tricas globales de deuda, financiadores y cobranza");
      \u0275\u0275elementEnd()();
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(490, "svg", 190);
      \u0275\u0275element(491, "use", 191);
      \u0275\u0275elementEnd()()()()()()();
      \u0275\u0275template(492, AdminHomeComponent_div_492_Template, 32, 11, "div", 193)(493, AdminHomeComponent_div_493_Template, 20, 9, "div", 194)(494, AdminHomeComponent_div_494_Template, 32, 11, "div", 193)(495, AdminHomeComponent_div_495_Template, 21, 10, "div", 194)(496, AdminHomeComponent_div_496_Template, 63, 24, "div", 195);
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(497, "app-historial-modificaciones-modal", 196);
      \u0275\u0275listener("cerrar", function AdminHomeComponent_Template_app_historial_modificaciones_modal_cerrar_497_listener() {
        return ctx.cerrarHistorialModificaciones();
      });
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(498, "app-equivalencias-codigos-modal", 197);
      \u0275\u0275listener("cerrar", function AdminHomeComponent_Template_app_equivalencias_codigos_modal_cerrar_498_listener() {
        return ctx.cerrarModalEquivalencias();
      })("actualizado", function AdminHomeComponent_Template_app_equivalencias_codigos_modal_actualizado_498_listener() {
        return ctx.cargarEstadoEquivalencias();
      });
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(499, "app-extraer-debitos-modal", 198);
      \u0275\u0275listener("cerrar", function AdminHomeComponent_Template_app_extraer_debitos_modal_cerrar_499_listener() {
        return ctx.cerrarModalExtraerDebitos();
      })("exportacionExitosa", function AdminHomeComponent_Template_app_extraer_debitos_modal_exportacionExitosa_499_listener($event) {
        return ctx.onExportacionDebitosExitosa($event);
      });
      \u0275\u0275elementEnd()();
    }
    if (rf & 2) {
      \u0275\u0275advance(115);
      \u0275\u0275twoWayProperty("ngModel", ctx.anioSeleccionado);
      \u0275\u0275property("disabled", ctx.sincronizando || ctx.cargandoEstado);
      \u0275\u0275advance();
      \u0275\u0275property("ngForOf", ctx.aniosDisponibles);
      \u0275\u0275advance();
      \u0275\u0275property("disabled", ctx.cargandoEstado || ctx.sincronizando);
      \u0275\u0275advance();
      \u0275\u0275classProp("ac-spin", ctx.cargandoEstado);
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate(ctx.cargandoEstado ? "Actualizando..." : "Actualizar");
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.errorCarga);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.mensajeExitoExportacion);
      \u0275\u0275advance(10);
      \u0275\u0275classProp("ac-badge-ok", ctx.estado == null ? null : ctx.estado.conexionOk)("ac-badge-error", !(ctx.estado == null ? null : ctx.estado.conexionOk));
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1(" ", (ctx.estado == null ? null : ctx.estado.conexionOk) ? "EN L\xCDNEA" : "DESCONECTADO", " ");
      \u0275\u0275advance();
      \u0275\u0275classProp("ac-health-ok", ctx.estado == null ? null : ctx.estado.conexionOk)("ac-health-fail", !(ctx.estado == null ? null : ctx.estado.conexionOk));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.estado == null ? null : ctx.estado.conexionOk);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !(ctx.estado == null ? null : ctx.estado.conexionOk));
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate((ctx.estado == null ? null : ctx.estado.mensajeConexion) || "Verificando conectividad...");
      \u0275\u0275advance(34);
      \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(175, 143, (ctx.estado == null ? null : ctx.estado.totalOrigenBdd) || 0));
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(183, 145, (ctx.estado == null ? null : ctx.estado.totalOrigenApp) || 0));
      \u0275\u0275advance(4);
      \u0275\u0275classProp("ac-kpi-warn", ((ctx.estado == null ? null : ctx.estado.comprobantesSinAsociar) || 0) > 0);
      \u0275\u0275advance(3);
      \u0275\u0275classProp("ac-text-amber", ((ctx.estado == null ? null : ctx.estado.comprobantesSinAsociar) || 0) > 0);
      \u0275\u0275advance();
      \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(191, 147, (ctx.estado == null ? null : ctx.estado.comprobantesSinAsociar) || 0));
      \u0275\u0275advance(4);
      \u0275\u0275property("disabled", ctx.exportandoSinAsociar || ((ctx.estado == null ? null : ctx.estado.comprobantesSinAsociar) || 0) === 0);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.exportandoSinAsociar);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.exportandoSinAsociar);
      \u0275\u0275advance(8);
      \u0275\u0275classProp("ac-badge-loading", ctx.cargandoEstado)("ac-badge-ok", !ctx.cargandoEstado && (ctx.estado == null ? null : ctx.estado.conexionOk) && (ctx.estado == null ? null : ctx.estado.pendientes) === 0)("ac-badge-warn", !ctx.cargandoEstado && (ctx.estado == null ? null : ctx.estado.conexionOk) && ((ctx.estado == null ? null : ctx.estado.pendientes) || 0) > 0)("ac-badge-error", !ctx.cargandoEstado && !(ctx.estado == null ? null : ctx.estado.conexionOk));
      \u0275\u0275advance(2);
      \u0275\u0275property("ngIf", ctx.cargandoEstado);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEstado && !(ctx.estado == null ? null : ctx.estado.conexionOk));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEstado && (ctx.estado == null ? null : ctx.estado.conexionOk) && (ctx.estado == null ? null : ctx.estado.pendientes) === 0);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEstado && (ctx.estado == null ? null : ctx.estado.conexionOk) && ((ctx.estado == null ? null : ctx.estado.pendientes) || 0) > 0);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate1("En Gesti\xF3n (A\xF1o ", ctx.anioSeleccionado, ")");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(\u0275\u0275pipeBind1(216, 149, (ctx.estado == null ? null : ctx.estado.totalGestion) || 0));
      \u0275\u0275advance(7);
      \u0275\u0275classProp("ac-text-amber", ((ctx.estado == null ? null : ctx.estado.pendientes) || 0) > 0)("ac-text-emerald", (ctx.estado == null ? null : ctx.estado.pendientes) === 0);
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" ", \u0275\u0275pipeBind1(224, 151, (ctx.estado == null ? null : ctx.estado.pendientes) || 0), " ");
      \u0275\u0275advance(7);
      \u0275\u0275property("ngIf", ctx.estado == null ? null : ctx.estado.ultimaSincronizacion);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !(ctx.estado == null ? null : ctx.estado.ultimaSincronizacion));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.estado == null ? null : ctx.estado.ultimoUsuario);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.sincronizando);
      \u0275\u0275advance(2);
      \u0275\u0275property("disabled", ctx.sincronizando || !(ctx.estado == null ? null : ctx.estado.conexionOk) || ((ctx.estado == null ? null : ctx.estado.pendientes) || 0) === 0);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate1("Previsualizar Comprobantes a Importar (", \u0275\u0275pipeBind1(240, 153, (ctx.estado == null ? null : ctx.estado.pendientes) || 0), ")");
      \u0275\u0275advance(2);
      \u0275\u0275property("disabled", ctx.sincronizando || !(ctx.estado == null ? null : ctx.estado.conexionOk) || ((ctx.estado == null ? null : ctx.estado.pendientes) || 0) === 0);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.sincronizando);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.sincronizando);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.sincronizando ? "Sincronizando..." : "Importar Directamente");
      \u0275\u0275advance(16);
      \u0275\u0275classProp("ac-badge-loading", ctx.cargandoEstadoPrestaciones)("ac-badge-ok", !ctx.cargandoEstadoPrestaciones && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk) && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) === 0)("ac-badge-warn", !ctx.cargandoEstadoPrestaciones && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk) && ((ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) || 0) > 0)("ac-badge-error", !ctx.cargandoEstadoPrestaciones && !(ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk));
      \u0275\u0275advance(2);
      \u0275\u0275property("ngIf", ctx.cargandoEstadoPrestaciones);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEstadoPrestaciones && !(ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEstadoPrestaciones && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk) && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) === 0);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEstadoPrestaciones && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk) && ((ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) || 0) > 0);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate1("En Gesti\xF3n (A\xF1o ", ctx.anioSeleccionado, ")");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(273, 155, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.totalGestion) || 0));
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate2(" Amb: ", ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(276, 157, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.totalGestionAmbulatorios) || 0), " | Int: ", ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(277, 159, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.totalGestionInternados) || 0), " ");
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate1("En D\xE9bitos (A\xF1o ", ctx.anioSeleccionado, ")");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(283, 161, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.totalDebitos) || 0));
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate2(" Vinculadas: ", ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(286, 163, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.vinculadasCabecera) || 0), " | Hu\xE9rfanas: ", ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(287, 165, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.huerfanasCabecera) || 0), " ");
      \u0275\u0275advance(6);
      \u0275\u0275classProp("ac-text-emerald", !ctx.cargandoEstadoPrestaciones && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) === 0);
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" ", ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(293, 167, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) || 0), " ");
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate2(" Gesti\xF3n Amb: ", ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(296, 169, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.totalGestionAmbulatorios) || 0), " | Int: ", ctx.cargandoEstadoPrestaciones ? "..." : \u0275\u0275pipeBind1(297, 171, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.totalGestionInternados) || 0), " ");
      \u0275\u0275advance(6);
      \u0275\u0275property("ngIf", !ctx.cargandoEstadoPrestaciones && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.ultimaSincronizacion));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.cargandoEstadoPrestaciones);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEstadoPrestaciones && !(ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.ultimaSincronizacion));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEstadoPrestaciones && (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.ultimoUsuario));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.sincronizandoPrestaciones || ctx.reconciliandoPrestaciones || ctx.refrescandoCambiosPrestaciones || ctx.refrescandoInternadosCero);
      \u0275\u0275advance(3);
      \u0275\u0275property("disabled", ctx.sincronizandoPrestaciones || ctx.reconciliandoPrestaciones || ctx.refrescandoCambiosPrestaciones || !(ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk));
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate1("Previsualizar Prestaciones (", \u0275\u0275pipeBind1(313, 173, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) || 0), ")");
      \u0275\u0275advance(2);
      \u0275\u0275property("disabled", ctx.sincronizandoPrestaciones || ctx.reconciliandoPrestaciones || ctx.refrescandoCambiosPrestaciones || !(ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.sincronizandoPrestaciones);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.sincronizandoPrestaciones);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1(" ", ctx.sincronizandoPrestaciones ? "Sincronizando..." : ((ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) || 0) > 0 ? "Importar Prestaciones Ahora (" + \u0275\u0275pipeBind1(319, 175, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) || 0) + ")" : "Sincronizar Prestaciones", " ");
      \u0275\u0275advance(3);
      \u0275\u0275property("disabled", ctx.sincronizandoPrestaciones || ctx.reconciliandoPrestaciones || ctx.refrescandoCambiosPrestaciones || ((ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.huerfanasCabecera) || 0) === 0);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.reconciliandoPrestaciones);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.reconciliandoPrestaciones);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1(" ", ctx.reconciliandoPrestaciones ? "Reconciliando..." : "Reconciliar Hu\xE9rfanas (" + \u0275\u0275pipeBind1(326, 177, (ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.huerfanasCabecera) || 0) + ")", " ");
      \u0275\u0275advance(2);
      \u0275\u0275property("disabled", ctx.sincronizandoPrestaciones || ctx.reconciliandoPrestaciones || ctx.refrescandoCambiosPrestaciones || ctx.refrescandoInternadosCero || !(ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk));
      \u0275\u0275advance();
      \u0275\u0275classProp("ac-spin", ctx.refrescandoCambiosPrestaciones);
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate(ctx.refrescandoCambiosPrestaciones ? "Actualizando cambios..." : "Detectar y Actualizar Cambios");
      \u0275\u0275advance();
      \u0275\u0275property("disabled", ctx.sincronizandoPrestaciones || ctx.reconciliandoPrestaciones || ctx.refrescandoCambiosPrestaciones || ctx.refrescandoInternadosCero || !(ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.conexionOk));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.refrescandoInternadosCero);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.refrescandoInternadosCero);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.refrescandoInternadosCero ? "Saneando Internados $0..." : "Refrescar Importes $0 Internados");
      \u0275\u0275advance(6);
      \u0275\u0275property("ngIf", ((ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.alertasBloqueadasRecientes) || 0) > 0);
      \u0275\u0275advance();
      \u0275\u0275property("disabled", ctx.exportandoPrestaciones || ((ctx.estadoPrestaciones == null ? null : ctx.estadoPrestaciones.pendientes) || 0) === 0);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.exportandoPrestaciones);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.exportandoPrestaciones);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.exportandoPrestaciones ? "Generando Excel..." : "Exportar a Excel");
      \u0275\u0275advance(26);
      \u0275\u0275classProp("ac-badge-loading", ctx.cargandoEquivalencias)("ac-badge-ok", !ctx.cargandoEquivalencias && ((ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.totalActivas) || 0) > 0)("ac-badge-warn", !ctx.cargandoEquivalencias && ((ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.totalActivas) || 0) === 0);
      \u0275\u0275advance(2);
      \u0275\u0275property("ngIf", ctx.cargandoEquivalencias);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEquivalencias && ((ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.totalActivas) || 0) > 0);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEquivalencias && ((ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.totalActivas) || 0) === 0);
      \u0275\u0275advance(6);
      \u0275\u0275textInterpolate(ctx.cargandoEquivalencias ? "..." : \u0275\u0275pipeBind1(384, 179, (ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.totalActivas) || 0));
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate1("Coberturas cubiertas: ", \u0275\u0275pipeBind1(387, 181, (ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.coberturasCubiertas) || 0));
      \u0275\u0275advance(6);
      \u0275\u0275textInterpolate(ctx.cargandoEquivalencias ? "..." : \u0275\u0275pipeBind1(393, 183, (ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.totalGestion) || 0));
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate(ctx.cargandoEquivalencias ? "..." : \u0275\u0275pipeBind1(401, 185, (ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.totalManual) || 0));
      \u0275\u0275advance(7);
      \u0275\u0275property("ngIf", !ctx.cargandoEquivalencias && (ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.ultimaSincronizacionGestion));
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargandoEquivalencias && !(ctx.estadoEquivalencias == null ? null : ctx.estadoEquivalencias.ultimaSincronizacionGestion));
      \u0275\u0275advance(3);
      \u0275\u0275property("ngIf", ctx.sincronizandoEquivalencias);
      \u0275\u0275advance(2);
      \u0275\u0275property("disabled", ctx.sincronizandoEquivalencias);
      \u0275\u0275advance(5);
      \u0275\u0275property("disabled", ctx.sincronizandoEquivalencias || !(ctx.estado == null ? null : ctx.estado.conexionOk));
      \u0275\u0275advance();
      \u0275\u0275classProp("ac-spin", ctx.sincronizandoEquivalencias);
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate(ctx.sincronizandoEquivalencias ? "Sincronizando..." : "Sincronizar desde Gesti\xF3n");
      \u0275\u0275advance(70);
      \u0275\u0275property("ngIf", ctx.mostrarModalPrevisualizacion);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.mostrarModalResultado);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.mostrarModalPrevPrestaciones);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.mostrarModalResultadoPrestaciones);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.mostrarModalRefrescoCambios);
      \u0275\u0275advance();
      \u0275\u0275property("visible", ctx.mostrarModalHistorialModificaciones)("idModificacionInicial", ctx.idModificacionInicialHistorial);
      \u0275\u0275advance();
      \u0275\u0275property("visible", ctx.mostrarModalEquivalencias);
      \u0275\u0275advance();
      \u0275\u0275property("visible", ctx.mostrarModalExtraerDebitos);
    }
  }, dependencies: [CommonModule, NgForOf, NgIf, FormsModule, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, SelectControlValueAccessor, RadioControlValueAccessor, NgControlStatus, NgModel, RouterModule, HistorialModificacionesModalComponent, EquivalenciasCodigosModalComponent, ExtraerDebitosModalComponent, DecimalPipe, CurrencyPipe, DatePipe], styles: ['\n[_nghost-%COMP%] {\n  display: block;\n  min-height: calc(100vh - 70px);\n  background:\n    linear-gradient(\n      135deg,\n      #0f172a 0%,\n      #1e293b 50%,\n      #0f172a 100%);\n  color: #f8fafc;\n  font-family:\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    "Helvetica Neue",\n    Arial,\n    sans-serif;\n  padding: 28px 36px 60px 36px;\n  box-sizing: border-box;\n}\n.admin-dashboard-container[_ngcontent-%COMP%] {\n  max-width: 1400px;\n  margin: 0 auto;\n}\n.admin-header[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  flex-wrap: wrap;\n  gap: 20px;\n  margin-bottom: 28px;\n  padding-bottom: 20px;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.08);\n}\n.header-badge[_ngcontent-%COMP%] {\n  display: inline-block;\n  font-size: 0.75rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  background: rgba(56, 189, 248, 0.15);\n  color: #38bdf8;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n  margin-bottom: 8px;\n}\n.main-title[_ngcontent-%COMP%] {\n  font-size: 1.85rem;\n  font-weight: 800;\n  letter-spacing: -0.02em;\n  margin: 0 0 6px 0;\n  background:\n    linear-gradient(\n      135deg,\n      #ffffff 0%,\n      #cbd5e1 100%);\n  -webkit-background-clip: text;\n  -webkit-text-fill-color: transparent;\n}\n.subtitle[_ngcontent-%COMP%] {\n  font-size: 0.95rem;\n  color: #94a3b8;\n  margin: 0;\n  max-width: 650px;\n  line-height: 1.45;\n}\n.header-controls[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.control-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  background: rgba(30, 41, 59, 0.8);\n  padding: 6px 12px;\n  border-radius: 10px;\n  border: 1px solid rgba(255, 255, 255, 0.1);\n}\n.control-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  font-size: 0.82rem;\n  font-weight: 600;\n  color: #94a3b8;\n}\n.select-anio[_ngcontent-%COMP%] {\n  background: #0f172a;\n  color: #f8fafc;\n  border: 1px solid rgba(255, 255, 255, 0.15);\n  padding: 6px 12px;\n  border-radius: 6px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  outline: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.select-anio[_ngcontent-%COMP%]:focus {\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.2);\n}\n.btn-refresh[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  background: rgba(30, 41, 59, 0.9);\n  color: #e2e8f0;\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  padding: 10px 16px;\n  border-radius: 10px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-refresh[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #334155;\n  color: #ffffff;\n  border-color: rgba(255, 255, 255, 0.25);\n  transform: translateY(-1px);\n}\n.btn-refresh[_ngcontent-%COMP%]:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n.refresh-icon.spinning[_ngcontent-%COMP%] {\n  display: inline-block;\n  animation: _ngcontent-%COMP%_spin 1s linear infinite;\n}\n@keyframes _ngcontent-%COMP%_spin {\n  from {\n    transform: rotate(0deg);\n  }\n  to {\n    transform: rotate(360deg);\n  }\n}\n.alert-banner[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  padding: 14px 20px;\n  border-radius: 12px;\n  margin-bottom: 24px;\n  background: rgba(239, 68, 68, 0.12);\n  border: 1px solid rgba(239, 68, 68, 0.3);\n  color: #fca5a5;\n  font-size: 0.9rem;\n}\n.alert-banner.alert-success[_ngcontent-%COMP%] {\n  background: rgba(34, 197, 94, 0.12);\n  border: 1px solid rgba(34, 197, 94, 0.35);\n  color: #86efac;\n}\n.alert-btn-retry[_ngcontent-%COMP%] {\n  margin-left: auto;\n  background: #ef4444;\n  color: #ffffff;\n  border: none;\n  padding: 6px 14px;\n  border-radius: 6px;\n  font-size: 0.8rem;\n  font-weight: 600;\n  cursor: pointer;\n}\n.dashboard-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(12, 1fr);\n  gap: 24px;\n}\n.card-standard[_ngcontent-%COMP%], \n.card-hero[_ngcontent-%COMP%] {\n  background: rgba(30, 41, 59, 0.65);\n  -webkit-backdrop-filter: blur(12px);\n  backdrop-filter: blur(12px);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  border-radius: 18px;\n  padding: 24px 28px;\n  box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.4);\n  transition:\n    transform 0.25s ease,\n    box-shadow 0.25s ease,\n    border-color 0.25s ease;\n}\n.card-standard[_ngcontent-%COMP%]:hover {\n  border-color: rgba(255, 255, 255, 0.15);\n  transform: translateY(-2px);\n  box-shadow: 0 16px 36px -12px rgba(0, 0, 0, 0.5);\n}\n.card-header-flex[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  gap: 16px;\n  margin-bottom: 20px;\n}\n.card-title-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.card-icon[_ngcontent-%COMP%] {\n  font-size: 1.5rem;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 44px;\n  height: 44px;\n  border-radius: 12px;\n  background: rgba(255, 255, 255, 0.05);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.card-title[_ngcontent-%COMP%] {\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #f1f5f9;\n  margin: 0 0 3px 0;\n}\n.card-subtitle[_ngcontent-%COMP%] {\n  font-size: 0.82rem;\n  color: #94a3b8;\n  margin: 0;\n}\n.card-hero.card-sync[_ngcontent-%COMP%] {\n  grid-column: span 12;\n  background:\n    radial-gradient(\n      circle at 80% 20%,\n      rgba(56, 189, 248, 0.08) 0%,\n      rgba(30, 41, 59, 0.75) 100%);\n  border: 1px solid rgba(56, 189, 248, 0.25);\n  position: relative;\n  overflow: hidden;\n}\n.card-hero.card-sync[_ngcontent-%COMP%]::before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 3px;\n  background:\n    linear-gradient(\n      90deg,\n      #38bdf8,\n      #818cf8,\n      #c084fc);\n}\n.sync-status-badge[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  padding: 6px 16px;\n  border-radius: 9999px;\n  font-size: 0.82rem;\n  font-weight: 700;\n  letter-spacing: 0.02em;\n}\n.status-indicator-dot[_ngcontent-%COMP%] {\n  width: 9px;\n  height: 9px;\n  border-radius: 50%;\n}\n.sync-status-badge.status-loading[_ngcontent-%COMP%] {\n  background: rgba(148, 163, 184, 0.15);\n  color: #94a3b8;\n  border: 1px solid rgba(148, 163, 184, 0.35);\n}\n.sync-status-badge.status-loading[_ngcontent-%COMP%]   .status-indicator-dot[_ngcontent-%COMP%] {\n  background: #94a3b8;\n  box-shadow: 0 0 8px #94a3b8;\n  animation: _ngcontent-%COMP%_pulse-dot 1s infinite;\n}\n.sync-status-badge.status-ok[_ngcontent-%COMP%] {\n  background: rgba(34, 197, 94, 0.15);\n  color: #4ade80;\n  border: 1px solid rgba(34, 197, 94, 0.35);\n}\n.sync-status-badge.status-ok[_ngcontent-%COMP%]   .status-indicator-dot[_ngcontent-%COMP%] {\n  background: #22c55e;\n  box-shadow: 0 0 8px #22c55e;\n}\n.sync-status-badge.status-pending[_ngcontent-%COMP%] {\n  background: rgba(245, 158, 11, 0.15);\n  color: #fbbf24;\n  border: 1px solid rgba(245, 158, 11, 0.35);\n}\n.sync-status-badge.status-pending[_ngcontent-%COMP%]   .status-indicator-dot[_ngcontent-%COMP%] {\n  background: #f59e0b;\n  box-shadow: 0 0 8px #f59e0b;\n  animation: _ngcontent-%COMP%_pulse-dot 1.8s infinite;\n}\n.sync-status-badge.status-error[_ngcontent-%COMP%] {\n  background: rgba(239, 68, 68, 0.15);\n  color: #f87171;\n  border: 1px solid rgba(239, 68, 68, 0.35);\n}\n.sync-status-badge.status-error[_ngcontent-%COMP%]   .status-indicator-dot[_ngcontent-%COMP%] {\n  background: #ef4444;\n}\n@keyframes _ngcontent-%COMP%_pulse-dot {\n  0% {\n    transform: scale(0.95);\n    opacity: 0.8;\n  }\n  50% {\n    transform: scale(1.25);\n    opacity: 1;\n  }\n  100% {\n    transform: scale(0.95);\n    opacity: 0.8;\n  }\n}\n.sync-metrics-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n  margin: 22px 0;\n}\n.metric-box[_ngcontent-%COMP%] {\n  background: rgba(15, 23, 42, 0.6);\n  border: 1px solid rgba(255, 255, 255, 0.06);\n  padding: 18px 20px;\n  border-radius: 14px;\n  display: flex;\n  flex-direction: column;\n}\n.metric-label[_ngcontent-%COMP%] {\n  font-size: 0.78rem;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.05em;\n  color: #94a3b8;\n  margin-bottom: 6px;\n}\n.metric-value[_ngcontent-%COMP%] {\n  font-size: 2rem;\n  font-weight: 800;\n  color: #ffffff;\n  letter-spacing: -0.02em;\n  margin-bottom: 4px;\n}\n.metric-value.highlight-warning[_ngcontent-%COMP%] {\n  color: #fbbf24;\n}\n.metric-value.highlight-ok[_ngcontent-%COMP%] {\n  color: #4ade80;\n}\n.metric-value-small[_ngcontent-%COMP%] {\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #f1f5f9;\n  margin-bottom: 4px;\n}\n.metric-hint[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.sync-progress-container[_ngcontent-%COMP%] {\n  margin: 16px 0;\n  padding: 14px 18px;\n  background: rgba(15, 23, 42, 0.8);\n  border-radius: 12px;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n}\n.progress-bar-animated[_ngcontent-%COMP%] {\n  height: 6px;\n  width: 100%;\n  background:\n    linear-gradient(\n      90deg,\n      #38bdf8,\n      #818cf8,\n      #38bdf8);\n  background-size: 200% 100%;\n  border-radius: 9999px;\n  animation: _ngcontent-%COMP%_move-gradient 1.5s linear infinite;\n}\n@keyframes _ngcontent-%COMP%_move-gradient {\n  0% {\n    background-position: 100% 0;\n  }\n  100% {\n    background-position: -100% 0;\n  }\n}\n.progress-caption[_ngcontent-%COMP%] {\n  font-size: 0.85rem;\n  color: #38bdf8;\n  font-weight: 600;\n  margin: 10px 0 0 0;\n  text-align: center;\n}\n.sync-actions-row[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 16px;\n  padding-top: 10px;\n}\n.btn-sync-action[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 12px;\n  background:\n    linear-gradient(\n      135deg,\n      #0284c7 0%,\n      #2563eb 100%);\n  color: #ffffff;\n  border: none;\n  padding: 14px 28px;\n  border-radius: 12px;\n  font-size: 0.95rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 4px 18px rgba(37, 99, 235, 0.35);\n  transition: all 0.25s ease;\n}\n.btn-sync-action[_ngcontent-%COMP%]:hover:not(:disabled) {\n  transform: translateY(-2px);\n  box-shadow: 0 8px 24px rgba(37, 99, 235, 0.5);\n  background:\n    linear-gradient(\n      135deg,\n      #0369a1 0%,\n      #1d4ed8 100%);\n}\n.btn-sync-action[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n  box-shadow: none;\n}\n.btn-sync-action[_ngcontent-%COMP%]   .spinner[_ngcontent-%COMP%] {\n  display: inline-block;\n  animation: _ngcontent-%COMP%_spin 1s linear infinite;\n}\n.sync-disclaimer[_ngcontent-%COMP%] {\n  font-size: 0.82rem;\n  color: #94a3b8;\n}\n.card-health[_ngcontent-%COMP%] {\n  grid-column: span 6;\n}\n.badge-health[_ngcontent-%COMP%] {\n  font-size: 0.72rem;\n  font-weight: 700;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  letter-spacing: 0.05em;\n}\n.badge-health-ok[_ngcontent-%COMP%] {\n  background: rgba(34, 197, 94, 0.15);\n  color: #4ade80;\n  border: 1px solid rgba(34, 197, 94, 0.3);\n}\n.badge-health-fail[_ngcontent-%COMP%] {\n  background: rgba(239, 68, 68, 0.15);\n  color: #f87171;\n  border: 1px solid rgba(239, 68, 68, 0.3);\n}\n.health-message[_ngcontent-%COMP%] {\n  font-size: 0.88rem;\n  margin: 0 0 16px 0;\n  padding: 10px 14px;\n  border-radius: 10px;\n}\n.health-message-ok[_ngcontent-%COMP%] {\n  background: rgba(34, 197, 94, 0.08);\n  color: #86efac;\n  border-left: 3px solid #22c55e;\n}\n.health-message-fail[_ngcontent-%COMP%] {\n  background: rgba(239, 68, 68, 0.08);\n  color: #fca5a5;\n  border-left: 3px solid #ef4444;\n}\n.health-specs[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(2, 1fr);\n  gap: 12px;\n}\n.spec-item[_ngcontent-%COMP%] {\n  background: rgba(15, 23, 42, 0.4);\n  padding: 10px 14px;\n  border-radius: 8px;\n  display: flex;\n  justify-content: space-between;\n  font-size: 0.82rem;\n}\n.spec-label[_ngcontent-%COMP%] {\n  color: #94a3b8;\n  font-weight: 600;\n}\n.spec-value[_ngcontent-%COMP%] {\n  color: #e2e8f0;\n  font-family: monospace;\n  font-weight: 600;\n}\n.card-integrity[_ngcontent-%COMP%] {\n  grid-column: span 6;\n}\n.integrity-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n.integrity-stat[_ngcontent-%COMP%] {\n  background: rgba(15, 23, 42, 0.5);\n  border: 1px solid rgba(255, 255, 255, 0.06);\n  padding: 14px 16px;\n  border-radius: 12px;\n  display: flex;\n  flex-direction: column;\n}\n.stat-top[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin-bottom: 6px;\n}\n.stat-icon[_ngcontent-%COMP%] {\n  font-size: 1.1rem;\n}\n.stat-title[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  font-weight: 600;\n  color: #94a3b8;\n}\n.stat-num[_ngcontent-%COMP%] {\n  font-size: 1.5rem;\n  font-weight: 800;\n  color: #f8fafc;\n  margin-bottom: 2px;\n}\n.stat-desc[_ngcontent-%COMP%] {\n  font-size: 0.72rem;\n  color: #64748b;\n}\n.stat-warning[_ngcontent-%COMP%]   .stat-num[_ngcontent-%COMP%] {\n  color: #fbbf24;\n}\n.stat-actions[_ngcontent-%COMP%] {\n  margin-top: 12px;\n}\n.btn-stat-export[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  width: 100%;\n  padding: 8px 12px;\n  background: rgba(245, 158, 11, 0.12);\n  border: 1px solid rgba(245, 158, 11, 0.35);\n  color: #fbbf24;\n  border-radius: 8px;\n  font-size: 0.78rem;\n  font-weight: 700;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-stat-export[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(245, 158, 11, 0.25);\n  border-color: rgba(245, 158, 11, 0.6);\n  color: #fef3c7;\n  transform: translateY(-1px);\n  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.2);\n}\n.btn-stat-export[_ngcontent-%COMP%]:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n  transform: none;\n}\n.card-shortcuts[_ngcontent-%COMP%] {\n  grid-column: span 12;\n}\n.shortcuts-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(2, 1fr);\n  gap: 16px;\n}\n.btn-shortcut[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  background: rgba(15, 23, 42, 0.5);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  padding: 14px 18px;\n  border-radius: 12px;\n  color: #f8fafc;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  text-align: left;\n}\n.btn-shortcut[_ngcontent-%COMP%]:hover {\n  background: rgba(56, 189, 248, 0.1);\n  border-color: rgba(56, 189, 248, 0.3);\n  transform: translateX(4px);\n}\n.shortcut-icon[_ngcontent-%COMP%] {\n  font-size: 1.6rem;\n}\n.shortcut-text[_ngcontent-%COMP%] {\n  flex: 1;\n  display: flex;\n  flex-direction: column;\n}\n.shortcut-text[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 0.95rem;\n  color: #ffffff;\n  margin-bottom: 2px;\n}\n.shortcut-text[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 0.78rem;\n  color: #94a3b8;\n}\n.shortcut-arrow[_ngcontent-%COMP%] {\n  font-size: 1.1rem;\n  color: #38bdf8;\n  transition: transform 0.2s ease;\n}\n.btn-shortcut[_ngcontent-%COMP%]:hover   .shortcut-arrow[_ngcontent-%COMP%] {\n  transform: translateX(4px);\n}\n.modal-backdrop[_ngcontent-%COMP%] {\n  position: fixed;\n  inset: 0;\n  background: rgba(15, 23, 42, 0.8);\n  -webkit-backdrop-filter: blur(8px);\n  backdrop-filter: blur(8px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 9999;\n  padding: 20px;\n}\n.modal-dialog[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border: 1px solid rgba(255, 255, 255, 0.15);\n  border-radius: 20px;\n  width: 100%;\n  max-width: 520px;\n  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);\n  overflow: hidden;\n  animation: _ngcontent-%COMP%_modal-enter 0.25s cubic-bezier(0.16, 1, 0.3, 1);\n}\n@keyframes _ngcontent-%COMP%_modal-enter {\n  from {\n    opacity: 0;\n    transform: scale(0.92) translateY(10px);\n  }\n  to {\n    opacity: 1;\n    transform: scale(1) translateY(0);\n  }\n}\n.modal-header[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 20px 24px;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.1);\n}\n.modal-header.header-success[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(34, 197, 94, 0.15) 0%,\n      rgba(30, 41, 59, 1) 100%);\n}\n.modal-header.header-error[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(239, 68, 68, 0.15) 0%,\n      rgba(30, 41, 59, 1) 100%);\n}\n.modal-title-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.modal-icon[_ngcontent-%COMP%] {\n  font-size: 1.5rem;\n}\n.modal-title[_ngcontent-%COMP%] {\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #ffffff;\n  margin: 0;\n}\n.modal-subtitle[_ngcontent-%COMP%] {\n  font-size: 0.78rem;\n  color: #94a3b8;\n}\n.btn-close-modal[_ngcontent-%COMP%] {\n  background: transparent;\n  border: none;\n  color: #94a3b8;\n  font-size: 1.1rem;\n  cursor: pointer;\n  padding: 4px 8px;\n  border-radius: 6px;\n  transition: all 0.2s ease;\n}\n.btn-close-modal[_ngcontent-%COMP%]:hover {\n  background: rgba(255, 255, 255, 0.1);\n  color: #ffffff;\n}\n.modal-body[_ngcontent-%COMP%] {\n  padding: 24px;\n}\n.modal-message[_ngcontent-%COMP%] {\n  font-size: 0.95rem;\n  color: #cbd5e1;\n  line-height: 1.5;\n  margin: 0 0 20px 0;\n}\n.results-summary-grid[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  background: #0f172a;\n  padding: 16px;\n  border-radius: 12px;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.summary-item[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  font-size: 0.88rem;\n  padding: 6px 0;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.05);\n}\n.summary-item[_ngcontent-%COMP%]:last-child {\n  border-bottom: none;\n}\n.summary-label[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n.summary-value[_ngcontent-%COMP%] {\n  font-weight: 700;\n  color: #f1f5f9;\n}\n.item-highlight-success[_ngcontent-%COMP%]   .summary-value[_ngcontent-%COMP%] {\n  color: #4ade80;\n  font-size: 1rem;\n}\n.item-highlight-info[_ngcontent-%COMP%]   .summary-value[_ngcontent-%COMP%] {\n  color: #38bdf8;\n}\n.modal-footer[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: flex-end;\n  padding: 16px 24px;\n  background: rgba(15, 23, 42, 0.5);\n  border-top: 1px solid rgba(255, 255, 255, 0.08);\n}\n.btn-modal-primary[_ngcontent-%COMP%] {\n  background: #0284c7;\n  color: #ffffff;\n  border: none;\n  padding: 10px 24px;\n  border-radius: 8px;\n  font-size: 0.9rem;\n  font-weight: 700;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-modal-primary[_ngcontent-%COMP%]:hover {\n  background: #0369a1;\n}\n@media (max-width: 1024px) {\n  .dashboard-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .card-hero.card-sync[_ngcontent-%COMP%], \n   .card-health[_ngcontent-%COMP%], \n   .card-integrity[_ngcontent-%COMP%], \n   .card-future-phase[_ngcontent-%COMP%], \n   .card-shortcuts[_ngcontent-%COMP%] {\n    grid-column: span 1;\n  }\n  .sync-metrics-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\n@media (max-width: 640px) {\n  [_nghost-%COMP%] {\n    padding: 16px;\n  }\n  .admin-header[_ngcontent-%COMP%] {\n    flex-direction: column;\n    align-items: stretch;\n  }\n  .header-controls[_ngcontent-%COMP%] {\n    flex-direction: column;\n    align-items: stretch;\n  }\n  .integrity-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .health-specs[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .sync-actions-row[_ngcontent-%COMP%] {\n    flex-direction: column;\n    align-items: stretch;\n  }\n  .btn-sync-action[_ngcontent-%COMP%], \n   .btn-preview-action[_ngcontent-%COMP%] {\n    justify-content: center;\n  }\n}\n.actions-buttons-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.btn-preview-action[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  background:\n    linear-gradient(\n      135deg,\n      #0284c7 0%,\n      #2563eb 100%);\n  color: #ffffff;\n  border: none;\n  padding: 14px 26px;\n  border-radius: 12px;\n  font-size: 0.95rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 4px 18px rgba(37, 99, 235, 0.35);\n  transition: all 0.25s ease;\n}\n.btn-preview-action[_ngcontent-%COMP%]:hover:not(:disabled) {\n  transform: translateY(-2px);\n  box-shadow: 0 8px 24px rgba(37, 99, 235, 0.5);\n  background:\n    linear-gradient(\n      135deg,\n      #0369a1 0%,\n      #1d4ed8 100%);\n}\n.btn-preview-action[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n  box-shadow: none;\n}\n.btn-sync-secondary[_ngcontent-%COMP%] {\n  background: rgba(30, 41, 59, 0.9);\n  color: #cbd5e1;\n  border: 1px solid rgba(255, 255, 255, 0.15);\n  box-shadow: none;\n}\n.btn-sync-secondary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #334155;\n  color: #ffffff;\n  border-color: rgba(255, 255, 255, 0.3);\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);\n}\n.modal-dialog.modal-dialog-xl[_ngcontent-%COMP%] {\n  max-width: 1200px;\n  width: 95vw;\n  max-height: 90vh;\n  display: flex;\n  flex-direction: column;\n}\n.header-preview[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(56, 189, 248, 0.15) 0%,\n      rgba(30, 41, 59, 1) 100%);\n  border-bottom: 1px solid rgba(56, 189, 248, 0.2);\n}\n.modal-preview-loading[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 60px 24px;\n}\n.preview-spinner[_ngcontent-%COMP%] {\n  width: 50px;\n  height: 50px;\n  border: 4px solid rgba(56, 189, 248, 0.2);\n  border-top-color: #38bdf8;\n  border-radius: 50%;\n  animation: _ngcontent-%COMP%_spin 1s linear infinite;\n  margin-bottom: 18px;\n}\n.loading-preview-text[_ngcontent-%COMP%] {\n  font-size: 1.05rem;\n  font-weight: 700;\n  color: #f1f5f9;\n  margin: 0 0 6px 0;\n}\n.loading-preview-sub[_ngcontent-%COMP%] {\n  font-size: 0.85rem;\n  color: #94a3b8;\n}\n.modal-preview-body[_ngcontent-%COMP%] {\n  padding: 20px 24px;\n  overflow-y: auto;\n  flex: 1;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n.preview-summary-bar[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 14px;\n  background: #0f172a;\n  padding: 12px 18px;\n  border-radius: 14px;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.summary-chip.total-chip[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.total-chip[_ngcontent-%COMP%]   .chip-label[_ngcontent-%COMP%] {\n  font-size: 0.8rem;\n  font-weight: 600;\n  color: #94a3b8;\n}\n.total-chip[_ngcontent-%COMP%]   .chip-value[_ngcontent-%COMP%] {\n  font-size: 1.3rem;\n  font-weight: 800;\n  color: #38bdf8;\n}\n.summary-chips-types[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n.type-chip[_ngcontent-%COMP%] {\n  background: rgba(30, 41, 59, 0.8);\n  border: 1px solid rgba(255, 255, 255, 0.1);\n  color: #94a3b8;\n  font-size: 0.78rem;\n  font-weight: 700;\n  padding: 5px 12px;\n  border-radius: 9999px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.type-chip[_ngcontent-%COMP%]:hover {\n  color: #ffffff;\n  border-color: rgba(255, 255, 255, 0.25);\n}\n.type-chip.type-chip-active[_ngcontent-%COMP%] {\n  background: #38bdf8;\n  color: #0f172a;\n  border-color: #38bdf8;\n}\n.type-chip.chip-fc.type-chip-active[_ngcontent-%COMP%] {\n  background: #3b82f6;\n  color: #ffffff;\n  border-color: #3b82f6;\n}\n.type-chip.chip-nc.type-chip-active[_ngcontent-%COMP%] {\n  background: #ef4444;\n  color: #ffffff;\n  border-color: #ef4444;\n}\n.type-chip.chip-rc.type-chip-active[_ngcontent-%COMP%] {\n  background: #10b981;\n  color: #ffffff;\n  border-color: #10b981;\n}\n.type-chip.chip-nd.type-chip-active[_ngcontent-%COMP%] {\n  background: #f59e0b;\n  color: #ffffff;\n  border-color: #f59e0b;\n}\n.summary-totals-box[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n}\n.tot-item[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n}\n.tot-lbl[_ngcontent-%COMP%] {\n  font-size: 0.72rem;\n  color: #64748b;\n  font-weight: 600;\n  text-transform: uppercase;\n}\n.tot-val[_ngcontent-%COMP%] {\n  font-size: 0.95rem;\n  font-weight: 700;\n  font-family: monospace;\n}\n.val-debe[_ngcontent-%COMP%] {\n  color: #38bdf8;\n}\n.val-haber[_ngcontent-%COMP%] {\n  color: #4ade80;\n}\n.preview-search-row[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  flex-wrap: wrap;\n}\n.search-input-wrapper[_ngcontent-%COMP%] {\n  position: relative;\n  flex: 1;\n  min-width: 320px;\n}\n.search-icon[_ngcontent-%COMP%] {\n  position: absolute;\n  left: 14px;\n  top: 50%;\n  transform: translateY(-50%);\n  font-size: 0.95rem;\n  color: #64748b;\n  pointer-events: none;\n}\n.input-search-preview[_ngcontent-%COMP%] {\n  width: 100%;\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  color: #f8fafc;\n  padding: 10px 38px 10px 42px;\n  border-radius: 10px;\n  font-size: 0.88rem;\n  outline: none;\n  transition: all 0.2s ease;\n  box-sizing: border-box;\n}\n.input-search-preview[_ngcontent-%COMP%]:focus {\n  border-color: #a855f7;\n  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.2);\n}\n.btn-clear-search[_ngcontent-%COMP%] {\n  position: absolute;\n  right: 12px;\n  top: 50%;\n  transform: translateY(-50%);\n  background: transparent;\n  border: none;\n  color: #94a3b8;\n  cursor: pointer;\n  font-size: 0.85rem;\n  padding: 4px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}\n.btn-clear-search[_ngcontent-%COMP%]:hover {\n  color: #f8fafc;\n}\n.preview-count-label[_ngcontent-%COMP%] {\n  font-size: 0.84rem;\n  color: #94a3b8;\n  white-space: nowrap;\n}\n.preview-count-label[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #f1f5f9;\n}\n.preview-table-container[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  border-radius: 12px;\n  overflow: auto;\n  max-height: 480px;\n}\n.preview-table[_ngcontent-%COMP%] {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.82rem;\n  text-align: left;\n}\n.preview-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  background: #1e293b;\n  color: #94a3b8;\n  font-weight: 700;\n  text-transform: uppercase;\n  font-size: 0.72rem;\n  letter-spacing: 0.05em;\n  padding: 12px 14px;\n  position: sticky;\n  top: 0;\n  z-index: 2;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.1);\n}\n.preview-table[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  padding: 10px 14px;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.05);\n  color: #e2e8f0;\n  white-space: nowrap;\n}\n.preview-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover {\n  background: rgba(255, 255, 255, 0.03);\n}\n.badge-tipo-doc[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 3px 8px;\n  border-radius: 6px;\n  font-weight: 800;\n  font-size: 0.72rem;\n  letter-spacing: 0.04em;\n}\n.badge-fc[_ngcontent-%COMP%] {\n  background: rgba(59, 130, 246, 0.2);\n  color: #60a5fa;\n  border: 1px solid rgba(59, 130, 246, 0.4);\n}\n.badge-nc[_ngcontent-%COMP%] {\n  background: rgba(239, 68, 68, 0.2);\n  color: #f87171;\n  border: 1px solid rgba(239, 68, 68, 0.4);\n}\n.badge-rc[_ngcontent-%COMP%] {\n  background: rgba(16, 185, 129, 0.2);\n  color: #34d399;\n  border: 1px solid rgba(16, 185, 129, 0.4);\n}\n.badge-nd[_ngcontent-%COMP%] {\n  background: rgba(245, 158, 11, 0.2);\n  color: #fbbf24;\n  border: 1px solid rgba(245, 158, 11, 0.4);\n}\n.font-mono[_ngcontent-%COMP%] {\n  font-family: monospace;\n}\n.font-bold[_ngcontent-%COMP%] {\n  font-weight: 700;\n}\n.text-right[_ngcontent-%COMP%] {\n  text-align: right;\n}\n.cob-name[_ngcontent-%COMP%] {\n  font-weight: 600;\n  color: #f1f5f9;\n  margin-right: 6px;\n}\n.cob-code[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  color: #64748b;\n  font-family: monospace;\n}\n.asoc-badge[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  background: rgba(129, 140, 248, 0.15);\n  color: #a5b4fc;\n  font-family: monospace;\n  font-size: 0.75rem;\n}\n.td-empty[_ngcontent-%COMP%] {\n  text-align: center;\n  padding: 40px;\n  color: #64748b;\n  font-size: 0.9rem;\n}\n.footer-preview-flex[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.btn-modal-cancel[_ngcontent-%COMP%] {\n  background: transparent;\n  color: #94a3b8;\n  border: 1px solid rgba(255, 255, 255, 0.15);\n  padding: 10px 20px;\n  border-radius: 10px;\n  font-size: 0.88rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-modal-cancel[_ngcontent-%COMP%]:hover {\n  background: rgba(255, 255, 255, 0.05);\n  color: #ffffff;\n}\n.btn-modal-confirm-import[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  background:\n    linear-gradient(\n      135deg,\n      #16a34a 0%,\n      #15803d 100%);\n  color: #ffffff;\n  border: none;\n  padding: 12px 28px;\n  border-radius: 10px;\n  font-size: 0.95rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 4px 18px rgba(22, 163, 74, 0.35);\n  transition: all 0.25s ease;\n}\n.btn-modal-confirm-import[_ngcontent-%COMP%]:hover:not(:disabled) {\n  transform: translateY(-1px);\n  box-shadow: 0 8px 24px rgba(22, 163, 74, 0.5);\n  background:\n    linear-gradient(\n      135deg,\n      #15803d 0%,\n      #166534 100%);\n}\n.btn-modal-confirm-import[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n}\n.preview-table-container[_ngcontent-%COMP%] {\n  position: relative;\n}\n.table-loading-active[_ngcontent-%COMP%]   table[_ngcontent-%COMP%] {\n  opacity: 0.4;\n  pointer-events: none;\n}\n.table-loading-overlay[_ngcontent-%COMP%] {\n  position: absolute;\n  top: 40%;\n  left: 50%;\n  transform: translate(-50%, -50%);\n  z-index: 10;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  background: rgba(15, 23, 42, 0.9);\n  padding: 10px 20px;\n  border-radius: 9999px;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n  color: #38bdf8;\n  font-size: 0.88rem;\n  font-weight: 600;\n  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);\n}\n.mini-spinner[_ngcontent-%COMP%] {\n  width: 16px;\n  height: 16px;\n  border: 2px solid rgba(56, 189, 248, 0.3);\n  border-top-color: #38bdf8;\n  border-radius: 50%;\n  animation: _ngcontent-%COMP%_spin 0.8s linear infinite;\n  display: inline-block;\n}\n.card-hero.card-prestaciones[_ngcontent-%COMP%] {\n  grid-column: span 12;\n  background:\n    radial-gradient(\n      circle at 80% 20%,\n      rgba(168, 85, 247, 0.08) 0%,\n      rgba(30, 41, 59, 0.8) 100%);\n  border: 1px solid rgba(168, 85, 247, 0.28);\n  position: relative;\n  overflow: hidden;\n}\n.card-hero.card-prestaciones[_ngcontent-%COMP%]::before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 3px;\n  background:\n    linear-gradient(\n      90deg,\n      #9333ea,\n      #c084fc,\n      #38bdf8);\n}\n.prestaciones-metrics-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 16px;\n  margin: 22px 0;\n}\n.actions-buttons-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.bar-prestaciones[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      90deg,\n      #9333ea,\n      #c084fc,\n      #a855f7);\n}\n.btn-preview-prestaciones[_ngcontent-%COMP%] {\n  background: rgba(168, 85, 247, 0.15);\n  color: #d8b4fe;\n  border: 1px solid rgba(168, 85, 247, 0.35);\n}\n.btn-preview-prestaciones[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(168, 85, 247, 0.28);\n  border-color: #c084fc;\n  color: #f3e8ff;\n  box-shadow: 0 4px 16px rgba(168, 85, 247, 0.25);\n}\n.btn-sync-prestaciones[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      #7e22ce 0%,\n      #9333ea 100%);\n  color: #ffffff;\n  border: none;\n  box-shadow: 0 4px 14px rgba(147, 51, 234, 0.3);\n}\n.btn-sync-prestaciones[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background:\n    linear-gradient(\n      135deg,\n      #6b21a8 0%,\n      #7e22ce 100%);\n  box-shadow: 0 6px 20px rgba(147, 51, 234, 0.45);\n}\n.btn-reconcile-action[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  background: rgba(14, 165, 233, 0.12);\n  color: #38bdf8;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n  padding: 10px 16px;\n  border-radius: 10px;\n  font-size: 0.88rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-reconcile-action[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(14, 165, 233, 0.22);\n  border-color: #38bdf8;\n  color: #e0f2fe;\n  box-shadow: 0 4px 14px rgba(56, 189, 248, 0.2);\n}\n.btn-reconcile-action[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.btn-export-excel-card[_ngcontent-%COMP%] {\n  background: rgba(16, 185, 129, 0.12);\n  color: #34d399;\n  border: 1px solid rgba(16, 185, 129, 0.3);\n}\n.btn-export-excel-card[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(16, 185, 129, 0.22);\n  border-color: #34d399;\n  color: #ffffff;\n  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.25);\n}\n.footer-actions-right[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.btn-modal-export-excel[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  background: rgba(16, 185, 129, 0.15);\n  color: #34d399;\n  border: 1px solid rgba(16, 185, 129, 0.4);\n  padding: 12px 22px;\n  border-radius: 10px;\n  font-size: 0.92rem;\n  font-weight: 700;\n  cursor: pointer;\n  transition: all 0.25s ease;\n  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.2);\n}\n.btn-modal-export-excel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(16, 185, 129, 0.28);\n  border-color: #34d399;\n  color: #ffffff;\n  transform: translateY(-1px);\n  box-shadow: 0 6px 18px rgba(16, 185, 129, 0.35);\n}\n.btn-modal-export-excel[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n}\n.search-actions-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.btn-excel-export[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  background: rgba(16, 185, 129, 0.12);\n  color: #34d399;\n  border: 1px solid rgba(16, 185, 129, 0.3);\n  padding: 8px 14px;\n  border-radius: 8px;\n  font-size: 0.82rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n}\n.btn-excel-export[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(16, 185, 129, 0.22);\n  border-color: #34d399;\n  color: #ffffff;\n}\n.btn-excel-export[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.header-prestaciones[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(88, 28, 135, 0.4) 0%,\n      rgba(15, 23, 42, 0.95) 100%);\n  border-bottom: 1px solid rgba(168, 85, 247, 0.25);\n}\n.spinner-purple[_ngcontent-%COMP%] {\n  border: 3px solid rgba(168, 85, 247, 0.2);\n  border-top-color: #c084fc;\n}\n.total-chip-prestaciones[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  background: rgba(168, 85, 247, 0.15);\n  border: 1px solid rgba(168, 85, 247, 0.35);\n  color: #e9d5ff;\n  padding: 6px 14px;\n  border-radius: 9999px;\n}\n.total-chip-prestaciones[_ngcontent-%COMP%]   .chip-label[_ngcontent-%COMP%] {\n  font-size: 0.82rem;\n  font-weight: 600;\n  color: #c084fc;\n}\n.total-chip-prestaciones[_ngcontent-%COMP%]   .chip-value[_ngcontent-%COMP%] {\n  font-size: 1.15rem;\n  font-weight: 800;\n  color: #ffffff;\n  margin-left: 2px;\n}\n.chip-ambulatorios[_ngcontent-%COMP%] {\n  border-color: rgba(56, 189, 248, 0.35);\n  color: #7dd3fc;\n}\n.chip-ambulatorios.type-chip-active[_ngcontent-%COMP%] {\n  background: rgba(14, 165, 233, 0.25);\n  border-color: #38bdf8;\n  color: #ffffff;\n}\n.chip-internados[_ngcontent-%COMP%] {\n  border-color: rgba(192, 132, 252, 0.35);\n  color: #d8b4fe;\n}\n.chip-internados.type-chip-active[_ngcontent-%COMP%] {\n  background: rgba(147, 51, 234, 0.25);\n  border-color: #c084fc;\n  color: #ffffff;\n}\n.highlight-neto[_ngcontent-%COMP%] {\n  color: #38bdf8;\n}\n.highlight-total[_ngcontent-%COMP%] {\n  color: #4ade80;\n}\n.badge-tipo-prestacion[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 3px 8px;\n  border-radius: 6px;\n  font-size: 0.75rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.04em;\n}\n.badges-tipo-stack[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 4px;\n}\n.badge-reimputacion[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 6px;\n  border-radius: 5px;\n  font-size: 0.68rem;\n  font-weight: 700;\n  letter-spacing: 0.03em;\n  background: rgba(168, 85, 247, 0.16);\n  color: #c084fc;\n  border: 1px solid rgba(168, 85, 247, 0.4);\n  white-space: nowrap;\n}\n.chip-reimputaciones[_ngcontent-%COMP%] {\n  background: rgba(168, 85, 247, 0.14);\n  color: #c084fc;\n  border-color: rgba(168, 85, 247, 0.4);\n  cursor: pointer;\n}\n.chip-reimputaciones[_ngcontent-%COMP%]:hover {\n  background: rgba(168, 85, 247, 0.25);\n  border-color: #c084fc;\n  color: #ffffff;\n}\n.chip-reimputaciones.type-chip-active[_ngcontent-%COMP%] {\n  background: #9333ea;\n  border-color: #a855f7;\n  color: #ffffff;\n  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.28);\n}\n.badge-tipo-amb[_ngcontent-%COMP%] {\n  background: rgba(14, 165, 233, 0.18);\n  color: #38bdf8;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n}\n.badge-tipo-int[_ngcontent-%COMP%] {\n  background: rgba(168, 85, 247, 0.18);\n  color: #c084fc;\n  border: 1px solid rgba(168, 85, 247, 0.3);\n}\n.td-cell-lead[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n.paciente-name[_ngcontent-%COMP%] {\n  font-weight: 600;\n  color: #f1f5f9;\n}\n.paciente-carnet[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  color: #94a3b8;\n  font-family: monospace;\n}\n.codigo-mono[_ngcontent-%COMP%] {\n  font-family: monospace;\n  font-weight: 700;\n  color: #38bdf8;\n  font-size: 0.82rem;\n}\n.descripcion-text[_ngcontent-%COMP%] {\n  font-size: 0.8rem;\n  color: #cbd5e1;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  max-width: 240px;\n  display: block;\n}\n.medico-name[_ngcontent-%COMP%] {\n  font-size: 0.82rem;\n  color: #e2e8f0;\n}\n.factura-badge[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 7px;\n  border-radius: 5px;\n  background: rgba(255, 255, 255, 0.08);\n  color: #cbd5e1;\n  font-family: monospace;\n  font-size: 0.78rem;\n  font-weight: 600;\n}\n.badge-vinc[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  font-size: 0.74rem;\n  font-weight: 700;\n}\n.badge-vinc-ok[_ngcontent-%COMP%] {\n  background: rgba(34, 197, 94, 0.15);\n  color: #4ade80;\n  border: 1px solid rgba(34, 197, 94, 0.3);\n}\n.badge-vinc-warn[_ngcontent-%COMP%] {\n  background: rgba(245, 158, 11, 0.15);\n  color: #fbbf24;\n  border: 1px solid rgba(245, 158, 11, 0.3);\n}\n.td-fecha[_ngcontent-%COMP%] {\n  color: #94a3b8;\n  font-size: 0.82rem;\n}\n.td-monto[_ngcontent-%COMP%] {\n  text-align: right;\n  font-family: monospace;\n  font-size: 0.85rem;\n  color: #cbd5e1;\n}\n.td-monto-bold[_ngcontent-%COMP%] {\n  font-weight: 700;\n  color: #4ade80;\n}\n.btn-confirm-prestaciones[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      #9333ea 0%,\n      #7e22ce 100%);\n  box-shadow: 0 4px 18px rgba(147, 51, 234, 0.4);\n}\n.btn-confirm-prestaciones[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background:\n    linear-gradient(\n      135deg,\n      #7e22ce 0%,\n      #6b21a8 100%);\n  box-shadow: 0 8px 24px rgba(147, 51, 234, 0.55);\n}\n@media (max-width: 1100px) {\n  .prestaciones-metrics-grid[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}\n@media (max-width: 768px) {\n  .card-health[_ngcontent-%COMP%], \n   .card-integrity[_ngcontent-%COMP%], \n   .card-shortcuts[_ngcontent-%COMP%] {\n    grid-column: span 12;\n  }\n  .shortcuts-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\n@media (max-width: 600px) {\n  .prestaciones-metrics-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\n.btn-refrescar-cambios[_ngcontent-%COMP%] {\n  background: rgba(99, 102, 241, 0.14);\n  color: #818cf8;\n  border: 1px solid rgba(129, 140, 248, 0.35);\n}\n.btn-refrescar-cambios[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(99, 102, 241, 0.25);\n  border-color: #818cf8;\n  color: #ffffff;\n  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.25);\n}\n.btn-historial-mod[_ngcontent-%COMP%] {\n  background: rgba(245, 158, 11, 0.12);\n  color: #fbbf24;\n  border: 1px solid rgba(251, 191, 36, 0.35);\n}\n.btn-historial-mod[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(245, 158, 11, 0.22);\n  border-color: #fbbf24;\n  color: #ffffff;\n  box-shadow: 0 4px 14px rgba(245, 158, 11, 0.22);\n}\n.badge-alertas-mod[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 7px;\n  border-radius: 999px;\n  background: #f59e0b;\n  color: #0f172a;\n  font-size: 0.74rem;\n  font-weight: 800;\n}\n.btn-refrescar-int-cero[_ngcontent-%COMP%] {\n  background: rgba(16, 185, 129, 0.14);\n  color: #34d399;\n  border: 1px solid rgba(52, 211, 153, 0.35);\n}\n.btn-refrescar-int-cero[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(16, 185, 129, 0.25);\n  border-color: #34d399;\n  color: #ffffff;\n  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.25);\n}\n.card-hero.card-equivalencias[_ngcontent-%COMP%] {\n  grid-column: 1 / -1;\n  border-color: rgba(20, 184, 166, 0.28);\n}\n.btn-admin-equivalencias[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      #0d9488 0%,\n      #0f766e 100%);\n  box-shadow: 0 4px 16px rgba(13, 148, 136, 0.35);\n}\n.btn-admin-equivalencias[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background:\n    linear-gradient(\n      135deg,\n      #0f766e 0%,\n      #115e59 100%);\n  box-shadow: 0 8px 22px rgba(13, 148, 136, 0.45);\n}\n.btn-sync-equivalencias[_ngcontent-%COMP%] {\n  background: rgba(20, 184, 166, 0.16);\n  color: #2dd4bf;\n  border: 1px solid rgba(45, 212, 191, 0.38);\n  box-shadow: none;\n}\n.btn-sync-equivalencias[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(20, 184, 166, 0.28);\n  color: #ffffff;\n  border-color: #2dd4bf;\n}\n.bar-equivalencias[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      90deg,\n      #0d9488,\n      #2dd4bf,\n      #0d9488);\n}\n.modal-dialog.modal-refresco-anual[_ngcontent-%COMP%] {\n  max-width: 1320px;\n}\n.header-refresco-cambios[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(99, 102, 241, 0.18) 0%,\n      rgba(30, 41, 59, 1) 100%);\n  border-bottom: 1px solid rgba(129, 140, 248, 0.25);\n}\n.refresco-scope-bar[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.09);\n  border-radius: 12px;\n  padding: 12px 16px;\n}\n.scope-options-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.scope-radio-chip[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  padding: 7px 14px;\n  border-radius: 9999px;\n  background: rgba(30, 41, 59, 0.9);\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  color: #cbd5e1;\n  font-size: 0.84rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.scope-radio-chip[_ngcontent-%COMP%]   input[type=radio][_ngcontent-%COMP%] {\n  accent-color: #38bdf8;\n  cursor: pointer;\n}\n.scope-radio-chip.active[_ngcontent-%COMP%] {\n  background: rgba(56, 189, 248, 0.16);\n  border-color: #38bdf8;\n  color: #ffffff;\n}\n.scope-month-select[_ngcontent-%COMP%] {\n  background: #1e293b;\n  color: #f8fafc;\n  border: 1px solid rgba(56, 189, 248, 0.45);\n  border-radius: 8px;\n  padding: 7px 12px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  outline: none;\n}\n.btn-simular-refresco[_ngcontent-%COMP%] {\n  padding: 9px 18px;\n  font-size: 0.86rem;\n}\n.refresco-info-note[_ngcontent-%COMP%] {\n  background: rgba(56, 189, 248, 0.08);\n  border: 1px solid rgba(56, 189, 248, 0.22);\n  color: #cbd5e1;\n  border-radius: 10px;\n  padding: 10px 14px;\n  font-size: 0.81rem;\n  line-height: 1.45;\n}\n.refresco-info-note[_ngcontent-%COMP%]   code[_ngcontent-%COMP%] {\n  background: rgba(15, 23, 42, 0.8);\n  color: #7dd3fc;\n  padding: 1px 5px;\n  border-radius: 4px;\n}\n.refresco-error-banner[_ngcontent-%COMP%] {\n  background: rgba(239, 68, 68, 0.14);\n  border: 1px solid rgba(248, 113, 113, 0.4);\n  color: #fecaca;\n  padding: 10px 14px;\n  border-radius: 10px;\n  font-size: 0.85rem;\n  font-weight: 600;\n}\n.refresco-initial-state[_ngcontent-%COMP%] {\n  text-align: center;\n  padding: 36px 20px;\n  background: rgba(15, 23, 42, 0.45);\n  border: 1px dashed rgba(148, 163, 184, 0.3);\n  border-radius: 14px;\n}\n.initial-icon[_ngcontent-%COMP%] {\n  font-size: 2rem;\n  margin-bottom: 8px;\n}\n.initial-title[_ngcontent-%COMP%] {\n  margin: 0 0 6px 0;\n  font-size: 0.96rem;\n  color: #f1f5f9;\n}\n.initial-sub[_ngcontent-%COMP%] {\n  font-size: 0.82rem;\n  color: #94a3b8;\n}\n.refresco-kpis-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));\n  gap: 10px;\n}\n.refresco-kpi-card[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  border-radius: 12px;\n  padding: 10px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n.refresco-kpi-card.kpi-ok[_ngcontent-%COMP%] {\n  border-color: rgba(16, 185, 129, 0.35);\n  background: rgba(16, 185, 129, 0.08);\n}\n.refresco-kpi-card.kpi-nc[_ngcontent-%COMP%] {\n  border-color: rgba(245, 158, 11, 0.38);\n  background: rgba(245, 158, 11, 0.08);\n}\n.kpi-lbl[_ngcontent-%COMP%] {\n  font-size: 0.74rem;\n  color: #94a3b8;\n  font-weight: 600;\n  text-transform: uppercase;\n}\n.kpi-val[_ngcontent-%COMP%] {\n  font-size: 1.15rem;\n  color: #ffffff;\n  font-weight: 800;\n}\n.kpi-val-mono[_ngcontent-%COMP%] {\n  font-size: 0.92rem;\n  font-family: monospace;\n}\n.kpi-hint[_ngcontent-%COMP%] {\n  font-size: 0.74rem;\n  color: #94a3b8;\n}\n.refresco-truncado-banner[_ngcontent-%COMP%] {\n  background: rgba(245, 158, 11, 0.14);\n  border: 1px solid rgba(251, 191, 36, 0.4);\n  color: #fde68a;\n  padding: 9px 14px;\n  border-radius: 10px;\n  font-size: 0.81rem;\n}\n.refresco-filters-panel[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  border-radius: 12px;\n  padding: 12px 14px;\n}\n.refresco-filters-top-row[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.refresco-inputs-row[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.refresco-filter-input-box[_ngcontent-%COMP%] {\n  position: relative;\n  flex: 1;\n  min-width: 220px;\n}\n.filter-mini-icon[_ngcontent-%COMP%] {\n  position: absolute;\n  left: 11px;\n  top: 50%;\n  transform: translateY(-50%);\n  font-size: 0.85rem;\n  pointer-events: none;\n}\n.input-refresco-filter[_ngcontent-%COMP%] {\n  width: 100%;\n  box-sizing: border-box;\n  background: #1e293b;\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  color: #f8fafc;\n  padding: 8px 30px 8px 34px;\n  border-radius: 8px;\n  font-size: 0.83rem;\n  outline: none;\n}\n.input-refresco-filter[_ngcontent-%COMP%]:focus {\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.15);\n}\n.btn-clear-mini[_ngcontent-%COMP%] {\n  position: absolute;\n  right: 8px;\n  top: 50%;\n  transform: translateY(-50%);\n  background: transparent;\n  border: none;\n  color: #94a3b8;\n  cursor: pointer;\n  font-size: 0.8rem;\n}\n.btn-refresco-clear-all[_ngcontent-%COMP%] {\n  background: rgba(148, 163, 184, 0.12);\n  color: #cbd5e1;\n  border: 1px solid rgba(148, 163, 184, 0.25);\n  border-radius: 8px;\n  padding: 8px 12px;\n  font-size: 0.8rem;\n  font-weight: 600;\n  cursor: pointer;\n  white-space: nowrap;\n}\n.btn-refresco-clear-all[_ngcontent-%COMP%]:hover {\n  background: rgba(148, 163, 184, 0.22);\n  color: #ffffff;\n}\n.refresco-campos-checkboxes[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  border-top: 1px solid rgba(255, 255, 255, 0.08);\n  padding-top: 10px;\n}\n.campos-cb-header[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  font-size: 0.78rem;\n  color: #94a3b8;\n}\n.campos-cb-title[_ngcontent-%COMP%] {\n  font-weight: 700;\n  color: #cbd5e1;\n  text-transform: uppercase;\n  font-size: 0.72rem;\n}\n.btn-link-cb[_ngcontent-%COMP%] {\n  background: none;\n  border: none;\n  color: #38bdf8;\n  font-size: 0.78rem;\n  font-weight: 600;\n  cursor: pointer;\n  padding: 0;\n}\n.btn-link-cb[_ngcontent-%COMP%]:hover {\n  text-decoration: underline;\n}\n.campos-cb-count[_ngcontent-%COMP%] {\n  margin-left: auto;\n  color: #94a3b8;\n}\n.campos-cb-count[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #ffffff;\n}\n.campos-cb-list[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 7px;\n}\n.campo-checkbox-pill[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  background: rgba(30, 41, 59, 0.85);\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  color: #94a3b8;\n  font-size: 0.76rem;\n  font-weight: 600;\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n  transition: all 0.15s ease;\n}\n.campo-checkbox-pill[_ngcontent-%COMP%]   input[type=checkbox][_ngcontent-%COMP%] {\n  accent-color: #818cf8;\n  cursor: pointer;\n}\n.campo-checkbox-pill.checked[_ngcontent-%COMP%] {\n  background: rgba(99, 102, 241, 0.2);\n  border-color: rgba(129, 140, 248, 0.6);\n  color: #e0e7ff;\n}\n.cb-badge[_ngcontent-%COMP%] {\n  background: rgba(15, 23, 42, 0.7);\n  color: #cbd5e1;\n  padding: 1px 6px;\n  border-radius: 9999px;\n  font-size: 0.7rem;\n}\n.refresco-sim-table-wrap[_ngcontent-%COMP%] {\n  max-height: 360px;\n}\n.refresco-sim-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%] {\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n  transition: color 0.15s ease, background 0.15s ease;\n}\n.refresco-sim-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%]:hover {\n  color: #ffffff;\n  background: #273549;\n}\n.sort-indicator[_ngcontent-%COMP%] {\n  display: inline-block;\n  margin-left: 4px;\n  font-size: 0.72rem;\n  opacity: 0.75;\n}\n.refresco-sim-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr.row-con-nc[_ngcontent-%COMP%] {\n  background: rgba(245, 158, 11, 0.06);\n}\n.badge-estado-sim[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 9999px;\n  font-size: 0.72rem;\n  font-weight: 700;\n}\n.badge-sim-ok[_ngcontent-%COMP%] {\n  background: rgba(16, 185, 129, 0.18);\n  color: #34d399;\n  border: 1px solid rgba(52, 211, 153, 0.35);\n}\n.badge-sim-nc[_ngcontent-%COMP%] {\n  background: rgba(245, 158, 11, 0.2);\n  color: #fbbf24;\n  border: 1px solid rgba(251, 191, 36, 0.4);\n}\n.td-paciente-clip[_ngcontent-%COMP%], \n.td-prest-clip[_ngcontent-%COMP%] {\n  max-width: 210px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.desc-prest-mini[_ngcontent-%COMP%] {\n  color: #94a3b8;\n  font-size: 0.75rem;\n  margin-left: 6px;\n}\n.campo-chip[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 7px;\n  border-radius: 6px;\n  background: rgba(99, 102, 241, 0.18);\n  color: #c7d2fe;\n  font-family: monospace;\n  font-size: 0.74rem;\n  font-weight: 700;\n}\n.val-previo-sim[_ngcontent-%COMP%] {\n  color: #94a3b8;\n  text-decoration: line-through;\n  font-family: monospace;\n}\n.val-nuevo-sim[_ngcontent-%COMP%] {\n  color: #4ade80;\n  font-weight: 700;\n  font-family: monospace;\n}\n.refresco-sin-cambios-ok[_ngcontent-%COMP%] {\n  text-align: center;\n  padding: 28px 18px;\n  background: rgba(16, 185, 129, 0.1);\n  border: 1px solid rgba(16, 185, 129, 0.3);\n  color: #a7f3d0;\n  border-radius: 12px;\n  font-weight: 600;\n}\n.card-hero.card-reportes-debitos[_ngcontent-%COMP%] {\n  grid-column: span 12;\n  background:\n    radial-gradient(\n      circle at 85% 20%,\n      rgba(16, 185, 129, 0.1) 0%,\n      rgba(30, 41, 59, 0.78) 100%);\n  border: 1px solid rgba(16, 185, 129, 0.3);\n  position: relative;\n  overflow: hidden;\n}\n.card-hero.card-reportes-debitos[_ngcontent-%COMP%]::before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 3px;\n  background:\n    linear-gradient(\n      90deg,\n      #10b981,\n      #0ea5e9,\n      #38bdf8);\n}\n.badge-reporte-admin[_ngcontent-%COMP%] {\n  font-size: 0.74rem;\n  font-weight: 700;\n  letter-spacing: 0.04em;\n  text-transform: uppercase;\n  padding: 5px 12px;\n  border-radius: 999px;\n  background: rgba(16, 185, 129, 0.15);\n  border: 1px solid rgba(16, 185, 129, 0.35);\n  color: #6ee7b7;\n  white-space: nowrap;\n}\n.reportes-actions-row[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  flex-wrap: wrap;\n}\n.reportes-highlights[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n.reporte-pill[_ngcontent-%COMP%] {\n  font-size: 0.78rem;\n  color: #cbd5e1;\n  background: rgba(15, 23, 42, 0.55);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  padding: 5px 10px;\n  border-radius: 8px;\n}\n.btn-extraer-debitos[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  background:\n    linear-gradient(\n      135deg,\n      #0d5c3a,\n      #059669);\n  color: #ffffff;\n  border: 1px solid rgba(110, 231, 183, 0.35);\n  padding: 12px 22px;\n  border-radius: 10px;\n  font-size: 0.92rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 6px 18px rgba(5, 150, 105, 0.3);\n  transition:\n    transform 0.2s ease,\n    box-shadow 0.2s ease,\n    background 0.2s ease;\n}\n.btn-extraer-debitos[_ngcontent-%COMP%]:hover {\n  transform: translateY(-2px);\n  background:\n    linear-gradient(\n      135deg,\n      #065f46,\n      #10b981);\n  box-shadow: 0 10px 24px rgba(16, 185, 129, 0.38);\n}\n[_nghost-%COMP%] {\n  background: #0b0f19;\n  color: #e2e8f0;\n  padding: 28px 32px 56px 32px;\n  font-family:\n    Inter,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    "Helvetica Neue",\n    Arial,\n    sans-serif;\n}\n.ac-sprite[_ngcontent-%COMP%] {\n  position: absolute;\n  width: 0;\n  height: 0;\n  overflow: hidden;\n}\n.ac-ico[_ngcontent-%COMP%] {\n  width: 15px;\n  height: 15px;\n  flex: none;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n.ac-ico-lg[_ngcontent-%COMP%] {\n  width: 18px;\n  height: 18px;\n}\n.ac-spin[_ngcontent-%COMP%] {\n  animation: _ngcontent-%COMP%_ac-rotate 0.9s linear infinite;\n}\n@keyframes _ngcontent-%COMP%_ac-rotate {\n  to {\n    transform: rotate(360deg);\n  }\n}\n.ac-num[_ngcontent-%COMP%] {\n  font-variant-numeric: tabular-nums;\n}\n.ac-mono[_ngcontent-%COMP%] {\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    Consolas,\n    monospace;\n  font-variant-numeric: tabular-nums;\n}\n.ac-text-amber[_ngcontent-%COMP%] {\n  color: #fbbf24 !important;\n}\n.ac-text-emerald[_ngcontent-%COMP%] {\n  color: #34d399 !important;\n}\n.ac-text-muted[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n  font-weight: 500 !important;\n}\n.ac-header[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n  padding-bottom: 24px;\n}\n.ac-eyebrow[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 10px;\n  border-radius: 6px;\n  background: rgba(8, 47, 73, 0.5);\n  border: 1px solid rgba(7, 89, 133, 0.6);\n  color: #7dd3fc;\n  font-size: 11px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n}\n.ac-h1[_ngcontent-%COMP%] {\n  margin: 8px 0 0;\n  font-size: 1.5rem;\n  line-height: 2rem;\n  font-weight: 700;\n  color: #f1f5f9;\n}\n.ac-lead[_ngcontent-%COMP%] {\n  margin: 4px 0 0;\n  max-width: 42rem;\n  font-size: 12px;\n  line-height: 1.5;\n  color: #94a3b8;\n}\n.ac-header-controls[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n.ac-year-control[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 6px 12px;\n  background: #111827;\n  border: 1px solid #1e293b;\n  border-radius: 8px;\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-select[_ngcontent-%COMP%] {\n  background: transparent;\n  border: 0;\n  color: #f1f5f9;\n  font-size: 12px;\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n  cursor: pointer;\n}\n.ac-select[_ngcontent-%COMP%]:focus {\n  outline: none;\n}\n.ac-select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%] {\n  background: #111827;\n  color: #f1f5f9;\n}\n.ac-select[_ngcontent-%COMP%]:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n.ac-banner[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  margin-bottom: 16px;\n  padding: 10px 14px;\n  border-radius: 8px;\n  font-size: 12px;\n  border: 1px solid;\n}\n.ac-banner-text[_ngcontent-%COMP%] {\n  flex: 1;\n}\n.ac-banner-error[_ngcontent-%COMP%] {\n  background: rgba(76, 5, 25, 0.4);\n  border-color: rgba(159, 18, 57, 0.6);\n  color: #fda4af;\n}\n.ac-banner-success[_ngcontent-%COMP%] {\n  background: rgba(2, 44, 34, 0.4);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #6ee7b7;\n}\n.ac-banner-btn[_ngcontent-%COMP%] {\n  background: transparent;\n  border: 1px solid rgba(159, 18, 57, 0.7);\n  color: #fda4af;\n  font-size: 12px;\n  font-weight: 500;\n  padding: 4px 12px;\n  border-radius: 6px;\n  cursor: pointer;\n}\n.ac-banner-btn[_ngcontent-%COMP%]:hover {\n  background: rgba(159, 18, 57, 0.25);\n}\n.ac-stack[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 20px;\n}\n.ac-grid-2[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 20px;\n}\n.ac-col[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 20px;\n  min-width: 0;\n}\n.ac-grid-3[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n  margin-top: 16px;\n}\n.ac-grid-kpi-3[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n  margin-top: 16px;\n}\n.ac-grid-kpi-4[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n  margin-top: 16px;\n}\n.ac-grid-kpi-2[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 12px;\n  margin-top: 16px;\n}\n@media (min-width: 640px) {\n  .ac-grid-3[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(3, 1fr);\n  }\n  .ac-grid-kpi-4[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}\n@media (min-width: 768px) {\n  .ac-grid-kpi-3[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(3, 1fr);\n  }\n}\n@media (min-width: 1024px) {\n  .ac-grid-2[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n  .ac-grid-2-start[_ngcontent-%COMP%] {\n    align-items: start;\n  }\n  .ac-grid-kpi-4[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(4, 1fr);\n  }\n}\n@media (max-width: 480px) {\n  .ac-grid-kpi-2[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\n.ac-card[_ngcontent-%COMP%] {\n  position: relative;\n  background: #111827;\n  border: 1px solid #1e293b;\n  border-radius: 12px;\n  padding: 20px;\n  box-shadow: none;\n  min-width: 0;\n}\n.ac-card[_ngcontent-%COMP%]::before, \n.ac-card[_ngcontent-%COMP%]::after {\n  content: none;\n}\n.ac-card-head[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n}\n.ac-card-title[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 14px;\n  font-weight: 600;\n  line-height: 1.35;\n  color: #f1f5f9;\n}\n.ac-card-sub[_ngcontent-%COMP%] {\n  margin: 4px 0 0;\n  font-size: 12px;\n  line-height: 1.5;\n  color: #94a3b8;\n}\n.ac-badge[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex: none;\n  white-space: nowrap;\n  padding: 2px 10px;\n  border-radius: 6px;\n  font-size: 11px;\n  font-weight: 600;\n  background: rgba(30, 41, 59, 0.6);\n  border: 1px solid #334155;\n  color: #cbd5e1;\n}\n.ac-dot[_ngcontent-%COMP%] {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n  flex: none;\n}\n.ac-badge-ok[_ngcontent-%COMP%] {\n  background: rgba(2, 44, 34, 0.6);\n  border-color: rgba(4, 120, 87, 0.5);\n  color: #6ee7b7;\n}\n.ac-badge-warn[_ngcontent-%COMP%] {\n  background: rgba(69, 26, 3, 0.5);\n  border-color: rgba(180, 83, 9, 0.5);\n  color: #fcd34d;\n}\n.ac-badge-error[_ngcontent-%COMP%] {\n  background: rgba(76, 5, 25, 0.6);\n  border-color: rgba(190, 18, 60, 0.5);\n  color: #fda4af;\n}\n.ac-badge-loading[_ngcontent-%COMP%] {\n  background: rgba(30, 41, 59, 0.6);\n  border-color: #334155;\n  color: #94a3b8;\n}\n.ac-badge-loading[_ngcontent-%COMP%]   .ac-dot[_ngcontent-%COMP%] {\n  animation: _ngcontent-%COMP%_ac-pulse 1.2s ease-in-out infinite;\n}\n.ac-badge-neutral[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n.ac-badge-neutral[_ngcontent-%COMP%]   .ac-dot[_ngcontent-%COMP%] {\n  display: none;\n}\n@keyframes _ngcontent-%COMP%_ac-pulse {\n  50% {\n    opacity: 0.3;\n  }\n}\n.ac-kpi[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  background: rgba(11, 15, 25, 0.7);\n  border: 1px solid rgba(30, 41, 59, 0.8);\n  border-radius: 8px;\n  padding: 14px;\n}\n.ac-kpi-label[_ngcontent-%COMP%] {\n  font-size: 11px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  color: #94a3b8;\n}\n.ac-kpi-value[_ngcontent-%COMP%] {\n  margin-top: 6px;\n  font-size: 1.25rem;\n  line-height: 1.75rem;\n  font-weight: 700;\n  color: #f1f5f9;\n}\n.ac-kpi-value-sm[_ngcontent-%COMP%] {\n  font-size: 1rem;\n  line-height: 1.75rem;\n  font-weight: 600;\n}\n.ac-kpi-hint[_ngcontent-%COMP%] {\n  margin-top: 4px;\n  font-size: 11px;\n  line-height: 1.45;\n  color: #94a3b8;\n}\n.ac-kpi-hint[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #cbd5e1;\n  font-weight: 600;\n}\n.ac-kpi-warn[_ngcontent-%COMP%] {\n  background: rgba(69, 26, 3, 0.2);\n  border-color: rgba(180, 83, 9, 0.5);\n}\n.ac-health-msg[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin-top: 16px;\n  padding: 8px 12px;\n  border-radius: 8px;\n  font-size: 12px;\n  border: 1px solid;\n}\n.ac-health-ok[_ngcontent-%COMP%] {\n  background: rgba(2, 44, 34, 0.3);\n  border-color: rgba(6, 95, 70, 0.4);\n  color: #6ee7b7;\n}\n.ac-health-fail[_ngcontent-%COMP%] {\n  background: rgba(76, 5, 25, 0.3);\n  border-color: rgba(159, 18, 57, 0.4);\n  color: #fda4af;\n}\n.ac-specs[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 10px;\n  margin-top: 12px;\n}\n.ac-spec[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n  background: rgba(11, 15, 25, 0.7);\n  border: 1px solid rgba(30, 41, 59, 0.8);\n  border-radius: 8px;\n  padding: 8px 12px;\n  font-size: 12px;\n}\n.ac-spec-label[_ngcontent-%COMP%] {\n  color: #94a3b8;\n  white-space: nowrap;\n}\n.ac-spec-value[_ngcontent-%COMP%] {\n  color: #e2e8f0;\n  font-weight: 600;\n  text-align: right;\n  min-width: 0;\n}\n.ac-btn[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 1.25;\n  padding: 8px 16px;\n  border-radius: 8px;\n  border: 1px solid transparent;\n  cursor: pointer;\n  transition:\n    background-color 0.15s,\n    border-color 0.15s,\n    color 0.15s;\n}\n.ac-btn[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.ac-btn[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #38bdf8;\n  outline-offset: 2px;\n}\n.ac-btn-primary[_ngcontent-%COMP%] {\n  background: #2563eb;\n  color: #fff;\n}\n.ac-btn-primary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #3b82f6;\n}\n.ac-btn-emerald[_ngcontent-%COMP%] {\n  background: #059669;\n  color: #fff;\n}\n.ac-btn-emerald[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #10b981;\n}\n.ac-btn-secondary[_ngcontent-%COMP%] {\n  background: rgba(30, 41, 59, 0.8);\n  border-color: #334155;\n  color: #e2e8f0;\n}\n.ac-btn-secondary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #334155;\n}\n.ac-btn-surface[_ngcontent-%COMP%] {\n  background: #111827;\n  border-color: #1e293b;\n  color: #e2e8f0;\n  padding: 8px 14px;\n}\n.ac-btn-surface[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #1e293b;\n}\n.ac-btn-tech[_ngcontent-%COMP%] {\n  background: rgba(11, 15, 25, 0.8);\n  border-color: #1e293b;\n  color: #cbd5e1;\n  padding: 6px 12px;\n}\n.ac-btn-tech[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #1e293b;\n}\n.ac-btn-caution[_ngcontent-%COMP%] {\n  background: rgba(69, 26, 3, 0.25);\n  border-color: rgba(180, 83, 9, 0.5);\n  color: #fcd34d;\n  padding: 6px 12px;\n}\n.ac-btn-caution[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: rgba(69, 26, 3, 0.45);\n}\n.ac-btn-compact[_ngcontent-%COMP%] {\n  background: rgba(30, 41, 59, 0.8);\n  border-color: #334155;\n  color: #e2e8f0;\n  padding: 6px 10px;\n  border-radius: 6px;\n}\n.ac-btn-compact[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #334155;\n}\n.ac-btn-block[_ngcontent-%COMP%] {\n  width: 100%;\n  margin-top: 10px;\n}\n.ac-actions[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n  margin-top: 16px;\n}\n.ac-actions-tight[_ngcontent-%COMP%] {\n  gap: 8px;\n  margin-top: 0;\n}\n.ac-actions-stack[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin-top: 16px;\n}\n.ac-actions-stack[_ngcontent-%COMP%]    > .ac-actions[_ngcontent-%COMP%] {\n  margin-top: 0;\n}\n.ac-pill-count[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  background: #f59e0b;\n  color: #020617;\n  font-size: 10px;\n  font-weight: 700;\n  padding: 1px 6px;\n  border-radius: 999px;\n  line-height: 1.3;\n}\n.ac-progress[_ngcontent-%COMP%] {\n  margin-top: 16px;\n}\n.ac-progress-track[_ngcontent-%COMP%] {\n  height: 3px;\n  background: #1e293b;\n  border-radius: 999px;\n  overflow: hidden;\n}\n.ac-progress-bar[_ngcontent-%COMP%] {\n  height: 100%;\n  width: 35%;\n  background: #3b82f6;\n  border-radius: 999px;\n  animation: _ngcontent-%COMP%_ac-slide 1.3s ease-in-out infinite;\n}\n@keyframes _ngcontent-%COMP%_ac-slide {\n  0% {\n    transform: translateX(-100%);\n  }\n  100% {\n    transform: translateX(300%);\n  }\n}\n.ac-progress-caption[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin: 8px 0 0;\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-note[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  margin-top: 16px;\n  padding-top: 12px;\n  border-top: 1px solid rgba(30, 41, 59, 0.8);\n  font-size: 12px;\n  line-height: 1.5;\n  color: #94a3b8;\n}\n.ac-note[_ngcontent-%COMP%]   .ac-ico[_ngcontent-%COMP%] {\n  margin-top: 2px;\n}\n.ac-note[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #cbd5e1;\n  font-weight: 600;\n}\n.ac-note[_ngcontent-%COMP%]   code[_ngcontent-%COMP%] {\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    Consolas,\n    monospace;\n  font-size: 11px;\n  background: rgba(30, 41, 59, 0.7);\n  color: #cbd5e1;\n  padding: 1px 5px;\n  border-radius: 4px;\n}\n.ac-pills[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  margin-top: 16px;\n}\n.ac-pill[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 10px;\n  background: rgba(11, 15, 25, 0.8);\n  border: 1px solid #1e293b;\n  border-radius: 6px;\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-pill[_ngcontent-%COMP%]   .ac-ico[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n.ac-shortcuts[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n  margin-top: 12px;\n}\n@media (min-width: 640px) {\n  .ac-shortcuts[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr 1fr;\n  }\n}\n.ac-shortcut[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  text-align: left;\n  font-family: inherit;\n  padding: 14px;\n  cursor: pointer;\n  color: inherit;\n  background: rgba(11, 15, 25, 0.7);\n  border: 1px solid #1e293b;\n  border-radius: 8px;\n  transition: background-color 0.15s, border-color 0.15s;\n}\n.ac-shortcut[_ngcontent-%COMP%]:hover {\n  background: rgba(30, 41, 59, 0.7);\n  border-color: #334155;\n}\n.ac-shortcut[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #38bdf8;\n  outline-offset: 2px;\n}\n.ac-shortcut-lead[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n.ac-shortcut-text[_ngcontent-%COMP%] {\n  flex: 1;\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n.ac-shortcut-text[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 13px;\n  font-weight: 600;\n  color: #f1f5f9;\n}\n.ac-shortcut-text[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 11px;\n  line-height: 1.4;\n  color: #94a3b8;\n}\n.ac-shortcut-arrow[_ngcontent-%COMP%] {\n  color: #64748b;\n  transition: transform 0.15s, color 0.15s;\n}\n.ac-shortcut[_ngcontent-%COMP%]:hover   .ac-shortcut-arrow[_ngcontent-%COMP%] {\n  color: #e2e8f0;\n  transform: translateX(2px);\n}\n@media (max-width: 640px) {\n  [_nghost-%COMP%] {\n    padding: 20px 16px 40px;\n  }\n  .ac-card-head[_ngcontent-%COMP%] {\n    flex-direction: column;\n  }\n}\n.ac-ico-sm[_ngcontent-%COMP%] {\n  width: 14px;\n  height: 14px;\n}\n.ac-ico-xs[_ngcontent-%COMP%] {\n  width: 13px;\n  height: 13px;\n}\n.ac-ico-2xs[_ngcontent-%COMP%] {\n  width: 11px;\n  height: 11px;\n}\n.ac-text-sky[_ngcontent-%COMP%] {\n  color: #38bdf8 !important;\n}\n.ac-nowrap[_ngcontent-%COMP%] {\n  white-space: nowrap;\n}\n.ac-truncate[_ngcontent-%COMP%] {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ac-line-clamp-1[_ngcontent-%COMP%] {\n  display: -webkit-box;\n  -webkit-line-clamp: 1;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n}\n.ac-m-backdrop[_ngcontent-%COMP%] {\n  background: rgba(2, 6, 23, 0.78);\n  -webkit-backdrop-filter: blur(6px);\n  backdrop-filter: blur(6px);\n  padding: 16px;\n}\n.ac-m-dialog[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border: 1px solid #1e293b;\n  border-radius: 12px;\n  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);\n  max-width: 72rem;\n  width: 100%;\n  display: flex;\n  flex-direction: column;\n  max-height: 90vh;\n  overflow: hidden;\n  color: #e2e8f0;\n  animation: _ngcontent-%COMP%_modal-enter 0.2s cubic-bezier(0.16, 1, 0.3, 1);\n}\n.ac-m-header[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n  padding: 16px 24px;\n  background: #111827;\n  border-bottom: 1px solid #1e293b;\n  flex: none;\n}\n.ac-m-title-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  min-width: 0;\n}\n.ac-m-icon-box[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 8px;\n  border-radius: 8px;\n  background: rgba(30, 41, 59, 0.8);\n  border: 1px solid #334155;\n  color: #cbd5e1;\n  flex: none;\n}\n.ac-m-title[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.125rem;\n  line-height: 1.5rem;\n  font-weight: 600;\n  color: #f1f5f9;\n}\n.ac-m-subtitle[_ngcontent-%COMP%] {\n  display: block;\n  margin-top: 2px;\n  font-size: 12px;\n  line-height: 1.4;\n  color: #94a3b8;\n}\n.ac-m-close[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 6px;\n  border-radius: 8px;\n  border: 0;\n  background: transparent;\n  color: #94a3b8;\n  cursor: pointer;\n  transition: background-color 0.15s, color 0.15s;\n  flex: none;\n}\n.ac-m-close[_ngcontent-%COMP%]:hover {\n  background: #1e293b;\n  color: #e2e8f0;\n}\n.ac-m-close[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #38bdf8;\n  outline-offset: 2px;\n}\n.ac-m-loading[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 56px 24px;\n  text-align: center;\n  gap: 10px;\n}\n.ac-m-spinner[_ngcontent-%COMP%] {\n  width: 32px;\n  height: 32px;\n  border-radius: 50%;\n  border: 2.5px solid #1e293b;\n  border-top-color: #3b82f6;\n  animation: _ngcontent-%COMP%_ac-rotate 0.8s linear infinite;\n}\n.ac-m-loading-text[_ngcontent-%COMP%] {\n  margin: 4px 0 0;\n  font-size: 13px;\n  font-weight: 500;\n  color: #e2e8f0;\n}\n.ac-m-loading-sub[_ngcontent-%COMP%] {\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-m-body[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  flex: 1;\n  min-height: 0;\n  overflow: hidden;\n}\n.ac-m-summary[_ngcontent-%COMP%] {\n  margin: 16px 24px 0;\n  padding: 12px 16px;\n  background: #111827;\n  border: 1px solid #1e293b;\n  border-radius: 12px;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px 16px;\n  flex: none;\n}\n.ac-m-total[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: baseline;\n}\n.ac-m-total-label[_ngcontent-%COMP%] {\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-m-total-value[_ngcontent-%COMP%] {\n  margin-left: 6px;\n  font-size: 1.125rem;\n  line-height: 1.5rem;\n  font-weight: 700;\n  color: #f1f5f9;\n}\n.ac-m-chips[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  flex: 1;\n}\n.ac-m-chip[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 12px;\n  border-radius: 9999px;\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 1.4;\n  background: #0b0f19;\n  border: 1px solid #1e293b;\n  color: #cbd5e1;\n  cursor: pointer;\n  transition:\n    background-color 0.15s,\n    border-color 0.15s,\n    color 0.15s;\n}\n.ac-m-chip[_ngcontent-%COMP%]:hover {\n  background: #1e293b;\n}\n.ac-m-chip.ac-m-chip-active[_ngcontent-%COMP%] {\n  background: #2563eb;\n  border-color: #2563eb;\n  color: #ffffff;\n}\n.ac-m-chip.ac-m-chip-active[_ngcontent-%COMP%]:hover {\n  background: #3b82f6;\n}\n.ac-m-totals[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 20px;\n}\n.ac-m-tot-item[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-end;\n}\n.ac-m-tot-lbl[_ngcontent-%COMP%] {\n  font-size: 10px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  color: #94a3b8;\n}\n.ac-m-tot-val[_ngcontent-%COMP%] {\n  font-size: 14px;\n  font-weight: 700;\n  line-height: 1.35;\n}\n.ac-m-search-row[_ngcontent-%COMP%] {\n  margin: 12px 24px 0;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex: none;\n}\n.ac-m-search-wrap[_ngcontent-%COMP%] {\n  position: relative;\n  flex: 1;\n  min-width: 280px;\n  display: flex;\n  align-items: center;\n}\n.ac-m-search-ico[_ngcontent-%COMP%] {\n  position: absolute;\n  left: 12px;\n  color: #64748b;\n  pointer-events: none;\n}\n.ac-m-search-input[_ngcontent-%COMP%] {\n  width: 100%;\n  background: #0b0f19;\n  border: 1px solid #1e293b;\n  color: #f1f5f9;\n  font-family: inherit;\n  font-size: 12px;\n  line-height: 1.4;\n  border-radius: 8px;\n  padding: 8px 32px 8px 36px;\n  transition: border-color 0.15s;\n}\n.ac-m-search-input[_ngcontent-%COMP%]::placeholder {\n  color: #64748b;\n}\n.ac-m-search-input[_ngcontent-%COMP%]:focus {\n  outline: none;\n  border-color: #3b82f6;\n}\n.ac-m-search-clear[_ngcontent-%COMP%] {\n  position: absolute;\n  right: 8px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 4px;\n  border: 0;\n  border-radius: 4px;\n  background: transparent;\n  color: #94a3b8;\n  cursor: pointer;\n}\n.ac-m-search-clear[_ngcontent-%COMP%]:hover {\n  color: #f1f5f9;\n  background: #1e293b;\n}\n.ac-m-count[_ngcontent-%COMP%] {\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-m-count[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #e2e8f0;\n  font-weight: 600;\n}\n.ac-m-table-wrap[_ngcontent-%COMP%] {\n  position: relative;\n  margin: 12px 24px 0;\n  flex: 1;\n  min-height: 160px;\n  overflow-y: auto;\n  overflow-x: auto;\n  border-radius: 12px;\n  border: 1px solid #1e293b;\n  background: #0f172a;\n}\n.ac-m-table-loading[_ngcontent-%COMP%] {\n  opacity: 0.7;\n}\n.ac-m-table-overlay[_ngcontent-%COMP%] {\n  position: sticky;\n  top: 0;\n  z-index: 5;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  padding: 8px 12px;\n  background: rgba(15, 23, 42, 0.92);\n  border-bottom: 1px solid #1e293b;\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-m-mini-spinner[_ngcontent-%COMP%] {\n  width: 14px;\n  height: 14px;\n  border-radius: 50%;\n  border: 2px solid #334155;\n  border-top-color: #3b82f6;\n  animation: _ngcontent-%COMP%_ac-rotate 0.8s linear infinite;\n}\n.ac-m-table[_ngcontent-%COMP%] {\n  width: 100%;\n  border-collapse: collapse;\n  table-layout: auto;\n}\n.ac-m-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  position: sticky;\n  top: 0;\n  z-index: 3;\n  background: #131c31;\n  border-bottom: 1px solid #1e293b;\n  padding: 10px 10px;\n  text-align: left;\n  font-size: 11px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.05em;\n  color: #94a3b8;\n  white-space: nowrap;\n}\n.ac-m-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%]   th.text-right[_ngcontent-%COMP%], \n.ac-m-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td.text-right[_ngcontent-%COMP%] {\n  text-align: right;\n}\n.ac-m-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%] {\n  border-bottom: 1px solid rgba(30, 41, 59, 0.6);\n  transition: background-color 0.12s;\n}\n.ac-m-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(odd) {\n  background: #0f172a;\n}\n.ac-m-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even) {\n  background: rgba(19, 28, 49, 0.6);\n}\n.ac-m-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover {\n  background: rgba(30, 41, 59, 0.4);\n}\n.ac-m-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  padding: 10px 10px;\n  vertical-align: middle;\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-m-table-comp[_ngcontent-%COMP%]   .col-comp-cob[_ngcontent-%COMP%] {\n  min-width: 150px;\n  max-width: 240px;\n}\n.ac-cob-cell[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 4px;\n  line-height: 1.35;\n}\n.ac-cob-name[_ngcontent-%COMP%] {\n  font-size: 12px;\n  font-weight: 500;\n  color: #f1f5f9;\n  word-break: break-word;\n}\n.ac-cob-code[_ngcontent-%COMP%] {\n  font-size: 11px;\n  color: #94a3b8;\n}\n.ac-asoc-pill[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 2px 10px;\n  border-radius: 6px;\n  background: rgba(30, 41, 59, 0.8);\n  border: 1px solid rgba(51, 65, 85, 0.8);\n  color: #7dd3fc;\n  font-size: 12px;\n  white-space: nowrap;\n}\n.ac-m-table-prest[_ngcontent-%COMP%]   .col-prest-pac[_ngcontent-%COMP%] {\n  max-width: 150px;\n}\n.ac-m-table-prest[_ngcontent-%COMP%]   .col-prest-cod[_ngcontent-%COMP%] {\n  max-width: 190px;\n}\n.ac-m-table-prest[_ngcontent-%COMP%]   .col-prest-med[_ngcontent-%COMP%] {\n  max-width: 130px;\n}\n.ac-prest-badges[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 4px;\n}\n.ac-cell-stack[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n.ac-cell-strong[_ngcontent-%COMP%] {\n  font-size: 12px;\n  font-weight: 600;\n  color: #f1f5f9;\n}\n.ac-cell-dim[_ngcontent-%COMP%] {\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-cell-sub[_ngcontent-%COMP%] {\n  font-size: 11px;\n  color: #94a3b8;\n}\n.ac-cell-code[_ngcontent-%COMP%] {\n  font-size: 12px;\n  font-weight: 600;\n}\n.ac-cell-desc[_ngcontent-%COMP%] {\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-cell-med[_ngcontent-%COMP%] {\n  font-size: 12px;\n  color: #e2e8f0;\n}\n.ac-cell-fac[_ngcontent-%COMP%] {\n  font-size: 12px;\n  font-weight: 500;\n  color: #e2e8f0;\n}\n.ac-cell-xs[_ngcontent-%COMP%] {\n  font-size: 11px;\n}\n.ac-cell-amount[_ngcontent-%COMP%] {\n  font-size: 12px;\n  font-weight: 500;\n  color: #e2e8f0;\n}\n.ac-tbadge[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  border: 1px solid transparent;\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 1.35;\n}\n.ac-tbadge-upper[_ngcontent-%COMP%] {\n  text-transform: uppercase;\n}\n.ac-tbadge-inline[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n}\n.ac-tbadge-rose[_ngcontent-%COMP%] {\n  background: rgba(76, 5, 25, 0.5);\n  border-color: rgba(159, 18, 57, 0.6);\n  color: #fda4af;\n}\n.ac-tbadge-amber[_ngcontent-%COMP%] {\n  background: rgba(69, 26, 3, 0.5);\n  border-color: rgba(146, 64, 14, 0.6);\n  color: #fcd34d;\n}\n.ac-tbadge-sky[_ngcontent-%COMP%] {\n  background: rgba(8, 47, 73, 0.5);\n  border-color: rgba(7, 89, 133, 0.6);\n  color: #7dd3fc;\n}\n.ac-tbadge-emerald[_ngcontent-%COMP%] {\n  background: rgba(2, 44, 34, 0.5);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #6ee7b7;\n}\n.ac-tbadge-indigo[_ngcontent-%COMP%] {\n  background: rgba(30, 27, 75, 0.5);\n  border-color: rgba(55, 48, 163, 0.6);\n  color: #a5b4fc;\n}\n.ac-vinc-badge[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 2px 8px;\n  border-radius: 6px;\n  border: 1px solid transparent;\n  font-size: 11px;\n  font-weight: 500;\n  line-height: 1.35;\n}\n.ac-vinc-ok[_ngcontent-%COMP%] {\n  background: rgba(2, 44, 34, 0.5);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #6ee7b7;\n}\n.ac-vinc-warn[_ngcontent-%COMP%] {\n  background: rgba(69, 26, 3, 0.5);\n  border-color: rgba(146, 64, 14, 0.6);\n  color: #fcd34d;\n}\n.ac-m-empty[_ngcontent-%COMP%] {\n  padding: 40px 16px !important;\n  text-align: center;\n  font-size: 12px;\n  color: #94a3b8 !important;\n}\n.ac-m-footer[_ngcontent-%COMP%] {\n  margin-top: 16px;\n  padding: 16px 24px;\n  background: #111827;\n  border-top: 1px solid #1e293b;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex: none;\n}\n.ac-m-footer-right[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n}\n.ac-m-btn-export[_ngcontent-%COMP%] {\n  background: #0b0f19;\n  border-color: #334155;\n  color: #e2e8f0;\n  gap: 8px;\n}\n.ac-m-btn-export[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #1e293b;\n}\n.ac-m-btn-cancel[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n.ac-m-btn-cancel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #334155;\n}\n.ac-m-btn-confirm[_ngcontent-%COMP%] {\n  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);\n}\n@media (max-width: 768px) {\n  .ac-m-header[_ngcontent-%COMP%], \n   .ac-m-footer[_ngcontent-%COMP%] {\n    padding: 14px 16px;\n  }\n  .ac-m-summary[_ngcontent-%COMP%], \n   .ac-m-search-row[_ngcontent-%COMP%], \n   .ac-m-table-wrap[_ngcontent-%COMP%] {\n    margin-left: 16px;\n    margin-right: 16px;\n  }\n}\n/*# sourceMappingURL=admin-home.component.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AdminHomeComponent, [{
    type: Component,
    args: [{ selector: "app-admin-home", standalone: true, imports: [CommonModule, FormsModule, RouterModule, HistorialModificacionesModalComponent, EquivalenciasCodigosModalComponent, ExtraerDebitosModalComponent], template: `<div class="admin-dashboard-container">

  <!-- Sprite de iconos vectoriales monocrom\xE1ticos (estilo Lucide) -->
  <svg class="ac-sprite" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <symbol id="ac-i-refresh" viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></symbol>
      <symbol id="ac-i-check-circle" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></symbol>
      <symbol id="ac-i-alert-circle" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></symbol>
      <symbol id="ac-i-alert-triangle" viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></symbol>
      <symbol id="ac-i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></symbol>
      <symbol id="ac-i-eye" viewBox="0 0 24 24"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></symbol>
      <symbol id="ac-i-download" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></symbol>
      <symbol id="ac-i-link" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></symbol>
      <symbol id="ac-i-clipboard" viewBox="0 0 24 24"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></symbol>
      <symbol id="ac-i-sheet" viewBox="0 0 24 24"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/></symbol>
      <symbol id="ac-i-list" viewBox="0 0 24 24"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></symbol>
      <symbol id="ac-i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></symbol>
      <symbol id="ac-i-chart" viewBox="0 0 24 24"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></symbol>
      <symbol id="ac-i-arrow-right" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></symbol>
      <symbol id="ac-i-calendar" viewBox="0 0 24 24"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></symbol>
      <symbol id="ac-i-building" viewBox="0 0 24 24"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M12 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M12 10h.01"/><path d="M16 10h.01"/></symbol>
      <symbol id="ac-i-activity" viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></symbol>
      <symbol id="ac-i-check" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></symbol>
      <symbol id="ac-i-x" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></symbol>
      <symbol id="ac-i-link2" viewBox="0 0 24 24"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/></symbol>
      <symbol id="ac-i-stethoscope" viewBox="0 0 24 24"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></symbol>
      <symbol id="ac-i-bed" viewBox="0 0 24 24"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></symbol>
      <symbol id="ac-i-repeat" viewBox="0 0 24 24"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></symbol>
    </defs>
  </svg>

  <!-- Encabezado Principal -->
  <header class="ac-header">
    <div class="ac-header-left">
      <span class="ac-eyebrow">Panel de Administraci\xF3n</span>
      <h1 class="ac-h1">Centro Operativo &amp; Integraci\xF3n</h1>
      <p class="ac-lead">
        Gesti\xF3n de sincronizaci\xF3n de cuentas corrientes externas, control de consistencia de documentos y monitoreo de servicios.
      </p>
    </div>

    <!-- Controles de Per\xEDodo y Refresco -->
    <div class="ac-header-controls">
      <div class="ac-year-control">
        <label for="select-anio">A\xF1o de Proceso:</label>
        <select id="select-anio" class="ac-select" [(ngModel)]="anioSeleccionado" (change)="onCambioAnio()" [disabled]="sincronizando || cargandoEstado">
          <option *ngFor="let anio of aniosDisponibles" [value]="anio">
            {{ anio }} {{ anio === anioActual ? '(A\xF1o en curso)' : '' }}
          </option>
        </select>
      </div>

      <button type="button" class="ac-btn ac-btn-surface" (click)="cargarEstado()" [disabled]="cargandoEstado || sincronizando" title="Recargar m\xE9tricas y estado">
        <svg class="ac-ico" [class.ac-spin]="cargandoEstado"><use href="#ac-i-refresh"/></svg>
        <span>{{ cargandoEstado ? 'Actualizando...' : 'Actualizar' }}</span>
      </button>
    </div>
  </header>

  <!-- Alerta de Error de Carga -->
  <div class="ac-banner ac-banner-error" *ngIf="errorCarga">
    <svg class="ac-ico"><use href="#ac-i-alert-triangle"/></svg>
    <span class="ac-banner-text">{{ errorCarga }}</span>
    <button class="ac-banner-btn" (click)="cargarEstado()">Reintentar</button>
  </div>

  <!-- Alerta de \xC9xito de Exportaci\xF3n -->
  <div class="ac-banner ac-banner-success" *ngIf="mensajeExitoExportacion">
    <svg class="ac-ico"><use href="#ac-i-check-circle"/></svg>
    <span class="ac-banner-text">{{ mensajeExitoExportacion }}</span>
  </div>

  <!-- Grid Principal -->
  <div class="ac-stack">

    <!-- FILA 1: TELEMETR\xCDA E INTEGRIDAD -->
    <div class="ac-grid-2">

      <!-- TARJETA: SALUD DE ENLACE CON GESTI\xD3N -->
      <section class="ac-card card-health">
        <div class="ac-card-head">
          <div>
            <h3 class="ac-card-title">Salud de Enlace con Gesti\xF3n</h3>
            <p class="ac-card-sub ac-mono">PostgreSQL 172.16.15.41:9090 / gestion</p>
          </div>

          <span class="ac-badge" [class.ac-badge-ok]="estado?.conexionOk" [class.ac-badge-error]="!estado?.conexionOk">
            <span class="ac-dot"></span>
            {{ estado?.conexionOk ? 'EN L\xCDNEA' : 'DESCONECTADO' }}
          </span>
        </div>

        <div class="ac-health-msg" [class.ac-health-ok]="estado?.conexionOk" [class.ac-health-fail]="!estado?.conexionOk">
          <svg class="ac-ico" *ngIf="estado?.conexionOk"><use href="#ac-i-check-circle"/></svg>
          <svg class="ac-ico" *ngIf="!estado?.conexionOk"><use href="#ac-i-alert-circle"/></svg>
          <span>{{ estado?.mensajeConexion || 'Verificando conectividad...' }}</span>
        </div>

        <div class="ac-specs">
          <div class="ac-spec">
            <span class="ac-spec-label">Host:</span>
            <span class="ac-spec-value ac-mono ac-num">172.16.15.41</span>
          </div>
          <div class="ac-spec">
            <span class="ac-spec-label">Puerto:</span>
            <span class="ac-spec-value ac-mono ac-num">9090</span>
          </div>
          <div class="ac-spec">
            <span class="ac-spec-label">Base de datos:</span>
            <span class="ac-spec-value ac-mono ac-num">gestion</span>
          </div>
          <div class="ac-spec">
            <span class="ac-spec-label">Modo:</span>
            <span class="ac-spec-value ac-mono ac-num">S\xF3lo Lectura (Read-Only)</span>
          </div>
        </div>
      </section>

      <!-- TARJETA: COMPROBANTES EN D\xC9BITOS -->
      <section class="ac-card card-integrity">
        <div class="ac-card-head">
          <div>
            <h3 class="ac-card-title">Comprobantes en D\xE9bitos</h3>
            <p class="ac-card-sub">Distribuci\xF3n hist\xF3rica por origen e integridad</p>
          </div>
        </div>

        <div class="ac-grid-3">
          <div class="ac-kpi">
            <span class="ac-kpi-label">Origen Gesti\xF3n (Auto)</span>
            <span class="ac-kpi-value ac-num">{{ estado?.totalOrigenBdd || 0 | number }}</span>
            <span class="ac-kpi-hint">Importados autom\xE1ticamente (APP_AUTO_ADMIN / BDD)</span>
          </div>

          <div class="ac-kpi">
            <span class="ac-kpi-label">Origen Aplicaci\xF3n (APP)</span>
            <span class="ac-kpi-value ac-num">{{ estado?.totalOrigenApp || 0 | number }}</span>
            <span class="ac-kpi-hint">Cargados manualmente en sistema</span>
          </div>

          <div class="ac-kpi" [class.ac-kpi-warn]="(estado?.comprobantesSinAsociar || 0) > 0">
            <span class="ac-kpi-label">NC/RC Sin Asociar</span>
            <span class="ac-kpi-value ac-num" [class.ac-text-amber]="(estado?.comprobantesSinAsociar || 0) > 0">{{ estado?.comprobantesSinAsociar || 0 | number }}</span>
            <span class="ac-kpi-hint">Documentos cr\xE9dito sin comprobante padre</span>
            <button type="button" class="ac-btn ac-btn-compact ac-btn-block"
                    (click)="exportarSinAsociar()"
                    [disabled]="exportandoSinAsociar || (estado?.comprobantesSinAsociar || 0) === 0"
                    title="Descargar lista completa en archivo Excel (.xlsx)">
              <ng-container *ngIf="!exportandoSinAsociar">
                <svg class="ac-ico"><use href="#ac-i-download"/></svg>
                <span>Exportar a Excel</span>
              </ng-container>
              <ng-container *ngIf="exportandoSinAsociar">
                <svg class="ac-ico ac-spin"><use href="#ac-i-refresh"/></svg>
                <span>Generando Excel...</span>
              </ng-container>
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- FILA 2: SINCRONIZACI\xD3N DE CUENTA CORRIENTE -->
    <section class="ac-card card-sync">
      <div class="ac-card-head">
        <div>
          <h2 class="ac-card-title">Sincronizaci\xF3n de Cuenta Corriente (cct_comprobantes)</h2>
          <p class="ac-card-sub">Extracci\xF3n y migraci\xF3n autom\xE1tica hacia la tabla cabecera de D\xE9bitos.</p>
        </div>

        <!-- Sem\xE1foro de Estado -->
        <div class="ac-badge"
             [class.ac-badge-loading]="cargandoEstado"
             [class.ac-badge-ok]="!cargandoEstado && estado?.conexionOk && estado?.pendientes === 0"
             [class.ac-badge-warn]="!cargandoEstado && estado?.conexionOk && (estado?.pendientes || 0) > 0"
             [class.ac-badge-error]="!cargandoEstado && !estado?.conexionOk">
          <span class="ac-dot"></span>
          <span class="ac-num" *ngIf="cargandoEstado">Verificando...</span>
          <span class="ac-num" *ngIf="!cargandoEstado && !estado?.conexionOk">Conexi\xF3n Inactiva</span>
          <span class="ac-num" *ngIf="!cargandoEstado && estado?.conexionOk && estado?.pendientes === 0">Al D\xEDa</span>
          <span class="ac-num" *ngIf="!cargandoEstado && estado?.conexionOk && (estado?.pendientes || 0) > 0">
            {{ estado?.pendientes }} comprobantes pendientes
          </span>
        </div>
      </div>

      <!-- M\xE9tricas Clave de la Sincronizaci\xF3n -->
      <div class="ac-grid-kpi-3">
        <div class="ac-kpi">
          <span class="ac-kpi-label">En Gesti\xF3n (A\xF1o {{ anioSeleccionado }})</span>
          <span class="ac-kpi-value ac-num">{{ estado?.totalGestion || 0 | number }}</span>
          <span class="ac-kpi-hint">Registros en cct_comprobantes</span>
        </div>

        <div class="ac-kpi">
          <span class="ac-kpi-label">Pendientes de Importar</span>
          <span class="ac-kpi-value ac-num" [class.ac-text-amber]="(estado?.pendientes || 0) > 0" [class.ac-text-emerald]="estado?.pendientes === 0">
            {{ estado?.pendientes || 0 | number }}
          </span>
          <span class="ac-kpi-hint">No presentes en cabecera</span>
        </div>

        <div class="ac-kpi">
          <span class="ac-kpi-label">\xDAltima Sincronizaci\xF3n</span>
          <span class="ac-kpi-value ac-kpi-value-sm ac-num" *ngIf="estado?.ultimaSincronizacion">
            {{ estado?.ultimaSincronizacion | date:'dd/MM/yyyy HH:mm' }}
          </span>
          <span class="ac-kpi-value ac-kpi-value-sm ac-text-muted" *ngIf="!estado?.ultimaSincronizacion">
            Sin registros previos
          </span>
          <span class="ac-kpi-hint ac-num" *ngIf="estado?.ultimoUsuario">
            Por: <strong>{{ estado?.ultimoUsuario }}</strong> (+{{ estado?.ultimosInsertados }} docs)
          </span>
        </div>
      </div>

      <!-- Barra de Progreso cuando sincroniza -->
      <div class="ac-progress" *ngIf="sincronizando">
        <div class="ac-progress-track"><div class="ac-progress-bar"></div></div>
        <p class="ac-progress-caption">
          <svg class="ac-ico ac-spin"><use href="#ac-i-refresh"/></svg>
          <span>Conectando con Gesti\xF3n, leyendo comprobantes e insertando en cabecera... Por favor espere.</span>
        </p>
      </div>

      <!-- Acciones de Sincronizaci\xF3n -->
      <div class="ac-actions">
        <!-- Bot\xF3n de Previsualizaci\xF3n (Paso previo recomendado) -->
        <button type="button"
                class="ac-btn ac-btn-primary"
                (click)="abrirPrevisualizacion()"
                [disabled]="sincronizando || !estado?.conexionOk || (estado?.pendientes || 0) === 0">
          <svg class="ac-ico"><use href="#ac-i-eye"/></svg>
          <span class="ac-num">Previsualizar Comprobantes a Importar ({{ estado?.pendientes || 0 | number }})</span>
        </button>

        <!-- Bot\xF3n de Importaci\xF3n Directa -->
        <button type="button"
                class="ac-btn ac-btn-secondary"
                (click)="ejecutarSincronizacion()"
                [disabled]="sincronizando || !estado?.conexionOk || (estado?.pendientes || 0) === 0">
          <svg class="ac-ico" *ngIf="!sincronizando"><use href="#ac-i-download"/></svg>
          <svg class="ac-ico ac-spin" *ngIf="sincronizando"><use href="#ac-i-refresh"/></svg>
          <span>{{ sincronizando ? 'Sincronizando...' : 'Importar Directamente' }}</span>
        </button>
      </div>

      <div class="ac-note">
        <svg class="ac-ico"><use href="#ac-i-info"/></svg>
        <span>La sincronizaci\xF3n es <strong>idempotente</strong>: solo inserta documentos nuevos y no duplicar\xE1 comprobantes existentes.</span>
      </div>
    </section>

    <!-- FILA 3: SINCRONIZACI\xD3N DE PRESTACIONES (amb_liquidado) -->
    <section class="ac-card card-prestaciones">
      <div class="ac-card-head">
        <div>
          <h2 class="ac-card-title">Sincronizaci\xF3n de Prestaciones M\xE9dicas (amb_liquidado)</h2>
          <p class="ac-card-sub">Extracci\xF3n y migraci\xF3n autom\xE1tica de turnos ambulatorios e internaciones hacia la tabla amb_liquidado.</p>
        </div>

        <!-- Sem\xE1foro de Estado Prestaciones -->
        <div class="ac-badge"
             [class.ac-badge-loading]="cargandoEstadoPrestaciones"
             [class.ac-badge-ok]="!cargandoEstadoPrestaciones && estadoPrestaciones?.conexionOk && estadoPrestaciones?.pendientes === 0"
             [class.ac-badge-warn]="!cargandoEstadoPrestaciones && estadoPrestaciones?.conexionOk && (estadoPrestaciones?.pendientes || 0) > 0"
             [class.ac-badge-error]="!cargandoEstadoPrestaciones && !estadoPrestaciones?.conexionOk">
          <span class="ac-dot"></span>
          <span class="ac-num" *ngIf="cargandoEstadoPrestaciones">Consultando estado...</span>
          <span class="ac-num" *ngIf="!cargandoEstadoPrestaciones && !estadoPrestaciones?.conexionOk">Conexi\xF3n Inactiva</span>
          <span class="ac-num" *ngIf="!cargandoEstadoPrestaciones && estadoPrestaciones?.conexionOk && estadoPrestaciones?.pendientes === 0">Al D\xEDa</span>
          <span class="ac-num" *ngIf="!cargandoEstadoPrestaciones && estadoPrestaciones?.conexionOk && (estadoPrestaciones?.pendientes || 0) > 0">
            {{ estadoPrestaciones?.pendientes | number }} prestaciones pendientes
          </span>
        </div>
      </div>

      <!-- M\xE9tricas de Prestaciones -->
      <div class="ac-grid-kpi-4">
        <div class="ac-kpi">
          <span class="ac-kpi-label">En Gesti\xF3n (A\xF1o {{ anioSeleccionado }})</span>
          <span class="ac-kpi-value ac-num">{{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.totalGestion || 0 | number) }}</span>
          <span class="ac-kpi-hint ac-num">
            Amb: {{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.totalGestionAmbulatorios || 0 | number) }} | Int: {{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.totalGestionInternados || 0 | number) }}
          </span>
        </div>

        <div class="ac-kpi">
          <span class="ac-kpi-label">En D\xE9bitos (A\xF1o {{ anioSeleccionado }})</span>
          <span class="ac-kpi-value ac-num">{{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.totalDebitos || 0 | number) }}</span>
          <span class="ac-kpi-hint ac-num">
            Vinculadas: {{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.vinculadasCabecera || 0 | number) }} | Hu\xE9rfanas: {{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.huerfanasCabecera || 0 | number) }}
          </span>
        </div>

        <div class="ac-kpi">
          <span class="ac-kpi-label">Pendientes de Importar</span>
          <span class="ac-kpi-value ac-num ac-text-amber" [class.ac-text-emerald]="!cargandoEstadoPrestaciones && estadoPrestaciones?.pendientes === 0">
            {{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.pendientes || 0 | number) }}
          </span>
          <span class="ac-kpi-hint ac-num">
            Gesti\xF3n Amb: {{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.totalGestionAmbulatorios || 0 | number) }} | Int: {{ cargandoEstadoPrestaciones ? '...' : (estadoPrestaciones?.totalGestionInternados || 0 | number) }}
          </span>
        </div>

        <div class="ac-kpi">
          <span class="ac-kpi-label">\xDAltima Sincronizaci\xF3n</span>
          <span class="ac-kpi-value ac-kpi-value-sm ac-num" *ngIf="!cargandoEstadoPrestaciones && estadoPrestaciones?.ultimaSincronizacion">
            {{ estadoPrestaciones?.ultimaSincronizacion | date:'dd/MM/yyyy HH:mm' }}
          </span>
          <span class="ac-kpi-value ac-kpi-value-sm ac-text-muted" *ngIf="cargandoEstadoPrestaciones">
            Consultando...
          </span>
          <span class="ac-kpi-value ac-kpi-value-sm ac-text-muted" *ngIf="!cargandoEstadoPrestaciones && !estadoPrestaciones?.ultimaSincronizacion">
            Sin registros previos
          </span>
          <span class="ac-kpi-hint ac-num" *ngIf="!cargandoEstadoPrestaciones && estadoPrestaciones?.ultimoUsuario">
            Por: <strong>{{ estadoPrestaciones?.ultimoUsuario }}</strong> (+{{ estadoPrestaciones?.ultimasInsertadas | number }} filas)
          </span>
        </div>
      </div>

      <!-- Barra de Progreso cuando sincroniza, reconcilia o refresca cambios -->
      <div class="ac-progress" *ngIf="sincronizandoPrestaciones || reconciliandoPrestaciones || refrescandoCambiosPrestaciones || refrescandoInternadosCero">
        <div class="ac-progress-track"><div class="ac-progress-bar"></div></div>
        <p class="ac-progress-caption" *ngIf="sincronizandoPrestaciones">
          <svg class="ac-ico ac-spin"><use href="#ac-i-refresh"/></svg>
          <span>Extrayendo prestaciones desde Gesti\xF3n, vinculando con facturas en D\xE9bitos e insertando en amb_liquidado... Por favor espere.</span>
        </p>
        <p class="ac-progress-caption" *ngIf="reconciliandoPrestaciones">
          <svg class="ac-ico ac-spin"><use href="#ac-i-refresh"/></svg>
          <span>Reconciliando prestaciones hu\xE9rfanas con facturas en cabecera... Por favor espere.</span>
        </p>
        <p class="ac-progress-caption" *ngIf="refrescandoCambiosPrestaciones">
          <svg class="ac-ico ac-spin"><use href="#ac-i-refresh"/></svg>
          <span>Comparando prestaciones existentes contra Gesti\xF3n y registrando modificaciones/alertas... Por favor espere.</span>
        </p>
        <p class="ac-progress-caption" *ngIf="refrescandoInternadosCero">
          <svg class="ac-ico ac-spin"><use href="#ac-i-refresh"/></svg>
          <span>Saneando importes de Internados en $0 desde Gesti\xF3n (preservando c\xF3digos internos de la cl\xEDnica)... Por favor espere.</span>
        </p>
      </div>

      <!-- Acciones de Sincronizaci\xF3n de Prestaciones -->
      <div class="ac-actions-stack">
        <!-- Nivel 1: flujo principal de ingesta -->
        <div class="ac-actions">
          <!-- Previsualizar Prestaciones -->
          <button type="button"
                  class="ac-btn ac-btn-primary"
                  (click)="abrirPrevisualizacionPrestaciones()"
                  [disabled]="sincronizandoPrestaciones || reconciliandoPrestaciones || refrescandoCambiosPrestaciones || !estadoPrestaciones?.conexionOk">
            <svg class="ac-ico"><use href="#ac-i-eye"/></svg>
            <span class="ac-num">Previsualizar Prestaciones ({{ estadoPrestaciones?.pendientes || 0 | number }})</span>
          </button>

          <!-- Sincronizar Directamente -->
          <button type="button"
                  class="ac-btn ac-btn-secondary"
                  (click)="ejecutarSincronizacionPrestaciones()"
                  [disabled]="sincronizandoPrestaciones || reconciliandoPrestaciones || refrescandoCambiosPrestaciones || !estadoPrestaciones?.conexionOk"
                  title="Sincronizar delta de prestaciones m\xE9dicas desde Gesti\xF3n hacia amb_liquidado">
            <svg class="ac-ico" *ngIf="!sincronizandoPrestaciones"><use href="#ac-i-download"/></svg>
            <svg class="ac-ico ac-spin" *ngIf="sincronizandoPrestaciones"><use href="#ac-i-refresh"/></svg>
            <span class="ac-num">
              {{ sincronizandoPrestaciones ? 'Sincronizando...' : ((estadoPrestaciones?.pendientes || 0) > 0 ? 'Importar Prestaciones Ahora (' + ((estadoPrestaciones?.pendientes || 0) | number) + ')' : 'Sincronizar Prestaciones') }}
            </span>
          </button>
        </div>

        <!-- Nivel 2: mantenimiento y utilidades -->
        <div class="ac-actions ac-actions-tight">
          <!-- Reconciliar Hu\xE9rfanas -->
          <button type="button"
                  class="ac-btn ac-btn-tech"
                  (click)="reconciliarPrestaciones()"
                  [disabled]="sincronizandoPrestaciones || reconciliandoPrestaciones || refrescandoCambiosPrestaciones || (estadoPrestaciones?.huerfanasCabecera || 0) === 0"
                  title="Buscar comprobantes en cabecera para vincular aquellas prestaciones de amb_liquidado que no tengan idcabecera asignado. Las internaciones en curso se vincular\xE1n autom\xE1ticamente cuando Gesti\xF3n emita sus facturas.">
            <svg class="ac-ico" *ngIf="!reconciliandoPrestaciones"><use href="#ac-i-link"/></svg>
            <svg class="ac-ico ac-spin" *ngIf="reconciliandoPrestaciones"><use href="#ac-i-refresh"/></svg>
            <span class="ac-num">
              {{ reconciliandoPrestaciones ? 'Reconciliando...' : 'Reconciliar Hu\xE9rfanas (' + (estadoPrestaciones?.huerfanasCabecera || 0 | number) + ')' }}
            </span>
          </button>

          <!-- Detectar y Actualizar Cambios desde Gesti\xF3n (con simulaci\xF3n previa) -->
          <button type="button"
                  class="ac-btn ac-btn-tech"
                  (click)="abrirModalRefrescoCambios()"
                  [disabled]="sincronizandoPrestaciones || reconciliandoPrestaciones || refrescandoCambiosPrestaciones || refrescandoInternadosCero || !estadoPrestaciones?.conexionOk"
                  title="Simula y actualiza prestaciones del a\xF1o o mes seleccionado desde Gesti\xF3n (c\xF3digo, descripci\xF3n, coseguro e importes), preservando lo cargado en NC/ND.">
            <svg class="ac-ico" [class.ac-spin]="refrescandoCambiosPrestaciones"><use href="#ac-i-refresh"/></svg>
            <span>{{ refrescandoCambiosPrestaciones ? 'Actualizando cambios...' : 'Detectar y Actualizar Cambios' }}</span>
          </button>

          <!-- Refrescar Importes $0 de Internados (solo campos monetarios) -->
          <button type="button"
                  class="ac-btn ac-btn-caution"
                  (click)="ejecutarRefrescoInternadosCero()"
                  [disabled]="sincronizandoPrestaciones || reconciliandoPrestaciones || refrescandoCambiosPrestaciones || refrescandoInternadosCero || !estadoPrestaciones?.conexionOk"
                  title="Actualiza \xFAnicamente los campos monetarios de prestaciones de Internados que quedaron en $0,00 manteniendo los c\xF3digos internos de la cl\xEDnica y excluyendo filas con NC/ND.">
            <svg class="ac-ico" *ngIf="!refrescandoInternadosCero"><use href="#ac-i-alert-triangle"/></svg>
            <svg class="ac-ico ac-spin" *ngIf="refrescandoInternadosCero"><use href="#ac-i-refresh"/></svg>
            <span>{{ refrescandoInternadosCero ? 'Saneando Internados $0...' : 'Refrescar Importes $0 Internados' }}</span>
          </button>

          <!-- Historial de Modificaciones -->
          <button type="button"
                  class="ac-btn ac-btn-tech"
                  (click)="abrirHistorialModificaciones()"
                  title="Consultar historial de actualizaciones desde Gesti\xF3n y alertas bloqueadas por NC/ND">
            <svg class="ac-ico"><use href="#ac-i-clipboard"/></svg>
            <span>Historial de Modificaciones</span>
            <span class="ac-pill-count ac-num" *ngIf="(estadoPrestaciones?.alertasBloqueadasRecientes || 0) > 0">
              {{ estadoPrestaciones?.alertasBloqueadasRecientes }}
            </span>
          </button>

          <!-- Exportar Prestaciones a Excel desde Card -->
          <button type="button"
                  class="ac-btn ac-btn-tech"
                  (click)="exportarPrestacionesDesdeCard()"
                  [disabled]="exportandoPrestaciones || (estadoPrestaciones?.pendientes || 0) === 0"
                  title="Descargar lista de prestaciones pendientes a importar en archivo Excel (.xlsx)">
            <svg class="ac-ico" *ngIf="!exportandoPrestaciones"><use href="#ac-i-sheet"/></svg>
            <svg class="ac-ico ac-spin" *ngIf="exportandoPrestaciones"><use href="#ac-i-refresh"/></svg>
            <span>{{ exportandoPrestaciones ? 'Generando Excel...' : 'Exportar a Excel' }}</span>
          </button>
        </div>
      </div>

      <div class="ac-note">
        <svg class="ac-ico"><use href="#ac-i-info"/></svg>
        <span>Migraci\xF3n <strong>idempotente</strong> por <code>idregistro</code>, tipo y factura (<code>idcabecera</code>). Permite registrar el mismo <code>idregistro</code> si fue reimputado en otra factura, conservando el hist\xF3rico anterior y re-vinculando autom\xE1ticamente las importadas.</span>
      </div>
    </section>

    <!-- FILA 4: CAT\xC1LOGO, REPORTES Y ACCESOS -->
    <div class="ac-grid-2 ac-grid-2-start">

      <!-- COLUMNA IZQUIERDA: EQUIVALENCIAS DE C\xD3DIGOS -->
      <section class="ac-card card-equivalencias">
        <div class="ac-card-head">
          <div>
            <h2 class="ac-card-title">Equivalencias de C\xF3digos de Prestaciones</h2>
            <p class="ac-card-sub">Conversor bidireccional entre c\xF3digos internos de la cl\xEDnica y c\xF3digos de cada financiador para mejorar el matcheo de d\xE9bitos.</p>
          </div>

          <div class="ac-badge"
               [class.ac-badge-loading]="cargandoEquivalencias"
               [class.ac-badge-ok]="!cargandoEquivalencias && (estadoEquivalencias?.totalActivas || 0) > 0"
               [class.ac-badge-warn]="!cargandoEquivalencias && (estadoEquivalencias?.totalActivas || 0) === 0">
            <span class="ac-dot"></span>
            <span class="ac-num" *ngIf="cargandoEquivalencias">Cargando cat\xE1logo...</span>
            <span class="ac-num" *ngIf="!cargandoEquivalencias && (estadoEquivalencias?.totalActivas || 0) > 0">
              {{ estadoEquivalencias?.totalActivas | number }} reglas activas
            </span>
            <span class="ac-num" *ngIf="!cargandoEquivalencias && (estadoEquivalencias?.totalActivas || 0) === 0">
              Sin sincronizar desde Gesti\xF3n
            </span>
          </div>
        </div>

        <div class="ac-grid-kpi-2">
          <div class="ac-kpi">
            <span class="ac-kpi-label">Total Activas</span>
            <span class="ac-kpi-value ac-num">{{ cargandoEquivalencias ? '...' : (estadoEquivalencias?.totalActivas || 0 | number) }}</span>
            <span class="ac-kpi-hint ac-num">Coberturas cubiertas: {{ estadoEquivalencias?.coberturasCubiertas || 0 | number }}</span>
          </div>

          <div class="ac-kpi">
            <span class="ac-kpi-label">Desde Gesti\xF3n (nom_conv_relaciones)</span>
            <span class="ac-kpi-value ac-num">{{ cargandoEquivalencias ? '...' : (estadoEquivalencias?.totalGestion || 0 | number) }}</span>
            <span class="ac-kpi-hint">Actualizadas autom\xE1ticamente en cron nocturno</span>
          </div>

          <div class="ac-kpi">
            <span class="ac-kpi-label">Reglas Manuales / Aprendidas</span>
            <span class="ac-kpi-value ac-num ac-text-emerald">{{ cargandoEquivalencias ? '...' : (estadoEquivalencias?.totalManual || 0 | number) }}</span>
            <span class="ac-kpi-hint">Nunca sobrescritas al sincronizar Gesti\xF3n</span>
          </div>

          <div class="ac-kpi">
            <span class="ac-kpi-label">\xDAltima Sync Gesti\xF3n</span>
            <span class="ac-kpi-value ac-kpi-value-sm ac-num" *ngIf="!cargandoEquivalencias && estadoEquivalencias?.ultimaSincronizacionGestion">
              {{ estadoEquivalencias?.ultimaSincronizacionGestion | date:'dd/MM/yyyy HH:mm' }}
            </span>
            <span class="ac-kpi-value ac-kpi-value-sm ac-text-muted" *ngIf="!cargandoEquivalencias && !estadoEquivalencias?.ultimaSincronizacionGestion">
              Pendiente de sincronizaci\xF3n
            </span>
            <span class="ac-kpi-hint">Cach\xE9 Caffeine en memoria</span>
          </div>
        </div>

        <div class="ac-progress" *ngIf="sincronizandoEquivalencias">
          <div class="ac-progress-track"><div class="ac-progress-bar"></div></div>
          <p class="ac-progress-caption">
            <svg class="ac-ico ac-spin"><use href="#ac-i-refresh"/></svg>
            <span>Sincronizando nom_conv_relaciones desde Gesti\xF3n y preservando reglas manuales... Por favor espere.</span>
          </p>
        </div>

        <div class="ac-actions">
          <button type="button"
                  class="ac-btn ac-btn-primary"
                  (click)="abrirModalEquivalencias()"
                  [disabled]="sincronizandoEquivalencias">
            <svg class="ac-ico"><use href="#ac-i-list"/></svg>
            <span>Administrar Equivalencias</span>
          </button>

          <button type="button"
                  class="ac-btn ac-btn-secondary"
                  (click)="sincronizarEquivalenciasDesdeCard()"
                  [disabled]="sincronizandoEquivalencias || !estado?.conexionOk"
                  title="Sincronizar relaciones de convenios desde Gesti\xF3n (nom_conv_relaciones) sin alterar reglas manuales">
            <svg class="ac-ico" [class.ac-spin]="sincronizandoEquivalencias"><use href="#ac-i-refresh"/></svg>
            <span>{{ sincronizandoEquivalencias ? 'Sincronizando...' : 'Sincronizar desde Gesti\xF3n' }}</span>
          </button>
        </div>

        <div class="ac-note">
          <svg class="ac-ico"><use href="#ac-i-info"/></svg>
          <span>Las reglas con <code>origen = MANUAL</code> (como c\xF3digos NBU de OMINT o homologaciones creadas desde Auditor\xEDa) se preservan intactas en cada sincronizaci\xF3n.</span>
        </div>
      </section>

      <!-- COLUMNA DERECHA -->
      <div class="ac-col">

        <!-- EXTRACCI\xD3N DE REPORTES \u2014 D\xC9BITOS TRABAJADOS -->
        <section class="ac-card card-reportes-debitos">
          <div class="ac-card-head">
            <div>
              <h2 class="ac-card-title">Extracci\xF3n de Reportes \u2014 D\xE9bitos Trabajados</h2>
              <p class="ac-card-sub">
                Descarg\xE1 en Excel (.xlsx) el detalle completo de d\xE9bitos trabajados combinados con prestaciones y facturaci\xF3n (65 columnas, formato Tablero de Control).
              </p>
            </div>
            <span class="ac-badge ac-badge-neutral">Exclusivo ADMIN</span>
          </div>

          <div class="ac-pills">
            <span class="ac-pill"><svg class="ac-ico"><use href="#ac-i-calendar"/></svg>Filtro por rango de Per\xEDodos de Factura Madre o Hist\xF3rico</span>
            <span class="ac-pill"><svg class="ac-ico"><use href="#ac-i-building"/></svg>Multi-selecci\xF3n de Instituciones</span>
            <span class="ac-pill"><svg class="ac-ico"><use href="#ac-i-activity"/></svg>Ambulatorios / Internados</span>
            <span class="ac-pill"><svg class="ac-ico"><use href="#ac-i-check"/></svg>Columna Estado NC y ceros a la izquierda preservados</span>
          </div>

          <div class="ac-actions">
            <button type="button"
                    id="btn-abrir-extraer-debitos"
                    class="ac-btn ac-btn-emerald"
                    (click)="abrirModalExtraerDebitos()">
              <svg class="ac-ico"><use href="#ac-i-download"/></svg>
              <span>Extraer D\xE9bitos Trabajados (Excel)</span>
            </button>
          </div>
        </section>

        <!-- ACCESOS R\xC1PIDOS A M\xD3DULOS -->
        <section class="ac-card card-shortcuts">
          <div class="ac-card-head">
            <div>
              <h3 class="ac-card-title">Accesos R\xE1pidos del Sistema</h3>
              <p class="ac-card-sub">Navegaci\xF3n directa para perfil Administrador</p>
            </div>
          </div>

          <div class="ac-shortcuts">
            <button type="button" class="ac-shortcut" (click)="irAAuditoria()">
              <svg class="ac-ico ac-ico-lg ac-shortcut-lead"><use href="#ac-i-search"/></svg>
              <span class="ac-shortcut-text">
                <strong>Buscador de Documentos</strong>
                <span>Auditor\xEDa de prestaciones, d\xE9bitos y refacturaciones</span>
              </span>
              <svg class="ac-ico ac-shortcut-arrow"><use href="#ac-i-arrow-right"/></svg>
            </button>

            <button type="button" class="ac-shortcut" (click)="irADirectorio()">
              <svg class="ac-ico ac-ico-lg ac-shortcut-lead"><use href="#ac-i-chart"/></svg>
              <span class="ac-shortcut-text">
                <strong>Tablero de Control Financiero</strong>
                <span>M\xE9tricas globales de deuda, financiadores y cobranza</span>
              </span>
              <svg class="ac-ico ac-shortcut-arrow"><use href="#ac-i-arrow-right"/></svg>
            </button>
          </div>
        </section>

      </div>
    </div>

  </div>

  <!-- MODAL DE PREVISUALIZACI\xD3N DE COMPROBANTES -->
  <div class="modal-backdrop modal-preview-backdrop ac-m-backdrop" *ngIf="mostrarModalPrevisualizacion" (click)="cerrarModalPrevisualizacion()">
    <div class="ac-m-dialog" (click)="$event.stopPropagation()">
      <div class="ac-m-header">
        <div class="ac-m-title-group">
          <div class="ac-m-icon-box" aria-hidden="true">
            <svg class="ac-ico ac-ico-lg"><use href="#ac-i-eye"/></svg>
          </div>
          <div>
            <h3 class="ac-m-title">Previsualizaci\xF3n de Comprobantes a Importar</h3>
            <span class="ac-m-subtitle ac-num">
              Documentos de Gesti\xF3n que a\xFAn no existen en la tabla cabecera (A\xF1o {{ anioSeleccionado }})
            </span>
          </div>
        </div>
        <button type="button" class="ac-m-close" (click)="cerrarModalPrevisualizacion()" aria-label="Cerrar" title="Cerrar">
          <svg class="ac-ico"><use href="#ac-i-x"/></svg>
        </button>
      </div>

      <!-- Estado de Carga -->
      <div class="ac-m-loading" *ngIf="cargandoPrevisualizacion">
        <div class="ac-m-spinner"></div>
        <p class="ac-m-loading-text">Analizando comprobantes en Gesti\xF3n y detectando faltantes en D\xE9bitos...</p>
        <span class="ac-m-loading-sub">Esto puede demorar unos segundos debido al volumen de documentos.</span>
      </div>

      <!-- Contenido de la Previsualizaci\xF3n -->
      <div class="ac-m-body" *ngIf="!cargandoPrevisualizacion && datosPrevisualizacion">

        <!-- Barra Superior de M\xE9tricas de la Muestra -->
        <div class="ac-m-summary">
          <div class="ac-m-total">
            <span class="ac-m-total-label">Total a Importar:</span>
            <span class="ac-m-total-value ac-num">{{ datosPrevisualizacion.totalPendientes | number }}</span>
          </div>

          <div class="ac-m-chips">
            <button type="button"
                    class="ac-m-chip ac-num"
                    [class.ac-m-chip-active]="filtroTipoPrev === 'TODOS'"
                    (click)="seleccionarTipo('TODOS')">
              TODOS ({{ datosPrevisualizacion.totalPendientes | number }})
            </button>
            <button type="button"
                    class="ac-m-chip ac-num"
                    *ngFor="let tipo of tiposDisponiblesPrev"
                    [class.ac-m-chip-active]="filtroTipoPrev === tipo"
                    [class.chip-fc]="tipo === 'FC' || tipo === 'FAC' || tipo === 'FCE' || tipo === 'FR'"
                    [class.chip-nc]="tipo === 'NC' || tipo === 'NCE'"
                    [class.chip-rc]="tipo === 'RC' || tipo === 'REC' || tipo === 'RCA' || tipo === 'RCB' || tipo === 'OP'"
                    [class.chip-nd]="tipo === 'ND' || tipo === 'NDE'"
                    (click)="seleccionarTipo(tipo)">
              {{ tipo }}: {{ datosPrevisualizacion.desglosePorTipo[tipo] | number }}
            </button>
          </div>

          <div class="ac-m-totals">
            <div class="ac-m-tot-item">
              <span class="ac-m-tot-lbl">Total Debe</span>
              <span class="ac-m-tot-val ac-text-sky ac-num">\${{ datosPrevisualizacion.totalDebe | number:'1.2-2' }}</span>
            </div>
            <div class="ac-m-tot-item">
              <span class="ac-m-tot-lbl">Total Haber</span>
              <span class="ac-m-tot-val ac-text-emerald ac-num">\${{ datosPrevisualizacion.totalHaber | number:'1.2-2' }}</span>
            </div>
          </div>
        </div>

        <!-- Buscador y Filtro Local -->
        <div class="ac-m-search-row">
          <div class="ac-m-search-wrap">
            <svg class="ac-ico ac-m-search-ico"><use href="#ac-i-search"/></svg>
            <input type="text"
                   class="ac-m-search-input"
                   [(ngModel)]="filtroTextoPrev"
                   placeholder="Filtrar por comprobante, cobertura, o documento asociado...">
            <button type="button" class="ac-m-search-clear" *ngIf="filtroTextoPrev" (click)="filtroTextoPrev = ''" aria-label="Limpiar b\xFAsqueda">
              <svg class="ac-ico ac-ico-sm"><use href="#ac-i-x"/></svg>
            </button>
          </div>

          <div class="ac-m-count ac-num">
            Mostrando <strong>{{ comprobantesFiltrados.length }}</strong> de {{ datosPrevisualizacion.comprobantes.length }} en muestra
            <span *ngIf="datosPrevisualizacion.totalPendientes > datosPrevisualizacion.comprobantes.length" class="ac-text-muted">
              (Total general: {{ datosPrevisualizacion.totalPendientes | number }})
            </span>
          </div>
        </div>

        <!-- Tabla de Comprobantes Candidatos -->
        <div class="ac-m-table-wrap" [class.ac-m-table-loading]="cargandoMuestraTipo">
          <div class="ac-m-table-overlay" *ngIf="cargandoMuestraTipo">
            <span class="ac-m-mini-spinner"></span>
            <span>Cargando muestra de tipo {{ filtroTipoPrev }}...</span>
          </div>
          <table class="ac-m-table ac-m-table-comp">
            <thead>
              <tr>
                <th class="col-comp-tipo">Tipo</th>
                <th class="col-comp-num">Comprobante</th>
                <th class="col-comp-fecha">Fecha</th>
                <th class="col-comp-per">Per\xEDodo</th>
                <th class="col-comp-cob">Financiador / Cobertura</th>
                <th class="col-comp-monto text-right">Debe</th>
                <th class="col-comp-monto text-right">Haber</th>
                <th class="col-comp-asoc">Asociado (Padre)</th>
                <th class="col-comp-grp">Grupo</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let c of comprobantesFiltrados">
                <td>
                  <span class="ac-tbadge"
                        [class.ac-tbadge-sky]="c.tipo === 'FC' || c.tipo === 'FAC' || c.tipo === 'FCE' || c.tipo === 'FR'"
                        [class.ac-tbadge-rose]="c.tipo === 'NC' || c.tipo === 'NCE'"
                        [class.ac-tbadge-emerald]="c.tipo === 'RC' || c.tipo === 'REC' || c.tipo === 'RCA' || c.tipo === 'RCB' || c.tipo === 'OP'"
                        [class.ac-tbadge-amber]="c.tipo === 'ND' || c.tipo === 'NDE'">
                    {{ c.tipo }}
                  </span>
                </td>
                <td class="ac-mono ac-cell-strong ac-nowrap">{{ c.comprobante }}</td>
                <td class="ac-cell-dim ac-num ac-nowrap">{{ c.fecha | date:'dd/MM/yyyy' }}</td>
                <td class="ac-cell-dim ac-num ac-nowrap">{{ c.periodo | date:'MM/yyyy' }}</td>
                <td class="col-comp-cob">
                  <div class="ac-cob-cell">
                    <span class="ac-cob-name" [title]="c.cobertura || ''">{{ c.cobertura || '-' }}</span>
                    <span class="ac-cob-code ac-mono" *ngIf="c.codigoCobertura">({{ c.codigoCobertura }})</span>
                  </div>
                </td>
                <td class="text-right ac-cell-amount ac-num ac-nowrap" [class.ac-text-sky]="c.debe > 0">
                  {{ c.debe > 0 ? ('$' + (c.debe | number:'1.2-2')) : '-' }}
                </td>
                <td class="text-right ac-cell-amount ac-num ac-nowrap" [class.ac-text-emerald]="c.haber > 0">
                  {{ c.haber > 0 ? ('$' + (c.haber | number:'1.2-2')) : '-' }}
                </td>
                <td class="col-comp-asoc">
                  <span class="ac-asoc-pill ac-mono" *ngIf="c.comprobanteAsociado">
                    <svg class="ac-ico ac-ico-xs"><use href="#ac-i-link2"/></svg>
                    <span>{{ c.comprobanteAsociado }}</span>
                  </span>
                  <span class="ac-text-muted" *ngIf="!c.comprobanteAsociado">-</span>
                </td>
                <td class="ac-nowrap">
                  <span class="ac-mono ac-text-muted ac-cell-xs" *ngIf="c.asociadogrupo">#{{ c.asociadogrupo }}</span>
                  <span class="ac-text-muted" *ngIf="!c.asociadogrupo">-</span>
                </td>
              </tr>
              <tr *ngIf="comprobantesFiltrados.length === 0">
                <td colspan="9" class="ac-m-empty">
                  No se encontraron comprobantes que coincidan con el filtro ingresado.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>

      <!-- Pie del Modal con Confirmaci\xF3n de Importaci\xF3n y Exportaci\xF3n a Excel -->
      <div class="ac-m-footer">
        <button type="button"
                class="ac-btn ac-m-btn-export"
                (click)="exportarComprobantesExcel()"
                [disabled]="exportandoComprobantes || !datosPrevisualizacion || datosPrevisualizacion.totalPendientes === 0"
                title="Descargar todos los comprobantes candidatos a importar en archivo Excel (.xlsx)">
          <svg class="ac-ico" *ngIf="!exportandoComprobantes"><use href="#ac-i-download"/></svg>
          <svg class="ac-ico ac-spin" *ngIf="exportandoComprobantes"><use href="#ac-i-refresh"/></svg>
          <span>
            {{ exportandoComprobantes ? 'Generando Excel...' : 'Exportar a Excel (.xlsx)' }}
          </span>
        </button>

        <div class="ac-m-footer-right">
          <button type="button" class="ac-btn ac-m-btn-cancel" (click)="cerrarModalPrevisualizacion()">
            Cancelar
          </button>

          <button type="button"
                  class="ac-btn ac-btn-primary ac-m-btn-confirm"
                  (click)="confirmarDesdePrevisualizacion()"
                  [disabled]="cargandoPrevisualizacion || exportandoComprobantes || !datosPrevisualizacion || datosPrevisualizacion.totalPendientes === 0">
            <svg class="ac-ico"><use href="#ac-i-check"/></svg>
            <span class="ac-num">
              Confirmar e Importar Ahora ({{ datosPrevisualizacion?.totalPendientes | number }} comprobantes)
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL DE RESULTADO DE SINCRONIZACI\xD3N -->
  <div class="modal-backdrop" *ngIf="mostrarModalResultado" (click)="cerrarModalResultado()">
    <div class="modal-dialog" (click)="$event.stopPropagation()">
      <div class="modal-header" [class.header-success]="resumenResultado?.exito" [class.header-error]="!resumenResultado?.exito">
        <div class="modal-title-group">
          <span class="modal-icon">{{ resumenResultado?.exito ? '\u2705' : '\u274C' }}</span>
          <div>
            <h3 class="modal-title">{{ resumenResultado?.exito ? 'Sincronizaci\xF3n Exitosa' : 'Aviso de Sincronizaci\xF3n' }}</h3>
            <span class="modal-subtitle">Proceso finalizado para el a\xF1o {{ resumenResultado?.anioProcesado }}</span>
          </div>
        </div>
        <button type="button" class="btn-close-modal" (click)="cerrarModalResultado()">\u2715</button>
      </div>

      <div class="modal-body">
        <p class="modal-message">{{ resumenResultado?.mensaje }}</p>

        <div class="results-summary-grid" *ngIf="resumenResultado?.exito">
          <div class="summary-item">
            <span class="summary-label">Le\xEDdos en Gesti\xF3n:</span>
            <span class="summary-value">{{ resumenResultado?.totalLeidosGestion }}</span>
          </div>
          <div class="summary-item item-highlight-success">
            <span class="summary-label">Nuevos Insertados:</span>
            <span class="summary-value">+{{ resumenResultado?.nuevosInsertados }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Omitidos (Ya Exist\xEDan):</span>
            <span class="summary-value">{{ resumenResultado?.existentesOmitidos }}</span>
          </div>
          <div class="summary-item item-highlight-info">
            <span class="summary-label">V\xEDnculos de la Tanda:</span>
            <span class="summary-value">{{ resumenResultado?.asociadosActualizados }}</span>
          </div>
          <div class="summary-item item-highlight-success" *ngIf="resumenResultado?.huerfanosReconciliados && (resumenResultado?.huerfanosReconciliados || 0) > 0">
            <span class="summary-label">Hu\xE9rfanos Hist\xF3ricos Reconciliados:</span>
            <span class="summary-value">+{{ resumenResultado?.huerfanosReconciliados }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Tiempo de Ejecuci\xF3n:</span>
            <span class="summary-value">{{ resumenResultado?.duracionMs }} ms</span>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn-modal-primary" (click)="cerrarModalResultado()">Aceptar</button>
      </div>
    </div>
  </div>

  <!-- MODAL DE PREVISUALIZACI\xD3N DE PRESTACIONES (amb_liquidado) -->
  <div class="modal-backdrop modal-preview-backdrop ac-m-backdrop" *ngIf="mostrarModalPrevPrestaciones" (click)="cerrarModalPrevPrestaciones()">
    <div class="ac-m-dialog" (click)="$event.stopPropagation()">
      <div class="ac-m-header">
        <div class="ac-m-title-group">
          <div class="ac-m-icon-box" aria-hidden="true">
            <svg class="ac-ico ac-ico-lg"><use href="#ac-i-activity"/></svg>
          </div>
          <div>
            <h3 class="ac-m-title">Previsualizaci\xF3n de Prestaciones a Importar</h3>
            <span class="ac-m-subtitle ac-num">
              Turnos ambulatorios e internaciones de Gesti\xF3n pendientes de migraci\xF3n a amb_liquidado (A\xF1o {{ anioSeleccionado }})
            </span>
          </div>
        </div>
        <button type="button" class="ac-m-close" (click)="cerrarModalPrevPrestaciones()" aria-label="Cerrar" title="Cerrar">
          <svg class="ac-ico"><use href="#ac-i-x"/></svg>
        </button>
      </div>

      <!-- Estado de Carga -->
      <div class="ac-m-loading" *ngIf="cargandoPrevPrestaciones">
        <div class="ac-m-spinner"></div>
        <p class="ac-m-loading-text">Extrayendo prestaciones desde Gesti\xF3n y verificando existencia en D\xE9bitos...</p>
        <span class="ac-m-loading-sub">Consultando tur_prestaciones e int_prestaciones. Esto puede tomar unos segundos.</span>
      </div>

      <!-- Contenido de la Previsualizaci\xF3n -->
      <div class="ac-m-body" *ngIf="!cargandoPrevPrestaciones && datosPrevPrestaciones">

        <!-- Barra Superior de M\xE9tricas -->
        <div class="ac-m-summary">
          <div class="ac-m-total">
            <span class="ac-m-total-label">Total a Importar:</span>
            <span class="ac-m-total-value ac-num">{{ datosPrevPrestaciones.totalPendientes | number }}</span>
          </div>

          <div class="ac-m-chips">
            <button type="button"
                    class="ac-m-chip ac-num"
                    [class.ac-m-chip-active]="filtroTipoPrevPrestaciones === 'TODOS' && !soloReimputacionesPrev"
                    (click)="seleccionarTipoPrestacion('TODOS')">
              TODOS ({{ datosPrevPrestaciones.totalPendientes | number }})
            </button>
            <button type="button"
                    class="ac-m-chip ac-num"
                    [class.ac-m-chip-active]="filtroTipoPrevPrestaciones === 'Ambulatorios'"
                    (click)="seleccionarTipoPrestacion('Ambulatorios')">
              <svg class="ac-ico ac-ico-xs"><use href="#ac-i-stethoscope"/></svg>
              <span>Ambulatorios: {{ datosPrevPrestaciones.totalAmbulatorios | number }}</span>
            </button>
            <button type="button"
                    class="ac-m-chip ac-num"
                    [class.ac-m-chip-active]="filtroTipoPrevPrestaciones === 'Internados'"
                    (click)="seleccionarTipoPrestacion('Internados')">
              <svg class="ac-ico ac-ico-xs"><use href="#ac-i-bed"/></svg>
              <span>Internados: {{ datosPrevPrestaciones.totalInternados | number }}</span>
            </button>
            <button type="button"
                    class="ac-m-chip ac-num"
                    *ngIf="(datosPrevPrestaciones.totalReimputaciones || 0) > 0"
                    [class.ac-m-chip-active]="soloReimputacionesPrev"
                    (click)="toggleFiltroReimputaciones()"
                    title="Filtrar solo prestaciones cuyo idregistro ya existe en otra factura anterior (combinable con Ambulatorios o Internados)">
              <svg class="ac-ico ac-ico-xs"><use href="#ac-i-repeat"/></svg>
              <span>Reimputaciones: {{ datosPrevPrestaciones.totalReimputaciones | number }}</span>
            </button>
          </div>

          <div class="ac-m-totals">
            <div class="ac-m-tot-item">
              <span class="ac-m-tot-lbl">Total Neto</span>
              <span class="ac-m-tot-val ac-text-sky ac-num">{{ datosPrevPrestaciones.sumaTotalNeto | currency:'ARS':'symbol-narrow':'1.2-2' }}</span>
            </div>
            <div class="ac-m-tot-item">
              <span class="ac-m-tot-lbl">Total General</span>
              <span class="ac-m-tot-val ac-text-emerald ac-num">{{ datosPrevPrestaciones.sumaTotal | currency:'ARS':'symbol-narrow':'1.2-2' }}</span>
            </div>
          </div>
        </div>

        <!-- Barra de B\xFAsqueda y Filtro R\xE1pido (sin bot\xF3n duplicado) -->
        <div class="ac-m-search-row">
          <div class="ac-m-search-wrap">
            <svg class="ac-ico ac-m-search-ico"><use href="#ac-i-search"/></svg>
            <input type="text"
                   class="ac-m-search-input"
                   [(ngModel)]="filtroTextoPrevPrestaciones"
                   placeholder="Buscar en la muestra por c\xF3digo, pr\xE1ctica, paciente, m\xE9dico, factura o cobertura..." />
            <button type="button"
                    class="ac-m-search-clear"
                    *ngIf="filtroTextoPrevPrestaciones"
                    (click)="filtroTextoPrevPrestaciones = ''"
                    aria-label="Limpiar b\xFAsqueda">
              <svg class="ac-ico ac-ico-sm"><use href="#ac-i-x"/></svg>
            </button>
          </div>

          <div class="ac-m-count ac-num">
            Mostrando <strong>{{ prestacionesFiltradas.length }}</strong> de {{ datosPrevPrestaciones.prestaciones.length }} prestaciones de la muestra
          </div>
        </div>

        <!-- Tabla de Prestaciones Candidatas -->
        <div class="ac-m-table-wrap">
          <table class="ac-m-table ac-m-table-prest">
            <thead>
              <tr>
                <th class="col-prest-tipo">Tipo</th>
                <th class="col-prest-fecha">Fecha</th>
                <th class="col-prest-pac">Paciente</th>
                <th class="col-prest-cod">C\xF3digo / Descripci\xF3n</th>
                <th class="col-prest-med">M\xE9dico Prestador</th>
                <th class="col-prest-fac">Factura Gesti\xF3n</th>
                <th class="col-prest-vinc">V\xEDnculo D\xE9bitos</th>
                <th class="col-prest-monto text-right">Total Neto</th>
                <th class="col-prest-monto text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of prestacionesFiltradas">
                <td class="col-prest-tipo">
                  <div class="ac-prest-badges">
                    <span class="ac-tbadge ac-tbadge-upper ac-nowrap"
                          [class.ac-tbadge-sky]="p.tiporegistro === 'Ambulatorios'"
                          [class.ac-tbadge-indigo]="p.tiporegistro === 'Internados'">
                      {{ p.tiporegistro }}
                    </span>
                    <span class="ac-tbadge ac-tbadge-amber ac-tbadge-inline ac-nowrap"
                          *ngIf="p.esReimputacionOtraFactura"
                          title="Este idregistro ya exist\xEDa en otra factura y fue reimputado a esta factura en Gesti\xF3n">
                      <svg class="ac-ico ac-ico-2xs"><use href="#ac-i-repeat"/></svg>
                      <span>Reimputaci\xF3n</span>
                    </span>
                  </div>
                </td>
                <td class="ac-cell-dim ac-num ac-nowrap">{{ p.fecha | date:'dd/MM/yyyy' }}</td>
                <td class="col-prest-pac">
                  <div class="ac-cell-stack">
                    <span class="ac-cell-strong ac-truncate" [title]="p.paciente || ''">{{ p.paciente || '-' }}</span>
                    <span class="ac-cell-sub ac-mono" *ngIf="p.carnet">Carnet: {{ p.carnet }}</span>
                  </div>
                </td>
                <td class="col-prest-cod">
                  <div class="ac-cell-stack">
                    <span class="ac-mono ac-text-sky ac-cell-code">{{ p.codigo || '-' }}</span>
                    <span class="ac-cell-desc ac-line-clamp-1" [title]="p.descripcion">{{ p.descripcion || '-' }}</span>
                  </div>
                </td>
                <td class="col-prest-med">
                  <span class="ac-cell-med ac-truncate" [title]="p.medico || ''">{{ p.medico || '-' }}</span>
                </td>
                <td class="col-prest-fac ac-nowrap">
                  <span class="ac-mono ac-cell-fac" *ngIf="p.facturaComprobante">{{ p.facturaComprobante }}</span>
                  <span class="ac-text-muted ac-cell-xs" *ngIf="!p.facturaComprobante">Sin factura</span>
                </td>
                <td class="col-prest-vinc ac-nowrap">
                  <span class="ac-vinc-badge ac-nowrap"
                        [class.ac-vinc-ok]="p.facturaExisteEnDebitos"
                        [class.ac-vinc-warn]="!p.facturaExisteEnDebitos">
                    <svg class="ac-ico ac-ico-xs" *ngIf="p.facturaExisteEnDebitos"><use href="#ac-i-check-circle"/></svg>
                    <svg class="ac-ico ac-ico-xs" *ngIf="!p.facturaExisteEnDebitos"><use href="#ac-i-alert-triangle"/></svg>
                    <span>{{ p.facturaExisteEnDebitos ? 'Enlazada' : 'Sin Factura' }}</span>
                  </span>
                </td>
                <td class="text-right ac-cell-amount ac-num ac-nowrap">{{ p.totalNeto | currency:'ARS':'symbol-narrow':'1.2-2' }}</td>
                <td class="text-right ac-cell-amount ac-cell-strong ac-num ac-nowrap">{{ p.total | currency:'ARS':'symbol-narrow':'1.2-2' }}</td>
              </tr>
              <tr *ngIf="prestacionesFiltradas.length === 0">
                <td colspan="9" class="ac-m-empty">
                  No se encontraron prestaciones que coincidan con los filtros aplicados.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>

      <!-- Footer Modal Prestaciones -->
      <div class="ac-m-footer">
        <button type="button"
                class="ac-btn ac-m-btn-export"
                (click)="exportarPrestacionesExcel()"
                [disabled]="exportandoPrestaciones || !prestacionesFiltradas.length"
                title="Descargar las prestaciones candidatas a importar en archivo Excel (.xlsx)">
          <svg class="ac-ico" *ngIf="!exportandoPrestaciones"><use href="#ac-i-download"/></svg>
          <svg class="ac-ico ac-spin" *ngIf="exportandoPrestaciones"><use href="#ac-i-refresh"/></svg>
          <span>
            {{ exportandoPrestaciones ? 'Generando Excel...' : 'Exportar a Excel (.xlsx)' }}
          </span>
        </button>

        <div class="ac-m-footer-right">
          <button type="button" class="ac-btn ac-m-btn-cancel" (click)="cerrarModalPrevPrestaciones()">
            Cerrar
          </button>

          <button type="button"
                  class="ac-btn ac-btn-primary ac-m-btn-confirm"
                  (click)="confirmarDesdePrevisualizacionPrestaciones()"
                  [disabled]="cargandoPrevPrestaciones || !datosPrevPrestaciones || datosPrevPrestaciones.totalPendientes === 0">
            <svg class="ac-ico"><use href="#ac-i-check"/></svg>
            <span class="ac-num">
              Confirmar e Importar Ahora ({{ datosPrevPrestaciones?.totalPendientes | number }} prestaciones)
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL DE RESULTADO DE SINCRONIZACI\xD3N DE PRESTACIONES -->
  <div class="modal-backdrop" *ngIf="mostrarModalResultadoPrestaciones" (click)="cerrarModalResultadoPrestaciones()">
    <div class="modal-dialog" (click)="$event.stopPropagation()">
      <div class="modal-header" [class.header-success]="resumenResultadoPrestaciones?.exito" [class.header-error]="!resumenResultadoPrestaciones?.exito">
        <div class="modal-title-group">
          <span class="modal-icon">{{ resumenResultadoPrestaciones?.exito ? '\u2705' : '\u274C' }}</span>
          <div>
            <h3 class="modal-title">{{ resumenResultadoPrestaciones?.exito ? 'Sincronizaci\xF3n de Prestaciones Exitosa' : 'Aviso de Sincronizaci\xF3n' }}</h3>
            <span class="modal-subtitle">Proceso de amb_liquidado finalizado para el a\xF1o {{ resumenResultadoPrestaciones?.anioProcesado }}</span>
          </div>
        </div>
        <button type="button" class="btn-close-modal" (click)="cerrarModalResultadoPrestaciones()">\u2715</button>
      </div>

      <div class="modal-body">
        <p class="modal-message">{{ resumenResultadoPrestaciones?.mensaje }}</p>

        <div class="results-summary-grid" *ngIf="resumenResultadoPrestaciones?.exito">
          <div class="summary-item">
            <span class="summary-label">Le\xEDdas en Gesti\xF3n:</span>
            <span class="summary-value">{{ resumenResultadoPrestaciones?.totalLeidosGestion | number }}</span>
          </div>
          <div class="summary-item item-highlight-success">
            <span class="summary-label">Nuevas Insertadas en amb_liquidado:</span>
            <span class="summary-value">+{{ resumenResultadoPrestaciones?.nuevasInsertadas | number }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Omitidas (Ya Exist\xEDan):</span>
            <span class="summary-value">{{ resumenResultadoPrestaciones?.existentesOmitidas | number }}</span>
          </div>
          <div class="summary-item item-highlight-info">
            <span class="summary-label">Vinculadas a Factura en Cabecera:</span>
            <span class="summary-value">{{ resumenResultadoPrestaciones?.vinculadasCabecera | number }}</span>
          </div>
          <div class="summary-item item-highlight-warning" *ngIf="(resumenResultadoPrestaciones?.huerfanasSinCabecera || 0) > 0">
            <span class="summary-label">Sin Factura en Cabecera (Hu\xE9rfanas):</span>
            <span class="summary-value">{{ resumenResultadoPrestaciones?.huerfanasSinCabecera | number }}</span>
          </div>
          <div class="summary-item item-highlight-success" *ngIf="(resumenResultadoPrestaciones?.huerfanasPreviasReconciliadas || 0) > 0">
            <span class="summary-label">Hu\xE9rfanas Previas Reconciliadas:</span>
            <span class="summary-value">+{{ resumenResultadoPrestaciones?.huerfanasPreviasReconciliadas | number }}</span>
          </div>
          <div class="summary-item item-highlight-info" *ngIf="(resumenResultadoPrestaciones?.importadasRevinculadas || 0) > 0">
            <span class="summary-label">Importadas Re-vinculadas a Fila Nativa:</span>
            <span class="summary-value">{{ resumenResultadoPrestaciones?.importadasRevinculadas | number }}</span>
          </div>
          <div class="summary-item item-highlight-warning" *ngIf="(resumenResultadoPrestaciones?.manualesCoincidentesDetectadas || 0) > 0">
            <span class="summary-label">Manuales Coincidentes (A Revisar):</span>
            <span class="summary-value">{{ resumenResultadoPrestaciones?.manualesCoincidentesDetectadas | number }}</span>
          </div>
          <div class="summary-item item-highlight-success" *ngIf="(resumenResultadoPrestaciones?.prestacionesActualizadas || 0) > 0">
            <span class="summary-label">Existentes Actualizadas desde Gesti\xF3n:</span>
            <span class="summary-value">{{ resumenResultadoPrestaciones?.prestacionesActualizadas | number }} ({{ resumenResultadoPrestaciones?.camposActualizados | number }} campos)</span>
          </div>
          <div class="summary-item item-highlight-warning" *ngIf="(resumenResultadoPrestaciones?.prestacionesBloqueadasNcNd || 0) > 0">
            <span class="summary-label">Bloqueadas por NC/ND (Alertas):</span>
            <span class="summary-value">\u26A0\uFE0F {{ resumenResultadoPrestaciones?.prestacionesBloqueadasNcNd | number }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Tiempo de Ejecuci\xF3n:</span>
            <span class="summary-value">{{ resumenResultadoPrestaciones?.duracionMs | number }} ms</span>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button"
                class="btn-modal-cancel"
                *ngIf="resumenResultadoPrestaciones?.idModificacion"
                (click)="verModificacionDesdeResultado(resumenResultadoPrestaciones?.idModificacion)">
          \u{1F4CB} Ver Detalle de Modificaciones
        </button>
        <button type="button" class="btn-modal-primary" (click)="cerrarModalResultadoPrestaciones()">Aceptar</button>
      </div>
    </div>
  </div>

  <!-- MODAL UNIFICADO: SIMULACI\xD3N Y CONFIRMACI\xD3N DE CAMBIOS DESDE GESTI\xD3N -->
  <div class="modal-backdrop modal-preview-backdrop" *ngIf="mostrarModalRefrescoCambios" (click)="cerrarModalRefrescoCambios()">
    <div class="modal-dialog modal-dialog-xl modal-refresco-anual" (click)="$event.stopPropagation()">
      <div class="modal-header header-preview header-refresco-cambios">
        <div class="modal-title-group">
          <span class="modal-icon">\u{1F504}</span>
          <div>
            <h3 class="modal-title">Detectar y Actualizar Cambios desde Gesti\xF3n</h3>
            <span class="modal-subtitle">
              A\xF1o seleccionado: <strong>{{ anioSeleccionado }}</strong> \u2014 Simulaci\xF3n previa y confirmaci\xF3n controlada
            </span>
          </div>
        </div>
        <button type="button" class="btn-close-modal" (click)="cerrarModalRefrescoCambios()" [disabled]="simulandoRefrescoCambios || aplicandoRefrescoCambios">\u2715</button>
      </div>

      <div class="modal-body modal-preview-body">
        <!-- Selector de alcance (Todo el a\xF1o / Mes puntual) -->
        <div class="refresco-scope-bar">
          <div class="scope-options-group">
            <label class="scope-radio-chip" [class.active]="alcanceRefrescoModo === 'ANIO'">
              <input type="radio" name="alcanceRefresco" value="ANIO" [(ngModel)]="alcanceRefrescoModo"
                     [disabled]="simulandoRefrescoCambios || aplicandoRefrescoCambios">
              <span>\u{1F4C5} Todo el a\xF1o {{ anioSeleccionado }}</span>
            </label>
            <label class="scope-radio-chip" [class.active]="alcanceRefrescoModo === 'MES'">
              <input type="radio" name="alcanceRefresco" value="MES" [(ngModel)]="alcanceRefrescoModo"
                     [disabled]="simulandoRefrescoCambios || aplicandoRefrescoCambios">
              <span>\u{1F5D3}\uFE0F Mes puntual</span>
            </label>
            <select class="scope-month-select"
                    *ngIf="alcanceRefrescoModo === 'MES'"
                    [(ngModel)]="mesRefrescoSeleccionado"
                    [disabled]="simulandoRefrescoCambios || aplicandoRefrescoCambios">
              <option *ngFor="let m of mesesOpciones" [ngValue]="m.valor">{{ m.nombre }} {{ anioSeleccionado }}</option>
            </select>
          </div>

          <button type="button"
                  class="btn-preview-action btn-simular-refresco"
                  (click)="simularRefrescoCambios()"
                  [disabled]="simulandoRefrescoCambios || aplicandoRefrescoCambios">
            <span class="btn-icon" [class.spinner]="simulandoRefrescoCambios">{{ simulandoRefrescoCambios ? '\u23F3' : '\u{1F50D}' }}</span>
            <span>{{ simulandoRefrescoCambios ? 'Simulando...' : 'Simular Cambios' }}</span>
          </button>
        </div>

        <div class="refresco-info-note">
          \u2139\uFE0F Revisa diferencias de <strong>c\xF3digo, descripci\xF3n, cantidad, coseguro e importes</strong> contra Gesti\xF3n.
          Las prestaciones <strong>refacturadas en m\xE1s de una factura</strong> conservan intacta la factura anterior, las
          <strong>manuales / forzadas</strong> no se tocan, y las filas con <strong>NC o ND</strong> actualizan sus valores
          de liquidaci\xF3n protegiendo 100% lo cargado por los operadores en <code>notadecredito</code> / <code>notadedebito</code>.
        </div>

        <div class="refresco-error-banner" *ngIf="errorRefrescoCambios">
          \u26A0\uFE0F {{ errorRefrescoCambios }}
        </div>

        <!-- Estado inicial antes de simular -->
        <div class="refresco-initial-state" *ngIf="!simulandoRefrescoCambios && !datosSimulacionRefresco && !errorRefrescoCambios">
          <div class="initial-icon">\u{1F50D}</div>
          <p class="initial-title">Seleccion\xE1 el alcance y presion\xE1 <strong>Simular Cambios</strong></p>
          <span class="initial-sub">
            Se consultar\xE1 la base Gesti\xF3n en modo solo lectura para previsualizar cada campo modificado antes de aplicar cambios.
          </span>
        </div>

        <!-- Spinner durante simulaci\xF3n -->
        <div class="modal-preview-loading" *ngIf="simulandoRefrescoCambios">
          <div class="preview-spinner"></div>
          <p class="loading-preview-text">Consultando Gesti\xF3n y comparando prestaciones...</p>
          <span class="loading-preview-sub">Verificando c\xF3digos, coseguros e importes del per\xEDodo seleccionado. Esto puede demorar unos segundos.</span>
        </div>

        <!-- Resultados de simulaci\xF3n -->
        <ng-container *ngIf="!simulandoRefrescoCambios && datosSimulacionRefresco && datosSimulacionRefresco.exito">
          <div class="refresco-kpis-grid">
            <div class="refresco-kpi-card">
              <span class="kpi-lbl">Facturas Evaluadas</span>
              <strong class="kpi-val">{{ datosSimulacionRefresco.facturasEvaluadas | number }}</strong>
              <span class="kpi-hint">{{ datosSimulacionRefresco.prestacionesEvaluadas | number }} prestaciones revisadas</span>
            </div>
            <div class="refresco-kpi-card kpi-ok">
              <span class="kpi-lbl">Prestaciones a Actualizar</span>
              <strong class="kpi-val">{{ datosSimulacionRefresco.prestacionesActualizadas | number }}</strong>
              <span class="kpi-hint">{{ datosSimulacionRefresco.camposActualizados | number }} campos en total</span>
            </div>
            <div class="refresco-kpi-card kpi-nc">
              <span class="kpi-lbl">Con NC/ND (Preservada)</span>
              <strong class="kpi-val">{{ datosSimulacionRefresco.prestacionesConNcNdActualizadas || 0 | number }}</strong>
              <span class="kpi-hint">{{ conteoSinNcNdSimulacion | number }} sin NC/ND</span>
            </div>
            <div class="refresco-kpi-card">
              <span class="kpi-lbl">Total Actual \u2192 Proyectado</span>
              <strong class="kpi-val kpi-val-mono">
                {{ datosSimulacionRefresco.totalAntes | currency:'ARS':'symbol-narrow':'1.2-2':'es-AR' }}
                \u2192
                {{ datosSimulacionRefresco.totalDespues | currency:'ARS':'symbol-narrow':'1.2-2':'es-AR' }}
              </strong>
              <span class="kpi-hint">{{ datosSimulacionRefresco.duracionMs | number }} ms</span>
            </div>
          </div>

          <div class="refresco-truncado-banner" *ngIf="datosSimulacionRefresco.detallesTruncados">
            \u26A0\uFE0F Se muestran los primeros <strong>{{ datosSimulacionRefresco.detalles.length | number }}</strong> campos en pantalla
            de <strong>{{ datosSimulacionRefresco.totalDetallesDetectados | number }}</strong> detectados.
            Al confirmar se aplicar\xE1n <strong>todos</strong> los cambios; si quer\xE9s inspeccionar un subconjunto completo, filtr\xE1 por <strong>Mes puntual</strong>.
          </div>

          <!-- Filtros de la simulaci\xF3n -->
          <div class="refresco-filters-panel" *ngIf="datosSimulacionRefresco.detalles.length > 0">
            <div class="refresco-filters-top-row">
              <div class="summary-chips-types">
                <button type="button" class="type-chip"
                        [class.type-chip-active]="filtroEstadoRefresco === 'TODOS'"
                        (click)="filtroEstadoRefresco = 'TODOS'">
                  Todos ({{ datosSimulacionRefresco.detalles.length | number }})
                </button>
                <button type="button" class="type-chip chip-rc"
                        [class.type-chip-active]="filtroEstadoRefresco === 'SIN_NC_ND'"
                        (click)="filtroEstadoRefresco = 'SIN_NC_ND'">
                  Sin NC/ND
                </button>
                <button type="button" class="type-chip chip-nd"
                        [class.type-chip-active]="filtroEstadoRefresco === 'CON_NC_ND'"
                        (click)="filtroEstadoRefresco = 'CON_NC_ND'">
                  Con NC/ND (preservada)
                </button>
              </div>

              <div class="refresco-inputs-row">
                <div class="refresco-filter-input-box">
                  <span class="filter-mini-icon">\u{1FA7A}</span>
                  <input type="text"
                         class="input-refresco-filter"
                         [(ngModel)]="filtroPrestacionRefresco"
                         placeholder="Filtrar por prestaci\xF3n (c\xF3digo, descripci\xF3n o ID reg.)..." />
                  <button type="button" class="btn-clear-mini" *ngIf="filtroPrestacionRefresco" (click)="filtroPrestacionRefresco = ''">\u2715</button>
                </div>

                <div class="refresco-filter-input-box">
                  <span class="filter-mini-icon">\u{1F464}</span>
                  <input type="text"
                         class="input-refresco-filter"
                         [(ngModel)]="filtroPacienteRefresco"
                         placeholder="Filtrar por paciente..." />
                  <button type="button" class="btn-clear-mini" *ngIf="filtroPacienteRefresco" (click)="filtroPacienteRefresco = ''">\u2715</button>
                </div>

                <button type="button" class="btn-refresco-clear-all" (click)="limpiarFiltrosRefresco()">
                  Limpiar filtros
                </button>
              </div>
            </div>

            <!-- Checkboxes por campo detectado -->
            <div class="refresco-campos-checkboxes" *ngIf="camposDetectadosRefresco.length > 0">
              <div class="campos-cb-header">
                <span class="campos-cb-title">Campos detectados:</span>
                <button type="button" class="btn-link-cb" (click)="seleccionarTodosCamposRefresco(true)">Todos</button>
                <span class="cb-sep">\xB7</span>
                <button type="button" class="btn-link-cb" (click)="seleccionarTodosCamposRefresco(false)">Ninguno</button>
                <span class="campos-cb-count">
                  Mostrando <strong>{{ detallesRefrescoFiltrados.length | number }}</strong> de {{ datosSimulacionRefresco.detalles.length | number }}
                </span>
              </div>

              <div class="campos-cb-list">
                <label class="campo-checkbox-pill"
                       *ngFor="let c of camposDetectadosRefresco"
                       [class.checked]="camposSeleccionadosRefresco.has(c.tipo)">
                  <input type="checkbox"
                         [checked]="camposSeleccionadosRefresco.has(c.tipo)"
                         (change)="toggleCampoRefresco(c.tipo)" />
                  <span>{{ c.label }}</span>
                  <span class="cb-badge">{{ c.count | number }}</span>
                </label>
              </div>
            </div>
          </div>

          <!-- Tabla ordenable -->
          <div class="preview-table-container refresco-sim-table-wrap" *ngIf="datosSimulacionRefresco.detalles.length > 0">
            <table class="preview-table refresco-sim-table">
              <thead>
                <tr>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('estado')">
                    Estado
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'estado' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('comprobante')">
                    Comprobante
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'comprobante' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('idregistro')">
                    ID Reg.
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'idregistro' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('fechaPrestacion')">
                    Fecha
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'fechaPrestacion' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('paciente')">
                    Paciente
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'paciente' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('codigo')">
                    Prestaci\xF3n
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'codigo' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('tipoModificacion')">
                    Campo
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'tipoModificacion' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('valorPrevio')">
                    Valor Actual
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'valorPrevio' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                  <th class="sortable-col" (click)="ordenarTablaRefresco('valorNuevo')">
                    Valor Gesti\xF3n
                    <span class="sort-indicator">{{ ordenColumnaRefresco === 'valorNuevo' ? (ordenDireccionRefresco === 'asc' ? '\u25B2' : '\u25BC') : '\u21C5' }}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let d of detallesRefrescoFiltrados"
                    [class.row-con-nc]="d.estado === 'ACTUALIZABLE_CON_NC_ND'">
                  <td>
                    <span class="badge-estado-sim"
                          [class.badge-sim-nc]="d.estado === 'ACTUALIZABLE_CON_NC_ND'"
                          [class.badge-sim-ok]="d.estado !== 'ACTUALIZABLE_CON_NC_ND'">
                      {{ d.estado === 'ACTUALIZABLE_CON_NC_ND' ? '\u{1F4DD} Con NC/ND (preservada)' : '\u2713 Actualizable' }}
                    </span>
                  </td>
                  <td class="font-mono">{{ d.comprobante || '-' }}</td>
                  <td class="font-mono">{{ d.idregistro ?? '-' }}</td>
                  <td class="font-mono">{{ d.fechaPrestacion ? (d.fechaPrestacion | date:'dd/MM/yyyy') : '-' }}</td>
                  <td class="td-paciente-clip" [title]="d.paciente || ''">{{ d.paciente || '-' }}</td>
                  <td class="td-prest-clip" [title]="(d.codigo || '') + ' - ' + (d.descripcion || '')">
                    <span class="codigo-mono" *ngIf="d.codigo">{{ d.codigo }}</span>
                    <span class="desc-prest-mini">{{ d.descripcion || '-' }}</span>
                  </td>
                  <td><span class="campo-chip">{{ d.tipoModificacion }}</span></td>
                  <td class="val-previo-sim">{{ d.valorPrevio || '\u2014' }}</td>
                  <td class="val-nuevo-sim">{{ d.valorNuevo || '\u2014' }}</td>
                </tr>
                <tr *ngIf="detallesRefrescoFiltrados.length === 0">
                  <td colspan="9" class="td-empty">
                    No hay cambios que coincidan con los filtros aplicados.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="refresco-sin-cambios-ok" *ngIf="datosSimulacionRefresco.detalles.length === 0">
            \u2705 {{ datosSimulacionRefresco.mensaje }}
          </div>
        </ng-container>
      </div>

      <div class="modal-footer footer-preview-flex">
        <button type="button" class="btn-modal-cancel"
                (click)="cerrarModalRefrescoCambios()"
                [disabled]="simulandoRefrescoCambios || aplicandoRefrescoCambios">
          Cerrar
        </button>

        <div class="footer-actions-right">
          <button type="button"
                  class="btn-modal-export-excel"
                  *ngIf="datosSimulacionRefresco && detallesRefrescoFiltrados.length > 0"
                  (click)="exportarSimulacionRefrescoExcel()"
                  [disabled]="exportandoRefrescoExcel || aplicandoRefrescoCambios">
            <span class="btn-icon">{{ exportandoRefrescoExcel ? '\u23F3' : '\u{1F4CA}' }}</span>
            <span>{{ exportandoRefrescoExcel ? 'Exportando...' : 'Exportar Muestra a Excel' }}</span>
          </button>

          <button type="button"
                  class="btn-modal-confirm-import"
                  *ngIf="datosSimulacionRefresco && datosSimulacionRefresco.exito && datosSimulacionRefresco.prestacionesActualizadas > 0"
                  (click)="confirmarRefrescoCambios()"
                  [disabled]="aplicandoRefrescoCambios || simulandoRefrescoCambios">
            <span class="btn-icon">{{ aplicandoRefrescoCambios ? '\u23F3' : '\u2705' }}</span>
            <span>
              {{ aplicandoRefrescoCambios
                 ? 'Aplicando cambios...'
                 : 'Confirmar y Actualizar (' + (datosSimulacionRefresco.prestacionesActualizadas | number) + ' prest.)' }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL DE HISTORIAL DE MODIFICACIONES DESDE GESTI\xD3N -->
  <app-historial-modificaciones-modal
    [visible]="mostrarModalHistorialModificaciones"
    [idModificacionInicial]="idModificacionInicialHistorial"
    (cerrar)="cerrarHistorialModificaciones()">
  </app-historial-modificaciones-modal>

  <!-- MODAL DE EQUIVALENCIAS DE C\xD3DIGOS DE PRESTACIONES -->
  <app-equivalencias-codigos-modal
    [visible]="mostrarModalEquivalencias"
    (cerrar)="cerrarModalEquivalencias()"
    (actualizado)="cargarEstadoEquivalencias()">
  </app-equivalencias-codigos-modal>

  <!-- MODAL DE EXTRACCI\xD3N DE D\xC9BITOS TRABAJADOS A EXCEL -->
  <app-extraer-debitos-modal
    [visible]="mostrarModalExtraerDebitos"
    (cerrar)="cerrarModalExtraerDebitos()"
    (exportacionExitosa)="onExportacionDebitosExitosa($event)">
  </app-extraer-debitos-modal>

</div>
`, styles: ['/* src/app/features/admin/admin-home.component.css */\n:host {\n  display: block;\n  min-height: calc(100vh - 70px);\n  background:\n    linear-gradient(\n      135deg,\n      #0f172a 0%,\n      #1e293b 50%,\n      #0f172a 100%);\n  color: #f8fafc;\n  font-family:\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    "Helvetica Neue",\n    Arial,\n    sans-serif;\n  padding: 28px 36px 60px 36px;\n  box-sizing: border-box;\n}\n.admin-dashboard-container {\n  max-width: 1400px;\n  margin: 0 auto;\n}\n.admin-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  flex-wrap: wrap;\n  gap: 20px;\n  margin-bottom: 28px;\n  padding-bottom: 20px;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.08);\n}\n.header-badge {\n  display: inline-block;\n  font-size: 0.75rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  background: rgba(56, 189, 248, 0.15);\n  color: #38bdf8;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n  margin-bottom: 8px;\n}\n.main-title {\n  font-size: 1.85rem;\n  font-weight: 800;\n  letter-spacing: -0.02em;\n  margin: 0 0 6px 0;\n  background:\n    linear-gradient(\n      135deg,\n      #ffffff 0%,\n      #cbd5e1 100%);\n  -webkit-background-clip: text;\n  -webkit-text-fill-color: transparent;\n}\n.subtitle {\n  font-size: 0.95rem;\n  color: #94a3b8;\n  margin: 0;\n  max-width: 650px;\n  line-height: 1.45;\n}\n.header-controls {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.control-group {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  background: rgba(30, 41, 59, 0.8);\n  padding: 6px 12px;\n  border-radius: 10px;\n  border: 1px solid rgba(255, 255, 255, 0.1);\n}\n.control-group label {\n  font-size: 0.82rem;\n  font-weight: 600;\n  color: #94a3b8;\n}\n.select-anio {\n  background: #0f172a;\n  color: #f8fafc;\n  border: 1px solid rgba(255, 255, 255, 0.15);\n  padding: 6px 12px;\n  border-radius: 6px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  outline: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.select-anio:focus {\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.2);\n}\n.btn-refresh {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  background: rgba(30, 41, 59, 0.9);\n  color: #e2e8f0;\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  padding: 10px 16px;\n  border-radius: 10px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-refresh:hover:not(:disabled) {\n  background: #334155;\n  color: #ffffff;\n  border-color: rgba(255, 255, 255, 0.25);\n  transform: translateY(-1px);\n}\n.btn-refresh:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n.refresh-icon.spinning {\n  display: inline-block;\n  animation: spin 1s linear infinite;\n}\n@keyframes spin {\n  from {\n    transform: rotate(0deg);\n  }\n  to {\n    transform: rotate(360deg);\n  }\n}\n.alert-banner {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  padding: 14px 20px;\n  border-radius: 12px;\n  margin-bottom: 24px;\n  background: rgba(239, 68, 68, 0.12);\n  border: 1px solid rgba(239, 68, 68, 0.3);\n  color: #fca5a5;\n  font-size: 0.9rem;\n}\n.alert-banner.alert-success {\n  background: rgba(34, 197, 94, 0.12);\n  border: 1px solid rgba(34, 197, 94, 0.35);\n  color: #86efac;\n}\n.alert-btn-retry {\n  margin-left: auto;\n  background: #ef4444;\n  color: #ffffff;\n  border: none;\n  padding: 6px 14px;\n  border-radius: 6px;\n  font-size: 0.8rem;\n  font-weight: 600;\n  cursor: pointer;\n}\n.dashboard-grid {\n  display: grid;\n  grid-template-columns: repeat(12, 1fr);\n  gap: 24px;\n}\n.card-standard,\n.card-hero {\n  background: rgba(30, 41, 59, 0.65);\n  -webkit-backdrop-filter: blur(12px);\n  backdrop-filter: blur(12px);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  border-radius: 18px;\n  padding: 24px 28px;\n  box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.4);\n  transition:\n    transform 0.25s ease,\n    box-shadow 0.25s ease,\n    border-color 0.25s ease;\n}\n.card-standard:hover {\n  border-color: rgba(255, 255, 255, 0.15);\n  transform: translateY(-2px);\n  box-shadow: 0 16px 36px -12px rgba(0, 0, 0, 0.5);\n}\n.card-header-flex {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  gap: 16px;\n  margin-bottom: 20px;\n}\n.card-title-group {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.card-icon {\n  font-size: 1.5rem;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 44px;\n  height: 44px;\n  border-radius: 12px;\n  background: rgba(255, 255, 255, 0.05);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.card-title {\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #f1f5f9;\n  margin: 0 0 3px 0;\n}\n.card-subtitle {\n  font-size: 0.82rem;\n  color: #94a3b8;\n  margin: 0;\n}\n.card-hero.card-sync {\n  grid-column: span 12;\n  background:\n    radial-gradient(\n      circle at 80% 20%,\n      rgba(56, 189, 248, 0.08) 0%,\n      rgba(30, 41, 59, 0.75) 100%);\n  border: 1px solid rgba(56, 189, 248, 0.25);\n  position: relative;\n  overflow: hidden;\n}\n.card-hero.card-sync::before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 3px;\n  background:\n    linear-gradient(\n      90deg,\n      #38bdf8,\n      #818cf8,\n      #c084fc);\n}\n.sync-status-badge {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  padding: 6px 16px;\n  border-radius: 9999px;\n  font-size: 0.82rem;\n  font-weight: 700;\n  letter-spacing: 0.02em;\n}\n.status-indicator-dot {\n  width: 9px;\n  height: 9px;\n  border-radius: 50%;\n}\n.sync-status-badge.status-loading {\n  background: rgba(148, 163, 184, 0.15);\n  color: #94a3b8;\n  border: 1px solid rgba(148, 163, 184, 0.35);\n}\n.sync-status-badge.status-loading .status-indicator-dot {\n  background: #94a3b8;\n  box-shadow: 0 0 8px #94a3b8;\n  animation: pulse-dot 1s infinite;\n}\n.sync-status-badge.status-ok {\n  background: rgba(34, 197, 94, 0.15);\n  color: #4ade80;\n  border: 1px solid rgba(34, 197, 94, 0.35);\n}\n.sync-status-badge.status-ok .status-indicator-dot {\n  background: #22c55e;\n  box-shadow: 0 0 8px #22c55e;\n}\n.sync-status-badge.status-pending {\n  background: rgba(245, 158, 11, 0.15);\n  color: #fbbf24;\n  border: 1px solid rgba(245, 158, 11, 0.35);\n}\n.sync-status-badge.status-pending .status-indicator-dot {\n  background: #f59e0b;\n  box-shadow: 0 0 8px #f59e0b;\n  animation: pulse-dot 1.8s infinite;\n}\n.sync-status-badge.status-error {\n  background: rgba(239, 68, 68, 0.15);\n  color: #f87171;\n  border: 1px solid rgba(239, 68, 68, 0.35);\n}\n.sync-status-badge.status-error .status-indicator-dot {\n  background: #ef4444;\n}\n@keyframes pulse-dot {\n  0% {\n    transform: scale(0.95);\n    opacity: 0.8;\n  }\n  50% {\n    transform: scale(1.25);\n    opacity: 1;\n  }\n  100% {\n    transform: scale(0.95);\n    opacity: 0.8;\n  }\n}\n.sync-metrics-grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n  margin: 22px 0;\n}\n.metric-box {\n  background: rgba(15, 23, 42, 0.6);\n  border: 1px solid rgba(255, 255, 255, 0.06);\n  padding: 18px 20px;\n  border-radius: 14px;\n  display: flex;\n  flex-direction: column;\n}\n.metric-label {\n  font-size: 0.78rem;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.05em;\n  color: #94a3b8;\n  margin-bottom: 6px;\n}\n.metric-value {\n  font-size: 2rem;\n  font-weight: 800;\n  color: #ffffff;\n  letter-spacing: -0.02em;\n  margin-bottom: 4px;\n}\n.metric-value.highlight-warning {\n  color: #fbbf24;\n}\n.metric-value.highlight-ok {\n  color: #4ade80;\n}\n.metric-value-small {\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #f1f5f9;\n  margin-bottom: 4px;\n}\n.metric-hint {\n  font-size: 0.75rem;\n  color: #64748b;\n}\n.sync-progress-container {\n  margin: 16px 0;\n  padding: 14px 18px;\n  background: rgba(15, 23, 42, 0.8);\n  border-radius: 12px;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n}\n.progress-bar-animated {\n  height: 6px;\n  width: 100%;\n  background:\n    linear-gradient(\n      90deg,\n      #38bdf8,\n      #818cf8,\n      #38bdf8);\n  background-size: 200% 100%;\n  border-radius: 9999px;\n  animation: move-gradient 1.5s linear infinite;\n}\n@keyframes move-gradient {\n  0% {\n    background-position: 100% 0;\n  }\n  100% {\n    background-position: -100% 0;\n  }\n}\n.progress-caption {\n  font-size: 0.85rem;\n  color: #38bdf8;\n  font-weight: 600;\n  margin: 10px 0 0 0;\n  text-align: center;\n}\n.sync-actions-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 16px;\n  padding-top: 10px;\n}\n.btn-sync-action {\n  display: inline-flex;\n  align-items: center;\n  gap: 12px;\n  background:\n    linear-gradient(\n      135deg,\n      #0284c7 0%,\n      #2563eb 100%);\n  color: #ffffff;\n  border: none;\n  padding: 14px 28px;\n  border-radius: 12px;\n  font-size: 0.95rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 4px 18px rgba(37, 99, 235, 0.35);\n  transition: all 0.25s ease;\n}\n.btn-sync-action:hover:not(:disabled) {\n  transform: translateY(-2px);\n  box-shadow: 0 8px 24px rgba(37, 99, 235, 0.5);\n  background:\n    linear-gradient(\n      135deg,\n      #0369a1 0%,\n      #1d4ed8 100%);\n}\n.btn-sync-action:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n  box-shadow: none;\n}\n.btn-sync-action .spinner {\n  display: inline-block;\n  animation: spin 1s linear infinite;\n}\n.sync-disclaimer {\n  font-size: 0.82rem;\n  color: #94a3b8;\n}\n.card-health {\n  grid-column: span 6;\n}\n.badge-health {\n  font-size: 0.72rem;\n  font-weight: 700;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  letter-spacing: 0.05em;\n}\n.badge-health-ok {\n  background: rgba(34, 197, 94, 0.15);\n  color: #4ade80;\n  border: 1px solid rgba(34, 197, 94, 0.3);\n}\n.badge-health-fail {\n  background: rgba(239, 68, 68, 0.15);\n  color: #f87171;\n  border: 1px solid rgba(239, 68, 68, 0.3);\n}\n.health-message {\n  font-size: 0.88rem;\n  margin: 0 0 16px 0;\n  padding: 10px 14px;\n  border-radius: 10px;\n}\n.health-message-ok {\n  background: rgba(34, 197, 94, 0.08);\n  color: #86efac;\n  border-left: 3px solid #22c55e;\n}\n.health-message-fail {\n  background: rgba(239, 68, 68, 0.08);\n  color: #fca5a5;\n  border-left: 3px solid #ef4444;\n}\n.health-specs {\n  display: grid;\n  grid-template-columns: repeat(2, 1fr);\n  gap: 12px;\n}\n.spec-item {\n  background: rgba(15, 23, 42, 0.4);\n  padding: 10px 14px;\n  border-radius: 8px;\n  display: flex;\n  justify-content: space-between;\n  font-size: 0.82rem;\n}\n.spec-label {\n  color: #94a3b8;\n  font-weight: 600;\n}\n.spec-value {\n  color: #e2e8f0;\n  font-family: monospace;\n  font-weight: 600;\n}\n.card-integrity {\n  grid-column: span 6;\n}\n.integrity-grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n.integrity-stat {\n  background: rgba(15, 23, 42, 0.5);\n  border: 1px solid rgba(255, 255, 255, 0.06);\n  padding: 14px 16px;\n  border-radius: 12px;\n  display: flex;\n  flex-direction: column;\n}\n.stat-top {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin-bottom: 6px;\n}\n.stat-icon {\n  font-size: 1.1rem;\n}\n.stat-title {\n  font-size: 0.75rem;\n  font-weight: 600;\n  color: #94a3b8;\n}\n.stat-num {\n  font-size: 1.5rem;\n  font-weight: 800;\n  color: #f8fafc;\n  margin-bottom: 2px;\n}\n.stat-desc {\n  font-size: 0.72rem;\n  color: #64748b;\n}\n.stat-warning .stat-num {\n  color: #fbbf24;\n}\n.stat-actions {\n  margin-top: 12px;\n}\n.btn-stat-export {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  width: 100%;\n  padding: 8px 12px;\n  background: rgba(245, 158, 11, 0.12);\n  border: 1px solid rgba(245, 158, 11, 0.35);\n  color: #fbbf24;\n  border-radius: 8px;\n  font-size: 0.78rem;\n  font-weight: 700;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-stat-export:hover:not(:disabled) {\n  background: rgba(245, 158, 11, 0.25);\n  border-color: rgba(245, 158, 11, 0.6);\n  color: #fef3c7;\n  transform: translateY(-1px);\n  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.2);\n}\n.btn-stat-export:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n  transform: none;\n}\n.card-shortcuts {\n  grid-column: span 12;\n}\n.shortcuts-grid {\n  display: grid;\n  grid-template-columns: repeat(2, 1fr);\n  gap: 16px;\n}\n.btn-shortcut {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  background: rgba(15, 23, 42, 0.5);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  padding: 14px 18px;\n  border-radius: 12px;\n  color: #f8fafc;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  text-align: left;\n}\n.btn-shortcut:hover {\n  background: rgba(56, 189, 248, 0.1);\n  border-color: rgba(56, 189, 248, 0.3);\n  transform: translateX(4px);\n}\n.shortcut-icon {\n  font-size: 1.6rem;\n}\n.shortcut-text {\n  flex: 1;\n  display: flex;\n  flex-direction: column;\n}\n.shortcut-text strong {\n  font-size: 0.95rem;\n  color: #ffffff;\n  margin-bottom: 2px;\n}\n.shortcut-text span {\n  font-size: 0.78rem;\n  color: #94a3b8;\n}\n.shortcut-arrow {\n  font-size: 1.1rem;\n  color: #38bdf8;\n  transition: transform 0.2s ease;\n}\n.btn-shortcut:hover .shortcut-arrow {\n  transform: translateX(4px);\n}\n.modal-backdrop {\n  position: fixed;\n  inset: 0;\n  background: rgba(15, 23, 42, 0.8);\n  -webkit-backdrop-filter: blur(8px);\n  backdrop-filter: blur(8px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 9999;\n  padding: 20px;\n}\n.modal-dialog {\n  background: #1e293b;\n  border: 1px solid rgba(255, 255, 255, 0.15);\n  border-radius: 20px;\n  width: 100%;\n  max-width: 520px;\n  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);\n  overflow: hidden;\n  animation: modal-enter 0.25s cubic-bezier(0.16, 1, 0.3, 1);\n}\n@keyframes modal-enter {\n  from {\n    opacity: 0;\n    transform: scale(0.92) translateY(10px);\n  }\n  to {\n    opacity: 1;\n    transform: scale(1) translateY(0);\n  }\n}\n.modal-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 20px 24px;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.1);\n}\n.modal-header.header-success {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(34, 197, 94, 0.15) 0%,\n      rgba(30, 41, 59, 1) 100%);\n}\n.modal-header.header-error {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(239, 68, 68, 0.15) 0%,\n      rgba(30, 41, 59, 1) 100%);\n}\n.modal-title-group {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.modal-icon {\n  font-size: 1.5rem;\n}\n.modal-title {\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #ffffff;\n  margin: 0;\n}\n.modal-subtitle {\n  font-size: 0.78rem;\n  color: #94a3b8;\n}\n.btn-close-modal {\n  background: transparent;\n  border: none;\n  color: #94a3b8;\n  font-size: 1.1rem;\n  cursor: pointer;\n  padding: 4px 8px;\n  border-radius: 6px;\n  transition: all 0.2s ease;\n}\n.btn-close-modal:hover {\n  background: rgba(255, 255, 255, 0.1);\n  color: #ffffff;\n}\n.modal-body {\n  padding: 24px;\n}\n.modal-message {\n  font-size: 0.95rem;\n  color: #cbd5e1;\n  line-height: 1.5;\n  margin: 0 0 20px 0;\n}\n.results-summary-grid {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  background: #0f172a;\n  padding: 16px;\n  border-radius: 12px;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.summary-item {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  font-size: 0.88rem;\n  padding: 6px 0;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.05);\n}\n.summary-item:last-child {\n  border-bottom: none;\n}\n.summary-label {\n  color: #94a3b8;\n}\n.summary-value {\n  font-weight: 700;\n  color: #f1f5f9;\n}\n.item-highlight-success .summary-value {\n  color: #4ade80;\n  font-size: 1rem;\n}\n.item-highlight-info .summary-value {\n  color: #38bdf8;\n}\n.modal-footer {\n  display: flex;\n  justify-content: flex-end;\n  padding: 16px 24px;\n  background: rgba(15, 23, 42, 0.5);\n  border-top: 1px solid rgba(255, 255, 255, 0.08);\n}\n.btn-modal-primary {\n  background: #0284c7;\n  color: #ffffff;\n  border: none;\n  padding: 10px 24px;\n  border-radius: 8px;\n  font-size: 0.9rem;\n  font-weight: 700;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-modal-primary:hover {\n  background: #0369a1;\n}\n@media (max-width: 1024px) {\n  .dashboard-grid {\n    grid-template-columns: 1fr;\n  }\n  .card-hero.card-sync,\n  .card-health,\n  .card-integrity,\n  .card-future-phase,\n  .card-shortcuts {\n    grid-column: span 1;\n  }\n  .sync-metrics-grid {\n    grid-template-columns: 1fr;\n  }\n}\n@media (max-width: 640px) {\n  :host {\n    padding: 16px;\n  }\n  .admin-header {\n    flex-direction: column;\n    align-items: stretch;\n  }\n  .header-controls {\n    flex-direction: column;\n    align-items: stretch;\n  }\n  .integrity-grid {\n    grid-template-columns: 1fr;\n  }\n  .health-specs {\n    grid-template-columns: 1fr;\n  }\n  .sync-actions-row {\n    flex-direction: column;\n    align-items: stretch;\n  }\n  .btn-sync-action,\n  .btn-preview-action {\n    justify-content: center;\n  }\n}\n.actions-buttons-group {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.btn-preview-action {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  background:\n    linear-gradient(\n      135deg,\n      #0284c7 0%,\n      #2563eb 100%);\n  color: #ffffff;\n  border: none;\n  padding: 14px 26px;\n  border-radius: 12px;\n  font-size: 0.95rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 4px 18px rgba(37, 99, 235, 0.35);\n  transition: all 0.25s ease;\n}\n.btn-preview-action:hover:not(:disabled) {\n  transform: translateY(-2px);\n  box-shadow: 0 8px 24px rgba(37, 99, 235, 0.5);\n  background:\n    linear-gradient(\n      135deg,\n      #0369a1 0%,\n      #1d4ed8 100%);\n}\n.btn-preview-action:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n  box-shadow: none;\n}\n.btn-sync-secondary {\n  background: rgba(30, 41, 59, 0.9);\n  color: #cbd5e1;\n  border: 1px solid rgba(255, 255, 255, 0.15);\n  box-shadow: none;\n}\n.btn-sync-secondary:hover:not(:disabled) {\n  background: #334155;\n  color: #ffffff;\n  border-color: rgba(255, 255, 255, 0.3);\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);\n}\n.modal-dialog.modal-dialog-xl {\n  max-width: 1200px;\n  width: 95vw;\n  max-height: 90vh;\n  display: flex;\n  flex-direction: column;\n}\n.header-preview {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(56, 189, 248, 0.15) 0%,\n      rgba(30, 41, 59, 1) 100%);\n  border-bottom: 1px solid rgba(56, 189, 248, 0.2);\n}\n.modal-preview-loading {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 60px 24px;\n}\n.preview-spinner {\n  width: 50px;\n  height: 50px;\n  border: 4px solid rgba(56, 189, 248, 0.2);\n  border-top-color: #38bdf8;\n  border-radius: 50%;\n  animation: spin 1s linear infinite;\n  margin-bottom: 18px;\n}\n.loading-preview-text {\n  font-size: 1.05rem;\n  font-weight: 700;\n  color: #f1f5f9;\n  margin: 0 0 6px 0;\n}\n.loading-preview-sub {\n  font-size: 0.85rem;\n  color: #94a3b8;\n}\n.modal-preview-body {\n  padding: 20px 24px;\n  overflow-y: auto;\n  flex: 1;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n.preview-summary-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 14px;\n  background: #0f172a;\n  padding: 12px 18px;\n  border-radius: 14px;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.summary-chip.total-chip {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.total-chip .chip-label {\n  font-size: 0.8rem;\n  font-weight: 600;\n  color: #94a3b8;\n}\n.total-chip .chip-value {\n  font-size: 1.3rem;\n  font-weight: 800;\n  color: #38bdf8;\n}\n.summary-chips-types {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n.type-chip {\n  background: rgba(30, 41, 59, 0.8);\n  border: 1px solid rgba(255, 255, 255, 0.1);\n  color: #94a3b8;\n  font-size: 0.78rem;\n  font-weight: 700;\n  padding: 5px 12px;\n  border-radius: 9999px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.type-chip:hover {\n  color: #ffffff;\n  border-color: rgba(255, 255, 255, 0.25);\n}\n.type-chip.type-chip-active {\n  background: #38bdf8;\n  color: #0f172a;\n  border-color: #38bdf8;\n}\n.type-chip.chip-fc.type-chip-active {\n  background: #3b82f6;\n  color: #ffffff;\n  border-color: #3b82f6;\n}\n.type-chip.chip-nc.type-chip-active {\n  background: #ef4444;\n  color: #ffffff;\n  border-color: #ef4444;\n}\n.type-chip.chip-rc.type-chip-active {\n  background: #10b981;\n  color: #ffffff;\n  border-color: #10b981;\n}\n.type-chip.chip-nd.type-chip-active {\n  background: #f59e0b;\n  color: #ffffff;\n  border-color: #f59e0b;\n}\n.summary-totals-box {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n}\n.tot-item {\n  display: flex;\n  flex-direction: column;\n}\n.tot-lbl {\n  font-size: 0.72rem;\n  color: #64748b;\n  font-weight: 600;\n  text-transform: uppercase;\n}\n.tot-val {\n  font-size: 0.95rem;\n  font-weight: 700;\n  font-family: monospace;\n}\n.val-debe {\n  color: #38bdf8;\n}\n.val-haber {\n  color: #4ade80;\n}\n.preview-search-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  flex-wrap: wrap;\n}\n.search-input-wrapper {\n  position: relative;\n  flex: 1;\n  min-width: 320px;\n}\n.search-icon {\n  position: absolute;\n  left: 14px;\n  top: 50%;\n  transform: translateY(-50%);\n  font-size: 0.95rem;\n  color: #64748b;\n  pointer-events: none;\n}\n.input-search-preview {\n  width: 100%;\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  color: #f8fafc;\n  padding: 10px 38px 10px 42px;\n  border-radius: 10px;\n  font-size: 0.88rem;\n  outline: none;\n  transition: all 0.2s ease;\n  box-sizing: border-box;\n}\n.input-search-preview:focus {\n  border-color: #a855f7;\n  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.2);\n}\n.btn-clear-search {\n  position: absolute;\n  right: 12px;\n  top: 50%;\n  transform: translateY(-50%);\n  background: transparent;\n  border: none;\n  color: #94a3b8;\n  cursor: pointer;\n  font-size: 0.85rem;\n  padding: 4px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}\n.btn-clear-search:hover {\n  color: #f8fafc;\n}\n.preview-count-label {\n  font-size: 0.84rem;\n  color: #94a3b8;\n  white-space: nowrap;\n}\n.preview-count-label strong {\n  color: #f1f5f9;\n}\n.preview-table-container {\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  border-radius: 12px;\n  overflow: auto;\n  max-height: 480px;\n}\n.preview-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.82rem;\n  text-align: left;\n}\n.preview-table th {\n  background: #1e293b;\n  color: #94a3b8;\n  font-weight: 700;\n  text-transform: uppercase;\n  font-size: 0.72rem;\n  letter-spacing: 0.05em;\n  padding: 12px 14px;\n  position: sticky;\n  top: 0;\n  z-index: 2;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.1);\n}\n.preview-table td {\n  padding: 10px 14px;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.05);\n  color: #e2e8f0;\n  white-space: nowrap;\n}\n.preview-table tbody tr:hover {\n  background: rgba(255, 255, 255, 0.03);\n}\n.badge-tipo-doc {\n  display: inline-block;\n  padding: 3px 8px;\n  border-radius: 6px;\n  font-weight: 800;\n  font-size: 0.72rem;\n  letter-spacing: 0.04em;\n}\n.badge-fc {\n  background: rgba(59, 130, 246, 0.2);\n  color: #60a5fa;\n  border: 1px solid rgba(59, 130, 246, 0.4);\n}\n.badge-nc {\n  background: rgba(239, 68, 68, 0.2);\n  color: #f87171;\n  border: 1px solid rgba(239, 68, 68, 0.4);\n}\n.badge-rc {\n  background: rgba(16, 185, 129, 0.2);\n  color: #34d399;\n  border: 1px solid rgba(16, 185, 129, 0.4);\n}\n.badge-nd {\n  background: rgba(245, 158, 11, 0.2);\n  color: #fbbf24;\n  border: 1px solid rgba(245, 158, 11, 0.4);\n}\n.font-mono {\n  font-family: monospace;\n}\n.font-bold {\n  font-weight: 700;\n}\n.text-right {\n  text-align: right;\n}\n.cob-name {\n  font-weight: 600;\n  color: #f1f5f9;\n  margin-right: 6px;\n}\n.cob-code {\n  font-size: 0.75rem;\n  color: #64748b;\n  font-family: monospace;\n}\n.asoc-badge {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  background: rgba(129, 140, 248, 0.15);\n  color: #a5b4fc;\n  font-family: monospace;\n  font-size: 0.75rem;\n}\n.td-empty {\n  text-align: center;\n  padding: 40px;\n  color: #64748b;\n  font-size: 0.9rem;\n}\n.footer-preview-flex {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.btn-modal-cancel {\n  background: transparent;\n  color: #94a3b8;\n  border: 1px solid rgba(255, 255, 255, 0.15);\n  padding: 10px 20px;\n  border-radius: 10px;\n  font-size: 0.88rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-modal-cancel:hover {\n  background: rgba(255, 255, 255, 0.05);\n  color: #ffffff;\n}\n.btn-modal-confirm-import {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  background:\n    linear-gradient(\n      135deg,\n      #16a34a 0%,\n      #15803d 100%);\n  color: #ffffff;\n  border: none;\n  padding: 12px 28px;\n  border-radius: 10px;\n  font-size: 0.95rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 4px 18px rgba(22, 163, 74, 0.35);\n  transition: all 0.25s ease;\n}\n.btn-modal-confirm-import:hover:not(:disabled) {\n  transform: translateY(-1px);\n  box-shadow: 0 8px 24px rgba(22, 163, 74, 0.5);\n  background:\n    linear-gradient(\n      135deg,\n      #15803d 0%,\n      #166534 100%);\n}\n.btn-modal-confirm-import:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n}\n.preview-table-container {\n  position: relative;\n}\n.table-loading-active table {\n  opacity: 0.4;\n  pointer-events: none;\n}\n.table-loading-overlay {\n  position: absolute;\n  top: 40%;\n  left: 50%;\n  transform: translate(-50%, -50%);\n  z-index: 10;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  background: rgba(15, 23, 42, 0.9);\n  padding: 10px 20px;\n  border-radius: 9999px;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n  color: #38bdf8;\n  font-size: 0.88rem;\n  font-weight: 600;\n  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);\n}\n.mini-spinner {\n  width: 16px;\n  height: 16px;\n  border: 2px solid rgba(56, 189, 248, 0.3);\n  border-top-color: #38bdf8;\n  border-radius: 50%;\n  animation: spin 0.8s linear infinite;\n  display: inline-block;\n}\n.card-hero.card-prestaciones {\n  grid-column: span 12;\n  background:\n    radial-gradient(\n      circle at 80% 20%,\n      rgba(168, 85, 247, 0.08) 0%,\n      rgba(30, 41, 59, 0.8) 100%);\n  border: 1px solid rgba(168, 85, 247, 0.28);\n  position: relative;\n  overflow: hidden;\n}\n.card-hero.card-prestaciones::before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 3px;\n  background:\n    linear-gradient(\n      90deg,\n      #9333ea,\n      #c084fc,\n      #38bdf8);\n}\n.prestaciones-metrics-grid {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 16px;\n  margin: 22px 0;\n}\n.actions-buttons-group {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.bar-prestaciones {\n  background:\n    linear-gradient(\n      90deg,\n      #9333ea,\n      #c084fc,\n      #a855f7);\n}\n.btn-preview-prestaciones {\n  background: rgba(168, 85, 247, 0.15);\n  color: #d8b4fe;\n  border: 1px solid rgba(168, 85, 247, 0.35);\n}\n.btn-preview-prestaciones:hover:not(:disabled) {\n  background: rgba(168, 85, 247, 0.28);\n  border-color: #c084fc;\n  color: #f3e8ff;\n  box-shadow: 0 4px 16px rgba(168, 85, 247, 0.25);\n}\n.btn-sync-prestaciones {\n  background:\n    linear-gradient(\n      135deg,\n      #7e22ce 0%,\n      #9333ea 100%);\n  color: #ffffff;\n  border: none;\n  box-shadow: 0 4px 14px rgba(147, 51, 234, 0.3);\n}\n.btn-sync-prestaciones:hover:not(:disabled) {\n  background:\n    linear-gradient(\n      135deg,\n      #6b21a8 0%,\n      #7e22ce 100%);\n  box-shadow: 0 6px 20px rgba(147, 51, 234, 0.45);\n}\n.btn-reconcile-action {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  background: rgba(14, 165, 233, 0.12);\n  color: #38bdf8;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n  padding: 10px 16px;\n  border-radius: 10px;\n  font-size: 0.88rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn-reconcile-action:hover:not(:disabled) {\n  background: rgba(14, 165, 233, 0.22);\n  border-color: #38bdf8;\n  color: #e0f2fe;\n  box-shadow: 0 4px 14px rgba(56, 189, 248, 0.2);\n}\n.btn-reconcile-action:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.btn-export-excel-card {\n  background: rgba(16, 185, 129, 0.12);\n  color: #34d399;\n  border: 1px solid rgba(16, 185, 129, 0.3);\n}\n.btn-export-excel-card:hover:not(:disabled) {\n  background: rgba(16, 185, 129, 0.22);\n  border-color: #34d399;\n  color: #ffffff;\n  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.25);\n}\n.footer-actions-right {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.btn-modal-export-excel {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  background: rgba(16, 185, 129, 0.15);\n  color: #34d399;\n  border: 1px solid rgba(16, 185, 129, 0.4);\n  padding: 12px 22px;\n  border-radius: 10px;\n  font-size: 0.92rem;\n  font-weight: 700;\n  cursor: pointer;\n  transition: all 0.25s ease;\n  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.2);\n}\n.btn-modal-export-excel:hover:not(:disabled) {\n  background: rgba(16, 185, 129, 0.28);\n  border-color: #34d399;\n  color: #ffffff;\n  transform: translateY(-1px);\n  box-shadow: 0 6px 18px rgba(16, 185, 129, 0.35);\n}\n.btn-modal-export-excel:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n}\n.search-actions-group {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.btn-excel-export {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  background: rgba(16, 185, 129, 0.12);\n  color: #34d399;\n  border: 1px solid rgba(16, 185, 129, 0.3);\n  padding: 8px 14px;\n  border-radius: 8px;\n  font-size: 0.82rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n}\n.btn-excel-export:hover:not(:disabled) {\n  background: rgba(16, 185, 129, 0.22);\n  border-color: #34d399;\n  color: #ffffff;\n}\n.btn-excel-export:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.header-prestaciones {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(88, 28, 135, 0.4) 0%,\n      rgba(15, 23, 42, 0.95) 100%);\n  border-bottom: 1px solid rgba(168, 85, 247, 0.25);\n}\n.spinner-purple {\n  border: 3px solid rgba(168, 85, 247, 0.2);\n  border-top-color: #c084fc;\n}\n.total-chip-prestaciones {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  background: rgba(168, 85, 247, 0.15);\n  border: 1px solid rgba(168, 85, 247, 0.35);\n  color: #e9d5ff;\n  padding: 6px 14px;\n  border-radius: 9999px;\n}\n.total-chip-prestaciones .chip-label {\n  font-size: 0.82rem;\n  font-weight: 600;\n  color: #c084fc;\n}\n.total-chip-prestaciones .chip-value {\n  font-size: 1.15rem;\n  font-weight: 800;\n  color: #ffffff;\n  margin-left: 2px;\n}\n.chip-ambulatorios {\n  border-color: rgba(56, 189, 248, 0.35);\n  color: #7dd3fc;\n}\n.chip-ambulatorios.type-chip-active {\n  background: rgba(14, 165, 233, 0.25);\n  border-color: #38bdf8;\n  color: #ffffff;\n}\n.chip-internados {\n  border-color: rgba(192, 132, 252, 0.35);\n  color: #d8b4fe;\n}\n.chip-internados.type-chip-active {\n  background: rgba(147, 51, 234, 0.25);\n  border-color: #c084fc;\n  color: #ffffff;\n}\n.highlight-neto {\n  color: #38bdf8;\n}\n.highlight-total {\n  color: #4ade80;\n}\n.badge-tipo-prestacion {\n  display: inline-block;\n  padding: 3px 8px;\n  border-radius: 6px;\n  font-size: 0.75rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.04em;\n}\n.badges-tipo-stack {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 4px;\n}\n.badge-reimputacion {\n  display: inline-block;\n  padding: 2px 6px;\n  border-radius: 5px;\n  font-size: 0.68rem;\n  font-weight: 700;\n  letter-spacing: 0.03em;\n  background: rgba(168, 85, 247, 0.16);\n  color: #c084fc;\n  border: 1px solid rgba(168, 85, 247, 0.4);\n  white-space: nowrap;\n}\n.chip-reimputaciones {\n  background: rgba(168, 85, 247, 0.14);\n  color: #c084fc;\n  border-color: rgba(168, 85, 247, 0.4);\n  cursor: pointer;\n}\n.chip-reimputaciones:hover {\n  background: rgba(168, 85, 247, 0.25);\n  border-color: #c084fc;\n  color: #ffffff;\n}\n.chip-reimputaciones.type-chip-active {\n  background: #9333ea;\n  border-color: #a855f7;\n  color: #ffffff;\n  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.28);\n}\n.badge-tipo-amb {\n  background: rgba(14, 165, 233, 0.18);\n  color: #38bdf8;\n  border: 1px solid rgba(56, 189, 248, 0.3);\n}\n.badge-tipo-int {\n  background: rgba(168, 85, 247, 0.18);\n  color: #c084fc;\n  border: 1px solid rgba(168, 85, 247, 0.3);\n}\n.td-cell-lead {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n.paciente-name {\n  font-weight: 600;\n  color: #f1f5f9;\n}\n.paciente-carnet {\n  font-size: 0.75rem;\n  color: #94a3b8;\n  font-family: monospace;\n}\n.codigo-mono {\n  font-family: monospace;\n  font-weight: 700;\n  color: #38bdf8;\n  font-size: 0.82rem;\n}\n.descripcion-text {\n  font-size: 0.8rem;\n  color: #cbd5e1;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  max-width: 240px;\n  display: block;\n}\n.medico-name {\n  font-size: 0.82rem;\n  color: #e2e8f0;\n}\n.factura-badge {\n  display: inline-block;\n  padding: 2px 7px;\n  border-radius: 5px;\n  background: rgba(255, 255, 255, 0.08);\n  color: #cbd5e1;\n  font-family: monospace;\n  font-size: 0.78rem;\n  font-weight: 600;\n}\n.badge-vinc {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  font-size: 0.74rem;\n  font-weight: 700;\n}\n.badge-vinc-ok {\n  background: rgba(34, 197, 94, 0.15);\n  color: #4ade80;\n  border: 1px solid rgba(34, 197, 94, 0.3);\n}\n.badge-vinc-warn {\n  background: rgba(245, 158, 11, 0.15);\n  color: #fbbf24;\n  border: 1px solid rgba(245, 158, 11, 0.3);\n}\n.td-fecha {\n  color: #94a3b8;\n  font-size: 0.82rem;\n}\n.td-monto {\n  text-align: right;\n  font-family: monospace;\n  font-size: 0.85rem;\n  color: #cbd5e1;\n}\n.td-monto-bold {\n  font-weight: 700;\n  color: #4ade80;\n}\n.btn-confirm-prestaciones {\n  background:\n    linear-gradient(\n      135deg,\n      #9333ea 0%,\n      #7e22ce 100%);\n  box-shadow: 0 4px 18px rgba(147, 51, 234, 0.4);\n}\n.btn-confirm-prestaciones:hover:not(:disabled) {\n  background:\n    linear-gradient(\n      135deg,\n      #7e22ce 0%,\n      #6b21a8 100%);\n  box-shadow: 0 8px 24px rgba(147, 51, 234, 0.55);\n}\n@media (max-width: 1100px) {\n  .prestaciones-metrics-grid {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}\n@media (max-width: 768px) {\n  .card-health,\n  .card-integrity,\n  .card-shortcuts {\n    grid-column: span 12;\n  }\n  .shortcuts-grid {\n    grid-template-columns: 1fr;\n  }\n}\n@media (max-width: 600px) {\n  .prestaciones-metrics-grid {\n    grid-template-columns: 1fr;\n  }\n}\n.btn-refrescar-cambios {\n  background: rgba(99, 102, 241, 0.14);\n  color: #818cf8;\n  border: 1px solid rgba(129, 140, 248, 0.35);\n}\n.btn-refrescar-cambios:hover:not(:disabled) {\n  background: rgba(99, 102, 241, 0.25);\n  border-color: #818cf8;\n  color: #ffffff;\n  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.25);\n}\n.btn-historial-mod {\n  background: rgba(245, 158, 11, 0.12);\n  color: #fbbf24;\n  border: 1px solid rgba(251, 191, 36, 0.35);\n}\n.btn-historial-mod:hover:not(:disabled) {\n  background: rgba(245, 158, 11, 0.22);\n  border-color: #fbbf24;\n  color: #ffffff;\n  box-shadow: 0 4px 14px rgba(245, 158, 11, 0.22);\n}\n.badge-alertas-mod {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 7px;\n  border-radius: 999px;\n  background: #f59e0b;\n  color: #0f172a;\n  font-size: 0.74rem;\n  font-weight: 800;\n}\n.btn-refrescar-int-cero {\n  background: rgba(16, 185, 129, 0.14);\n  color: #34d399;\n  border: 1px solid rgba(52, 211, 153, 0.35);\n}\n.btn-refrescar-int-cero:hover:not(:disabled) {\n  background: rgba(16, 185, 129, 0.25);\n  border-color: #34d399;\n  color: #ffffff;\n  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.25);\n}\n.card-hero.card-equivalencias {\n  grid-column: 1 / -1;\n  border-color: rgba(20, 184, 166, 0.28);\n}\n.btn-admin-equivalencias {\n  background:\n    linear-gradient(\n      135deg,\n      #0d9488 0%,\n      #0f766e 100%);\n  box-shadow: 0 4px 16px rgba(13, 148, 136, 0.35);\n}\n.btn-admin-equivalencias:hover:not(:disabled) {\n  background:\n    linear-gradient(\n      135deg,\n      #0f766e 0%,\n      #115e59 100%);\n  box-shadow: 0 8px 22px rgba(13, 148, 136, 0.45);\n}\n.btn-sync-equivalencias {\n  background: rgba(20, 184, 166, 0.16);\n  color: #2dd4bf;\n  border: 1px solid rgba(45, 212, 191, 0.38);\n  box-shadow: none;\n}\n.btn-sync-equivalencias:hover:not(:disabled) {\n  background: rgba(20, 184, 166, 0.28);\n  color: #ffffff;\n  border-color: #2dd4bf;\n}\n.bar-equivalencias {\n  background:\n    linear-gradient(\n      90deg,\n      #0d9488,\n      #2dd4bf,\n      #0d9488);\n}\n.modal-dialog.modal-refresco-anual {\n  max-width: 1320px;\n}\n.header-refresco-cambios {\n  background:\n    linear-gradient(\n      135deg,\n      rgba(99, 102, 241, 0.18) 0%,\n      rgba(30, 41, 59, 1) 100%);\n  border-bottom: 1px solid rgba(129, 140, 248, 0.25);\n}\n.refresco-scope-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.09);\n  border-radius: 12px;\n  padding: 12px 16px;\n}\n.scope-options-group {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.scope-radio-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  padding: 7px 14px;\n  border-radius: 9999px;\n  background: rgba(30, 41, 59, 0.9);\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  color: #cbd5e1;\n  font-size: 0.84rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.scope-radio-chip input[type=radio] {\n  accent-color: #38bdf8;\n  cursor: pointer;\n}\n.scope-radio-chip.active {\n  background: rgba(56, 189, 248, 0.16);\n  border-color: #38bdf8;\n  color: #ffffff;\n}\n.scope-month-select {\n  background: #1e293b;\n  color: #f8fafc;\n  border: 1px solid rgba(56, 189, 248, 0.45);\n  border-radius: 8px;\n  padding: 7px 12px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  outline: none;\n}\n.btn-simular-refresco {\n  padding: 9px 18px;\n  font-size: 0.86rem;\n}\n.refresco-info-note {\n  background: rgba(56, 189, 248, 0.08);\n  border: 1px solid rgba(56, 189, 248, 0.22);\n  color: #cbd5e1;\n  border-radius: 10px;\n  padding: 10px 14px;\n  font-size: 0.81rem;\n  line-height: 1.45;\n}\n.refresco-info-note code {\n  background: rgba(15, 23, 42, 0.8);\n  color: #7dd3fc;\n  padding: 1px 5px;\n  border-radius: 4px;\n}\n.refresco-error-banner {\n  background: rgba(239, 68, 68, 0.14);\n  border: 1px solid rgba(248, 113, 113, 0.4);\n  color: #fecaca;\n  padding: 10px 14px;\n  border-radius: 10px;\n  font-size: 0.85rem;\n  font-weight: 600;\n}\n.refresco-initial-state {\n  text-align: center;\n  padding: 36px 20px;\n  background: rgba(15, 23, 42, 0.45);\n  border: 1px dashed rgba(148, 163, 184, 0.3);\n  border-radius: 14px;\n}\n.initial-icon {\n  font-size: 2rem;\n  margin-bottom: 8px;\n}\n.initial-title {\n  margin: 0 0 6px 0;\n  font-size: 0.96rem;\n  color: #f1f5f9;\n}\n.initial-sub {\n  font-size: 0.82rem;\n  color: #94a3b8;\n}\n.refresco-kpis-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));\n  gap: 10px;\n}\n.refresco-kpi-card {\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  border-radius: 12px;\n  padding: 10px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n.refresco-kpi-card.kpi-ok {\n  border-color: rgba(16, 185, 129, 0.35);\n  background: rgba(16, 185, 129, 0.08);\n}\n.refresco-kpi-card.kpi-nc {\n  border-color: rgba(245, 158, 11, 0.38);\n  background: rgba(245, 158, 11, 0.08);\n}\n.kpi-lbl {\n  font-size: 0.74rem;\n  color: #94a3b8;\n  font-weight: 600;\n  text-transform: uppercase;\n}\n.kpi-val {\n  font-size: 1.15rem;\n  color: #ffffff;\n  font-weight: 800;\n}\n.kpi-val-mono {\n  font-size: 0.92rem;\n  font-family: monospace;\n}\n.kpi-hint {\n  font-size: 0.74rem;\n  color: #94a3b8;\n}\n.refresco-truncado-banner {\n  background: rgba(245, 158, 11, 0.14);\n  border: 1px solid rgba(251, 191, 36, 0.4);\n  color: #fde68a;\n  padding: 9px 14px;\n  border-radius: 10px;\n  font-size: 0.81rem;\n}\n.refresco-filters-panel {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  background: #0f172a;\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  border-radius: 12px;\n  padding: 12px 14px;\n}\n.refresco-filters-top-row {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.refresco-inputs-row {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.refresco-filter-input-box {\n  position: relative;\n  flex: 1;\n  min-width: 220px;\n}\n.filter-mini-icon {\n  position: absolute;\n  left: 11px;\n  top: 50%;\n  transform: translateY(-50%);\n  font-size: 0.85rem;\n  pointer-events: none;\n}\n.input-refresco-filter {\n  width: 100%;\n  box-sizing: border-box;\n  background: #1e293b;\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  color: #f8fafc;\n  padding: 8px 30px 8px 34px;\n  border-radius: 8px;\n  font-size: 0.83rem;\n  outline: none;\n}\n.input-refresco-filter:focus {\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.15);\n}\n.btn-clear-mini {\n  position: absolute;\n  right: 8px;\n  top: 50%;\n  transform: translateY(-50%);\n  background: transparent;\n  border: none;\n  color: #94a3b8;\n  cursor: pointer;\n  font-size: 0.8rem;\n}\n.btn-refresco-clear-all {\n  background: rgba(148, 163, 184, 0.12);\n  color: #cbd5e1;\n  border: 1px solid rgba(148, 163, 184, 0.25);\n  border-radius: 8px;\n  padding: 8px 12px;\n  font-size: 0.8rem;\n  font-weight: 600;\n  cursor: pointer;\n  white-space: nowrap;\n}\n.btn-refresco-clear-all:hover {\n  background: rgba(148, 163, 184, 0.22);\n  color: #ffffff;\n}\n.refresco-campos-checkboxes {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  border-top: 1px solid rgba(255, 255, 255, 0.08);\n  padding-top: 10px;\n}\n.campos-cb-header {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  font-size: 0.78rem;\n  color: #94a3b8;\n}\n.campos-cb-title {\n  font-weight: 700;\n  color: #cbd5e1;\n  text-transform: uppercase;\n  font-size: 0.72rem;\n}\n.btn-link-cb {\n  background: none;\n  border: none;\n  color: #38bdf8;\n  font-size: 0.78rem;\n  font-weight: 600;\n  cursor: pointer;\n  padding: 0;\n}\n.btn-link-cb:hover {\n  text-decoration: underline;\n}\n.campos-cb-count {\n  margin-left: auto;\n  color: #94a3b8;\n}\n.campos-cb-count strong {\n  color: #ffffff;\n}\n.campos-cb-list {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 7px;\n}\n.campo-checkbox-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 10px;\n  border-radius: 9999px;\n  background: rgba(30, 41, 59, 0.85);\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  color: #94a3b8;\n  font-size: 0.76rem;\n  font-weight: 600;\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n  transition: all 0.15s ease;\n}\n.campo-checkbox-pill input[type=checkbox] {\n  accent-color: #818cf8;\n  cursor: pointer;\n}\n.campo-checkbox-pill.checked {\n  background: rgba(99, 102, 241, 0.2);\n  border-color: rgba(129, 140, 248, 0.6);\n  color: #e0e7ff;\n}\n.cb-badge {\n  background: rgba(15, 23, 42, 0.7);\n  color: #cbd5e1;\n  padding: 1px 6px;\n  border-radius: 9999px;\n  font-size: 0.7rem;\n}\n.refresco-sim-table-wrap {\n  max-height: 360px;\n}\n.refresco-sim-table th.sortable-col {\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n  transition: color 0.15s ease, background 0.15s ease;\n}\n.refresco-sim-table th.sortable-col:hover {\n  color: #ffffff;\n  background: #273549;\n}\n.sort-indicator {\n  display: inline-block;\n  margin-left: 4px;\n  font-size: 0.72rem;\n  opacity: 0.75;\n}\n.refresco-sim-table tbody tr.row-con-nc {\n  background: rgba(245, 158, 11, 0.06);\n}\n.badge-estado-sim {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 9999px;\n  font-size: 0.72rem;\n  font-weight: 700;\n}\n.badge-sim-ok {\n  background: rgba(16, 185, 129, 0.18);\n  color: #34d399;\n  border: 1px solid rgba(52, 211, 153, 0.35);\n}\n.badge-sim-nc {\n  background: rgba(245, 158, 11, 0.2);\n  color: #fbbf24;\n  border: 1px solid rgba(251, 191, 36, 0.4);\n}\n.td-paciente-clip,\n.td-prest-clip {\n  max-width: 210px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.desc-prest-mini {\n  color: #94a3b8;\n  font-size: 0.75rem;\n  margin-left: 6px;\n}\n.campo-chip {\n  display: inline-block;\n  padding: 2px 7px;\n  border-radius: 6px;\n  background: rgba(99, 102, 241, 0.18);\n  color: #c7d2fe;\n  font-family: monospace;\n  font-size: 0.74rem;\n  font-weight: 700;\n}\n.val-previo-sim {\n  color: #94a3b8;\n  text-decoration: line-through;\n  font-family: monospace;\n}\n.val-nuevo-sim {\n  color: #4ade80;\n  font-weight: 700;\n  font-family: monospace;\n}\n.refresco-sin-cambios-ok {\n  text-align: center;\n  padding: 28px 18px;\n  background: rgba(16, 185, 129, 0.1);\n  border: 1px solid rgba(16, 185, 129, 0.3);\n  color: #a7f3d0;\n  border-radius: 12px;\n  font-weight: 600;\n}\n.card-hero.card-reportes-debitos {\n  grid-column: span 12;\n  background:\n    radial-gradient(\n      circle at 85% 20%,\n      rgba(16, 185, 129, 0.1) 0%,\n      rgba(30, 41, 59, 0.78) 100%);\n  border: 1px solid rgba(16, 185, 129, 0.3);\n  position: relative;\n  overflow: hidden;\n}\n.card-hero.card-reportes-debitos::before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 3px;\n  background:\n    linear-gradient(\n      90deg,\n      #10b981,\n      #0ea5e9,\n      #38bdf8);\n}\n.badge-reporte-admin {\n  font-size: 0.74rem;\n  font-weight: 700;\n  letter-spacing: 0.04em;\n  text-transform: uppercase;\n  padding: 5px 12px;\n  border-radius: 999px;\n  background: rgba(16, 185, 129, 0.15);\n  border: 1px solid rgba(16, 185, 129, 0.35);\n  color: #6ee7b7;\n  white-space: nowrap;\n}\n.reportes-actions-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  flex-wrap: wrap;\n}\n.reportes-highlights {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n.reporte-pill {\n  font-size: 0.78rem;\n  color: #cbd5e1;\n  background: rgba(15, 23, 42, 0.55);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  padding: 5px 10px;\n  border-radius: 8px;\n}\n.btn-extraer-debitos {\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  background:\n    linear-gradient(\n      135deg,\n      #0d5c3a,\n      #059669);\n  color: #ffffff;\n  border: 1px solid rgba(110, 231, 183, 0.35);\n  padding: 12px 22px;\n  border-radius: 10px;\n  font-size: 0.92rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 6px 18px rgba(5, 150, 105, 0.3);\n  transition:\n    transform 0.2s ease,\n    box-shadow 0.2s ease,\n    background 0.2s ease;\n}\n.btn-extraer-debitos:hover {\n  transform: translateY(-2px);\n  background:\n    linear-gradient(\n      135deg,\n      #065f46,\n      #10b981);\n  box-shadow: 0 10px 24px rgba(16, 185, 129, 0.38);\n}\n:host {\n  background: #0b0f19;\n  color: #e2e8f0;\n  padding: 28px 32px 56px 32px;\n  font-family:\n    Inter,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    "Helvetica Neue",\n    Arial,\n    sans-serif;\n}\n.ac-sprite {\n  position: absolute;\n  width: 0;\n  height: 0;\n  overflow: hidden;\n}\n.ac-ico {\n  width: 15px;\n  height: 15px;\n  flex: none;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n.ac-ico-lg {\n  width: 18px;\n  height: 18px;\n}\n.ac-spin {\n  animation: ac-rotate 0.9s linear infinite;\n}\n@keyframes ac-rotate {\n  to {\n    transform: rotate(360deg);\n  }\n}\n.ac-num {\n  font-variant-numeric: tabular-nums;\n}\n.ac-mono {\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    Consolas,\n    monospace;\n  font-variant-numeric: tabular-nums;\n}\n.ac-text-amber {\n  color: #fbbf24 !important;\n}\n.ac-text-emerald {\n  color: #34d399 !important;\n}\n.ac-text-muted {\n  color: #94a3b8 !important;\n  font-weight: 500 !important;\n}\n.ac-header {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n  padding-bottom: 24px;\n}\n.ac-eyebrow {\n  display: inline-block;\n  padding: 2px 10px;\n  border-radius: 6px;\n  background: rgba(8, 47, 73, 0.5);\n  border: 1px solid rgba(7, 89, 133, 0.6);\n  color: #7dd3fc;\n  font-size: 11px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n}\n.ac-h1 {\n  margin: 8px 0 0;\n  font-size: 1.5rem;\n  line-height: 2rem;\n  font-weight: 700;\n  color: #f1f5f9;\n}\n.ac-lead {\n  margin: 4px 0 0;\n  max-width: 42rem;\n  font-size: 12px;\n  line-height: 1.5;\n  color: #94a3b8;\n}\n.ac-header-controls {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n.ac-year-control {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 6px 12px;\n  background: #111827;\n  border: 1px solid #1e293b;\n  border-radius: 8px;\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-select {\n  background: transparent;\n  border: 0;\n  color: #f1f5f9;\n  font-size: 12px;\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n  cursor: pointer;\n}\n.ac-select:focus {\n  outline: none;\n}\n.ac-select option {\n  background: #111827;\n  color: #f1f5f9;\n}\n.ac-select:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n.ac-banner {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  margin-bottom: 16px;\n  padding: 10px 14px;\n  border-radius: 8px;\n  font-size: 12px;\n  border: 1px solid;\n}\n.ac-banner-text {\n  flex: 1;\n}\n.ac-banner-error {\n  background: rgba(76, 5, 25, 0.4);\n  border-color: rgba(159, 18, 57, 0.6);\n  color: #fda4af;\n}\n.ac-banner-success {\n  background: rgba(2, 44, 34, 0.4);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #6ee7b7;\n}\n.ac-banner-btn {\n  background: transparent;\n  border: 1px solid rgba(159, 18, 57, 0.7);\n  color: #fda4af;\n  font-size: 12px;\n  font-weight: 500;\n  padding: 4px 12px;\n  border-radius: 6px;\n  cursor: pointer;\n}\n.ac-banner-btn:hover {\n  background: rgba(159, 18, 57, 0.25);\n}\n.ac-stack {\n  display: flex;\n  flex-direction: column;\n  gap: 20px;\n}\n.ac-grid-2 {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 20px;\n}\n.ac-col {\n  display: flex;\n  flex-direction: column;\n  gap: 20px;\n  min-width: 0;\n}\n.ac-grid-3 {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n  margin-top: 16px;\n}\n.ac-grid-kpi-3 {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n  margin-top: 16px;\n}\n.ac-grid-kpi-4 {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n  margin-top: 16px;\n}\n.ac-grid-kpi-2 {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 12px;\n  margin-top: 16px;\n}\n@media (min-width: 640px) {\n  .ac-grid-3 {\n    grid-template-columns: repeat(3, 1fr);\n  }\n  .ac-grid-kpi-4 {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}\n@media (min-width: 768px) {\n  .ac-grid-kpi-3 {\n    grid-template-columns: repeat(3, 1fr);\n  }\n}\n@media (min-width: 1024px) {\n  .ac-grid-2 {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n  .ac-grid-2-start {\n    align-items: start;\n  }\n  .ac-grid-kpi-4 {\n    grid-template-columns: repeat(4, 1fr);\n  }\n}\n@media (max-width: 480px) {\n  .ac-grid-kpi-2 {\n    grid-template-columns: 1fr;\n  }\n}\n.ac-card {\n  position: relative;\n  background: #111827;\n  border: 1px solid #1e293b;\n  border-radius: 12px;\n  padding: 20px;\n  box-shadow: none;\n  min-width: 0;\n}\n.ac-card::before,\n.ac-card::after {\n  content: none;\n}\n.ac-card-head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n}\n.ac-card-title {\n  margin: 0;\n  font-size: 14px;\n  font-weight: 600;\n  line-height: 1.35;\n  color: #f1f5f9;\n}\n.ac-card-sub {\n  margin: 4px 0 0;\n  font-size: 12px;\n  line-height: 1.5;\n  color: #94a3b8;\n}\n.ac-badge {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex: none;\n  white-space: nowrap;\n  padding: 2px 10px;\n  border-radius: 6px;\n  font-size: 11px;\n  font-weight: 600;\n  background: rgba(30, 41, 59, 0.6);\n  border: 1px solid #334155;\n  color: #cbd5e1;\n}\n.ac-dot {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n  flex: none;\n}\n.ac-badge-ok {\n  background: rgba(2, 44, 34, 0.6);\n  border-color: rgba(4, 120, 87, 0.5);\n  color: #6ee7b7;\n}\n.ac-badge-warn {\n  background: rgba(69, 26, 3, 0.5);\n  border-color: rgba(180, 83, 9, 0.5);\n  color: #fcd34d;\n}\n.ac-badge-error {\n  background: rgba(76, 5, 25, 0.6);\n  border-color: rgba(190, 18, 60, 0.5);\n  color: #fda4af;\n}\n.ac-badge-loading {\n  background: rgba(30, 41, 59, 0.6);\n  border-color: #334155;\n  color: #94a3b8;\n}\n.ac-badge-loading .ac-dot {\n  animation: ac-pulse 1.2s ease-in-out infinite;\n}\n.ac-badge-neutral {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n.ac-badge-neutral .ac-dot {\n  display: none;\n}\n@keyframes ac-pulse {\n  50% {\n    opacity: 0.3;\n  }\n}\n.ac-kpi {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  background: rgba(11, 15, 25, 0.7);\n  border: 1px solid rgba(30, 41, 59, 0.8);\n  border-radius: 8px;\n  padding: 14px;\n}\n.ac-kpi-label {\n  font-size: 11px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  color: #94a3b8;\n}\n.ac-kpi-value {\n  margin-top: 6px;\n  font-size: 1.25rem;\n  line-height: 1.75rem;\n  font-weight: 700;\n  color: #f1f5f9;\n}\n.ac-kpi-value-sm {\n  font-size: 1rem;\n  line-height: 1.75rem;\n  font-weight: 600;\n}\n.ac-kpi-hint {\n  margin-top: 4px;\n  font-size: 11px;\n  line-height: 1.45;\n  color: #94a3b8;\n}\n.ac-kpi-hint strong {\n  color: #cbd5e1;\n  font-weight: 600;\n}\n.ac-kpi-warn {\n  background: rgba(69, 26, 3, 0.2);\n  border-color: rgba(180, 83, 9, 0.5);\n}\n.ac-health-msg {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin-top: 16px;\n  padding: 8px 12px;\n  border-radius: 8px;\n  font-size: 12px;\n  border: 1px solid;\n}\n.ac-health-ok {\n  background: rgba(2, 44, 34, 0.3);\n  border-color: rgba(6, 95, 70, 0.4);\n  color: #6ee7b7;\n}\n.ac-health-fail {\n  background: rgba(76, 5, 25, 0.3);\n  border-color: rgba(159, 18, 57, 0.4);\n  color: #fda4af;\n}\n.ac-specs {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 10px;\n  margin-top: 12px;\n}\n.ac-spec {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n  background: rgba(11, 15, 25, 0.7);\n  border: 1px solid rgba(30, 41, 59, 0.8);\n  border-radius: 8px;\n  padding: 8px 12px;\n  font-size: 12px;\n}\n.ac-spec-label {\n  color: #94a3b8;\n  white-space: nowrap;\n}\n.ac-spec-value {\n  color: #e2e8f0;\n  font-weight: 600;\n  text-align: right;\n  min-width: 0;\n}\n.ac-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 1.25;\n  padding: 8px 16px;\n  border-radius: 8px;\n  border: 1px solid transparent;\n  cursor: pointer;\n  transition:\n    background-color 0.15s,\n    border-color 0.15s,\n    color 0.15s;\n}\n.ac-btn:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.ac-btn:focus-visible {\n  outline: 2px solid #38bdf8;\n  outline-offset: 2px;\n}\n.ac-btn-primary {\n  background: #2563eb;\n  color: #fff;\n}\n.ac-btn-primary:hover:not(:disabled) {\n  background: #3b82f6;\n}\n.ac-btn-emerald {\n  background: #059669;\n  color: #fff;\n}\n.ac-btn-emerald:hover:not(:disabled) {\n  background: #10b981;\n}\n.ac-btn-secondary {\n  background: rgba(30, 41, 59, 0.8);\n  border-color: #334155;\n  color: #e2e8f0;\n}\n.ac-btn-secondary:hover:not(:disabled) {\n  background: #334155;\n}\n.ac-btn-surface {\n  background: #111827;\n  border-color: #1e293b;\n  color: #e2e8f0;\n  padding: 8px 14px;\n}\n.ac-btn-surface:hover:not(:disabled) {\n  background: #1e293b;\n}\n.ac-btn-tech {\n  background: rgba(11, 15, 25, 0.8);\n  border-color: #1e293b;\n  color: #cbd5e1;\n  padding: 6px 12px;\n}\n.ac-btn-tech:hover:not(:disabled) {\n  background: #1e293b;\n}\n.ac-btn-caution {\n  background: rgba(69, 26, 3, 0.25);\n  border-color: rgba(180, 83, 9, 0.5);\n  color: #fcd34d;\n  padding: 6px 12px;\n}\n.ac-btn-caution:hover:not(:disabled) {\n  background: rgba(69, 26, 3, 0.45);\n}\n.ac-btn-compact {\n  background: rgba(30, 41, 59, 0.8);\n  border-color: #334155;\n  color: #e2e8f0;\n  padding: 6px 10px;\n  border-radius: 6px;\n}\n.ac-btn-compact:hover:not(:disabled) {\n  background: #334155;\n}\n.ac-btn-block {\n  width: 100%;\n  margin-top: 10px;\n}\n.ac-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n  margin-top: 16px;\n}\n.ac-actions-tight {\n  gap: 8px;\n  margin-top: 0;\n}\n.ac-actions-stack {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin-top: 16px;\n}\n.ac-actions-stack > .ac-actions {\n  margin-top: 0;\n}\n.ac-pill-count {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  background: #f59e0b;\n  color: #020617;\n  font-size: 10px;\n  font-weight: 700;\n  padding: 1px 6px;\n  border-radius: 999px;\n  line-height: 1.3;\n}\n.ac-progress {\n  margin-top: 16px;\n}\n.ac-progress-track {\n  height: 3px;\n  background: #1e293b;\n  border-radius: 999px;\n  overflow: hidden;\n}\n.ac-progress-bar {\n  height: 100%;\n  width: 35%;\n  background: #3b82f6;\n  border-radius: 999px;\n  animation: ac-slide 1.3s ease-in-out infinite;\n}\n@keyframes ac-slide {\n  0% {\n    transform: translateX(-100%);\n  }\n  100% {\n    transform: translateX(300%);\n  }\n}\n.ac-progress-caption {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin: 8px 0 0;\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-note {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  margin-top: 16px;\n  padding-top: 12px;\n  border-top: 1px solid rgba(30, 41, 59, 0.8);\n  font-size: 12px;\n  line-height: 1.5;\n  color: #94a3b8;\n}\n.ac-note .ac-ico {\n  margin-top: 2px;\n}\n.ac-note strong {\n  color: #cbd5e1;\n  font-weight: 600;\n}\n.ac-note code {\n  font-family:\n    ui-monospace,\n    SFMono-Regular,\n    Menlo,\n    Consolas,\n    monospace;\n  font-size: 11px;\n  background: rgba(30, 41, 59, 0.7);\n  color: #cbd5e1;\n  padding: 1px 5px;\n  border-radius: 4px;\n}\n.ac-pills {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  margin-top: 16px;\n}\n.ac-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 10px;\n  background: rgba(11, 15, 25, 0.8);\n  border: 1px solid #1e293b;\n  border-radius: 6px;\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-pill .ac-ico {\n  color: #94a3b8;\n}\n.ac-shortcuts {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n  margin-top: 12px;\n}\n@media (min-width: 640px) {\n  .ac-shortcuts {\n    grid-template-columns: 1fr 1fr;\n  }\n}\n.ac-shortcut {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  text-align: left;\n  font-family: inherit;\n  padding: 14px;\n  cursor: pointer;\n  color: inherit;\n  background: rgba(11, 15, 25, 0.7);\n  border: 1px solid #1e293b;\n  border-radius: 8px;\n  transition: background-color 0.15s, border-color 0.15s;\n}\n.ac-shortcut:hover {\n  background: rgba(30, 41, 59, 0.7);\n  border-color: #334155;\n}\n.ac-shortcut:focus-visible {\n  outline: 2px solid #38bdf8;\n  outline-offset: 2px;\n}\n.ac-shortcut-lead {\n  color: #94a3b8;\n}\n.ac-shortcut-text {\n  flex: 1;\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n.ac-shortcut-text strong {\n  font-size: 13px;\n  font-weight: 600;\n  color: #f1f5f9;\n}\n.ac-shortcut-text span {\n  font-size: 11px;\n  line-height: 1.4;\n  color: #94a3b8;\n}\n.ac-shortcut-arrow {\n  color: #64748b;\n  transition: transform 0.15s, color 0.15s;\n}\n.ac-shortcut:hover .ac-shortcut-arrow {\n  color: #e2e8f0;\n  transform: translateX(2px);\n}\n@media (max-width: 640px) {\n  :host {\n    padding: 20px 16px 40px;\n  }\n  .ac-card-head {\n    flex-direction: column;\n  }\n}\n.ac-ico-sm {\n  width: 14px;\n  height: 14px;\n}\n.ac-ico-xs {\n  width: 13px;\n  height: 13px;\n}\n.ac-ico-2xs {\n  width: 11px;\n  height: 11px;\n}\n.ac-text-sky {\n  color: #38bdf8 !important;\n}\n.ac-nowrap {\n  white-space: nowrap;\n}\n.ac-truncate {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ac-line-clamp-1 {\n  display: -webkit-box;\n  -webkit-line-clamp: 1;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n}\n.ac-m-backdrop {\n  background: rgba(2, 6, 23, 0.78);\n  -webkit-backdrop-filter: blur(6px);\n  backdrop-filter: blur(6px);\n  padding: 16px;\n}\n.ac-m-dialog {\n  background: #0f172a;\n  border: 1px solid #1e293b;\n  border-radius: 12px;\n  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);\n  max-width: 72rem;\n  width: 100%;\n  display: flex;\n  flex-direction: column;\n  max-height: 90vh;\n  overflow: hidden;\n  color: #e2e8f0;\n  animation: modal-enter 0.2s cubic-bezier(0.16, 1, 0.3, 1);\n}\n.ac-m-header {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n  padding: 16px 24px;\n  background: #111827;\n  border-bottom: 1px solid #1e293b;\n  flex: none;\n}\n.ac-m-title-group {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  min-width: 0;\n}\n.ac-m-icon-box {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 8px;\n  border-radius: 8px;\n  background: rgba(30, 41, 59, 0.8);\n  border: 1px solid #334155;\n  color: #cbd5e1;\n  flex: none;\n}\n.ac-m-title {\n  margin: 0;\n  font-size: 1.125rem;\n  line-height: 1.5rem;\n  font-weight: 600;\n  color: #f1f5f9;\n}\n.ac-m-subtitle {\n  display: block;\n  margin-top: 2px;\n  font-size: 12px;\n  line-height: 1.4;\n  color: #94a3b8;\n}\n.ac-m-close {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 6px;\n  border-radius: 8px;\n  border: 0;\n  background: transparent;\n  color: #94a3b8;\n  cursor: pointer;\n  transition: background-color 0.15s, color 0.15s;\n  flex: none;\n}\n.ac-m-close:hover {\n  background: #1e293b;\n  color: #e2e8f0;\n}\n.ac-m-close:focus-visible {\n  outline: 2px solid #38bdf8;\n  outline-offset: 2px;\n}\n.ac-m-loading {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 56px 24px;\n  text-align: center;\n  gap: 10px;\n}\n.ac-m-spinner {\n  width: 32px;\n  height: 32px;\n  border-radius: 50%;\n  border: 2.5px solid #1e293b;\n  border-top-color: #3b82f6;\n  animation: ac-rotate 0.8s linear infinite;\n}\n.ac-m-loading-text {\n  margin: 4px 0 0;\n  font-size: 13px;\n  font-weight: 500;\n  color: #e2e8f0;\n}\n.ac-m-loading-sub {\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-m-body {\n  display: flex;\n  flex-direction: column;\n  flex: 1;\n  min-height: 0;\n  overflow: hidden;\n}\n.ac-m-summary {\n  margin: 16px 24px 0;\n  padding: 12px 16px;\n  background: #111827;\n  border: 1px solid #1e293b;\n  border-radius: 12px;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px 16px;\n  flex: none;\n}\n.ac-m-total {\n  display: flex;\n  align-items: baseline;\n}\n.ac-m-total-label {\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-m-total-value {\n  margin-left: 6px;\n  font-size: 1.125rem;\n  line-height: 1.5rem;\n  font-weight: 700;\n  color: #f1f5f9;\n}\n.ac-m-chips {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  flex: 1;\n}\n.ac-m-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 12px;\n  border-radius: 9999px;\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 1.4;\n  background: #0b0f19;\n  border: 1px solid #1e293b;\n  color: #cbd5e1;\n  cursor: pointer;\n  transition:\n    background-color 0.15s,\n    border-color 0.15s,\n    color 0.15s;\n}\n.ac-m-chip:hover {\n  background: #1e293b;\n}\n.ac-m-chip.ac-m-chip-active {\n  background: #2563eb;\n  border-color: #2563eb;\n  color: #ffffff;\n}\n.ac-m-chip.ac-m-chip-active:hover {\n  background: #3b82f6;\n}\n.ac-m-totals {\n  display: flex;\n  align-items: center;\n  gap: 20px;\n}\n.ac-m-tot-item {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-end;\n}\n.ac-m-tot-lbl {\n  font-size: 10px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  color: #94a3b8;\n}\n.ac-m-tot-val {\n  font-size: 14px;\n  font-weight: 700;\n  line-height: 1.35;\n}\n.ac-m-search-row {\n  margin: 12px 24px 0;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex: none;\n}\n.ac-m-search-wrap {\n  position: relative;\n  flex: 1;\n  min-width: 280px;\n  display: flex;\n  align-items: center;\n}\n.ac-m-search-ico {\n  position: absolute;\n  left: 12px;\n  color: #64748b;\n  pointer-events: none;\n}\n.ac-m-search-input {\n  width: 100%;\n  background: #0b0f19;\n  border: 1px solid #1e293b;\n  color: #f1f5f9;\n  font-family: inherit;\n  font-size: 12px;\n  line-height: 1.4;\n  border-radius: 8px;\n  padding: 8px 32px 8px 36px;\n  transition: border-color 0.15s;\n}\n.ac-m-search-input::placeholder {\n  color: #64748b;\n}\n.ac-m-search-input:focus {\n  outline: none;\n  border-color: #3b82f6;\n}\n.ac-m-search-clear {\n  position: absolute;\n  right: 8px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 4px;\n  border: 0;\n  border-radius: 4px;\n  background: transparent;\n  color: #94a3b8;\n  cursor: pointer;\n}\n.ac-m-search-clear:hover {\n  color: #f1f5f9;\n  background: #1e293b;\n}\n.ac-m-count {\n  font-size: 12px;\n  color: #94a3b8;\n}\n.ac-m-count strong {\n  color: #e2e8f0;\n  font-weight: 600;\n}\n.ac-m-table-wrap {\n  position: relative;\n  margin: 12px 24px 0;\n  flex: 1;\n  min-height: 160px;\n  overflow-y: auto;\n  overflow-x: auto;\n  border-radius: 12px;\n  border: 1px solid #1e293b;\n  background: #0f172a;\n}\n.ac-m-table-loading {\n  opacity: 0.7;\n}\n.ac-m-table-overlay {\n  position: sticky;\n  top: 0;\n  z-index: 5;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  padding: 8px 12px;\n  background: rgba(15, 23, 42, 0.92);\n  border-bottom: 1px solid #1e293b;\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-m-mini-spinner {\n  width: 14px;\n  height: 14px;\n  border-radius: 50%;\n  border: 2px solid #334155;\n  border-top-color: #3b82f6;\n  animation: ac-rotate 0.8s linear infinite;\n}\n.ac-m-table {\n  width: 100%;\n  border-collapse: collapse;\n  table-layout: auto;\n}\n.ac-m-table thead th {\n  position: sticky;\n  top: 0;\n  z-index: 3;\n  background: #131c31;\n  border-bottom: 1px solid #1e293b;\n  padding: 10px 10px;\n  text-align: left;\n  font-size: 11px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.05em;\n  color: #94a3b8;\n  white-space: nowrap;\n}\n.ac-m-table thead th.text-right,\n.ac-m-table tbody td.text-right {\n  text-align: right;\n}\n.ac-m-table tbody tr {\n  border-bottom: 1px solid rgba(30, 41, 59, 0.6);\n  transition: background-color 0.12s;\n}\n.ac-m-table tbody tr:nth-child(odd) {\n  background: #0f172a;\n}\n.ac-m-table tbody tr:nth-child(even) {\n  background: rgba(19, 28, 49, 0.6);\n}\n.ac-m-table tbody tr:hover {\n  background: rgba(30, 41, 59, 0.4);\n}\n.ac-m-table tbody td {\n  padding: 10px 10px;\n  vertical-align: middle;\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-m-table-comp .col-comp-cob {\n  min-width: 150px;\n  max-width: 240px;\n}\n.ac-cob-cell {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 4px;\n  line-height: 1.35;\n}\n.ac-cob-name {\n  font-size: 12px;\n  font-weight: 500;\n  color: #f1f5f9;\n  word-break: break-word;\n}\n.ac-cob-code {\n  font-size: 11px;\n  color: #94a3b8;\n}\n.ac-asoc-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 2px 10px;\n  border-radius: 6px;\n  background: rgba(30, 41, 59, 0.8);\n  border: 1px solid rgba(51, 65, 85, 0.8);\n  color: #7dd3fc;\n  font-size: 12px;\n  white-space: nowrap;\n}\n.ac-m-table-prest .col-prest-pac {\n  max-width: 150px;\n}\n.ac-m-table-prest .col-prest-cod {\n  max-width: 190px;\n}\n.ac-m-table-prest .col-prest-med {\n  max-width: 130px;\n}\n.ac-prest-badges {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 4px;\n}\n.ac-cell-stack {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n.ac-cell-strong {\n  font-size: 12px;\n  font-weight: 600;\n  color: #f1f5f9;\n}\n.ac-cell-dim {\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-cell-sub {\n  font-size: 11px;\n  color: #94a3b8;\n}\n.ac-cell-code {\n  font-size: 12px;\n  font-weight: 600;\n}\n.ac-cell-desc {\n  font-size: 12px;\n  color: #cbd5e1;\n}\n.ac-cell-med {\n  font-size: 12px;\n  color: #e2e8f0;\n}\n.ac-cell-fac {\n  font-size: 12px;\n  font-weight: 500;\n  color: #e2e8f0;\n}\n.ac-cell-xs {\n  font-size: 11px;\n}\n.ac-cell-amount {\n  font-size: 12px;\n  font-weight: 500;\n  color: #e2e8f0;\n}\n.ac-tbadge {\n  display: inline-block;\n  padding: 2px 8px;\n  border-radius: 6px;\n  border: 1px solid transparent;\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 1.35;\n}\n.ac-tbadge-upper {\n  text-transform: uppercase;\n}\n.ac-tbadge-inline {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n}\n.ac-tbadge-rose {\n  background: rgba(76, 5, 25, 0.5);\n  border-color: rgba(159, 18, 57, 0.6);\n  color: #fda4af;\n}\n.ac-tbadge-amber {\n  background: rgba(69, 26, 3, 0.5);\n  border-color: rgba(146, 64, 14, 0.6);\n  color: #fcd34d;\n}\n.ac-tbadge-sky {\n  background: rgba(8, 47, 73, 0.5);\n  border-color: rgba(7, 89, 133, 0.6);\n  color: #7dd3fc;\n}\n.ac-tbadge-emerald {\n  background: rgba(2, 44, 34, 0.5);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #6ee7b7;\n}\n.ac-tbadge-indigo {\n  background: rgba(30, 27, 75, 0.5);\n  border-color: rgba(55, 48, 163, 0.6);\n  color: #a5b4fc;\n}\n.ac-vinc-badge {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 2px 8px;\n  border-radius: 6px;\n  border: 1px solid transparent;\n  font-size: 11px;\n  font-weight: 500;\n  line-height: 1.35;\n}\n.ac-vinc-ok {\n  background: rgba(2, 44, 34, 0.5);\n  border-color: rgba(6, 95, 70, 0.6);\n  color: #6ee7b7;\n}\n.ac-vinc-warn {\n  background: rgba(69, 26, 3, 0.5);\n  border-color: rgba(146, 64, 14, 0.6);\n  color: #fcd34d;\n}\n.ac-m-empty {\n  padding: 40px 16px !important;\n  text-align: center;\n  font-size: 12px;\n  color: #94a3b8 !important;\n}\n.ac-m-footer {\n  margin-top: 16px;\n  padding: 16px 24px;\n  background: #111827;\n  border-top: 1px solid #1e293b;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex: none;\n}\n.ac-m-footer-right {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n}\n.ac-m-btn-export {\n  background: #0b0f19;\n  border-color: #334155;\n  color: #e2e8f0;\n  gap: 8px;\n}\n.ac-m-btn-export:hover:not(:disabled) {\n  background: #1e293b;\n}\n.ac-m-btn-cancel {\n  background: #1e293b;\n  border-color: #334155;\n  color: #cbd5e1;\n}\n.ac-m-btn-cancel:hover:not(:disabled) {\n  background: #334155;\n}\n.ac-m-btn-confirm {\n  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);\n}\n@media (max-width: 768px) {\n  .ac-m-header,\n  .ac-m-footer {\n    padding: 14px 16px;\n  }\n  .ac-m-summary,\n  .ac-m-search-row,\n  .ac-m-table-wrap {\n    margin-left: 16px;\n    margin-right: 16px;\n  }\n}\n/*# sourceMappingURL=admin-home.component.css.map */\n'] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AdminHomeComponent, { className: "AdminHomeComponent", filePath: "src/app/features/admin/admin-home.component.ts", lineNumber: 34 });
})();
export {
  AdminHomeComponent
};
//# sourceMappingURL=chunk-XHJ6QZAM.js.map
