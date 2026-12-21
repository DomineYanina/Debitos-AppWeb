import {
  NotificacionService
} from "./chunk-R6ZK322P.js";
import {
  AuthService
} from "./chunk-VYKFHHN7.js";
import {
  ExcelExportService
} from "./chunk-HDL4FEVS.js";
import {
  ActivatedRoute,
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgModel,
  NgSelectOption,
  NumberValueAccessor,
  RadioControlValueAccessor,
  Router,
  SelectControlValueAccessor,
  ɵNgSelectMultipleOption
} from "./chunk-HXRJGWB2.js";
import {
  ChangeDetectorRef,
  CommonModule,
  Component,
  HostListener,
  HttpClient,
  HttpParams,
  Injectable,
  NgForOf,
  NgIf,
  __spreadProps,
  __spreadValues,
  environment,
  inject,
  setClassMetadata,
  ɵsetClassDebugInfo,
  ɵɵadvance,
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
  ɵɵproperty,
  ɵɵresetView,
  ɵɵresolveWindow,
  ɵɵrestoreView,
  ɵɵsanitizeHtml,
  ɵɵtemplate,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1,
  ɵɵtextInterpolate2,
  ɵɵtextInterpolate3,
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-CJT2CWFS.js";

// src/app/core/services/gestion-contable.service.ts
var GestionContableService = class _GestionContableService {
  http = inject(HttpClient);
  apiUrl = `${environment.apiUrl}/api/contable`;
  buildPageParams(page, size, sortBy, sortDir) {
    let params = new HttpParams().set("page", page.toString()).set("size", size.toString());
    if (sortBy && sortBy.trim().length > 0) {
      params = params.set("sortBy", sortBy.trim());
      if (sortDir) {
        params = params.set("sortDir", sortDir);
      }
    }
    return params;
  }
  // 1. Coberturas
  listarCoberturas(filtro, page = 0, size = 20, sortBy, sortDir) {
    let params = this.buildPageParams(page, size, sortBy, sortDir);
    if (filtro && filtro.trim().length > 0) {
      params = params.set("filtro", filtro.trim());
    }
    return this.http.get(`${this.apiUrl}/coberturas`, { params });
  }
  buscarCobertura(codigo) {
    const params = new HttpParams().set("codigo", codigo);
    return this.http.get(`${this.apiUrl}/coberturas/buscar`, { params });
  }
  guardarAliasCobertura(req) {
    return this.http.post(`${this.apiUrl}/coberturas/guardar-alias`, req);
  }
  // 2. Períodos
  buscarFacturaPeriodo(tipo, letra, ptovta, numero) {
    const params = new HttpParams().set("tipo", tipo).set("letra", letra).set("ptovta", ptovta.toString()).set("numero", numero.toString());
    return this.http.get(`${this.apiUrl}/periodos/buscar-factura`, { params });
  }
  listarFacturasPeriodoCorregido(page = 0, size = 20) {
    const params = this.buildPageParams(page, size);
    return this.http.get(`${this.apiUrl}/periodos`, { params });
  }
  guardarPeriodoCorregido(req) {
    return this.http.post(`${this.apiUrl}/periodos/corregir`, req);
  }
  // 3. Prestaciones
  listarPrestaciones(filtro, page = 0, size = 20, sortBy, sortDir, estadoAmb, estadoInt) {
    let params = this.buildPageParams(page, size, sortBy, sortDir);
    if (filtro && filtro.trim().length > 0) {
      params = params.set("filtro", filtro.trim());
    }
    if (estadoAmb && estadoAmb.trim().length > 0 && estadoAmb !== "TODOS") {
      params = params.set("estadoAmbulatorio", estadoAmb.trim());
    }
    if (estadoInt && estadoInt.trim().length > 0 && estadoInt !== "TODOS") {
      params = params.set("estadoInternado", estadoInt.trim());
    }
    return this.http.get(`${this.apiUrl}/prestaciones`, { params });
  }
  cambiarEstadoPrestacion(req) {
    return this.http.put(`${this.apiUrl}/prestaciones/estado`, req);
  }
  // 4. Facturas Anuladas
  buscarFacturaParaAnulacion(tipo, letra, ptovta, numero) {
    const params = new HttpParams().set("tipo", tipo).set("letra", letra).set("ptovta", ptovta.toString()).set("numero", numero.toString());
    return this.http.get(`${this.apiUrl}/facturas-anuladas/buscar`, { params });
  }
  listarCandidatosAnulador(idCabeceraOrigen) {
    const params = new HttpParams().set("idCabeceraOrigen", idCabeceraOrigen.toString());
    return this.http.get(`${this.apiUrl}/facturas-anuladas/candidatos-anulador`, { params });
  }
  listarFacturasAnuladas(page = 0, size = 20, sortBy, sortDir, tipo, filtro) {
    let params = this.buildPageParams(page, size, sortBy, sortDir);
    if (tipo && tipo.trim().length > 0 && tipo !== "TODOS") {
      params = params.set("tipo", tipo.trim());
    }
    if (filtro && filtro.trim().length > 0) {
      params = params.set("filtro", filtro.trim());
    }
    return this.http.get(`${this.apiUrl}/facturas-anuladas`, { params });
  }
  cambiarEstadoAnulacion(req) {
    return this.http.post(`${this.apiUrl}/facturas-anuladas/cambiar-estado`, req);
  }
  // 5. Historial de Ajustes
  obtenerHistorial(referencia, page = 0, size = 20, sortBy, sortDir) {
    let params = this.buildPageParams(page, size, sortBy, sortDir);
    if (referencia && referencia.trim().length > 0) {
      params = params.set("referencia", referencia.trim());
    }
    return this.http.get(`${this.apiUrl}/historial`, { params });
  }
  static \u0275fac = function GestionContableService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _GestionContableService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _GestionContableService, factory: _GestionContableService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(GestionContableService, [{
    type: Injectable,
    args: [{
      providedIn: "root"
    }]
  }], null, null);
})();

// src/app/features/gestion-contable/gestion-contable.component.ts
function GestionContableComponent_div_7_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 14)(1, "span", 15);
    \u0275\u0275text(2, "\u2713");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 16);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 17);
    \u0275\u0275listener("click", function GestionContableComponent_div_7_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.limpiarMensajes());
    });
    \u0275\u0275text(6, "\u2715");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.mensajeExito);
  }
}
function GestionContableComponent_div_8_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 18)(1, "span", 15);
    \u0275\u0275text(2, "\u26A0");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 16);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 17);
    \u0275\u0275listener("click", function GestionContableComponent_div_8_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.limpiarMensajes());
    });
    \u0275\u0275text(6, "\u2715");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.mensajeError);
  }
}
function GestionContableComponent_div_21_button_20_Template(rf, ctx) {
  if (rf & 1) {
    const _r5 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 44);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_button_20_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.limpiarFiltroCoberturas());
    });
    \u0275\u0275text(1, " Limpiar ");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_21_tr_40_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 45);
    \u0275\u0275text(2, "Cargando coberturas...");
    \u0275\u0275elementEnd()();
  }
}
function GestionContableComponent_div_21_tr_41_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 46);
    \u0275\u0275text(2, "No se encontraron coberturas con el filtro ingresado. ");
    \u0275\u0275elementEnd()();
  }
}
function GestionContableComponent_div_21_tr_42_span_8_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 53);
    \u0275\u0275text(1, "Personalizado");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_21_tr_42_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "tr")(1, "td", 47);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "td", 48);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "td")(6, "span", 49);
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275template(8, GestionContableComponent_div_21_tr_42_span_8_Template, 2, 0, "span", 50);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "td", 51)(10, "button", 52);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_tr_42_Template_button_click_10_listener() {
      const cob_r7 = \u0275\u0275restoreView(_r6).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.abrirModalEditarCobertura(cob_r7));
    });
    \u0275\u0275text(11, " \u270F\uFE0F Editar ");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const cob_r7 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(cob_r7.codigoCobertura);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(cob_r7.nombreOriginal || "Sin nombre original");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(cob_r7.nombreMostrar || cob_r7.nombreOriginal);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", cob_r7.nombreMostrar && cob_r7.nombreMostrar !== cob_r7.nombreOriginal);
  }
}
function GestionContableComponent_div_21_div_43_Template(rf, ctx) {
  if (rf & 1) {
    const _r8 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 54)(1, "span", 55);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 56)(4, "button", 57);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_div_43_Template_button_click_4_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cargarCoberturas(ctx_r1.paginaActualCoberturas - 1));
    });
    \u0275\u0275text(5, " \u25C0 Anterior ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "button", 57);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_div_43_Template_button_click_6_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cargarCoberturas(ctx_r1.paginaActualCoberturas + 1));
    });
    \u0275\u0275text(7, " Siguiente \u25B6 ");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate3(" P\xE1gina ", ctx_r1.coberturasPage.number + 1, " de ", ctx_r1.coberturasPage.totalPages, " (", ctx_r1.coberturasPage.totalElements, " registros) ");
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.coberturasPage.first || ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.coberturasPage.last || ctx_r1.cargando);
  }
}
function GestionContableComponent_div_21_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 19)(1, "div", 20)(2, "div", 21)(3, "h3");
    \u0275\u0275text(4, "Coberturas");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "p", 22);
    \u0275\u0275text(6, " Modifique el nombre a mostrar para reportes contables. ");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "button", 23);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_Template_button_click_7_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.exportarAExcel());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(8, "svg", 24);
    \u0275\u0275element(9, "path", 25)(10, "polyline", 26)(11, "line", 27);
    \u0275\u0275elementEnd();
    \u0275\u0275text(12, " Exportar a Excel ");
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(13, "div", 28)(14, "label", 29);
    \u0275\u0275text(15, "Filtrar Coberturas:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "div", 30)(17, "input", 31);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_21_Template_input_ngModelChange_17_listener($event) {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaCobCodigo, $event) || (ctx_r1.busquedaCobCodigo = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function GestionContableComponent_div_21_Template_input_keyup_enter_17_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarCoberturasConFiltro());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "button", 32);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_Template_button_click_18_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarCoberturasConFiltro());
    });
    \u0275\u0275text(19, " Filtrar ");
    \u0275\u0275elementEnd();
    \u0275\u0275template(20, GestionContableComponent_div_21_button_20_Template, 2, 0, "button", 33);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(21, "div", 34)(22, "table", 35)(23, "thead")(24, "tr")(25, "th", 36);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_Template_th_click_25_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("coberturas", "codigoCobertura"));
    });
    \u0275\u0275text(26, " C\xF3digo ");
    \u0275\u0275elementStart(27, "span", 37);
    \u0275\u0275text(28);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(29, "th", 38);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_Template_th_click_29_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("coberturas", "nombreOriginal"));
    });
    \u0275\u0275text(30, " Nombre Original ");
    \u0275\u0275elementStart(31, "span", 37);
    \u0275\u0275text(32);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(33, "th", 39);
    \u0275\u0275listener("click", function GestionContableComponent_div_21_Template_th_click_33_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("coberturas", "nombreMostrar"));
    });
    \u0275\u0275text(34, " Nombre a Mostrar ");
    \u0275\u0275elementStart(35, "span", 37);
    \u0275\u0275text(36);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(37, "th", 40);
    \u0275\u0275text(38, "Acci\xF3n");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(39, "tbody");
    \u0275\u0275template(40, GestionContableComponent_div_21_tr_40_Template, 3, 0, "tr", 41)(41, GestionContableComponent_div_21_tr_41_Template, 3, 0, "tr", 41)(42, GestionContableComponent_div_21_tr_42_Template, 12, 4, "tr", 42);
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(43, GestionContableComponent_div_21_div_43_Template, 8, 5, "div", 43);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaCobCodigo);
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.busquedaCobCodigo);
    \u0275\u0275advance(5);
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenCoberturas.columna === "codigoCobertura");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenCoberturas.columna === "codigoCobertura");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenCoberturas, "codigoCobertura"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenCoberturas.columna === "nombreOriginal");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenCoberturas.columna === "nombreOriginal");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenCoberturas, "nombreOriginal"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenCoberturas.columna === "nombreMostrar");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenCoberturas.columna === "nombreMostrar");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenCoberturas, "nombreMostrar"));
    \u0275\u0275advance(4);
    \u0275\u0275property("ngIf", ctx_r1.cargando && (!ctx_r1.coberturasPage || ctx_r1.coberturasPage.content.length === 0));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargando && (ctx_r1.coberturasPage == null ? null : ctx_r1.coberturasPage.content == null ? null : ctx_r1.coberturasPage.content.length) === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngForOf", ctx_r1.coberturasPage == null ? null : ctx_r1.coberturasPage.content);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.coberturasPage && ctx_r1.coberturasPage.totalPages > 1);
  }
}
function GestionContableComponent_div_22_div_7_Template(rf, ctx) {
  if (rf & 1) {
    const _r10 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 66)(1, "p")(2, "strong");
    \u0275\u0275text(3, "C\xF3digo:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 67);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "p")(7, "strong");
    \u0275\u0275text(8, "Nombre Original en Gesti\xF3n:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "span", 68);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "div", 69)(12, "label", 70)(13, "strong");
    \u0275\u0275text(14, "Nombre a Mostrar (Alias Contable):");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(15, "input", 71);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_22_div_7_Template_input_ngModelChange_15_listener($event) {
      \u0275\u0275restoreView(_r10);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevoNombreMostrarEdicion, $event) || (ctx_r1.nuevoNombreMostrarEdicion = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function GestionContableComponent_div_22_div_7_Template_input_keyup_enter_15_listener() {
      \u0275\u0275restoreView(_r10);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.guardarEdicionModalCobertura());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "small", 72);
    \u0275\u0275text(17, "Este nombre se utilizar\xE1 en los reportes contables sin alterar los registros originales de Gesti\xF3n.");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.coberturaEnEdicion.codigoCobertura);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.coberturaEnEdicion.nombreOriginal || "Sin nombre original");
    \u0275\u0275advance(5);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevoNombreMostrarEdicion);
  }
}
function GestionContableComponent_div_22_Template(rf, ctx) {
  if (rf & 1) {
    const _r9 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 58)(1, "div", 59)(2, "div", 60)(3, "h4");
    \u0275\u0275text(4, "Modificar Nombre a Mostrar de Cobertura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 61);
    \u0275\u0275listener("click", function GestionContableComponent_div_22_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r9);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalCobertura());
    });
    \u0275\u0275text(6, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275template(7, GestionContableComponent_div_22_div_7_Template, 18, 3, "div", 62);
    \u0275\u0275elementStart(8, "div", 63)(9, "button", 64);
    \u0275\u0275listener("click", function GestionContableComponent_div_22_Template_button_click_9_listener() {
      \u0275\u0275restoreView(_r9);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalCobertura());
    });
    \u0275\u0275text(10, "Cancelar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "button", 65);
    \u0275\u0275listener("click", function GestionContableComponent_div_22_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r9);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.guardarEdicionModalCobertura());
    });
    \u0275\u0275text(12, " \u{1F4BE} Guardar Nombre ");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275property("ngIf", ctx_r1.coberturaEnEdicion);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.cargando || !ctx_r1.nuevoNombreMostrarEdicion.trim());
  }
}
function GestionContableComponent_div_23_div_46_span_26_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 108);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" (Actual: ", ctx_r1.formatearFechaSimple(ctx_r1.facturaPeriodoSeleccionada.periodoCorregido), ") ");
  }
}
function GestionContableComponent_div_23_div_46_span_32_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 109);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" Imputa: ", ctx_r1.formatearFechaSimple(ctx_r1.nuevoPeriodoCorregido), " ");
  }
}
function GestionContableComponent_div_23_div_46_Template(rf, ctx) {
  if (rf & 1) {
    const _r12 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 86)(1, "div", 87)(2, "div", 88)(3, "span", 89);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "span", 90);
    \u0275\u0275text(6);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "div", 91);
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "div", 92)(10, "div", 93)(11, "span", 94);
    \u0275\u0275text(12, "Cobertura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "span", 95);
    \u0275\u0275text(14);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(15, "div", 96)(16, "span", 94);
    \u0275\u0275text(17, "Fecha Emisi\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "span", 95);
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(20, "div", 96)(21, "span", 94);
    \u0275\u0275text(22, "Per\xEDodo Original");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "div", 97)(24, "span", 95);
    \u0275\u0275text(25);
    \u0275\u0275elementEnd();
    \u0275\u0275template(26, GestionContableComponent_div_23_div_46_span_26_Template, 2, 1, "span", 98);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(27, "div", 99)(28, "div", 100)(29, "label", 101);
    \u0275\u0275text(30, " Nuevo Per\xEDodo Corregido: ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(31, "input", 102);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_23_div_46_Template_input_ngModelChange_31_listener($event) {
      \u0275\u0275restoreView(_r12);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevoPeriodoMes, $event) || (ctx_r1.nuevoPeriodoMes = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("ngModelChange", function GestionContableComponent_div_23_div_46_Template_input_ngModelChange_31_listener($event) {
      \u0275\u0275restoreView(_r12);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.onPeriodoMesChange($event));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275template(32, GestionContableComponent_div_23_div_46_span_32_Template, 2, 1, "span", 103);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(33, "div", 104)(34, "small", 105);
    \u0275\u0275text(35, " Solo es posible seleccionar mes y a\xF1o. Se imputa autom\xE1ticamente al primer d\xEDa del mes. ");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(36, "div", 106)(37, "button", 107);
    \u0275\u0275listener("click", function GestionContableComponent_div_23_div_46_Template_button_click_37_listener() {
      \u0275\u0275restoreView(_r12);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.guardarPeriodoCorregido());
    });
    \u0275\u0275text(38, " \u{1F4BE} Guardar Per\xEDodo Corregido ");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate2("", ctx_r1.facturaPeriodoSeleccionada.tipo, " ", ctx_r1.facturaPeriodoSeleccionada.letra);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2("Pto. ", ctx_r1.facturaPeriodoSeleccionada.ptovta, " - Nro. ", ctx_r1.facturaPeriodoSeleccionada.numero);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.formatearMoneda(ctx_r1.facturaPeriodoSeleccionada.importe), " ");
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate2("", ctx_r1.facturaPeriodoSeleccionada.cobertura, " (", ctx_r1.facturaPeriodoSeleccionada.codigoCobertura, ")");
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(ctx_r1.facturaPeriodoSeleccionada.fecha));
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(ctx_r1.facturaPeriodoSeleccionada.periodoOriginal));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.facturaPeriodoSeleccionada.periodoCorregido);
    \u0275\u0275advance(5);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevoPeriodoMes);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.nuevoPeriodoCorregido);
    \u0275\u0275advance(5);
    \u0275\u0275property("disabled", ctx_r1.cargando);
  }
}
function GestionContableComponent_div_23_Template(rf, ctx) {
  if (rf & 1) {
    const _r11 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 19)(1, "div", 20)(2, "div", 21)(3, "h3");
    \u0275\u0275text(4, "Correcci\xF3n del Per\xEDodo de Factura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "p", 22);
    \u0275\u0275text(6, " Reasigne el per\xEDodo de imputaci\xF3n para el Tablero de Control y m\xE9tricas contables, conservando el per\xEDodo original. ");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "button", 23);
    \u0275\u0275listener("click", function GestionContableComponent_div_23_Template_button_click_7_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.exportarAExcel());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(8, "svg", 24);
    \u0275\u0275element(9, "path", 25)(10, "polyline", 26)(11, "line", 27);
    \u0275\u0275elementEnd();
    \u0275\u0275text(12, " Exportar a Excel ");
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(13, "div", 28)(14, "div", 73)(15, "div", 74)(16, "label");
    \u0275\u0275text(17, "Tipo:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "select", 75);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_23_Template_select_ngModelChange_18_listener($event) {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaPerTipo, $event) || (ctx_r1.busquedaPerTipo = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(19, "option", 76);
    \u0275\u0275text(20, "FC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "option", 77);
    \u0275\u0275text(22, "FAC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "option", 78);
    \u0275\u0275text(24, "FCE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(25, "option", 79);
    \u0275\u0275text(26, "FCA");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(27, "div", 74)(28, "label");
    \u0275\u0275text(29, "Letra:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(30, "select", 75);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_23_Template_select_ngModelChange_30_listener($event) {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaPerLetra, $event) || (ctx_r1.busquedaPerLetra = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(31, "option", 80);
    \u0275\u0275text(32, "A");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(33, "option", 81);
    \u0275\u0275text(34, "B");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(35, "div", 74)(36, "label");
    \u0275\u0275text(37, "Punto de Venta:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(38, "input", 82);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_23_Template_input_ngModelChange_38_listener($event) {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaPerPtoVta, $event) || (ctx_r1.busquedaPerPtoVta = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(39, "div", 74)(40, "label");
    \u0275\u0275text(41, "N\xFAmero:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(42, "input", 83);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_23_Template_input_ngModelChange_42_listener($event) {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaPerNumero, $event) || (ctx_r1.busquedaPerNumero = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function GestionContableComponent_div_23_Template_input_keyup_enter_42_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarFacturaPeriodo());
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(43, "div", 84)(44, "button", 32);
    \u0275\u0275listener("click", function GestionContableComponent_div_23_Template_button_click_44_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarFacturaPeriodo());
    });
    \u0275\u0275text(45, " Buscar Factura ");
    \u0275\u0275elementEnd()()()();
    \u0275\u0275template(46, GestionContableComponent_div_23_div_46_Template, 39, 13, "div", 85);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(11);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaPerTipo);
    \u0275\u0275advance(12);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaPerLetra);
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaPerPtoVta);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaPerNumero);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.facturaPeriodoSeleccionada);
  }
}
function GestionContableComponent_div_24_button_32_Template(rf, ctx) {
  if (rf & 1) {
    const _r14 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 44);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_button_32_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r14);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.limpiarFiltroPrestaciones());
    });
    \u0275\u0275text(1, " Limpiar ");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_24_tr_56_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 124);
    \u0275\u0275text(2, "Cargando prestaciones...");
    \u0275\u0275elementEnd()();
  }
}
function GestionContableComponent_div_24_tr_57_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 125);
    \u0275\u0275text(2, "No se encontraron prestaciones con el filtro ingresado.");
    \u0275\u0275elementEnd()();
  }
}
function GestionContableComponent_div_24_tr_58_Template(rf, ctx) {
  if (rf & 1) {
    const _r15 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "tr")(1, "td", 47);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "td", 126);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "td", 51)(6, "span", 127);
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "td", 51)(9, "span", 127);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "td", 51)(12, "button", 52);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_tr_58_Template_button_click_12_listener() {
      const p_r16 = \u0275\u0275restoreView(_r15).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.abrirModalEditarPrestacion(p_r16));
    });
    \u0275\u0275text(13, " Editar ");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const p_r16 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(p_r16.codigo);
    \u0275\u0275advance();
    \u0275\u0275property("title", p_r16.descripcion);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(p_r16.descripcion);
    \u0275\u0275advance(2);
    \u0275\u0275classProp("badge-considerar", (p_r16.estadoAmbulatorio || p_r16.estado) === "Considerar")("badge-no-considerar", (p_r16.estadoAmbulatorio || p_r16.estado) === "No considerar");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", p_r16.estadoAmbulatorio || p_r16.estado || "Considerar", " ");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("badge-considerar", (p_r16.estadoInternado || p_r16.estado) === "Considerar")("badge-no-considerar", (p_r16.estadoInternado || p_r16.estado) === "No considerar");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", p_r16.estadoInternado || p_r16.estado || "Considerar", " ");
  }
}
function GestionContableComponent_div_24_div_59_Template(rf, ctx) {
  if (rf & 1) {
    const _r17 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 54)(1, "span", 55);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 56)(4, "button", 57);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_div_59_Template_button_click_4_listener() {
      \u0275\u0275restoreView(_r17);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cargarPrestaciones(ctx_r1.paginaActualPrestaciones - 1));
    });
    \u0275\u0275text(5, " \u25C0 Anterior ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "button", 57);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_div_59_Template_button_click_6_listener() {
      \u0275\u0275restoreView(_r17);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cargarPrestaciones(ctx_r1.paginaActualPrestaciones + 1));
    });
    \u0275\u0275text(7, " Siguiente \u25B6 ");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate3(" P\xE1gina ", ctx_r1.prestacionesPage.number + 1, " de ", ctx_r1.prestacionesPage.totalPages, " (", ctx_r1.prestacionesPage.totalElements, " registros) ");
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.prestacionesPage.first || ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.prestacionesPage.last || ctx_r1.cargando);
  }
}
function GestionContableComponent_div_24_Template(rf, ctx) {
  if (rf & 1) {
    const _r13 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 19)(1, "div", 20)(2, "div", 21)(3, "h3");
    \u0275\u0275text(4, "Prestaciones");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "p", 22);
    \u0275\u0275text(6, " Defina el estado de consideraci\xF3n de cada prestaci\xF3n m\xE9dica para el consumo de la aplicaci\xF3n externa. ");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "button", 23);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_Template_button_click_7_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.exportarAExcel());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(8, "svg", 24);
    \u0275\u0275element(9, "path", 25)(10, "polyline", 26)(11, "line", 27);
    \u0275\u0275elementEnd();
    \u0275\u0275text(12, " Exportar a Excel ");
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(13, "div", 110)(14, "div", 111)(15, "input", 112);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_24_Template_input_ngModelChange_15_listener($event) {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroPrestacionCodigo, $event) || (ctx_r1.filtroPrestacionCodigo = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function GestionContableComponent_div_24_Template_input_keyup_enter_15_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarPrestacionesConFiltro());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "select", 113);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_24_Template_select_ngModelChange_16_listener($event) {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroPrestacionEstadoAmb, $event) || (ctx_r1.filtroPrestacionEstadoAmb = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function GestionContableComponent_div_24_Template_select_change_16_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarPrestacionesConFiltro());
    });
    \u0275\u0275elementStart(17, "option", 114);
    \u0275\u0275text(18, "Ambulatorios: Todos");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "option", 115);
    \u0275\u0275text(20, "Ambulatorios: Considerar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "option", 116);
    \u0275\u0275text(22, "Ambulatorios: No considerar");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(23, "select", 117);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_24_Template_select_ngModelChange_23_listener($event) {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroPrestacionEstadoInt, $event) || (ctx_r1.filtroPrestacionEstadoInt = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function GestionContableComponent_div_24_Template_select_change_23_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarPrestacionesConFiltro());
    });
    \u0275\u0275elementStart(24, "option", 114);
    \u0275\u0275text(25, "Internados: Todos");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "option", 115);
    \u0275\u0275text(27, "Internados: Considerar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "option", 116);
    \u0275\u0275text(29, "Internados: No considerar");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(30, "button", 32);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_Template_button_click_30_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarPrestacionesConFiltro());
    });
    \u0275\u0275text(31, " Filtrar ");
    \u0275\u0275elementEnd();
    \u0275\u0275template(32, GestionContableComponent_div_24_button_32_Template, 2, 0, "button", 33);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(33, "div", 34)(34, "table", 118)(35, "thead")(36, "tr")(37, "th", 119);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_Template_th_click_37_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("prestaciones", "codigo"));
    });
    \u0275\u0275text(38, " C\xF3digo ");
    \u0275\u0275elementStart(39, "span", 37);
    \u0275\u0275text(40);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(41, "th", 120);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_Template_th_click_41_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("prestaciones", "descripcion"));
    });
    \u0275\u0275text(42, " Descripci\xF3n ");
    \u0275\u0275elementStart(43, "span", 37);
    \u0275\u0275text(44);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(45, "th", 121);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_Template_th_click_45_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("prestaciones", "estadoAmbulatorio"));
    });
    \u0275\u0275text(46, " Estado Ambulatorios ");
    \u0275\u0275elementStart(47, "span", 37);
    \u0275\u0275text(48);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(49, "th", 122);
    \u0275\u0275listener("click", function GestionContableComponent_div_24_Template_th_click_49_listener() {
      \u0275\u0275restoreView(_r13);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("prestaciones", "estadoInternado"));
    });
    \u0275\u0275text(50, " Estado Internados ");
    \u0275\u0275elementStart(51, "span", 37);
    \u0275\u0275text(52);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(53, "th", 123);
    \u0275\u0275text(54, "Acci\xF3n");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(55, "tbody");
    \u0275\u0275template(56, GestionContableComponent_div_24_tr_56_Template, 3, 0, "tr", 41)(57, GestionContableComponent_div_24_tr_57_Template, 3, 0, "tr", 41)(58, GestionContableComponent_div_24_tr_58_Template, 14, 13, "tr", 42);
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(59, GestionContableComponent_div_24_div_59_Template, 8, 5, "div", 43);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroPrestacionCodigo);
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroPrestacionEstadoAmb);
    \u0275\u0275advance(7);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroPrestacionEstadoInt);
    \u0275\u0275advance(7);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.filtroPrestacionCodigo || ctx_r1.filtroPrestacionEstadoAmb || ctx_r1.filtroPrestacionEstadoInt);
    \u0275\u0275advance(5);
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenPrestaciones.columna === "codigo");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenPrestaciones.columna === "codigo");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenPrestaciones, "codigo"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenPrestaciones.columna === "descripcion");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenPrestaciones.columna === "descripcion");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenPrestaciones, "descripcion"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenPrestaciones.columna === "estadoAmbulatorio");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenPrestaciones.columna === "estadoAmbulatorio");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenPrestaciones, "estadoAmbulatorio"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenPrestaciones.columna === "estadoInternado");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenPrestaciones.columna === "estadoInternado");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenPrestaciones, "estadoInternado"));
    \u0275\u0275advance(4);
    \u0275\u0275property("ngIf", ctx_r1.cargando && (!ctx_r1.prestacionesPage || ctx_r1.prestacionesPage.content.length === 0));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargando && (ctx_r1.prestacionesPage == null ? null : ctx_r1.prestacionesPage.content == null ? null : ctx_r1.prestacionesPage.content.length) === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngForOf", ctx_r1.prestacionesPage == null ? null : ctx_r1.prestacionesPage.content);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.prestacionesPage && ctx_r1.prestacionesPage.totalPages > 1);
  }
}
function GestionContableComponent_div_25_div_7_Template(rf, ctx) {
  if (rf & 1) {
    const _r19 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 66)(1, "p")(2, "strong");
    \u0275\u0275text(3, "C\xF3digo:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 67);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "p")(7, "strong");
    \u0275\u0275text(8, "Descripci\xF3n:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(9);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "div", 69)(11, "label")(12, "strong");
    \u0275\u0275text(13, "Estado Ambulatorios:");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(14, "div", 128)(15, "label", 129)(16, "input", 130);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_25_div_7_Template_input_ngModelChange_16_listener($event) {
      \u0275\u0275restoreView(_r19);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevoEstadoAmbulatorio, $event) || (ctx_r1.nuevoEstadoAmbulatorio = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "span", 131);
    \u0275\u0275text(18, "\u2705 Considerar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "span", 132);
    \u0275\u0275text(20, "Se incluye para pacientes ambulatorios.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(21, "label", 129)(22, "input", 133);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_25_div_7_Template_input_ngModelChange_22_listener($event) {
      \u0275\u0275restoreView(_r19);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevoEstadoAmbulatorio, $event) || (ctx_r1.nuevoEstadoAmbulatorio = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "span", 131);
    \u0275\u0275text(24, "\u{1F6AB} No considerar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(25, "span", 132);
    \u0275\u0275text(26, "Se excluye para pacientes ambulatorios.");
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(27, "div", 69)(28, "label")(29, "strong");
    \u0275\u0275text(30, "Estado Internados:");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(31, "div", 128)(32, "label", 129)(33, "input", 134);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_25_div_7_Template_input_ngModelChange_33_listener($event) {
      \u0275\u0275restoreView(_r19);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevoEstadoInternado, $event) || (ctx_r1.nuevoEstadoInternado = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(34, "span", 131);
    \u0275\u0275text(35, "\u2705 Considerar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(36, "span", 132);
    \u0275\u0275text(37, "Se incluye para pacientes internados.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(38, "label", 129)(39, "input", 135);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_25_div_7_Template_input_ngModelChange_39_listener($event) {
      \u0275\u0275restoreView(_r19);
      const ctx_r1 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r1.nuevoEstadoInternado, $event) || (ctx_r1.nuevoEstadoInternado = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(40, "span", 131);
    \u0275\u0275text(41, "\u{1F6AB} No considerar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(42, "span", 132);
    \u0275\u0275text(43, "Se excluye para pacientes internados.");
    \u0275\u0275elementEnd()()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.prestacionEnEdicion.codigo);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1(" ", ctx_r1.prestacionEnEdicion.descripcion);
    \u0275\u0275advance(6);
    \u0275\u0275classProp("selected", ctx_r1.nuevoEstadoAmbulatorio === "Considerar");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevoEstadoAmbulatorio);
    \u0275\u0275advance(5);
    \u0275\u0275classProp("selected", ctx_r1.nuevoEstadoAmbulatorio === "No considerar");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevoEstadoAmbulatorio);
    \u0275\u0275advance(10);
    \u0275\u0275classProp("selected", ctx_r1.nuevoEstadoInternado === "Considerar");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevoEstadoInternado);
    \u0275\u0275advance(5);
    \u0275\u0275classProp("selected", ctx_r1.nuevoEstadoInternado === "No considerar");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.nuevoEstadoInternado);
  }
}
function GestionContableComponent_div_25_Template(rf, ctx) {
  if (rf & 1) {
    const _r18 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 58)(1, "div", 59)(2, "div", 60)(3, "h4");
    \u0275\u0275text(4, "Modificar Estado de Prestaci\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 61);
    \u0275\u0275listener("click", function GestionContableComponent_div_25_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalPrestacion());
    });
    \u0275\u0275text(6, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275template(7, GestionContableComponent_div_25_div_7_Template, 44, 14, "div", 62);
    \u0275\u0275elementStart(8, "div", 63)(9, "button", 44);
    \u0275\u0275listener("click", function GestionContableComponent_div_25_Template_button_click_9_listener() {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalPrestacion());
    });
    \u0275\u0275text(10, "Cancelar");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "button", 65);
    \u0275\u0275listener("click", function GestionContableComponent_div_25_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r18);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.guardarCambioEstadoPrestacion());
    });
    \u0275\u0275text(12, " \u{1F4BE} Guardar Estado ");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275property("ngIf", ctx_r1.prestacionEnEdicion);
    \u0275\u0275advance(4);
    \u0275\u0275property("disabled", ctx_r1.cargando);
  }
}
function GestionContableComponent_div_26_div_59_div_20_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 93)(1, "span", 172);
    \u0275\u0275text(2, "Documento Anulador:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 182);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.facturaAnulacionSeleccionada.comprobanteAnulador);
  }
}
function GestionContableComponent_div_26_div_59_span_25_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 183);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u274C ANULADA ", ctx_r1.facturaAnulacionSeleccionada.origenAnulacion ? "(" + ctx_r1.facturaAnulacionSeleccionada.origenAnulacion + ")" : "", " ");
  }
}
function GestionContableComponent_div_26_div_59_span_26_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 184);
    \u0275\u0275text(1, " \u2705 ACTIVA (Computa en Tablero) ");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_26_div_59_div_27_div_8_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 190)(1, "strong");
    \u0275\u0275text(2, "Motivo indicado:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(4);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(' "', ctx_r1.facturaAnulacionSeleccionada.motivoSolicitudReversion, '" ');
  }
}
function GestionContableComponent_div_26_div_59_div_27_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 185)(1, "span", 186);
    \u0275\u0275text(2, "\u26A0\uFE0F");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 187)(4, "div", 188);
    \u0275\u0275text(5, "Anulaci\xF3n err\xF3nea reportada por ");
    \u0275\u0275elementStart(6, "strong");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(8, GestionContableComponent_div_26_div_59_div_27_div_8_Template, 4, 1, "div", 189);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(7);
    \u0275\u0275textInterpolate(ctx_r1.facturaAnulacionSeleccionada.usuarioSolicitanteReversion || "Operador");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.facturaAnulacionSeleccionada.motivoSolicitudReversion);
  }
}
function GestionContableComponent_div_26_div_59_button_29_Template(rf, ctx) {
  if (rf & 1) {
    const _r21 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 191);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_div_59_button_29_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r21);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.abrirModalConFactura(ctx_r1.facturaAnulacionSeleccionada));
    });
    \u0275\u0275text(1, " Anular Documento... ");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275property("disabled", ctx_r1.cargando);
  }
}
function GestionContableComponent_div_26_div_59_button_30_Template(rf, ctx) {
  if (rf & 1) {
    const _r22 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 192);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_div_59_button_30_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.abrirModalDetalleAnulacion(ctx_r1.facturaAnulacionSeleccionada));
    });
    \u0275\u0275text(1, " \u26A0\uFE0F Evaluar Solicitud de Reversi\xF3n... ");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275property("disabled", ctx_r1.cargando);
  }
}
function GestionContableComponent_div_26_div_59_button_31_Template(rf, ctx) {
  if (rf & 1) {
    const _r23 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 65);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_div_59_button_31_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r23);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.cambiarAnulacion(ctx_r1.facturaAnulacionSeleccionada.idCabecera, false));
    });
    \u0275\u0275text(1, " \u2713 Revertir Anulaci\xF3n (Reactivar Documento) ");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275property("disabled", ctx_r1.cargando);
  }
}
function GestionContableComponent_div_26_div_59_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 165)(1, "div", 166)(2, "div", 167)(3, "span", 168);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "span", 169);
    \u0275\u0275text(6);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "div", 170);
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "div", 171)(10, "div", 93)(11, "span", 172);
    \u0275\u0275text(12, "Cobertura:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "span", 173);
    \u0275\u0275text(14);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(15, "div", 93)(16, "span", 172);
    \u0275\u0275text(17, "Fecha:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "span", 173);
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(20, GestionContableComponent_div_26_div_59_div_20_Template, 5, 1, "div", 174);
    \u0275\u0275elementStart(21, "div", 93)(22, "span", 172);
    \u0275\u0275text(23, "Estado Actual en D\xE9bitos:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(24, "span", 173);
    \u0275\u0275template(25, GestionContableComponent_div_26_div_59_span_25_Template, 2, 1, "span", 175)(26, GestionContableComponent_div_26_div_59_span_26_Template, 2, 0, "span", 176);
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(27, GestionContableComponent_div_26_div_59_div_27_Template, 9, 2, "div", 177);
    \u0275\u0275elementStart(28, "div", 178);
    \u0275\u0275template(29, GestionContableComponent_div_26_div_59_button_29_Template, 2, 1, "button", 179)(30, GestionContableComponent_div_26_div_59_button_30_Template, 2, 1, "button", 180)(31, GestionContableComponent_div_26_div_59_button_31_Template, 2, 1, "button", 181);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate2("", ctx_r1.facturaAnulacionSeleccionada.tipo, " ", ctx_r1.facturaAnulacionSeleccionada.letra);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2("Pto. ", ctx_r1.facturaAnulacionSeleccionada.ptovta, " - Nro. ", ctx_r1.facturaAnulacionSeleccionada.numero);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.formatearMoneda(ctx_r1.facturaAnulacionSeleccionada.importe), " ");
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(ctx_r1.facturaAnulacionSeleccionada.cobertura);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(ctx_r1.facturaAnulacionSeleccionada.fecha));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.facturaAnulacionSeleccionada.anulada && ctx_r1.facturaAnulacionSeleccionada.comprobanteAnulador);
    \u0275\u0275advance(5);
    \u0275\u0275property("ngIf", ctx_r1.facturaAnulacionSeleccionada.anulada);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.facturaAnulacionSeleccionada.anulada);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.facturaAnulacionSeleccionada.anulada && ctx_r1.facturaAnulacionSeleccionada.tieneSolicitudReversion);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", !ctx_r1.facturaAnulacionSeleccionada.anulada);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.facturaAnulacionSeleccionada.anulada && ctx_r1.facturaAnulacionSeleccionada.tieneSolicitudReversion);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.facturaAnulacionSeleccionada.anulada);
  }
}
function GestionContableComponent_div_26_button_95_Template(rf, ctx) {
  if (rf & 1) {
    const _r24 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 44);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_button_95_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r24);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.limpiarFiltroFacturasAnuladas());
    });
    \u0275\u0275text(1, " Limpiar ");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_26_tr_121_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 193);
    \u0275\u0275text(2, "No hay documentos con anulaci\xF3n manual registrada. ");
    \u0275\u0275elementEnd()();
  }
}
function GestionContableComponent_div_26_tr_122_span_4_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 200);
    \u0275\u0275text(1, " \u26A0\uFE0F Anulaci\xF3n err\xF3nea reportada ");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const fa_r26 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275property("title", "Reportado por " + (fa_r26.usuarioSolicitanteReversion || "Operador") + (fa_r26.motivoSolicitudReversion ? ": " + fa_r26.motivoSolicitudReversion : ""));
  }
}
function GestionContableComponent_div_26_tr_122_Template(rf, ctx) {
  if (rf & 1) {
    const _r25 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "tr", 194);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_tr_122_Template_tr_click_0_listener() {
      const fa_r26 = \u0275\u0275restoreView(_r25).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.abrirModalDetalleAnulacion(fa_r26));
    });
    \u0275\u0275elementStart(1, "td", 195)(2, "div");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275template(4, GestionContableComponent_div_26_tr_122_span_4_Template, 2, 1, "span", 196);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "td");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "td", 48);
    \u0275\u0275text(8);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "td", 197);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "td", 51)(12, "span", 198);
    \u0275\u0275text(13);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(14, "td", 51)(15, "button", 199);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_tr_122_Template_button_click_15_listener($event) {
      const fa_r26 = \u0275\u0275restoreView(_r25).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      ctx_r1.cambiarAnulacion(fa_r26.idCabecera, false);
      return \u0275\u0275resetView($event.stopPropagation());
    });
    \u0275\u0275text(16, " \u2713 Reactivar ");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const fa_r26 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(fa_r26));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", fa_r26.tieneSolicitudReversion);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(fa_r26.fecha));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(fa_r26.cobertura);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(fa_r26.importe));
    \u0275\u0275advance(2);
    \u0275\u0275classProp("badge-vacio", !fa_r26.comprobanteAnulador);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", fa_r26.comprobanteAnulador || "\u2014", " ");
  }
}
function GestionContableComponent_div_26_div_123_Template(rf, ctx) {
  if (rf & 1) {
    const _r27 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 54)(1, "span", 55);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 56)(4, "button", 57);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_div_123_Template_button_click_4_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cargarFacturasAnuladas(ctx_r1.paginaActualAnuladas - 1));
    });
    \u0275\u0275text(5, " \u25C0 Anterior ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "button", 57);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_div_123_Template_button_click_6_listener() {
      \u0275\u0275restoreView(_r27);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cargarFacturasAnuladas(ctx_r1.paginaActualAnuladas + 1));
    });
    \u0275\u0275text(7, " Siguiente \u25B6 ");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2(" P\xE1gina ", ctx_r1.facturasAnuladasPage.number + 1, " de ", ctx_r1.facturasAnuladasPage.totalPages, " ");
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.facturasAnuladasPage.first);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.facturasAnuladasPage.last);
  }
}
function GestionContableComponent_div_26_Template(rf, ctx) {
  if (rf & 1) {
    const _r20 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 19)(1, "div", 20)(2, "div", 21)(3, "h3");
    \u0275\u0275text(4, "Gesti\xF3n Manual de Documentos Anulados");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "p", 22);
    \u0275\u0275text(6, " Marque documentos como anulados para excluirlos de los totales, KPIs y balances del Tablero de Control, o revierta marcas previas. ");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "div", 136)(8, "button", 137);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_Template_button_click_8_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.abrirModalAnulacion());
    });
    \u0275\u0275text(9, " Anular Documento ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "button", 23);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_Template_button_click_10_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.exportarAExcel());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(11, "svg", 24);
    \u0275\u0275element(12, "path", 25)(13, "polyline", 26)(14, "line", 27);
    \u0275\u0275elementEnd();
    \u0275\u0275text(15, " Exportar a Excel ");
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(16, "div", 28)(17, "h4");
    \u0275\u0275text(18, "Buscar Documento para Modificar Estado");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "div", 73)(20, "div", 74)(21, "label", 138);
    \u0275\u0275text(22, "Tipo:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "select", 139);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_26_Template_select_ngModelChange_23_listener($event) {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaAnulTipo, $event) || (ctx_r1.busquedaAnulTipo = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(24, "option", 76);
    \u0275\u0275text(25, "FC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "option", 77);
    \u0275\u0275text(27, "FAC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "option", 78);
    \u0275\u0275text(29, "FCE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(30, "option", 79);
    \u0275\u0275text(31, "FCA");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(32, "option", 140);
    \u0275\u0275text(33, "NCE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(34, "option", 141);
    \u0275\u0275text(35, "NC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(36, "option", 142);
    \u0275\u0275text(37, "NDE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(38, "option", 143);
    \u0275\u0275text(39, "ND");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(40, "div", 74)(41, "label", 144);
    \u0275\u0275text(42, "Letra:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(43, "select", 145);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_26_Template_select_ngModelChange_43_listener($event) {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaAnulLetra, $event) || (ctx_r1.busquedaAnulLetra = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(44, "option", 80);
    \u0275\u0275text(45, "A");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(46, "option", 81);
    \u0275\u0275text(47, "B");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(48, "div", 74)(49, "label", 146);
    \u0275\u0275text(50, "Pto. Venta:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(51, "input", 147);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_26_Template_input_ngModelChange_51_listener($event) {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaAnulPtoVta, $event) || (ctx_r1.busquedaAnulPtoVta = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(52, "div", 74)(53, "label", 148);
    \u0275\u0275text(54, "N\xFAmero:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(55, "input", 149);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_26_Template_input_ngModelChange_55_listener($event) {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.busquedaAnulNumero, $event) || (ctx_r1.busquedaAnulNumero = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function GestionContableComponent_div_26_Template_input_keyup_enter_55_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarFacturaAnulacion());
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(56, "div", 84)(57, "button", 32);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_Template_button_click_57_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarFacturaAnulacion());
    });
    \u0275\u0275text(58, " Buscar Documento ");
    \u0275\u0275elementEnd()()()();
    \u0275\u0275template(59, GestionContableComponent_div_26_div_59_Template, 32, 14, "div", 150);
    \u0275\u0275elementStart(60, "div", 151)(61, "h4");
    \u0275\u0275text(62, "Documentos con Anulaci\xF3n Manual Registrada");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(63, "div", 152)(64, "div", 111)(65, "select", 153);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_26_Template_select_ngModelChange_65_listener($event) {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroAnuladasTipo, $event) || (ctx_r1.filtroAnuladasTipo = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function GestionContableComponent_div_26_Template_select_change_65_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarFacturasAnuladasConFiltro());
    });
    \u0275\u0275elementStart(66, "option", 114);
    \u0275\u0275text(67, "Tipo: Todos los comprobantes");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(68, "optgroup", 154)(69, "option", 155);
    \u0275\u0275text(70, "Todas las Facturas (FC, FAC, FCE, FCA)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(71, "option", 156);
    \u0275\u0275text(72, "Todas las Notas de Cr\xE9dito (NC, NCE)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(73, "option", 157);
    \u0275\u0275text(74, "Todas las Notas de D\xE9bito (ND, NDE)");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(75, "optgroup", 158)(76, "option", 76);
    \u0275\u0275text(77, "FC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(78, "option", 77);
    \u0275\u0275text(79, "FAC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(80, "option", 78);
    \u0275\u0275text(81, "FCE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(82, "option", 79);
    \u0275\u0275text(83, "FCA");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(84, "option", 140);
    \u0275\u0275text(85, "NCE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(86, "option", 141);
    \u0275\u0275text(87, "NC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(88, "option", 142);
    \u0275\u0275text(89, "NDE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(90, "option", 143);
    \u0275\u0275text(91, "ND");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(92, "input", 159);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_26_Template_input_ngModelChange_92_listener($event) {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroAnuladasTexto, $event) || (ctx_r1.filtroAnuladasTexto = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function GestionContableComponent_div_26_Template_input_keyup_enter_92_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarFacturasAnuladasConFiltro());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(93, "button", 32);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_Template_button_click_93_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarFacturasAnuladasConFiltro());
    });
    \u0275\u0275text(94, " Filtrar ");
    \u0275\u0275elementEnd();
    \u0275\u0275template(95, GestionContableComponent_div_26_button_95_Template, 2, 0, "button", 33);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(96, "div", 34)(97, "table", 35)(98, "thead")(99, "tr")(100, "th", 160);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_Template_th_click_100_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("anuladas", "comprobante"));
    });
    \u0275\u0275text(101, " Comprobante ");
    \u0275\u0275elementStart(102, "span", 37);
    \u0275\u0275text(103);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(104, "th", 161);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_Template_th_click_104_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("anuladas", "fecha"));
    });
    \u0275\u0275text(105, " Fecha ");
    \u0275\u0275elementStart(106, "span", 37);
    \u0275\u0275text(107);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(108, "th", 162);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_Template_th_click_108_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("anuladas", "cobertura"));
    });
    \u0275\u0275text(109, " Cobertura ");
    \u0275\u0275elementStart(110, "span", 37);
    \u0275\u0275text(111);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(112, "th", 163);
    \u0275\u0275listener("click", function GestionContableComponent_div_26_Template_th_click_112_listener() {
      \u0275\u0275restoreView(_r20);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("anuladas", "importe"));
    });
    \u0275\u0275text(113, " Importe ");
    \u0275\u0275elementStart(114, "span", 37);
    \u0275\u0275text(115);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(116, "th", 51);
    \u0275\u0275text(117, "Doc. Anulador");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(118, "th", 51);
    \u0275\u0275text(119, "Acci\xF3n");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(120, "tbody");
    \u0275\u0275template(121, GestionContableComponent_div_26_tr_121_Template, 3, 0, "tr", 41)(122, GestionContableComponent_div_26_tr_122_Template, 17, 8, "tr", 164);
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(123, GestionContableComponent_div_26_div_123_Template, 8, 4, "div", 43);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(8);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(13);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaAnulTipo);
    \u0275\u0275advance(20);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaAnulLetra);
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaAnulPtoVta);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.busquedaAnulNumero);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.facturaAnulacionSeleccionada);
    \u0275\u0275advance(6);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroAnuladasTipo);
    \u0275\u0275advance(27);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroAnuladasTexto);
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.filtroAnuladasTipo || ctx_r1.filtroAnuladasTexto);
    \u0275\u0275advance(5);
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenAnuladas.columna === "comprobante");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenAnuladas.columna === "comprobante");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenAnuladas, "comprobante"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenAnuladas.columna === "fecha");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenAnuladas.columna === "fecha");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenAnuladas, "fecha"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenAnuladas.columna === "cobertura");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenAnuladas.columna === "cobertura");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenAnuladas, "cobertura"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenAnuladas.columna === "importe");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenAnuladas.columna === "importe");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenAnuladas, "importe"));
    \u0275\u0275advance(6);
    \u0275\u0275property("ngIf", !ctx_r1.facturasAnuladasPage || ctx_r1.facturasAnuladasPage.content.length === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngForOf", ctx_r1.facturasAnuladasPage == null ? null : ctx_r1.facturasAnuladasPage.content);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.facturasAnuladasPage && ctx_r1.facturasAnuladasPage.totalPages > 1);
  }
}
function GestionContableComponent_div_27_div_55_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 220);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u26A0\uFE0F ", ctx_r1.errorModalDoc, " ");
  }
}
function GestionContableComponent_div_27_div_56_span_15_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 228)(1, "strong");
    \u0275\u0275text(2, "Grupo:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(" #", ctx_r1.docAAnularModal.asociadogrupo);
  }
}
function GestionContableComponent_div_27_div_56_span_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 229);
    \u0275\u0275text(1, "Sin asociadogrupo asignado");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_27_div_56_span_17_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 230);
    \u0275\u0275text(1, "\u2713 Documento identificado para anulaci\xF3n");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_27_div_56_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 221)(1, "div", 222)(2, "span", 223);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 224);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 225)(7, "span")(8, "strong");
    \u0275\u0275text(9, "Cobertura:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "span")(12, "strong");
    \u0275\u0275text(13, "Fecha:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(14);
    \u0275\u0275elementEnd();
    \u0275\u0275template(15, GestionContableComponent_div_27_div_56_span_15_Template, 4, 1, "span", 213)(16, GestionContableComponent_div_27_div_56_span_16_Template, 2, 0, "span", 226)(17, GestionContableComponent_div_27_div_56_span_17_Template, 2, 0, "span", 227);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(ctx_r1.docAAnularModal));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(ctx_r1.docAAnularModal.importe));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1(" ", ctx_r1.docAAnularModal.cobertura);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1(" ", ctx_r1.formatearFechaSimple(ctx_r1.docAAnularModal.fecha));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal.asociadogrupo);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.docAAnularModal.asociadogrupo);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal.asociadogrupo);
  }
}
function GestionContableComponent_div_27_div_57_div_8_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 190)(1, "strong");
    \u0275\u0275text(2, "Motivo indicado:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(' "', ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.motivoSolicitudAnulacion, '" ');
  }
}
function GestionContableComponent_div_27_div_57_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 231)(1, "span", 186);
    \u0275\u0275text(2, "\u26A0\uFE0F");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 187)(4, "div", 188);
    \u0275\u0275text(5, "Solicitud de anulaci\xF3n recibida de ");
    \u0275\u0275elementStart(6, "strong");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(8, GestionContableComponent_div_27_div_57_div_8_Template, 4, 1, "div", 189);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(7);
    \u0275\u0275textInterpolate((ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.usuarioSolicitante) || "Operador");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.motivoSolicitudAnulacion);
  }
}
function GestionContableComponent_div_27_span_63_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 228);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("Grupo #", ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.asociadogrupo);
  }
}
function GestionContableComponent_div_27_div_64_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 232);
    \u0275\u0275text(1, " Primero busc\xE1 e identific\xE1 el ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3, "Documento a Anular");
    \u0275\u0275elementEnd();
    \u0275\u0275text(4, " en el Paso 1 para listar los comprobantes disponibles dentro de su grupo. ");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_27_ng_container_65_div_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 220);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u26A0\uFE0F ", ctx_r1.errorCandidatosAnulador, " ");
  }
}
function GestionContableComponent_div_27_ng_container_65_div_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 232);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" Buscando comprobantes disponibles en el grupo #", ctx_r1.docAAnularModal.asociadogrupo, "... ");
  }
}
function GestionContableComponent_div_27_ng_container_65_ng_container_3_div_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 232);
    \u0275\u0275text(1, " No existen otros comprobantes elegibles (no anulados y excluyendo recibos/OP) dentro del grupo ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275text(4, ". ");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(4);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("#", ctx_r1.docAAnularModal.asociadogrupo);
  }
}
function GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_5_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 232);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(5);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(' Ning\xFAn comprobante del grupo coincide con "', ctx_r1.filtroCandidatoAnulador, '". ');
  }
}
function GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_6_button_1_span_7_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const cand_r31 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("\xB7 ", cand_r31.cobertura);
  }
}
function GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_6_button_1_Template(rf, ctx) {
  if (rf & 1) {
    const _r30 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 239);
    \u0275\u0275listener("click", function GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_6_button_1_Template_button_click_0_listener() {
      const cand_r31 = \u0275\u0275restoreView(_r30).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(6);
      return \u0275\u0275resetView(ctx_r1.seleccionarCandidatoAnulador(cand_r31));
    });
    \u0275\u0275elementStart(1, "div", 240)(2, "span", 241);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 242)(5, "span");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275template(7, GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_6_button_1_span_7_Template, 2, 1, "span", 41);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "div", 243)(9, "span", 244);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "span", 245);
    \u0275\u0275text(12);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const cand_r31 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(6);
    \u0275\u0275classProp("selected", (ctx_r1.docAnuladorModal == null ? null : ctx_r1.docAnuladorModal.idCabecera) === cand_r31.idCabecera);
    \u0275\u0275property("disabled", ctx_r1.modalGuardando);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(cand_r31));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(cand_r31.fecha));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", cand_r31.cobertura);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(cand_r31.importe));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" ", (ctx_r1.docAnuladorModal == null ? null : ctx_r1.docAnuladorModal.idCabecera) === cand_r31.idCabecera ? "\u2713 Seleccionado" : "Seleccionar", " ");
  }
}
function GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_6_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 237);
    \u0275\u0275template(1, GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_6_button_1_Template, 13, 8, "button", 238);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(5);
    \u0275\u0275advance();
    \u0275\u0275property("ngForOf", ctx_r1.candidatosAnuladorFiltrados);
  }
}
function GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_Template(rf, ctx) {
  if (rf & 1) {
    const _r29 = \u0275\u0275getCurrentView();
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275elementStart(1, "div", 233)(2, "input", 234);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_Template_input_ngModelChange_2_listener($event) {
      \u0275\u0275restoreView(_r29);
      const ctx_r1 = \u0275\u0275nextContext(4);
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroCandidatoAnulador, $event) || (ctx_r1.filtroCandidatoAnulador = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 235);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(5, GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_5_Template, 2, 1, "div", 214)(6, GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_div_6_Template, 2, 1, "div", 236);
    \u0275\u0275elementContainerEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(4);
    \u0275\u0275advance(2);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroCandidatoAnulador);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2(" ", ctx_r1.candidatosAnuladorFiltrados.length, " de ", ctx_r1.candidatosAnulador.length, " disponibles ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.candidatosAnuladorFiltrados.length === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.candidatosAnuladorFiltrados.length > 0);
  }
}
function GestionContableComponent_div_27_ng_container_65_ng_container_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275template(1, GestionContableComponent_div_27_ng_container_65_ng_container_3_div_1_Template, 5, 1, "div", 214)(2, GestionContableComponent_div_27_ng_container_65_ng_container_3_ng_container_2_Template, 7, 5, "ng-container", 41);
    \u0275\u0275elementContainerEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.candidatosAnulador.length === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.candidatosAnulador.length > 0);
  }
}
function GestionContableComponent_div_27_ng_container_65_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275template(1, GestionContableComponent_div_27_ng_container_65_div_1_Template, 2, 1, "div", 209)(2, GestionContableComponent_div_27_ng_container_65_div_2_Template, 2, 1, "div", 214)(3, GestionContableComponent_div_27_ng_container_65_ng_container_3_Template, 3, 2, "ng-container", 41);
    \u0275\u0275elementContainerEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.errorCandidatosAnulador);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.cargandoCandidatosAnulador);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargandoCandidatosAnulador && !ctx_r1.errorCandidatosAnulador);
  }
}
function GestionContableComponent_div_27_div_66_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 220);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" \u26A0\uFE0F ", ctx_r1.errorModalAnulador, " ");
  }
}
function GestionContableComponent_div_27_div_67_span_15_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 228)(1, "strong");
    \u0275\u0275text(2, "Grupo:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(" #", ctx_r1.docAnuladorModal.asociadogrupo);
  }
}
function GestionContableComponent_div_27_div_67_span_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 229);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" \u26A0\uFE0F Grupo origen #", ctx_r1.docAnuladorModal.asociadogrupo, " (se unificar\xE1 a #", ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.asociadogrupo, ") ");
  }
}
function GestionContableComponent_div_27_div_67_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 246)(1, "div", 222)(2, "span", 241);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 224);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 225)(7, "span")(8, "strong");
    \u0275\u0275text(9, "Cobertura:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "span")(12, "strong");
    \u0275\u0275text(13, "Fecha:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(14);
    \u0275\u0275elementEnd();
    \u0275\u0275template(15, GestionContableComponent_div_27_div_67_span_15_Template, 4, 1, "span", 213)(16, GestionContableComponent_div_27_div_67_span_16_Template, 2, 2, "span", 226);
    \u0275\u0275elementStart(17, "span", 230);
    \u0275\u0275text(18, "\u2713 Comprobante anulador verificado");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(ctx_r1.docAnuladorModal));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(ctx_r1.docAnuladorModal.importe));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1(" ", ctx_r1.docAnuladorModal.cobertura);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1(" ", ctx_r1.formatearFechaSimple(ctx_r1.docAnuladorModal.fecha));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAnuladorModal.asociadogrupo && ctx_r1.docAnuladorModal.asociadogrupo === (ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.asociadogrupo));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAnuladorModal.asociadogrupo && ctx_r1.docAnuladorModal.asociadogrupo !== (ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.asociadogrupo));
  }
}
function GestionContableComponent_div_27_div_68_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 247)(1, "div", 248)(2, "span", 249);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 250);
    \u0275\u0275text(5, "\u2794 queda anulado por \u2794");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "span", 251);
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "p", 252);
    \u0275\u0275text(9, " Al confirmar, ambos comprobantes ser\xE1n excluidos de las estad\xEDsticas y paneles contables. ");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(ctx_r1.docAAnularModal));
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(ctx_r1.docAnuladorModal));
  }
}
function GestionContableComponent_div_27_button_71_Template(rf, ctx) {
  if (rf & 1) {
    const _r32 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 253);
    \u0275\u0275listener("click", function GestionContableComponent_div_27_button_71_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r32);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.abrirModalRechazoSolicitud());
    });
    \u0275\u0275text(1, " \u{1F6AB} Rechazar solicitud ");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("disabled", ctx_r1.modalGuardando || ctx_r1.rechazandoSolicitud);
  }
}
function GestionContableComponent_div_27_Template(rf, ctx) {
  if (rf & 1) {
    const _r28 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 58)(1, "div", 201)(2, "div", 60)(3, "h4");
    \u0275\u0275text(4, "Anular Documento");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 202);
    \u0275\u0275listener("click", function GestionContableComponent_div_27_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalAnulacion());
    });
    \u0275\u0275text(6, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "div", 66)(8, "p", 203);
    \u0275\u0275text(9, " Para registrar la anulaci\xF3n de un documento, debe indicar obligatoriamente el comprobante anulador (ej: Nota de Cr\xE9dito o D\xE9bito). Ambos quedar\xE1n excluidos de los totales contables del Tablero de Control. ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "div", 204)(11, "h5", 205)(12, "span", 206);
    \u0275\u0275text(13, "1");
    \u0275\u0275elementEnd();
    \u0275\u0275text(14, " Documento a Anular ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "div", 207)(16, "div", 74)(17, "label");
    \u0275\u0275text(18, "Tipo:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "select", 75);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_27_Template_select_ngModelChange_19_listener($event) {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.modalAnulTipo, $event) || (ctx_r1.modalAnulTipo = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(20, "option", 76);
    \u0275\u0275text(21, "FC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(22, "option", 77);
    \u0275\u0275text(23, "FAC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(24, "option", 78);
    \u0275\u0275text(25, "FCE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "option", 79);
    \u0275\u0275text(27, "FCA");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "option", 140);
    \u0275\u0275text(29, "NCE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(30, "option", 141);
    \u0275\u0275text(31, "NC");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(32, "option", 142);
    \u0275\u0275text(33, "NDE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(34, "option", 143);
    \u0275\u0275text(35, "ND");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(36, "div", 74)(37, "label");
    \u0275\u0275text(38, "Letra:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(39, "select", 75);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_27_Template_select_ngModelChange_39_listener($event) {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.modalAnulLetra, $event) || (ctx_r1.modalAnulLetra = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(40, "option", 80);
    \u0275\u0275text(41, "A");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(42, "option", 81);
    \u0275\u0275text(43, "B");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(44, "div", 74)(45, "label");
    \u0275\u0275text(46, "Pto. Venta:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(47, "input", 82);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_27_Template_input_ngModelChange_47_listener($event) {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.modalAnulPtoVta, $event) || (ctx_r1.modalAnulPtoVta = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(48, "div", 74)(49, "label");
    \u0275\u0275text(50, "N\xFAmero:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(51, "input", 83);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_27_Template_input_ngModelChange_51_listener($event) {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.modalAnulNumero, $event) || (ctx_r1.modalAnulNumero = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function GestionContableComponent_div_27_Template_input_keyup_enter_51_listener() {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarDocAAnularModal());
    });
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(52, "div", 84)(53, "button", 208);
    \u0275\u0275listener("click", function GestionContableComponent_div_27_Template_button_click_53_listener() {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarDocAAnularModal());
    });
    \u0275\u0275text(54);
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(55, GestionContableComponent_div_27_div_55_Template, 2, 1, "div", 209)(56, GestionContableComponent_div_27_div_56_Template, 18, 7, "div", 210)(57, GestionContableComponent_div_27_div_57_Template, 9, 2, "div", 211);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(58, "div", 212)(59, "h5", 205)(60, "span", 206);
    \u0275\u0275text(61, "2");
    \u0275\u0275elementEnd();
    \u0275\u0275text(62, " Documento Anulador (Obligatorio) ");
    \u0275\u0275template(63, GestionContableComponent_div_27_span_63_Template, 2, 1, "span", 213);
    \u0275\u0275elementEnd();
    \u0275\u0275template(64, GestionContableComponent_div_27_div_64_Template, 5, 0, "div", 214)(65, GestionContableComponent_div_27_ng_container_65_Template, 4, 3, "ng-container", 41)(66, GestionContableComponent_div_27_div_66_Template, 2, 1, "div", 209)(67, GestionContableComponent_div_27_div_67_Template, 19, 6, "div", 215);
    \u0275\u0275elementEnd();
    \u0275\u0275template(68, GestionContableComponent_div_27_div_68_Template, 10, 2, "div", 216);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(69, "div", 217)(70, "div");
    \u0275\u0275template(71, GestionContableComponent_div_27_button_71_Template, 2, 1, "button", 218);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(72, "div", 219)(73, "button", 64);
    \u0275\u0275listener("click", function GestionContableComponent_div_27_Template_button_click_73_listener() {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalAnulacion());
    });
    \u0275\u0275text(74, " Cancelar ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(75, "button", 191);
    \u0275\u0275listener("click", function GestionContableComponent_div_27_Template_button_click_75_listener() {
      \u0275\u0275restoreView(_r28);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.confirmarAnulacionModal());
    });
    \u0275\u0275text(76);
    \u0275\u0275elementEnd()()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(5);
    \u0275\u0275property("disabled", ctx_r1.modalGuardando);
    \u0275\u0275advance(14);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.modalAnulTipo);
    \u0275\u0275advance(20);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.modalAnulLetra);
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.modalAnulPtoVta);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.modalAnulNumero);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.buscandoModalDoc || ctx_r1.modalGuardando);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.buscandoModalDoc ? "Buscando..." : "Buscar", " ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.errorModalDoc);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.tieneSolicitudAnulacion);
    \u0275\u0275advance(6);
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.asociadogrupo);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.docAAnularModal);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.errorModalAnulador);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAnuladorModal);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal && ctx_r1.docAnuladorModal);
    \u0275\u0275advance(3);
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal == null ? null : ctx_r1.docAAnularModal.tieneSolicitudAnulacion);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.modalGuardando || ctx_r1.rechazandoSolicitud);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.modalGuardando || ctx_r1.rechazandoSolicitud || !ctx_r1.docAAnularModal || !ctx_r1.docAnuladorModal);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.modalGuardando ? "Procesando anulaci\xF3n..." : "\u274C Confirmar Anulaci\xF3n", " ");
  }
}
function GestionContableComponent_div_28_div_1_div_7_div_8_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 190)(1, "strong");
    \u0275\u0275text(2, "Motivo indicado:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const det_r35 = \u0275\u0275nextContext(2).ngIf;
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(' "', det_r35.motivoSolicitudReversion, '" ');
  }
}
function GestionContableComponent_div_28_div_1_div_7_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 268)(1, "span", 186);
    \u0275\u0275text(2, "\u26A0\uFE0F");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 187)(4, "div", 188);
    \u0275\u0275text(5, ' Solicitud de reversi\xF3n ("Anulaci\xF3n err\xF3nea") enviada por ');
    \u0275\u0275elementStart(6, "strong");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275template(8, GestionContableComponent_div_28_div_1_div_7_div_8_Template, 4, 1, "div", 189);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const det_r35 = \u0275\u0275nextContext().ngIf;
    \u0275\u0275advance(7);
    \u0275\u0275textInterpolate(det_r35.usuarioSolicitanteReversion || "Operador");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", det_r35.motivoSolicitudReversion);
  }
}
function GestionContableComponent_div_28_div_1_small_33_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "small", 68);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const det_r35 = \u0275\u0275nextContext().ngIf;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("(", det_r35.codigoCobertura, ")");
  }
}
function GestionContableComponent_div_28_div_1_div_54_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 232);
    \u0275\u0275text(1, " Este documento no registra un comprobante anulador de contrapartida asociado. ");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_28_div_1_div_55_span_4_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 224);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const det_r35 = \u0275\u0275nextContext(2).ngIf;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.formatearMoneda(det_r35.importeAnulador), " ");
  }
}
function GestionContableComponent_div_28_div_1_div_55_small_11_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "small", 68);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const det_r35 = \u0275\u0275nextContext(2).ngIf;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("(", det_r35.codigoCoberturaAnulador, ")");
  }
}
function GestionContableComponent_div_28_div_1_div_55_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 246)(1, "div", 222)(2, "span", 241);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275template(4, GestionContableComponent_div_28_div_1_div_55_span_4_Template, 2, 1, "span", 269);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "div", 259)(6, "div", 260)(7, "span", 261);
    \u0275\u0275text(8, "Cobertura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "span", 262);
    \u0275\u0275text(10);
    \u0275\u0275template(11, GestionContableComponent_div_28_div_1_div_55_small_11_Template, 2, 1, "small", 263);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(12, "div", 260)(13, "span", 261);
    \u0275\u0275text(14, "Tipo de Registro");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "span", 262);
    \u0275\u0275text(16);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(17, "div", 260)(18, "span", 261);
    \u0275\u0275text(19, "Fecha de Emisi\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(20, "span", 262);
    \u0275\u0275text(21);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(22, "div", 260)(23, "span", 261);
    \u0275\u0275text(24, "Per\xEDodo Contable");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(25, "span", 262);
    \u0275\u0275text(26);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const det_r35 = \u0275\u0275nextContext().ngIf;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(" ", det_r35.comprobanteAnulador || (det_r35.tipoAnulador ? det_r35.tipoAnulador + " " + (det_r35.letraAnulador || "") + " " + det_r35.ptovtaAnulador + "-" + det_r35.numeroAnulador : "ID #" + det_r35.idCabeceraAnulador), " ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", det_r35.importeAnulador != null);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate1(" ", det_r35.coberturaAnulador || det_r35.cobertura || "\u2014", " ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", det_r35.codigoCoberturaAnulador);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(det_r35.tipoRegistroAnulador || det_r35.tipoRegistro || "No especificado");
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(det_r35.fechaAnulador || null));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(det_r35.periodoAnulador || null));
  }
}
function GestionContableComponent_div_28_div_1_button_60_Template(rf, ctx) {
  if (rf & 1) {
    const _r36 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 253);
    \u0275\u0275listener("click", function GestionContableComponent_div_28_div_1_button_60_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r36);
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.abrirModalRechazoReversion());
    });
    \u0275\u0275text(1, " \u{1F6AB} Rechazar solicitud ");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275property("disabled", ctx_r1.cargando || ctx_r1.rechazandoSolicitudReversion);
  }
}
function GestionContableComponent_div_28_div_1_Template(rf, ctx) {
  if (rf & 1) {
    const _r34 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 256);
    \u0275\u0275listener("click", function GestionContableComponent_div_28_div_1_Template_div_click_0_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(1, "div", 60)(2, "h4");
    \u0275\u0275text(3, "Detalle de Documento Anulado y su Anulador");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "button", 61);
    \u0275\u0275listener("click", function GestionContableComponent_div_28_div_1_Template_button_click_4_listener() {
      \u0275\u0275restoreView(_r34);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cerrarModalDetalleAnulacion());
    });
    \u0275\u0275text(5, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 66);
    \u0275\u0275template(7, GestionContableComponent_div_28_div_1_div_7_Template, 9, 2, "div", 257);
    \u0275\u0275elementStart(8, "div", 258)(9, "div", 248)(10, "span", 249);
    \u0275\u0275text(11);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "span", 250);
    \u0275\u0275text(13, "\u2794 anulado con \u2794");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "span", 251);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(16, "div", 204)(17, "h5", 205)(18, "span", 206);
    \u0275\u0275text(19, "1");
    \u0275\u0275elementEnd();
    \u0275\u0275text(20, " Documento Anulado ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "div", 221)(22, "div", 222)(23, "span", 223);
    \u0275\u0275text(24);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(25, "span", 224);
    \u0275\u0275text(26);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(27, "div", 259)(28, "div", 260)(29, "span", 261);
    \u0275\u0275text(30, "Cobertura");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(31, "span", 262);
    \u0275\u0275text(32);
    \u0275\u0275template(33, GestionContableComponent_div_28_div_1_small_33_Template, 2, 1, "small", 263);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(34, "div", 260)(35, "span", 261);
    \u0275\u0275text(36, "Tipo de Registro");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(37, "span", 262);
    \u0275\u0275text(38);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(39, "div", 260)(40, "span", 261);
    \u0275\u0275text(41, "Fecha de Emisi\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(42, "span", 262);
    \u0275\u0275text(43);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(44, "div", 260)(45, "span", 261);
    \u0275\u0275text(46, "Per\xEDodo Contable");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(47, "span", 262);
    \u0275\u0275text(48);
    \u0275\u0275elementEnd()()()()();
    \u0275\u0275elementStart(49, "div", 212)(50, "h5", 205)(51, "span", 206);
    \u0275\u0275text(52, "2");
    \u0275\u0275elementEnd();
    \u0275\u0275text(53, " Documento Anulador (Contrapartida) ");
    \u0275\u0275elementEnd();
    \u0275\u0275template(54, GestionContableComponent_div_28_div_1_div_54_Template, 2, 0, "div", 214)(55, GestionContableComponent_div_28_div_1_div_55_Template, 27, 7, "div", 215);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(56, "div", 264)(57, "div", 265)(58, "button", 266);
    \u0275\u0275listener("click", function GestionContableComponent_div_28_div_1_Template_button_click_58_listener() {
      \u0275\u0275restoreView(_r34);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.reactivarDesdeModalDetalle());
    });
    \u0275\u0275text(59);
    \u0275\u0275elementEnd();
    \u0275\u0275template(60, GestionContableComponent_div_28_div_1_button_60_Template, 2, 1, "button", 218);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(61, "button", 267);
    \u0275\u0275listener("click", function GestionContableComponent_div_28_div_1_Template_button_click_61_listener() {
      \u0275\u0275restoreView(_r34);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cerrarModalDetalleAnulacion());
    });
    \u0275\u0275text(62, " Cerrar ");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const det_r35 = ctx.ngIf;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(7);
    \u0275\u0275property("ngIf", det_r35.tieneSolicitudReversion);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(det_r35));
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1(" ", det_r35.comprobanteAnulador || "Sin comprobante anulador vinculado", " ");
    \u0275\u0275advance(9);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(det_r35));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(det_r35.importe));
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate1(" ", det_r35.cobertura || "\u2014", " ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", det_r35.codigoCobertura);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(det_r35.tipoRegistro || "No especificado");
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(det_r35.fecha));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaSimple(det_r35.periodo));
    \u0275\u0275advance(6);
    \u0275\u0275property("ngIf", !det_r35.idCabeceraAnulador && !det_r35.comprobanteAnulador);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", det_r35.idCabeceraAnulador || det_r35.comprobanteAnulador);
    \u0275\u0275advance(3);
    \u0275\u0275property("disabled", ctx_r1.cargando || ctx_r1.rechazandoSolicitudReversion);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", det_r35.tieneSolicitudReversion ? "\u2713 Confirmar Reversi\xF3n (Reactivar Documento)" : "\u2713 Revertir Anulaci\xF3n (Reactivar Documento)", " ");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", det_r35.tieneSolicitudReversion);
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.cargando || ctx_r1.rechazandoSolicitudReversion);
  }
}
function GestionContableComponent_div_28_Template(rf, ctx) {
  if (rf & 1) {
    const _r33 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 254);
    \u0275\u0275listener("click", function GestionContableComponent_div_28_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r33);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalDetalleAnulacion());
    });
    \u0275\u0275template(1, GestionContableComponent_div_28_div_1_Template, 63, 16, "div", 255);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.detalleAnulacionSeleccionada);
  }
}
function GestionContableComponent_div_29_button_18_Template(rf, ctx) {
  if (rf & 1) {
    const _r38 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 44);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_button_18_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r38);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.limpiarFiltroHistorial());
    });
    \u0275\u0275text(1, " Limpiar ");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_29_tr_48_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 279);
    \u0275\u0275text(2, "Cargando registros de historial...");
    \u0275\u0275elementEnd()();
  }
}
function GestionContableComponent_div_29_tr_49_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 193);
    \u0275\u0275text(2, "No se registran cambios en el historial.");
    \u0275\u0275elementEnd()();
  }
}
function GestionContableComponent_div_29_tr_50_del_9_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "del");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const h_r39 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(h_r39.valorAnterior);
  }
}
function GestionContableComponent_div_29_tr_50_span_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1, "\u2014");
    \u0275\u0275elementEnd();
  }
}
function GestionContableComponent_div_29_tr_50_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td", 48);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "td")(4, "span", 280);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "td", 281);
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "td", 68);
    \u0275\u0275template(9, GestionContableComponent_div_29_tr_50_del_9_Template, 2, 1, "del", 41)(10, GestionContableComponent_div_29_tr_50_span_10_Template, 2, 0, "span", 41);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "td", 282);
    \u0275\u0275text(12);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "td")(14, "span", 283);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const h_r39 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.formatearFechaHora(h_r39.fechaHora));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(h_r39.tipoOperacionDescripcion || h_r39.tipoOperacionCodigo);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(h_r39.referencia);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", h_r39.valorAnterior);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !h_r39.valorAnterior);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(h_r39.valorNuevo);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(h_r39.usuario);
  }
}
function GestionContableComponent_div_29_div_51_Template(rf, ctx) {
  if (rf & 1) {
    const _r40 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 54)(1, "span", 55);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 56)(4, "button", 57);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_div_51_Template_button_click_4_listener() {
      \u0275\u0275restoreView(_r40);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cargarHistorial(ctx_r1.paginaActualHistorial - 1));
    });
    \u0275\u0275text(5, " \u25C0 Anterior ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "button", 57);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_div_51_Template_button_click_6_listener() {
      \u0275\u0275restoreView(_r40);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.cargarHistorial(ctx_r1.paginaActualHistorial + 1));
    });
    \u0275\u0275text(7, " Siguiente \u25B6 ");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate3(" P\xE1gina ", ctx_r1.historialPage.number + 1, " de ", ctx_r1.historialPage.totalPages, " (", ctx_r1.historialPage.totalElements, " eventos) ");
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.historialPage.first || ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.historialPage.last || ctx_r1.cargando);
  }
}
function GestionContableComponent_div_29_Template(rf, ctx) {
  if (rf & 1) {
    const _r37 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 19)(1, "div", 20)(2, "div", 21)(3, "h3");
    \u0275\u0275text(4, "Historial y Auditor\xEDa de Ajustes Contables");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "p", 22);
    \u0275\u0275text(6, " Registro inmutable de todas las operaciones realizadas por los operadores en el m\xF3dulo contable. ");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "button", 23);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_Template_button_click_7_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.exportarAExcel());
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(8, "svg", 24);
    \u0275\u0275element(9, "path", 25)(10, "polyline", 26)(11, "line", 27);
    \u0275\u0275elementEnd();
    \u0275\u0275text(12, " Exportar a Excel ");
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(13, "div", 270)(14, "div", 271)(15, "input", 272);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_29_Template_input_ngModelChange_15_listener($event) {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.filtroHistorialRef, $event) || (ctx_r1.filtroHistorialRef = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("keyup.enter", function GestionContableComponent_div_29_Template_input_keyup_enter_15_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarHistorialConFiltro());
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "button", 32);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_Template_button_click_16_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.buscarHistorialConFiltro());
    });
    \u0275\u0275text(17, " Filtrar ");
    \u0275\u0275elementEnd();
    \u0275\u0275template(18, GestionContableComponent_div_29_button_18_Template, 2, 0, "button", 33);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(19, "div", 34)(20, "table", 35)(21, "thead")(22, "tr")(23, "th", 273);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_Template_th_click_23_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("historial", "fechaHora"));
    });
    \u0275\u0275text(24, " Fecha y Hora ");
    \u0275\u0275elementStart(25, "span", 37);
    \u0275\u0275text(26);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(27, "th", 274);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_Template_th_click_27_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("historial", "operacion"));
    });
    \u0275\u0275text(28, " Operaci\xF3n ");
    \u0275\u0275elementStart(29, "span", 37);
    \u0275\u0275text(30);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(31, "th", 275);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_Template_th_click_31_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("historial", "referencia"));
    });
    \u0275\u0275text(32, " Referencia ");
    \u0275\u0275elementStart(33, "span", 37);
    \u0275\u0275text(34);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(35, "th", 276);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_Template_th_click_35_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("historial", "valorAnterior"));
    });
    \u0275\u0275text(36, " Valor Anterior ");
    \u0275\u0275elementStart(37, "span", 37);
    \u0275\u0275text(38);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(39, "th", 277);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_Template_th_click_39_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("historial", "valorNuevo"));
    });
    \u0275\u0275text(40, " Valor Nuevo ");
    \u0275\u0275elementStart(41, "span", 37);
    \u0275\u0275text(42);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(43, "th", 278);
    \u0275\u0275listener("click", function GestionContableComponent_div_29_Template_th_click_43_listener() {
      \u0275\u0275restoreView(_r37);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.ordenarTabla("historial", "usuario"));
    });
    \u0275\u0275text(44, " Usuario ");
    \u0275\u0275elementStart(45, "span", 37);
    \u0275\u0275text(46);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(47, "tbody");
    \u0275\u0275template(48, GestionContableComponent_div_29_tr_48_Template, 3, 0, "tr", 41)(49, GestionContableComponent_div_29_tr_49_Template, 3, 0, "tr", 41)(50, GestionContableComponent_div_29_tr_50_Template, 16, 7, "tr", 42);
    \u0275\u0275elementEnd()()();
    \u0275\u0275template(51, GestionContableComponent_div_29_div_51_Template, 8, 5, "div", 43);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.filtroHistorialRef);
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.cargando);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.filtroHistorialRef);
    \u0275\u0275advance(5);
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenHistorial.columna === "fechaHora");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenHistorial.columna === "fechaHora");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenHistorial, "fechaHora"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenHistorial.columna === "operacion");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenHistorial.columna === "operacion");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenHistorial, "operacion"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenHistorial.columna === "referencia");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenHistorial.columna === "referencia");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenHistorial, "referencia"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenHistorial.columna === "valorAnterior");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenHistorial.columna === "valorAnterior");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenHistorial, "valorAnterior"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenHistorial.columna === "valorNuevo");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenHistorial.columna === "valorNuevo");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenHistorial, "valorNuevo"));
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r1.ordenHistorial.columna === "usuario");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.ordenHistorial.columna === "usuario");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.getIconoOrden(ctx_r1.ordenHistorial, "usuario"));
    \u0275\u0275advance(2);
    \u0275\u0275property("ngIf", ctx_r1.cargando && (!ctx_r1.historialPage || ctx_r1.historialPage.content.length === 0));
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", !ctx_r1.cargando && (ctx_r1.historialPage == null ? null : ctx_r1.historialPage.content == null ? null : ctx_r1.historialPage.content.length) === 0);
    \u0275\u0275advance();
    \u0275\u0275property("ngForOf", ctx_r1.historialPage == null ? null : ctx_r1.historialPage.content);
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.historialPage && ctx_r1.historialPage.totalPages > 1);
  }
}
function GestionContableComponent_div_30_Template(rf, ctx) {
  if (rf & 1) {
    const _r41 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 284);
    \u0275\u0275listener("click", function GestionContableComponent_div_30_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r41);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalExito());
    });
    \u0275\u0275elementStart(1, "div", 285);
    \u0275\u0275listener("click", function GestionContableComponent_div_30_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 286)(3, "button", 287);
    \u0275\u0275listener("click", function GestionContableComponent_div_30_Template_button_click_3_listener() {
      \u0275\u0275restoreView(_r41);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalExito());
    });
    \u0275\u0275text(4, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(5, "div", 288)(6, "div", 289)(7, "span", 290);
    \u0275\u0275text(8, "\u2713");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "h4", 291);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275element(11, "p", 292);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "div", 293)(13, "button", 294);
    \u0275\u0275listener("click", function GestionContableComponent_div_30_Template_button_click_13_listener() {
      \u0275\u0275restoreView(_r41);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalExito());
    });
    \u0275\u0275text(14, " Aceptar ");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(10);
    \u0275\u0275textInterpolate(ctx_r1.modalExitoTitulo);
    \u0275\u0275advance();
    \u0275\u0275property("innerHTML", ctx_r1.modalExitoMensaje, \u0275\u0275sanitizeHtml);
  }
}
function GestionContableComponent_div_31_div_10_span_11_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span")(1, "strong");
    \u0275\u0275text(2, "Motivo original:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(' "', ctx_r1.docAAnularModal.motivoSolicitudAnulacion, '"');
  }
}
function GestionContableComponent_div_31_div_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 299)(1, "div", 222)(2, "span", 223);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 224);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 225)(7, "span")(8, "strong");
    \u0275\u0275text(9, "Solicitado por:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275template(11, GestionContableComponent_div_31_div_10_span_11_Template, 4, 1, "span", 41);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(ctx_r1.docAAnularModal));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(ctx_r1.docAAnularModal.importe));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1(" ", ctx_r1.docAAnularModal.usuarioSolicitante || "Operador");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal.motivoSolicitudAnulacion);
  }
}
function GestionContableComponent_div_31_Template(rf, ctx) {
  if (rf & 1) {
    const _r42 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 254);
    \u0275\u0275listener("click", function GestionContableComponent_div_31_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r42);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRechazoSolicitud());
    });
    \u0275\u0275elementStart(1, "div", 295);
    \u0275\u0275listener("click", function GestionContableComponent_div_31_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 60)(3, "h4");
    \u0275\u0275text(4, "Rechazar Solicitud de Anulaci\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 202);
    \u0275\u0275listener("click", function GestionContableComponent_div_31_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r42);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRechazoSolicitud());
    });
    \u0275\u0275text(6, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "div", 66)(8, "p", 203);
    \u0275\u0275text(9, " \xBFEst\xE1 seguro de que desea rechazar la solicitud de anulaci\xF3n recibida para este comprobante? ");
    \u0275\u0275elementEnd();
    \u0275\u0275template(10, GestionContableComponent_div_31_div_10_Template, 12, 4, "div", 296);
    \u0275\u0275elementStart(11, "div", 74)(12, "label");
    \u0275\u0275text(13, "Motivo del rechazo (opcional):");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "textarea", 297);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_31_Template_textarea_ngModelChange_14_listener($event) {
      \u0275\u0275restoreView(_r42);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.motivoRechazoSolicitud, $event) || (ctx_r1.motivoRechazoSolicitud = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(15, "div", 63)(16, "button", 64);
    \u0275\u0275listener("click", function GestionContableComponent_div_31_Template_button_click_16_listener() {
      \u0275\u0275restoreView(_r42);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRechazoSolicitud());
    });
    \u0275\u0275text(17, " Cancelar ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "button", 298);
    \u0275\u0275listener("click", function GestionContableComponent_div_31_Template_button_click_18_listener() {
      \u0275\u0275restoreView(_r42);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.confirmarRechazarSolicitud());
    });
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(5);
    \u0275\u0275property("disabled", ctx_r1.rechazandoSolicitud);
    \u0275\u0275advance(5);
    \u0275\u0275property("ngIf", ctx_r1.docAAnularModal);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.motivoRechazoSolicitud);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.rechazandoSolicitud);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.rechazandoSolicitud);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.rechazandoSolicitud ? "Rechazando..." : "\u{1F6AB} Confirmar Rechazo", " ");
  }
}
function GestionContableComponent_div_32_div_10_span_11_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span")(1, "strong");
    \u0275\u0275text(2, "Motivo original:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(' "', ctx_r1.detalleAnulacionSeleccionada.motivoSolicitudReversion, '"');
  }
}
function GestionContableComponent_div_32_div_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 299)(1, "div", 222)(2, "span", 223);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 224);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 225)(7, "span")(8, "strong");
    \u0275\u0275text(9, "Reportado por:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275template(11, GestionContableComponent_div_32_div_10_span_11_Template, 4, 1, "span", 41);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.formatearComprobante(ctx_r1.detalleAnulacionSeleccionada));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.formatearMoneda(ctx_r1.detalleAnulacionSeleccionada.importe));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1(" ", ctx_r1.detalleAnulacionSeleccionada.usuarioSolicitanteReversion || "Operador");
    \u0275\u0275advance();
    \u0275\u0275property("ngIf", ctx_r1.detalleAnulacionSeleccionada.motivoSolicitudReversion);
  }
}
function GestionContableComponent_div_32_Template(rf, ctx) {
  if (rf & 1) {
    const _r43 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 254);
    \u0275\u0275listener("click", function GestionContableComponent_div_32_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r43);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRechazoReversion());
    });
    \u0275\u0275elementStart(1, "div", 295);
    \u0275\u0275listener("click", function GestionContableComponent_div_32_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "div", 60)(3, "h4");
    \u0275\u0275text(4, "Rechazar Solicitud de Anulaci\xF3n Err\xF3nea");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "button", 202);
    \u0275\u0275listener("click", function GestionContableComponent_div_32_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r43);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRechazoReversion());
    });
    \u0275\u0275text(6, "\u2715");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "div", 66)(8, "p", 203);
    \u0275\u0275text(9, " \xBFEst\xE1 seguro de que desea rechazar la solicitud de reversi\xF3n? El comprobante continuar\xE1 anulado y se notificar\xE1 al operador. ");
    \u0275\u0275elementEnd();
    \u0275\u0275template(10, GestionContableComponent_div_32_div_10_Template, 12, 4, "div", 296);
    \u0275\u0275elementStart(11, "div", 74)(12, "label");
    \u0275\u0275text(13, "Motivo del rechazo (opcional):");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "textarea", 300);
    \u0275\u0275twoWayListener("ngModelChange", function GestionContableComponent_div_32_Template_textarea_ngModelChange_14_listener($event) {
      \u0275\u0275restoreView(_r43);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.motivoRechazoReversion, $event) || (ctx_r1.motivoRechazoReversion = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(15, "div", 63)(16, "button", 64);
    \u0275\u0275listener("click", function GestionContableComponent_div_32_Template_button_click_16_listener() {
      \u0275\u0275restoreView(_r43);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.cerrarModalRechazoReversion());
    });
    \u0275\u0275text(17, " Cancelar ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "button", 298);
    \u0275\u0275listener("click", function GestionContableComponent_div_32_Template_button_click_18_listener() {
      \u0275\u0275restoreView(_r43);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.confirmarRechazarSolicitudReversion());
    });
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(5);
    \u0275\u0275property("disabled", ctx_r1.rechazandoSolicitudReversion);
    \u0275\u0275advance(5);
    \u0275\u0275property("ngIf", ctx_r1.detalleAnulacionSeleccionada);
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.motivoRechazoReversion);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.rechazandoSolicitudReversion);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.rechazandoSolicitudReversion);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.rechazandoSolicitudReversion ? "Rechazando..." : "\u{1F6AB} Confirmar Rechazo", " ");
  }
}
var GestionContableComponent = class _GestionContableComponent {
  contableService = inject(GestionContableService);
  excelExportService = inject(ExcelExportService);
  notificacionService = inject(NotificacionService);
  authService = inject(AuthService);
  cdr = inject(ChangeDetectorRef);
  route = inject(ActivatedRoute);
  router = inject(Router);
  subSolapaActiva = "coberturas";
  // Feedback / Mensajes
  mensajeExito = "";
  mensajeError = "";
  cargando = false;
  // Modal de Éxito para Operaciones Confirmadas
  modalExitoVisible = false;
  modalExitoTitulo = "\xA1Operaci\xF3n Exitosa!";
  modalExitoMensaje = "";
  // 1. Coberturas
  busquedaCobCodigo = "";
  coberturaSeleccionada = null;
  nuevoNombreMostrarCob = "";
  coberturasPage = null;
  paginaActualCoberturas = 0;
  tamanoPaginaCoberturas = 20;
  ordenCoberturas = { columna: "", direccion: "asc", paso: 0 };
  // Modal edición de cobertura
  modalCoberturaVisible = false;
  coberturaEnEdicion = null;
  nuevoNombreMostrarEdicion = "";
  // 2. Períodos de Facturas
  busquedaPerTipo = "FC";
  busquedaPerLetra = "A";
  busquedaPerPtoVta = 30;
  busquedaPerNumero = null;
  facturaPeriodoSeleccionada = null;
  nuevoPeriodoMes = "";
  // "YYYY-MM"
  nuevoPeriodoCorregido = "";
  // "YYYY-MM-DD" o "DD/MM/YYYY"
  // 3. Prestaciones a No Considerar
  filtroPrestacionCodigo = "";
  filtroPrestacionEstado = "";
  filtroPrestacionEstadoAmb = "";
  filtroPrestacionEstadoInt = "";
  prestacionesPage = null;
  paginaActualPrestaciones = 0;
  tamanoPaginaPrestaciones = 20;
  ordenPrestaciones = { columna: "", direccion: "asc", paso: 0 };
  // Modal edición de prestación
  modalPrestacionVisible = false;
  prestacionEnEdicion = null;
  nuevoEstadoPrestacion = "Considerar";
  nuevoEstadoAmbulatorio = "Considerar";
  nuevoEstadoInternado = "Considerar";
  // 4. Facturas Anuladas
  PUNTOS_VENTA_PERMITIDOS = [30, 31, 32, 36, 53];
  busquedaAnulTipo = "FC";
  busquedaAnulLetra = "A";
  busquedaAnulPtoVta = 30;
  busquedaAnulNumero = null;
  facturaAnulacionSeleccionada = null;
  // Modal Anulación con Documento Anulador
  modalAnulacionVisible = false;
  modalAnulTipo = "FC";
  modalAnulLetra = "A";
  modalAnulPtoVta = 30;
  modalAnulNumero = null;
  docAAnularModal = null;
  buscandoModalDoc = false;
  errorModalDoc = "";
  candidatosAnulador = [];
  filtroCandidatoAnulador = "";
  cargandoCandidatosAnulador = false;
  errorCandidatosAnulador = "";
  docAnuladorModal = null;
  errorModalAnulador = "";
  modalGuardando = false;
  modalRechazoVisible = false;
  motivoRechazoSolicitud = "";
  rechazandoSolicitud = false;
  facturasAnuladasPage = null;
  paginaActualAnuladas = 0;
  ordenAnuladas = { columna: "", direccion: "desc", paso: 0 };
  filtroAnuladasTipo = "";
  filtroAnuladasTexto = "";
  modalDetalleAnulacionVisible = false;
  detalleAnulacionSeleccionada = null;
  modalRechazoReversionVisible = false;
  motivoRechazoReversion = "";
  rechazandoSolicitudReversion = false;
  // 5. Historial de Ajustes
  filtroHistorialRef = "";
  historialPage = null;
  paginaActualHistorial = 0;
  ordenHistorial = { columna: "", direccion: "desc", paso: 0 };
  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      if (params["subSolapa"] === "anuladas") {
        this.seleccionarSubSolapa("anuladas");
        if (params["abrirModal"] === "true" && params["ptoVta"] && params["numero"]) {
          this.abrirModalAnulacion();
          this.modalAnulTipo = params["tipo"] || "FC";
          this.modalAnulLetra = params["letra"] || "A";
          this.modalAnulPtoVta = Number(params["ptoVta"]);
          this.modalAnulNumero = Number(params["numero"]);
          this.buscarDocAAnularModal();
          this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
        } else if (params["abrirModalDetalle"] === "true" && params["ptoVta"] && params["numero"]) {
          const tipo = params["tipo"] || "FC";
          const letra = params["letra"] || "A";
          const ptoVta = Number(params["ptoVta"]);
          const numero = Number(params["numero"]);
          this.cargarDetalleAnulacionDesdeNotificacion(tipo, letra, ptoVta, numero);
          this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
        }
      }
    });
    if (this.subSolapaActiva === "coberturas") {
      this.cargarCoberturas();
    } else if (this.subSolapaActiva === "prestaciones") {
      this.cargarPrestaciones();
    }
  }
  seleccionarSubSolapa(sub) {
    this.subSolapaActiva = sub;
    this.limpiarMensajes();
    if (sub === "coberturas" && !this.coberturasPage) {
      this.cargarCoberturas();
    } else if (sub === "prestaciones" && !this.prestacionesPage) {
      this.cargarPrestaciones();
    } else if (sub === "anuladas" && !this.facturasAnuladasPage) {
      this.cargarFacturasAnuladas();
    } else if (sub === "historial") {
      this.cargarHistorial();
    }
  }
  limpiarMensajes() {
    this.mensajeExito = "";
    this.mensajeError = "";
  }
  mostrarExito(msg) {
    this.mensajeExito = msg;
    this.mensajeError = "";
    setTimeout(() => {
      if (this.mensajeExito === msg) {
        this.mensajeExito = "";
        this.cdr.markForCheck();
      }
    }, 4500);
  }
  mostrarError(msg) {
    this.mensajeError = msg;
    this.mensajeExito = "";
  }
  mostrarModalExito(titulo, mensaje) {
    this.modalExitoTitulo = titulo;
    this.modalExitoMensaje = mensaje;
    this.modalExitoVisible = true;
    this.cdr.markForCheck();
  }
  cerrarModalExito() {
    this.modalExitoVisible = false;
    this.modalExitoMensaje = "";
    this.cdr.markForCheck();
  }
  manejarTecladoModalExito(event) {
    if (!this.modalExitoVisible)
      return;
    if (event.key === "Escape" || event.key === "Enter") {
      event.preventDefault();
      this.cerrarModalExito();
    }
  }
  // =========================================================================
  // 1. Mapeo de Nombres de Coberturas
  // =========================================================================
  cargarCoberturas(pagina = 0) {
    this.paginaActualCoberturas = pagina;
    this.cargando = true;
    this.contableService.listarCoberturas(this.busquedaCobCodigo, pagina, this.tamanoPaginaCoberturas, this.ordenCoberturas.columna || void 0, this.ordenCoberturas.columna ? this.ordenCoberturas.direccion : void 0).subscribe({
      next: (page) => {
        this.coberturasPage = page;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError("Error al cargar el listado de coberturas.");
        this.cdr.markForCheck();
      }
    });
  }
  buscarCoberturasConFiltro() {
    this.cargarCoberturas(0);
  }
  limpiarFiltroCoberturas() {
    this.busquedaCobCodigo = "";
    this.cargarCoberturas(0);
  }
  abrirModalEditarCobertura(cob) {
    this.coberturaEnEdicion = __spreadValues({}, cob);
    this.nuevoNombreMostrarEdicion = cob.nombreMostrar || cob.nombreOriginal || "";
    this.modalCoberturaVisible = true;
  }
  cerrarModalCobertura() {
    this.modalCoberturaVisible = false;
    this.coberturaEnEdicion = null;
    this.nuevoNombreMostrarEdicion = "";
  }
  guardarEdicionModalCobertura() {
    if (!this.coberturaEnEdicion)
      return;
    if (!this.nuevoNombreMostrarEdicion || !this.nuevoNombreMostrarEdicion.trim()) {
      this.mostrarError("El nombre a mostrar no puede quedar vac\xEDo.");
      return;
    }
    this.cargando = true;
    this.limpiarMensajes();
    const cod = this.coberturaEnEdicion.codigoCobertura;
    const nuevoNombre = this.nuevoNombreMostrarEdicion.trim();
    this.contableService.guardarAliasCobertura({
      codigoCobertura: cod,
      nombreOriginal: this.coberturaEnEdicion.nombreOriginal,
      nombreMostrar: nuevoNombre
    }).subscribe({
      next: (actualizado) => {
        if (this.coberturasPage && this.coberturasPage.content) {
          const item = this.coberturasPage.content.find((c) => c.codigoCobertura === cod);
          if (item) {
            item.nombreMostrar = actualizado.nombreMostrar;
          }
        }
        this.cargando = false;
        this.cerrarModalCobertura();
        this.mostrarExito(`Nombre de cobertura '${actualizado.codigoCobertura}' actualizado a: "${actualizado.nombreMostrar}".`);
        this.mostrarModalExito("Nombre de Cobertura Actualizado", `El nombre a mostrar de la cobertura <strong>${actualizado.codigoCobertura}</strong>${actualizado.nombreOriginal ? " (" + actualizado.nombreOriginal + ")" : ""} ha sido actualizado a <strong>"${actualizado.nombreMostrar}"</strong> exitosamente.`);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError(err?.error?.message || "Error al guardar el alias de la cobertura.");
        this.cdr.markForCheck();
      }
    });
  }
  buscarCobertura() {
    if (!this.busquedaCobCodigo || !this.busquedaCobCodigo.trim()) {
      this.mostrarError("Ingrese un c\xF3digo de cobertura para buscar.");
      return;
    }
    this.limpiarMensajes();
    this.cargando = true;
    this.contableService.buscarCobertura(this.busquedaCobCodigo.trim()).subscribe({
      next: (dto) => {
        this.coberturaSeleccionada = dto;
        this.nuevoNombreMostrarCob = dto.nombreMostrar || dto.nombreOriginal || "";
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.coberturaSeleccionada = null;
        this.mostrarError("No se encontr\xF3 la cobertura con el c\xF3digo indicado.");
        this.cdr.markForCheck();
      }
    });
  }
  guardarAliasCobertura() {
    if (!this.coberturaSeleccionada)
      return;
    if (!this.nuevoNombreMostrarCob || !this.nuevoNombreMostrarCob.trim()) {
      this.mostrarError("El nombre a mostrar no puede quedar vac\xEDo.");
      return;
    }
    this.cargando = true;
    this.limpiarMensajes();
    this.contableService.guardarAliasCobertura({
      codigoCobertura: this.coberturaSeleccionada.codigoCobertura,
      nombreOriginal: this.coberturaSeleccionada.nombreOriginal,
      nombreMostrar: this.nuevoNombreMostrarCob.trim()
    }).subscribe({
      next: (actualizado) => {
        this.coberturaSeleccionada = actualizado;
        this.cargando = false;
        this.mostrarExito(`Nombre de cobertura '${actualizado.codigoCobertura}' actualizado a: "${actualizado.nombreMostrar}".`);
        this.mostrarModalExito("Nombre de Cobertura Actualizado", `El nombre a mostrar de la cobertura <strong>${actualizado.codigoCobertura}</strong> ha sido actualizado a <strong>"${actualizado.nombreMostrar}"</strong> exitosamente.`);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError(err?.error?.message || "Error al guardar el alias de la cobertura.");
        this.cdr.markForCheck();
      }
    });
  }
  // =========================================================================
  // 2. Corrección de Períodos de Facturas
  // =========================================================================
  buscarFacturaPeriodo() {
    if (!this.busquedaPerPtoVta || !this.busquedaPerNumero) {
      this.mostrarError("Complete Punto de Venta y N\xFAmero de comprobante.");
      return;
    }
    this.limpiarMensajes();
    this.cargando = true;
    this.contableService.buscarFacturaPeriodo(this.busquedaPerTipo, this.busquedaPerLetra, this.busquedaPerPtoVta, this.busquedaPerNumero).subscribe({
      next: (dto) => {
        this.facturaPeriodoSeleccionada = dto;
        const fechaPeriodo = dto.periodoCorregido || dto.periodoOriginal || "";
        if (fechaPeriodo) {
          let ym = "";
          if (fechaPeriodo.includes("-")) {
            ym = fechaPeriodo.substring(0, 7);
          } else if (fechaPeriodo.includes("/")) {
            const parts = fechaPeriodo.split("/");
            if (parts.length === 3) {
              ym = `${parts[2]}-${parts[1].padStart(2, "0")}`;
            }
          }
          this.nuevoPeriodoMes = ym;
          this.nuevoPeriodoCorregido = ym ? `${ym}-01` : "";
        } else {
          this.nuevoPeriodoMes = "";
          this.nuevoPeriodoCorregido = "";
        }
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.facturaPeriodoSeleccionada = null;
        this.nuevoPeriodoMes = "";
        this.nuevoPeriodoCorregido = "";
        this.mostrarError("No se encontr\xF3 ninguna factura coincidente en el sistema.");
        this.cdr.markForCheck();
      }
    });
  }
  onPeriodoMesChange(val) {
    this.nuevoPeriodoMes = val;
    if (val && val.trim().length >= 7) {
      const ym = val.trim().substring(0, 7);
      this.nuevoPeriodoCorregido = `${ym}-01`;
    } else {
      this.nuevoPeriodoCorregido = "";
    }
  }
  guardarPeriodoCorregido() {
    if (!this.facturaPeriodoSeleccionada)
      return;
    if (this.nuevoPeriodoMes && this.nuevoPeriodoMes.trim().length >= 7) {
      this.nuevoPeriodoCorregido = `${this.nuevoPeriodoMes.trim().substring(0, 7)}-01`;
    }
    if (!this.nuevoPeriodoCorregido || !this.nuevoPeriodoCorregido.trim()) {
      this.mostrarError("Seleccione el nuevo mes y a\xF1o de per\xEDodo corregido.");
      return;
    }
    this.cargando = true;
    this.limpiarMensajes();
    this.contableService.guardarPeriodoCorregido({
      idCabecera: this.facturaPeriodoSeleccionada.idCabecera,
      periodoCorregido: this.nuevoPeriodoCorregido.trim()
    }).subscribe({
      next: (actualizado) => {
        this.facturaPeriodoSeleccionada = actualizado;
        this.cargando = false;
        const comp = `${actualizado.tipo || ""} ${actualizado.letra || ""} ${actualizado.ptovta || ""}-${actualizado.numero || ""}`.trim();
        this.mostrarExito(`Per\xEDodo de factura actualizado correctamente a ${this.formatearFechaSimple(actualizado.periodoCorregido)}.`);
        this.mostrarModalExito("Per\xEDodo Contable Actualizado", `El per\xEDodo contable del comprobante <strong>${comp}</strong> ha sido modificado exitosamente a <strong>${this.formatearFechaSimple(actualizado.periodoCorregido)}</strong>.`);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError(err?.error?.message || "Error al guardar la correcci\xF3n de per\xEDodo.");
        this.cdr.markForCheck();
      }
    });
  }
  // =========================================================================
  // 3. Prestaciones a No Considerar
  // =========================================================================
  cargarPrestaciones(pagina = 0) {
    this.cargando = true;
    this.paginaActualPrestaciones = pagina;
    this.contableService.listarPrestaciones(this.filtroPrestacionCodigo, this.paginaActualPrestaciones, this.tamanoPaginaPrestaciones, this.ordenPrestaciones.columna || void 0, this.ordenPrestaciones.columna ? this.ordenPrestaciones.direccion : void 0, this.filtroPrestacionEstadoAmb || this.filtroPrestacionEstado || void 0, this.filtroPrestacionEstadoInt || void 0).subscribe({
      next: (page) => {
        if (page.content.length === 0 && pagina > 0 && page.totalPages > 0) {
          this.cargarPrestaciones(page.totalPages - 1);
          return;
        }
        this.prestacionesPage = page;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError("Error al cargar cat\xE1logo de prestaciones.");
        this.cdr.markForCheck();
      }
    });
  }
  buscarPrestacionesConFiltro() {
    this.cargarPrestaciones(0);
  }
  limpiarFiltroPrestaciones() {
    this.filtroPrestacionCodigo = "";
    this.filtroPrestacionEstado = "";
    this.filtroPrestacionEstadoAmb = "";
    this.filtroPrestacionEstadoInt = "";
    this.cargarPrestaciones(0);
  }
  abrirModalEditarPrestacion(prestacion) {
    this.prestacionEnEdicion = prestacion;
    this.nuevoEstadoPrestacion = prestacion.estado || "Considerar";
    this.nuevoEstadoAmbulatorio = prestacion.estadoAmbulatorio || prestacion.estado || "Considerar";
    this.nuevoEstadoInternado = prestacion.estadoInternado || prestacion.estado || "Considerar";
    this.modalPrestacionVisible = true;
  }
  cerrarModalPrestacion() {
    this.modalPrestacionVisible = false;
    this.prestacionEnEdicion = null;
  }
  guardarCambioEstadoPrestacion() {
    if (!this.prestacionEnEdicion)
      return;
    this.cargando = true;
    this.contableService.cambiarEstadoPrestacion({
      codigo: this.prestacionEnEdicion.codigo,
      estadoAmbulatorio: this.nuevoEstadoAmbulatorio,
      estadoInternado: this.nuevoEstadoInternado,
      estado: this.nuevoEstadoAmbulatorio
    }).subscribe({
      next: (actualizada) => {
        this.prestacionEnEdicion.estado = actualizada.estado;
        this.prestacionEnEdicion.estadoAmbulatorio = actualizada.estadoAmbulatorio;
        this.prestacionEnEdicion.estadoInternado = actualizada.estadoInternado;
        this.cargando = false;
        const codPres = actualizada.codigo;
        const descPres = this.prestacionEnEdicion?.descripcion || "";
        this.cerrarModalPrestacion();
        this.mostrarExito(`Prestaci\xF3n '${actualizada.codigo}' actualizada: Ambulatorios: "${actualizada.estadoAmbulatorio}", Internados: "${actualizada.estadoInternado}".`);
        this.mostrarModalExito("Estado de Prestaci\xF3n Actualizado", `La prestaci\xF3n <strong>${codPres}</strong>${descPres ? " (" + descPres + ")" : ""} ha sido configurada exitosamente:<br/>\u2022 Estado Ambulatorios: <strong>"${actualizada.estadoAmbulatorio}"</strong><br/>\u2022 Estado Internados: <strong>"${actualizada.estadoInternado}"</strong>`);
        if (this.filtroPrestacionEstadoAmb || this.filtroPrestacionEstadoInt || this.filtroPrestacionEstado) {
          this.cargarPrestaciones(this.paginaActualPrestaciones);
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError(err?.error?.message || "Error al cambiar estado de la prestaci\xF3n.");
        this.cdr.markForCheck();
      }
    });
  }
  // =========================================================================
  // 4. Facturas Anuladas Manualmente
  // =========================================================================
  buscarFacturaAnulacion() {
    if (!this.busquedaAnulNumero) {
      this.facturaAnulacionSeleccionada = null;
      this.filtroAnuladasTipo = this.busquedaAnulTipo || "";
      this.limpiarMensajes();
      this.cargarFacturasAnuladas(0);
      return;
    }
    if (!this.busquedaAnulPtoVta) {
      this.mostrarError("Complete Punto de Venta y N\xFAmero de comprobante.");
      return;
    }
    if (!this.PUNTOS_VENTA_PERMITIDOS.includes(Number(this.busquedaAnulPtoVta))) {
      this.mostrarError("El punto de venta debe pertenecer a los permitidos (30, 31, 32, 36 o 53).");
      return;
    }
    this.limpiarMensajes();
    this.cargando = true;
    this.contableService.buscarFacturaParaAnulacion(this.busquedaAnulTipo, this.busquedaAnulLetra, this.busquedaAnulPtoVta, this.busquedaAnulNumero).subscribe({
      next: (dto) => {
        this.facturaAnulacionSeleccionada = dto;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.facturaAnulacionSeleccionada = null;
        this.mostrarError("No se encontr\xF3 el documento solicitado.");
        this.cdr.markForCheck();
      }
    });
  }
  cambiarAnulacion(idCabecera, anular) {
    if (anular) {
      if (this.facturaAnulacionSeleccionada && this.facturaAnulacionSeleccionada.idCabecera === idCabecera) {
        this.abrirModalConFactura(this.facturaAnulacionSeleccionada);
      } else {
        this.abrirModalAnulacion();
      }
      return;
    }
    this.cargando = true;
    this.limpiarMensajes();
    this.contableService.cambiarEstadoAnulacion({
      idCabecera,
      anulada: false
    }).subscribe({
      next: (dto) => {
        if (this.facturaAnulacionSeleccionada && this.facturaAnulacionSeleccionada.idCabecera === idCabecera) {
          this.facturaAnulacionSeleccionada = dto;
        }
        this.cargando = false;
        const comp = dto?.comprobante || (this.facturaAnulacionSeleccionada?.comprobante ? this.facturaAnulacionSeleccionada.comprobante : `ID: ${idCabecera}`);
        this.mostrarExito("Factura reactivada (anulaci\xF3n revertida).");
        this.mostrarModalExito("Comprobante Reactivado con \xC9xito", `La anulaci\xF3n manual del comprobante <strong>${comp}</strong> ha sido revertida exitosamente. El documento vuelve a computar en el Tablero de Control.`);
        this.cargarFacturasAnuladas(this.paginaActualAnuladas);
        this.notificacionService.cargarNotificaciones();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError(err?.error?.message || "Error al cambiar estado de anulaci\xF3n.");
        this.cdr.markForCheck();
      }
    });
  }
  resetearPaso2Anulador() {
    this.candidatosAnulador = [];
    this.filtroCandidatoAnulador = "";
    this.cargandoCandidatosAnulador = false;
    this.errorCandidatosAnulador = "";
    this.docAnuladorModal = null;
    this.errorModalAnulador = "";
  }
  abrirModalAnulacion() {
    this.modalAnulTipo = "FC";
    this.modalAnulLetra = "A";
    this.modalAnulPtoVta = 30;
    this.modalAnulNumero = null;
    this.docAAnularModal = null;
    this.buscandoModalDoc = false;
    this.errorModalDoc = "";
    this.resetearPaso2Anulador();
    this.modalGuardando = false;
    this.modalAnulacionVisible = true;
    this.cdr.markForCheck();
  }
  cerrarModalAnulacion() {
    this.modalAnulacionVisible = false;
    this.cdr.markForCheck();
  }
  abrirModalDetalleAnulacion(fa) {
    this.detalleAnulacionSeleccionada = fa;
    this.modalDetalleAnulacionVisible = true;
    this.cdr.markForCheck();
  }
  cerrarModalDetalleAnulacion() {
    this.modalDetalleAnulacionVisible = false;
    this.detalleAnulacionSeleccionada = null;
    this.cdr.markForCheck();
  }
  reactivarDesdeModalDetalle() {
    if (!this.detalleAnulacionSeleccionada)
      return;
    const id = this.detalleAnulacionSeleccionada.idCabecera;
    this.cerrarModalDetalleAnulacion();
    this.cambiarAnulacion(id, false);
  }
  cargarDetalleAnulacionDesdeNotificacion(tipo, letra, ptoVta, numero) {
    this.limpiarMensajes();
    this.cargando = true;
    this.contableService.buscarFacturaParaAnulacion(tipo, letra, ptoVta, numero).subscribe({
      next: (dto) => {
        this.cargando = false;
        this.facturaAnulacionSeleccionada = dto;
        if (dto.anulada) {
          this.abrirModalDetalleAnulacion(dto);
        } else {
          this.mostrarExito(`El comprobante ${this.formatearComprobante(dto)} ya se encuentra activo (su anulaci\xF3n fue revertida previamente).`);
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.mostrarError("No se encontr\xF3 el comprobante referenciado en la notificaci\xF3n.");
        this.cdr.markForCheck();
      }
    });
  }
  abrirModalRechazoReversion() {
    this.motivoRechazoReversion = "";
    this.rechazandoSolicitudReversion = false;
    this.modalRechazoReversionVisible = true;
    this.cdr.markForCheck();
  }
  cerrarModalRechazoReversion() {
    this.modalRechazoReversionVisible = false;
    this.motivoRechazoReversion = "";
    this.rechazandoSolicitudReversion = false;
    this.cdr.markForCheck();
  }
  confirmarRechazarSolicitudReversion() {
    if (!this.detalleAnulacionSeleccionada)
      return;
    this.rechazandoSolicitudReversion = true;
    const doc = this.detalleAnulacionSeleccionada;
    const idNotif = doc.idNotificacionSolicitudReversion;
    const tipo = doc.tipo || "FC";
    const letra = doc.letra || "A";
    const ptovta = Number(doc.ptovta || 0);
    const numero = Number(doc.numero || 0);
    const motivo = this.motivoRechazoReversion ? this.motivoRechazoReversion.trim() : "";
    this.notificacionService.rechazarSolicitudReversionAnulacion({
      idNotificacion: idNotif,
      tipoDoc: tipo,
      letraDoc: letra,
      puntoVenta: ptovta,
      numero,
      motivoRechazo: motivo
    }).subscribe({
      next: () => {
        this.rechazandoSolicitudReversion = false;
        if (this.facturaAnulacionSeleccionada && this.facturaAnulacionSeleccionada.idCabecera === doc.idCabecera) {
          this.facturaAnulacionSeleccionada = __spreadProps(__spreadValues({}, this.facturaAnulacionSeleccionada), {
            tieneSolicitudReversion: false,
            idNotificacionSolicitudReversion: null,
            usuarioSolicitanteReversion: null,
            motivoSolicitudReversion: null
          });
        }
        this.cerrarModalRechazoReversion();
        this.cerrarModalDetalleAnulacion();
        const docRef = `${tipo} ${letra} ${("0000" + ptovta).slice(-4)}-${("00000000" + numero).slice(-8)}`;
        this.mostrarExito(`Se rechaz\xF3 la solicitud de anulaci\xF3n err\xF3nea del comprobante ${docRef}.`);
        this.mostrarModalExito("Solicitud de Reversi\xF3n Rechazada", `La solicitud por anulaci\xF3n err\xF3nea para el documento <strong>${docRef}</strong> ha sido rechazada. El comprobante contin\xFAa anulado y se notific\xF3 al operador.`);
        this.cargarFacturasAnuladas(this.paginaActualAnuladas);
        this.notificacionService.cargarNotificaciones();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.rechazandoSolicitudReversion = false;
        console.error("Error al rechazar solicitud de reversi\xF3n:", err);
        this.mostrarError("No se pudo rechazar la solicitud de reversi\xF3n. Por favor intente nuevamente.");
        this.cdr.markForCheck();
      }
    });
  }
  abrirModalConFactura(fa) {
    this.abrirModalAnulacion();
    this.docAAnularModal = fa;
    this.modalAnulTipo = fa.tipo || "FC";
    this.modalAnulLetra = fa.letra || "A";
    this.modalAnulPtoVta = fa.ptovta || 30;
    this.modalAnulNumero = fa.numero;
    this.cargarCandidatosParaDocumentoOrigen(fa);
    this.cdr.markForCheck();
  }
  buscarDocAAnularModal() {
    if (!this.modalAnulPtoVta || !this.modalAnulNumero) {
      this.errorModalDoc = "Complete Punto de Venta y N\xFAmero del documento a anular.";
      return;
    }
    if (!this.PUNTOS_VENTA_PERMITIDOS.includes(Number(this.modalAnulPtoVta))) {
      this.errorModalDoc = "El punto de venta debe pertenecer a los permitidos (30, 31, 32, 36 o 53).";
      return;
    }
    this.errorModalDoc = "";
    this.buscandoModalDoc = true;
    this.docAAnularModal = null;
    this.resetearPaso2Anulador();
    this.contableService.buscarFacturaParaAnulacion(this.modalAnulTipo, this.modalAnulLetra, this.modalAnulPtoVta, this.modalAnulNumero).subscribe({
      next: (dto) => {
        this.buscandoModalDoc = false;
        if (dto.anulada) {
          this.errorModalDoc = `El comprobante ${dto.comprobante} ya se encuentra anulado. Para reactivarlo h\xE1galo desde la tabla principal.`;
          this.docAAnularModal = null;
        } else {
          this.docAAnularModal = dto;
          this.errorModalDoc = "";
          this.cargarCandidatosParaDocumentoOrigen(dto);
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.buscandoModalDoc = false;
        this.docAAnularModal = null;
        this.errorModalDoc = "No se encontr\xF3 el documento a anular con los datos ingresados.";
        this.cdr.markForCheck();
      }
    });
  }
  cargarCandidatosParaDocumentoOrigen(doc) {
    this.resetearPaso2Anulador();
    if (!doc.asociadogrupo || doc.asociadogrupo <= 0) {
      this.errorCandidatosAnulador = "El documento seleccionado no posee asociadogrupo asignado en Cabecera, por lo que no es posible buscar documentos anuladores del mismo grupo.";
      return;
    }
    this.cargandoCandidatosAnulador = true;
    this.contableService.listarCandidatosAnulador(doc.idCabecera).subscribe({
      next: (lista) => {
        this.cargandoCandidatosAnulador = false;
        this.candidatosAnulador = lista || [];
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargandoCandidatosAnulador = false;
        this.candidatosAnulador = [];
        this.errorCandidatosAnulador = err?.error?.message || `No se pudieron cargar los comprobantes del asociadogrupo #${doc.asociadogrupo}.`;
        this.cdr.markForCheck();
      }
    });
  }
  get candidatosAnuladorFiltrados() {
    const q = this.filtroCandidatoAnulador.trim().toLowerCase();
    if (!q) {
      return this.candidatosAnulador;
    }
    return this.candidatosAnulador.filter((cand) => {
      const texto = [
        cand.tipo,
        cand.letra,
        cand.ptovta,
        cand.numero,
        cand.comprobante,
        `${cand.tipo} ${cand.letra} ${cand.ptovta}-${cand.numero}`,
        cand.cobertura,
        this.formatearFechaSimple(cand.fecha),
        cand.fecha,
        cand.importe
      ].filter((v) => v !== null && v !== void 0).join(" ").toLowerCase();
      return texto.includes(q);
    });
  }
  seleccionarCandidatoAnulador(cand) {
    if (!this.docAAnularModal) {
      return;
    }
    if (cand.idCabecera === this.docAAnularModal.idCabecera) {
      this.errorModalAnulador = "El comprobante anulador no puede ser el mismo documento que se intenta anular.";
      this.docAnuladorModal = null;
      return;
    }
    if (!this.docAAnularModal.asociadogrupo || cand.asociadogrupo !== this.docAAnularModal.asociadogrupo) {
      this.errorModalAnulador = "El documento anulador debe pertenecer al mismo asociadogrupo que el documento a anular.";
      this.docAnuladorModal = null;
      return;
    }
    this.docAnuladorModal = cand;
    this.errorModalAnulador = "";
    this.cdr.markForCheck();
  }
  confirmarAnulacionModal() {
    if (!this.docAAnularModal) {
      this.errorModalDoc = "Debe seleccionar una factura activa para anular.";
      return;
    }
    if (!this.docAAnularModal.asociadogrupo || this.docAAnularModal.asociadogrupo <= 0) {
      this.errorModalDoc = "El documento a anular no posee asociadogrupo asignado.";
      return;
    }
    if (!this.docAnuladorModal) {
      this.errorModalAnulador = "Debe seleccionar un documento anulador del mismo asociadogrupo (obligatorio).";
      return;
    }
    if (this.docAnuladorModal.asociadogrupo !== this.docAAnularModal.asociadogrupo) {
      this.errorModalAnulador = "El documento anulador seleccionado pertenece a otro asociadogrupo.";
      return;
    }
    this.modalGuardando = true;
    this.errorModalAnulador = "";
    const compAnulador = this.docAnuladorModal.comprobante || `${this.docAnuladorModal.tipo} ${this.docAnuladorModal.letra} ${this.docAnuladorModal.ptovta}-${this.docAnuladorModal.numero}`;
    this.contableService.cambiarEstadoAnulacion({
      idCabecera: this.docAAnularModal.idCabecera,
      anulada: true,
      idCabeceraAnulador: this.docAnuladorModal.idCabecera,
      comprobanteAnulador: compAnulador
    }).subscribe({
      next: (dto) => {
        this.modalGuardando = false;
        this.modalAnulacionVisible = false;
        this.mostrarExito(`Factura ${dto.comprobante} anulada con \xE9xito asociando ${compAnulador}.`);
        this.mostrarModalExito("Factura Anulada con \xC9xito", `La factura <strong>${dto.comprobante}</strong> ha sido marcada como anulada exitosamente asociando el comprobante anulador <strong>${compAnulador}</strong>.`);
        if (this.facturaAnulacionSeleccionada && this.facturaAnulacionSeleccionada.idCabecera === dto.idCabecera) {
          this.facturaAnulacionSeleccionada = dto;
        }
        this.cargarFacturasAnuladas(0);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.modalGuardando = false;
        this.errorModalAnulador = err?.error?.message || "Error al procesar la anulaci\xF3n de la factura.";
        this.cdr.markForCheck();
      }
    });
  }
  abrirModalRechazoSolicitud() {
    this.motivoRechazoSolicitud = "";
    this.rechazandoSolicitud = false;
    this.modalRechazoVisible = true;
    this.cdr.markForCheck();
  }
  cerrarModalRechazoSolicitud() {
    this.modalRechazoVisible = false;
    this.motivoRechazoSolicitud = "";
    this.rechazandoSolicitud = false;
    this.cdr.markForCheck();
  }
  confirmarRechazarSolicitud() {
    if (!this.docAAnularModal)
      return;
    this.rechazandoSolicitud = true;
    const doc = this.docAAnularModal;
    const idNotif = doc.idNotificacionSolicitud;
    const tipo = doc.tipo || "FC";
    const letra = doc.letra || "A";
    const ptovta = Number(doc.ptovta || 0);
    const numero = Number(doc.numero || 0);
    const motivo = this.motivoRechazoSolicitud ? this.motivoRechazoSolicitud.trim() : "";
    this.notificacionService.rechazarSolicitudAnulacion({
      idNotificacion: idNotif,
      tipoDoc: tipo,
      letraDoc: letra,
      puntoVenta: ptovta,
      numero,
      motivoRechazo: motivo
    }).subscribe({
      next: () => {
        this.rechazandoSolicitud = false;
        this.cerrarModalRechazoSolicitud();
        this.cerrarModalAnulacion();
        const docRef = `${tipo} ${letra} ${("0000" + ptovta).slice(-4)}-${("00000000" + numero).slice(-8)}`;
        this.mostrarExito(`Se rechaz\xF3 la solicitud de anulaci\xF3n del comprobante ${docRef}.`);
        this.mostrarModalExito("Solicitud de Anulaci\xF3n Rechazada", `La solicitud de anulaci\xF3n para el documento <strong>${docRef}</strong> ha sido rechazada exitosamente. Se notific\xF3 al operador solicitante.`);
        this.cargarFacturasAnuladas(this.paginaActualAnuladas);
        this.notificacionService.cargarNotificaciones();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.rechazandoSolicitud = false;
        console.error("Error al rechazar solicitud:", err);
        this.mostrarError("No se pudo rechazar la solicitud de anulaci\xF3n. Por favor intente nuevamente.");
        this.cdr.markForCheck();
      }
    });
  }
  cargarFacturasAnuladas(pagina = 0) {
    this.paginaActualAnuladas = pagina;
    const tipoParam = this.filtroAnuladasTipo?.trim() || void 0;
    const filtroParam = this.filtroAnuladasTexto?.trim() || void 0;
    const obs$ = tipoParam || filtroParam ? this.contableService.listarFacturasAnuladas(this.paginaActualAnuladas, 15, this.ordenAnuladas.columna || void 0, this.ordenAnuladas.columna ? this.ordenAnuladas.direccion : void 0, tipoParam, filtroParam) : this.contableService.listarFacturasAnuladas(this.paginaActualAnuladas, 15, this.ordenAnuladas.columna || void 0, this.ordenAnuladas.columna ? this.ordenAnuladas.direccion : void 0);
    obs$.subscribe({
      next: (page) => {
        this.facturasAnuladasPage = page;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error("Error al listar facturas anuladas", err);
      }
    });
  }
  buscarFacturasAnuladasConFiltro() {
    this.cargarFacturasAnuladas(0);
  }
  limpiarFiltroFacturasAnuladas() {
    this.filtroAnuladasTipo = "";
    this.filtroAnuladasTexto = "";
    this.cargarFacturasAnuladas(0);
  }
  // =========================================================================
  // 5. Historial de Ajustes
  // =========================================================================
  cargarHistorial(pagina = 0) {
    this.cargando = true;
    this.paginaActualHistorial = pagina;
    this.contableService.obtenerHistorial(this.filtroHistorialRef, this.paginaActualHistorial, 20, this.ordenHistorial.columna || void 0, this.ordenHistorial.columna ? this.ordenHistorial.direccion : void 0).subscribe({
      next: (page) => {
        this.historialPage = page;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError("Error al consultar historial.");
        this.cdr.markForCheck();
      }
    });
  }
  buscarHistorialConFiltro() {
    this.cargarHistorial(0);
  }
  limpiarFiltroHistorial() {
    this.filtroHistorialRef = "";
    this.cargarHistorial(0);
  }
  // =========================================================================
  // Ordenamiento Unificado de Tablas (ciclo de 3 clics: asc/desc -> invierte -> natural)
  // =========================================================================
  ordenarTabla(tabla, columna) {
    const estado = this.obtenerEstadoOrden(tabla);
    if (estado.columna === columna) {
      if (estado.paso === 1) {
        estado.paso = 2;
        estado.direccion = estado.direccion === "asc" ? "desc" : "asc";
      } else {
        estado.columna = "";
        estado.paso = 0;
      }
    } else {
      estado.columna = columna;
      estado.paso = 1;
      const esDescPorDefecto = columna === "fecha" || columna === "fechaHora" || columna === "importe";
      estado.direccion = esDescPorDefecto ? "desc" : "asc";
    }
    if (tabla === "coberturas") {
      this.cargarCoberturas(0);
    } else if (tabla === "prestaciones") {
      this.cargarPrestaciones(0);
    } else if (tabla === "anuladas") {
      this.cargarFacturasAnuladas(0);
    } else {
      this.cargarHistorial(0);
    }
  }
  getIconoOrden(estado, columna) {
    if (estado.columna !== columna)
      return "\u2195";
    return estado.direccion === "asc" ? "\u25B2" : "\u25BC";
  }
  obtenerEstadoOrden(tabla) {
    switch (tabla) {
      case "coberturas":
        return this.ordenCoberturas;
      case "prestaciones":
        return this.ordenPrestaciones;
      case "anuladas":
        return this.ordenAnuladas;
      case "historial":
        return this.ordenHistorial;
    }
  }
  // =========================================================================
  // Helpers de Formato
  // =========================================================================
  formatearComprobante(doc) {
    if (!doc)
      return "\u2014";
    if (doc.tipo && doc.letra && doc.ptovta != null && doc.numero != null) {
      const pto = String(doc.ptovta).padStart(4, "0");
      const num = String(doc.numero).padStart(8, "0");
      return `${doc.tipo.trim()} ${doc.letra.trim()}${pto}-${num}`;
    }
    return doc.comprobante || "\u2014";
  }
  formatearFechaSimple(fechaStr) {
    if (!fechaStr)
      return "\u2014";
    try {
      const partes = fechaStr.split("-");
      if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
      }
      return fechaStr;
    } catch {
      return fechaStr;
    }
  }
  formatearMoneda(val) {
    if (val === null || val === void 0)
      return "$ 0,00";
    return "$ " + val.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  formatearFechaHora(fh) {
    if (!fh)
      return "\u2014";
    try {
      const d = new Date(fh);
      return d.toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return fh;
    }
  }
  // =========================================================================
  // Exportación a Excel
  // =========================================================================
  async exportarAExcel() {
    if (this.cargando)
      return;
    this.limpiarMensajes();
    this.cargando = true;
    this.cdr.markForCheck();
    const timestamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:T]/g, "").slice(0, 14);
    try {
      switch (this.subSolapaActiva) {
        case "coberturas": {
          this.contableService.listarCoberturas(this.busquedaCobCodigo, 0, 1e4, this.ordenCoberturas.columna || void 0, this.ordenCoberturas.columna ? this.ordenCoberturas.direccion : void 0).subscribe({
            next: async (res) => {
              try {
                if (!res.content || res.content.length === 0) {
                  this.mostrarError("No hay coberturas para exportar.");
                  this.cargando = false;
                  this.cdr.markForCheck();
                  return;
                }
                const filename = `gestion_coberturas_${timestamp}.xlsx`;
                await this.excelExportService.exportarGestionCoberturas(res.content, this.busquedaCobCodigo, filename);
                this.mostrarExito("Archivo Excel de Coberturas generado exitosamente.");
              } catch (e) {
                this.mostrarError("Error al generar el archivo Excel de Coberturas.");
              } finally {
                this.cargando = false;
                this.cdr.markForCheck();
              }
            },
            error: () => {
              this.mostrarError("Error al consultar datos de Coberturas para exportar.");
              this.cargando = false;
              this.cdr.markForCheck();
            }
          });
          break;
        }
        case "periodos": {
          this.contableService.listarFacturasPeriodoCorregido(0, 1e4).subscribe({
            next: async (res) => {
              try {
                if (!res.content || res.content.length === 0) {
                  this.mostrarError("No hay facturas con per\xEDodo corregido para exportar.");
                  this.cargando = false;
                  this.cdr.markForCheck();
                  return;
                }
                const filename = `gestion_periodos_corregidos_${timestamp}.xlsx`;
                await this.excelExportService.exportarGestionPeriodos(res.content, filename);
                this.mostrarExito("Archivo Excel de Per\xEDodos de Facturas generado exitosamente.");
              } catch (e) {
                this.mostrarError("Error al generar el archivo Excel de Per\xEDodos.");
              } finally {
                this.cargando = false;
                this.cdr.markForCheck();
              }
            },
            error: () => {
              this.mostrarError("Error al consultar facturas con per\xEDodo corregido para exportar.");
              this.cargando = false;
              this.cdr.markForCheck();
            }
          });
          break;
        }
        case "prestaciones": {
          this.contableService.listarPrestaciones(this.filtroPrestacionCodigo, 0, 1e4, this.ordenPrestaciones.columna || void 0, this.ordenPrestaciones.columna ? this.ordenPrestaciones.direccion : void 0, this.filtroPrestacionEstadoAmb || this.filtroPrestacionEstado || void 0, this.filtroPrestacionEstadoInt || void 0).subscribe({
            next: async (res) => {
              try {
                if (!res.content || res.content.length === 0) {
                  this.mostrarError("No hay prestaciones para exportar.");
                  this.cargando = false;
                  this.cdr.markForCheck();
                  return;
                }
                const filename = `gestion_prestaciones_${timestamp}.xlsx`;
                const partesFiltro = [];
                if (this.filtroPrestacionCodigo?.trim())
                  partesFiltro.push(this.filtroPrestacionCodigo.trim());
                if (this.filtroPrestacionEstadoAmb)
                  partesFiltro.push(`Ambulatorios: ${this.filtroPrestacionEstadoAmb}`);
                if (this.filtroPrestacionEstadoInt)
                  partesFiltro.push(`Internados: ${this.filtroPrestacionEstadoInt}`);
                if (!this.filtroPrestacionEstadoAmb && !this.filtroPrestacionEstadoInt && this.filtroPrestacionEstado) {
                  partesFiltro.push(`Estado: ${this.filtroPrestacionEstado}`);
                }
                await this.excelExportService.exportarGestionPrestaciones(res.content, partesFiltro.join(" | "), filename);
                this.mostrarExito("Archivo Excel de Prestaciones generado exitosamente.");
              } catch (e) {
                this.mostrarError("Error al generar el archivo Excel de Prestaciones.");
              } finally {
                this.cargando = false;
                this.cdr.markForCheck();
              }
            },
            error: () => {
              this.mostrarError("Error al consultar datos de Prestaciones para exportar.");
              this.cargando = false;
              this.cdr.markForCheck();
            }
          });
          break;
        }
        case "anuladas": {
          const tipoParam = this.filtroAnuladasTipo?.trim() || void 0;
          const filtroParam = this.filtroAnuladasTexto?.trim() || void 0;
          const obsAnuladas$ = tipoParam || filtroParam ? this.contableService.listarFacturasAnuladas(0, 1e4, this.ordenAnuladas.columna || void 0, this.ordenAnuladas.columna ? this.ordenAnuladas.direccion : void 0, tipoParam, filtroParam) : this.contableService.listarFacturasAnuladas(0, 1e4, this.ordenAnuladas.columna || void 0, this.ordenAnuladas.columna ? this.ordenAnuladas.direccion : void 0);
          obsAnuladas$.subscribe({
            next: async (res) => {
              try {
                if (!res.content || res.content.length === 0) {
                  this.mostrarError("No hay facturas anuladas para exportar.");
                  this.cargando = false;
                  this.cdr.markForCheck();
                  return;
                }
                const filename = `gestion_facturas_anuladas_${timestamp}.xlsx`;
                await this.excelExportService.exportarGestionFacturasAnuladas(res.content, filename);
                this.mostrarExito("Archivo Excel de Facturas Anuladas generado exitosamente.");
              } catch (e) {
                this.mostrarError("Error al generar el archivo Excel de Facturas Anuladas.");
              } finally {
                this.cargando = false;
                this.cdr.markForCheck();
              }
            },
            error: () => {
              this.mostrarError("Error al consultar facturas anuladas para exportar.");
              this.cargando = false;
              this.cdr.markForCheck();
            }
          });
          break;
        }
        case "historial": {
          this.contableService.obtenerHistorial(this.filtroHistorialRef, 0, 1e4, this.ordenHistorial.columna || void 0, this.ordenHistorial.columna ? this.ordenHistorial.direccion : void 0).subscribe({
            next: async (res) => {
              try {
                if (!res.content || res.content.length === 0) {
                  this.mostrarError("No hay eventos de historial para exportar.");
                  this.cargando = false;
                  this.cdr.markForCheck();
                  return;
                }
                const filename = `gestion_historial_ajustes_${timestamp}.xlsx`;
                await this.excelExportService.exportarGestionHistorial(res.content, this.filtroHistorialRef, filename);
                this.mostrarExito("Archivo Excel de Historial de Ajustes generado exitosamente.");
              } catch (e) {
                this.mostrarError("Error al generar el archivo Excel de Historial.");
              } finally {
                this.cargando = false;
                this.cdr.markForCheck();
              }
            },
            error: () => {
              this.mostrarError("Error al consultar historial de ajustes para exportar.");
              this.cargando = false;
              this.cdr.markForCheck();
            }
          });
          break;
        }
      }
    } catch (e) {
      this.mostrarError("Ocurri\xF3 un error inesperado al iniciar la exportaci\xF3n.");
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }
  static \u0275fac = function GestionContableComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _GestionContableComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _GestionContableComponent, selectors: [["app-gestion-contable"]], hostBindings: function GestionContableComponent_HostBindings(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275listener("keydown", function GestionContableComponent_keydown_HostBindingHandler($event) {
        return ctx.manejarTecladoModalExito($event);
      }, \u0275\u0275resolveWindow);
    }
  }, decls: 33, vars: 24, consts: [[1, "gestion-contable-container"], [1, "header-section"], [1, "header-titles"], [1, "main-title"], [1, "subtitle"], ["class", "alert-banner alert-success", 4, "ngIf"], ["class", "alert-banner alert-danger", 4, "ngIf"], [1, "subtabs-bar"], [1, "subtab-btn", 3, "click"], [1, "tab-content"], ["class", "panel-card fade-in", 4, "ngIf"], ["class", "modal-backdrop", 4, "ngIf"], ["class", "modal-backdrop", 3, "click", 4, "ngIf"], ["class", "modal-backdrop modal-backdrop-success", 3, "click", 4, "ngIf"], [1, "alert-banner", "alert-success"], [1, "alert-icon"], [1, "alert-text"], [1, "alert-close", 3, "click"], [1, "alert-banner", "alert-danger"], [1, "panel-card", "fade-in"], [1, "panel-header"], [1, "panel-header-info"], [1, "panel-desc"], ["type", "button", "title", "Exportar a Excel (.xlsx)", 1, "btn-exportar-excel", 3, "click", "disabled"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", 1, "icon-excel"], ["d", "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"], ["points", "7 10 12 15 17 10"], ["x1", "12", "y1", "15", "x2", "12", "y2", "3"], [1, "search-box-card"], ["for", "cobCodigo", 1, "search-box-label"], [1, "search-input-group"], ["id", "cobCodigo", "type", "text", "placeholder", "Buscar por c\xF3digo (ej: 443) o nombre (ej: OSDE, SWISS)...", 1, "form-control", 3, "ngModelChange", "keyup.enter", "ngModel"], [1, "btn-primary", 3, "click", "disabled"], ["class", "btn-secondary", 3, "click", 4, "ngIf"], [1, "table-responsive", "mt-3"], [1, "data-table"], ["title", "Ordenar por C\xF3digo", 1, "sortable-col", 2, "width", "140px", 3, "click"], [1, "sort-indicator"], ["title", "Ordenar por Nombre Original", 1, "sortable-col", 3, "click"], ["title", "Ordenar por Nombre a Mostrar", 1, "sortable-col", 3, "click"], [2, "width", "120px", "text-align", "center"], [4, "ngIf"], [4, "ngFor", "ngForOf"], ["class", "pagination-bar", 4, "ngIf"], [1, "btn-secondary", 3, "click"], ["colspan", "4", 1, "text-center", "py-4"], ["colspan", "4", 1, "text-center", "py-4", "text-muted"], [1, "font-bold", "badge-code"], [1, "text-secondary"], [1, "alias-text", "font-semibold"], ["class", "badge-alias-tag", "title", "Alias personalizado", 4, "ngIf"], [2, "text-align", "center"], [1, "btn-table-edit", 3, "click"], ["title", "Alias personalizado", 1, "badge-alias-tag"], [1, "pagination-bar"], [1, "pagination-info"], [1, "pagination-buttons"], [1, "btn-page", 3, "click", "disabled"], [1, "modal-backdrop"], [1, "modal-dialog"], [1, "modal-header"], [1, "modal-close", 3, "click"], ["class", "modal-body", 4, "ngIf"], [1, "modal-footer"], [1, "btn-secondary", 3, "click", "disabled"], [1, "btn-success", 3, "click", "disabled"], [1, "modal-body"], [1, "badge-code"], [1, "text-muted"], [1, "form-group", "mt-3"], ["for", "modalCobNuevoNombre"], ["id", "modalCobNuevoNombre", "type", "text", "placeholder", "Ingrese el nuevo alias para reportes...", 1, "form-control", 3, "ngModelChange", "keyup.enter", "ngModel"], [1, "field-hint"], [1, "doc-search-grid"], [1, "form-group"], [1, "form-control", 3, "ngModelChange", "ngModel"], ["value", "FC"], ["value", "FAC"], ["value", "FCE"], ["value", "FCA"], ["value", "A"], ["value", "B"], ["type", "number", "placeholder", "Ej: 30", 1, "form-control", 3, "ngModelChange", "ngModel"], ["type", "number", "placeholder", "Ej: 12345", 1, "form-control", 3, "ngModelChange", "keyup.enter", "ngModel"], [1, "form-group-btn"], ["class", "detail-card period-detail-card p-4 sm:p-5", 4, "ngIf"], [1, "detail-card", "period-detail-card", "p-4", "sm:p-5"], [1, "doc-banner", "mb-3", "pb-2.5"], [1, "doc-title-group", "flex", "items-center", "gap-3"], [1, "doc-badge", "bg-blue-900/40", "text-blue-400", "border", "border-blue-500/30"], [1, "doc-number", "text-slate-100", "font-bold"], [1, "doc-amount", "font-extrabold", "text-emerald-400"], [1, "doc-meta-grid", "doc-meta-grid-3cols", "grid", "grid-cols-1", "sm:grid-cols-3", "gap-4", "mb-3", "p-3"], [1, "meta-item"], [1, "meta-label", "text-slate-400", "text-xs", "font-semibold", "uppercase"], [1, "meta-value", "text-slate-100", "font-medium"], [1, "meta-item", "sm:border-l", "sm:border-slate-700", "sm:pl-4"], [1, "periodo-value-wrap", "flex", "items-center", "gap-2", "flex-wrap"], ["class", "badge-corrected text-xs", 4, "ngIf"], [1, "doc-action-row", "flex", "flex-col", "md:flex-row", "md:items-center", "justify-between", "gap-4", "mt-3", "pt-1"], [1, "action-input-group", "flex", "items-center", "gap-2.5", "flex-wrap"], ["for", "nuevoPeriodo", 1, "action-label", "text-slate-200", "text-sm", "font-semibold", "whitespace-nowrap", "mb-0"], ["id", "nuevoPeriodo", "type", "month", 1, "form-control", "action-date-input", 3, "ngModelChange", "ngModel"], ["class", "imputacion-badge text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-700/50 px-2 py-1 rounded whitespace-nowrap", 4, "ngIf"], [1, "action-hint-group", "flex-1", "px-1"], [1, "field-hint", "text-slate-400", "text-xs", "leading-tight"], [1, "action-btn-group", "md:ml-auto"], [1, "btn-success", "whitespace-nowrap", 3, "click", "disabled"], [1, "badge-corrected", "text-xs"], [1, "imputacion-badge", "text-xs", "font-mono", "text-emerald-400", "bg-emerald-950/40", "border", "border-emerald-700/50", "px-2", "py-1", "rounded", "whitespace-nowrap"], [1, "filter-bar", "filter-bar-prestaciones"], [1, "filter-input-wrapper", "filter-prestaciones-wrapper"], ["type", "text", "placeholder", "Filtrar por c\xF3digo de prestaci\xF3n o descripci\xF3n...", 1, "form-control", "filter-text-input", 3, "ngModelChange", "keyup.enter", "ngModel"], ["aria-label", "Filtrar por estado ambulatorios", 1, "form-control", "filter-estado-select", 3, "ngModelChange", "change", "ngModel"], ["value", ""], ["value", "Considerar"], ["value", "No considerar"], ["aria-label", "Filtrar por estado internados", 1, "form-control", "filter-estado-select", 3, "ngModelChange", "change", "ngModel"], [1, "data-table", "tabla-prestaciones"], ["title", "Ordenar por C\xF3digo", 1, "sortable-col", 2, "width", "110px", 3, "click"], ["title", "Ordenar por Descripci\xF3n", 1, "sortable-col", 2, "width", "41%", 3, "click"], ["title", "Ordenar por Estado Ambulatorios", 1, "sortable-col", 2, "width", "21%", "text-align", "center", 3, "click"], ["title", "Ordenar por Estado Internados", 1, "sortable-col", 2, "width", "21%", "text-align", "center", 3, "click"], [2, "width", "100px", "text-align", "center"], ["colspan", "5", 1, "text-center", "py-4"], ["colspan", "5", 1, "text-center", "py-4", "text-muted"], [1, "col-descripcion", 3, "title"], [1, "status-badge"], [1, "radio-options"], [1, "radio-card"], ["type", "radio", "name", "estadoAmbModal", "value", "Considerar", 3, "ngModelChange", "ngModel"], [1, "radio-title"], [1, "radio-desc"], ["type", "radio", "name", "estadoAmbModal", "value", "No considerar", 3, "ngModelChange", "ngModel"], ["type", "radio", "name", "estadoIntModal", "value", "Considerar", 3, "ngModelChange", "ngModel"], ["type", "radio", "name", "estadoIntModal", "value", "No considerar", 3, "ngModelChange", "ngModel"], [1, "panel-header-actions"], ["type", "button", "title", "Anular Documento asociando comprobante anulador", 1, "btn-anular-doc", 3, "click", "disabled"], ["for", "anulTipo"], ["id", "anulTipo", 1, "form-control", 3, "ngModelChange", "ngModel"], ["value", "NCE"], ["value", "NC"], ["value", "NDE"], ["value", "ND"], ["for", "anulLetra"], ["id", "anulLetra", 1, "form-control", 3, "ngModelChange", "ngModel"], ["for", "anulPtoVta"], ["id", "anulPtoVta", "type", "number", "placeholder", "Ej: 30", 1, "form-control", 3, "ngModelChange", "ngModel"], ["for", "anulNumero"], ["id", "anulNumero", "type", "number", "placeholder", "Ej: 12345", 1, "form-control", 3, "ngModelChange", "keyup.enter", "ngModel"], ["class", "detail-card", 4, "ngIf"], [1, "mt-5"], [1, "filter-bar", "filter-bar-prestaciones", "mt-3"], ["id", "filtroAnuladasTipo", "aria-label", "Filtrar por tipo de documento anulado", 1, "form-control", "filter-estado-select", 3, "ngModelChange", "change", "ngModel"], ["label", "Por Categor\xEDa"], ["value", "FACTURAS"], ["value", "NOTAS_CREDITO"], ["value", "NOTAS_DEBITO"], ["label", "Por Tipo Espec\xEDfico"], ["id", "filtroAnuladasTexto", "type", "text", "placeholder", "Filtrar por n\xFAmero, comprobante, cobertura o doc. anulador...", 1, "form-control", "filter-text-input", 3, "ngModelChange", "keyup.enter", "ngModel"], ["title", "Ordenar por Comprobante", 1, "sortable-col", 3, "click"], ["title", "Ordenar por Fecha", 1, "sortable-col", 3, "click"], ["title", "Ordenar por Cobertura", 1, "sortable-col", 3, "click"], ["title", "Ordenar por Importe", 1, "sortable-col", 2, "text-align", "right", 3, "click"], ["class", "clickable-row", "title", "Haga clic para ver el detalle del documento anulado y su anulador", 3, "click", 4, "ngFor", "ngForOf"], [1, "detail-card"], [1, "doc-banner"], [1, "doc-title-group"], [1, "doc-badge"], [1, "doc-number"], [1, "doc-amount"], [1, "doc-meta-grid"], [1, "meta-label"], [1, "meta-value"], ["class", "meta-item", 4, "ngIf"], ["class", "status-badge badge-no-considerar", 4, "ngIf"], ["class", "status-badge badge-considerar", 4, "ngIf"], ["class", "solicitud-anulacion-alerta mt-3", 4, "ngIf"], [1, "actions-bar", "mt-4", 2, "display", "flex", "gap", "10px", "flex-wrap", "wrap"], ["class", "btn-danger", 3, "disabled", "click", 4, "ngIf"], ["class", "btn-rechazar-solicitud", 3, "disabled", "click", 4, "ngIf"], ["class", "btn-success", 3, "disabled", "click", 4, "ngIf"], [1, "meta-value", "font-bold", "text-accent"], [1, "status-badge", "badge-no-considerar"], [1, "status-badge", "badge-considerar"], [1, "solicitud-anulacion-alerta", "mt-3"], [1, "alerta-icono"], [1, "alerta-contenido"], [1, "alerta-titulo"], ["class", "alerta-motivo", 4, "ngIf"], [1, "alerta-motivo"], [1, "btn-danger", 3, "click", "disabled"], [1, "btn-rechazar-solicitud", 3, "click", "disabled"], ["colspan", "6", 1, "text-center", "py-4", "text-muted"], ["title", "Haga clic para ver el detalle del documento anulado y su anulador", 1, "clickable-row", 3, "click"], [1, "font-bold", "font-mono"], ["class", "badge-reversion-pendiente", 3, "title", 4, "ngIf"], [2, "text-align", "right"], [1, "badge-doc-anulador"], [1, "btn-table-revert", 3, "click"], [1, "badge-reversion-pendiente", 3, "title"], [1, "modal-dialog", "modal-dialog-lg"], [1, "modal-close", 3, "click", "disabled"], [1, "modal-intro"], [1, "modal-section-card"], [1, "section-title"], [1, "step-num"], [1, "modal-doc-search-grid"], ["type", "button", 1, "btn-primary", 3, "click", "disabled"], ["class", "modal-alert alert-danger", 4, "ngIf"], ["class", "doc-preview-box", 4, "ngIf"], ["class", "solicitud-anulacion-alerta", 4, "ngIf"], [1, "modal-section-card", "mt-3"], ["class", "grupo-pill", 4, "ngIf"], ["class", "modal-info-box", 4, "ngIf"], ["class", "doc-preview-box preview-anulador", 4, "ngIf"], ["class", "modal-summary-card mt-3", 4, "ngIf"], [1, "modal-footer", 2, "display", "flex", "justify-content", "space-between", "align-items", "center"], ["type", "button", "class", "btn-rechazar-solicitud", 3, "disabled", "click", 4, "ngIf"], [2, "display", "flex", "gap", "8px"], [1, "modal-alert", "alert-danger"], [1, "doc-preview-box"], [1, "doc-preview-header"], [1, "preview-badge", "badge-target", "font-mono"], [1, "preview-amount"], [1, "doc-preview-body"], ["class", "grupo-pill grupo-missing", 4, "ngIf"], ["class", "preview-status status-check", 4, "ngIf"], [1, "grupo-pill"], [1, "grupo-pill", "grupo-missing"], [1, "preview-status", "status-check"], [1, "solicitud-anulacion-alerta"], [1, "modal-info-box"], [1, "candidatos-filter-box"], ["type", "text", "aria-label", "Filtrar documentos candidatos del grupo", "placeholder", "Filtrar comprobantes del grupo (tipo, n\xFAmero, fecha, importe)...", 1, "form-control", 3, "ngModelChange", "ngModel"], [1, "candidatos-count"], ["class", "candidatos-list", 4, "ngIf"], [1, "candidatos-list"], ["type", "button", "class", "candidato-item", 3, "selected", "disabled", "click", 4, "ngFor", "ngForOf"], ["type", "button", 1, "candidato-item", 3, "click", "disabled"], [1, "candidato-main"], [1, "preview-badge", "badge-anulador", "font-mono"], [1, "candidato-meta"], [1, "candidato-right"], [1, "candidato-amount"], [1, "candidato-select-hint"], [1, "doc-preview-box", "preview-anulador"], [1, "modal-summary-card", "mt-3"], [1, "summary-relation"], [1, "summary-doc", "font-mono"], [1, "summary-arrow"], [1, "summary-doc", "anulador", "font-mono"], [1, "summary-hint"], ["type", "button", 1, "btn-rechazar-solicitud", 3, "click", "disabled"], [1, "modal-backdrop", 3, "click"], ["class", "modal-dialog modal-dialog-lg", 3, "click", 4, "ngIf"], [1, "modal-dialog", "modal-dialog-lg", 3, "click"], ["class", "solicitud-anulacion-alerta mb-3", 4, "ngIf"], [1, "modal-summary-card", "mb-3"], [1, "detalle-anulacion-grid", "mt-2"], [1, "detalle-field"], [1, "detalle-label"], [1, "detalle-val"], ["class", "text-muted", 4, "ngIf"], [1, "modal-footer", 2, "display", "flex", "justify-content", "space-between", "align-items", "center", "gap", "10px", "flex-wrap", "wrap"], [2, "display", "flex", "gap", "8px", "flex-wrap", "wrap"], ["type", "button", 1, "btn-table-revert", 3, "click", "disabled"], ["type", "button", 1, "btn-secondary", 3, "click", "disabled"], [1, "solicitud-anulacion-alerta", "mb-3"], ["class", "preview-amount", 4, "ngIf"], [1, "filter-bar"], [1, "filter-input-wrapper"], ["type", "text", "placeholder", "Buscar por referencia (comprobante, c\xF3digo cobertura, etc.)...", 1, "form-control", 3, "ngModelChange", "keyup.enter", "ngModel"], ["title", "Ordenar por Fecha y Hora", 1, "sortable-col", 2, "width", "160px", 3, "click"], ["title", "Ordenar por Operaci\xF3n", 1, "sortable-col", 3, "click"], ["title", "Ordenar por Referencia", 1, "sortable-col", 3, "click"], ["title", "Ordenar por Valor Anterior", 1, "sortable-col", 3, "click"], ["title", "Ordenar por Valor Nuevo", 1, "sortable-col", 3, "click"], ["title", "Ordenar por Usuario", 1, "sortable-col", 2, "width", "140px", 3, "click"], ["colspan", "6", 1, "text-center", "py-4"], [1, "op-badge"], [1, "font-bold"], [1, "text-success", "font-bold"], [1, "user-pill"], [1, "modal-backdrop", "modal-backdrop-success", 3, "click"], [1, "modal-dialog", "modal-dialog-success", 3, "click"], [1, "modal-success-header"], ["type", "button", "title", "Cerrar", 1, "modal-close", 3, "click"], [1, "modal-success-body"], [1, "modal-success-icon-wrap"], [1, "modal-success-icon"], [1, "modal-success-title"], [1, "modal-success-message", 3, "innerHTML"], [1, "modal-success-footer"], ["type", "button", "autofocus", "", 1, "btn-success-modal", 3, "click"], [1, "modal-dialog", 3, "click"], ["class", "doc-preview-box", "style", "margin-bottom: 1rem;", 4, "ngIf"], ["rows", "3", "placeholder", "Indique las razones por las cuales no corresponde anular este comprobante...", 1, "form-control", 3, "ngModelChange", "ngModel"], [1, "btn-warning-rechazo", 3, "click", "disabled"], [1, "doc-preview-box", 2, "margin-bottom", "1rem"], ["rows", "3", "placeholder", "Indique por qu\xE9 corresponde mantener anulado este comprobante...", 1, "form-control", 3, "ngModelChange", "ngModel"]], template: function GestionContableComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "div", 0)(1, "div", 1)(2, "div", 2)(3, "h1", 3);
      \u0275\u0275text(4, "Gesti\xF3n Contable");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(5, "p", 4);
      \u0275\u0275text(6, "Parametrizaci\xF3n, correcciones y ajustes operativos de contadur\xEDa");
      \u0275\u0275elementEnd()()();
      \u0275\u0275template(7, GestionContableComponent_div_7_Template, 7, 1, "div", 5)(8, GestionContableComponent_div_8_Template, 7, 1, "div", 6);
      \u0275\u0275elementStart(9, "div", 7)(10, "button", 8);
      \u0275\u0275listener("click", function GestionContableComponent_Template_button_click_10_listener() {
        return ctx.seleccionarSubSolapa("coberturas");
      });
      \u0275\u0275text(11, " Nombres de Coberturas ");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "button", 8);
      \u0275\u0275listener("click", function GestionContableComponent_Template_button_click_12_listener() {
        return ctx.seleccionarSubSolapa("periodos");
      });
      \u0275\u0275text(13, " Per\xEDodos de Facturas ");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(14, "button", 8);
      \u0275\u0275listener("click", function GestionContableComponent_Template_button_click_14_listener() {
        return ctx.seleccionarSubSolapa("prestaciones");
      });
      \u0275\u0275text(15, " Prestaciones a No Considerar ");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(16, "button", 8);
      \u0275\u0275listener("click", function GestionContableComponent_Template_button_click_16_listener() {
        return ctx.seleccionarSubSolapa("anuladas");
      });
      \u0275\u0275text(17, " Documentos Anulados ");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(18, "button", 8);
      \u0275\u0275listener("click", function GestionContableComponent_Template_button_click_18_listener() {
        return ctx.seleccionarSubSolapa("historial");
      });
      \u0275\u0275text(19, " Historial de Cambios ");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(20, "div", 9);
      \u0275\u0275template(21, GestionContableComponent_div_21_Template, 44, 23, "div", 10)(22, GestionContableComponent_div_22_Template, 13, 3, "div", 11)(23, GestionContableComponent_div_23_Template, 47, 7, "div", 10)(24, GestionContableComponent_div_24_Template, 60, 30, "div", 10)(25, GestionContableComponent_div_25_Template, 13, 2, "div", 11)(26, GestionContableComponent_div_26_Template, 124, 35, "div", 10)(27, GestionContableComponent_div_27_Template, 77, 20, "div", 11)(28, GestionContableComponent_div_28_Template, 2, 1, "div", 12)(29, GestionContableComponent_div_29_Template, 52, 38, "div", 10);
      \u0275\u0275elementEnd();
      \u0275\u0275template(30, GestionContableComponent_div_30_Template, 15, 2, "div", 13)(31, GestionContableComponent_div_31_Template, 20, 6, "div", 12)(32, GestionContableComponent_div_32_Template, 20, 6, "div", 12);
      \u0275\u0275elementEnd();
    }
    if (rf & 2) {
      \u0275\u0275advance(7);
      \u0275\u0275property("ngIf", ctx.mensajeExito);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.mensajeError);
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.subSolapaActiva === "coberturas");
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.subSolapaActiva === "periodos");
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.subSolapaActiva === "prestaciones");
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.subSolapaActiva === "anuladas");
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.subSolapaActiva === "historial");
      \u0275\u0275advance(3);
      \u0275\u0275property("ngIf", ctx.subSolapaActiva === "coberturas");
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.modalCoberturaVisible);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.subSolapaActiva === "periodos");
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.subSolapaActiva === "prestaciones");
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.modalPrestacionVisible);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.subSolapaActiva === "anuladas");
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.modalAnulacionVisible);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.modalDetalleAnulacionVisible);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.subSolapaActiva === "historial");
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.modalExitoVisible);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.modalRechazoVisible);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.modalRechazoReversionVisible);
    }
  }, dependencies: [CommonModule, NgForOf, NgIf, FormsModule, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, NumberValueAccessor, SelectControlValueAccessor, RadioControlValueAccessor, NgControlStatus, NgModel], styles: ['\n.gestion-contable-container[_ngcontent-%COMP%] {\n  padding: 1.5rem 2rem;\n  max-width: 1400px;\n  margin: 0 auto;\n}\n.header-section[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  margin-bottom: 1.5rem;\n  border-bottom: 1px solid var(--border-color, #e2e8f0);\n  padding-bottom: 1rem;\n}\n.main-title[_ngcontent-%COMP%] {\n  font-size: 1.75rem;\n  font-weight: 700;\n  color: var(--text-primary, #1e293b);\n  margin: 0;\n}\n.subtitle[_ngcontent-%COMP%] {\n  font-size: 0.95rem;\n  color: var(--text-secondary, #64748b);\n  margin-top: 0.25rem;\n}\n.alert-banner[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  padding: 0.85rem 1.25rem;\n  border-radius: 8px;\n  margin-bottom: 1.25rem;\n  font-size: 0.95rem;\n  animation: _ngcontent-%COMP%_fadeIn 0.3s ease;\n}\n.alert-success[_ngcontent-%COMP%] {\n  background-color: #ecfdf5;\n  color: #065f46;\n  border: 1px solid #a7f3d0;\n}\n.alert-danger[_ngcontent-%COMP%] {\n  background-color: #fef2f2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n.alert-icon[_ngcontent-%COMP%] {\n  font-weight: bold;\n  font-size: 1.1rem;\n}\n.alert-text[_ngcontent-%COMP%] {\n  flex: 1;\n}\n.alert-close[_ngcontent-%COMP%] {\n  background: none;\n  border: none;\n  color: inherit;\n  font-size: 1rem;\n  cursor: pointer;\n  padding: 0 0.25rem;\n  opacity: 0.7;\n}\n.alert-close[_ngcontent-%COMP%]:hover {\n  opacity: 1;\n}\n.subtabs-bar[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 0.75rem;\n  margin-bottom: 1.5rem;\n  border-bottom: 2px solid var(--border-color, #e2e8f0);\n  padding-bottom: 0.5rem;\n  overflow-x: auto;\n}\n.subtab-btn[_ngcontent-%COMP%] {\n  background: transparent;\n  border: none;\n  padding: 0.65rem 1.25rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  color: var(--text-secondary, #64748b);\n  border-radius: 8px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  white-space: nowrap;\n}\n.subtab-btn[_ngcontent-%COMP%]:hover {\n  background: var(--bg-hover, #f1f5f9);\n  color: var(--text-primary, #0f172a);\n}\n.subtab-btn.active[_ngcontent-%COMP%] {\n  background: var(--primary-color, #2563eb);\n  color: #ffffff;\n  box-shadow: 0 2px 4px rgba(37, 99, 235, 0.25);\n}\n.panel-card[_ngcontent-%COMP%] {\n  background: var(--bg-card, #ffffff);\n  border: 1px solid var(--border-color, #e2e8f0);\n  border-radius: 12px;\n  padding: 1.75rem;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);\n}\n.panel-header[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  gap: 1.5rem;\n  margin-bottom: 1.5rem;\n  flex-wrap: wrap;\n}\n.panel-header-info[_ngcontent-%COMP%] {\n  flex: 1;\n  min-width: 250px;\n}\n.panel-header[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  font-size: 1.25rem;\n  font-weight: 700;\n  color: var(--text-primary, #1e293b);\n  margin: 0;\n}\n.panel-desc[_ngcontent-%COMP%] {\n  font-size: 0.9rem;\n  color: var(--text-secondary, #64748b);\n  margin-top: 0.35rem;\n}\n.btn-exportar-excel[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.5rem;\n  background-color: #107c41;\n  color: #ffffff;\n  border: 1px solid #0e6b37;\n  padding: 0.6rem 1.15rem;\n  border-radius: 8px;\n  font-size: 0.875rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n  box-shadow: 0 1px 2px rgba(16, 124, 65, 0.2);\n}\n.btn-exportar-excel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #0e6b37;\n  border-color: #0b532b;\n  box-shadow: 0 2px 6px rgba(16, 124, 65, 0.3);\n  transform: translateY(-1px);\n}\n.btn-exportar-excel[_ngcontent-%COMP%]:active:not(:disabled) {\n  transform: translateY(0);\n}\n.btn-exportar-excel[_ngcontent-%COMP%]:disabled {\n  opacity: 0.55;\n  cursor: not-allowed;\n  transform: none;\n}\n.panel-header-actions[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  flex-wrap: wrap;\n}\n.btn-anular-doc[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.5rem;\n  background-color: #dc2626;\n  color: #ffffff;\n  border: 1px solid #b91c1c;\n  padding: 0.6rem 1.15rem;\n  border-radius: 8px;\n  font-size: 0.875rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n  box-shadow: 0 1px 2px rgba(220, 38, 38, 0.2);\n}\n.btn-anular-doc[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #b91c1c;\n  border-color: #991b1b;\n  box-shadow: 0 2px 6px rgba(220, 38, 38, 0.3);\n  transform: translateY(-1px);\n}\n.btn-anular-doc[_ngcontent-%COMP%]:active:not(:disabled) {\n  transform: translateY(0);\n}\n.btn-anular-doc[_ngcontent-%COMP%]:disabled {\n  opacity: 0.55;\n  cursor: not-allowed;\n  transform: none;\n}\n.icon-excel[_ngcontent-%COMP%] {\n  width: 16px;\n  height: 16px;\n  flex-shrink: 0;\n}\n.search-box-card[_ngcontent-%COMP%] {\n  background: var(--bg-subtle, #f8fafc);\n  border: 1px solid var(--border-color, #e2e8f0);\n  border-radius: 10px;\n  padding: 1.25rem;\n  margin-bottom: 1.5rem;\n}\n.search-box-card[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n.search-box-label[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-secondary, #475569);\n  margin-bottom: 0.45rem;\n}\n.search-box-card[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%] {\n  font-size: 1rem;\n  font-weight: 600;\n  color: var(--text-primary, #1e293b);\n  margin-top: 0;\n  margin-bottom: 0.85rem;\n}\n.search-input-group[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 0.75rem;\n  max-width: 600px;\n  margin-top: 0.5rem;\n}\n.form-control[_ngcontent-%COMP%] {\n  padding: 0.6rem 0.85rem;\n  border: 1px solid var(--border-color, #cbd5e1);\n  border-radius: 6px;\n  font-size: 0.95rem;\n  background-color: var(--bg-input, #ffffff);\n  color: var(--text-primary, #0f172a);\n  transition: border-color 0.15s ease;\n}\n.form-control[_ngcontent-%COMP%]:focus {\n  outline: none;\n  border-color: var(--primary-color, #2563eb);\n  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);\n}\n.input-large[_ngcontent-%COMP%] {\n  width: 100%;\n  max-width: 650px;\n}\n.doc-search-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 120px 95px 155px minmax(200px, 1fr) auto;\n  gap: 1rem 1.25rem;\n  align-items: end;\n  max-width: 880px;\n  width: 100%;\n}\n.doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%] {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n}\n.form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-secondary, #475569);\n  margin-bottom: 0.4rem;\n}\n.doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  white-space: nowrap;\n}\n.doc-search-grid[_ngcontent-%COMP%]   .form-control[_ngcontent-%COMP%] {\n  width: 100%;\n  min-width: 0;\n  height: 42px;\n  box-sizing: border-box;\n  padding: 0.5rem 0.85rem;\n}\n.doc-search-grid[_ngcontent-%COMP%]   select.form-control[_ngcontent-%COMP%] {\n  text-overflow: ellipsis;\n  cursor: pointer;\n}\n.form-group-btn[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-end;\n}\n.doc-search-grid[_ngcontent-%COMP%]   .form-group-btn[_ngcontent-%COMP%]   .btn-primary[_ngcontent-%COMP%] {\n  height: 42px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 0 1.4rem;\n}\n@media (max-width: 1024px) {\n  .doc-search-grid[_ngcontent-%COMP%] {\n    grid-template-columns: minmax(110px, 1fr) minmax(90px, 0.85fr) minmax(135px, 1.15fr) minmax(170px, 1.5fr);\n    max-width: 100%;\n  }\n  .doc-search-grid[_ngcontent-%COMP%]   .form-group-btn[_ngcontent-%COMP%] {\n    grid-column: 1 / -1;\n  }\n}\n@media (max-width: 768px) {\n  .doc-search-grid[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n  .doc-search-grid[_ngcontent-%COMP%]   .form-group-btn[_ngcontent-%COMP%]   .btn-primary[_ngcontent-%COMP%] {\n    width: 100%;\n  }\n}\n@media (max-width: 420px) {\n  .doc-search-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\nbutton[_ngcontent-%COMP%] {\n  font-family: inherit;\n}\n.btn-primary[_ngcontent-%COMP%] {\n  background-color: var(--primary-color, #2563eb);\n  color: #ffffff;\n  border: none;\n  padding: 0.65rem 1.25rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background 0.15s ease;\n  white-space: nowrap;\n}\n.btn-primary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #1d4ed8;\n}\n.btn-primary[_ngcontent-%COMP%]:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n.btn-success[_ngcontent-%COMP%] {\n  background-color: #10b981;\n  color: #ffffff;\n  border: none;\n  padding: 0.65rem 1.35rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background 0.15s ease;\n}\n.btn-success[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #059669;\n}\n.btn-danger[_ngcontent-%COMP%] {\n  background-color: #ef4444;\n  color: #ffffff;\n  border: none;\n  padding: 0.65rem 1.35rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background 0.15s ease;\n}\n.btn-danger[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #dc2626;\n}\n.btn-secondary[_ngcontent-%COMP%] {\n  background-color: #94a3b8;\n  color: #ffffff;\n  border: none;\n  padding: 0.6rem 1.1rem;\n  font-size: 0.9rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n}\n.btn-secondary[_ngcontent-%COMP%]:hover {\n  background-color: #64748b;\n}\n.detail-card[_ngcontent-%COMP%] {\n  border: 1px solid var(--border-color, #e2e8f0);\n  background: var(--bg-card, #ffffff);\n  border-radius: 10px;\n  padding: 1.15rem 1.25rem;\n  margin-top: 0.85rem;\n  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);\n}\n.period-detail-card[_ngcontent-%COMP%] {\n  padding: 1rem 1.25rem;\n}\n.detail-row[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 2.5rem;\n  margin-bottom: 1.25rem;\n}\n.detail-field[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 0.35rem;\n}\n.field-label[_ngcontent-%COMP%] {\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-secondary, #64748b);\n  text-transform: uppercase;\n  letter-spacing: 0.5px;\n}\n.field-value[_ngcontent-%COMP%] {\n  font-size: 1.05rem;\n  color: var(--text-primary, #0f172a);\n}\n.form-group-edit[_ngcontent-%COMP%] {\n  margin-top: 1.25rem;\n}\n.form-group-edit[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 0.9rem;\n  font-weight: 600;\n  color: var(--text-primary, #1e293b);\n  margin-bottom: 0.5rem;\n}\n.field-hint[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 0.8rem;\n  color: var(--text-secondary, #64748b);\n  margin-top: 0.35rem;\n}\n.actions-bar[_ngcontent-%COMP%] {\n  margin-top: 1.5rem;\n  display: flex;\n  justify-content: flex-end;\n}\n.doc-banner[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  border-bottom: 1px solid var(--border-color, #e2e8f0);\n  padding-bottom: 0.65rem;\n  margin-bottom: 0.75rem;\n}\n.doc-badge[_ngcontent-%COMP%] {\n  background-color: rgba(37, 99, 235, 0.12);\n  color: #2563eb;\n  border: 1px solid rgba(37, 99, 235, 0.25);\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  font-weight: 700;\n  font-size: 0.875rem;\n  letter-spacing: 0.5px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n.doc-number[_ngcontent-%COMP%] {\n  font-size: 1.1rem;\n  font-weight: 700;\n  color: var(--text-primary, #1e293b);\n  margin-left: 0.75rem;\n}\n.doc-amount[_ngcontent-%COMP%] {\n  font-size: 1.25rem;\n  font-weight: 800;\n  color: #059669;\n}\n.doc-meta-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));\n  gap: 1rem;\n  background: var(--bg-subtle, #f8fafc);\n  padding: 0.75rem 1rem;\n  border-radius: 8px;\n  margin-bottom: 0.75rem;\n}\n.doc-meta-grid-3cols[_ngcontent-%COMP%] {\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n}\n.doc-meta-grid-3cols[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]:not(:first-child) {\n  border-left: 1px solid var(--border-color, #e2e8f0);\n  padding-left: 1rem;\n}\n.meta-item[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 0.25rem;\n}\n.meta-label[_ngcontent-%COMP%] {\n  font-size: 0.75rem;\n  font-weight: 600;\n  color: var(--text-secondary, #64748b);\n  text-transform: uppercase;\n  letter-spacing: 0.5px;\n}\n.meta-value[_ngcontent-%COMP%] {\n  font-size: 0.95rem;\n  color: var(--text-primary, #0f172a);\n  font-weight: 600;\n}\n.doc-action-row[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: row;\n  align-items: center;\n  justify-content: space-between;\n  gap: 1rem;\n  padding-top: 0.35rem;\n  margin-top: 0.5rem;\n}\n.action-input-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  flex-shrink: 0;\n}\n.action-label[_ngcontent-%COMP%] {\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-primary, #1e293b);\n  margin-bottom: 0;\n  white-space: nowrap;\n}\n.action-date-input[_ngcontent-%COMP%] {\n  width: auto;\n  min-width: 155px;\n  height: 38px;\n  padding: 0.35rem 0.65rem;\n}\n.action-hint-group[_ngcontent-%COMP%] {\n  flex: 1;\n  padding: 0 0.5rem;\n}\n.action-hint-group[_ngcontent-%COMP%]   .field-hint[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 0.8rem;\n  line-height: 1.35;\n  color: #64748b;\n}\n.imputacion-badge[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  font-family: monospace;\n  font-size: 0.8rem;\n  font-weight: 600;\n  padding: 0.25rem 0.6rem;\n  border-radius: 6px;\n  background: rgba(16, 185, 129, 0.12);\n  color: #10b981;\n  border: 1px solid rgba(16, 185, 129, 0.35);\n  white-space: nowrap;\n}\n.action-btn-group[_ngcontent-%COMP%] {\n  margin-left: auto;\n  flex-shrink: 0;\n}\n.action-btn-group[_ngcontent-%COMP%]   .btn-success[_ngcontent-%COMP%] {\n  height: 38px;\n  display: inline-flex;\n  align-items: center;\n  gap: 0.5rem;\n  white-space: nowrap;\n  padding: 0 1.25rem;\n  font-size: 0.875rem;\n  font-weight: 600;\n}\n@media (max-width: 840px) {\n  .doc-meta-grid-3cols[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .doc-meta-grid-3cols[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]:not(:first-child) {\n    border-left: none;\n    padding-left: 0;\n    border-top: 1px solid var(--border-color, #e2e8f0);\n    padding-top: 0.5rem;\n  }\n  .doc-action-row[_ngcontent-%COMP%] {\n    flex-direction: column;\n    align-items: stretch;\n  }\n  .action-btn-group[_ngcontent-%COMP%] {\n    margin-left: 0;\n  }\n  .action-btn-group[_ngcontent-%COMP%]   .btn-success[_ngcontent-%COMP%] {\n    width: 100%;\n    justify-content: center;\n  }\n}\n.badge-code[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  border: 1px solid #cbd5e1;\n  padding: 0.2rem 0.5rem;\n  border-radius: 4px;\n  font-family: monospace;\n  font-size: 0.95rem;\n}\n.badge-corrected[_ngcontent-%COMP%] {\n  color: #2563eb;\n  font-weight: 700;\n}\n.alias-custom[_ngcontent-%COMP%] {\n  font-weight: 600;\n  color: var(--text-primary, #0f172a);\n}\n.badge-custom-pill[_ngcontent-%COMP%] {\n  background-color: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n  font-size: 0.75rem;\n  font-weight: 600;\n  padding: 0.15rem 0.5rem;\n  border-radius: 9999px;\n  margin-left: 0.4rem;\n  display: inline-block;\n  vertical-align: middle;\n}\n.status-badge[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 125px;\n  box-sizing: border-box;\n  padding: 0.35rem 0.85rem;\n  border-radius: 20px;\n  font-size: 0.85rem;\n  font-weight: 700;\n  text-align: center;\n}\n.badge-considerar[_ngcontent-%COMP%] {\n  background-color: #d1fae5;\n  color: #065f46;\n  border: 1px solid #a7f3d0;\n}\n.badge-no-considerar[_ngcontent-%COMP%] {\n  background-color: #fee2e2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n.op-badge[_ngcontent-%COMP%] {\n  background-color: #e0f2fe;\n  color: #0369a1;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  font-size: 0.8rem;\n  font-weight: 600;\n}\n.user-pill[_ngcontent-%COMP%] {\n  background-color: #f1f5f9;\n  color: #334155;\n  padding: 0.2rem 0.5rem;\n  border-radius: 12px;\n  font-size: 0.85rem;\n  font-weight: 600;\n}\n.table-responsive[_ngcontent-%COMP%] {\n  overflow: clip;\n}\n[_nghost-%COMP%] {\n  --tabla-sticky-top: 64px;\n}\n.data-table[_ngcontent-%COMP%] {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.9rem;\n}\n.data-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  position: sticky;\n  top: var(--tabla-sticky-top);\n  z-index: 5;\n  background-color: var(--bg-subtle, #f8fafc);\n  color: var(--text-secondary, #475569);\n  padding: 0.75rem 1rem;\n  font-weight: 600;\n  text-align: left;\n  border-bottom: 2px solid var(--border-color, #e2e8f0);\n  box-shadow: inset 0 -2px 0 var(--border-color, #e2e8f0);\n}\n@media (max-width: 900px) {\n  .table-responsive[_ngcontent-%COMP%] {\n    overflow-x: auto;\n    overflow-y: hidden;\n  }\n  .data-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n    position: static;\n  }\n}\n.data-table[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  padding: 0.75rem 1rem;\n  border-bottom: 1px solid var(--border-color, #f1f5f9);\n  color: var(--text-primary, #1e293b);\n  vertical-align: middle;\n}\n.data-table[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover {\n  background-color: var(--bg-hover, #f8fafc);\n}\n.btn-table-edit[_ngcontent-%COMP%] {\n  background-color: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n  padding: 0.35rem 0.75rem;\n  border-radius: 6px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n.btn-table-edit[_ngcontent-%COMP%]:hover {\n  background-color: #dbeafe;\n}\n.btn-table-revert[_ngcontent-%COMP%] {\n  background-color: #ecfdf5;\n  color: #047857;\n  border: 1px solid #a7f3d0;\n  padding: 0.35rem 0.75rem;\n  border-radius: 6px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  cursor: pointer;\n}\n.btn-table-revert[_ngcontent-%COMP%]:hover {\n  background-color: #d1fae5;\n}\n.pagination-bar[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  margin-top: 1rem;\n  padding-top: 0.75rem;\n  border-top: 1px solid var(--border-color, #e2e8f0);\n}\n.pagination-info[_ngcontent-%COMP%] {\n  font-size: 0.85rem;\n  color: var(--text-secondary, #64748b);\n}\n.pagination-buttons[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 0.5rem;\n}\n.btn-page[_ngcontent-%COMP%] {\n  background: var(--bg-card, #ffffff);\n  border: 1px solid var(--border-color, #cbd5e1);\n  padding: 0.4rem 0.85rem;\n  border-radius: 6px;\n  font-size: 0.85rem;\n  cursor: pointer;\n}\n.btn-page[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: var(--bg-hover, #f1f5f9);\n}\n.btn-page[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.filter-bar[_ngcontent-%COMP%] {\n  margin-bottom: 1rem;\n}\n.filter-bar.filter-bar-prestaciones[_ngcontent-%COMP%] {\n  width: 100%;\n  margin-bottom: 1.25rem;\n}\n.filter-input-wrapper[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 0.75rem;\n  max-width: 600px;\n}\n.filter-input-wrapper.filter-prestaciones-wrapper[_ngcontent-%COMP%] {\n  max-width: 100%;\n  width: 100%;\n  flex-wrap: wrap;\n  align-items: center;\n}\n.filter-text-input[_ngcontent-%COMP%] {\n  flex: 1 1 280px;\n  min-width: 240px;\n}\n.filter-input-wrapper.filter-prestaciones-wrapper[_ngcontent-%COMP%]   .filter-text-input[_ngcontent-%COMP%] {\n  flex: 1 1 320px;\n  min-width: 220px;\n}\n.filter-estado-select[_ngcontent-%COMP%] {\n  flex: 0 0 200px;\n  min-width: 180px;\n  cursor: pointer;\n}\n.filter-input-wrapper.filter-prestaciones-wrapper[_ngcontent-%COMP%]   .filter-estado-select[_ngcontent-%COMP%] {\n  flex: 0 0 215px;\n  min-width: 185px;\n  cursor: pointer;\n}\n.tabla-prestaciones[_ngcontent-%COMP%] {\n  table-layout: fixed;\n  width: 100%;\n}\n.tabla-prestaciones[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  padding: 0.5rem 0.75rem;\n  font-size: 0.85rem;\n}\n.tabla-prestaciones[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  padding: 0.35rem 0.75rem;\n  font-size: 0.85rem;\n  line-height: 1.25;\n}\n.tabla-prestaciones[_ngcontent-%COMP%]   td.col-descripcion[_ngcontent-%COMP%] {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.tabla-prestaciones[_ngcontent-%COMP%]   .status-badge[_ngcontent-%COMP%] {\n  padding: 0.18rem 0.65rem;\n  font-size: 0.78rem;\n  min-width: 110px;\n  line-height: 1.2;\n}\n.tabla-prestaciones[_ngcontent-%COMP%]   .badge-code[_ngcontent-%COMP%] {\n  padding: 0.12rem 0.45rem;\n  font-size: 0.82rem;\n}\n.tabla-prestaciones[_ngcontent-%COMP%]   .btn-table-edit[_ngcontent-%COMP%] {\n  padding: 0.2rem 0.65rem;\n  font-size: 0.8rem;\n  line-height: 1.2;\n}\n.modal-backdrop[_ngcontent-%COMP%] {\n  position: fixed;\n  top: 0;\n  left: 0;\n  width: 100vw;\n  height: 100vh;\n  background-color: rgba(0, 0, 0, 0.5);\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  z-index: 1000;\n  animation: _ngcontent-%COMP%_fadeIn 0.2s ease;\n}\n.modal-dialog[_ngcontent-%COMP%] {\n  background: var(--bg-card, #ffffff);\n  border-radius: 12px;\n  width: 100%;\n  max-width: 520px;\n  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);\n  overflow: hidden;\n}\n.modal-header[_ngcontent-%COMP%] {\n  padding: 1.25rem 1.5rem;\n  border-bottom: 1px solid var(--border-color, #e2e8f0);\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.modal-header[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.15rem;\n  color: var(--text-primary, #1e293b);\n}\n.modal-close[_ngcontent-%COMP%] {\n  background: none;\n  border: none;\n  font-size: 1.2rem;\n  cursor: pointer;\n  color: var(--text-secondary, #64748b);\n}\n.modal-body[_ngcontent-%COMP%] {\n  padding: 1.5rem;\n  color: var(--text-primary, #1e293b);\n  font-size: 0.95rem;\n}\n.modal-footer[_ngcontent-%COMP%] {\n  padding: 1rem 1.5rem;\n  border-top: 1px solid var(--border-color, #e2e8f0);\n  display: flex;\n  justify-content: flex-end;\n  gap: 0.75rem;\n  background: var(--bg-subtle, #f8fafc);\n}\n.radio-options[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 0.75rem;\n  margin-top: 0.5rem;\n}\n.radio-card[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  padding: 0.85rem 1rem;\n  border: 2px solid var(--border-color, #e2e8f0);\n  border-radius: 8px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n.radio-card[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  margin-right: 0.5rem;\n}\n.radio-card.selected[_ngcontent-%COMP%] {\n  border-color: var(--primary-color, #2563eb);\n  background-color: #eff6ff;\n}\n.radio-title[_ngcontent-%COMP%] {\n  font-weight: 700;\n  margin-bottom: 0.2rem;\n}\n.radio-desc[_ngcontent-%COMP%] {\n  font-size: 0.85rem;\n  color: var(--text-secondary, #64748b);\n}\n.fade-in[_ngcontent-%COMP%] {\n  animation: _ngcontent-%COMP%_fadeIn 0.25s ease;\n}\n@keyframes _ngcontent-%COMP%_fadeIn {\n  from {\n    opacity: 0;\n    transform: translateY(4px);\n  }\n  to {\n    opacity: 1;\n    transform: translateY(0);\n  }\n}\n.mt-3[_ngcontent-%COMP%] {\n  margin-top: 1rem;\n}\n.mt-4[_ngcontent-%COMP%] {\n  margin-top: 1.5rem;\n}\n.mt-5[_ngcontent-%COMP%] {\n  margin-top: 2rem;\n}\n.font-bold[_ngcontent-%COMP%] {\n  font-weight: 700;\n}\n.text-muted[_ngcontent-%COMP%] {\n  color: var(--text-secondary, #64748b);\n}\n.text-success[_ngcontent-%COMP%] {\n  color: #059669;\n}\n[data-theme="dark"][_nghost-%COMP%], [data-theme="dark"]   [_nghost-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .gestion-contable-container[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .gestion-contable-container[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .gestion-contable-container[_ngcontent-%COMP%] {\n  color: #f1f5f9;\n}\n[data-theme="dark"][_nghost-%COMP%]   .header-section[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .header-section[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .header-section[_ngcontent-%COMP%] {\n  border-bottom-color: #334155;\n}\n[data-theme="dark"][_nghost-%COMP%]   .main-title[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .main-title[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .main-title[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .subtitle[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .subtitle[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .subtitle[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .subtabs-bar[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .subtabs-bar[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .subtabs-bar[_ngcontent-%COMP%] {\n  border-bottom-color: #334155;\n}\n[data-theme="dark"][_nghost-%COMP%]   .subtab-btn[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .subtab-btn[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .subtab-btn[_ngcontent-%COMP%] {\n  color: #94a3b8;\n  background: transparent;\n}\n[data-theme="dark"][_nghost-%COMP%]   .subtab-btn[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .subtab-btn[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .subtab-btn[_ngcontent-%COMP%]:hover {\n  background: #334155;\n  color: #f8fafc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .subtab-btn.active[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .subtab-btn.active[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .subtab-btn.active[_ngcontent-%COMP%] {\n  background: #2563eb;\n  color: #ffffff;\n  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.45);\n}\n[data-theme="dark"][_nghost-%COMP%]   .panel-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .panel-card[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .panel-card[_ngcontent-%COMP%] {\n  background-color: #1e293b !important;\n  border-color: #334155 !important;\n  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.4) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .panel-header[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .panel-header[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .panel-header[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .panel-desc[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .panel-desc[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .panel-desc[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .form-control[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   select.form-control[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   select.form-control[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   input.form-control[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   input.form-control[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .form-control[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   select.form-control[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   input.form-control[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  background-color: #0b1120 !important;\n  border: 1px solid #475569 !important;\n  color: #f8fafc !important;\n  color-scheme: dark;\n}\n[data-theme="dark"][_nghost-%COMP%]   select.form-control[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   select.form-control[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   select.form-control[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .form-control[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   select.form-control[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   select.form-control[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   input.form-control[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   input.form-control[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   .form-control[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   select.form-control[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   input.form-control[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]:focus {\n  border-color: #38bdf8 !important;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.25) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control[_ngcontent-%COMP%]::placeholder, [data-theme="dark"]   [_nghost-%COMP%]   .form-control[_ngcontent-%COMP%]::placeholder, \n[data-theme="dark"][_nghost-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, [data-theme="dark"]   [_nghost-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, \n[data-theme="dark"][_nghost-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, [data-theme="dark"]   [_nghost-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, \n[data-theme="dark"][_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, [data-theme="dark"]   [_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, \n[data-theme=dark][_ngcontent-%COMP%]   .form-control[_ngcontent-%COMP%]::placeholder, \n[data-theme=dark][_ngcontent-%COMP%]   .filter-input-wrapper[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, \n[data-theme=dark][_ngcontent-%COMP%]   .search-input-group[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder, \n[data-theme=dark][_ngcontent-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-primary[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-primary[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-primary[_ngcontent-%COMP%] {\n  background-color: #2563eb !important;\n  color: #ffffff !important;\n  border: none !important;\n  box-shadow: 0 2px 6px rgba(37, 99, 235, 0.35);\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-primary[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-primary[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme=dark][_ngcontent-%COMP%]   .btn-primary[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #1d4ed8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-secondary[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-secondary[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-secondary[_ngcontent-%COMP%] {\n  background-color: #334155 !important;\n  color: #cbd5e1 !important;\n  border: 1px solid #475569 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-secondary[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .btn-secondary[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .btn-secondary[_ngcontent-%COMP%]:hover {\n  background-color: #475569 !important;\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .table-responsive[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .table-responsive[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .table-responsive[_ngcontent-%COMP%] {\n  background-color: #1e293b !important;\n  border: 1px solid #334155 !important;\n  border-radius: 8px;\n  overflow: clip;\n}\n@media (max-width: 900px) {\n  [data-theme="dark"][_nghost-%COMP%]   .table-responsive[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .table-responsive[_ngcontent-%COMP%], \n   [data-theme=dark][_ngcontent-%COMP%]   .table-responsive[_ngcontent-%COMP%] {\n    overflow-x: auto;\n    overflow-y: hidden;\n  }\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%] {\n  background-color: #1e293b !important;\n  border-collapse: collapse !important;\n  border-spacing: 0 !important;\n  border: none !important;\n  width: 100%;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   thead[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  color: #e2e8f0 !important;\n  border-bottom: 2px solid #334155 !important;\n  border-top: none !important;\n  border-left: none !important;\n  border-right: none !important;\n  box-shadow: inset 0 -2px 0 #334155;\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%] {\n  background-color: #1e293b !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%] {\n  background-color: #1e293b !important;\n  transition: background-color 0.15s ease;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even), [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even), \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:nth-child(even) {\n  background-color: rgba(15, 23, 42, 0.45) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover {\n  background-color: rgba(51, 65, 85, 0.5) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover   td[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover   td[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover   td[_ngcontent-%COMP%] {\n  background-color: transparent !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  background-color: transparent !important;\n  color: #f1f5f9 !important;\n  border-bottom: 1px solid #334155 !important;\n  border-top: none !important;\n  border-left: none !important;\n  border-right: none !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:last-child   td[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:last-child   td[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:last-child   td[_ngcontent-%COMP%] {\n  border-bottom: none !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-secondary[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-secondary[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-secondary[_ngcontent-%COMP%] {\n  color: #cbd5e1 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.font-mono[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.font-mono[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td.font-mono[_ngcontent-%COMP%] {\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td[style*="text-align: right"].font-mono[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td[style*="text-align: right"].font-mono[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td[style*="text-align: right"][_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td[style*="text-align: right"][_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td[style*="text-align: right"].font-mono[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td[style*="text-align: right"][_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.font-bold[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.font-bold[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td.font-bold[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-muted[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-muted[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-muted[_ngcontent-%COMP%]   del[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-muted[_ngcontent-%COMP%]   del[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-muted[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-muted[_ngcontent-%COMP%]   del[_ngcontent-%COMP%] {\n  color: #cbd5e1 !important;\n  opacity: 0.95;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-success[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-success[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   td.text-success[_ngcontent-%COMP%] {\n  color: #e2e8f0 !important;\n  font-weight: 700 !important;\n}\n.alias-text[_ngcontent-%COMP%] {\n  font-weight: 600;\n  color: var(--text-primary, #0f172a);\n}\n[data-theme="dark"][_nghost-%COMP%]   .alias-text[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .alias-text[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .alias-custom[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .alias-custom[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .alias-text[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .alias-custom[_ngcontent-%COMP%] {\n  color: #ffffff !important;\n  font-weight: 600;\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-custom-pill[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-custom-pill[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .badge-custom-pill[_ngcontent-%COMP%] {\n  background-color: rgba(37, 99, 235, 0.25) !important;\n  color: #93c5fd !important;\n  border: 1px solid rgba(96, 165, 250, 0.4) !important;\n  padding: 0.15rem 0.55rem;\n  border-radius: 9999px;\n  font-size: 0.75rem;\n  font-weight: 600;\n  margin-left: 0.5rem;\n  display: inline-block;\n  vertical-align: middle;\n}\n[data-theme="dark"][_nghost-%COMP%]   .status-badge.badge-no-considerar[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .status-badge.badge-no-considerar[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .status-badge.badge-no-considerar[_ngcontent-%COMP%] {\n  background-color: rgba(127, 29, 29, 0.3) !important;\n  color: #f87171 !important;\n  border: 1px solid rgba(248, 113, 113, 0.35) !important;\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n[data-theme="dark"][_nghost-%COMP%]   .status-badge.badge-considerar[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .status-badge.badge-considerar[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .status-badge.badge-considerar[_ngcontent-%COMP%] {\n  background-color: rgba(6, 78, 59, 0.3) !important;\n  color: #34d399 !important;\n  border: 1px solid rgba(52, 211, 153, 0.35) !important;\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n[data-theme="dark"][_nghost-%COMP%]   .op-badge[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .op-badge[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .op-badge[_ngcontent-%COMP%] {\n  background-color: rgba(30, 58, 138, 0.4) !important;\n  color: #93c5fd !important;\n  border: 1px solid rgba(96, 165, 250, 0.3) !important;\n  font-weight: 600;\n  border-radius: 6px;\n  padding: 0.25rem 0.65rem;\n}\n[data-theme="dark"][_nghost-%COMP%]   .user-pill[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .user-pill[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .user-pill[_ngcontent-%COMP%] {\n  background-color: #334155 !important;\n  color: #ffffff !important;\n  border: 1px solid #475569 !important;\n  font-weight: 600;\n  border-radius: 12px;\n  padding: 0.2rem 0.6rem;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-table-edit[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-table-edit[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-table-edit[_ngcontent-%COMP%] {\n  background-color: rgba(51, 65, 85, 0.5) !important;\n  color: #60a5fa !important;\n  border: 1px solid rgba(96, 165, 250, 0.35) !important;\n  font-weight: 600;\n  padding: 0.35rem 0.75rem;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-table-edit[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .btn-table-edit[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .btn-table-edit[_ngcontent-%COMP%]:hover {\n  background-color: rgba(59, 130, 246, 0.25) !important;\n  color: #93c5fd !important;\n  border-color: #60a5fa !important;\n  transform: translateY(-1px);\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-table-revert[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-table-revert[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-table-revert[_ngcontent-%COMP%] {\n  background-color: rgba(51, 65, 85, 0.5) !important;\n  color: #34d399 !important;\n  border: 1px solid rgba(52, 211, 153, 0.35) !important;\n  font-weight: 600;\n  padding: 0.35rem 0.75rem;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-table-revert[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .btn-table-revert[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .btn-table-revert[_ngcontent-%COMP%]:hover {\n  background-color: rgba(16, 185, 129, 0.25) !important;\n  color: #6ee7b7 !important;\n  border-color: #34d399 !important;\n  transform: translateY(-1px);\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-code[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-code[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .badge-code[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  border-color: #334155 !important;\n  color: #93c5fd !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .text-muted[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .text-muted[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .text-muted[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .pagination-bar[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .pagination-bar[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .pagination-bar[_ngcontent-%COMP%] {\n  border-top-color: #334155 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .pagination-info[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .pagination-info[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .pagination-info[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-page[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  border-color: #334155 !important;\n  color: #f1f5f9 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme=dark][_ngcontent-%COMP%]   .btn-page[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #334155 !important;\n  border-color: #475569 !important;\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%]:disabled, [data-theme="dark"]   [_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%]:disabled, \n[data-theme=dark][_ngcontent-%COMP%]   .btn-page[_ngcontent-%COMP%]:disabled {\n  opacity: 0.35 !important;\n  border-color: #1e293b !important;\n  background-color: #0f172a !important;\n  color: #64748b !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-dialog[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-dialog[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-dialog[_ngcontent-%COMP%] {\n  background-color: #1e293b !important;\n  border: 1px solid #334155 !important;\n  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.6) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-header[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-header[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-header[_ngcontent-%COMP%] {\n  border-bottom-color: #334155 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-header[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-header[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-header[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-close[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-close[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-close[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-close[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .modal-close[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .modal-close[_ngcontent-%COMP%]:hover {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-body[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-body[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-body[_ngcontent-%COMP%] {\n  color: #f1f5f9 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-footer[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-footer[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-footer[_ngcontent-%COMP%] {\n  background-color: #162032 !important;\n  border-top-color: #334155 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .radio-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .radio-card[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .radio-card[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  border-color: #334155 !important;\n  color: #f1f5f9 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .radio-card[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .radio-card[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .radio-card[_ngcontent-%COMP%]:hover {\n  border-color: #475569 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .radio-card.selected[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .radio-card.selected[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .radio-card.selected[_ngcontent-%COMP%] {\n  border-color: #3b82f6 !important;\n  background-color: rgba(37, 99, 235, 0.18) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .radio-desc[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .radio-desc[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .radio-desc[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .search-box-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .search-box-card[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .search-box-card[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  border-color: #334155 !important;\n  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.45) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .search-box-card[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .search-box-card[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .search-box-label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .search-box-label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .search-box-card[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .search-box-label[_ngcontent-%COMP%] {\n  color: #e2e8f0 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .search-box-card[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .search-box-card[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .search-box-card[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .detail-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .detail-card[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .detail-card[_ngcontent-%COMP%] {\n  background-color: #172033 !important;\n  border-color: #334155 !important;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-banner[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-banner[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-banner[_ngcontent-%COMP%] {\n  border-bottom-color: #334155 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-badge[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-badge[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-badge[_ngcontent-%COMP%] {\n  background-color: rgba(30, 58, 138, 0.40) !important;\n  color: #60a5fa !important;\n  border: 1px solid rgba(59, 130, 246, 0.35) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-number[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-number[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-number[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-amount[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-amount[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-amount[_ngcontent-%COMP%] {\n  color: #34d399 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-meta-grid[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-meta-grid[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-meta-grid[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  border: 1px solid #334155 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-meta-grid-3cols[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]:not(:first-child), [data-theme="dark"]   [_nghost-%COMP%]   .doc-meta-grid-3cols[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]:not(:first-child), \n[data-theme=dark][_ngcontent-%COMP%]   .doc-meta-grid-3cols[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]:not(:first-child) {\n  border-left-color: #334155 !important;\n}\n@media (max-width: 840px) {\n  [data-theme="dark"][_nghost-%COMP%]   .doc-meta-grid-3cols[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]:not(:first-child), [data-theme="dark"]   [_nghost-%COMP%]   .doc-meta-grid-3cols[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]:not(:first-child), \n   [data-theme=dark][_ngcontent-%COMP%]   .doc-meta-grid-3cols[_ngcontent-%COMP%]   .meta-item[_ngcontent-%COMP%]:not(:first-child) {\n    border-top-color: #334155 !important;\n  }\n}\n[data-theme="dark"][_nghost-%COMP%]   .action-label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .action-label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .action-label[_ngcontent-%COMP%] {\n  color: #e2e8f0 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .action-hint-group[_ngcontent-%COMP%]   .field-hint[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .action-hint-group[_ngcontent-%COMP%]   .field-hint[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .action-hint-group[_ngcontent-%COMP%]   .field-hint[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-corrected[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-corrected[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .badge-corrected[_ngcontent-%COMP%] {\n  color: #60a5fa !important;\n  background-color: rgba(59, 130, 246, 0.15) !important;\n  padding: 0.15rem 0.5rem;\n  border-radius: 4px;\n}\n[data-theme="dark"][_nghost-%COMP%]   .meta-label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .meta-label[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .field-label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .field-label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .meta-label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .field-label[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .meta-value[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .meta-value[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .field-value[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .field-value[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .meta-value[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .field-value[_ngcontent-%COMP%] {\n  color: #f1f5f9 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .field-hint[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .field-hint[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .field-hint[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .form-group-edit[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .form-group-edit[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .form-group-edit[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  color: #e2e8f0 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .op-badge[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .op-badge[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .op-badge[_ngcontent-%COMP%] {\n  background-color: rgba(30, 58, 138, 0.4) !important;\n  color: #93c5fd !important;\n  border: 1px solid rgba(96, 165, 250, 0.35) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .user-pill[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .user-pill[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .user-pill[_ngcontent-%COMP%] {\n  background-color: #334155 !important;\n  color: #ffffff !important;\n  border: 1px solid #475569 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .alert-success[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .alert-success[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .alert-success[_ngcontent-%COMP%] {\n  background-color: rgba(16, 185, 129, 0.15) !important;\n  color: #34d399 !important;\n  border-color: rgba(52, 211, 153, 0.3) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .alert-danger[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .alert-danger[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .alert-danger[_ngcontent-%COMP%] {\n  background-color: rgba(239, 68, 68, 0.15) !important;\n  color: #f87171 !important;\n  border-color: rgba(248, 113, 113, 0.3) !important;\n}\n.badge-alias-tag[_ngcontent-%COMP%] {\n  display: inline-block;\n  margin-left: 0.5rem;\n  padding: 0.15rem 0.45rem;\n  font-size: 0.72rem;\n  font-weight: 600;\n  border-radius: 4px;\n  background-color: #e0f2fe;\n  color: #0284c7;\n  border: 1px solid #bae6fd;\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-alias-tag[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-alias-tag[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .badge-alias-tag[_ngcontent-%COMP%] {\n  background-color: rgba(2, 132, 199, 0.2) !important;\n  color: #38bdf8 !important;\n  border-color: rgba(56, 189, 248, 0.35) !important;\n}\n.data-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%] {\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n  white-space: nowrap;\n  transition: background-color 0.15s ease, color 0.15s ease;\n}\n.data-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%]:hover {\n  background-color: #f1f5f9 !important;\n  color: #0f172a;\n}\n.data-table[_ngcontent-%COMP%]   th.sortable-col.col-sorted[_ngcontent-%COMP%] {\n  background-color: #eff6ff !important;\n  color: #1d4ed8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%]:hover {\n  background-color: #1e293b !important;\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col.col-sorted[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col.col-sorted[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col.col-sorted[_ngcontent-%COMP%] {\n  background-color: #1e3a5f !important;\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%]   .sort-indicator.active[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%]   .sort-indicator.active[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   th.sortable-col[_ngcontent-%COMP%]   .sort-indicator.active[_ngcontent-%COMP%] {\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-exportar-excel[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-exportar-excel[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-exportar-excel[_ngcontent-%COMP%] {\n  background-color: #059669 !important;\n  border-color: #10b981 !important;\n  color: #ffffff !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-exportar-excel[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-exportar-excel[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme=dark][_ngcontent-%COMP%]   .btn-exportar-excel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #047857 !important;\n  border-color: #34d399 !important;\n  box-shadow: 0 2px 8px rgba(5, 150, 105, 0.4) !important;\n}\n.badge-doc-anulador[_ngcontent-%COMP%] {\n  display: inline-block;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  font-size: 0.8rem;\n  font-weight: 600;\n  background-color: #fef2f2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n.badge-doc-anulador.badge-vacio[_ngcontent-%COMP%] {\n  background-color: #f1f5f9;\n  color: #94a3b8;\n  border-color: #e2e8f0;\n}\n.modal-dialog-lg[_ngcontent-%COMP%] {\n  max-width: 940px;\n  width: 95%;\n  max-height: 92vh;\n  display: flex;\n  flex-direction: column;\n}\n.modal-dialog-lg[_ngcontent-%COMP%]   .modal-body[_ngcontent-%COMP%] {\n  overflow-y: auto;\n}\n.modal-doc-search-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 160px 90px 130px minmax(180px, 1fr) auto;\n  gap: 1.25rem;\n  align-items: flex-end;\n}\n.modal-doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%] {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n}\n.modal-doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-secondary, #475569);\n  margin-bottom: 0.4rem;\n  white-space: nowrap;\n}\n.modal-doc-search-grid[_ngcontent-%COMP%]   .form-control[_ngcontent-%COMP%] {\n  width: 100%;\n  box-sizing: border-box;\n  min-width: 0;\n}\n.modal-doc-search-grid[_ngcontent-%COMP%]   select.form-control[_ngcontent-%COMP%] {\n  text-overflow: ellipsis;\n}\n.modal-doc-search-grid[_ngcontent-%COMP%]   .form-group-btn[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-end;\n}\n.modal-doc-search-grid[_ngcontent-%COMP%]   .form-group-btn[_ngcontent-%COMP%]   .btn-primary[_ngcontent-%COMP%] {\n  padding: 0.65rem 1.6rem;\n  font-weight: 600;\n  white-space: nowrap;\n}\n@media (max-width: 840px) {\n  .modal-doc-search-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr 1fr;\n  }\n  .modal-doc-search-grid[_ngcontent-%COMP%]   .form-group-btn[_ngcontent-%COMP%] {\n    grid-column: span 2;\n  }\n  .modal-doc-search-grid[_ngcontent-%COMP%]   .form-group-btn[_ngcontent-%COMP%]   .btn-primary[_ngcontent-%COMP%] {\n    width: 100%;\n  }\n}\n.modal-intro[_ngcontent-%COMP%] {\n  font-size: 0.875rem;\n  color: var(--text-secondary, #64748b);\n  margin-bottom: 1.25rem;\n  line-height: 1.45;\n}\n.modal-section-card[_ngcontent-%COMP%] {\n  background: var(--bg-subtle, #f8fafc);\n  border: 1px solid var(--border-color, #e2e8f0);\n  border-radius: 10px;\n  padding: 1rem 1.25rem;\n}\n.modal-section-card[_ngcontent-%COMP%]   .section-title[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  font-size: 0.95rem;\n  font-weight: 700;\n  color: var(--text-primary, #0f172a);\n  margin: 0 0 0.85rem 0;\n}\n.step-num[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 22px;\n  height: 22px;\n  border-radius: 50%;\n  background: #2563eb;\n  color: #fff;\n  font-size: 0.75rem;\n  font-weight: 700;\n}\n.modal-alert[_ngcontent-%COMP%] {\n  margin-top: 0.75rem;\n  padding: 0.6rem 0.85rem;\n  border-radius: 6px;\n  font-size: 0.825rem;\n  font-weight: 500;\n}\n.modal-alert.alert-danger[_ngcontent-%COMP%] {\n  background-color: #fef2f2;\n  border: 1px solid #fecaca;\n  color: #b91c1c;\n}\n.doc-preview-box[_ngcontent-%COMP%] {\n  margin-top: 0.85rem;\n  padding: 0.75rem 1rem;\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n  border-radius: 8px;\n  display: flex;\n  flex-direction: column;\n  gap: 0.4rem;\n}\n.doc-preview-box.preview-anulador[_ngcontent-%COMP%] {\n  border-left: 4px solid #ef4444;\n}\n.doc-preview-header[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.preview-badge[_ngcontent-%COMP%] {\n  font-weight: 700;\n  font-size: 0.875rem;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  display: inline-block;\n  line-height: 1.25;\n}\n.badge-target[_ngcontent-%COMP%] {\n  background: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n}\n.badge-anulador[_ngcontent-%COMP%] {\n  background: #fef2f2;\n  color: #b91c1c;\n  border: 1px solid #fecaca;\n}\n.preview-amount[_ngcontent-%COMP%] {\n  font-size: 1rem;\n  font-weight: 700;\n  color: var(--text-primary, #0f172a);\n}\n.doc-preview-body[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 1.25rem;\n  font-size: 0.85rem;\n  color: var(--text-secondary, #475569);\n  align-items: center;\n}\n.preview-status[_ngcontent-%COMP%] {\n  font-weight: 600;\n  margin-left: auto;\n}\n.preview-status.status-check[_ngcontent-%COMP%] {\n  color: #059669;\n}\n.modal-summary-card[_ngcontent-%COMP%] {\n  background: #eff6ff;\n  border: 1px solid #bfdbfe;\n  border-radius: 10px;\n  padding: 1.15rem 1.25rem;\n  text-align: center;\n}\n.summary-relation[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.85rem;\n  font-weight: 700;\n  font-size: 0.95rem;\n  flex-wrap: wrap;\n}\n.summary-doc[_ngcontent-%COMP%] {\n  background: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n  padding: 0.35rem 0.85rem;\n  border-radius: 6px;\n  font-weight: 700;\n}\n.summary-doc.anulador[_ngcontent-%COMP%] {\n  background: #fef2f2;\n  color: #b91c1c;\n  border: 1px solid #fecaca;\n}\n.summary-arrow[_ngcontent-%COMP%] {\n  font-size: 0.85rem;\n  color: #475569;\n  text-transform: uppercase;\n  letter-spacing: 0.5px;\n  font-weight: 600;\n}\n.summary-hint[_ngcontent-%COMP%] {\n  margin: 0.65rem 0 0 0;\n  font-size: 0.825rem;\n  color: #1e3a8a;\n  line-height: 1.4;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-anular-doc[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-anular-doc[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-anular-doc[_ngcontent-%COMP%] {\n  background-color: #b91c1c !important;\n  border-color: #991b1b !important;\n  color: #ffffff !important;\n  box-shadow: 0 2px 6px rgba(185, 28, 28, 0.3) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-anular-doc[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-anular-doc[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme=dark][_ngcontent-%COMP%]   .btn-anular-doc[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #dc2626 !important;\n  border-color: #b91c1c !important;\n  box-shadow: 0 4px 10px rgba(220, 38, 38, 0.4) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-doc-anulador[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-doc-anulador[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .badge-doc-anulador[_ngcontent-%COMP%] {\n  background-color: rgba(239, 68, 68, 0.15) !important;\n  color: #fca5a5 !important;\n  border-color: rgba(239, 68, 68, 0.3) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-doc-anulador.badge-vacio[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-doc-anulador.badge-vacio[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .badge-doc-anulador.badge-vacio[_ngcontent-%COMP%] {\n  background-color: rgba(148, 163, 184, 0.1) !important;\n  color: #94a3b8 !important;\n  border-color: rgba(148, 163, 184, 0.2) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-danger[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-danger[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-danger[_ngcontent-%COMP%] {\n  background-color: #b91c1c !important;\n  border-color: #991b1b !important;\n  color: #ffffff !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-danger[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-danger[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme=dark][_ngcontent-%COMP%]   .btn-danger[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #dc2626 !important;\n  border-color: #b91c1c !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-intro[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-intro[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-intro[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-section-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-section-card[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-section-card[_ngcontent-%COMP%] {\n  background: #0f172a !important;\n  border-color: #334155 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-section-card[_ngcontent-%COMP%]   .section-title[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-section-card[_ngcontent-%COMP%]   .section-title[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-section-card[_ngcontent-%COMP%]   .section-title[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   .form-group[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  color: #cbd5e1 !important;\n  font-weight: 600;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  border: 1px solid #334155 !important;\n  color: #f8fafc !important;\n  color-scheme: dark;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%] {\n  background-color: #0f172a !important;\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n[data-theme=dark][_ngcontent-%COMP%]   .modal-doc-search-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]:focus {\n  border-color: #38bdf8 !important;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.25) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-preview-box[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-preview-box[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-preview-box[_ngcontent-%COMP%] {\n  background: #111827 !important;\n  border-color: #334155 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-preview-box.preview-anulador[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-preview-box.preview-anulador[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-preview-box.preview-anulador[_ngcontent-%COMP%] {\n  border-left: 4px solid #ef4444 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .preview-amount[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .preview-amount[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .preview-amount[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .preview-badge.badge-target[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .preview-badge.badge-target[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .summary-doc[_ngcontent-%COMP%]:not(.anulador), [data-theme="dark"]   [_nghost-%COMP%]   .summary-doc[_ngcontent-%COMP%]:not(.anulador), \n[data-theme=dark][_ngcontent-%COMP%]   .preview-badge.badge-target[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .summary-doc[_ngcontent-%COMP%]:not(.anulador) {\n  background-color: rgba(23, 37, 84, 0.6) !important;\n  border: 1px solid rgba(96, 165, 250, 0.45) !important;\n  color: #60a5fa !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .preview-badge.badge-anulador[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .preview-badge.badge-anulador[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .summary-doc.anulador[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .summary-doc.anulador[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .preview-badge.badge-anulador[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .summary-doc.anulador[_ngcontent-%COMP%] {\n  background-color: rgba(92, 17, 28, 0.55) !important;\n  border: 1px solid rgba(248, 113, 113, 0.45) !important;\n  color: #f87171 !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-preview-body[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-preview-body[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-preview-body[_ngcontent-%COMP%] {\n  color: #cbd5e1 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-preview-body[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-preview-body[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .doc-preview-body[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .preview-status[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .preview-status[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .preview-status.status-check[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .preview-status.status-check[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .preview-status.text-success[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .preview-status.text-success[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .preview-status[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .preview-status.status-check[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .preview-status.text-success[_ngcontent-%COMP%] {\n  color: #34d399 !important;\n  font-weight: 600;\n  text-shadow: 0 0 10px rgba(52, 211, 153, 0.25);\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-summary-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-summary-card[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-summary-card[_ngcontent-%COMP%] {\n  background: rgba(15, 23, 42, 0.75) !important;\n  border: 1px solid rgba(59, 130, 246, 0.4) !important;\n  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);\n}\n[data-theme="dark"][_nghost-%COMP%]   .summary-arrow[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .summary-arrow[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .summary-arrow[_ngcontent-%COMP%] {\n  color: #f1f5f9 !important;\n  font-weight: 700;\n  letter-spacing: 0.5px;\n}\n[data-theme="dark"][_nghost-%COMP%]   .summary-hint[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .summary-hint[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .summary-hint[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-alert.alert-danger[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-alert.alert-danger[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-alert.alert-danger[_ngcontent-%COMP%] {\n  background-color: rgba(220, 38, 38, 0.2) !important;\n  border-color: #dc2626 !important;\n  color: #fca5a5 !important;\n}\n.grupo-pill[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.25rem;\n  padding: 0.15rem 0.55rem;\n  border-radius: 999px;\n  font-size: 0.78rem;\n  font-weight: 600;\n  background-color: #e0f2fe;\n  color: #0369a1;\n  border: 1px solid #bae6fd;\n}\n.grupo-pill.grupo-missing[_ngcontent-%COMP%] {\n  background-color: #fef3c7;\n  color: #92400e;\n  border-color: #fde68a;\n}\n.modal-info-box[_ngcontent-%COMP%] {\n  padding: 0.85rem 1rem;\n  border-radius: 8px;\n  border: 1px dashed var(--border-color, #cbd5e1);\n  background-color: var(--bg-card, #ffffff);\n  color: var(--text-secondary, #475569);\n  font-size: 0.875rem;\n  line-height: 1.45;\n}\n.candidatos-filter-box[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.85rem;\n  margin-bottom: 0.75rem;\n  flex-wrap: wrap;\n}\n.candidatos-filter-box[_ngcontent-%COMP%]   .form-control[_ngcontent-%COMP%] {\n  flex: 1 1 280px;\n  min-width: 0;\n  box-sizing: border-box;\n}\n.candidatos-count[_ngcontent-%COMP%] {\n  font-size: 0.8rem;\n  font-weight: 600;\n  color: var(--text-secondary, #64748b);\n  white-space: nowrap;\n}\n.candidatos-list[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 0.5rem;\n  max-height: 220px;\n  overflow-y: auto;\n  padding-right: 0.2rem;\n}\n.candidato-item[_ngcontent-%COMP%] {\n  width: 100%;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 1rem;\n  padding: 0.7rem 0.95rem;\n  border: 1px solid var(--border-color, #cbd5e1);\n  border-radius: 8px;\n  background-color: #ffffff;\n  color: var(--text-primary, #0f172a);\n  cursor: pointer;\n  text-align: left;\n  transition: all 0.15s ease;\n}\n.candidato-item[_ngcontent-%COMP%]:hover:not(:disabled) {\n  border-color: #3b82f6;\n  background-color: #f8fafc;\n}\n.candidato-item.selected[_ngcontent-%COMP%] {\n  border-color: #ef4444;\n  background-color: #fef2f2;\n  box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.16);\n}\n.candidato-main[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n.candidato-meta[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.35rem;\n  font-size: 0.825rem;\n  color: var(--text-secondary, #475569);\n  flex-wrap: wrap;\n}\n.candidato-right[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.85rem;\n  flex-shrink: 0;\n}\n.candidato-amount[_ngcontent-%COMP%] {\n  font-weight: 700;\n  font-size: 0.925rem;\n  color: var(--text-primary, #0f172a);\n}\n.candidato-select-hint[_ngcontent-%COMP%] {\n  font-size: 0.78rem;\n  font-weight: 600;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  background-color: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n  white-space: nowrap;\n}\n.candidato-item.selected[_ngcontent-%COMP%]   .candidato-select-hint[_ngcontent-%COMP%] {\n  background-color: #dc2626;\n  color: #ffffff;\n  border-color: #dc2626;\n}\n@media (max-width: 640px) {\n  .candidato-item[_ngcontent-%COMP%] {\n    flex-direction: column;\n    align-items: flex-start;\n  }\n  .candidato-right[_ngcontent-%COMP%] {\n    width: 100%;\n    justify-content: space-between;\n  }\n}\n[data-theme="dark"][_nghost-%COMP%]   .grupo-pill[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .grupo-pill[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .grupo-pill[_ngcontent-%COMP%] {\n  background-color: rgba(14, 165, 233, 0.16) !important;\n  color: #38bdf8 !important;\n  border-color: rgba(56, 189, 248, 0.35) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .grupo-pill.grupo-missing[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .grupo-pill.grupo-missing[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .grupo-pill.grupo-missing[_ngcontent-%COMP%] {\n  background-color: rgba(245, 158, 11, 0.16) !important;\n  color: #fbbf24 !important;\n  border-color: rgba(251, 191, 36, 0.35) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-info-box[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-info-box[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-info-box[_ngcontent-%COMP%] {\n  background-color: #111827 !important;\n  border-color: #334155 !important;\n  color: #cbd5e1 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .candidatos-count[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .candidatos-count[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .candidatos-count[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .candidato-meta[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .candidato-meta[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .candidato-meta[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .candidato-item[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .candidato-item[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .candidato-item[_ngcontent-%COMP%] {\n  background-color: #111827 !important;\n  border-color: #334155 !important;\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .candidato-item[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .candidato-item[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme=dark][_ngcontent-%COMP%]   .candidato-item[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #1e293b !important;\n  border-color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .candidato-item.selected[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .candidato-item.selected[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .candidato-item.selected[_ngcontent-%COMP%] {\n  background-color: rgba(127, 29, 29, 0.28) !important;\n  border-color: #f87171 !important;\n  box-shadow: 0 0 0 2px rgba(248, 113, 113, 0.2) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .candidato-amount[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .candidato-amount[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .candidato-amount[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .candidato-select-hint[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .candidato-select-hint[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .candidato-select-hint[_ngcontent-%COMP%] {\n  background-color: rgba(37, 99, 235, 0.2) !important;\n  color: #60a5fa !important;\n  border-color: rgba(96, 165, 250, 0.4) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .candidato-item.selected[_ngcontent-%COMP%]   .candidato-select-hint[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .candidato-item.selected[_ngcontent-%COMP%]   .candidato-select-hint[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .candidato-item.selected[_ngcontent-%COMP%]   .candidato-select-hint[_ngcontent-%COMP%] {\n  background-color: #ef4444 !important;\n  color: #ffffff !important;\n  border-color: #f87171 !important;\n}\n.modal-backdrop-success[_ngcontent-%COMP%] {\n  z-index: 2100;\n  background-color: rgba(0, 0, 0, 0.75);\n  -webkit-backdrop-filter: blur(4px);\n  backdrop-filter: blur(4px);\n}\n.modal-dialog-success[_ngcontent-%COMP%] {\n  max-width: 480px;\n  text-align: center;\n  padding: 0;\n  overflow: hidden;\n  border: 1px solid rgba(16, 185, 129, 0.45);\n  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.6), 0 0 25px rgba(16, 185, 129, 0.25);\n  animation: _ngcontent-%COMP%_modalSuccessIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;\n}\n@keyframes _ngcontent-%COMP%_modalSuccessIn {\n  from {\n    opacity: 0;\n    transform: scale(0.92) translateY(12px);\n  }\n  to {\n    opacity: 1;\n    transform: scale(1) translateY(0);\n  }\n}\n.modal-success-header[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: flex-end;\n  padding: 0.85rem 1rem 0;\n}\n.modal-success-body[_ngcontent-%COMP%] {\n  padding: 0.5rem 2rem 1.5rem;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n}\n.modal-success-icon-wrap[_ngcontent-%COMP%] {\n  width: 68px;\n  height: 68px;\n  border-radius: 50%;\n  background: rgba(16, 185, 129, 0.15);\n  border: 2px solid #10b981;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  margin-bottom: 1.15rem;\n  box-shadow: 0 0 22px rgba(16, 185, 129, 0.4);\n}\n.modal-success-icon[_ngcontent-%COMP%] {\n  font-size: 2.2rem;\n  font-weight: 800;\n  color: #10b981;\n  line-height: 1;\n}\n.modal-success-title[_ngcontent-%COMP%] {\n  margin: 0 0 0.85rem;\n  font-size: 1.3rem;\n  font-weight: 700;\n  color: var(--text-primary, #f8fafc);\n}\n.modal-success-message[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 0.96rem;\n  line-height: 1.55;\n  color: var(--text-secondary, #cbd5e1);\n  word-break: break-word;\n}\n.modal-success-message[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #38bdf8;\n  font-weight: 600;\n}\n.modal-success-footer[_ngcontent-%COMP%] {\n  padding: 1rem 2rem 1.5rem;\n  display: flex;\n  justify-content: center;\n  border-top: 1px solid var(--border-color, rgba(255, 255, 255, 0.08));\n}\n.btn-success-modal[_ngcontent-%COMP%] {\n  min-width: 150px;\n  padding: 0.7rem 2rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 8px;\n  border: none;\n  background:\n    linear-gradient(\n      135deg,\n      #10b981,\n      #059669);\n  color: #ffffff;\n  cursor: pointer;\n  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);\n  transition: all 0.2s ease-in-out;\n}\n.btn-success-modal[_ngcontent-%COMP%]:hover {\n  background:\n    linear-gradient(\n      135deg,\n      #059669,\n      #047857);\n  box-shadow: 0 6px 16px rgba(16, 185, 129, 0.45);\n  transform: translateY(-1px);\n}\n.btn-success-modal[_ngcontent-%COMP%]:active {\n  transform: translateY(0);\n}\n.btn-success-modal[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #34d399;\n  outline-offset: 2px;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-dialog-success[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-dialog-success[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-dialog-success[_ngcontent-%COMP%] {\n  background: #0f172a !important;\n  border-color: rgba(16, 185, 129, 0.5) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-success-title[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-success-title[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-success-title[_ngcontent-%COMP%] {\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-success-message[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-success-message[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-success-message[_ngcontent-%COMP%] {\n  color: #cbd5e1 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .modal-success-footer[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .modal-success-footer[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .modal-success-footer[_ngcontent-%COMP%] {\n  border-top-color: rgba(255, 255, 255, 0.08) !important;\n}\n.solicitud-anulacion-alerta[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  background-color: rgba(245, 158, 11, 0.12);\n  border: 1px solid rgba(245, 158, 11, 0.4);\n  color: #d97706;\n  padding: 10px 14px;\n  border-radius: 8px;\n  margin-top: 12px;\n  font-size: 0.88rem;\n  line-height: 1.4;\n}\n.solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-icono[_ngcontent-%COMP%] {\n  font-size: 1.15rem;\n  line-height: 1;\n}\n.solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-contenido[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n.solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-titulo[_ngcontent-%COMP%] {\n  font-weight: 600;\n  color: #b45309;\n}\n.solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-motivo[_ngcontent-%COMP%] {\n  font-size: 0.82rem;\n  color: #92400e;\n}\n.btn-rechazar-solicitud[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  background: transparent;\n  color: #d97706;\n  border: 1px solid #d97706;\n  padding: 0.65rem 1.15rem;\n  border-radius: 6px;\n  font-size: 0.9rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n}\n.btn-rechazar-solicitud[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: rgba(245, 158, 11, 0.15);\n  border-color: #b45309;\n  color: #b45309;\n}\n.btn-rechazar-solicitud[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.btn-warning-rechazo[_ngcontent-%COMP%] {\n  background-color: #d97706;\n  color: #ffffff;\n  border: none;\n  padding: 0.65rem 1.35rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background 0.15s ease;\n}\n.btn-warning-rechazo[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #b45309;\n}\n.btn-warning-rechazo[_ngcontent-%COMP%]:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n[data-theme="dark"][_nghost-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%] {\n  background-color: rgba(245, 158, 11, 0.15) !important;\n  border-color: rgba(245, 158, 11, 0.5) !important;\n  color: #fbbf24 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-titulo[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-titulo[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-titulo[_ngcontent-%COMP%] {\n  color: #fde68a !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-motivo[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-motivo[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .solicitud-anulacion-alerta[_ngcontent-%COMP%]   .alerta-motivo[_ngcontent-%COMP%] {\n  color: #fcd34d !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-rechazar-solicitud[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-rechazar-solicitud[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-rechazar-solicitud[_ngcontent-%COMP%] {\n  color: #fbbf24 !important;\n  border-color: rgba(245, 158, 11, 0.6) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-rechazar-solicitud[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-rechazar-solicitud[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme=dark][_ngcontent-%COMP%]   .btn-rechazar-solicitud[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: rgba(245, 158, 11, 0.2) !important;\n  border-color: #fbbf24 !important;\n  color: #fef3c7 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-warning-rechazo[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-warning-rechazo[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .btn-warning-rechazo[_ngcontent-%COMP%] {\n  background-color: #d97706 !important;\n  color: #ffffff !important;\n}\n.badge-reversion-pendiente[_ngcontent-%COMP%] {\n  display: inline-block;\n  margin-top: 4px;\n  padding: 2px 7px;\n  border-radius: 4px;\n  font-family:\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    sans-serif;\n  font-size: 0.72rem;\n  font-weight: 600;\n  background-color: #fef3c7;\n  color: #b45309;\n  border: 1px solid #f59e0b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-reversion-pendiente[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-reversion-pendiente[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .badge-reversion-pendiente[_ngcontent-%COMP%] {\n  background-color: rgba(245, 158, 11, 0.18) !important;\n  color: #fbbf24 !important;\n  border-color: rgba(245, 158, 11, 0.55) !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-warning-rechazo[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-warning-rechazo[_ngcontent-%COMP%]:hover:not(:disabled), \n[data-theme=dark][_ngcontent-%COMP%]   .btn-warning-rechazo[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #b45309 !important;\n}\n.data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr.clickable-row[_ngcontent-%COMP%] {\n  cursor: pointer;\n  transition: background-color 0.15s ease;\n}\n.data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr.clickable-row[_ngcontent-%COMP%]:hover {\n  background-color: rgba(37, 99, 235, 0.06);\n}\n[data-theme="dark"][_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr.clickable-row[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr.clickable-row[_ngcontent-%COMP%]:hover, \n[data-theme=dark][_ngcontent-%COMP%]   .data-table[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr.clickable-row[_ngcontent-%COMP%]:hover {\n  background-color: rgba(59, 130, 246, 0.14) !important;\n}\n.detalle-audit-badges[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.6rem;\n  flex-wrap: wrap;\n}\n.audit-meta-pill[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.3rem;\n  padding: 0.2rem 0.65rem;\n  border-radius: 999px;\n  font-size: 0.78rem;\n  color: var(--text-secondary, #475569);\n  background: var(--bg-subtle, #f1f5f9);\n  border: 1px solid var(--border-color, #cbd5e1);\n}\n[data-theme="dark"][_nghost-%COMP%]   .audit-meta-pill[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .audit-meta-pill[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .audit-meta-pill[_ngcontent-%COMP%] {\n  color: #cbd5e1 !important;\n  background: rgba(30, 41, 59, 0.85) !important;\n  border-color: #334155 !important;\n}\n.detalle-anulacion-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));\n  gap: 0.75rem 1.25rem;\n  padding-top: 0.5rem;\n  border-top: 1px solid var(--border-color, #e2e8f0);\n}\n[data-theme="dark"][_nghost-%COMP%]   .detalle-anulacion-grid[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .detalle-anulacion-grid[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .detalle-anulacion-grid[_ngcontent-%COMP%] {\n  border-top-color: #334155 !important;\n}\n.detalle-field[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 0.15rem;\n}\n.detalle-label[_ngcontent-%COMP%] {\n  font-size: 0.72rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.03em;\n  color: var(--text-secondary, #64748b);\n}\n.detalle-val[_ngcontent-%COMP%] {\n  font-size: 0.88rem;\n  font-weight: 600;\n  color: var(--text-primary, #0f172a);\n}\n[data-theme="dark"][_nghost-%COMP%]   .detalle-label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .detalle-label[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .detalle-label[_ngcontent-%COMP%] {\n  color: #94a3b8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .detalle-val[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .detalle-val[_ngcontent-%COMP%], \n[data-theme=dark][_ngcontent-%COMP%]   .detalle-val[_ngcontent-%COMP%] {\n  color: #f1f5f9 !important;\n}\n/*# sourceMappingURL=gestion-contable.component.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(GestionContableComponent, [{
    type: Component,
    args: [{ selector: "app-gestion-contable", standalone: true, imports: [CommonModule, FormsModule], template: `<div class="gestion-contable-container">
  <!-- Encabezado Principal -->
  <div class="header-section">
    <div class="header-titles">
      <h1 class="main-title">Gesti\xF3n Contable</h1>
      <p class="subtitle">Parametrizaci\xF3n, correcciones y ajustes operativos de contadur\xEDa</p>
    </div>
  </div>

  <!-- Banners de Notificaci\xF3n / Alerta -->
  <div *ngIf="mensajeExito" class="alert-banner alert-success">
    <span class="alert-icon">\u2713</span>
    <span class="alert-text">{{ mensajeExito }}</span>
    <button class="alert-close" (click)="limpiarMensajes()">\u2715</button>
  </div>

  <div *ngIf="mensajeError" class="alert-banner alert-danger">
    <span class="alert-icon">\u26A0</span>
    <span class="alert-text">{{ mensajeError }}</span>
    <button class="alert-close" (click)="limpiarMensajes()">\u2715</button>
  </div>

  <!-- Barra de Sub-Solapas -->
  <div class="subtabs-bar">
    <button class="subtab-btn" [class.active]="subSolapaActiva === 'coberturas'"
      (click)="seleccionarSubSolapa('coberturas')">
      Nombres de Coberturas
    </button>
    <button class="subtab-btn" [class.active]="subSolapaActiva === 'periodos'"
      (click)="seleccionarSubSolapa('periodos')">
      Per\xEDodos de Facturas
    </button>
    <button class="subtab-btn" [class.active]="subSolapaActiva === 'prestaciones'"
      (click)="seleccionarSubSolapa('prestaciones')">
      Prestaciones a No Considerar
    </button>
    <button class="subtab-btn" [class.active]="subSolapaActiva === 'anuladas'"
      (click)="seleccionarSubSolapa('anuladas')">
      Documentos Anulados
    </button>
    <button class="subtab-btn" [class.active]="subSolapaActiva === 'historial'"
      (click)="seleccionarSubSolapa('historial')">
      Historial de Cambios
    </button>
  </div>

  <!-- Contenido de las Sub-Solapas -->
  <div class="tab-content">

    <!-- ================================================================= -->
    <!-- 1. COBERTURAS -->
    <!-- ================================================================= -->
    <div *ngIf="subSolapaActiva === 'coberturas'" class="panel-card fade-in">
      <div class="panel-header">
        <div class="panel-header-info">
          <h3>Coberturas</h3>
          <p class="panel-desc">
            Modifique el nombre a mostrar para reportes contables.
          </p>
        </div>
        <button type="button" class="btn-exportar-excel" (click)="exportarAExcel()" [disabled]="cargando"
          title="Exportar a Excel (.xlsx)">
          <svg class="icon-excel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Exportar a Excel
        </button>
      </div>

      <!-- Buscador por c\xF3digo o nombre -->
      <div class="search-box-card">
        <label for="cobCodigo" class="search-box-label">Filtrar Coberturas:</label>
        <div class="search-input-group">
          <input id="cobCodigo" type="text" class="form-control"
            placeholder="Buscar por c\xF3digo (ej: 443) o nombre (ej: OSDE, SWISS)..." [(ngModel)]="busquedaCobCodigo"
            (keyup.enter)="buscarCoberturasConFiltro()" />
          <button class="btn-primary" (click)="buscarCoberturasConFiltro()" [disabled]="cargando">
            Filtrar
          </button>
          <button class="btn-secondary" (click)="limpiarFiltroCoberturas()" *ngIf="busquedaCobCodigo">
            Limpiar
          </button>
        </div>
      </div>

      <!-- Tabla de Coberturas -->
      <div class="table-responsive mt-3">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 140px;" class="sortable-col"
                [class.col-sorted]="ordenCoberturas.columna === 'codigoCobertura'"
                (click)="ordenarTabla('coberturas', 'codigoCobertura')" title="Ordenar por C\xF3digo">
                C\xF3digo <span class="sort-indicator" [class.active]="ordenCoberturas.columna === 'codigoCobertura'">{{
                  getIconoOrden(ordenCoberturas, 'codigoCobertura') }}</span>
              </th>
              <th class="sortable-col" [class.col-sorted]="ordenCoberturas.columna === 'nombreOriginal'"
                (click)="ordenarTabla('coberturas', 'nombreOriginal')" title="Ordenar por Nombre Original">
                Nombre Original <span class="sort-indicator"
                  [class.active]="ordenCoberturas.columna === 'nombreOriginal'">{{ getIconoOrden(ordenCoberturas,
                  'nombreOriginal') }}</span>
              </th>
              <th class="sortable-col" [class.col-sorted]="ordenCoberturas.columna === 'nombreMostrar'"
                (click)="ordenarTabla('coberturas', 'nombreMostrar')" title="Ordenar por Nombre a Mostrar">
                Nombre a Mostrar <span class="sort-indicator"
                  [class.active]="ordenCoberturas.columna === 'nombreMostrar'">{{ getIconoOrden(ordenCoberturas,
                  'nombreMostrar') }}</span>
              </th>
              <th style="width: 120px; text-align: center;">Acci\xF3n</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngIf="cargando && (!coberturasPage || coberturasPage.content.length === 0)">
              <td colspan="4" class="text-center py-4">Cargando coberturas...</td>
            </tr>
            <tr *ngIf="!cargando && coberturasPage?.content?.length === 0">
              <td colspan="4" class="text-center py-4 text-muted">No se encontraron coberturas con el filtro ingresado.
              </td>
            </tr>
            <tr *ngFor="let cob of coberturasPage?.content">
              <td class="font-bold badge-code">{{ cob.codigoCobertura }}</td>
              <td class="text-secondary">{{ cob.nombreOriginal || 'Sin nombre original' }}</td>
              <td>
                <span class="alias-text font-semibold">{{ cob.nombreMostrar || cob.nombreOriginal }}</span>
                <span *ngIf="cob.nombreMostrar && cob.nombreMostrar !== cob.nombreOriginal" class="badge-alias-tag"
                  title="Alias personalizado">Personalizado</span>
              </td>
              <td style="text-align: center;">
                <button class="btn-table-edit" (click)="abrirModalEditarCobertura(cob)">
                  \u270F\uFE0F Editar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginador -->
      <div class="pagination-bar" *ngIf="coberturasPage && coberturasPage.totalPages > 1">
        <span class="pagination-info">
          P\xE1gina {{ coberturasPage.number + 1 }} de {{ coberturasPage.totalPages }} ({{ coberturasPage.totalElements }}
          registros)
        </span>
        <div class="pagination-buttons">
          <button class="btn-page" [disabled]="coberturasPage.first || cargando"
            (click)="cargarCoberturas(paginaActualCoberturas - 1)">
            \u25C0 Anterior
          </button>
          <button class="btn-page" [disabled]="coberturasPage.last || cargando"
            (click)="cargarCoberturas(paginaActualCoberturas + 1)">
            Siguiente \u25B6
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Editar Alias de Cobertura -->
    <div class="modal-backdrop" *ngIf="modalCoberturaVisible">
      <div class="modal-dialog">
        <div class="modal-header">
          <h4>Modificar Nombre a Mostrar de Cobertura</h4>
          <button class="modal-close" (click)="cerrarModalCobertura()">\u2715</button>
        </div>
        <div class="modal-body" *ngIf="coberturaEnEdicion">
          <p><strong>C\xF3digo:</strong> <span class="badge-code">{{ coberturaEnEdicion.codigoCobertura }}</span></p>
          <p><strong>Nombre Original en Gesti\xF3n:</strong> <span class="text-muted">{{ coberturaEnEdicion.nombreOriginal
              || 'Sin nombre original' }}</span></p>

          <div class="form-group mt-3">
            <label for="modalCobNuevoNombre"><strong>Nombre a Mostrar (Alias Contable):</strong></label>
            <input id="modalCobNuevoNombre" type="text" class="form-control"
              placeholder="Ingrese el nuevo alias para reportes..." [(ngModel)]="nuevoNombreMostrarEdicion"
              (keyup.enter)="guardarEdicionModalCobertura()" />
            <small class="field-hint">Este nombre se utilizar\xE1 en los reportes contables sin alterar los registros
              originales de Gesti\xF3n.</small>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" (click)="cerrarModalCobertura()" [disabled]="cargando">Cancelar</button>
          <button class="btn-success" (click)="guardarEdicionModalCobertura()"
            [disabled]="cargando || !nuevoNombreMostrarEdicion.trim()">
            \u{1F4BE} Guardar Nombre
          </button>
        </div>
      </div>
    </div>

    <!-- ================================================================= -->
    <!-- 2. PER\xCDODOS DE FACTURAS -->
    <!-- ================================================================= -->
    <div *ngIf="subSolapaActiva === 'periodos'" class="panel-card fade-in">
      <div class="panel-header">
        <div class="panel-header-info">
          <h3>Correcci\xF3n del Per\xEDodo de Factura</h3>
          <p class="panel-desc">
            Reasigne el per\xEDodo de imputaci\xF3n para el Tablero de Control y m\xE9tricas contables, conservando el per\xEDodo
            original.
          </p>
        </div>
        <button type="button" class="btn-exportar-excel" (click)="exportarAExcel()" [disabled]="cargando"
          title="Exportar a Excel (.xlsx)">
          <svg class="icon-excel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Exportar a Excel
        </button>
      </div>

      <!-- Buscador de Factura -->
      <div class="search-box-card">
        <div class="doc-search-grid">
          <div class="form-group">
            <label>Tipo:</label>
            <select class="form-control" [(ngModel)]="busquedaPerTipo">
              <option value="FC">FC</option>
              <option value="FAC">FAC</option>
              <option value="FCE">FCE</option>
              <option value="FCA">FCA</option>
            </select>
          </div>

          <div class="form-group">
            <label>Letra:</label>
            <select class="form-control" [(ngModel)]="busquedaPerLetra">
              <option value="A">A</option>
              <option value="B">B</option>
            </select>
          </div>

          <div class="form-group">
            <label>Punto de Venta:</label>
            <input type="number" class="form-control" placeholder="Ej: 30" [(ngModel)]="busquedaPerPtoVta" />
          </div>

          <div class="form-group">
            <label>N\xFAmero:</label>
            <input type="number" class="form-control" placeholder="Ej: 12345" [(ngModel)]="busquedaPerNumero"
              (keyup.enter)="buscarFacturaPeriodo()" />
          </div>

          <div class="form-group-btn">
            <button class="btn-primary" (click)="buscarFacturaPeriodo()" [disabled]="cargando">
              Buscar Factura
            </button>
          </div>
        </div>
      </div>

      <!-- Detalle de Factura Encontrada -->
      <div *ngIf="facturaPeriodoSeleccionada" class="detail-card period-detail-card p-4 sm:p-5">
        <div class="doc-banner mb-3 pb-2.5">
          <div class="doc-title-group flex items-center gap-3">
            <span class="doc-badge bg-blue-900/40 text-blue-400 border border-blue-500/30">{{
              facturaPeriodoSeleccionada.tipo }} {{ facturaPeriodoSeleccionada.letra }}</span>
            <span class="doc-number text-slate-100 font-bold">Pto. {{ facturaPeriodoSeleccionada.ptovta }} - Nro. {{
              facturaPeriodoSeleccionada.numero }}</span>
          </div>
          <div class="doc-amount font-extrabold text-emerald-400">
            {{ formatearMoneda(facturaPeriodoSeleccionada.importe) }}
          </div>
        </div>

        <div class="doc-meta-grid doc-meta-grid-3cols grid grid-cols-1 sm:grid-cols-3 gap-4 mb-3 p-3">
          <div class="meta-item">
            <span class="meta-label text-slate-400 text-xs font-semibold uppercase">Cobertura</span>
            <span class="meta-value text-slate-100 font-medium">{{ facturaPeriodoSeleccionada.cobertura }} ({{
              facturaPeriodoSeleccionada.codigoCobertura }})</span>
          </div>
          <div class="meta-item sm:border-l sm:border-slate-700 sm:pl-4">
            <span class="meta-label text-slate-400 text-xs font-semibold uppercase">Fecha Emisi\xF3n</span>
            <span class="meta-value text-slate-100 font-medium">{{
              formatearFechaSimple(facturaPeriodoSeleccionada.fecha) }}</span>
          </div>
          <div class="meta-item sm:border-l sm:border-slate-700 sm:pl-4">
            <span class="meta-label text-slate-400 text-xs font-semibold uppercase">Per\xEDodo Original</span>
            <div class="periodo-value-wrap flex items-center gap-2 flex-wrap">
              <span class="meta-value text-slate-100 font-medium">{{
                formatearFechaSimple(facturaPeriodoSeleccionada.periodoOriginal) }}</span>
              <span *ngIf="facturaPeriodoSeleccionada.periodoCorregido" class="badge-corrected text-xs">
                (Actual: {{ formatearFechaSimple(facturaPeriodoSeleccionada.periodoCorregido) }})
              </span>
            </div>
          </div>
        </div>

        <div class="doc-action-row flex flex-col md:flex-row md:items-center justify-between gap-4 mt-3 pt-1">
          <div class="action-input-group flex items-center gap-2.5 flex-wrap">
            <label for="nuevoPeriodo" class="action-label text-slate-200 text-sm font-semibold whitespace-nowrap mb-0">
              Nuevo Per\xEDodo Corregido:
            </label>
            <input id="nuevoPeriodo" type="month" class="form-control action-date-input" [(ngModel)]="nuevoPeriodoMes"
              (ngModelChange)="onPeriodoMesChange($event)" />
            <span *ngIf="nuevoPeriodoCorregido"
              class="imputacion-badge text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-700/50 px-2 py-1 rounded whitespace-nowrap">
              Imputa: {{ formatearFechaSimple(nuevoPeriodoCorregido) }}
            </span>
          </div>

          <div class="action-hint-group flex-1 px-1">
            <small class="field-hint text-slate-400 text-xs leading-tight">
              Solo es posible seleccionar mes y a\xF1o. Se imputa autom\xE1ticamente al primer d\xEDa del mes.
            </small>
          </div>

          <div class="action-btn-group md:ml-auto">
            <button class="btn-success whitespace-nowrap" (click)="guardarPeriodoCorregido()" [disabled]="cargando">
              \u{1F4BE} Guardar Per\xEDodo Corregido
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================================= -->
    <!-- 3. PRESTACIONES A NO CONSIDERAR -->
    <!-- ================================================================= -->
    <div *ngIf="subSolapaActiva === 'prestaciones'" class="panel-card fade-in">
      <div class="panel-header">
        <div class="panel-header-info">
          <h3>Prestaciones</h3>
          <p class="panel-desc">
            Defina el estado de consideraci\xF3n de cada prestaci\xF3n m\xE9dica para el consumo de la aplicaci\xF3n externa.
          </p>
        </div>
        <button type="button" class="btn-exportar-excel" (click)="exportarAExcel()" [disabled]="cargando"
          title="Exportar a Excel (.xlsx)">
          <svg class="icon-excel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Exportar a Excel
        </button>
      </div>

      <!-- Filtro r\xE1pido por c\xF3digo, descripci\xF3n y estados -->
      <div class="filter-bar filter-bar-prestaciones">
        <div class="filter-input-wrapper filter-prestaciones-wrapper">
          <input type="text" class="form-control filter-text-input"
            placeholder="Filtrar por c\xF3digo de prestaci\xF3n o descripci\xF3n..." [(ngModel)]="filtroPrestacionCodigo"
            (keyup.enter)="buscarPrestacionesConFiltro()" />
          <select class="form-control filter-estado-select" aria-label="Filtrar por estado ambulatorios"
            [(ngModel)]="filtroPrestacionEstadoAmb" (change)="buscarPrestacionesConFiltro()">
            <option value="">Ambulatorios: Todos</option>
            <option value="Considerar">Ambulatorios: Considerar</option>
            <option value="No considerar">Ambulatorios: No considerar</option>
          </select>
          <select class="form-control filter-estado-select" aria-label="Filtrar por estado internados"
            [(ngModel)]="filtroPrestacionEstadoInt" (change)="buscarPrestacionesConFiltro()">
            <option value="">Internados: Todos</option>
            <option value="Considerar">Internados: Considerar</option>
            <option value="No considerar">Internados: No considerar</option>
          </select>
          <button class="btn-primary" (click)="buscarPrestacionesConFiltro()" [disabled]="cargando">
            Filtrar
          </button>
          <button class="btn-secondary" (click)="limpiarFiltroPrestaciones()"
            *ngIf="filtroPrestacionCodigo || filtroPrestacionEstadoAmb || filtroPrestacionEstadoInt">
            Limpiar
          </button>
        </div>
      </div>

      <!-- Tabla de Prestaciones -->
      <div class="table-responsive mt-3">
        <table class="data-table tabla-prestaciones">
          <thead>
            <tr>
              <th style="width: 110px;" class="sortable-col" [class.col-sorted]="ordenPrestaciones.columna === 'codigo'"
                (click)="ordenarTabla('prestaciones', 'codigo')" title="Ordenar por C\xF3digo">
                C\xF3digo <span class="sort-indicator" [class.active]="ordenPrestaciones.columna === 'codigo'">{{
                  getIconoOrden(ordenPrestaciones, 'codigo') }}</span>
              </th>
              <th style="width: 41%;" class="sortable-col"
                [class.col-sorted]="ordenPrestaciones.columna === 'descripcion'"
                (click)="ordenarTabla('prestaciones', 'descripcion')" title="Ordenar por Descripci\xF3n">
                Descripci\xF3n <span class="sort-indicator" [class.active]="ordenPrestaciones.columna === 'descripcion'">{{
                  getIconoOrden(ordenPrestaciones, 'descripcion') }}</span>
              </th>
              <th style="width: 21%; text-align: center;" class="sortable-col"
                [class.col-sorted]="ordenPrestaciones.columna === 'estadoAmbulatorio'"
                (click)="ordenarTabla('prestaciones', 'estadoAmbulatorio')" title="Ordenar por Estado Ambulatorios">
                Estado Ambulatorios <span class="sort-indicator"
                  [class.active]="ordenPrestaciones.columna === 'estadoAmbulatorio'">{{
                  getIconoOrden(ordenPrestaciones, 'estadoAmbulatorio') }}</span>
              </th>
              <th style="width: 21%; text-align: center;" class="sortable-col"
                [class.col-sorted]="ordenPrestaciones.columna === 'estadoInternado'"
                (click)="ordenarTabla('prestaciones', 'estadoInternado')" title="Ordenar por Estado Internados">
                Estado Internados <span class="sort-indicator"
                  [class.active]="ordenPrestaciones.columna === 'estadoInternado'">{{
                  getIconoOrden(ordenPrestaciones, 'estadoInternado') }}</span>
              </th>
              <th style="width: 100px; text-align: center;">Acci\xF3n</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngIf="cargando && (!prestacionesPage || prestacionesPage.content.length === 0)">
              <td colspan="5" class="text-center py-4">Cargando prestaciones...</td>
            </tr>
            <tr *ngIf="!cargando && prestacionesPage?.content?.length === 0">
              <td colspan="5" class="text-center py-4 text-muted">No se encontraron prestaciones con el filtro
                ingresado.</td>
            </tr>
            <tr *ngFor="let p of prestacionesPage?.content">
              <td class="font-bold badge-code">{{ p.codigo }}</td>
              <td class="col-descripcion" [title]="p.descripcion">{{ p.descripcion }}</td>
              <td style="text-align: center;">
                <span class="status-badge" [class.badge-considerar]="(p.estadoAmbulatorio || p.estado) === 'Considerar'"
                  [class.badge-no-considerar]="(p.estadoAmbulatorio || p.estado) === 'No considerar'">
                  {{ p.estadoAmbulatorio || p.estado || 'Considerar' }}
                </span>
              </td>
              <td style="text-align: center;">
                <span class="status-badge" [class.badge-considerar]="(p.estadoInternado || p.estado) === 'Considerar'"
                  [class.badge-no-considerar]="(p.estadoInternado || p.estado) === 'No considerar'">
                  {{ p.estadoInternado || p.estado || 'Considerar' }}
                </span>
              </td>
              <td style="text-align: center;">
                <button class="btn-table-edit" (click)="abrirModalEditarPrestacion(p)">
                  Editar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginador -->
      <div class="pagination-bar" *ngIf="prestacionesPage && prestacionesPage.totalPages > 1">
        <span class="pagination-info">
          P\xE1gina {{ prestacionesPage.number + 1 }} de {{ prestacionesPage.totalPages }} ({{
          prestacionesPage.totalElements }} registros)
        </span>
        <div class="pagination-buttons">
          <button class="btn-page" [disabled]="prestacionesPage.first || cargando"
            (click)="cargarPrestaciones(paginaActualPrestaciones - 1)">
            \u25C0 Anterior
          </button>
          <button class="btn-page" [disabled]="prestacionesPage.last || cargando"
            (click)="cargarPrestaciones(paginaActualPrestaciones + 1)">
            Siguiente \u25B6
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Editar Estado de Prestaci\xF3n -->
    <div class="modal-backdrop" *ngIf="modalPrestacionVisible">
      <div class="modal-dialog">
        <div class="modal-header">
          <h4>Modificar Estado de Prestaci\xF3n</h4>
          <button class="modal-close" (click)="cerrarModalPrestacion()">\u2715</button>
        </div>
        <div class="modal-body" *ngIf="prestacionEnEdicion">
          <p><strong>C\xF3digo:</strong> <span class="badge-code">{{ prestacionEnEdicion.codigo }}</span></p>
          <p><strong>Descripci\xF3n:</strong> {{ prestacionEnEdicion.descripcion }}</p>

          <div class="form-group mt-3">
            <label><strong>Estado Ambulatorios:</strong></label>
            <div class="radio-options">
              <label class="radio-card" [class.selected]="nuevoEstadoAmbulatorio === 'Considerar'">
                <input type="radio" name="estadoAmbModal" value="Considerar" [(ngModel)]="nuevoEstadoAmbulatorio" />
                <span class="radio-title">\u2705 Considerar</span>
                <span class="radio-desc">Se incluye para pacientes ambulatorios.</span>
              </label>

              <label class="radio-card" [class.selected]="nuevoEstadoAmbulatorio === 'No considerar'">
                <input type="radio" name="estadoAmbModal" value="No considerar" [(ngModel)]="nuevoEstadoAmbulatorio" />
                <span class="radio-title">\u{1F6AB} No considerar</span>
                <span class="radio-desc">Se excluye para pacientes ambulatorios.</span>
              </label>
            </div>
          </div>

          <div class="form-group mt-3">
            <label><strong>Estado Internados:</strong></label>
            <div class="radio-options">
              <label class="radio-card" [class.selected]="nuevoEstadoInternado === 'Considerar'">
                <input type="radio" name="estadoIntModal" value="Considerar" [(ngModel)]="nuevoEstadoInternado" />
                <span class="radio-title">\u2705 Considerar</span>
                <span class="radio-desc">Se incluye para pacientes internados.</span>
              </label>

              <label class="radio-card" [class.selected]="nuevoEstadoInternado === 'No considerar'">
                <input type="radio" name="estadoIntModal" value="No considerar" [(ngModel)]="nuevoEstadoInternado" />
                <span class="radio-title">\u{1F6AB} No considerar</span>
                <span class="radio-desc">Se excluye para pacientes internados.</span>
              </label>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" (click)="cerrarModalPrestacion()">Cancelar</button>
          <button class="btn-success" (click)="guardarCambioEstadoPrestacion()" [disabled]="cargando">
            \u{1F4BE} Guardar Estado
          </button>
        </div>
      </div>
    </div>

    <!-- ================================================================= -->
    <!-- 4. DOCUMENTOS ANULADOS -->
    <!-- ================================================================= -->
    <div *ngIf="subSolapaActiva === 'anuladas'" class="panel-card fade-in">
      <div class="panel-header">
        <div class="panel-header-info">
          <h3>Gesti\xF3n Manual de Documentos Anulados</h3>
          <p class="panel-desc">
            Marque documentos como anulados para excluirlos de los totales, KPIs y balances del Tablero de Control, o
            revierta marcas previas.
          </p>
        </div>
        <div class="panel-header-actions">
          <button type="button" class="btn-anular-doc" (click)="abrirModalAnulacion()" [disabled]="cargando"
            title="Anular Documento asociando comprobante anulador">
            Anular Documento
          </button>
          <button type="button" class="btn-exportar-excel" (click)="exportarAExcel()" [disabled]="cargando"
            title="Exportar a Excel (.xlsx)">
            <svg class="icon-excel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Exportar a Excel
          </button>
        </div>
      </div>

      <!-- Buscador para Anular / Revertir -->
      <div class="search-box-card">
        <h4>Buscar Documento para Modificar Estado</h4>
        <div class="doc-search-grid">
          <div class="form-group">
            <label for="anulTipo">Tipo:</label>
            <select id="anulTipo" class="form-control" [(ngModel)]="busquedaAnulTipo">
              <option value="FC">FC</option>
              <option value="FAC">FAC</option>
              <option value="FCE">FCE</option>
              <option value="FCA">FCA</option>
              <option value="NCE">NCE</option>
              <option value="NC">NC</option>
              <option value="NDE">NDE</option>
              <option value="ND">ND</option>
            </select>
          </div>

          <div class="form-group">
            <label for="anulLetra">Letra:</label>
            <select id="anulLetra" class="form-control" [(ngModel)]="busquedaAnulLetra">
              <option value="A">A</option>
              <option value="B">B</option>
            </select>
          </div>

          <div class="form-group">
            <label for="anulPtoVta">Pto. Venta:</label>
            <input id="anulPtoVta" type="number" class="form-control" placeholder="Ej: 30"
              [(ngModel)]="busquedaAnulPtoVta" />
          </div>

          <div class="form-group">
            <label for="anulNumero">N\xFAmero:</label>
            <input id="anulNumero" type="number" class="form-control" placeholder="Ej: 12345"
              [(ngModel)]="busquedaAnulNumero" (keyup.enter)="buscarFacturaAnulacion()" />
          </div>

          <div class="form-group-btn">
            <button class="btn-primary" (click)="buscarFacturaAnulacion()" [disabled]="cargando">
              Buscar Documento
            </button>
          </div>
        </div>
      </div>

      <!-- Factura Encontrada para Anular / Reactivar -->
      <div *ngIf="facturaAnulacionSeleccionada" class="detail-card">
        <div class="doc-banner">
          <div class="doc-title-group">
            <span class="doc-badge">{{ facturaAnulacionSeleccionada.tipo }} {{ facturaAnulacionSeleccionada.letra
              }}</span>
            <span class="doc-number">Pto. {{ facturaAnulacionSeleccionada.ptovta }} - Nro. {{
              facturaAnulacionSeleccionada.numero }}</span>
          </div>
          <div class="doc-amount">
            {{ formatearMoneda(facturaAnulacionSeleccionada.importe) }}
          </div>
        </div>

        <div class="doc-meta-grid">
          <div class="meta-item">
            <span class="meta-label">Cobertura:</span>
            <span class="meta-value">{{ facturaAnulacionSeleccionada.cobertura }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Fecha:</span>
            <span class="meta-value">{{ formatearFechaSimple(facturaAnulacionSeleccionada.fecha) }}</span>
          </div>
          <div class="meta-item"
            *ngIf="facturaAnulacionSeleccionada.anulada && facturaAnulacionSeleccionada.comprobanteAnulador">
            <span class="meta-label">Documento Anulador:</span>
            <span class="meta-value font-bold text-accent">{{ facturaAnulacionSeleccionada.comprobanteAnulador }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Estado Actual en D\xE9bitos:</span>
            <span class="meta-value">
              <span *ngIf="facturaAnulacionSeleccionada.anulada" class="status-badge badge-no-considerar">
                \u274C ANULADA {{ facturaAnulacionSeleccionada.origenAnulacion ? '(' +
                facturaAnulacionSeleccionada.origenAnulacion + ')' : '' }}
              </span>
              <span *ngIf="!facturaAnulacionSeleccionada.anulada" class="status-badge badge-considerar">
                \u2705 ACTIVA (Computa en Tablero)
              </span>
            </span>
          </div>
        </div>

        <!-- Alerta de solicitud de anulaci\xF3n err\xF3nea en b\xFAsqueda individual -->
        <div class="solicitud-anulacion-alerta mt-3" *ngIf="facturaAnulacionSeleccionada.anulada && facturaAnulacionSeleccionada.tieneSolicitudReversion">
          <span class="alerta-icono">\u26A0\uFE0F</span>
          <div class="alerta-contenido">
            <div class="alerta-titulo">Anulaci\xF3n err\xF3nea reportada por <strong>{{ facturaAnulacionSeleccionada.usuarioSolicitanteReversion || 'Operador' }}</strong></div>
            <div class="alerta-motivo" *ngIf="facturaAnulacionSeleccionada.motivoSolicitudReversion">
              <strong>Motivo indicado:</strong> "{{ facturaAnulacionSeleccionada.motivoSolicitudReversion }}"
            </div>
          </div>
        </div>

        <div class="actions-bar mt-4" style="display: flex; gap: 10px; flex-wrap: wrap;">
          <button *ngIf="!facturaAnulacionSeleccionada.anulada" class="btn-danger"
            (click)="abrirModalConFactura(facturaAnulacionSeleccionada)" [disabled]="cargando">
            Anular Documento...
          </button>

          <button *ngIf="facturaAnulacionSeleccionada.anulada && facturaAnulacionSeleccionada.tieneSolicitudReversion"
            class="btn-rechazar-solicitud"
            (click)="abrirModalDetalleAnulacion(facturaAnulacionSeleccionada)" [disabled]="cargando">
            \u26A0\uFE0F Evaluar Solicitud de Reversi\xF3n...
          </button>

          <button *ngIf="facturaAnulacionSeleccionada.anulada" class="btn-success"
            (click)="cambiarAnulacion(facturaAnulacionSeleccionada.idCabecera, false)" [disabled]="cargando">
            \u2713 Revertir Anulaci\xF3n (Reactivar Documento)
          </button>
        </div>
      </div>

      <!-- Listado de Documentos Anulados Manualmente -->
      <div class="mt-5">
        <h4>Documentos con Anulaci\xF3n Manual Registrada</h4>

        <!-- Barra de filtros del listado de documentos anulados -->
        <div class="filter-bar filter-bar-prestaciones mt-3">
          <div class="filter-input-wrapper filter-prestaciones-wrapper">
            <select id="filtroAnuladasTipo" class="form-control filter-estado-select"
              aria-label="Filtrar por tipo de documento anulado" [(ngModel)]="filtroAnuladasTipo"
              (change)="buscarFacturasAnuladasConFiltro()">
              <option value="">Tipo: Todos los comprobantes</option>
              <optgroup label="Por Categor\xEDa">
                <option value="FACTURAS">Todas las Facturas (FC, FAC, FCE, FCA)</option>
                <option value="NOTAS_CREDITO">Todas las Notas de Cr\xE9dito (NC, NCE)</option>
                <option value="NOTAS_DEBITO">Todas las Notas de D\xE9bito (ND, NDE)</option>
              </optgroup>
              <optgroup label="Por Tipo Espec\xEDfico">
                <option value="FC">FC</option>
                <option value="FAC">FAC</option>
                <option value="FCE">FCE</option>
                <option value="FCA">FCA</option>
                <option value="NCE">NCE</option>
                <option value="NC">NC</option>
                <option value="NDE">NDE</option>
                <option value="ND">ND</option>
              </optgroup>
            </select>
            <input id="filtroAnuladasTexto" type="text" class="form-control filter-text-input"
              placeholder="Filtrar por n\xFAmero, comprobante, cobertura o doc. anulador..."
              [(ngModel)]="filtroAnuladasTexto" (keyup.enter)="buscarFacturasAnuladasConFiltro()" />
            <button class="btn-primary" (click)="buscarFacturasAnuladasConFiltro()" [disabled]="cargando">
              Filtrar
            </button>
            <button class="btn-secondary" (click)="limpiarFiltroFacturasAnuladas()"
              *ngIf="filtroAnuladasTipo || filtroAnuladasTexto">
              Limpiar
            </button>
          </div>
        </div>

        <div class="table-responsive mt-3">
          <table class="data-table">
            <thead>
              <tr>
                <th class="sortable-col" [class.col-sorted]="ordenAnuladas.columna === 'comprobante'"
                  (click)="ordenarTabla('anuladas', 'comprobante')" title="Ordenar por Comprobante">
                  Comprobante <span class="sort-indicator" [class.active]="ordenAnuladas.columna === 'comprobante'">{{
                    getIconoOrden(ordenAnuladas, 'comprobante') }}</span>
                </th>
                <th class="sortable-col" [class.col-sorted]="ordenAnuladas.columna === 'fecha'"
                  (click)="ordenarTabla('anuladas', 'fecha')" title="Ordenar por Fecha">
                  Fecha <span class="sort-indicator" [class.active]="ordenAnuladas.columna === 'fecha'">{{
                    getIconoOrden(ordenAnuladas, 'fecha') }}</span>
                </th>
                <th class="sortable-col" [class.col-sorted]="ordenAnuladas.columna === 'cobertura'"
                  (click)="ordenarTabla('anuladas', 'cobertura')" title="Ordenar por Cobertura">
                  Cobertura <span class="sort-indicator" [class.active]="ordenAnuladas.columna === 'cobertura'">{{
                    getIconoOrden(ordenAnuladas, 'cobertura') }}</span>
                </th>
                <th style="text-align: right;" class="sortable-col"
                  [class.col-sorted]="ordenAnuladas.columna === 'importe'" (click)="ordenarTabla('anuladas', 'importe')"
                  title="Ordenar por Importe">
                  Importe <span class="sort-indicator" [class.active]="ordenAnuladas.columna === 'importe'">{{
                    getIconoOrden(ordenAnuladas, 'importe') }}</span>
                </th>
                <th style="text-align: center;">Doc. Anulador</th>
                <th style="text-align: center;">Acci\xF3n</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="!facturasAnuladasPage || facturasAnuladasPage.content.length === 0">
                <td colspan="6" class="text-center py-4 text-muted">No hay documentos con anulaci\xF3n manual registrada.
                </td>
              </tr>
              <tr *ngFor="let fa of facturasAnuladasPage?.content" class="clickable-row"
                (click)="abrirModalDetalleAnulacion(fa)"
                title="Haga clic para ver el detalle del documento anulado y su anulador">
                <td class="font-bold font-mono">
                  <div>{{ formatearComprobante(fa) }}</div>
                  <span *ngIf="fa.tieneSolicitudReversion" class="badge-reversion-pendiente"
                    [title]="'Reportado por ' + (fa.usuarioSolicitanteReversion || 'Operador') + (fa.motivoSolicitudReversion ? ': ' + fa.motivoSolicitudReversion : '')">
                    \u26A0\uFE0F Anulaci\xF3n err\xF3nea reportada
                  </span>
                </td>
                <td>{{ formatearFechaSimple(fa.fecha) }}</td>
                <td class="text-secondary">{{ fa.cobertura }}</td>
                <td style="text-align: right;">{{ formatearMoneda(fa.importe) }}</td>
                <td style="text-align: center;">
                  <span class="badge-doc-anulador" [class.badge-vacio]="!fa.comprobanteAnulador">
                    {{ fa.comprobanteAnulador || '\u2014' }}
                  </span>
                </td>
                <td style="text-align: center;">
                  <button class="btn-table-revert"
                    (click)="cambiarAnulacion(fa.idCabecera, false); $event.stopPropagation()">
                    \u2713 Reactivar
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pagination-bar" *ngIf="facturasAnuladasPage && facturasAnuladasPage.totalPages > 1">
          <span class="pagination-info">
            P\xE1gina {{ facturasAnuladasPage.number + 1 }} de {{ facturasAnuladasPage.totalPages }}
          </span>
          <div class="pagination-buttons">
            <button class="btn-page" [disabled]="facturasAnuladasPage.first"
              (click)="cargarFacturasAnuladas(paginaActualAnuladas - 1)">
              \u25C0 Anterior
            </button>
            <button class="btn-page" [disabled]="facturasAnuladasPage.last"
              (click)="cargarFacturasAnuladas(paginaActualAnuladas + 1)">
              Siguiente \u25B6
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Anular Factura con Documento Anulador -->
    <div class="modal-backdrop" *ngIf="modalAnulacionVisible">
      <div class="modal-dialog modal-dialog-lg">
        <div class="modal-header">
          <h4>Anular Documento</h4>
          <button class="modal-close" (click)="cerrarModalAnulacion()" [disabled]="modalGuardando">\u2715</button>
        </div>
        <div class="modal-body">
          <p class="modal-intro">
            Para registrar la anulaci\xF3n de un documento, debe indicar obligatoriamente el comprobante
            anulador (ej: Nota de Cr\xE9dito o D\xE9bito). Ambos quedar\xE1n excluidos de los totales contables del Tablero de
            Control.
          </p>

          <!-- SECCI\xD3N 1: Factura a Anular -->
          <div class="modal-section-card">
            <h5 class="section-title">
              <span class="step-num">1</span> Documento a Anular
            </h5>
            <div class="modal-doc-search-grid">
              <div class="form-group">
                <label>Tipo:</label>
                <select class="form-control" [(ngModel)]="modalAnulTipo">
                  <option value="FC">FC</option>
                  <option value="FAC">FAC</option>
                  <option value="FCE">FCE</option>
                  <option value="FCA">FCA</option>
                  <option value="NCE">NCE</option>
                  <option value="NC">NC</option>
                  <option value="NDE">NDE</option>
                  <option value="ND">ND</option>
                </select>
              </div>

              <div class="form-group">
                <label>Letra:</label>
                <select class="form-control" [(ngModel)]="modalAnulLetra">
                  <option value="A">A</option>
                  <option value="B">B</option>
                </select>
              </div>

              <div class="form-group">
                <label>Pto. Venta:</label>
                <input type="number" class="form-control" placeholder="Ej: 30" [(ngModel)]="modalAnulPtoVta" />
              </div>

              <div class="form-group">
                <label>N\xFAmero:</label>
                <input type="number" class="form-control" placeholder="Ej: 12345" [(ngModel)]="modalAnulNumero"
                  (keyup.enter)="buscarDocAAnularModal()" />
              </div>

              <div class="form-group-btn">
                <button type="button" class="btn-primary" (click)="buscarDocAAnularModal()"
                  [disabled]="buscandoModalDoc || modalGuardando">
                  {{ buscandoModalDoc ? 'Buscando...' : 'Buscar' }}
                </button>
              </div>
            </div>

            <div class="modal-alert alert-danger" *ngIf="errorModalDoc">
              \u26A0\uFE0F {{ errorModalDoc }}
            </div>

            <!-- Previsualizaci\xF3n del documento encontrado para anular -->
            <div class="doc-preview-box" *ngIf="docAAnularModal">
              <div class="doc-preview-header">
                <span class="preview-badge badge-target font-mono">{{ formatearComprobante(docAAnularModal) }}</span>
                <span class="preview-amount">{{ formatearMoneda(docAAnularModal.importe) }}</span>
              </div>
              <div class="doc-preview-body">
                <span><strong>Cobertura:</strong> {{ docAAnularModal.cobertura }}</span>
                <span><strong>Fecha:</strong> {{ formatearFechaSimple(docAAnularModal.fecha) }}</span>
                <span class="grupo-pill" *ngIf="docAAnularModal.asociadogrupo"><strong>Grupo:</strong> #{{
                  docAAnularModal.asociadogrupo }}</span>
                <span class="grupo-pill grupo-missing" *ngIf="!docAAnularModal.asociadogrupo">Sin asociadogrupo
                  asignado</span>
                <span class="preview-status status-check" *ngIf="docAAnularModal.asociadogrupo">\u2713 Documento identificado
                  para anulaci\xF3n</span>
              </div>
            </div>

            <!-- Alerta informativa de Solicitud de Anulaci\xF3n de Operador -->
            <div class="solicitud-anulacion-alerta" *ngIf="docAAnularModal?.tieneSolicitudAnulacion">
              <span class="alerta-icono">\u26A0\uFE0F</span>
              <div class="alerta-contenido">
                <div class="alerta-titulo">Solicitud de anulaci\xF3n recibida de <strong>{{ docAAnularModal?.usuarioSolicitante || 'Operador' }}</strong></div>
                <div class="alerta-motivo" *ngIf="docAAnularModal?.motivoSolicitudAnulacion">
                  <strong>Motivo indicado:</strong> "{{ docAAnularModal?.motivoSolicitudAnulacion }}"
                </div>
              </div>
            </div>
          </div>

          <!-- SECCI\xD3N 2: Documento Anulador -->
          <div class="modal-section-card mt-3">
            <h5 class="section-title">
              <span class="step-num">2</span> Documento Anulador (Obligatorio)
              <span class="grupo-pill" *ngIf="docAAnularModal?.asociadogrupo">Grupo #{{ docAAnularModal?.asociadogrupo
                }}</span>
            </h5>

            <div class="modal-info-box" *ngIf="!docAAnularModal">
              Primero busc\xE1 e identific\xE1 el <strong>Documento a Anular</strong> en el Paso 1 para listar los
              comprobantes disponibles dentro de su grupo.
            </div>

            <ng-container *ngIf="docAAnularModal">
              <div class="modal-alert alert-danger" *ngIf="errorCandidatosAnulador">
                \u26A0\uFE0F {{ errorCandidatosAnulador }}
              </div>

              <div class="modal-info-box" *ngIf="cargandoCandidatosAnulador">
                Buscando comprobantes disponibles en el grupo #{{ docAAnularModal.asociadogrupo }}...
              </div>

              <ng-container *ngIf="!cargandoCandidatosAnulador && !errorCandidatosAnulador">
                <div class="modal-info-box" *ngIf="candidatosAnulador.length === 0">
                  No existen otros comprobantes elegibles (no anulados y excluyendo recibos/OP) dentro del grupo
                  <strong>#{{ docAAnularModal.asociadogrupo }}</strong>.
                </div>

                <ng-container *ngIf="candidatosAnulador.length > 0">
                  <div class="candidatos-filter-box">
                    <input type="text" class="form-control" aria-label="Filtrar documentos candidatos del grupo"
                      placeholder="Filtrar comprobantes del grupo (tipo, n\xFAmero, fecha, importe)..."
                      [(ngModel)]="filtroCandidatoAnulador" />
                    <span class="candidatos-count">
                      {{ candidatosAnuladorFiltrados.length }} de {{ candidatosAnulador.length }} disponibles
                    </span>
                  </div>

                  <div class="modal-info-box" *ngIf="candidatosAnuladorFiltrados.length === 0">
                    Ning\xFAn comprobante del grupo coincide con "{{ filtroCandidatoAnulador }}".
                  </div>

                  <div class="candidatos-list" *ngIf="candidatosAnuladorFiltrados.length > 0">
                    <button type="button" class="candidato-item" *ngFor="let cand of candidatosAnuladorFiltrados"
                      [class.selected]="docAnuladorModal?.idCabecera === cand.idCabecera" [disabled]="modalGuardando"
                      (click)="seleccionarCandidatoAnulador(cand)">
                      <div class="candidato-main">
                        <span class="preview-badge badge-anulador font-mono">{{ formatearComprobante(cand) }}</span>
                        <span class="candidato-meta">
                          <span>{{ formatearFechaSimple(cand.fecha) }}</span>
                          <span *ngIf="cand.cobertura">\xB7 {{ cand.cobertura }}</span>
                        </span>
                      </div>
                      <div class="candidato-right">
                        <span class="candidato-amount">{{ formatearMoneda(cand.importe) }}</span>
                        <span class="candidato-select-hint">
                          {{ docAnuladorModal?.idCabecera === cand.idCabecera ? '\u2713 Seleccionado' : 'Seleccionar' }}
                        </span>
                      </div>
                    </button>
                  </div>
                </ng-container>
              </ng-container>
            </ng-container>

            <div class="modal-alert alert-danger" *ngIf="errorModalAnulador">
              \u26A0\uFE0F {{ errorModalAnulador }}
            </div>

            <!-- Previsualizaci\xF3n del documento anulador seleccionado -->
            <div class="doc-preview-box preview-anulador" *ngIf="docAnuladorModal">
              <div class="doc-preview-header">
                <span class="preview-badge badge-anulador font-mono">{{ formatearComprobante(docAnuladorModal) }}</span>
                <span class="preview-amount">{{ formatearMoneda(docAnuladorModal.importe) }}</span>
              </div>
              <div class="doc-preview-body">
                <span><strong>Cobertura:</strong> {{ docAnuladorModal.cobertura }}</span>
                <span><strong>Fecha:</strong> {{ formatearFechaSimple(docAnuladorModal.fecha) }}</span>
                <span class="grupo-pill" *ngIf="docAnuladorModal.asociadogrupo && docAnuladorModal.asociadogrupo === docAAnularModal?.asociadogrupo"><strong>Grupo:</strong> #{{
                  docAnuladorModal.asociadogrupo }}</span>
                <span class="grupo-pill grupo-missing" *ngIf="docAnuladorModal.asociadogrupo && docAnuladorModal.asociadogrupo !== docAAnularModal?.asociadogrupo">
                  \u26A0\uFE0F Grupo origen #{{ docAnuladorModal.asociadogrupo }} (se unificar\xE1 a #{{ docAAnularModal?.asociadogrupo }})
                </span>
                <span class="preview-status status-check">\u2713 Comprobante anulador verificado</span>
              </div>
            </div>
          </div>

          <!-- Resumen de Asociaci\xF3n -->
          <div class="modal-summary-card mt-3" *ngIf="docAAnularModal && docAnuladorModal">
            <div class="summary-relation">
              <span class="summary-doc font-mono">{{ formatearComprobante(docAAnularModal) }}</span>
              <span class="summary-arrow">\u2794 queda anulado por \u2794</span>
              <span class="summary-doc anulador font-mono">{{ formatearComprobante(docAnuladorModal) }}</span>
            </div>
            <p class="summary-hint">
              Al confirmar, ambos comprobantes ser\xE1n excluidos de las estad\xEDsticas y paneles contables.
            </p>
          </div>
        </div>

        <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <button type="button" class="btn-rechazar-solicitud"
              *ngIf="docAAnularModal?.tieneSolicitudAnulacion"
              (click)="abrirModalRechazoSolicitud()" [disabled]="modalGuardando || rechazandoSolicitud">
              \u{1F6AB} Rechazar solicitud
            </button>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn-secondary" (click)="cerrarModalAnulacion()" [disabled]="modalGuardando || rechazandoSolicitud">
              Cancelar
            </button>
            <button class="btn-danger" (click)="confirmarAnulacionModal()"
              [disabled]="modalGuardando || rechazandoSolicitud || !docAAnularModal || !docAnuladorModal">
              {{ modalGuardando ? 'Procesando anulaci\xF3n...' : '\u274C Confirmar Anulaci\xF3n' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Detalle de Documento Anulado y su Anulador -->
    <div class="modal-backdrop" *ngIf="modalDetalleAnulacionVisible" (click)="cerrarModalDetalleAnulacion()">
      <div class="modal-dialog modal-dialog-lg" *ngIf="detalleAnulacionSeleccionada as det"
        (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h4>Detalle de Documento Anulado y su Anulador</h4>
          <button class="modal-close" (click)="cerrarModalDetalleAnulacion()">\u2715</button>
        </div>

        <div class="modal-body">
          <!-- Alerta informativa si existe una solicitud de Anulaci\xF3n Err\xF3nea pendiente -->
          <div class="solicitud-anulacion-alerta mb-3" *ngIf="det.tieneSolicitudReversion">
            <span class="alerta-icono">\u26A0\uFE0F</span>
            <div class="alerta-contenido">
              <div class="alerta-titulo">
                Solicitud de reversi\xF3n ("Anulaci\xF3n err\xF3nea") enviada por
                <strong>{{ det.usuarioSolicitanteReversion || 'Operador' }}</strong>
              </div>
              <div class="alerta-motivo" *ngIf="det.motivoSolicitudReversion">
                <strong>Motivo indicado:</strong> "{{ det.motivoSolicitudReversion }}"
              </div>
            </div>
          </div>

          <!-- Resumen de Relaci\xF3n -->
          <div class="modal-summary-card mb-3">
            <div class="summary-relation">
              <span class="summary-doc font-mono">{{ formatearComprobante(det) }}</span>
              <span class="summary-arrow">\u2794 anulado con \u2794</span>
              <span class="summary-doc anulador font-mono">
                {{ det.comprobanteAnulador || 'Sin comprobante anulador vinculado' }}
              </span>
            </div>
          </div>

          <!-- SECCI\xD3N 1: Documento Anulado -->
          <div class="modal-section-card">
            <h5 class="section-title">
              <span class="step-num">1</span> Documento Anulado
            </h5>
            <div class="doc-preview-box">
              <div class="doc-preview-header">
                <span class="preview-badge badge-target font-mono">{{ formatearComprobante(det) }}</span>
                <span class="preview-amount">{{ formatearMoneda(det.importe) }}</span>
              </div>
              <div class="detalle-anulacion-grid mt-2">
                <div class="detalle-field">
                  <span class="detalle-label">Cobertura</span>
                  <span class="detalle-val">
                    {{ det.cobertura || '\u2014' }}
                    <small *ngIf="det.codigoCobertura" class="text-muted">({{ det.codigoCobertura }})</small>
                  </span>
                </div>
                <div class="detalle-field">
                  <span class="detalle-label">Tipo de Registro</span>
                  <span class="detalle-val">{{ det.tipoRegistro || 'No especificado' }}</span>
                </div>
                <div class="detalle-field">
                  <span class="detalle-label">Fecha de Emisi\xF3n</span>
                  <span class="detalle-val">{{ formatearFechaSimple(det.fecha) }}</span>
                </div>
                <div class="detalle-field">
                  <span class="detalle-label">Per\xEDodo Contable</span>
                  <span class="detalle-val">{{ formatearFechaSimple(det.periodo) }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- SECCI\xD3N 2: Documento Anulador -->
          <div class="modal-section-card mt-3">
            <h5 class="section-title">
              <span class="step-num">2</span> Documento Anulador (Contrapartida)
            </h5>

            <div class="modal-info-box" *ngIf="!det.idCabeceraAnulador && !det.comprobanteAnulador">
              Este documento no registra un comprobante anulador de contrapartida asociado.
            </div>

            <div class="doc-preview-box preview-anulador" *ngIf="det.idCabeceraAnulador || det.comprobanteAnulador">
              <div class="doc-preview-header">
                <span class="preview-badge badge-anulador font-mono">
                  {{ det.comprobanteAnulador || (det.tipoAnulador ? (det.tipoAnulador + ' ' + (det.letraAnulador || '') + ' ' + det.ptovtaAnulador + '-' + det.numeroAnulador) : ('ID #' + det.idCabeceraAnulador)) }}
                </span>
                <span class="preview-amount" *ngIf="det.importeAnulador != null">
                  {{ formatearMoneda(det.importeAnulador) }}
                </span>
              </div>
              <div class="detalle-anulacion-grid mt-2">
                <div class="detalle-field">
                  <span class="detalle-label">Cobertura</span>
                  <span class="detalle-val">
                    {{ det.coberturaAnulador || det.cobertura || '\u2014' }}
                    <small *ngIf="det.codigoCoberturaAnulador" class="text-muted">({{ det.codigoCoberturaAnulador }})</small>
                  </span>
                </div>
                <div class="detalle-field">
                  <span class="detalle-label">Tipo de Registro</span>
                  <span class="detalle-val">{{ det.tipoRegistroAnulador || det.tipoRegistro || 'No especificado' }}</span>
                </div>
                <div class="detalle-field">
                  <span class="detalle-label">Fecha de Emisi\xF3n</span>
                  <span class="detalle-val">{{ formatearFechaSimple(det.fechaAnulador || null) }}</span>
                </div>
                <div class="detalle-field">
                  <span class="detalle-label">Per\xEDodo Contable</span>
                  <span class="detalle-val">{{ formatearFechaSimple(det.periodoAnulador || null) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn-table-revert" (click)="reactivarDesdeModalDetalle()"
              [disabled]="cargando || rechazandoSolicitudReversion">
              {{ det.tieneSolicitudReversion ? '\u2713 Confirmar Reversi\xF3n (Reactivar Documento)' : '\u2713 Revertir Anulaci\xF3n (Reactivar Documento)' }}
            </button>
            <button type="button" class="btn-rechazar-solicitud"
              *ngIf="det.tieneSolicitudReversion"
              (click)="abrirModalRechazoReversion()"
              [disabled]="cargando || rechazandoSolicitudReversion">
              \u{1F6AB} Rechazar solicitud
            </button>
          </div>
          <button type="button" class="btn-secondary" (click)="cerrarModalDetalleAnulacion()"
            [disabled]="cargando || rechazandoSolicitudReversion">
            Cerrar
          </button>
        </div>
      </div>
    </div>

    <!-- ================================================================= -->
    <!-- 5. HISTORIAL DE AJUSTES -->
    <!-- ================================================================= -->
    <div *ngIf="subSolapaActiva === 'historial'" class="panel-card fade-in">
      <div class="panel-header">
        <div class="panel-header-info">
          <h3>Historial y Auditor\xEDa de Ajustes Contables</h3>
          <p class="panel-desc">
            Registro inmutable de todas las operaciones realizadas por los operadores en el m\xF3dulo contable.
          </p>
        </div>
        <button type="button" class="btn-exportar-excel" (click)="exportarAExcel()" [disabled]="cargando"
          title="Exportar a Excel (.xlsx)">
          <svg class="icon-excel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Exportar a Excel
        </button>
      </div>

      <div class="filter-bar">
        <div class="filter-input-wrapper">
          <input type="text" class="form-control"
            placeholder="Buscar por referencia (comprobante, c\xF3digo cobertura, etc.)..."
            [(ngModel)]="filtroHistorialRef" (keyup.enter)="buscarHistorialConFiltro()" />
          <button class="btn-primary" (click)="buscarHistorialConFiltro()" [disabled]="cargando">
            Filtrar
          </button>
          <button class="btn-secondary" (click)="limpiarFiltroHistorial()" *ngIf="filtroHistorialRef">
            Limpiar
          </button>
        </div>
      </div>

      <div class="table-responsive mt-3">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 160px;" class="sortable-col" [class.col-sorted]="ordenHistorial.columna === 'fechaHora'"
                (click)="ordenarTabla('historial', 'fechaHora')" title="Ordenar por Fecha y Hora">
                Fecha y Hora <span class="sort-indicator" [class.active]="ordenHistorial.columna === 'fechaHora'">{{
                  getIconoOrden(ordenHistorial, 'fechaHora') }}</span>
              </th>
              <th class="sortable-col" [class.col-sorted]="ordenHistorial.columna === 'operacion'"
                (click)="ordenarTabla('historial', 'operacion')" title="Ordenar por Operaci\xF3n">
                Operaci\xF3n <span class="sort-indicator" [class.active]="ordenHistorial.columna === 'operacion'">{{
                  getIconoOrden(ordenHistorial, 'operacion') }}</span>
              </th>
              <th class="sortable-col" [class.col-sorted]="ordenHistorial.columna === 'referencia'"
                (click)="ordenarTabla('historial', 'referencia')" title="Ordenar por Referencia">
                Referencia <span class="sort-indicator" [class.active]="ordenHistorial.columna === 'referencia'">{{
                  getIconoOrden(ordenHistorial, 'referencia') }}</span>
              </th>
              <th class="sortable-col" [class.col-sorted]="ordenHistorial.columna === 'valorAnterior'"
                (click)="ordenarTabla('historial', 'valorAnterior')" title="Ordenar por Valor Anterior">
                Valor Anterior <span class="sort-indicator"
                  [class.active]="ordenHistorial.columna === 'valorAnterior'">{{ getIconoOrden(ordenHistorial,
                  'valorAnterior') }}</span>
              </th>
              <th class="sortable-col" [class.col-sorted]="ordenHistorial.columna === 'valorNuevo'"
                (click)="ordenarTabla('historial', 'valorNuevo')" title="Ordenar por Valor Nuevo">
                Valor Nuevo <span class="sort-indicator" [class.active]="ordenHistorial.columna === 'valorNuevo'">{{
                  getIconoOrden(ordenHistorial, 'valorNuevo') }}</span>
              </th>
              <th style="width: 140px;" class="sortable-col" [class.col-sorted]="ordenHistorial.columna === 'usuario'"
                (click)="ordenarTabla('historial', 'usuario')" title="Ordenar por Usuario">
                Usuario <span class="sort-indicator" [class.active]="ordenHistorial.columna === 'usuario'">{{
                  getIconoOrden(ordenHistorial, 'usuario') }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr *ngIf="cargando && (!historialPage || historialPage.content.length === 0)">
              <td colspan="6" class="text-center py-4">Cargando registros de historial...</td>
            </tr>
            <tr *ngIf="!cargando && historialPage?.content?.length === 0">
              <td colspan="6" class="text-center py-4 text-muted">No se registran cambios en el historial.</td>
            </tr>
            <tr *ngFor="let h of historialPage?.content">
              <td class="text-secondary">{{ formatearFechaHora(h.fechaHora) }}</td>
              <td>
                <span class="op-badge">{{ h.tipoOperacionDescripcion || h.tipoOperacionCodigo }}</span>
              </td>
              <td class="font-bold">{{ h.referencia }}</td>
              <td class="text-muted"><del *ngIf="h.valorAnterior">{{ h.valorAnterior }}</del><span
                  *ngIf="!h.valorAnterior">\u2014</span></td>
              <td class="text-success font-bold">{{ h.valorNuevo }}</td>
              <td><span class="user-pill">{{ h.usuario }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination-bar" *ngIf="historialPage && historialPage.totalPages > 1">
        <span class="pagination-info">
          P\xE1gina {{ historialPage.number + 1 }} de {{ historialPage.totalPages }} ({{ historialPage.totalElements }}
          eventos)
        </span>
        <div class="pagination-buttons">
          <button class="btn-page" [disabled]="historialPage.first || cargando"
            (click)="cargarHistorial(paginaActualHistorial - 1)">
            \u25C0 Anterior
          </button>
          <button class="btn-page" [disabled]="historialPage.last || cargando"
            (click)="cargarHistorial(paginaActualHistorial + 1)">
            Siguiente \u25B6
          </button>
        </div>
      </div>
    </div>

  </div>

  <!-- Modal de \xC9xito para Operaciones Confirmadas -->
  <div class="modal-backdrop modal-backdrop-success" *ngIf="modalExitoVisible" (click)="cerrarModalExito()">
    <div class="modal-dialog modal-dialog-success" (click)="$event.stopPropagation()">
      <div class="modal-success-header">
        <button type="button" class="modal-close" (click)="cerrarModalExito()" title="Cerrar">\u2715</button>
      </div>
      <div class="modal-success-body">
        <div class="modal-success-icon-wrap">
          <span class="modal-success-icon">\u2713</span>
        </div>
        <h4 class="modal-success-title">{{ modalExitoTitulo }}</h4>
        <p class="modal-success-message" [innerHTML]="modalExitoMensaje"></p>
      </div>
      <div class="modal-success-footer">
        <button type="button" class="btn-success-modal" (click)="cerrarModalExito()" autofocus>
          Aceptar
        </button>
      </div>
    </div>
  </div>

  <!-- Modal Rechazar Solicitud de Anulaci\xF3n -->
  <div class="modal-backdrop" *ngIf="modalRechazoVisible" (click)="cerrarModalRechazoSolicitud()">
    <div class="modal-dialog" (click)="$event.stopPropagation()">
      <div class="modal-header">
        <h4>Rechazar Solicitud de Anulaci\xF3n</h4>
        <button class="modal-close" (click)="cerrarModalRechazoSolicitud()" [disabled]="rechazandoSolicitud">\u2715</button>
      </div>
      <div class="modal-body">
        <p class="modal-intro">
          \xBFEst\xE1 seguro de que desea rechazar la solicitud de anulaci\xF3n recibida para este comprobante?
        </p>
        <div class="doc-preview-box" *ngIf="docAAnularModal" style="margin-bottom: 1rem;">
          <div class="doc-preview-header">
            <span class="preview-badge badge-target font-mono">{{ formatearComprobante(docAAnularModal) }}</span>
            <span class="preview-amount">{{ formatearMoneda(docAAnularModal.importe) }}</span>
          </div>
          <div class="doc-preview-body">
            <span><strong>Solicitado por:</strong> {{ docAAnularModal.usuarioSolicitante || 'Operador' }}</span>
            <span *ngIf="docAAnularModal.motivoSolicitudAnulacion"><strong>Motivo original:</strong> "{{ docAAnularModal.motivoSolicitudAnulacion }}"</span>
          </div>
        </div>
        <div class="form-group">
          <label>Motivo del rechazo (opcional):</label>
          <textarea class="form-control" rows="3" [(ngModel)]="motivoRechazoSolicitud"
            placeholder="Indique las razones por las cuales no corresponde anular este comprobante..."></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-secondary" (click)="cerrarModalRechazoSolicitud()" [disabled]="rechazandoSolicitud">
          Cancelar
        </button>
        <button class="btn-warning-rechazo" (click)="confirmarRechazarSolicitud()" [disabled]="rechazandoSolicitud">
          {{ rechazandoSolicitud ? 'Rechazando...' : '\u{1F6AB} Confirmar Rechazo' }}
        </button>
      </div>
    </div>
  </div>

  <!-- Modal Rechazar Solicitud de Reversi\xF3n ("Anulaci\xF3n err\xF3nea") -->
  <div class="modal-backdrop" *ngIf="modalRechazoReversionVisible" (click)="cerrarModalRechazoReversion()">
    <div class="modal-dialog" (click)="$event.stopPropagation()">
      <div class="modal-header">
        <h4>Rechazar Solicitud de Anulaci\xF3n Err\xF3nea</h4>
        <button class="modal-close" (click)="cerrarModalRechazoReversion()" [disabled]="rechazandoSolicitudReversion">\u2715</button>
      </div>
      <div class="modal-body">
        <p class="modal-intro">
          \xBFEst\xE1 seguro de que desea rechazar la solicitud de reversi\xF3n? El comprobante continuar\xE1 anulado y se notificar\xE1 al operador.
        </p>
        <div class="doc-preview-box" *ngIf="detalleAnulacionSeleccionada" style="margin-bottom: 1rem;">
          <div class="doc-preview-header">
            <span class="preview-badge badge-target font-mono">{{ formatearComprobante(detalleAnulacionSeleccionada) }}</span>
            <span class="preview-amount">{{ formatearMoneda(detalleAnulacionSeleccionada.importe) }}</span>
          </div>
          <div class="doc-preview-body">
            <span><strong>Reportado por:</strong> {{ detalleAnulacionSeleccionada.usuarioSolicitanteReversion || 'Operador' }}</span>
            <span *ngIf="detalleAnulacionSeleccionada.motivoSolicitudReversion"><strong>Motivo original:</strong> "{{ detalleAnulacionSeleccionada.motivoSolicitudReversion }}"</span>
          </div>
        </div>
        <div class="form-group">
          <label>Motivo del rechazo (opcional):</label>
          <textarea class="form-control" rows="3" [(ngModel)]="motivoRechazoReversion"
            placeholder="Indique por qu\xE9 corresponde mantener anulado este comprobante..."></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-secondary" (click)="cerrarModalRechazoReversion()" [disabled]="rechazandoSolicitudReversion">
          Cancelar
        </button>
        <button class="btn-warning-rechazo" (click)="confirmarRechazarSolicitudReversion()" [disabled]="rechazandoSolicitudReversion">
          {{ rechazandoSolicitudReversion ? 'Rechazando...' : '\u{1F6AB} Confirmar Rechazo' }}
        </button>
      </div>
    </div>
  </div>
</div>`, styles: ['/* src/app/features/gestion-contable/gestion-contable.component.css */\n.gestion-contable-container {\n  padding: 1.5rem 2rem;\n  max-width: 1400px;\n  margin: 0 auto;\n}\n.header-section {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  margin-bottom: 1.5rem;\n  border-bottom: 1px solid var(--border-color, #e2e8f0);\n  padding-bottom: 1rem;\n}\n.main-title {\n  font-size: 1.75rem;\n  font-weight: 700;\n  color: var(--text-primary, #1e293b);\n  margin: 0;\n}\n.subtitle {\n  font-size: 0.95rem;\n  color: var(--text-secondary, #64748b);\n  margin-top: 0.25rem;\n}\n.alert-banner {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  padding: 0.85rem 1.25rem;\n  border-radius: 8px;\n  margin-bottom: 1.25rem;\n  font-size: 0.95rem;\n  animation: fadeIn 0.3s ease;\n}\n.alert-success {\n  background-color: #ecfdf5;\n  color: #065f46;\n  border: 1px solid #a7f3d0;\n}\n.alert-danger {\n  background-color: #fef2f2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n.alert-icon {\n  font-weight: bold;\n  font-size: 1.1rem;\n}\n.alert-text {\n  flex: 1;\n}\n.alert-close {\n  background: none;\n  border: none;\n  color: inherit;\n  font-size: 1rem;\n  cursor: pointer;\n  padding: 0 0.25rem;\n  opacity: 0.7;\n}\n.alert-close:hover {\n  opacity: 1;\n}\n.subtabs-bar {\n  display: flex;\n  gap: 0.75rem;\n  margin-bottom: 1.5rem;\n  border-bottom: 2px solid var(--border-color, #e2e8f0);\n  padding-bottom: 0.5rem;\n  overflow-x: auto;\n}\n.subtab-btn {\n  background: transparent;\n  border: none;\n  padding: 0.65rem 1.25rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  color: var(--text-secondary, #64748b);\n  border-radius: 8px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  white-space: nowrap;\n}\n.subtab-btn:hover {\n  background: var(--bg-hover, #f1f5f9);\n  color: var(--text-primary, #0f172a);\n}\n.subtab-btn.active {\n  background: var(--primary-color, #2563eb);\n  color: #ffffff;\n  box-shadow: 0 2px 4px rgba(37, 99, 235, 0.25);\n}\n.panel-card {\n  background: var(--bg-card, #ffffff);\n  border: 1px solid var(--border-color, #e2e8f0);\n  border-radius: 12px;\n  padding: 1.75rem;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);\n}\n.panel-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  gap: 1.5rem;\n  margin-bottom: 1.5rem;\n  flex-wrap: wrap;\n}\n.panel-header-info {\n  flex: 1;\n  min-width: 250px;\n}\n.panel-header h3 {\n  font-size: 1.25rem;\n  font-weight: 700;\n  color: var(--text-primary, #1e293b);\n  margin: 0;\n}\n.panel-desc {\n  font-size: 0.9rem;\n  color: var(--text-secondary, #64748b);\n  margin-top: 0.35rem;\n}\n.btn-exportar-excel {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.5rem;\n  background-color: #107c41;\n  color: #ffffff;\n  border: 1px solid #0e6b37;\n  padding: 0.6rem 1.15rem;\n  border-radius: 8px;\n  font-size: 0.875rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n  box-shadow: 0 1px 2px rgba(16, 124, 65, 0.2);\n}\n.btn-exportar-excel:hover:not(:disabled) {\n  background-color: #0e6b37;\n  border-color: #0b532b;\n  box-shadow: 0 2px 6px rgba(16, 124, 65, 0.3);\n  transform: translateY(-1px);\n}\n.btn-exportar-excel:active:not(:disabled) {\n  transform: translateY(0);\n}\n.btn-exportar-excel:disabled {\n  opacity: 0.55;\n  cursor: not-allowed;\n  transform: none;\n}\n.panel-header-actions {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  flex-wrap: wrap;\n}\n.btn-anular-doc {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.5rem;\n  background-color: #dc2626;\n  color: #ffffff;\n  border: 1px solid #b91c1c;\n  padding: 0.6rem 1.15rem;\n  border-radius: 8px;\n  font-size: 0.875rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n  box-shadow: 0 1px 2px rgba(220, 38, 38, 0.2);\n}\n.btn-anular-doc:hover:not(:disabled) {\n  background-color: #b91c1c;\n  border-color: #991b1b;\n  box-shadow: 0 2px 6px rgba(220, 38, 38, 0.3);\n  transform: translateY(-1px);\n}\n.btn-anular-doc:active:not(:disabled) {\n  transform: translateY(0);\n}\n.btn-anular-doc:disabled {\n  opacity: 0.55;\n  cursor: not-allowed;\n  transform: none;\n}\n.icon-excel {\n  width: 16px;\n  height: 16px;\n  flex-shrink: 0;\n}\n.search-box-card {\n  background: var(--bg-subtle, #f8fafc);\n  border: 1px solid var(--border-color, #e2e8f0);\n  border-radius: 10px;\n  padding: 1.25rem;\n  margin-bottom: 1.5rem;\n}\n.search-box-card label,\n.search-box-label {\n  display: block;\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-secondary, #475569);\n  margin-bottom: 0.45rem;\n}\n.search-box-card h4 {\n  font-size: 1rem;\n  font-weight: 600;\n  color: var(--text-primary, #1e293b);\n  margin-top: 0;\n  margin-bottom: 0.85rem;\n}\n.search-input-group {\n  display: flex;\n  gap: 0.75rem;\n  max-width: 600px;\n  margin-top: 0.5rem;\n}\n.form-control {\n  padding: 0.6rem 0.85rem;\n  border: 1px solid var(--border-color, #cbd5e1);\n  border-radius: 6px;\n  font-size: 0.95rem;\n  background-color: var(--bg-input, #ffffff);\n  color: var(--text-primary, #0f172a);\n  transition: border-color 0.15s ease;\n}\n.form-control:focus {\n  outline: none;\n  border-color: var(--primary-color, #2563eb);\n  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);\n}\n.input-large {\n  width: 100%;\n  max-width: 650px;\n}\n.doc-search-grid {\n  display: grid;\n  grid-template-columns: 120px 95px 155px minmax(200px, 1fr) auto;\n  gap: 1rem 1.25rem;\n  align-items: end;\n  max-width: 880px;\n  width: 100%;\n}\n.doc-search-grid .form-group {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n}\n.form-group label {\n  display: block;\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-secondary, #475569);\n  margin-bottom: 0.4rem;\n}\n.doc-search-grid .form-group label {\n  white-space: nowrap;\n}\n.doc-search-grid .form-control {\n  width: 100%;\n  min-width: 0;\n  height: 42px;\n  box-sizing: border-box;\n  padding: 0.5rem 0.85rem;\n}\n.doc-search-grid select.form-control {\n  text-overflow: ellipsis;\n  cursor: pointer;\n}\n.form-group-btn {\n  display: flex;\n  align-items: flex-end;\n}\n.doc-search-grid .form-group-btn .btn-primary {\n  height: 42px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 0 1.4rem;\n}\n@media (max-width: 1024px) {\n  .doc-search-grid {\n    grid-template-columns: minmax(110px, 1fr) minmax(90px, 0.85fr) minmax(135px, 1.15fr) minmax(170px, 1.5fr);\n    max-width: 100%;\n  }\n  .doc-search-grid .form-group-btn {\n    grid-column: 1 / -1;\n  }\n}\n@media (max-width: 768px) {\n  .doc-search-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n  .doc-search-grid .form-group-btn .btn-primary {\n    width: 100%;\n  }\n}\n@media (max-width: 420px) {\n  .doc-search-grid {\n    grid-template-columns: 1fr;\n  }\n}\nbutton {\n  font-family: inherit;\n}\n.btn-primary {\n  background-color: var(--primary-color, #2563eb);\n  color: #ffffff;\n  border: none;\n  padding: 0.65rem 1.25rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background 0.15s ease;\n  white-space: nowrap;\n}\n.btn-primary:hover:not(:disabled) {\n  background-color: #1d4ed8;\n}\n.btn-primary:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n.btn-success {\n  background-color: #10b981;\n  color: #ffffff;\n  border: none;\n  padding: 0.65rem 1.35rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background 0.15s ease;\n}\n.btn-success:hover:not(:disabled) {\n  background-color: #059669;\n}\n.btn-danger {\n  background-color: #ef4444;\n  color: #ffffff;\n  border: none;\n  padding: 0.65rem 1.35rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background 0.15s ease;\n}\n.btn-danger:hover:not(:disabled) {\n  background-color: #dc2626;\n}\n.btn-secondary {\n  background-color: #94a3b8;\n  color: #ffffff;\n  border: none;\n  padding: 0.6rem 1.1rem;\n  font-size: 0.9rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n}\n.btn-secondary:hover {\n  background-color: #64748b;\n}\n.detail-card {\n  border: 1px solid var(--border-color, #e2e8f0);\n  background: var(--bg-card, #ffffff);\n  border-radius: 10px;\n  padding: 1.15rem 1.25rem;\n  margin-top: 0.85rem;\n  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);\n}\n.period-detail-card {\n  padding: 1rem 1.25rem;\n}\n.detail-row {\n  display: flex;\n  gap: 2.5rem;\n  margin-bottom: 1.25rem;\n}\n.detail-field {\n  display: flex;\n  flex-direction: column;\n  gap: 0.35rem;\n}\n.field-label {\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-secondary, #64748b);\n  text-transform: uppercase;\n  letter-spacing: 0.5px;\n}\n.field-value {\n  font-size: 1.05rem;\n  color: var(--text-primary, #0f172a);\n}\n.form-group-edit {\n  margin-top: 1.25rem;\n}\n.form-group-edit label {\n  display: block;\n  font-size: 0.9rem;\n  font-weight: 600;\n  color: var(--text-primary, #1e293b);\n  margin-bottom: 0.5rem;\n}\n.field-hint {\n  display: block;\n  font-size: 0.8rem;\n  color: var(--text-secondary, #64748b);\n  margin-top: 0.35rem;\n}\n.actions-bar {\n  margin-top: 1.5rem;\n  display: flex;\n  justify-content: flex-end;\n}\n.doc-banner {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  border-bottom: 1px solid var(--border-color, #e2e8f0);\n  padding-bottom: 0.65rem;\n  margin-bottom: 0.75rem;\n}\n.doc-badge {\n  background-color: rgba(37, 99, 235, 0.12);\n  color: #2563eb;\n  border: 1px solid rgba(37, 99, 235, 0.25);\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  font-weight: 700;\n  font-size: 0.875rem;\n  letter-spacing: 0.5px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n.doc-number {\n  font-size: 1.1rem;\n  font-weight: 700;\n  color: var(--text-primary, #1e293b);\n  margin-left: 0.75rem;\n}\n.doc-amount {\n  font-size: 1.25rem;\n  font-weight: 800;\n  color: #059669;\n}\n.doc-meta-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));\n  gap: 1rem;\n  background: var(--bg-subtle, #f8fafc);\n  padding: 0.75rem 1rem;\n  border-radius: 8px;\n  margin-bottom: 0.75rem;\n}\n.doc-meta-grid-3cols {\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n}\n.doc-meta-grid-3cols .meta-item:not(:first-child) {\n  border-left: 1px solid var(--border-color, #e2e8f0);\n  padding-left: 1rem;\n}\n.meta-item {\n  display: flex;\n  flex-direction: column;\n  gap: 0.25rem;\n}\n.meta-label {\n  font-size: 0.75rem;\n  font-weight: 600;\n  color: var(--text-secondary, #64748b);\n  text-transform: uppercase;\n  letter-spacing: 0.5px;\n}\n.meta-value {\n  font-size: 0.95rem;\n  color: var(--text-primary, #0f172a);\n  font-weight: 600;\n}\n.doc-action-row {\n  display: flex;\n  flex-direction: row;\n  align-items: center;\n  justify-content: space-between;\n  gap: 1rem;\n  padding-top: 0.35rem;\n  margin-top: 0.5rem;\n}\n.action-input-group {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  flex-shrink: 0;\n}\n.action-label {\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-primary, #1e293b);\n  margin-bottom: 0;\n  white-space: nowrap;\n}\n.action-date-input {\n  width: auto;\n  min-width: 155px;\n  height: 38px;\n  padding: 0.35rem 0.65rem;\n}\n.action-hint-group {\n  flex: 1;\n  padding: 0 0.5rem;\n}\n.action-hint-group .field-hint {\n  margin: 0;\n  font-size: 0.8rem;\n  line-height: 1.35;\n  color: #64748b;\n}\n.imputacion-badge {\n  display: inline-flex;\n  align-items: center;\n  font-family: monospace;\n  font-size: 0.8rem;\n  font-weight: 600;\n  padding: 0.25rem 0.6rem;\n  border-radius: 6px;\n  background: rgba(16, 185, 129, 0.12);\n  color: #10b981;\n  border: 1px solid rgba(16, 185, 129, 0.35);\n  white-space: nowrap;\n}\n.action-btn-group {\n  margin-left: auto;\n  flex-shrink: 0;\n}\n.action-btn-group .btn-success {\n  height: 38px;\n  display: inline-flex;\n  align-items: center;\n  gap: 0.5rem;\n  white-space: nowrap;\n  padding: 0 1.25rem;\n  font-size: 0.875rem;\n  font-weight: 600;\n}\n@media (max-width: 840px) {\n  .doc-meta-grid-3cols {\n    grid-template-columns: 1fr;\n  }\n  .doc-meta-grid-3cols .meta-item:not(:first-child) {\n    border-left: none;\n    padding-left: 0;\n    border-top: 1px solid var(--border-color, #e2e8f0);\n    padding-top: 0.5rem;\n  }\n  .doc-action-row {\n    flex-direction: column;\n    align-items: stretch;\n  }\n  .action-btn-group {\n    margin-left: 0;\n  }\n  .action-btn-group .btn-success {\n    width: 100%;\n    justify-content: center;\n  }\n}\n.badge-code {\n  background: #f1f5f9;\n  border: 1px solid #cbd5e1;\n  padding: 0.2rem 0.5rem;\n  border-radius: 4px;\n  font-family: monospace;\n  font-size: 0.95rem;\n}\n.badge-corrected {\n  color: #2563eb;\n  font-weight: 700;\n}\n.alias-custom {\n  font-weight: 600;\n  color: var(--text-primary, #0f172a);\n}\n.badge-custom-pill {\n  background-color: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n  font-size: 0.75rem;\n  font-weight: 600;\n  padding: 0.15rem 0.5rem;\n  border-radius: 9999px;\n  margin-left: 0.4rem;\n  display: inline-block;\n  vertical-align: middle;\n}\n.status-badge {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 125px;\n  box-sizing: border-box;\n  padding: 0.35rem 0.85rem;\n  border-radius: 20px;\n  font-size: 0.85rem;\n  font-weight: 700;\n  text-align: center;\n}\n.badge-considerar {\n  background-color: #d1fae5;\n  color: #065f46;\n  border: 1px solid #a7f3d0;\n}\n.badge-no-considerar {\n  background-color: #fee2e2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n.op-badge {\n  background-color: #e0f2fe;\n  color: #0369a1;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  font-size: 0.8rem;\n  font-weight: 600;\n}\n.user-pill {\n  background-color: #f1f5f9;\n  color: #334155;\n  padding: 0.2rem 0.5rem;\n  border-radius: 12px;\n  font-size: 0.85rem;\n  font-weight: 600;\n}\n.table-responsive {\n  overflow: clip;\n}\n:host {\n  --tabla-sticky-top: 64px;\n}\n.data-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.9rem;\n}\n.data-table th {\n  position: sticky;\n  top: var(--tabla-sticky-top);\n  z-index: 5;\n  background-color: var(--bg-subtle, #f8fafc);\n  color: var(--text-secondary, #475569);\n  padding: 0.75rem 1rem;\n  font-weight: 600;\n  text-align: left;\n  border-bottom: 2px solid var(--border-color, #e2e8f0);\n  box-shadow: inset 0 -2px 0 var(--border-color, #e2e8f0);\n}\n@media (max-width: 900px) {\n  .table-responsive {\n    overflow-x: auto;\n    overflow-y: hidden;\n  }\n  .data-table th {\n    position: static;\n  }\n}\n.data-table td {\n  padding: 0.75rem 1rem;\n  border-bottom: 1px solid var(--border-color, #f1f5f9);\n  color: var(--text-primary, #1e293b);\n  vertical-align: middle;\n}\n.data-table tr:hover {\n  background-color: var(--bg-hover, #f8fafc);\n}\n.btn-table-edit {\n  background-color: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n  padding: 0.35rem 0.75rem;\n  border-radius: 6px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n.btn-table-edit:hover {\n  background-color: #dbeafe;\n}\n.btn-table-revert {\n  background-color: #ecfdf5;\n  color: #047857;\n  border: 1px solid #a7f3d0;\n  padding: 0.35rem 0.75rem;\n  border-radius: 6px;\n  font-size: 0.85rem;\n  font-weight: 600;\n  cursor: pointer;\n}\n.btn-table-revert:hover {\n  background-color: #d1fae5;\n}\n.pagination-bar {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  margin-top: 1rem;\n  padding-top: 0.75rem;\n  border-top: 1px solid var(--border-color, #e2e8f0);\n}\n.pagination-info {\n  font-size: 0.85rem;\n  color: var(--text-secondary, #64748b);\n}\n.pagination-buttons {\n  display: flex;\n  gap: 0.5rem;\n}\n.btn-page {\n  background: var(--bg-card, #ffffff);\n  border: 1px solid var(--border-color, #cbd5e1);\n  padding: 0.4rem 0.85rem;\n  border-radius: 6px;\n  font-size: 0.85rem;\n  cursor: pointer;\n}\n.btn-page:hover:not(:disabled) {\n  background-color: var(--bg-hover, #f1f5f9);\n}\n.btn-page:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.filter-bar {\n  margin-bottom: 1rem;\n}\n.filter-bar.filter-bar-prestaciones {\n  width: 100%;\n  margin-bottom: 1.25rem;\n}\n.filter-input-wrapper {\n  display: flex;\n  gap: 0.75rem;\n  max-width: 600px;\n}\n.filter-input-wrapper.filter-prestaciones-wrapper {\n  max-width: 100%;\n  width: 100%;\n  flex-wrap: wrap;\n  align-items: center;\n}\n.filter-text-input {\n  flex: 1 1 280px;\n  min-width: 240px;\n}\n.filter-input-wrapper.filter-prestaciones-wrapper .filter-text-input {\n  flex: 1 1 320px;\n  min-width: 220px;\n}\n.filter-estado-select {\n  flex: 0 0 200px;\n  min-width: 180px;\n  cursor: pointer;\n}\n.filter-input-wrapper.filter-prestaciones-wrapper .filter-estado-select {\n  flex: 0 0 215px;\n  min-width: 185px;\n  cursor: pointer;\n}\n.tabla-prestaciones {\n  table-layout: fixed;\n  width: 100%;\n}\n.tabla-prestaciones th {\n  padding: 0.5rem 0.75rem;\n  font-size: 0.85rem;\n}\n.tabla-prestaciones td {\n  padding: 0.35rem 0.75rem;\n  font-size: 0.85rem;\n  line-height: 1.25;\n}\n.tabla-prestaciones td.col-descripcion {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.tabla-prestaciones .status-badge {\n  padding: 0.18rem 0.65rem;\n  font-size: 0.78rem;\n  min-width: 110px;\n  line-height: 1.2;\n}\n.tabla-prestaciones .badge-code {\n  padding: 0.12rem 0.45rem;\n  font-size: 0.82rem;\n}\n.tabla-prestaciones .btn-table-edit {\n  padding: 0.2rem 0.65rem;\n  font-size: 0.8rem;\n  line-height: 1.2;\n}\n.modal-backdrop {\n  position: fixed;\n  top: 0;\n  left: 0;\n  width: 100vw;\n  height: 100vh;\n  background-color: rgba(0, 0, 0, 0.5);\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  z-index: 1000;\n  animation: fadeIn 0.2s ease;\n}\n.modal-dialog {\n  background: var(--bg-card, #ffffff);\n  border-radius: 12px;\n  width: 100%;\n  max-width: 520px;\n  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);\n  overflow: hidden;\n}\n.modal-header {\n  padding: 1.25rem 1.5rem;\n  border-bottom: 1px solid var(--border-color, #e2e8f0);\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.modal-header h4 {\n  margin: 0;\n  font-size: 1.15rem;\n  color: var(--text-primary, #1e293b);\n}\n.modal-close {\n  background: none;\n  border: none;\n  font-size: 1.2rem;\n  cursor: pointer;\n  color: var(--text-secondary, #64748b);\n}\n.modal-body {\n  padding: 1.5rem;\n  color: var(--text-primary, #1e293b);\n  font-size: 0.95rem;\n}\n.modal-footer {\n  padding: 1rem 1.5rem;\n  border-top: 1px solid var(--border-color, #e2e8f0);\n  display: flex;\n  justify-content: flex-end;\n  gap: 0.75rem;\n  background: var(--bg-subtle, #f8fafc);\n}\n.radio-options {\n  display: flex;\n  flex-direction: column;\n  gap: 0.75rem;\n  margin-top: 0.5rem;\n}\n.radio-card {\n  display: flex;\n  flex-direction: column;\n  padding: 0.85rem 1rem;\n  border: 2px solid var(--border-color, #e2e8f0);\n  border-radius: 8px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n.radio-card input {\n  margin-right: 0.5rem;\n}\n.radio-card.selected {\n  border-color: var(--primary-color, #2563eb);\n  background-color: #eff6ff;\n}\n.radio-title {\n  font-weight: 700;\n  margin-bottom: 0.2rem;\n}\n.radio-desc {\n  font-size: 0.85rem;\n  color: var(--text-secondary, #64748b);\n}\n.fade-in {\n  animation: fadeIn 0.25s ease;\n}\n@keyframes fadeIn {\n  from {\n    opacity: 0;\n    transform: translateY(4px);\n  }\n  to {\n    opacity: 1;\n    transform: translateY(0);\n  }\n}\n.mt-3 {\n  margin-top: 1rem;\n}\n.mt-4 {\n  margin-top: 1.5rem;\n}\n.mt-5 {\n  margin-top: 2rem;\n}\n.font-bold {\n  font-weight: 700;\n}\n.text-muted {\n  color: var(--text-secondary, #64748b);\n}\n.text-success {\n  color: #059669;\n}\n:host-context([data-theme="dark"]),\n:host-context([data-theme="dark"]) .gestion-contable-container,\n[data-theme=dark] .gestion-contable-container {\n  color: #f1f5f9;\n}\n:host-context([data-theme="dark"]) .header-section,\n[data-theme=dark] .header-section {\n  border-bottom-color: #334155;\n}\n:host-context([data-theme="dark"]) .main-title,\n[data-theme=dark] .main-title {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .subtitle,\n[data-theme=dark] .subtitle {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .subtabs-bar,\n[data-theme=dark] .subtabs-bar {\n  border-bottom-color: #334155;\n}\n:host-context([data-theme="dark"]) .subtab-btn,\n[data-theme=dark] .subtab-btn {\n  color: #94a3b8;\n  background: transparent;\n}\n:host-context([data-theme="dark"]) .subtab-btn:hover,\n[data-theme=dark] .subtab-btn:hover {\n  background: #334155;\n  color: #f8fafc;\n}\n:host-context([data-theme="dark"]) .subtab-btn.active,\n[data-theme=dark] .subtab-btn.active {\n  background: #2563eb;\n  color: #ffffff;\n  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.45);\n}\n:host-context([data-theme="dark"]) .panel-card,\n[data-theme=dark] .panel-card {\n  background-color: #1e293b !important;\n  border-color: #334155 !important;\n  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.4) !important;\n}\n:host-context([data-theme="dark"]) .panel-header h3,\n[data-theme=dark] .panel-header h3 {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .panel-desc,\n[data-theme=dark] .panel-desc {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .form-control,\n:host-context([data-theme="dark"]) select.form-control,\n:host-context([data-theme="dark"]) input.form-control,\n:host-context([data-theme="dark"]) .filter-input-wrapper input,\n:host-context([data-theme="dark"]) .search-input-group input,\n:host-context([data-theme="dark"]) .doc-search-grid input,\n:host-context([data-theme="dark"]) .doc-search-grid select,\n[data-theme=dark] .form-control,\n[data-theme=dark] select.form-control,\n[data-theme=dark] input.form-control,\n[data-theme=dark] .filter-input-wrapper input,\n[data-theme=dark] .search-input-group input,\n[data-theme=dark] .doc-search-grid input,\n[data-theme=dark] .doc-search-grid select {\n  background-color: #0b1120 !important;\n  border: 1px solid #475569 !important;\n  color: #f8fafc !important;\n  color-scheme: dark;\n}\n:host-context([data-theme="dark"]) select.form-control option,\n:host-context([data-theme="dark"]) .doc-search-grid select option,\n[data-theme=dark] select.form-control option,\n[data-theme=dark] .doc-search-grid select option {\n  background-color: #0f172a !important;\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .form-control:focus,\n:host-context([data-theme="dark"]) select.form-control:focus,\n:host-context([data-theme="dark"]) input.form-control:focus,\n:host-context([data-theme="dark"]) .filter-input-wrapper input:focus,\n:host-context([data-theme="dark"]) .search-input-group input:focus,\n:host-context([data-theme="dark"]) .doc-search-grid input:focus,\n:host-context([data-theme="dark"]) .doc-search-grid select:focus,\n[data-theme=dark] .form-control:focus,\n[data-theme=dark] select.form-control:focus,\n[data-theme=dark] input.form-control:focus,\n[data-theme=dark] .filter-input-wrapper input:focus,\n[data-theme=dark] .search-input-group input:focus,\n[data-theme=dark] .doc-search-grid input:focus,\n[data-theme=dark] .doc-search-grid select:focus {\n  border-color: #38bdf8 !important;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.25) !important;\n}\n:host-context([data-theme="dark"]) .form-control::placeholder,\n:host-context([data-theme="dark"]) .filter-input-wrapper input::placeholder,\n:host-context([data-theme="dark"]) .search-input-group input::placeholder,\n:host-context([data-theme="dark"]) .doc-search-grid input::placeholder,\n[data-theme=dark] .form-control::placeholder,\n[data-theme=dark] .filter-input-wrapper input::placeholder,\n[data-theme=dark] .search-input-group input::placeholder,\n[data-theme=dark] .doc-search-grid input::placeholder {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .btn-primary,\n[data-theme=dark] .btn-primary {\n  background-color: #2563eb !important;\n  color: #ffffff !important;\n  border: none !important;\n  box-shadow: 0 2px 6px rgba(37, 99, 235, 0.35);\n}\n:host-context([data-theme="dark"]) .btn-primary:hover:not(:disabled),\n[data-theme=dark] .btn-primary:hover:not(:disabled) {\n  background-color: #1d4ed8 !important;\n}\n:host-context([data-theme="dark"]) .btn-secondary,\n[data-theme=dark] .btn-secondary {\n  background-color: #334155 !important;\n  color: #cbd5e1 !important;\n  border: 1px solid #475569 !important;\n}\n:host-context([data-theme="dark"]) .btn-secondary:hover,\n[data-theme=dark] .btn-secondary:hover {\n  background-color: #475569 !important;\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .table-responsive,\n[data-theme=dark] .table-responsive {\n  background-color: #1e293b !important;\n  border: 1px solid #334155 !important;\n  border-radius: 8px;\n  overflow: clip;\n}\n@media (max-width: 900px) {\n  :host-context([data-theme="dark"]) .table-responsive,\n  [data-theme=dark] .table-responsive {\n    overflow-x: auto;\n    overflow-y: hidden;\n  }\n}\n:host-context([data-theme="dark"]) .data-table,\n[data-theme=dark] .data-table {\n  background-color: #1e293b !important;\n  border-collapse: collapse !important;\n  border-spacing: 0 !important;\n  border: none !important;\n  width: 100%;\n}\n:host-context([data-theme="dark"]) .data-table thead,\n[data-theme=dark] .data-table thead {\n  background-color: #0f172a !important;\n}\n:host-context([data-theme="dark"]) .data-table th,\n[data-theme=dark] .data-table th {\n  background-color: #0f172a !important;\n  color: #e2e8f0 !important;\n  border-bottom: 2px solid #334155 !important;\n  border-top: none !important;\n  border-left: none !important;\n  border-right: none !important;\n  box-shadow: inset 0 -2px 0 #334155;\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n:host-context([data-theme="dark"]) .data-table tbody,\n[data-theme=dark] .data-table tbody {\n  background-color: #1e293b !important;\n}\n:host-context([data-theme="dark"]) .data-table tbody tr,\n[data-theme=dark] .data-table tbody tr {\n  background-color: #1e293b !important;\n  transition: background-color 0.15s ease;\n}\n:host-context([data-theme="dark"]) .data-table tbody tr:nth-child(even),\n[data-theme=dark] .data-table tbody tr:nth-child(even) {\n  background-color: rgba(15, 23, 42, 0.45) !important;\n}\n:host-context([data-theme="dark"]) .data-table tbody tr:hover,\n[data-theme=dark] .data-table tbody tr:hover {\n  background-color: rgba(51, 65, 85, 0.5) !important;\n}\n:host-context([data-theme="dark"]) .data-table tbody tr:hover td,\n[data-theme=dark] .data-table tbody tr:hover td {\n  background-color: transparent !important;\n}\n:host-context([data-theme="dark"]) .data-table td,\n[data-theme=dark] .data-table td {\n  background-color: transparent !important;\n  color: #f1f5f9 !important;\n  border-bottom: 1px solid #334155 !important;\n  border-top: none !important;\n  border-left: none !important;\n  border-right: none !important;\n}\n:host-context([data-theme="dark"]) .data-table tbody tr:last-child td,\n[data-theme=dark] .data-table tbody tr:last-child td {\n  border-bottom: none !important;\n}\n:host-context([data-theme="dark"]) .data-table td.text-secondary,\n[data-theme=dark] .data-table td.text-secondary {\n  color: #cbd5e1 !important;\n}\n:host-context([data-theme="dark"]) .data-table td.font-mono,\n[data-theme=dark] .data-table td.font-mono {\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .data-table td[style*="text-align: right"].font-mono,\n:host-context([data-theme="dark"]) .data-table td[style*="text-align: right"],\n[data-theme=dark] .data-table td[style*="text-align: right"].font-mono,\n[data-theme=dark] .data-table td[style*="text-align: right"] {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .data-table td.font-bold,\n[data-theme=dark] .data-table td.font-bold {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .data-table td.text-muted,\n:host-context([data-theme="dark"]) .data-table td.text-muted del,\n[data-theme=dark] .data-table td.text-muted,\n[data-theme=dark] .data-table td.text-muted del {\n  color: #cbd5e1 !important;\n  opacity: 0.95;\n}\n:host-context([data-theme="dark"]) .data-table td.text-success,\n[data-theme=dark] .data-table td.text-success {\n  color: #e2e8f0 !important;\n  font-weight: 700 !important;\n}\n.alias-text {\n  font-weight: 600;\n  color: var(--text-primary, #0f172a);\n}\n:host-context([data-theme="dark"]) .alias-text,\n:host-context([data-theme="dark"]) .alias-custom,\n[data-theme=dark] .alias-text,\n[data-theme=dark] .alias-custom {\n  color: #ffffff !important;\n  font-weight: 600;\n}\n:host-context([data-theme="dark"]) .badge-custom-pill,\n[data-theme=dark] .badge-custom-pill {\n  background-color: rgba(37, 99, 235, 0.25) !important;\n  color: #93c5fd !important;\n  border: 1px solid rgba(96, 165, 250, 0.4) !important;\n  padding: 0.15rem 0.55rem;\n  border-radius: 9999px;\n  font-size: 0.75rem;\n  font-weight: 600;\n  margin-left: 0.5rem;\n  display: inline-block;\n  vertical-align: middle;\n}\n:host-context([data-theme="dark"]) .status-badge.badge-no-considerar,\n[data-theme=dark] .status-badge.badge-no-considerar {\n  background-color: rgba(127, 29, 29, 0.3) !important;\n  color: #f87171 !important;\n  border: 1px solid rgba(248, 113, 113, 0.35) !important;\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n:host-context([data-theme="dark"]) .status-badge.badge-considerar,\n[data-theme=dark] .status-badge.badge-considerar {\n  background-color: rgba(6, 78, 59, 0.3) !important;\n  color: #34d399 !important;\n  border: 1px solid rgba(52, 211, 153, 0.35) !important;\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n:host-context([data-theme="dark"]) .op-badge,\n[data-theme=dark] .op-badge {\n  background-color: rgba(30, 58, 138, 0.4) !important;\n  color: #93c5fd !important;\n  border: 1px solid rgba(96, 165, 250, 0.3) !important;\n  font-weight: 600;\n  border-radius: 6px;\n  padding: 0.25rem 0.65rem;\n}\n:host-context([data-theme="dark"]) .user-pill,\n[data-theme=dark] .user-pill {\n  background-color: #334155 !important;\n  color: #ffffff !important;\n  border: 1px solid #475569 !important;\n  font-weight: 600;\n  border-radius: 12px;\n  padding: 0.2rem 0.6rem;\n}\n:host-context([data-theme="dark"]) .btn-table-edit,\n[data-theme=dark] .btn-table-edit {\n  background-color: rgba(51, 65, 85, 0.5) !important;\n  color: #60a5fa !important;\n  border: 1px solid rgba(96, 165, 250, 0.35) !important;\n  font-weight: 600;\n  padding: 0.35rem 0.75rem;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n:host-context([data-theme="dark"]) .btn-table-edit:hover,\n[data-theme=dark] .btn-table-edit:hover {\n  background-color: rgba(59, 130, 246, 0.25) !important;\n  color: #93c5fd !important;\n  border-color: #60a5fa !important;\n  transform: translateY(-1px);\n}\n:host-context([data-theme="dark"]) .btn-table-revert,\n[data-theme=dark] .btn-table-revert {\n  background-color: rgba(51, 65, 85, 0.5) !important;\n  color: #34d399 !important;\n  border: 1px solid rgba(52, 211, 153, 0.35) !important;\n  font-weight: 600;\n  padding: 0.35rem 0.75rem;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n:host-context([data-theme="dark"]) .btn-table-revert:hover,\n[data-theme=dark] .btn-table-revert:hover {\n  background-color: rgba(16, 185, 129, 0.25) !important;\n  color: #6ee7b7 !important;\n  border-color: #34d399 !important;\n  transform: translateY(-1px);\n}\n:host-context([data-theme="dark"]) .badge-code,\n[data-theme=dark] .badge-code {\n  background-color: #0f172a !important;\n  border-color: #334155 !important;\n  color: #93c5fd !important;\n}\n:host-context([data-theme="dark"]) .text-muted,\n[data-theme=dark] .text-muted {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .pagination-bar,\n[data-theme=dark] .pagination-bar {\n  border-top-color: #334155 !important;\n}\n:host-context([data-theme="dark"]) .pagination-info,\n[data-theme=dark] .pagination-info {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .btn-page,\n[data-theme=dark] .btn-page {\n  background-color: #0f172a !important;\n  border-color: #334155 !important;\n  color: #f1f5f9 !important;\n}\n:host-context([data-theme="dark"]) .btn-page:hover:not(:disabled),\n[data-theme=dark] .btn-page:hover:not(:disabled) {\n  background-color: #334155 !important;\n  border-color: #475569 !important;\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .btn-page:disabled,\n[data-theme=dark] .btn-page:disabled {\n  opacity: 0.35 !important;\n  border-color: #1e293b !important;\n  background-color: #0f172a !important;\n  color: #64748b !important;\n}\n:host-context([data-theme="dark"]) .modal-dialog,\n[data-theme=dark] .modal-dialog {\n  background-color: #1e293b !important;\n  border: 1px solid #334155 !important;\n  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.6) !important;\n}\n:host-context([data-theme="dark"]) .modal-header,\n[data-theme=dark] .modal-header {\n  border-bottom-color: #334155 !important;\n}\n:host-context([data-theme="dark"]) .modal-header h4,\n[data-theme=dark] .modal-header h4 {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .modal-close,\n[data-theme=dark] .modal-close {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .modal-close:hover,\n[data-theme=dark] .modal-close:hover {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .modal-body,\n[data-theme=dark] .modal-body {\n  color: #f1f5f9 !important;\n}\n:host-context([data-theme="dark"]) .modal-footer,\n[data-theme=dark] .modal-footer {\n  background-color: #162032 !important;\n  border-top-color: #334155 !important;\n}\n:host-context([data-theme="dark"]) .radio-card,\n[data-theme=dark] .radio-card {\n  background-color: #0f172a !important;\n  border-color: #334155 !important;\n  color: #f1f5f9 !important;\n}\n:host-context([data-theme="dark"]) .radio-card:hover,\n[data-theme=dark] .radio-card:hover {\n  border-color: #475569 !important;\n}\n:host-context([data-theme="dark"]) .radio-card.selected,\n[data-theme=dark] .radio-card.selected {\n  border-color: #3b82f6 !important;\n  background-color: rgba(37, 99, 235, 0.18) !important;\n}\n:host-context([data-theme="dark"]) .radio-desc,\n[data-theme=dark] .radio-desc {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .search-box-card,\n[data-theme=dark] .search-box-card {\n  background-color: #0f172a !important;\n  border-color: #334155 !important;\n  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.45) !important;\n}\n:host-context([data-theme="dark"]) .search-box-card label,\n:host-context([data-theme="dark"]) .search-box-label,\n[data-theme=dark] .search-box-card label,\n[data-theme=dark] .search-box-label {\n  color: #e2e8f0 !important;\n}\n:host-context([data-theme="dark"]) .search-box-card h4,\n[data-theme=dark] .search-box-card h4 {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .detail-card,\n[data-theme=dark] .detail-card {\n  background-color: #172033 !important;\n  border-color: #334155 !important;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25) !important;\n}\n:host-context([data-theme="dark"]) .doc-banner,\n[data-theme=dark] .doc-banner {\n  border-bottom-color: #334155 !important;\n}\n:host-context([data-theme="dark"]) .doc-badge,\n[data-theme=dark] .doc-badge {\n  background-color: rgba(30, 58, 138, 0.40) !important;\n  color: #60a5fa !important;\n  border: 1px solid rgba(59, 130, 246, 0.35) !important;\n}\n:host-context([data-theme="dark"]) .doc-number,\n[data-theme=dark] .doc-number {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .doc-amount,\n[data-theme=dark] .doc-amount {\n  color: #34d399 !important;\n}\n:host-context([data-theme="dark"]) .doc-meta-grid,\n[data-theme=dark] .doc-meta-grid {\n  background-color: #0f172a !important;\n  border: 1px solid #334155 !important;\n}\n:host-context([data-theme="dark"]) .doc-meta-grid-3cols .meta-item:not(:first-child),\n[data-theme=dark] .doc-meta-grid-3cols .meta-item:not(:first-child) {\n  border-left-color: #334155 !important;\n}\n@media (max-width: 840px) {\n  :host-context([data-theme="dark"]) .doc-meta-grid-3cols .meta-item:not(:first-child),\n  [data-theme=dark] .doc-meta-grid-3cols .meta-item:not(:first-child) {\n    border-top-color: #334155 !important;\n  }\n}\n:host-context([data-theme="dark"]) .action-label,\n[data-theme=dark] .action-label {\n  color: #e2e8f0 !important;\n}\n:host-context([data-theme="dark"]) .action-hint-group .field-hint,\n[data-theme=dark] .action-hint-group .field-hint {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .badge-corrected,\n[data-theme=dark] .badge-corrected {\n  color: #60a5fa !important;\n  background-color: rgba(59, 130, 246, 0.15) !important;\n  padding: 0.15rem 0.5rem;\n  border-radius: 4px;\n}\n:host-context([data-theme="dark"]) .meta-label,\n:host-context([data-theme="dark"]) .field-label,\n[data-theme=dark] .meta-label,\n[data-theme=dark] .field-label {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .meta-value,\n:host-context([data-theme="dark"]) .field-value,\n[data-theme=dark] .meta-value,\n[data-theme=dark] .field-value {\n  color: #f1f5f9 !important;\n}\n:host-context([data-theme="dark"]) .field-hint,\n[data-theme=dark] .field-hint {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .doc-search-grid label,\n:host-context([data-theme="dark"]) .doc-search-grid .form-group label,\n:host-context([data-theme="dark"]) .form-group label,\n:host-context([data-theme="dark"]) .form-group-edit label,\n[data-theme=dark] .doc-search-grid label,\n[data-theme=dark] .doc-search-grid .form-group label,\n[data-theme=dark] .form-group label,\n[data-theme=dark] .form-group-edit label {\n  color: #e2e8f0 !important;\n}\n:host-context([data-theme="dark"]) .op-badge,\n[data-theme=dark] .op-badge {\n  background-color: rgba(30, 58, 138, 0.4) !important;\n  color: #93c5fd !important;\n  border: 1px solid rgba(96, 165, 250, 0.35) !important;\n}\n:host-context([data-theme="dark"]) .user-pill,\n[data-theme=dark] .user-pill {\n  background-color: #334155 !important;\n  color: #ffffff !important;\n  border: 1px solid #475569 !important;\n}\n:host-context([data-theme="dark"]) .alert-success,\n[data-theme=dark] .alert-success {\n  background-color: rgba(16, 185, 129, 0.15) !important;\n  color: #34d399 !important;\n  border-color: rgba(52, 211, 153, 0.3) !important;\n}\n:host-context([data-theme="dark"]) .alert-danger,\n[data-theme=dark] .alert-danger {\n  background-color: rgba(239, 68, 68, 0.15) !important;\n  color: #f87171 !important;\n  border-color: rgba(248, 113, 113, 0.3) !important;\n}\n.badge-alias-tag {\n  display: inline-block;\n  margin-left: 0.5rem;\n  padding: 0.15rem 0.45rem;\n  font-size: 0.72rem;\n  font-weight: 600;\n  border-radius: 4px;\n  background-color: #e0f2fe;\n  color: #0284c7;\n  border: 1px solid #bae6fd;\n}\n:host-context([data-theme="dark"]) .badge-alias-tag,\n[data-theme=dark] .badge-alias-tag {\n  background-color: rgba(2, 132, 199, 0.2) !important;\n  color: #38bdf8 !important;\n  border-color: rgba(56, 189, 248, 0.35) !important;\n}\n.data-table th.sortable-col {\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n  white-space: nowrap;\n  transition: background-color 0.15s ease, color 0.15s ease;\n}\n.data-table th.sortable-col:hover {\n  background-color: #f1f5f9 !important;\n  color: #0f172a;\n}\n.data-table th.sortable-col.col-sorted {\n  background-color: #eff6ff !important;\n  color: #1d4ed8;\n}\n:host-context([data-theme="dark"]) .data-table th.sortable-col:hover,\n[data-theme=dark] .data-table th.sortable-col:hover {\n  background-color: #1e293b !important;\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .data-table th.sortable-col.col-sorted,\n[data-theme=dark] .data-table th.sortable-col.col-sorted {\n  background-color: #1e3a5f !important;\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .data-table th.sortable-col .sort-indicator.active,\n[data-theme=dark] .data-table th.sortable-col .sort-indicator.active {\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .btn-exportar-excel,\n[data-theme=dark] .btn-exportar-excel {\n  background-color: #059669 !important;\n  border-color: #10b981 !important;\n  color: #ffffff !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3) !important;\n}\n:host-context([data-theme="dark"]) .btn-exportar-excel:hover:not(:disabled),\n[data-theme=dark] .btn-exportar-excel:hover:not(:disabled) {\n  background-color: #047857 !important;\n  border-color: #34d399 !important;\n  box-shadow: 0 2px 8px rgba(5, 150, 105, 0.4) !important;\n}\n.badge-doc-anulador {\n  display: inline-block;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  font-size: 0.8rem;\n  font-weight: 600;\n  background-color: #fef2f2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n.badge-doc-anulador.badge-vacio {\n  background-color: #f1f5f9;\n  color: #94a3b8;\n  border-color: #e2e8f0;\n}\n.modal-dialog-lg {\n  max-width: 940px;\n  width: 95%;\n  max-height: 92vh;\n  display: flex;\n  flex-direction: column;\n}\n.modal-dialog-lg .modal-body {\n  overflow-y: auto;\n}\n.modal-doc-search-grid {\n  display: grid;\n  grid-template-columns: 160px 90px 130px minmax(180px, 1fr) auto;\n  gap: 1.25rem;\n  align-items: flex-end;\n}\n.modal-doc-search-grid .form-group {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n}\n.modal-doc-search-grid .form-group label {\n  display: block;\n  font-size: 0.85rem;\n  font-weight: 600;\n  color: var(--text-secondary, #475569);\n  margin-bottom: 0.4rem;\n  white-space: nowrap;\n}\n.modal-doc-search-grid .form-control {\n  width: 100%;\n  box-sizing: border-box;\n  min-width: 0;\n}\n.modal-doc-search-grid select.form-control {\n  text-overflow: ellipsis;\n}\n.modal-doc-search-grid .form-group-btn {\n  display: flex;\n  align-items: flex-end;\n}\n.modal-doc-search-grid .form-group-btn .btn-primary {\n  padding: 0.65rem 1.6rem;\n  font-weight: 600;\n  white-space: nowrap;\n}\n@media (max-width: 840px) {\n  .modal-doc-search-grid {\n    grid-template-columns: 1fr 1fr;\n  }\n  .modal-doc-search-grid .form-group-btn {\n    grid-column: span 2;\n  }\n  .modal-doc-search-grid .form-group-btn .btn-primary {\n    width: 100%;\n  }\n}\n.modal-intro {\n  font-size: 0.875rem;\n  color: var(--text-secondary, #64748b);\n  margin-bottom: 1.25rem;\n  line-height: 1.45;\n}\n.modal-section-card {\n  background: var(--bg-subtle, #f8fafc);\n  border: 1px solid var(--border-color, #e2e8f0);\n  border-radius: 10px;\n  padding: 1rem 1.25rem;\n}\n.modal-section-card .section-title {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  font-size: 0.95rem;\n  font-weight: 700;\n  color: var(--text-primary, #0f172a);\n  margin: 0 0 0.85rem 0;\n}\n.step-num {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 22px;\n  height: 22px;\n  border-radius: 50%;\n  background: #2563eb;\n  color: #fff;\n  font-size: 0.75rem;\n  font-weight: 700;\n}\n.modal-alert {\n  margin-top: 0.75rem;\n  padding: 0.6rem 0.85rem;\n  border-radius: 6px;\n  font-size: 0.825rem;\n  font-weight: 500;\n}\n.modal-alert.alert-danger {\n  background-color: #fef2f2;\n  border: 1px solid #fecaca;\n  color: #b91c1c;\n}\n.doc-preview-box {\n  margin-top: 0.85rem;\n  padding: 0.75rem 1rem;\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n  border-radius: 8px;\n  display: flex;\n  flex-direction: column;\n  gap: 0.4rem;\n}\n.doc-preview-box.preview-anulador {\n  border-left: 4px solid #ef4444;\n}\n.doc-preview-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.preview-badge {\n  font-weight: 700;\n  font-size: 0.875rem;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  display: inline-block;\n  line-height: 1.25;\n}\n.badge-target {\n  background: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n}\n.badge-anulador {\n  background: #fef2f2;\n  color: #b91c1c;\n  border: 1px solid #fecaca;\n}\n.preview-amount {\n  font-size: 1rem;\n  font-weight: 700;\n  color: var(--text-primary, #0f172a);\n}\n.doc-preview-body {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 1.25rem;\n  font-size: 0.85rem;\n  color: var(--text-secondary, #475569);\n  align-items: center;\n}\n.preview-status {\n  font-weight: 600;\n  margin-left: auto;\n}\n.preview-status.status-check {\n  color: #059669;\n}\n.modal-summary-card {\n  background: #eff6ff;\n  border: 1px solid #bfdbfe;\n  border-radius: 10px;\n  padding: 1.15rem 1.25rem;\n  text-align: center;\n}\n.summary-relation {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.85rem;\n  font-weight: 700;\n  font-size: 0.95rem;\n  flex-wrap: wrap;\n}\n.summary-doc {\n  background: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n  padding: 0.35rem 0.85rem;\n  border-radius: 6px;\n  font-weight: 700;\n}\n.summary-doc.anulador {\n  background: #fef2f2;\n  color: #b91c1c;\n  border: 1px solid #fecaca;\n}\n.summary-arrow {\n  font-size: 0.85rem;\n  color: #475569;\n  text-transform: uppercase;\n  letter-spacing: 0.5px;\n  font-weight: 600;\n}\n.summary-hint {\n  margin: 0.65rem 0 0 0;\n  font-size: 0.825rem;\n  color: #1e3a8a;\n  line-height: 1.4;\n}\n:host-context([data-theme="dark"]) .btn-anular-doc,\n[data-theme=dark] .btn-anular-doc {\n  background-color: #b91c1c !important;\n  border-color: #991b1b !important;\n  color: #ffffff !important;\n  box-shadow: 0 2px 6px rgba(185, 28, 28, 0.3) !important;\n}\n:host-context([data-theme="dark"]) .btn-anular-doc:hover:not(:disabled),\n[data-theme=dark] .btn-anular-doc:hover:not(:disabled) {\n  background-color: #dc2626 !important;\n  border-color: #b91c1c !important;\n  box-shadow: 0 4px 10px rgba(220, 38, 38, 0.4) !important;\n}\n:host-context([data-theme="dark"]) .badge-doc-anulador,\n[data-theme=dark] .badge-doc-anulador {\n  background-color: rgba(239, 68, 68, 0.15) !important;\n  color: #fca5a5 !important;\n  border-color: rgba(239, 68, 68, 0.3) !important;\n}\n:host-context([data-theme="dark"]) .badge-doc-anulador.badge-vacio,\n[data-theme=dark] .badge-doc-anulador.badge-vacio {\n  background-color: rgba(148, 163, 184, 0.1) !important;\n  color: #94a3b8 !important;\n  border-color: rgba(148, 163, 184, 0.2) !important;\n}\n:host-context([data-theme="dark"]) .btn-danger,\n[data-theme=dark] .btn-danger {\n  background-color: #b91c1c !important;\n  border-color: #991b1b !important;\n  color: #ffffff !important;\n}\n:host-context([data-theme="dark"]) .btn-danger:hover:not(:disabled),\n[data-theme=dark] .btn-danger:hover:not(:disabled) {\n  background-color: #dc2626 !important;\n  border-color: #b91c1c !important;\n}\n:host-context([data-theme="dark"]) .modal-intro,\n[data-theme=dark] .modal-intro {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .modal-section-card,\n[data-theme=dark] .modal-section-card {\n  background: #0f172a !important;\n  border-color: #334155 !important;\n}\n:host-context([data-theme="dark"]) .modal-section-card .section-title,\n[data-theme=dark] .modal-section-card .section-title {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .modal-doc-search-grid label,\n:host-context([data-theme="dark"]) .modal-doc-search-grid .form-group label,\n[data-theme=dark] .modal-doc-search-grid label,\n[data-theme=dark] .modal-doc-search-grid .form-group label {\n  color: #cbd5e1 !important;\n  font-weight: 600;\n}\n:host-context([data-theme="dark"]) .modal-doc-search-grid input,\n:host-context([data-theme="dark"]) .modal-doc-search-grid select,\n[data-theme=dark] .modal-doc-search-grid input,\n[data-theme=dark] .modal-doc-search-grid select {\n  background-color: #0f172a !important;\n  border: 1px solid #334155 !important;\n  color: #f8fafc !important;\n  color-scheme: dark;\n}\n:host-context([data-theme="dark"]) .modal-doc-search-grid select option,\n[data-theme=dark] .modal-doc-search-grid select option {\n  background-color: #0f172a !important;\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .modal-doc-search-grid input:focus,\n:host-context([data-theme="dark"]) .modal-doc-search-grid select:focus,\n[data-theme=dark] .modal-doc-search-grid input:focus,\n[data-theme=dark] .modal-doc-search-grid select:focus {\n  border-color: #38bdf8 !important;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.25) !important;\n}\n:host-context([data-theme="dark"]) .doc-preview-box,\n[data-theme=dark] .doc-preview-box {\n  background: #111827 !important;\n  border-color: #334155 !important;\n}\n:host-context([data-theme="dark"]) .doc-preview-box.preview-anulador,\n[data-theme=dark] .doc-preview-box.preview-anulador {\n  border-left: 4px solid #ef4444 !important;\n}\n:host-context([data-theme="dark"]) .preview-amount,\n[data-theme=dark] .preview-amount {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .preview-badge.badge-target,\n:host-context([data-theme="dark"]) .summary-doc:not(.anulador),\n[data-theme=dark] .preview-badge.badge-target,\n[data-theme=dark] .summary-doc:not(.anulador) {\n  background-color: rgba(23, 37, 84, 0.6) !important;\n  border: 1px solid rgba(96, 165, 250, 0.45) !important;\n  color: #60a5fa !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3) !important;\n}\n:host-context([data-theme="dark"]) .preview-badge.badge-anulador,\n:host-context([data-theme="dark"]) .summary-doc.anulador,\n[data-theme=dark] .preview-badge.badge-anulador,\n[data-theme=dark] .summary-doc.anulador {\n  background-color: rgba(92, 17, 28, 0.55) !important;\n  border: 1px solid rgba(248, 113, 113, 0.45) !important;\n  color: #f87171 !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3) !important;\n}\n:host-context([data-theme="dark"]) .doc-preview-body,\n[data-theme=dark] .doc-preview-body {\n  color: #cbd5e1 !important;\n}\n:host-context([data-theme="dark"]) .doc-preview-body span strong,\n[data-theme=dark] .doc-preview-body span strong {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .preview-status,\n:host-context([data-theme="dark"]) .preview-status.status-check,\n:host-context([data-theme="dark"]) .preview-status.text-success,\n[data-theme=dark] .preview-status,\n[data-theme=dark] .preview-status.status-check,\n[data-theme=dark] .preview-status.text-success {\n  color: #34d399 !important;\n  font-weight: 600;\n  text-shadow: 0 0 10px rgba(52, 211, 153, 0.25);\n}\n:host-context([data-theme="dark"]) .modal-summary-card,\n[data-theme=dark] .modal-summary-card {\n  background: rgba(15, 23, 42, 0.75) !important;\n  border: 1px solid rgba(59, 130, 246, 0.4) !important;\n  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);\n}\n:host-context([data-theme="dark"]) .summary-arrow,\n[data-theme=dark] .summary-arrow {\n  color: #f1f5f9 !important;\n  font-weight: 700;\n  letter-spacing: 0.5px;\n}\n:host-context([data-theme="dark"]) .summary-hint,\n[data-theme=dark] .summary-hint {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .modal-alert.alert-danger,\n[data-theme=dark] .modal-alert.alert-danger {\n  background-color: rgba(220, 38, 38, 0.2) !important;\n  border-color: #dc2626 !important;\n  color: #fca5a5 !important;\n}\n.grupo-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.25rem;\n  padding: 0.15rem 0.55rem;\n  border-radius: 999px;\n  font-size: 0.78rem;\n  font-weight: 600;\n  background-color: #e0f2fe;\n  color: #0369a1;\n  border: 1px solid #bae6fd;\n}\n.grupo-pill.grupo-missing {\n  background-color: #fef3c7;\n  color: #92400e;\n  border-color: #fde68a;\n}\n.modal-info-box {\n  padding: 0.85rem 1rem;\n  border-radius: 8px;\n  border: 1px dashed var(--border-color, #cbd5e1);\n  background-color: var(--bg-card, #ffffff);\n  color: var(--text-secondary, #475569);\n  font-size: 0.875rem;\n  line-height: 1.45;\n}\n.candidatos-filter-box {\n  display: flex;\n  align-items: center;\n  gap: 0.85rem;\n  margin-bottom: 0.75rem;\n  flex-wrap: wrap;\n}\n.candidatos-filter-box .form-control {\n  flex: 1 1 280px;\n  min-width: 0;\n  box-sizing: border-box;\n}\n.candidatos-count {\n  font-size: 0.8rem;\n  font-weight: 600;\n  color: var(--text-secondary, #64748b);\n  white-space: nowrap;\n}\n.candidatos-list {\n  display: flex;\n  flex-direction: column;\n  gap: 0.5rem;\n  max-height: 220px;\n  overflow-y: auto;\n  padding-right: 0.2rem;\n}\n.candidato-item {\n  width: 100%;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 1rem;\n  padding: 0.7rem 0.95rem;\n  border: 1px solid var(--border-color, #cbd5e1);\n  border-radius: 8px;\n  background-color: #ffffff;\n  color: var(--text-primary, #0f172a);\n  cursor: pointer;\n  text-align: left;\n  transition: all 0.15s ease;\n}\n.candidato-item:hover:not(:disabled) {\n  border-color: #3b82f6;\n  background-color: #f8fafc;\n}\n.candidato-item.selected {\n  border-color: #ef4444;\n  background-color: #fef2f2;\n  box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.16);\n}\n.candidato-main {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n.candidato-meta {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.35rem;\n  font-size: 0.825rem;\n  color: var(--text-secondary, #475569);\n  flex-wrap: wrap;\n}\n.candidato-right {\n  display: flex;\n  align-items: center;\n  gap: 0.85rem;\n  flex-shrink: 0;\n}\n.candidato-amount {\n  font-weight: 700;\n  font-size: 0.925rem;\n  color: var(--text-primary, #0f172a);\n}\n.candidato-select-hint {\n  font-size: 0.78rem;\n  font-weight: 600;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  background-color: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n  white-space: nowrap;\n}\n.candidato-item.selected .candidato-select-hint {\n  background-color: #dc2626;\n  color: #ffffff;\n  border-color: #dc2626;\n}\n@media (max-width: 640px) {\n  .candidato-item {\n    flex-direction: column;\n    align-items: flex-start;\n  }\n  .candidato-right {\n    width: 100%;\n    justify-content: space-between;\n  }\n}\n:host-context([data-theme="dark"]) .grupo-pill,\n[data-theme=dark] .grupo-pill {\n  background-color: rgba(14, 165, 233, 0.16) !important;\n  color: #38bdf8 !important;\n  border-color: rgba(56, 189, 248, 0.35) !important;\n}\n:host-context([data-theme="dark"]) .grupo-pill.grupo-missing,\n[data-theme=dark] .grupo-pill.grupo-missing {\n  background-color: rgba(245, 158, 11, 0.16) !important;\n  color: #fbbf24 !important;\n  border-color: rgba(251, 191, 36, 0.35) !important;\n}\n:host-context([data-theme="dark"]) .modal-info-box,\n[data-theme=dark] .modal-info-box {\n  background-color: #111827 !important;\n  border-color: #334155 !important;\n  color: #cbd5e1 !important;\n}\n:host-context([data-theme="dark"]) .candidatos-count,\n[data-theme=dark] .candidatos-count,\n:host-context([data-theme="dark"]) .candidato-meta,\n[data-theme=dark] .candidato-meta {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .candidato-item,\n[data-theme=dark] .candidato-item {\n  background-color: #111827 !important;\n  border-color: #334155 !important;\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .candidato-item:hover:not(:disabled),\n[data-theme=dark] .candidato-item:hover:not(:disabled) {\n  background-color: #1e293b !important;\n  border-color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .candidato-item.selected,\n[data-theme=dark] .candidato-item.selected {\n  background-color: rgba(127, 29, 29, 0.28) !important;\n  border-color: #f87171 !important;\n  box-shadow: 0 0 0 2px rgba(248, 113, 113, 0.2) !important;\n}\n:host-context([data-theme="dark"]) .candidato-amount,\n[data-theme=dark] .candidato-amount {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .candidato-select-hint,\n[data-theme=dark] .candidato-select-hint {\n  background-color: rgba(37, 99, 235, 0.2) !important;\n  color: #60a5fa !important;\n  border-color: rgba(96, 165, 250, 0.4) !important;\n}\n:host-context([data-theme="dark"]) .candidato-item.selected .candidato-select-hint,\n[data-theme=dark] .candidato-item.selected .candidato-select-hint {\n  background-color: #ef4444 !important;\n  color: #ffffff !important;\n  border-color: #f87171 !important;\n}\n.modal-backdrop-success {\n  z-index: 2100;\n  background-color: rgba(0, 0, 0, 0.75);\n  -webkit-backdrop-filter: blur(4px);\n  backdrop-filter: blur(4px);\n}\n.modal-dialog-success {\n  max-width: 480px;\n  text-align: center;\n  padding: 0;\n  overflow: hidden;\n  border: 1px solid rgba(16, 185, 129, 0.45);\n  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.6), 0 0 25px rgba(16, 185, 129, 0.25);\n  animation: modalSuccessIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;\n}\n@keyframes modalSuccessIn {\n  from {\n    opacity: 0;\n    transform: scale(0.92) translateY(12px);\n  }\n  to {\n    opacity: 1;\n    transform: scale(1) translateY(0);\n  }\n}\n.modal-success-header {\n  display: flex;\n  justify-content: flex-end;\n  padding: 0.85rem 1rem 0;\n}\n.modal-success-body {\n  padding: 0.5rem 2rem 1.5rem;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n}\n.modal-success-icon-wrap {\n  width: 68px;\n  height: 68px;\n  border-radius: 50%;\n  background: rgba(16, 185, 129, 0.15);\n  border: 2px solid #10b981;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  margin-bottom: 1.15rem;\n  box-shadow: 0 0 22px rgba(16, 185, 129, 0.4);\n}\n.modal-success-icon {\n  font-size: 2.2rem;\n  font-weight: 800;\n  color: #10b981;\n  line-height: 1;\n}\n.modal-success-title {\n  margin: 0 0 0.85rem;\n  font-size: 1.3rem;\n  font-weight: 700;\n  color: var(--text-primary, #f8fafc);\n}\n.modal-success-message {\n  margin: 0;\n  font-size: 0.96rem;\n  line-height: 1.55;\n  color: var(--text-secondary, #cbd5e1);\n  word-break: break-word;\n}\n.modal-success-message strong {\n  color: #38bdf8;\n  font-weight: 600;\n}\n.modal-success-footer {\n  padding: 1rem 2rem 1.5rem;\n  display: flex;\n  justify-content: center;\n  border-top: 1px solid var(--border-color, rgba(255, 255, 255, 0.08));\n}\n.btn-success-modal {\n  min-width: 150px;\n  padding: 0.7rem 2rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 8px;\n  border: none;\n  background:\n    linear-gradient(\n      135deg,\n      #10b981,\n      #059669);\n  color: #ffffff;\n  cursor: pointer;\n  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);\n  transition: all 0.2s ease-in-out;\n}\n.btn-success-modal:hover {\n  background:\n    linear-gradient(\n      135deg,\n      #059669,\n      #047857);\n  box-shadow: 0 6px 16px rgba(16, 185, 129, 0.45);\n  transform: translateY(-1px);\n}\n.btn-success-modal:active {\n  transform: translateY(0);\n}\n.btn-success-modal:focus-visible {\n  outline: 2px solid #34d399;\n  outline-offset: 2px;\n}\n:host-context([data-theme="dark"]) .modal-dialog-success,\n[data-theme=dark] .modal-dialog-success {\n  background: #0f172a !important;\n  border-color: rgba(16, 185, 129, 0.5) !important;\n}\n:host-context([data-theme="dark"]) .modal-success-title,\n[data-theme=dark] .modal-success-title {\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .modal-success-message,\n[data-theme=dark] .modal-success-message {\n  color: #cbd5e1 !important;\n}\n:host-context([data-theme="dark"]) .modal-success-footer,\n[data-theme=dark] .modal-success-footer {\n  border-top-color: rgba(255, 255, 255, 0.08) !important;\n}\n.solicitud-anulacion-alerta {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  background-color: rgba(245, 158, 11, 0.12);\n  border: 1px solid rgba(245, 158, 11, 0.4);\n  color: #d97706;\n  padding: 10px 14px;\n  border-radius: 8px;\n  margin-top: 12px;\n  font-size: 0.88rem;\n  line-height: 1.4;\n}\n.solicitud-anulacion-alerta .alerta-icono {\n  font-size: 1.15rem;\n  line-height: 1;\n}\n.solicitud-anulacion-alerta .alerta-contenido {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n.solicitud-anulacion-alerta .alerta-titulo {\n  font-weight: 600;\n  color: #b45309;\n}\n.solicitud-anulacion-alerta .alerta-motivo {\n  font-size: 0.82rem;\n  color: #92400e;\n}\n.btn-rechazar-solicitud {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  background: transparent;\n  color: #d97706;\n  border: 1px solid #d97706;\n  padding: 0.65rem 1.15rem;\n  border-radius: 6px;\n  font-size: 0.9rem;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n}\n.btn-rechazar-solicitud:hover:not(:disabled) {\n  background-color: rgba(245, 158, 11, 0.15);\n  border-color: #b45309;\n  color: #b45309;\n}\n.btn-rechazar-solicitud:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n.btn-warning-rechazo {\n  background-color: #d97706;\n  color: #ffffff;\n  border: none;\n  padding: 0.65rem 1.35rem;\n  font-size: 0.95rem;\n  font-weight: 600;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background 0.15s ease;\n}\n.btn-warning-rechazo:hover:not(:disabled) {\n  background-color: #b45309;\n}\n.btn-warning-rechazo:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n:host-context([data-theme="dark"]) .solicitud-anulacion-alerta,\n[data-theme=dark] .solicitud-anulacion-alerta {\n  background-color: rgba(245, 158, 11, 0.15) !important;\n  border-color: rgba(245, 158, 11, 0.5) !important;\n  color: #fbbf24 !important;\n}\n:host-context([data-theme="dark"]) .solicitud-anulacion-alerta .alerta-titulo,\n[data-theme=dark] .solicitud-anulacion-alerta .alerta-titulo {\n  color: #fde68a !important;\n}\n:host-context([data-theme="dark"]) .solicitud-anulacion-alerta .alerta-motivo,\n[data-theme=dark] .solicitud-anulacion-alerta .alerta-motivo {\n  color: #fcd34d !important;\n}\n:host-context([data-theme="dark"]) .btn-rechazar-solicitud,\n[data-theme=dark] .btn-rechazar-solicitud {\n  color: #fbbf24 !important;\n  border-color: rgba(245, 158, 11, 0.6) !important;\n}\n:host-context([data-theme="dark"]) .btn-rechazar-solicitud:hover:not(:disabled),\n[data-theme=dark] .btn-rechazar-solicitud:hover:not(:disabled) {\n  background-color: rgba(245, 158, 11, 0.2) !important;\n  border-color: #fbbf24 !important;\n  color: #fef3c7 !important;\n}\n:host-context([data-theme="dark"]) .btn-warning-rechazo,\n[data-theme=dark] .btn-warning-rechazo {\n  background-color: #d97706 !important;\n  color: #ffffff !important;\n}\n.badge-reversion-pendiente {\n  display: inline-block;\n  margin-top: 4px;\n  padding: 2px 7px;\n  border-radius: 4px;\n  font-family:\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    sans-serif;\n  font-size: 0.72rem;\n  font-weight: 600;\n  background-color: #fef3c7;\n  color: #b45309;\n  border: 1px solid #f59e0b;\n}\n:host-context([data-theme="dark"]) .badge-reversion-pendiente,\n[data-theme=dark] .badge-reversion-pendiente {\n  background-color: rgba(245, 158, 11, 0.18) !important;\n  color: #fbbf24 !important;\n  border-color: rgba(245, 158, 11, 0.55) !important;\n}\n:host-context([data-theme="dark"]) .btn-warning-rechazo:hover:not(:disabled),\n[data-theme=dark] .btn-warning-rechazo:hover:not(:disabled) {\n  background-color: #b45309 !important;\n}\n.data-table tbody tr.clickable-row {\n  cursor: pointer;\n  transition: background-color 0.15s ease;\n}\n.data-table tbody tr.clickable-row:hover {\n  background-color: rgba(37, 99, 235, 0.06);\n}\n:host-context([data-theme="dark"]) .data-table tbody tr.clickable-row:hover,\n[data-theme=dark] .data-table tbody tr.clickable-row:hover {\n  background-color: rgba(59, 130, 246, 0.14) !important;\n}\n.detalle-audit-badges {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.6rem;\n  flex-wrap: wrap;\n}\n.audit-meta-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.3rem;\n  padding: 0.2rem 0.65rem;\n  border-radius: 999px;\n  font-size: 0.78rem;\n  color: var(--text-secondary, #475569);\n  background: var(--bg-subtle, #f1f5f9);\n  border: 1px solid var(--border-color, #cbd5e1);\n}\n:host-context([data-theme="dark"]) .audit-meta-pill,\n[data-theme=dark] .audit-meta-pill {\n  color: #cbd5e1 !important;\n  background: rgba(30, 41, 59, 0.85) !important;\n  border-color: #334155 !important;\n}\n.detalle-anulacion-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));\n  gap: 0.75rem 1.25rem;\n  padding-top: 0.5rem;\n  border-top: 1px solid var(--border-color, #e2e8f0);\n}\n:host-context([data-theme="dark"]) .detalle-anulacion-grid,\n[data-theme=dark] .detalle-anulacion-grid {\n  border-top-color: #334155 !important;\n}\n.detalle-field {\n  display: flex;\n  flex-direction: column;\n  gap: 0.15rem;\n}\n.detalle-label {\n  font-size: 0.72rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.03em;\n  color: var(--text-secondary, #64748b);\n}\n.detalle-val {\n  font-size: 0.88rem;\n  font-weight: 600;\n  color: var(--text-primary, #0f172a);\n}\n:host-context([data-theme="dark"]) .detalle-label,\n[data-theme=dark] .detalle-label {\n  color: #94a3b8 !important;\n}\n:host-context([data-theme="dark"]) .detalle-val,\n[data-theme=dark] .detalle-val {\n  color: #f1f5f9 !important;\n}\n/*# sourceMappingURL=gestion-contable.component.css.map */\n'] }]
  }], null, { manejarTecladoModalExito: [{
    type: HostListener,
    args: ["window:keydown", ["$event"]]
  }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(GestionContableComponent, { className: "GestionContableComponent", filePath: "src/app/features/gestion-contable/gestion-contable.component.ts", lineNumber: 31 });
})();
export {
  GestionContableComponent
};
//# sourceMappingURL=chunk-ORPTCC5Y.js.map
