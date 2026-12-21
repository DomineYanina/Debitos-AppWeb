import {
  DirectorioService
} from "./chunk-NWYG2PAC.js";
import {
  ExcelExportService
} from "./chunk-HDL4FEVS.js";
import {
  ActivatedRoute,
  DefaultValueAccessor,
  FormsModule,
  MinValidator,
  NgControlStatus,
  NgModel,
  NgSelectOption,
  NumberValueAccessor,
  Router,
  SelectControlValueAccessor,
  ɵNgSelectMultipleOption
} from "./chunk-HXRJGWB2.js";
import {
  ChangeDetectorRef,
  CommonModule,
  Component,
  DatePipe,
  NgForOf,
  NgIf,
  Subject,
  combineLatest,
  inject,
  setClassMetadata,
  takeUntil,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵattribute,
  ɵɵclassProp,
  ɵɵdefineComponent,
  ɵɵelement,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵgetCurrentView,
  ɵɵlistener,
  ɵɵnamespaceHTML,
  ɵɵnamespaceSVG,
  ɵɵnextContext,
  ɵɵpipe,
  ɵɵpipeBind2,
  ɵɵproperty,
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

// src/app/features/directorio/directorio-motivo-detalle.component.ts
function DirectorioMotivoDetalleComponent_span_18_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 10);
    \u0275\u0275text(1, "Comprobante: ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r0.tipoDoc);
  }
}
function DirectorioMotivoDetalleComponent_span_19_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 10);
    \u0275\u0275text(1, "Per\xEDodo: ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3);
    \u0275\u0275pipe(4, "date");
    \u0275\u0275pipe(5, "date");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("", \u0275\u0275pipeBind2(4, 2, ctx_r0.fechaDesde, "dd/MM/yyyy") || "Inicio", " - ", \u0275\u0275pipeBind2(5, 5, ctx_r0.fechaHasta, "dd/MM/yyyy") || "Hoy");
  }
}
function DirectorioMotivoDetalleComponent_span_43_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 55);
    \u0275\u0275text(1, " Total Filtrado: ");
    \u0275\u0275elementStart(2, "strong");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r0.formatearMoneda(ctx_r0.totalMontoFiltrado));
  }
}
function DirectorioMotivoDetalleComponent_button_44_Template(rf, ctx) {
  if (rf & 1) {
    const _r2 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 56);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_button_44_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r2);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.limpiarFiltros());
    });
    \u0275\u0275text(1, " \u2715 Limpiar Filtros ");
    \u0275\u0275elementEnd();
  }
}
function DirectorioMotivoDetalleComponent_option_65_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 57);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const pac_r3 = ctx.$implicit;
    \u0275\u0275property("value", pac_r3.paciente);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" ", pac_r3.paciente, " (", pac_r3.cantidad, ") ");
  }
}
function DirectorioMotivoDetalleComponent_option_72_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 57);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const pres_r4 = ctx.$implicit;
    \u0275\u0275property("value", pres_r4.codigo);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" ", pres_r4.label, " (", pres_r4.cantidad, ") ");
  }
}
function DirectorioMotivoDetalleComponent_option_93_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 57);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const est_r5 = ctx.$implicit;
    \u0275\u0275property("value", est_r5.key);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" ", est_r5.label, " (", est_r5.cantidad, ") ");
  }
}
function DirectorioMotivoDetalleComponent_div_95_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 58);
    \u0275\u0275element(1, "div", 59);
    \u0275\u0275elementStart(2, "p");
    \u0275\u0275text(3, "Cargando detalle de prestaciones debitadas...");
    \u0275\u0275elementEnd()();
  }
}
function DirectorioMotivoDetalleComponent_div_96_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 60)(1, "p");
    \u0275\u0275text(2, "No se encontraron prestaciones debitadas para el motivo y filtros seleccionados.");
    \u0275\u0275elementEnd()();
  }
}
function DirectorioMotivoDetalleComponent_div_97_tr_41_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td")(2, "div", 74)(3, "span", 75);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "strong");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(7, "td", 76);
    \u0275\u0275text(8);
    \u0275\u0275pipe(9, "date");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "td")(11, "div", 77)(12, "strong", 78);
    \u0275\u0275text(13);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "span", 79);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(16, "td")(17, "div", 80)(18, "span", 81);
    \u0275\u0275text(19);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(20, "span", 82);
    \u0275\u0275text(21);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(22, "td")(23, "div", 83)(24, "code", 84);
    \u0275\u0275text(25);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "span", 85);
    \u0275\u0275text(27);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(28, "td")(29, "span", 86);
    \u0275\u0275text(30);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(31, "td")(32, "div", 87)(33, "span", 88);
    \u0275\u0275text(34);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(35, "td", 89);
    \u0275\u0275text(36);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(37, "td", 90)(38, "span", 91);
    \u0275\u0275text(39);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const p_r7 = ctx.$implicit;
    const ctx_r0 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(p_r7.tipoDoc || "NC");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r0.formatearComprobante(p_r7.letraDoc, p_r7.ptovtaDoc, p_r7.numeroDoc));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(\u0275\u0275pipeBind2(9, 19, p_r7.fechaPrestacion || p_r7.fechaDoc, "dd/MM/yyyy"));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(p_r7.paciente || "S/D");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(p_r7.carnet || "Sin Carnet");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(p_r7.plan || "General");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(p_r7.medico || p_r7.efector || "Efector S/D");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(p_r7.codigo);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(p_r7.descripcion);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(p_r7.motivoDebito);
    \u0275\u0275advance(2);
    \u0275\u0275classProp("no-comment", !p_r7.comentariosDebito || p_r7.comentariosDebito.trim() === "");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(p_r7.comentariosDebito || "Sin observaciones registradas");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" ", ctx_r0.formatearMoneda(p_r7.importeDebitado), " ");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("badge-aceptado", p_r7.debitoAceptado === true)("badge-rechazado", p_r7.debitoAceptado !== true);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", p_r7.debitoAceptado === true ? "S\xCD (P\xE9rdida)" : "NO (Refacturable)", " ");
  }
}
function DirectorioMotivoDetalleComponent_div_97_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 61)(1, "table", 62)(2, "thead")(3, "tr")(4, "th", 63);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_4_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("comprobante"));
    });
    \u0275\u0275text(5, " Comprobante NC ");
    \u0275\u0275elementStart(6, "span", 64);
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "th", 65);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_8_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("fecha"));
    });
    \u0275\u0275text(9, " Fecha ");
    \u0275\u0275elementStart(10, "span", 64);
    \u0275\u0275text(11);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(12, "th", 66);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_12_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("paciente"));
    });
    \u0275\u0275text(13, " Paciente / Carnet ");
    \u0275\u0275elementStart(14, "span", 64);
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(16, "th", 67);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_16_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("plan"));
    });
    \u0275\u0275text(17, " Plan & M\xE9dico ");
    \u0275\u0275elementStart(18, "span", 64);
    \u0275\u0275text(19);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(20, "th", 68);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_20_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("prestacion"));
    });
    \u0275\u0275text(21, " Prestaci\xF3n M\xE9dica ");
    \u0275\u0275elementStart(22, "span", 64);
    \u0275\u0275text(23);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(24, "th", 69);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_24_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("motivo"));
    });
    \u0275\u0275text(25, " Motivo de D\xE9bito ");
    \u0275\u0275elementStart(26, "span", 64);
    \u0275\u0275text(27);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(28, "th", 70);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_28_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("comentarios"));
    });
    \u0275\u0275text(29, " Comentarios del Operador (Texto Libre) ");
    \u0275\u0275elementStart(30, "span", 64);
    \u0275\u0275text(31);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(32, "th", 71);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_32_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("importe"));
    });
    \u0275\u0275text(33, " Importe Debitado ");
    \u0275\u0275elementStart(34, "span", 64);
    \u0275\u0275text(35);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(36, "th", 72);
    \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_div_97_Template_th_click_36_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.ordenar("aceptado"));
    });
    \u0275\u0275text(37, " Aceptado ");
    \u0275\u0275elementStart(38, "span", 64);
    \u0275\u0275text(39);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(40, "tbody");
    \u0275\u0275template(41, DirectorioMotivoDetalleComponent_div_97_tr_41_Template, 40, 22, "tr", 73);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance(4);
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "comprobante");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "comprobante");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "comprobante" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "fecha");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "fecha");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "fecha" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "paciente");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "paciente");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "paciente" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "plan");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "plan");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "plan" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "prestacion");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "prestacion");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "prestacion" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "motivo");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "motivo");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "motivo" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "comentarios");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "comentarios");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "comentarios" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "importe");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "importe");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "importe" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance();
    \u0275\u0275classProp("col-sorted", ctx_r0.columnaOrden === "aceptado");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r0.columnaOrden === "aceptado");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r0.columnaOrden === "aceptado" ? ctx_r0.direccionOrden === "asc" ? "\u25B2" : "\u25BC" : "\u2195", " ");
    \u0275\u0275advance(2);
    \u0275\u0275property("ngForOf", ctx_r0.prestacionesFiltradas);
  }
}
var DirectorioMotivoDetalleComponent = class _DirectorioMotivoDetalleComponent {
  route = inject(ActivatedRoute);
  router = inject(Router);
  directorioService = inject(DirectorioService);
  excelExportService = inject(ExcelExportService);
  cdr = inject(ChangeDetectorRef);
  destroy$ = new Subject();
  exportandoExcel = false;
  motivo = "";
  codigoCobertura = "TODAS";
  tipoDoc = "TODOS";
  fechaDesde = "";
  fechaHasta = "";
  criterioFecha = "periodo";
  cargando = false;
  prestaciones = [];
  // Filtros interactivos
  filtroBusqueda = "";
  filtroFechaDesde = "";
  filtroFechaHasta = "";
  filtroPacienteSeleccionado = "TODOS";
  filtroPrestacionSeleccionada = "TODAS";
  filtroImporteDesde = "";
  filtroImporteHasta = "";
  filtroAceptadoSeleccionado = "TODOS";
  // Opciones dinámicas alimentadas por los datos actuales de la tabla
  opcionesFechas = [];
  opcionesPacientes = [];
  opcionesPrestaciones = [];
  opcionesImportes = [];
  opcionesAceptado = [];
  fechaMinimaDatos = "";
  fechaMaximaDatos = "";
  // Ordenamiento interactivo de columnas
  columnaOrden = "";
  direccionOrden = "asc";
  totalMontoDebitado = 0;
  totalCasos = 0;
  solapaOrigen = "motivos";
  ngOnInit() {
    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, queryParams]) => {
      let motivoParam = params.get("motivoId") || "";
      try {
        motivoParam = decodeURIComponent(motivoParam);
        if (motivoParam.includes("%")) {
          motivoParam = decodeURIComponent(motivoParam);
        }
      } catch {
      }
      this.motivo = motivoParam;
      this.solapaOrigen = queryParams.get("solapa") || "motivos";
      this.codigoCobertura = queryParams.get("codigoCobertura") || "TODAS";
      this.tipoDoc = queryParams.get("tipoDoc") || "TODOS";
      this.fechaDesde = queryParams.get("fechaDesde") || "";
      this.fechaHasta = queryParams.get("fechaHasta") || "";
      this.criterioFecha = queryParams.get("criterioFecha") || "periodo";
      this.cargarDetalle();
    });
  }
  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
  cargarDetalle() {
    if (!this.motivo)
      return;
    this.cargando = true;
    this.directorioService.obtenerMotivoDetalle(this.motivo, this.codigoCobertura, this.tipoDoc, this.fechaDesde, this.fechaHasta, 0, 1e3, this.criterioFecha).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.prestaciones = Array.isArray(data) ? data : data?.content || [];
        this.calcularTotales();
        this.construirOpcionesFiltros();
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error("Error al cargar prestaciones por motivo:", err);
        this.prestaciones = [];
        this.calcularTotales();
        this.construirOpcionesFiltros();
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }
  calcularTotales() {
    this.totalMontoDebitado = this.prestaciones.reduce((acc, p) => acc + (p.importeDebitado || 0), 0);
    this.totalCasos = this.prestaciones.length;
  }
  /**
   * Construye las listas de opciones para los desplegables
   * alimentándose exclusivamente de los registros visualizados en la tabla en ese momento.
   */
  construirOpcionesFiltros() {
    if (!this.prestaciones || this.prestaciones.length === 0) {
      this.opcionesFechas = [];
      this.opcionesPacientes = [];
      this.opcionesPrestaciones = [];
      this.opcionesImportes = [];
      this.opcionesAceptado = [];
      this.fechaMinimaDatos = "";
      this.fechaMaximaDatos = "";
      return;
    }
    const mapFechas = /* @__PURE__ */ new Map();
    let minF = "";
    let maxF = "";
    for (const p of this.prestaciones) {
      const f = this.obtenerFechaIso(p.fechaPrestacion || p.fechaDoc);
      if (f) {
        mapFechas.set(f, (mapFechas.get(f) || 0) + 1);
        if (!minF || f < minF)
          minF = f;
        if (!maxF || f > maxF)
          maxF = f;
      }
    }
    this.fechaMinimaDatos = minF;
    this.fechaMaximaDatos = maxF;
    this.opcionesFechas = Array.from(mapFechas.entries()).map(([iso, cantidad]) => ({
      iso,
      label: this.formatearFechaIsoToAr(iso),
      cantidad
    })).sort((a, b) => a.iso.localeCompare(b.iso));
    const mapPacientes = /* @__PURE__ */ new Map();
    for (const p of this.prestaciones) {
      const pac = (p.paciente || "").trim();
      if (pac) {
        mapPacientes.set(pac, (mapPacientes.get(pac) || 0) + 1);
      }
    }
    this.opcionesPacientes = Array.from(mapPacientes.entries()).map(([paciente, cantidad]) => ({ paciente, cantidad })).sort((a, b) => a.paciente.localeCompare(b.paciente));
    const mapPrestaciones = /* @__PURE__ */ new Map();
    for (const p of this.prestaciones) {
      const cod = (p.codigo || "").trim();
      if (cod) {
        const item = mapPrestaciones.get(cod) || { descripcion: (p.descripcion || "").trim(), cantidad: 0 };
        item.cantidad++;
        if (!item.descripcion && p.descripcion) {
          item.descripcion = p.descripcion.trim();
        }
        mapPrestaciones.set(cod, item);
      }
    }
    this.opcionesPrestaciones = Array.from(mapPrestaciones.entries()).map(([codigo, data]) => {
      const descCorta = data.descripcion ? data.descripcion.length > 45 ? data.descripcion.substring(0, 42) + "..." : data.descripcion : "";
      const label = descCorta ? `${codigo} - ${descCorta}` : codigo;
      return {
        codigo,
        descripcion: data.descripcion,
        label,
        cantidad: data.cantidad
      };
    }).sort((a, b) => a.label.localeCompare(b.label));
    const mapImportes = /* @__PURE__ */ new Map();
    for (const p of this.prestaciones) {
      const imp = Math.round(((p.importeDebitado ?? 0) + Number.EPSILON) * 100) / 100;
      mapImportes.set(imp, (mapImportes.get(imp) || 0) + 1);
    }
    this.opcionesImportes = Array.from(mapImportes.entries()).map(([valor, cantidad]) => ({
      valor,
      label: this.formatearMoneda(valor),
      cantidad
    })).sort((a, b) => a.valor - b.valor);
    const cantSi = this.prestaciones.filter((p) => p.debitoAceptado === true).length;
    const cantNo = this.prestaciones.filter((p) => p.debitoAceptado !== true).length;
    const estados = [];
    if (cantSi > 0)
      estados.push({ key: "SI", label: "S\xCD (P\xE9rdida)", cantidad: cantSi });
    if (cantNo > 0)
      estados.push({ key: "NO", label: "NO (Refacturable)", cantidad: cantNo });
    this.opcionesAceptado = estados;
  }
  // Getters para delimitar los calendarios a los ítems presentes en la tabla
  get fechaMinimaPermitida() {
    return this.fechaMinimaDatos || "";
  }
  get fechaMaximaPermitidaDesde() {
    return this.filtroFechaHasta || this.fechaMaximaDatos || "";
  }
  get fechaMinimaPermitidaHasta() {
    return this.filtroFechaDesde || this.fechaMinimaDatos || "";
  }
  get fechaMaximaPermitida() {
    return this.fechaMaximaDatos || "";
  }
  onFechaDesdeChange() {
    if (this.filtroFechaDesde) {
      if (this.fechaMinimaDatos && this.filtroFechaDesde < this.fechaMinimaDatos) {
        this.filtroFechaDesde = this.fechaMinimaDatos;
      }
      if (this.fechaMaximaDatos && this.filtroFechaDesde > this.fechaMaximaDatos) {
        this.filtroFechaDesde = this.fechaMaximaDatos;
      }
      if (this.filtroFechaHasta && this.filtroFechaDesde > this.filtroFechaHasta) {
        this.filtroFechaHasta = this.filtroFechaDesde;
      }
    }
  }
  onFechaHastaChange() {
    if (this.filtroFechaHasta) {
      if (this.fechaMaximaDatos && this.filtroFechaHasta > this.fechaMaximaDatos) {
        this.filtroFechaHasta = this.fechaMaximaDatos;
      }
      if (this.fechaMinimaDatos && this.filtroFechaHasta < this.fechaMinimaDatos) {
        this.filtroFechaHasta = this.fechaMinimaDatos;
      }
      if (this.filtroFechaDesde && this.filtroFechaHasta < this.filtroFechaDesde) {
        this.filtroFechaDesde = this.filtroFechaHasta;
      }
    }
  }
  get opcionesImportesDesde() {
    if (this.filtroImporteHasta !== "" && this.filtroImporteHasta !== null && this.filtroImporteHasta !== void 0) {
      const max = Number(this.filtroImporteHasta);
      if (!isNaN(max)) {
        return this.opcionesImportes.filter((imp) => imp.valor <= max);
      }
    }
    return this.opcionesImportes;
  }
  get opcionesImportesHasta() {
    if (this.filtroImporteDesde !== "" && this.filtroImporteDesde !== null && this.filtroImporteDesde !== void 0) {
      const min = Number(this.filtroImporteDesde);
      if (!isNaN(min)) {
        return this.opcionesImportes.filter((imp) => imp.valor >= min);
      }
    }
    return this.opcionesImportes;
  }
  onImporteDesdeChange() {
    if (this.filtroImporteDesde !== "" && this.filtroImporteHasta !== "") {
      const min = Number(this.filtroImporteDesde);
      const max = Number(this.filtroImporteHasta);
      if (!isNaN(min) && !isNaN(max) && min > max) {
        this.filtroImporteHasta = this.filtroImporteDesde;
      }
    }
  }
  onImporteHastaChange() {
    if (this.filtroImporteDesde !== "" && this.filtroImporteHasta !== "") {
      const min = Number(this.filtroImporteDesde);
      const max = Number(this.filtroImporteHasta);
      if (!isNaN(min) && !isNaN(max) && max < min) {
        this.filtroImporteDesde = this.filtroImporteHasta;
      }
    }
  }
  validarSoloNumeros(event) {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode >= 48 && charCode <= 57 || charCode === 46 || charCode === 44) {
      return true;
    }
    event.preventDefault();
    return false;
  }
  get prestacionesFiltradas() {
    let resultado = this.prestaciones;
    if (this.filtroBusqueda && this.filtroBusqueda.trim() !== "") {
      const q = this.filtroBusqueda.toLowerCase().trim();
      resultado = resultado.filter((p) => p.paciente && p.paciente.toLowerCase().includes(q) || p.carnet && p.carnet.toLowerCase().includes(q) || p.codigo && p.codigo.toLowerCase().includes(q) || p.descripcion && p.descripcion.toLowerCase().includes(q) || p.comentariosDebito && p.comentariosDebito.toLowerCase().includes(q) || p.efector && p.efector.toLowerCase().includes(q) || p.medico && p.medico.toLowerCase().includes(q) || p.operador && p.operador.toLowerCase().includes(q));
    }
    if (this.filtroFechaDesde) {
      resultado = resultado.filter((p) => {
        const f = this.obtenerFechaIso(p.fechaPrestacion || p.fechaDoc);
        return f ? f >= this.filtroFechaDesde : true;
      });
    }
    if (this.filtroFechaHasta) {
      resultado = resultado.filter((p) => {
        const f = this.obtenerFechaIso(p.fechaPrestacion || p.fechaDoc);
        return f ? f <= this.filtroFechaHasta : true;
      });
    }
    if (this.filtroPacienteSeleccionado && this.filtroPacienteSeleccionado !== "TODOS") {
      resultado = resultado.filter((p) => p.paciente && p.paciente.trim().toUpperCase() === this.filtroPacienteSeleccionado.toUpperCase());
    }
    if (this.filtroPrestacionSeleccionada && this.filtroPrestacionSeleccionada !== "TODAS") {
      resultado = resultado.filter((p) => p.codigo && p.codigo.trim().toUpperCase() === this.filtroPrestacionSeleccionada.toUpperCase());
    }
    if (this.filtroImporteDesde !== "" && this.filtroImporteDesde !== null && this.filtroImporteDesde !== void 0) {
      const min = Number(this.filtroImporteDesde);
      if (!isNaN(min)) {
        resultado = resultado.filter((p) => (p.importeDebitado ?? 0) >= min);
      }
    }
    if (this.filtroImporteHasta !== "" && this.filtroImporteHasta !== null && this.filtroImporteHasta !== void 0) {
      const max = Number(this.filtroImporteHasta);
      if (!isNaN(max)) {
        resultado = resultado.filter((p) => (p.importeDebitado ?? 0) <= max);
      }
    }
    if (this.filtroAceptadoSeleccionado && this.filtroAceptadoSeleccionado !== "TODOS") {
      if (this.filtroAceptadoSeleccionado === "SI") {
        resultado = resultado.filter((p) => p.debitoAceptado === true);
      } else if (this.filtroAceptadoSeleccionado === "NO") {
        resultado = resultado.filter((p) => p.debitoAceptado !== true);
      }
    }
    if (this.columnaOrden) {
      const dir = this.direccionOrden === "asc" ? 1 : -1;
      resultado = [...resultado].sort((a, b) => {
        switch (this.columnaOrden) {
          case "comprobante": {
            const compA = `${a.tipoDoc || ""} ${a.letraDoc || ""} ${String(a.ptovtaDoc || 0).padStart(4, "0")} ${String(a.numeroDoc || 0).padStart(8, "0")}`;
            const compB = `${b.tipoDoc || ""} ${b.letraDoc || ""} ${String(b.ptovtaDoc || 0).padStart(4, "0")} ${String(b.numeroDoc || 0).padStart(8, "0")}`;
            return compA.localeCompare(compB) * dir;
          }
          case "fecha": {
            const valA = this.obtenerFechaIso(a.fechaPrestacion || a.fechaDoc);
            const valB = this.obtenerFechaIso(b.fechaPrestacion || b.fechaDoc);
            return valA.localeCompare(valB) * dir;
          }
          case "paciente": {
            const valA = `${a.paciente || ""} ${a.carnet || ""}`.trim().toLowerCase();
            const valB = `${b.paciente || ""} ${b.carnet || ""}`.trim().toLowerCase();
            return valA.localeCompare(valB) * dir;
          }
          case "plan": {
            const valA = `${a.plan || ""} ${a.medico || ""} ${a.efector || ""}`.trim().toLowerCase();
            const valB = `${b.plan || ""} ${b.medico || ""} ${b.efector || ""}`.trim().toLowerCase();
            return valA.localeCompare(valB) * dir;
          }
          case "prestacion": {
            const valA = `${a.codigo || ""} ${a.descripcion || ""}`.trim().toLowerCase();
            const valB = `${b.codigo || ""} ${b.descripcion || ""}`.trim().toLowerCase();
            return valA.localeCompare(valB) * dir;
          }
          case "motivo": {
            const valA = (a.motivoDebito || "").trim().toLowerCase();
            const valB = (b.motivoDebito || "").trim().toLowerCase();
            return valA.localeCompare(valB) * dir;
          }
          case "comentarios": {
            const valA = (a.comentariosDebito || "").trim().toLowerCase();
            const valB = (b.comentariosDebito || "").trim().toLowerCase();
            return valA.localeCompare(valB) * dir;
          }
          case "importe": {
            const valA = a.importeDebitado ?? 0;
            const valB = b.importeDebitado ?? 0;
            return (valA - valB) * dir;
          }
          case "aceptado": {
            const numA = a.debitoAceptado === true ? 2 : a.debitoAceptado === false ? 1 : 0;
            const numB = b.debitoAceptado === true ? 2 : b.debitoAceptado === false ? 1 : 0;
            return (numA - numB) * dir;
          }
          default:
            return 0;
        }
      });
    }
    return resultado;
  }
  ordenar(columna) {
    if (this.columnaOrden === columna) {
      if (this.direccionOrden === "desc") {
        this.direccionOrden = "asc";
      } else if (this.direccionOrden === "asc") {
        this.columnaOrden = "";
        this.direccionOrden = "desc";
      }
    } else {
      this.columnaOrden = columna;
      this.direccionOrden = "desc";
    }
  }
  get totalMontoFiltrado() {
    return this.prestacionesFiltradas.reduce((acc, p) => acc + (p.importeDebitado || 0), 0);
  }
  get hayFiltrosActivos() {
    return this.filtroBusqueda !== null && this.filtroBusqueda.trim() !== "" || this.filtroFechaDesde !== "" || this.filtroFechaHasta !== "" || this.filtroPacienteSeleccionado !== "TODOS" || this.filtroPrestacionSeleccionada !== "TODAS" || this.filtroImporteDesde !== "" || this.filtroImporteHasta !== "" || this.filtroAceptadoSeleccionado !== "TODOS";
  }
  limpiarFiltros() {
    this.filtroBusqueda = "";
    this.filtroFechaDesde = "";
    this.filtroFechaHasta = "";
    this.filtroPacienteSeleccionado = "TODOS";
    this.filtroPrestacionSeleccionada = "TODAS";
    this.filtroImporteDesde = "";
    this.filtroImporteHasta = "";
    this.filtroAceptadoSeleccionado = "TODOS";
  }
  async exportarExcel() {
    const lista = this.prestacionesFiltradas;
    if (this.exportandoExcel || !lista || lista.length === 0)
      return;
    this.exportandoExcel = true;
    this.cdr.markForCheck();
    try {
      const extras = [];
      if (this.filtroBusqueda && this.filtroBusqueda.trim()) {
        extras.push(`B\xFAsqueda: "${this.filtroBusqueda.trim()}"`);
      }
      if (this.filtroFechaDesde || this.filtroFechaHasta) {
        const d = this.filtroFechaDesde ? this.formatearFechaIsoToAr(this.filtroFechaDesde) : "Inicio";
        const h = this.filtroFechaHasta ? this.formatearFechaIsoToAr(this.filtroFechaHasta) : "Fin";
        extras.push(`Rango Fecha: ${d} - ${h}`);
      }
      if (this.filtroPacienteSeleccionado && this.filtroPacienteSeleccionado !== "TODOS") {
        extras.push(`Paciente: ${this.filtroPacienteSeleccionado}`);
      }
      if (this.filtroPrestacionSeleccionada && this.filtroPrestacionSeleccionada !== "TODAS") {
        extras.push(`Prestaci\xF3n: ${this.filtroPrestacionSeleccionada}`);
      }
      if (this.filtroImporteDesde !== "" || this.filtroImporteHasta !== "") {
        const impMin = this.filtroImporteDesde !== "" ? this.formatearMoneda(Number(this.filtroImporteDesde)) : "$ 0,00";
        const impMax = this.filtroImporteHasta !== "" ? this.formatearMoneda(Number(this.filtroImporteHasta)) : "Sin l\xEDmite";
        extras.push(`Importe: ${impMin} a ${impMax}`);
      }
      if (this.filtroAceptadoSeleccionado && this.filtroAceptadoSeleccionado !== "TODOS") {
        extras.push(`Aceptado: ${this.filtroAceptadoSeleccionado === "SI" ? "S\xCD (P\xE9rdida)" : "NO (Refacturable)"}`);
      }
      const coberturaTexto = this.codigoCobertura === "TODAS" ? "Todas las Instituciones" : this.codigoCobertura;
      let rangoFechasTexto;
      if (this.fechaDesde || this.fechaHasta) {
        const d = this.fechaDesde ? this.formatearFechaIsoToAr(this.fechaDesde) : "Inicio";
        const h = this.fechaHasta ? this.formatearFechaIsoToAr(this.fechaHasta) : "Hoy";
        rangoFechasTexto = `${d} - ${h}`;
      }
      const contexto = {
        solapaTitulo: `Detalle por Motivo: ${this.motivo || "Motivo no especificado"}`,
        coberturaTexto,
        tipoComprobanteTexto: this.tipoDoc && this.tipoDoc !== "TODOS" ? this.tipoDoc : void 0,
        criterioFechaTexto: this.criterioFecha === "fecha" ? "Fecha de Emisi\xF3n" : "Per\xEDodo de Factura",
        rangoFechasTexto,
        filtrosLocalesTexto: extras.length > 0 ? extras.join(" | ") : void 0
      };
      await this.excelExportService.exportarDetalleMotivo(lista, {
        motivo: this.motivo,
        totalDebitado: this.totalMontoFiltrado,
        totalCasos: lista.length
      }, contexto);
    } finally {
      this.exportandoExcel = false;
      this.cdr.markForCheck();
    }
  }
  volverAlTablero() {
    this.router.navigate(["/directorio"], {
      queryParams: {
        solapa: this.solapaOrigen || "motivos",
        codigoCobertura: this.codigoCobertura,
        tipoDoc: this.tipoDoc,
        fechaDesde: this.fechaDesde,
        fechaHasta: this.fechaHasta
      }
    });
  }
  formatearComprobante(letra, ptovta, numero) {
    const l = letra ? letra.trim() + " " : "";
    const pto = String(ptovta || 0).padStart(4, "0");
    const num = String(numero || 0).padStart(8, "0");
    return `${l}${pto}-${num}`;
  }
  formatearMoneda(valor) {
    if (valor === void 0 || valor === null || isNaN(valor))
      return "$ 0,00";
    return "$ " + valor.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  obtenerFechaIso(fecha) {
    if (!fecha)
      return "";
    if (typeof fecha === "string") {
      if (fecha.length >= 10 && fecha.charAt(4) === "-" && fecha.charAt(7) === "-") {
        return fecha.substring(0, 10);
      }
    }
    try {
      const d = new Date(fecha);
      if (!isNaN(d.getTime())) {
        return d.toISOString().substring(0, 10);
      }
    } catch {
    }
    return "";
  }
  formatearFechaIsoToAr(iso) {
    if (!iso || iso.length < 10)
      return iso;
    const parts = iso.substring(0, 10).split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return iso;
  }
  static \u0275fac = function DirectorioMotivoDetalleComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _DirectorioMotivoDetalleComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _DirectorioMotivoDetalleComponent, selectors: [["app-directorio-motivo-detalle"]], decls: 98, vars: 36, consts: [[1, "drilldown-container"], [1, "drilldown-header"], [1, "breadcrumb-bar"], ["type", "button", "title", "Regresar al Tablero de Control", 1, "btn-back", 3, "click"], [1, "breadcrumb-sep"], [1, "breadcrumb-current"], [1, "header-main-card"], [1, "header-info"], [1, "motivo-title"], [1, "context-filters"], [1, "filter-pill"], ["class", "filter-pill", 4, "ngIf"], [1, "header-stats"], [1, "stat-box"], [1, "stat-label"], [1, "stat-value", "text-danger"], [1, "stat-value"], [1, "filters-card"], [1, "filters-top-row"], [1, "search-input-wrapper"], [1, "search-icon"], ["type", "text", "placeholder", "Buscar por paciente, carnet, c\xF3digo de prestaci\xF3n, m\xE9dico o texto del comentario...", 1, "form-control-search", 3, "ngModelChange", "ngModel"], [1, "results-info"], [1, "results-count"], ["class", "filtered-amount-pill", 4, "ngIf"], ["type", "button", "class", "btn-clear-filters", "title", "Restablecer todos los filtros", 3, "click", 4, "ngIf"], ["type", "button", "id", "btn-export-motivo-detalle", "title", "Exportar prestaciones debitadas a Excel (.xlsx)", 1, "btn-export-excel", 3, "click", "disabled"], ["viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2"], ["stroke-linecap", "round", "stroke-linejoin", "round", "d", "M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"], [1, "filters-dropdowns-row"], [1, "filter-item"], ["for", "filtro-fecha-desde"], ["type", "date", "id", "filtro-fecha-desde", "title", "Seleccionar fecha desde en calendario", 1, "form-control-date", 3, "ngModelChange", "change", "ngModel", "min", "max"], ["for", "filtro-fecha-hasta"], ["type", "date", "id", "filtro-fecha-hasta", "title", "Seleccionar fecha hasta en calendario", 1, "form-control-date", 3, "ngModelChange", "change", "ngModel", "min", "max"], ["for", "filtro-paciente"], ["id", "filtro-paciente", 1, "form-control-select", 3, "ngModelChange", "ngModel"], ["value", "TODOS"], [3, "value", 4, "ngFor", "ngForOf"], [1, "filter-item", "filter-item-wide"], ["for", "filtro-prestacion"], ["id", "filtro-prestacion", 1, "form-control-select", 3, "ngModelChange", "ngModel"], ["value", "TODAS"], ["for", "filtro-importe-desde"], [1, "input-money-wrapper"], [1, "currency-prefix"], ["type", "number", "id", "filtro-importe-desde", "min", "0", "step", "any", "placeholder", "0,00", "title", "Ingresar importe m\xEDnimo", 1, "form-control-money", 3, "ngModelChange", "change", "keypress", "ngModel"], ["for", "filtro-importe-hasta"], ["type", "number", "id", "filtro-importe-hasta", "min", "0", "step", "any", "placeholder", "0,00", "title", "Ingresar importe m\xE1ximo", 1, "form-control-money", 3, "ngModelChange", "change", "keypress", "ngModel"], ["for", "filtro-aceptado"], ["id", "filtro-aceptado", 1, "form-control-select", 3, "ngModelChange", "ngModel"], [1, "table-card"], ["class", "loading-state", 4, "ngIf"], ["class", "empty-state", 4, "ngIf"], ["class", "table-responsive", 4, "ngIf"], [1, "filtered-amount-pill"], ["type", "button", "title", "Restablecer todos los filtros", 1, "btn-clear-filters", 3, "click"], [3, "value"], [1, "loading-state"], [1, "spinner"], [1, "empty-state"], [1, "table-responsive"], [1, "table-drilldown"], ["title", "Ordenar por Comprobante NC", 1, "sortable-col", "text-nowrap", 3, "click"], [1, "sort-indicator"], ["title", "Ordenar por Fecha", 1, "sortable-col", "text-nowrap", 3, "click"], ["title", "Ordenar por Paciente / Carnet", 1, "sortable-col", "text-nowrap", 3, "click"], ["title", "Ordenar por Plan & M\xE9dico", 1, "sortable-col", "text-nowrap", 3, "click"], ["title", "Ordenar por Prestaci\xF3n M\xE9dica", 1, "sortable-col", "text-nowrap", 3, "click"], ["title", "Ordenar por Motivo de D\xE9bito", 1, "sortable-col", "text-nowrap", 3, "click"], ["title", "Ordenar por Comentarios del Operador", 1, "sortable-col", "text-nowrap", 3, "click"], ["title", "Ordenar por Importe Debitado", 1, "sortable-col", "text-right", "text-nowrap", 3, "click"], ["title", "Ordenar por Aceptado", 1, "sortable-col", "text-center", "text-nowrap", 3, "click"], [4, "ngFor", "ngForOf"], [1, "doc-badge-wrapper"], [1, "badge-nc"], [1, "text-nowrap"], [1, "patient-info"], [1, "patient-name"], [1, "patient-carnet"], [1, "medical-info"], [1, "plan-badge"], [1, "medico-name"], [1, "prestation-info"], [1, "code-pill"], [1, "desc-text"], [1, "motivo-highlight"], [1, "operator-comment-box"], [1, "comment-text"], [1, "text-right", "font-weight-bold", "color-debito", "text-nowrap"], [1, "text-center"], [1, "status-badge"]], template: function DirectorioMotivoDetalleComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "div", 0)(1, "header", 1)(2, "div", 2)(3, "button", 3);
      \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_Template_button_click_3_listener() {
        return ctx.volverAlTablero();
      });
      \u0275\u0275text(4, " \u2190 Volver al Tablero Principal ");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(5, "span", 4);
      \u0275\u0275text(6, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(7, "span", 5);
      \u0275\u0275text(8, "Detalle por Motivo");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(9, "div", 6)(10, "div", 7)(11, "h1", 8);
      \u0275\u0275text(12);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(13, "div", 9)(14, "span", 10);
      \u0275\u0275text(15, "\u{1F3E5} Cobertura: ");
      \u0275\u0275elementStart(16, "strong");
      \u0275\u0275text(17);
      \u0275\u0275elementEnd()();
      \u0275\u0275template(18, DirectorioMotivoDetalleComponent_span_18_Template, 4, 1, "span", 11)(19, DirectorioMotivoDetalleComponent_span_19_Template, 6, 8, "span", 11);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(20, "div", 12)(21, "div", 13)(22, "span", 14);
      \u0275\u0275text(23, "Total Debitado en este Motivo");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(24, "span", 15);
      \u0275\u0275text(25);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(26, "div", 13)(27, "span", 14);
      \u0275\u0275text(28, "Cantidad de Prestaciones");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(29, "span", 16);
      \u0275\u0275text(30);
      \u0275\u0275elementEnd()()()()();
      \u0275\u0275elementStart(31, "div", 17)(32, "div", 18)(33, "div", 19)(34, "span", 20);
      \u0275\u0275text(35, "\u{1F50D}");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(36, "input", 21);
      \u0275\u0275twoWayListener("ngModelChange", function DirectorioMotivoDetalleComponent_Template_input_ngModelChange_36_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.filtroBusqueda, $event) || (ctx.filtroBusqueda = $event);
        return $event;
      });
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(37, "div", 22)(38, "span", 23);
      \u0275\u0275text(39, " Mostrando ");
      \u0275\u0275elementStart(40, "strong");
      \u0275\u0275text(41);
      \u0275\u0275elementEnd();
      \u0275\u0275text(42);
      \u0275\u0275elementEnd();
      \u0275\u0275template(43, DirectorioMotivoDetalleComponent_span_43_Template, 4, 1, "span", 24)(44, DirectorioMotivoDetalleComponent_button_44_Template, 2, 0, "button", 25);
      \u0275\u0275elementStart(45, "button", 26);
      \u0275\u0275listener("click", function DirectorioMotivoDetalleComponent_Template_button_click_45_listener() {
        return ctx.exportarExcel();
      });
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(46, "svg", 27);
      \u0275\u0275element(47, "path", 28);
      \u0275\u0275elementEnd();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(48, "span");
      \u0275\u0275text(49);
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(50, "div", 29)(51, "div", 30)(52, "label", 31);
      \u0275\u0275text(53, "Fecha Desde");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(54, "input", 32);
      \u0275\u0275twoWayListener("ngModelChange", function DirectorioMotivoDetalleComponent_Template_input_ngModelChange_54_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.filtroFechaDesde, $event) || (ctx.filtroFechaDesde = $event);
        return $event;
      });
      \u0275\u0275listener("change", function DirectorioMotivoDetalleComponent_Template_input_change_54_listener() {
        return ctx.onFechaDesdeChange();
      });
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(55, "div", 30)(56, "label", 33);
      \u0275\u0275text(57, "Fecha Hasta");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(58, "input", 34);
      \u0275\u0275twoWayListener("ngModelChange", function DirectorioMotivoDetalleComponent_Template_input_ngModelChange_58_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.filtroFechaHasta, $event) || (ctx.filtroFechaHasta = $event);
        return $event;
      });
      \u0275\u0275listener("change", function DirectorioMotivoDetalleComponent_Template_input_change_58_listener() {
        return ctx.onFechaHastaChange();
      });
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(59, "div", 30)(60, "label", 35);
      \u0275\u0275text(61, "Paciente");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(62, "select", 36);
      \u0275\u0275twoWayListener("ngModelChange", function DirectorioMotivoDetalleComponent_Template_select_ngModelChange_62_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.filtroPacienteSeleccionado, $event) || (ctx.filtroPacienteSeleccionado = $event);
        return $event;
      });
      \u0275\u0275elementStart(63, "option", 37);
      \u0275\u0275text(64);
      \u0275\u0275elementEnd();
      \u0275\u0275template(65, DirectorioMotivoDetalleComponent_option_65_Template, 2, 3, "option", 38);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(66, "div", 39)(67, "label", 40);
      \u0275\u0275text(68, "Prestaci\xF3n M\xE9dica");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(69, "select", 41);
      \u0275\u0275twoWayListener("ngModelChange", function DirectorioMotivoDetalleComponent_Template_select_ngModelChange_69_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.filtroPrestacionSeleccionada, $event) || (ctx.filtroPrestacionSeleccionada = $event);
        return $event;
      });
      \u0275\u0275elementStart(70, "option", 42);
      \u0275\u0275text(71);
      \u0275\u0275elementEnd();
      \u0275\u0275template(72, DirectorioMotivoDetalleComponent_option_72_Template, 2, 3, "option", 38);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(73, "div", 30)(74, "label", 43);
      \u0275\u0275text(75, "Importe Desde");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(76, "div", 44)(77, "span", 45);
      \u0275\u0275text(78, "$");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(79, "input", 46);
      \u0275\u0275twoWayListener("ngModelChange", function DirectorioMotivoDetalleComponent_Template_input_ngModelChange_79_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.filtroImporteDesde, $event) || (ctx.filtroImporteDesde = $event);
        return $event;
      });
      \u0275\u0275listener("change", function DirectorioMotivoDetalleComponent_Template_input_change_79_listener() {
        return ctx.onImporteDesdeChange();
      })("keypress", function DirectorioMotivoDetalleComponent_Template_input_keypress_79_listener($event) {
        return ctx.validarSoloNumeros($event);
      });
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(80, "div", 30)(81, "label", 47);
      \u0275\u0275text(82, "Importe Hasta");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(83, "div", 44)(84, "span", 45);
      \u0275\u0275text(85, "$");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(86, "input", 48);
      \u0275\u0275twoWayListener("ngModelChange", function DirectorioMotivoDetalleComponent_Template_input_ngModelChange_86_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.filtroImporteHasta, $event) || (ctx.filtroImporteHasta = $event);
        return $event;
      });
      \u0275\u0275listener("change", function DirectorioMotivoDetalleComponent_Template_input_change_86_listener() {
        return ctx.onImporteHastaChange();
      })("keypress", function DirectorioMotivoDetalleComponent_Template_input_keypress_86_listener($event) {
        return ctx.validarSoloNumeros($event);
      });
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(87, "div", 30)(88, "label", 49);
      \u0275\u0275text(89, "D\xE9bito Aceptado");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(90, "select", 50);
      \u0275\u0275twoWayListener("ngModelChange", function DirectorioMotivoDetalleComponent_Template_select_ngModelChange_90_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.filtroAceptadoSeleccionado, $event) || (ctx.filtroAceptadoSeleccionado = $event);
        return $event;
      });
      \u0275\u0275elementStart(91, "option", 37);
      \u0275\u0275text(92, "-- Todos los Estados --");
      \u0275\u0275elementEnd();
      \u0275\u0275template(93, DirectorioMotivoDetalleComponent_option_93_Template, 2, 3, "option", 38);
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(94, "section", 51);
      \u0275\u0275template(95, DirectorioMotivoDetalleComponent_div_95_Template, 4, 0, "div", 52)(96, DirectorioMotivoDetalleComponent_div_96_Template, 3, 0, "div", 53)(97, DirectorioMotivoDetalleComponent_div_97_Template, 42, 46, "div", 54);
      \u0275\u0275elementEnd()();
    }
    if (rf & 2) {
      \u0275\u0275advance(12);
      \u0275\u0275textInterpolate(ctx.motivo);
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.codigoCobertura === "TODAS" ? "Todas las Instituciones" : ctx.codigoCobertura);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.tipoDoc && ctx.tipoDoc !== "TODOS");
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.fechaDesde || ctx.fechaHasta);
      \u0275\u0275advance(6);
      \u0275\u0275textInterpolate(ctx.formatearMoneda(ctx.totalMontoDebitado));
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.totalCasos);
      \u0275\u0275advance(6);
      \u0275\u0275twoWayProperty("ngModel", ctx.filtroBusqueda);
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.prestacionesFiltradas.length);
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" de ", ctx.prestaciones.length, " prestaciones ");
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.hayFiltrosActivos);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", ctx.hayFiltrosActivos);
      \u0275\u0275advance();
      \u0275\u0275property("disabled", ctx.cargando || ctx.exportandoExcel || ctx.prestacionesFiltradas.length === 0);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.exportandoExcel ? "Exportando..." : "Exportar a Excel");
      \u0275\u0275advance(5);
      \u0275\u0275twoWayProperty("ngModel", ctx.filtroFechaDesde);
      \u0275\u0275property("min", ctx.fechaMinimaPermitida || null)("max", ctx.fechaMaximaPermitidaDesde || null);
      \u0275\u0275attribute("min", ctx.fechaMinimaPermitida || null)("max", ctx.fechaMaximaPermitidaDesde || null);
      \u0275\u0275advance(4);
      \u0275\u0275twoWayProperty("ngModel", ctx.filtroFechaHasta);
      \u0275\u0275property("min", ctx.fechaMinimaPermitidaHasta || null)("max", ctx.fechaMaximaPermitida || null);
      \u0275\u0275attribute("min", ctx.fechaMinimaPermitidaHasta || null)("max", ctx.fechaMaximaPermitida || null);
      \u0275\u0275advance(4);
      \u0275\u0275twoWayProperty("ngModel", ctx.filtroPacienteSeleccionado);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1("-- Todos los Pacientes (", ctx.opcionesPacientes.length, ") --");
      \u0275\u0275advance();
      \u0275\u0275property("ngForOf", ctx.opcionesPacientes);
      \u0275\u0275advance(4);
      \u0275\u0275twoWayProperty("ngModel", ctx.filtroPrestacionSeleccionada);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1("-- Todas las Prestaciones (", ctx.opcionesPrestaciones.length, ") --");
      \u0275\u0275advance();
      \u0275\u0275property("ngForOf", ctx.opcionesPrestaciones);
      \u0275\u0275advance(7);
      \u0275\u0275twoWayProperty("ngModel", ctx.filtroImporteDesde);
      \u0275\u0275advance(7);
      \u0275\u0275twoWayProperty("ngModel", ctx.filtroImporteHasta);
      \u0275\u0275advance(4);
      \u0275\u0275twoWayProperty("ngModel", ctx.filtroAceptadoSeleccionado);
      \u0275\u0275advance(3);
      \u0275\u0275property("ngForOf", ctx.opcionesAceptado);
      \u0275\u0275advance(2);
      \u0275\u0275property("ngIf", ctx.cargando);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargando && ctx.prestaciones.length === 0);
      \u0275\u0275advance();
      \u0275\u0275property("ngIf", !ctx.cargando && ctx.prestacionesFiltradas.length > 0);
    }
  }, dependencies: [CommonModule, NgForOf, NgIf, FormsModule, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, NumberValueAccessor, SelectControlValueAccessor, NgControlStatus, MinValidator, NgModel, DatePipe], styles: ['\n.drilldown-container[_ngcontent-%COMP%] {\n  max-width: 1600px;\n  margin: 0 auto;\n  padding: 1.5rem 2rem 3rem 2rem;\n  color: #1e293b;\n  font-family:\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    Oxygen,\n    Ubuntu,\n    Cantarell,\n    sans-serif;\n}\n.breadcrumb-bar[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  margin-bottom: 1rem;\n}\n.btn-back[_ngcontent-%COMP%] {\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n  color: #2563eb;\n  font-size: 0.85rem;\n  font-weight: 600;\n  padding: 0.4rem 0.85rem;\n  border-radius: 8px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  display: inline-flex;\n  align-items: center;\n}\n.btn-back[_ngcontent-%COMP%]:hover {\n  background: #eff6ff;\n  border-color: #3b82f6;\n  transform: translateX(-2px);\n}\n.breadcrumb-sep[_ngcontent-%COMP%] {\n  color: #64748b;\n}\n.breadcrumb-current[_ngcontent-%COMP%] {\n  color: #64748b;\n  font-size: 0.85rem;\n  font-weight: 500;\n}\n.header-main-card[_ngcontent-%COMP%] {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  padding: 1.5rem;\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  flex-wrap: wrap;\n  gap: 1.5rem;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);\n  margin-bottom: 1.5rem;\n}\n.badge-row[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 0.5rem;\n  align-items: center;\n  margin-bottom: 0.5rem;\n}\n.badge-drilldown[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      #0284c7,\n      #0369a1);\n  color: #ffffff;\n  font-size: 0.72rem;\n  font-weight: 700;\n  letter-spacing: 0.05em;\n  padding: 0.2rem 0.6rem;\n  border-radius: 6px;\n  text-transform: uppercase;\n}\n.badge-readonly[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  color: #475569;\n  border: 1px solid #cbd5e1;\n  font-size: 0.72rem;\n  font-weight: 600;\n  padding: 0.2rem 0.6rem;\n  border-radius: 6px;\n}\n.motivo-title[_ngcontent-%COMP%] {\n  font-size: 1.6rem;\n  font-weight: 800;\n  color: #0f172a;\n  margin: 0 0 0.5rem 0;\n  letter-spacing: -0.02em;\n}\n.context-filters[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.6rem;\n}\n.filter-pill[_ngcontent-%COMP%] {\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  font-size: 0.8rem;\n  color: #475569;\n}\n.filter-pill[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #0f172a;\n}\n.header-stats[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 1rem;\n}\n.stat-box[_ngcontent-%COMP%] {\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  border-radius: 10px;\n  padding: 0.85rem 1.25rem;\n  display: flex;\n  flex-direction: column;\n  min-width: 170px;\n}\n.stat-label[_ngcontent-%COMP%] {\n  font-size: 0.72rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  color: #64748b;\n  margin-bottom: 0.25rem;\n}\n.stat-value[_ngcontent-%COMP%] {\n  font-size: 1.4rem;\n  font-weight: 800;\n  color: #0f172a;\n}\n.text-danger[_ngcontent-%COMP%] {\n  color: #dc2626;\n}\n.filters-card[_ngcontent-%COMP%] {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  padding: 1.25rem 1.5rem;\n  margin-bottom: 1.5rem;\n  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.03);\n  display: flex;\n  flex-direction: column;\n  gap: 1.1rem;\n}\n.filters-top-row[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 1rem;\n}\n.search-input-wrapper[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  flex: 1;\n  min-width: 280px;\n}\n.search-icon[_ngcontent-%COMP%] {\n  font-size: 1rem;\n  color: #64748b;\n}\n.form-control-search[_ngcontent-%COMP%] {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  background-color: #f8fafc;\n  color: #0f172a;\n  padding: 0.55rem 0.85rem;\n  border-radius: 8px;\n  font-size: 0.88rem;\n  outline: none;\n  transition: all 0.2s ease;\n}\n.form-control-search[_ngcontent-%COMP%]:focus {\n  border-color: #3b82f6;\n  background-color: #ffffff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.results-info[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  flex-wrap: wrap;\n}\n.results-count[_ngcontent-%COMP%] {\n  font-size: 0.84rem;\n  color: #475569;\n}\n.results-count[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #0f172a;\n}\n.filtered-amount-pill[_ngcontent-%COMP%] {\n  background: #ecfdf5;\n  color: #047857;\n  border: 1px solid #a7f3d0;\n  font-size: 0.8rem;\n  padding: 0.25rem 0.65rem;\n  border-radius: 9999px;\n  font-weight: 500;\n  display: inline-flex;\n  align-items: center;\n  gap: 0.3rem;\n}\n.filtered-amount-pill[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-weight: 700;\n}\n.btn-clear-filters[_ngcontent-%COMP%] {\n  background: #fef2f2;\n  border: 1px solid #fecaca;\n  color: #b91c1c;\n  font-size: 0.78rem;\n  font-weight: 600;\n  padding: 0.3rem 0.7rem;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  display: inline-flex;\n  align-items: center;\n}\n.btn-clear-filters[_ngcontent-%COMP%]:hover {\n  background: #fee2e2;\n  border-color: #fca5a5;\n  color: #991b1b;\n}\n.filters-dropdowns-row[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));\n  gap: 0.85rem;\n  padding-top: 0.85rem;\n  border-top: 1px dashed #e2e8f0;\n}\n.filter-item[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 0.35rem;\n  min-width: 0;\n}\n.filter-item-wide[_ngcontent-%COMP%] {\n  grid-column: span 2;\n}\n@media (max-width: 992px) {\n  .filter-item-wide[_ngcontent-%COMP%] {\n    grid-column: span 1;\n  }\n}\n.filter-item[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  font-size: 0.72rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.04em;\n  color: #64748b;\n}\n.form-control-select[_ngcontent-%COMP%] {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  background-color: #f8fafc;\n  color: #1e293b;\n  padding: 0.5rem 0.65rem;\n  border-radius: 8px;\n  font-size: 0.82rem;\n  outline: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.form-control-select[_ngcontent-%COMP%]:hover {\n  border-color: #94a3b8;\n  background-color: #ffffff;\n}\n.form-control-select[_ngcontent-%COMP%]:focus {\n  border-color: #3b82f6;\n  background-color: #ffffff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.filter-item-dates[_ngcontent-%COMP%] {\n  min-width: 210px;\n}\n.custom-dates-group[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.4rem;\n}\n.form-control-date[_ngcontent-%COMP%] {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  background-color: #f8fafc;\n  color: #1e293b;\n  padding: 0.5rem 0.65rem;\n  border-radius: 8px;\n  font-size: 0.82rem;\n  outline: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  font-family: inherit;\n  box-sizing: border-box;\n}\n.form-control-date[_ngcontent-%COMP%]:hover {\n  border-color: #94a3b8;\n  background-color: #ffffff;\n}\n.form-control-date[_ngcontent-%COMP%]:focus {\n  border-color: #3b82f6;\n  background-color: #ffffff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.input-money-wrapper[_ngcontent-%COMP%] {\n  position: relative;\n  display: flex;\n  align-items: center;\n  width: 100%;\n}\n.currency-prefix[_ngcontent-%COMP%] {\n  position: absolute;\n  left: 0.65rem;\n  font-size: 0.82rem;\n  font-weight: 700;\n  color: #64748b;\n  pointer-events: none;\n}\n.form-control-money[_ngcontent-%COMP%] {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  background-color: #f8fafc;\n  color: #1e293b;\n  padding: 0.5rem 0.65rem 0.5rem 1.4rem;\n  border-radius: 8px;\n  font-size: 0.82rem;\n  outline: none;\n  transition: all 0.2s ease;\n  font-family: inherit;\n  box-sizing: border-box;\n}\n.form-control-money[_ngcontent-%COMP%]:hover {\n  border-color: #94a3b8;\n  background-color: #ffffff;\n}\n.form-control-money[_ngcontent-%COMP%]:focus {\n  border-color: #3b82f6;\n  background-color: #ffffff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.form-control-money[_ngcontent-%COMP%]::-webkit-outer-spin-button, \n.form-control-money[_ngcontent-%COMP%]::-webkit-inner-spin-button {\n  -webkit-appearance: none;\n  margin: 0;\n}\n.form-control-money[_ngcontent-%COMP%] {\n  -moz-appearance: textfield;\n}\n.dates-sep[_ngcontent-%COMP%] {\n  color: #64748b;\n  font-size: 0.8rem;\n  font-weight: 600;\n}\n.table-card[_ngcontent-%COMP%] {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  padding: 1.25rem;\n  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);\n}\n.table-responsive[_ngcontent-%COMP%] {\n  overflow-x: auto;\n}\n.table-drilldown[_ngcontent-%COMP%] {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.85rem;\n}\n.table-drilldown[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  background: #f8fafc;\n  color: #475569;\n  font-size: 0.72rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.04em;\n  padding: 0.75rem 0.85rem;\n  border-bottom: 2px solid #e2e8f0;\n  text-align: left;\n  vertical-align: middle;\n  line-height: 1.2;\n}\n.sortable-col[_ngcontent-%COMP%] {\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n}\n.sortable-col[_ngcontent-%COMP%]:hover {\n  background-color: #f1f5f9 !important;\n  color: #0f172a;\n}\n.sortable-col.col-sorted[_ngcontent-%COMP%] {\n  background-color: #eff6ff !important;\n  color: #1d4ed8;\n}\n.sort-indicator[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 0.72rem;\n  margin-left: 0.35rem;\n  color: #64748b;\n  line-height: 1;\n  vertical-align: middle;\n  transform: translateY(-2px);\n  transition: all 0.15s ease;\n}\n.sort-indicator.active[_ngcontent-%COMP%] {\n  color: #2563eb;\n  font-weight: 800;\n  font-size: 0.74rem;\n}\n.table-drilldown[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  padding: 0.85rem 0.85rem;\n  border-bottom: 1px solid #f1f5f9;\n  vertical-align: top;\n}\n.table-drilldown[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover {\n  background-color: #f8fafc;\n}\n.doc-badge-wrapper[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.4rem;\n}\n.badge-nc[_ngcontent-%COMP%] {\n  background: #fee2e2;\n  color: #b91c1c;\n  font-size: 0.7rem;\n  font-weight: 700;\n  padding: 0.15rem 0.4rem;\n  border-radius: 4px;\n}\n.patient-info[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n}\n.patient-name[_ngcontent-%COMP%] {\n  color: #0f172a;\n  font-size: 0.88rem;\n}\n.patient-carnet[_ngcontent-%COMP%] {\n  color: #64748b;\n  font-size: 0.78rem;\n  font-family: monospace;\n}\n.medical-info[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 0.2rem;\n}\n.plan-badge[_ngcontent-%COMP%] {\n  background: #e0f2fe;\n  color: #0369a1;\n  font-size: 0.7rem;\n  font-weight: 700;\n  padding: 0.1rem 0.4rem;\n  border-radius: 4px;\n  width: fit-content;\n}\n.medico-name[_ngcontent-%COMP%] {\n  color: #475569;\n  font-size: 0.78rem;\n}\n.prestation-info[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  gap: 0.2rem;\n}\n.code-pill[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  color: #0f172a;\n  padding: 0.15rem 0.4rem;\n  border-radius: 4px;\n  font-weight: 700;\n  width: fit-content;\n  font-size: 0.78rem;\n}\n.desc-text[_ngcontent-%COMP%] {\n  color: #334155;\n  font-size: 0.8rem;\n}\n.motivo-highlight[_ngcontent-%COMP%] {\n  font-weight: 600;\n  color: #1e293b;\n  background: #fef3c7;\n  padding: 0.2rem 0.5rem;\n  border-radius: 4px;\n  font-size: 0.8rem;\n}\n.operator-comment-box[_ngcontent-%COMP%] {\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  border-left: 3px solid #3b82f6;\n  border-radius: 6px;\n  padding: 0.4rem 0.6rem;\n  font-size: 0.82rem;\n  color: #334155;\n  display: flex;\n  align-items: flex-start;\n  gap: 0.35rem;\n  max-width: 320px;\n}\n.operator-comment-box.no-comment[_ngcontent-%COMP%] {\n  border-left-color: #cbd5e1;\n  color: #64748b;\n  font-style: italic;\n}\n.comment-icon[_ngcontent-%COMP%] {\n  font-size: 0.8rem;\n}\n.comment-text[_ngcontent-%COMP%] {\n  line-height: 1.35;\n  word-break: break-word;\n}\n.color-debito[_ngcontent-%COMP%] {\n  color: #dc2626;\n  font-size: 0.95rem;\n}\n.status-badge[_ngcontent-%COMP%] {\n  font-size: 0.72rem;\n  font-weight: 700;\n  padding: 0.2rem 0.55rem;\n  border-radius: 9999px;\n  display: inline-block;\n}\n.badge-aceptado[_ngcontent-%COMP%] {\n  background: #fee2e2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n.badge-rechazado[_ngcontent-%COMP%] {\n  background: #f3e8ff;\n  color: #6b21a8;\n  border: 1px solid #e9d5ff;\n}\n.badge-pendiente[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  color: #475569;\n  border: 1px solid #cbd5e1;\n}\n.text-right[_ngcontent-%COMP%] {\n  text-align: right;\n}\n.text-center[_ngcontent-%COMP%] {\n  text-align: center;\n}\n.text-nowrap[_ngcontent-%COMP%] {\n  white-space: nowrap;\n}\n.font-weight-bold[_ngcontent-%COMP%] {\n  font-weight: 700;\n}\n.loading-state[_ngcontent-%COMP%], \n.empty-state[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 3rem 1rem;\n  color: #64748b;\n  text-align: center;\n}\n.spinner[_ngcontent-%COMP%] {\n  width: 32px;\n  height: 32px;\n  border: 3px solid #e2e8f0;\n  border-top-color: #3b82f6;\n  border-radius: 50%;\n  animation: _ngcontent-%COMP%_spin 0.8s linear infinite;\n  margin-bottom: 0.75rem;\n}\n@keyframes _ngcontent-%COMP%_spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n.empty-icon[_ngcontent-%COMP%] {\n  font-size: 2.2rem;\n  margin-bottom: 0.5rem;\n}\n.btn-export-excel[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 7px;\n  height: 36px;\n  padding: 0 14px;\n  background-color: #107c41;\n  color: #ffffff;\n  border: 1px solid #0e6b38;\n  border-radius: 6px;\n  font-size: 0.82rem;\n  font-weight: 600;\n  cursor: pointer;\n  white-space: nowrap;\n  box-shadow: 0 1px 2px rgba(16, 124, 65, 0.22);\n  transition:\n    background-color 0.15s ease,\n    border-color 0.15s ease,\n    transform 0.1s ease,\n    box-shadow 0.15s ease;\n}\n.btn-export-excel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background-color: #0c5e31;\n  border-color: #094a26;\n  box-shadow: 0 2px 6px rgba(16, 124, 65, 0.3);\n}\n.btn-export-excel[_ngcontent-%COMP%]:active:not(:disabled) {\n  transform: translateY(1px);\n}\n.btn-export-excel[_ngcontent-%COMP%]:disabled {\n  background-color: #94a3b8;\n  border-color: #94a3b8;\n  color: #f8fafc;\n  cursor: not-allowed;\n  opacity: 0.65;\n  box-shadow: none;\n}\n.btn-export-excel[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  width: 15px;\n  height: 15px;\n  flex-shrink: 0;\n}\n@media (max-width: 768px) {\n  .drilldown-container[_ngcontent-%COMP%] {\n    padding: 1rem;\n  }\n  .header-main-card[_ngcontent-%COMP%] {\n    flex-direction: column;\n  }\n  .header-stats[_ngcontent-%COMP%] {\n    width: 100%;\n    flex-direction: column;\n  }\n}\n[data-theme="dark"][_nghost-%COMP%]   .drilldown-container[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .drilldown-container[_ngcontent-%COMP%] {\n  background-color: #0b0f19;\n  color: #f8fafc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .header-main-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .header-main-card[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);\n}\n[data-theme="dark"][_nghost-%COMP%]   .motivo-title[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .motivo-title[_ngcontent-%COMP%] {\n  color: #f8fafc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .motivo-meta[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .motivo-meta[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .filter-pill[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .filter-pill[_ngcontent-%COMP%] {\n  background: rgba(51, 65, 85, 0.35);\n  border-color: #334155;\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .filter-pill[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .filter-pill[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .stat-box[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .stat-box[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border-color: #334155;\n}\n[data-theme="dark"][_nghost-%COMP%]   .stat-label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .stat-label[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .stat-value[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .stat-value[_ngcontent-%COMP%] {\n  color: #f8fafc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .stat-value.text-danger[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .stat-value.text-danger[_ngcontent-%COMP%] {\n  color: #f87171 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .filters-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .filters-card[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);\n}\n[data-theme="dark"][_nghost-%COMP%]   .filters-dropdowns-row[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .filters-dropdowns-row[_ngcontent-%COMP%] {\n  border-top-color: #334155;\n}\n[data-theme="dark"][_nghost-%COMP%]   .search-icon[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .search-icon[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control-search[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .form-control-search[_ngcontent-%COMP%] {\n  background-color: #0f172a;\n  border-color: #334155;\n  color: #f8fafc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control-search[_ngcontent-%COMP%]::placeholder, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-search[_ngcontent-%COMP%]::placeholder {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control-search[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-search[_ngcontent-%COMP%]:focus {\n  background-color: #0f172a;\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);\n}\n[data-theme="dark"][_nghost-%COMP%]   .results-count[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .results-count[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .results-count[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .results-count[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #f8fafc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .filtered-amount-pill[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .filtered-amount-pill[_ngcontent-%COMP%] {\n  background: rgba(6, 78, 59, 0.35);\n  border-color: rgba(16, 185, 129, 0.3);\n  color: #6ee7b7;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-clear-filters[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-clear-filters[_ngcontent-%COMP%] {\n  background: rgba(127, 29, 29, 0.25);\n  border-color: rgba(239, 68, 68, 0.3);\n  color: #fca5a5;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-clear-filters[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .btn-clear-filters[_ngcontent-%COMP%]:hover {\n  background: rgba(127, 29, 29, 0.45);\n  border-color: #ef4444;\n  color: #fee2e2;\n}\n[data-theme="dark"][_nghost-%COMP%]   .filter-item[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .filter-item[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control-select[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .form-control-select[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .form-control-date[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .form-control-date[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .form-control-money[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .form-control-money[_ngcontent-%COMP%] {\n  background-color: #0f172a;\n  border-color: #334155;\n  color: #f8fafc;\n  color-scheme: dark;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control-select[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-select[_ngcontent-%COMP%]:hover, \n[data-theme="dark"][_nghost-%COMP%]   .form-control-date[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-date[_ngcontent-%COMP%]:hover, \n[data-theme="dark"][_nghost-%COMP%]   .form-control-money[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-money[_ngcontent-%COMP%]:hover {\n  border-color: #475569;\n  background-color: #111827;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control-select[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-select[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   .form-control-date[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-date[_ngcontent-%COMP%]:focus, \n[data-theme="dark"][_nghost-%COMP%]   .form-control-money[_ngcontent-%COMP%]:focus, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-money[_ngcontent-%COMP%]:focus {\n  background-color: #0f172a;\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control-select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .form-control-select[_ngcontent-%COMP%]   option[_ngcontent-%COMP%] {\n  background-color: #0f172a;\n  color: #f8fafc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .form-control-money[_ngcontent-%COMP%]::placeholder, [data-theme="dark"]   [_nghost-%COMP%]   .form-control-money[_ngcontent-%COMP%]::placeholder {\n  color: #64748b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .currency-prefix[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .currency-prefix[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .table-card[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .table-card[_ngcontent-%COMP%] {\n  background: #1e293b;\n  border-color: #334155;\n  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);\n}\n[data-theme="dark"][_nghost-%COMP%]   .table-drilldown[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .table-drilldown[_ngcontent-%COMP%] {\n  background: #1e293b;\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .table-drilldown[_ngcontent-%COMP%]   th[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .table-drilldown[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  background-color: #1e293b !important;\n  color: #cbd5e1 !important;\n  border-bottom: 2px solid #334155 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .table-drilldown[_ngcontent-%COMP%]   td[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .table-drilldown[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  background-color: #1e293b;\n  color: #cbd5e1;\n  border-bottom: 1px solid #334155;\n}\n[data-theme="dark"][_nghost-%COMP%]   .table-drilldown[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover   td[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .table-drilldown[_ngcontent-%COMP%]   tbody[_ngcontent-%COMP%]   tr[_ngcontent-%COMP%]:hover   td[_ngcontent-%COMP%] {\n  background-color: #273549 !important;\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .sortable-col[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .sortable-col[_ngcontent-%COMP%]:hover {\n  background-color: #273549 !important;\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .sortable-col.col-sorted[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .sortable-col.col-sorted[_ngcontent-%COMP%] {\n  background-color: #1e3a5f !important;\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .sort-indicator[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .sort-indicator[_ngcontent-%COMP%] {\n  color: #64748b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .sort-indicator.active[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .sort-indicator.active[_ngcontent-%COMP%] {\n  color: #38bdf8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .patient-name[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .patient-name[_ngcontent-%COMP%] {\n  color: #f8fafc;\n  font-weight: 600;\n}\n[data-theme="dark"][_nghost-%COMP%]   .patient-carnet[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .patient-carnet[_ngcontent-%COMP%] {\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .medico-name[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .medico-name[_ngcontent-%COMP%] {\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .desc-text[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .desc-text[_ngcontent-%COMP%] {\n  color: #cbd5e1;\n}\n[data-theme="dark"][_nghost-%COMP%]   .color-debito[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .color-debito[_ngcontent-%COMP%] {\n  color: #f87171 !important;\n  font-weight: 700;\n}\n[data-theme="dark"][_nghost-%COMP%]   .doc-badge-wrapper[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .doc-badge-wrapper[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #f8fafc;\n}\n[data-theme="dark"][_nghost-%COMP%]   .code-pill[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .code-pill[_ngcontent-%COMP%] {\n  background: #334155;\n  color: #f8fafc;\n  border: 1px solid #475569;\n}\n[data-theme="dark"][_nghost-%COMP%]   .plan-badge[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .plan-badge[_ngcontent-%COMP%] {\n  background: #334155;\n  color: #f8fafc;\n  border: 1px solid #475569;\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-nc[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-nc[_ngcontent-%COMP%] {\n  background: rgba(127, 29, 29, 0.4);\n  color: #fca5a5;\n  border: 1px solid rgba(239, 68, 68, 0.3);\n}\n[data-theme="dark"][_nghost-%COMP%]   .motivo-highlight[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .motivo-highlight[_ngcontent-%COMP%] {\n  background: rgba(113, 63, 18, 0.4);\n  color: #facc15;\n  border: 1px solid rgba(234, 179, 8, 0.25);\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-aceptado[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-aceptado[_ngcontent-%COMP%] {\n  background: rgba(127, 29, 29, 0.35);\n  color: #fca5a5;\n  border: 1px solid rgba(239, 68, 68, 0.3);\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-rechazado[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-rechazado[_ngcontent-%COMP%] {\n  background: rgba(88, 28, 135, 0.35);\n  color: #d8b4fe;\n  border: 1px solid rgba(168, 85, 247, 0.3);\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-pendiente[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-pendiente[_ngcontent-%COMP%] {\n  background: #334155;\n  color: #cbd5e1;\n  border: 1px solid #475569;\n}\n[data-theme="dark"][_nghost-%COMP%]   .operator-comment-box[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .operator-comment-box[_ngcontent-%COMP%] {\n  background: #0f172a;\n  border: 1px solid #334155;\n  border-left: 3px solid #38bdf8;\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .operator-comment-box.no-comment[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .operator-comment-box.no-comment[_ngcontent-%COMP%] {\n  border-left-color: #475569;\n  color: #64748b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .comment-text[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .comment-text[_ngcontent-%COMP%] {\n  color: #e2e8f0;\n}\n[data-theme="dark"][_nghost-%COMP%]   .operator-comment-box.no-comment[_ngcontent-%COMP%]   .comment-text[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .operator-comment-box.no-comment[_ngcontent-%COMP%]   .comment-text[_ngcontent-%COMP%] {\n  color: #64748b;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-back[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-back[_ngcontent-%COMP%] {\n  background: #0f172a !important;\n  border: 1px solid #64748b !important;\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-back[_ngcontent-%COMP%]:hover, [data-theme="dark"]   [_nghost-%COMP%]   .btn-back[_ngcontent-%COMP%]:hover {\n  background: #334155 !important;\n  border-color: #38bdf8 !important;\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .breadcrumb-sep[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .breadcrumb-sep[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .breadcrumb-current[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .breadcrumb-current[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .badge-readonly[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .badge-readonly[_ngcontent-%COMP%] {\n  background: #334155;\n  color: #cbd5e1;\n  border-color: #475569;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-export-excel[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-export-excel[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      135deg,\n      #059669 0%,\n      #047857 100%) !important;\n  border-color: #10b981 !important;\n  color: #ffffff !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-export-excel[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-export-excel[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background:\n    linear-gradient(\n      135deg,\n      #047857 0%,\n      #065f46 100%) !important;\n  box-shadow: 0 4px 12px rgba(5, 150, 105, 0.4);\n}\n[data-theme="dark"][_nghost-%COMP%]   .loading-state[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .loading-state[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .empty-state[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .empty-state[_ngcontent-%COMP%] {\n  color: #94a3b8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .spinner[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .spinner[_ngcontent-%COMP%] {\n  border-color: #334155;\n  border-top-color: #38bdf8;\n}\n[data-theme="dark"][_nghost-%COMP%]   .pagination-info[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .pagination-info[_ngcontent-%COMP%], \n[data-theme="dark"][_nghost-%COMP%]   .page-indicator[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .page-indicator[_ngcontent-%COMP%] {\n  color: #cbd5e1 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%], [data-theme="dark"]   [_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%] {\n  background: #0f172a !important;\n  border: 1px solid #64748b !important;\n  color: #f8fafc !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%]:hover:not(:disabled), [data-theme="dark"]   [_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%]:hover:not(:disabled) {\n  background: #334155 !important;\n  border-color: #38bdf8 !important;\n  color: #38bdf8 !important;\n}\n[data-theme="dark"][_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%]:disabled, [data-theme="dark"]   [_nghost-%COMP%]   .btn-page[_ngcontent-%COMP%]:disabled {\n  opacity: 0.4 !important;\n  border-color: #334155 !important;\n  color: #64748b !important;\n}\n/*# sourceMappingURL=directorio-motivo-detalle.component.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(DirectorioMotivoDetalleComponent, [{
    type: Component,
    args: [{ selector: "app-directorio-motivo-detalle", standalone: true, imports: [CommonModule, FormsModule], template: `<div class="drilldown-container">

  <!-- Header de Navegaci\xF3n & T\xEDtulo -->
  <header class="drilldown-header">
    <div class="breadcrumb-bar">
      <button type="button" class="btn-back" (click)="volverAlTablero()" title="Regresar al Tablero de Control">
        \u2190 Volver al Tablero Principal
      </button>
      <span class="breadcrumb-sep">/</span>
      <span class="breadcrumb-current">Detalle por Motivo</span>
    </div>

    <div class="header-main-card">
      <div class="header-info">
        <h1 class="motivo-title">{{ motivo }}</h1>
        <div class="context-filters">
          <span class="filter-pill">\u{1F3E5} Cobertura: <strong>{{ codigoCobertura === 'TODAS' ? 'Todas las Instituciones' :
              codigoCobertura }}</strong></span>
          <span class="filter-pill" *ngIf="tipoDoc && tipoDoc !== 'TODOS'">Comprobante: <strong>{{ tipoDoc
              }}</strong></span>
          <span class="filter-pill" *ngIf="fechaDesde || fechaHasta">Per\xEDodo: <strong>{{ (fechaDesde |
              date:'dd/MM/yyyy') || 'Inicio' }} - {{ (fechaHasta | date:'dd/MM/yyyy') || 'Hoy' }}</strong></span>
        </div>
      </div>

      <div class="header-stats">
        <div class="stat-box">
          <span class="stat-label">Total Debitado en este Motivo</span>
          <span class="stat-value text-danger">{{ formatearMoneda(totalMontoDebitado) }}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Cantidad de Prestaciones</span>
          <span class="stat-value">{{ totalCasos }}</span>
        </div>
      </div>
    </div>
  </header>

  <!-- Barra de B\xFAsqueda y Filtros Desplegables -->
  <div class="filters-card">
    <!-- Fila Superior: B\xFAsqueda libre y contadores -->
    <div class="filters-top-row">
      <div class="search-input-wrapper">
        <span class="search-icon">\u{1F50D}</span>
        <input type="text" class="form-control-search" [(ngModel)]="filtroBusqueda"
          placeholder="Buscar por paciente, carnet, c\xF3digo de prestaci\xF3n, m\xE9dico o texto del comentario...">
      </div>
      <div class="results-info">
        <span class="results-count">
          Mostrando <strong>{{ prestacionesFiltradas.length }}</strong> de {{ prestaciones.length }} prestaciones
        </span>
        <span *ngIf="hayFiltrosActivos" class="filtered-amount-pill">
          Total Filtrado: <strong>{{ formatearMoneda(totalMontoFiltrado) }}</strong>
        </span>
        <button *ngIf="hayFiltrosActivos" type="button" class="btn-clear-filters" (click)="limpiarFiltros()"
          title="Restablecer todos los filtros">
          \u2715 Limpiar Filtros
        </button>
        <button type="button" id="btn-export-motivo-detalle" class="btn-export-excel"
          [disabled]="cargando || exportandoExcel || prestacionesFiltradas.length === 0"
          (click)="exportarExcel()"
          title="Exportar prestaciones debitadas a Excel (.xlsx)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
          </svg>
          <span>{{ exportandoExcel ? 'Exportando...' : 'Exportar a Excel' }}</span>
        </button>
      </div>
    </div>

    <!-- Fila Inferior: Desplegables alimentados din\xE1micamente -->
    <div class="filters-dropdowns-row">
      <!-- 1. Calendario Fecha Desde -->
      <div class="filter-item">
        <label for="filtro-fecha-desde">Fecha Desde</label>
        <input type="date" id="filtro-fecha-desde" class="form-control-date" [(ngModel)]="filtroFechaDesde"
          (change)="onFechaDesdeChange()"
          [min]="fechaMinimaPermitida || null"
          [attr.min]="fechaMinimaPermitida || null"
          [max]="fechaMaximaPermitidaDesde || null"
          [attr.max]="fechaMaximaPermitidaDesde || null"
          title="Seleccionar fecha desde en calendario">
      </div>

      <!-- 2. Calendario Fecha Hasta -->
      <div class="filter-item">
        <label for="filtro-fecha-hasta">Fecha Hasta</label>
        <input type="date" id="filtro-fecha-hasta" class="form-control-date" [(ngModel)]="filtroFechaHasta"
          (change)="onFechaHastaChange()"
          [min]="fechaMinimaPermitidaHasta || null"
          [attr.min]="fechaMinimaPermitidaHasta || null"
          [max]="fechaMaximaPermitida || null"
          [attr.max]="fechaMaximaPermitida || null"
          title="Seleccionar fecha hasta en calendario">
      </div>

      <!-- 3. Desplegable Paciente -->
      <div class="filter-item">
        <label for="filtro-paciente">Paciente</label>
        <select id="filtro-paciente" class="form-control-select" [(ngModel)]="filtroPacienteSeleccionado">
          <option value="TODOS">-- Todos los Pacientes ({{ opcionesPacientes.length }}) --</option>
          <option *ngFor="let pac of opcionesPacientes" [value]="pac.paciente">
            {{ pac.paciente }} ({{ pac.cantidad }})
          </option>
        </select>
      </div>

      <!-- 4. Desplegable Prestaci\xF3n M\xE9dica -->
      <div class="filter-item filter-item-wide">
        <label for="filtro-prestacion">Prestaci\xF3n M\xE9dica</label>
        <select id="filtro-prestacion" class="form-control-select" [(ngModel)]="filtroPrestacionSeleccionada">
          <option value="TODAS">-- Todas las Prestaciones ({{ opcionesPrestaciones.length }}) --</option>
          <option *ngFor="let pres of opcionesPrestaciones" [value]="pres.codigo">
            {{ pres.label }} ({{ pres.cantidad }})
          </option>
        </select>
      </div>

      <!-- 5. Input Importe Desde -->
      <div class="filter-item">
        <label for="filtro-importe-desde">Importe Desde</label>
        <div class="input-money-wrapper">
          <span class="currency-prefix">$</span>
          <input type="number" id="filtro-importe-desde" class="form-control-money" [(ngModel)]="filtroImporteDesde"
            (change)="onImporteDesdeChange()" (keypress)="validarSoloNumeros($event)"
            min="0" step="any" placeholder="0,00" title="Ingresar importe m\xEDnimo">
        </div>
      </div>

      <!-- 6. Input Importe Hasta -->
      <div class="filter-item">
        <label for="filtro-importe-hasta">Importe Hasta</label>
        <div class="input-money-wrapper">
          <span class="currency-prefix">$</span>
          <input type="number" id="filtro-importe-hasta" class="form-control-money" [(ngModel)]="filtroImporteHasta"
            (change)="onImporteHastaChange()" (keypress)="validarSoloNumeros($event)"
            min="0" step="any" placeholder="0,00" title="Ingresar importe m\xE1ximo">
        </div>
      </div>

      <!-- 7. Desplegable Estado de D\xE9bito (Aceptado / P\xE9rdida) -->
      <div class="filter-item">
        <label for="filtro-aceptado">D\xE9bito Aceptado</label>
        <select id="filtro-aceptado" class="form-control-select" [(ngModel)]="filtroAceptadoSeleccionado">
          <option value="TODOS">-- Todos los Estados --</option>
          <option *ngFor="let est of opcionesAceptado" [value]="est.key">
            {{ est.label }} ({{ est.cantidad }})
          </option>
        </select>
      </div>
    </div>
  </div>

  <!-- Contenedor de Tabla de Prestaciones -->
  <section class="table-card">
    <div *ngIf="cargando" class="loading-state">
      <div class="spinner"></div>
      <p>Cargando detalle de prestaciones debitadas...</p>
    </div>

    <div *ngIf="!cargando && prestaciones.length === 0" class="empty-state">
      <p>No se encontraron prestaciones debitadas para el motivo y filtros seleccionados.</p>
    </div>

    <div *ngIf="!cargando && prestacionesFiltradas.length > 0" class="table-responsive">
      <table class="table-drilldown">
        <thead>
          <tr>
            <th class="sortable-col text-nowrap" [class.col-sorted]="columnaOrden === 'comprobante'"
              (click)="ordenar('comprobante')" title="Ordenar por Comprobante NC">
              Comprobante NC <span class="sort-indicator" [class.active]="columnaOrden === 'comprobante'">
                {{ columnaOrden === 'comprobante' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
            <th class="sortable-col text-nowrap" [class.col-sorted]="columnaOrden === 'fecha'"
              (click)="ordenar('fecha')" title="Ordenar por Fecha">
              Fecha <span class="sort-indicator" [class.active]="columnaOrden === 'fecha'">
                {{ columnaOrden === 'fecha' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
            <th class="sortable-col text-nowrap" [class.col-sorted]="columnaOrden === 'paciente'"
              (click)="ordenar('paciente')" title="Ordenar por Paciente / Carnet">
              Paciente / Carnet <span class="sort-indicator" [class.active]="columnaOrden === 'paciente'">
                {{ columnaOrden === 'paciente' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
            <th class="sortable-col text-nowrap" [class.col-sorted]="columnaOrden === 'plan'"
              (click)="ordenar('plan')" title="Ordenar por Plan & M\xE9dico">
              Plan & M\xE9dico <span class="sort-indicator" [class.active]="columnaOrden === 'plan'">
                {{ columnaOrden === 'plan' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
            <th class="sortable-col text-nowrap" [class.col-sorted]="columnaOrden === 'prestacion'"
              (click)="ordenar('prestacion')" title="Ordenar por Prestaci\xF3n M\xE9dica">
              Prestaci\xF3n M\xE9dica <span class="sort-indicator" [class.active]="columnaOrden === 'prestacion'">
                {{ columnaOrden === 'prestacion' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
            <th class="sortable-col text-nowrap" [class.col-sorted]="columnaOrden === 'motivo'"
              (click)="ordenar('motivo')" title="Ordenar por Motivo de D\xE9bito">
              Motivo de D\xE9bito <span class="sort-indicator" [class.active]="columnaOrden === 'motivo'">
                {{ columnaOrden === 'motivo' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
            <th class="sortable-col text-nowrap" [class.col-sorted]="columnaOrden === 'comentarios'"
              (click)="ordenar('comentarios')" title="Ordenar por Comentarios del Operador">
              Comentarios del Operador (Texto Libre) <span class="sort-indicator" [class.active]="columnaOrden === 'comentarios'">
                {{ columnaOrden === 'comentarios' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
            <th class="sortable-col text-right text-nowrap" [class.col-sorted]="columnaOrden === 'importe'"
              (click)="ordenar('importe')" title="Ordenar por Importe Debitado">
              Importe Debitado <span class="sort-indicator" [class.active]="columnaOrden === 'importe'">
                {{ columnaOrden === 'importe' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
            <th class="sortable-col text-center text-nowrap" [class.col-sorted]="columnaOrden === 'aceptado'"
              (click)="ordenar('aceptado')" title="Ordenar por Aceptado">
              Aceptado <span class="sort-indicator" [class.active]="columnaOrden === 'aceptado'">
                {{ columnaOrden === 'aceptado' ? (direccionOrden === 'asc' ? '\u25B2' : '\u25BC') : '\u2195' }}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let p of prestacionesFiltradas">

            <!-- Comprobante NC -->
            <td>
              <div class="doc-badge-wrapper">
                <span class="badge-nc">{{ p.tipoDoc || 'NC' }}</span>
                <strong>{{ formatearComprobante(p.letraDoc, p.ptovtaDoc, p.numeroDoc) }}</strong>
              </div>
            </td>

            <!-- Fecha de la Prestaci\xF3n -->
            <td class="text-nowrap">{{ (p.fechaPrestacion || p.fechaDoc) | date:'dd/MM/yyyy' }}</td>

            <!-- Paciente & Carnet -->
            <td>
              <div class="patient-info">
                <strong class="patient-name">{{ p.paciente || 'S/D' }}</strong>
                <span class="patient-carnet">{{ p.carnet || 'Sin Carnet' }}</span>
              </div>
            </td>

            <!-- Plan & M\xE9dico -->
            <td>
              <div class="medical-info">
                <span class="plan-badge">{{ p.plan || 'General' }}</span>
                <span class="medico-name">{{ p.medico || p.efector || 'Efector S/D' }}</span>
              </div>
            </td>

            <!-- Prestaci\xF3n -->
            <td>
              <div class="prestation-info">
                <code class="code-pill">{{ p.codigo }}</code>
                <span class="desc-text">{{ p.descripcion }}</span>
              </div>
            </td>

            <!-- Motivo de D\xE9bito -->
            <td>
              <span class="motivo-highlight">{{ p.motivoDebito }}</span>
            </td>

            <!-- Comentarios del Operador (Texto libre) -->
            <td>
              <div class="operator-comment-box"
                [class.no-comment]="!p.comentariosDebito || p.comentariosDebito.trim() === ''">
                <span class="comment-text">{{ p.comentariosDebito || 'Sin observaciones registradas' }}</span>
              </div>
            </td>

            <!-- Importe Debitado -->
            <td class="text-right font-weight-bold color-debito text-nowrap">
              {{ formatearMoneda(p.importeDebitado) }}
            </td>

            <!-- Estado D\xE9bito Aceptado -->
            <td class="text-center">
              <span class="status-badge" [class.badge-aceptado]="p.debitoAceptado === true"
                [class.badge-rechazado]="p.debitoAceptado !== true">
                {{ p.debitoAceptado === true ? 'S\xCD (P\xE9rdida)' : 'NO (Refacturable)' }}
              </span>
            </td>

          </tr>
        </tbody>
      </table>
    </div>
  </section>

</div>`, styles: ['/* src/app/features/directorio/directorio-motivo-detalle.component.css */\n.drilldown-container {\n  max-width: 1600px;\n  margin: 0 auto;\n  padding: 1.5rem 2rem 3rem 2rem;\n  color: #1e293b;\n  font-family:\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    Roboto,\n    Oxygen,\n    Ubuntu,\n    Cantarell,\n    sans-serif;\n}\n.breadcrumb-bar {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  margin-bottom: 1rem;\n}\n.btn-back {\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n  color: #2563eb;\n  font-size: 0.85rem;\n  font-weight: 600;\n  padding: 0.4rem 0.85rem;\n  border-radius: 8px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  display: inline-flex;\n  align-items: center;\n}\n.btn-back:hover {\n  background: #eff6ff;\n  border-color: #3b82f6;\n  transform: translateX(-2px);\n}\n.breadcrumb-sep {\n  color: #64748b;\n}\n.breadcrumb-current {\n  color: #64748b;\n  font-size: 0.85rem;\n  font-weight: 500;\n}\n.header-main-card {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  padding: 1.5rem;\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  flex-wrap: wrap;\n  gap: 1.5rem;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);\n  margin-bottom: 1.5rem;\n}\n.badge-row {\n  display: flex;\n  gap: 0.5rem;\n  align-items: center;\n  margin-bottom: 0.5rem;\n}\n.badge-drilldown {\n  background:\n    linear-gradient(\n      135deg,\n      #0284c7,\n      #0369a1);\n  color: #ffffff;\n  font-size: 0.72rem;\n  font-weight: 700;\n  letter-spacing: 0.05em;\n  padding: 0.2rem 0.6rem;\n  border-radius: 6px;\n  text-transform: uppercase;\n}\n.badge-readonly {\n  background: #f1f5f9;\n  color: #475569;\n  border: 1px solid #cbd5e1;\n  font-size: 0.72rem;\n  font-weight: 600;\n  padding: 0.2rem 0.6rem;\n  border-radius: 6px;\n}\n.motivo-title {\n  font-size: 1.6rem;\n  font-weight: 800;\n  color: #0f172a;\n  margin: 0 0 0.5rem 0;\n  letter-spacing: -0.02em;\n}\n.context-filters {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.6rem;\n}\n.filter-pill {\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  padding: 0.25rem 0.65rem;\n  border-radius: 6px;\n  font-size: 0.8rem;\n  color: #475569;\n}\n.filter-pill strong {\n  color: #0f172a;\n}\n.header-stats {\n  display: flex;\n  gap: 1rem;\n}\n.stat-box {\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  border-radius: 10px;\n  padding: 0.85rem 1.25rem;\n  display: flex;\n  flex-direction: column;\n  min-width: 170px;\n}\n.stat-label {\n  font-size: 0.72rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  color: #64748b;\n  margin-bottom: 0.25rem;\n}\n.stat-value {\n  font-size: 1.4rem;\n  font-weight: 800;\n  color: #0f172a;\n}\n.text-danger {\n  color: #dc2626;\n}\n.filters-card {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  padding: 1.25rem 1.5rem;\n  margin-bottom: 1.5rem;\n  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.03);\n  display: flex;\n  flex-direction: column;\n  gap: 1.1rem;\n}\n.filters-top-row {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 1rem;\n}\n.search-input-wrapper {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  flex: 1;\n  min-width: 280px;\n}\n.search-icon {\n  font-size: 1rem;\n  color: #64748b;\n}\n.form-control-search {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  background-color: #f8fafc;\n  color: #0f172a;\n  padding: 0.55rem 0.85rem;\n  border-radius: 8px;\n  font-size: 0.88rem;\n  outline: none;\n  transition: all 0.2s ease;\n}\n.form-control-search:focus {\n  border-color: #3b82f6;\n  background-color: #ffffff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.results-info {\n  display: flex;\n  align-items: center;\n  gap: 0.75rem;\n  flex-wrap: wrap;\n}\n.results-count {\n  font-size: 0.84rem;\n  color: #475569;\n}\n.results-count strong {\n  color: #0f172a;\n}\n.filtered-amount-pill {\n  background: #ecfdf5;\n  color: #047857;\n  border: 1px solid #a7f3d0;\n  font-size: 0.8rem;\n  padding: 0.25rem 0.65rem;\n  border-radius: 9999px;\n  font-weight: 500;\n  display: inline-flex;\n  align-items: center;\n  gap: 0.3rem;\n}\n.filtered-amount-pill strong {\n  font-weight: 700;\n}\n.btn-clear-filters {\n  background: #fef2f2;\n  border: 1px solid #fecaca;\n  color: #b91c1c;\n  font-size: 0.78rem;\n  font-weight: 600;\n  padding: 0.3rem 0.7rem;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  display: inline-flex;\n  align-items: center;\n}\n.btn-clear-filters:hover {\n  background: #fee2e2;\n  border-color: #fca5a5;\n  color: #991b1b;\n}\n.filters-dropdowns-row {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));\n  gap: 0.85rem;\n  padding-top: 0.85rem;\n  border-top: 1px dashed #e2e8f0;\n}\n.filter-item {\n  display: flex;\n  flex-direction: column;\n  gap: 0.35rem;\n  min-width: 0;\n}\n.filter-item-wide {\n  grid-column: span 2;\n}\n@media (max-width: 992px) {\n  .filter-item-wide {\n    grid-column: span 1;\n  }\n}\n.filter-item label {\n  font-size: 0.72rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.04em;\n  color: #64748b;\n}\n.form-control-select {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  background-color: #f8fafc;\n  color: #1e293b;\n  padding: 0.5rem 0.65rem;\n  border-radius: 8px;\n  font-size: 0.82rem;\n  outline: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.form-control-select:hover {\n  border-color: #94a3b8;\n  background-color: #ffffff;\n}\n.form-control-select:focus {\n  border-color: #3b82f6;\n  background-color: #ffffff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.filter-item-dates {\n  min-width: 210px;\n}\n.custom-dates-group {\n  display: flex;\n  align-items: center;\n  gap: 0.4rem;\n}\n.form-control-date {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  background-color: #f8fafc;\n  color: #1e293b;\n  padding: 0.5rem 0.65rem;\n  border-radius: 8px;\n  font-size: 0.82rem;\n  outline: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n  font-family: inherit;\n  box-sizing: border-box;\n}\n.form-control-date:hover {\n  border-color: #94a3b8;\n  background-color: #ffffff;\n}\n.form-control-date:focus {\n  border-color: #3b82f6;\n  background-color: #ffffff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.input-money-wrapper {\n  position: relative;\n  display: flex;\n  align-items: center;\n  width: 100%;\n}\n.currency-prefix {\n  position: absolute;\n  left: 0.65rem;\n  font-size: 0.82rem;\n  font-weight: 700;\n  color: #64748b;\n  pointer-events: none;\n}\n.form-control-money {\n  width: 100%;\n  border: 1px solid #cbd5e1;\n  background-color: #f8fafc;\n  color: #1e293b;\n  padding: 0.5rem 0.65rem 0.5rem 1.4rem;\n  border-radius: 8px;\n  font-size: 0.82rem;\n  outline: none;\n  transition: all 0.2s ease;\n  font-family: inherit;\n  box-sizing: border-box;\n}\n.form-control-money:hover {\n  border-color: #94a3b8;\n  background-color: #ffffff;\n}\n.form-control-money:focus {\n  border-color: #3b82f6;\n  background-color: #ffffff;\n  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);\n}\n.form-control-money::-webkit-outer-spin-button,\n.form-control-money::-webkit-inner-spin-button {\n  -webkit-appearance: none;\n  margin: 0;\n}\n.form-control-money {\n  -moz-appearance: textfield;\n}\n.dates-sep {\n  color: #64748b;\n  font-size: 0.8rem;\n  font-weight: 600;\n}\n.table-card {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  padding: 1.25rem;\n  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);\n}\n.table-responsive {\n  overflow-x: auto;\n}\n.table-drilldown {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.85rem;\n}\n.table-drilldown th {\n  background: #f8fafc;\n  color: #475569;\n  font-size: 0.72rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.04em;\n  padding: 0.75rem 0.85rem;\n  border-bottom: 2px solid #e2e8f0;\n  text-align: left;\n  vertical-align: middle;\n  line-height: 1.2;\n}\n.sortable-col {\n  cursor: pointer;\n  -webkit-user-select: none;\n  user-select: none;\n  transition: all 0.2s ease;\n  white-space: nowrap;\n}\n.sortable-col:hover {\n  background-color: #f1f5f9 !important;\n  color: #0f172a;\n}\n.sortable-col.col-sorted {\n  background-color: #eff6ff !important;\n  color: #1d4ed8;\n}\n.sort-indicator {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 0.72rem;\n  margin-left: 0.35rem;\n  color: #64748b;\n  line-height: 1;\n  vertical-align: middle;\n  transform: translateY(-2px);\n  transition: all 0.15s ease;\n}\n.sort-indicator.active {\n  color: #2563eb;\n  font-weight: 800;\n  font-size: 0.74rem;\n}\n.table-drilldown td {\n  padding: 0.85rem 0.85rem;\n  border-bottom: 1px solid #f1f5f9;\n  vertical-align: top;\n}\n.table-drilldown tbody tr:hover {\n  background-color: #f8fafc;\n}\n.doc-badge-wrapper {\n  display: flex;\n  align-items: center;\n  gap: 0.4rem;\n}\n.badge-nc {\n  background: #fee2e2;\n  color: #b91c1c;\n  font-size: 0.7rem;\n  font-weight: 700;\n  padding: 0.15rem 0.4rem;\n  border-radius: 4px;\n}\n.patient-info {\n  display: flex;\n  flex-direction: column;\n}\n.patient-name {\n  color: #0f172a;\n  font-size: 0.88rem;\n}\n.patient-carnet {\n  color: #64748b;\n  font-size: 0.78rem;\n  font-family: monospace;\n}\n.medical-info {\n  display: flex;\n  flex-direction: column;\n  gap: 0.2rem;\n}\n.plan-badge {\n  background: #e0f2fe;\n  color: #0369a1;\n  font-size: 0.7rem;\n  font-weight: 700;\n  padding: 0.1rem 0.4rem;\n  border-radius: 4px;\n  width: fit-content;\n}\n.medico-name {\n  color: #475569;\n  font-size: 0.78rem;\n}\n.prestation-info {\n  display: flex;\n  flex-direction: column;\n  gap: 0.2rem;\n}\n.code-pill {\n  background: #f1f5f9;\n  color: #0f172a;\n  padding: 0.15rem 0.4rem;\n  border-radius: 4px;\n  font-weight: 700;\n  width: fit-content;\n  font-size: 0.78rem;\n}\n.desc-text {\n  color: #334155;\n  font-size: 0.8rem;\n}\n.motivo-highlight {\n  font-weight: 600;\n  color: #1e293b;\n  background: #fef3c7;\n  padding: 0.2rem 0.5rem;\n  border-radius: 4px;\n  font-size: 0.8rem;\n}\n.operator-comment-box {\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  border-left: 3px solid #3b82f6;\n  border-radius: 6px;\n  padding: 0.4rem 0.6rem;\n  font-size: 0.82rem;\n  color: #334155;\n  display: flex;\n  align-items: flex-start;\n  gap: 0.35rem;\n  max-width: 320px;\n}\n.operator-comment-box.no-comment {\n  border-left-color: #cbd5e1;\n  color: #64748b;\n  font-style: italic;\n}\n.comment-icon {\n  font-size: 0.8rem;\n}\n.comment-text {\n  line-height: 1.35;\n  word-break: break-word;\n}\n.color-debito {\n  color: #dc2626;\n  font-size: 0.95rem;\n}\n.status-badge {\n  font-size: 0.72rem;\n  font-weight: 700;\n  padding: 0.2rem 0.55rem;\n  border-radius: 9999px;\n  display: inline-block;\n}\n.badge-aceptado {\n  background: #fee2e2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n.badge-rechazado {\n  background: #f3e8ff;\n  color: #6b21a8;\n  border: 1px solid #e9d5ff;\n}\n.badge-pendiente {\n  background: #f1f5f9;\n  color: #475569;\n  border: 1px solid #cbd5e1;\n}\n.text-right {\n  text-align: right;\n}\n.text-center {\n  text-align: center;\n}\n.text-nowrap {\n  white-space: nowrap;\n}\n.font-weight-bold {\n  font-weight: 700;\n}\n.loading-state,\n.empty-state {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 3rem 1rem;\n  color: #64748b;\n  text-align: center;\n}\n.spinner {\n  width: 32px;\n  height: 32px;\n  border: 3px solid #e2e8f0;\n  border-top-color: #3b82f6;\n  border-radius: 50%;\n  animation: spin 0.8s linear infinite;\n  margin-bottom: 0.75rem;\n}\n@keyframes spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n.empty-icon {\n  font-size: 2.2rem;\n  margin-bottom: 0.5rem;\n}\n.btn-export-excel {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 7px;\n  height: 36px;\n  padding: 0 14px;\n  background-color: #107c41;\n  color: #ffffff;\n  border: 1px solid #0e6b38;\n  border-radius: 6px;\n  font-size: 0.82rem;\n  font-weight: 600;\n  cursor: pointer;\n  white-space: nowrap;\n  box-shadow: 0 1px 2px rgba(16, 124, 65, 0.22);\n  transition:\n    background-color 0.15s ease,\n    border-color 0.15s ease,\n    transform 0.1s ease,\n    box-shadow 0.15s ease;\n}\n.btn-export-excel:hover:not(:disabled) {\n  background-color: #0c5e31;\n  border-color: #094a26;\n  box-shadow: 0 2px 6px rgba(16, 124, 65, 0.3);\n}\n.btn-export-excel:active:not(:disabled) {\n  transform: translateY(1px);\n}\n.btn-export-excel:disabled {\n  background-color: #94a3b8;\n  border-color: #94a3b8;\n  color: #f8fafc;\n  cursor: not-allowed;\n  opacity: 0.65;\n  box-shadow: none;\n}\n.btn-export-excel svg {\n  width: 15px;\n  height: 15px;\n  flex-shrink: 0;\n}\n@media (max-width: 768px) {\n  .drilldown-container {\n    padding: 1rem;\n  }\n  .header-main-card {\n    flex-direction: column;\n  }\n  .header-stats {\n    width: 100%;\n    flex-direction: column;\n  }\n}\n:host-context([data-theme="dark"]) .drilldown-container {\n  background-color: #0b0f19;\n  color: #f8fafc;\n}\n:host-context([data-theme="dark"]) .header-main-card {\n  background: #1e293b;\n  border-color: #334155;\n  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);\n}\n:host-context([data-theme="dark"]) .motivo-title {\n  color: #f8fafc;\n}\n:host-context([data-theme="dark"]) .motivo-meta {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .filter-pill {\n  background: rgba(51, 65, 85, 0.35);\n  border-color: #334155;\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .filter-pill strong {\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .stat-box {\n  background: #0f172a;\n  border-color: #334155;\n}\n:host-context([data-theme="dark"]) .stat-label {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .stat-value {\n  color: #f8fafc;\n}\n:host-context([data-theme="dark"]) .stat-value.text-danger {\n  color: #f87171 !important;\n}\n:host-context([data-theme="dark"]) .filters-card {\n  background: #1e293b;\n  border-color: #334155;\n  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);\n}\n:host-context([data-theme="dark"]) .filters-dropdowns-row {\n  border-top-color: #334155;\n}\n:host-context([data-theme="dark"]) .search-icon {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .form-control-search {\n  background-color: #0f172a;\n  border-color: #334155;\n  color: #f8fafc;\n}\n:host-context([data-theme="dark"]) .form-control-search::placeholder {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .form-control-search:focus {\n  background-color: #0f172a;\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);\n}\n:host-context([data-theme="dark"]) .results-count {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .results-count strong {\n  color: #f8fafc;\n}\n:host-context([data-theme="dark"]) .filtered-amount-pill {\n  background: rgba(6, 78, 59, 0.35);\n  border-color: rgba(16, 185, 129, 0.3);\n  color: #6ee7b7;\n}\n:host-context([data-theme="dark"]) .btn-clear-filters {\n  background: rgba(127, 29, 29, 0.25);\n  border-color: rgba(239, 68, 68, 0.3);\n  color: #fca5a5;\n}\n:host-context([data-theme="dark"]) .btn-clear-filters:hover {\n  background: rgba(127, 29, 29, 0.45);\n  border-color: #ef4444;\n  color: #fee2e2;\n}\n:host-context([data-theme="dark"]) .filter-item label {\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .form-control-select,\n:host-context([data-theme="dark"]) .form-control-date,\n:host-context([data-theme="dark"]) .form-control-money {\n  background-color: #0f172a;\n  border-color: #334155;\n  color: #f8fafc;\n  color-scheme: dark;\n}\n:host-context([data-theme="dark"]) .form-control-select:hover,\n:host-context([data-theme="dark"]) .form-control-date:hover,\n:host-context([data-theme="dark"]) .form-control-money:hover {\n  border-color: #475569;\n  background-color: #111827;\n}\n:host-context([data-theme="dark"]) .form-control-select:focus,\n:host-context([data-theme="dark"]) .form-control-date:focus,\n:host-context([data-theme="dark"]) .form-control-money:focus {\n  background-color: #0f172a;\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);\n}\n:host-context([data-theme="dark"]) .form-control-select option {\n  background-color: #0f172a;\n  color: #f8fafc;\n}\n:host-context([data-theme="dark"]) .form-control-money::placeholder {\n  color: #64748b;\n}\n:host-context([data-theme="dark"]) .currency-prefix {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .table-card {\n  background: #1e293b;\n  border-color: #334155;\n  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);\n}\n:host-context([data-theme="dark"]) .table-drilldown {\n  background: #1e293b;\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .table-drilldown th {\n  background-color: #1e293b !important;\n  color: #cbd5e1 !important;\n  border-bottom: 2px solid #334155 !important;\n}\n:host-context([data-theme="dark"]) .table-drilldown td {\n  background-color: #1e293b;\n  color: #cbd5e1;\n  border-bottom: 1px solid #334155;\n}\n:host-context([data-theme="dark"]) .table-drilldown tbody tr:hover td {\n  background-color: #273549 !important;\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .sortable-col:hover {\n  background-color: #273549 !important;\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .sortable-col.col-sorted {\n  background-color: #1e3a5f !important;\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .sort-indicator {\n  color: #64748b;\n}\n:host-context([data-theme="dark"]) .sort-indicator.active {\n  color: #38bdf8;\n}\n:host-context([data-theme="dark"]) .patient-name {\n  color: #f8fafc;\n  font-weight: 600;\n}\n:host-context([data-theme="dark"]) .patient-carnet {\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .medico-name {\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .desc-text {\n  color: #cbd5e1;\n}\n:host-context([data-theme="dark"]) .color-debito {\n  color: #f87171 !important;\n  font-weight: 700;\n}\n:host-context([data-theme="dark"]) .doc-badge-wrapper strong {\n  color: #f8fafc;\n}\n:host-context([data-theme="dark"]) .code-pill {\n  background: #334155;\n  color: #f8fafc;\n  border: 1px solid #475569;\n}\n:host-context([data-theme="dark"]) .plan-badge {\n  background: #334155;\n  color: #f8fafc;\n  border: 1px solid #475569;\n}\n:host-context([data-theme="dark"]) .badge-nc {\n  background: rgba(127, 29, 29, 0.4);\n  color: #fca5a5;\n  border: 1px solid rgba(239, 68, 68, 0.3);\n}\n:host-context([data-theme="dark"]) .motivo-highlight {\n  background: rgba(113, 63, 18, 0.4);\n  color: #facc15;\n  border: 1px solid rgba(234, 179, 8, 0.25);\n}\n:host-context([data-theme="dark"]) .badge-aceptado {\n  background: rgba(127, 29, 29, 0.35);\n  color: #fca5a5;\n  border: 1px solid rgba(239, 68, 68, 0.3);\n}\n:host-context([data-theme="dark"]) .badge-rechazado {\n  background: rgba(88, 28, 135, 0.35);\n  color: #d8b4fe;\n  border: 1px solid rgba(168, 85, 247, 0.3);\n}\n:host-context([data-theme="dark"]) .badge-pendiente {\n  background: #334155;\n  color: #cbd5e1;\n  border: 1px solid #475569;\n}\n:host-context([data-theme="dark"]) .operator-comment-box {\n  background: #0f172a;\n  border: 1px solid #334155;\n  border-left: 3px solid #38bdf8;\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .operator-comment-box.no-comment {\n  border-left-color: #475569;\n  color: #64748b;\n}\n:host-context([data-theme="dark"]) .comment-text {\n  color: #e2e8f0;\n}\n:host-context([data-theme="dark"]) .operator-comment-box.no-comment .comment-text {\n  color: #64748b;\n}\n:host-context([data-theme="dark"]) .btn-back {\n  background: #0f172a !important;\n  border: 1px solid #64748b !important;\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .btn-back:hover {\n  background: #334155 !important;\n  border-color: #38bdf8 !important;\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .breadcrumb-sep,\n:host-context([data-theme="dark"]) .breadcrumb-current {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .badge-readonly {\n  background: #334155;\n  color: #cbd5e1;\n  border-color: #475569;\n}\n:host-context([data-theme="dark"]) .btn-export-excel {\n  background:\n    linear-gradient(\n      135deg,\n      #059669 0%,\n      #047857 100%) !important;\n  border-color: #10b981 !important;\n  color: #ffffff !important;\n}\n:host-context([data-theme="dark"]) .btn-export-excel:hover:not(:disabled) {\n  background:\n    linear-gradient(\n      135deg,\n      #047857 0%,\n      #065f46 100%) !important;\n  box-shadow: 0 4px 12px rgba(5, 150, 105, 0.4);\n}\n:host-context([data-theme="dark"]) .loading-state,\n:host-context([data-theme="dark"]) .empty-state {\n  color: #94a3b8;\n}\n:host-context([data-theme="dark"]) .spinner {\n  border-color: #334155;\n  border-top-color: #38bdf8;\n}\n:host-context([data-theme="dark"]) .pagination-info,\n:host-context([data-theme="dark"]) .page-indicator {\n  color: #cbd5e1 !important;\n}\n:host-context([data-theme="dark"]) .btn-page {\n  background: #0f172a !important;\n  border: 1px solid #64748b !important;\n  color: #f8fafc !important;\n}\n:host-context([data-theme="dark"]) .btn-page:hover:not(:disabled) {\n  background: #334155 !important;\n  border-color: #38bdf8 !important;\n  color: #38bdf8 !important;\n}\n:host-context([data-theme="dark"]) .btn-page:disabled {\n  opacity: 0.4 !important;\n  border-color: #334155 !important;\n  color: #64748b !important;\n}\n/*# sourceMappingURL=directorio-motivo-detalle.component.css.map */\n'] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(DirectorioMotivoDetalleComponent, { className: "DirectorioMotivoDetalleComponent", filePath: "src/app/features/directorio/directorio-motivo-detalle.component.ts", lineNumber: 35 });
})();
export {
  DirectorioMotivoDetalleComponent
};
//# sourceMappingURL=chunk-CUV3JYUG.js.map
