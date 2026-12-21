import {
  HttpClient,
  HttpParams,
  Injectable,
  environment,
  inject,
  setClassMetadata,
  ɵɵdefineInjectable
} from "./chunk-CJT2CWFS.js";

// src/app/core/services/directorio.service.ts
var DirectorioService = class _DirectorioService {
  http = inject(HttpClient);
  apiUrl = `${environment.apiUrl}/api/directorio`;
  apiGraficosUrl = `${environment.apiUrl}/api/graficos`;
  /**
   * GET /api/graficos/balance
   * Retorna la lista de financiadores con su desglose contable y saldo pendiente.
   */
  getBalanceFinanciero(codigoCobertura, tipoDoc, fechaDesde, fechaHasta) {
    let params = new HttpParams();
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    return this.http.get(`${this.apiGraficosUrl}/balance`, { params });
  }
  /**
   * GET /api/graficos/cartera-donut
   * Retorna la distribución de cartera por financiador (solo saldos positivos) para el Donut.
   */
  getCarteraDonut(codigoCobertura, tipoDoc, fechaDesde, fechaHasta) {
    let params = new HttpParams();
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    return this.http.get(`${this.apiGraficosUrl}/cartera-donut`, { params });
  }
  obtenerCoberturas(fechaDesde, fechaHasta, criterioFecha) {
    let params = new HttpParams();
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiUrl}/coberturas`, { params });
  }
  obtenerTiposDocumento() {
    return this.http.get(`${this.apiUrl}/tipos-documento`);
  }
  obtenerFechaMinimaFiltro() {
    return this.http.get(`${this.apiUrl}/fecha-minima-filtro`);
  }
  obtenerTotales(codigoCobertura, tipoDoc, fechaDesde, fechaHasta) {
    let params = new HttpParams();
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    return this.http.get(`${this.apiUrl}/totales`, { params });
  }
  obtenerGrupos(codigoCobertura, tipoDoc, fechaDesde, fechaHasta, page = 0, size = 50) {
    let params = new HttpParams().set("page", page.toString()).set("size", size.toString());
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    return this.http.get(`${this.apiUrl}/grupos`, { params });
  }
  obtenerMotivos(codigoCobertura, tipoDoc, fechaDesde, fechaHasta, page = 0, size = 1e3, criterioFecha) {
    let params = new HttpParams().set("page", page.toString()).set("size", size.toString());
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiUrl}/motivos`, { params });
  }
  obtenerMotivoDetalle(motivo, codigoCobertura, tipoDoc, fechaDesde, fechaHasta, page = 0, size = 1e3, criterioFecha) {
    let params = new HttpParams().set("motivo", motivo).set("page", page.toString()).set("size", size.toString());
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiUrl}/motivo-detalle`, { params });
  }
  // ---------------------------------------------------------------------------
  // Gráficos financieros (/api/graficos)
  // ---------------------------------------------------------------------------
  /**
   * GET /api/graficos/distribucion
   * Retorna un único dataset con el saldo pendiente por financiador/cobertura.
   * Pensado para un gráfico de dona (doughnut).
   */
  getDistribucionCartera(codigoCobertura, tipoDoc, fechaDesde, fechaHasta) {
    let params = new HttpParams();
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    return this.http.get(`${this.apiGraficosUrl}/distribucion`, { params });
  }
  /**
   * GET /api/graficos/evolucion
   * Retorna 3 datasets (Facturación, Débitos, Cobranzas) con un punto por mes.
   * Pensado para un gráfico de líneas.
   */
  getEvolucionMensual(codigoCobertura, tipoDoc, fechaDesde, fechaHasta) {
    let params = new HttpParams();
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    return this.http.get(`${this.apiGraficosUrl}/evolucion`, { params });
  }
  /**
   * GET /api/graficos/aging
   * Retorna un único dataset con saldo pendiente agrupado por rango de antigüedad.
   * Pensado para un gráfico de barras horizontales (aging / mora).
   */
  getAgingFinanciero() {
    return this.http.get(`${this.apiGraficosUrl}/aging`);
  }
  /**
   * GET /api/graficos/tiempos-cobranza
   * Retorna KPIs de DSO global, cobro real promedio, saldo total en mora y desglose por rangos de antigüedad.
   */
  getTiemposCobranza(codigoCobertura, tipoDoc, fechaDesde, fechaHasta) {
    let params = new HttpParams();
    if (codigoCobertura && codigoCobertura !== "TODAS") {
      params = params.set("codigoCobertura", codigoCobertura);
    }
    if (tipoDoc && tipoDoc !== "TODOS") {
      params = params.set("tipoDoc", tipoDoc);
    }
    if (fechaDesde) {
      params = params.set("fechaDesde", fechaDesde);
    }
    if (fechaHasta) {
      params = params.set("fechaHasta", fechaHasta);
    }
    return this.http.get(`${this.apiGraficosUrl}/tiempos-cobranza`, { params });
  }
  /**
   * GET /api/graficos/motivos
   * Retorna 2 datasets ("Refacturado" y "Pérdida") con top 10 de glosas.
   * Pensado para un gráfico de barras apiladas (Pareto de motivos de débito).
   */
  getParetoMotivos(codigoCobertura, tipoDoc, fechaDesde, fechaHasta, criterioFecha) {
    let params = new HttpParams();
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiGraficosUrl}/motivos`, { params });
  }
  /**
   * GET /api/graficos/cuenta-corriente
   * Retorna el árbol a 3 niveles (Financiador -> Período -> Comprobante)
   * para la tabla de Cuenta Corriente.
   * @param criterioFecha 'periodo' (por defecto) filtra por campo periodo de la FC Madre;
   *                      'fecha' filtra por fecha de emisión de la FC Madre.
   */
  getCuentaCorrienteTresNiveles(financiador, periodo, fechaDesde, fechaHasta, criterioFecha = "periodo") {
    let params = new HttpParams();
    if (financiador && financiador !== "TODAS")
      params = params.set("financiador", financiador);
    if (periodo)
      params = params.set("periodo", periodo);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiGraficosUrl}/cuenta-corriente`, { params });
  }
  /**
   * GET /api/graficos/recibos-no-imputados
   * Retorna los recibos que no han sido imputados aún (asociadogrupo vacío).
   */
  getRecibosNoImputados(financiador, fechaDesde, fechaHasta) {
    let params = new HttpParams();
    if (financiador && financiador !== "TODAS")
      params = params.set("financiador", financiador);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    return this.http.get(`${this.apiGraficosUrl}/recibos-no-imputados`, { params });
  }
  /**
   * GET /api/graficos/matriz-recaudacion
   * Retorna la Matriz Anual de Recaudación (cruce de financiadores vs 12 meses).
   * @param anio año a consultar (opcional)
   */
  getMatrizRecaudacion(anio, financiador) {
    let params = new HttpParams();
    if (anio)
      params = params.set("anio", anio.toString());
    if (financiador && financiador !== "TODAS")
      params = params.set("financiador", financiador);
    return this.http.get(`${this.apiGraficosUrl}/matriz-recaudacion`, { params });
  }
  /**
   * GET /api/graficos/trazabilidad
   * Retorna el árbol encadenado de expedientes/prestaciones con su historial de eventos.
   * @param financiador filtro opcional por financiador o código
   * @param medico      filtro opcional por profesional / médico
   * @param periodo     filtro opcional por período YYYY-MM
   */
  getTrazabilidad(financiador, medico, periodo, fechaDesde, fechaHasta, ptovta, letra, numero) {
    let params = new HttpParams();
    if (financiador)
      params = params.set("financiador", financiador);
    if (medico)
      params = params.set("medico", medico);
    if (periodo)
      params = params.set("periodo", periodo);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (ptovta !== void 0 && ptovta !== null && String(ptovta).trim() !== "" && String(ptovta).toUpperCase() !== "TODOS") {
      params = params.set("ptovta", String(ptovta).trim());
    }
    if (letra && letra.trim() !== "" && letra.trim().toUpperCase() !== "TODAS") {
      params = params.set("letra", letra.trim().toUpperCase());
    }
    if (numero !== void 0 && numero !== null && String(numero).trim() !== "") {
      params = params.set("numero", String(numero).trim());
    }
    return this.http.get(`${this.apiGraficosUrl}/trazabilidad`, { params });
  }
  /**
   * GET /api/graficos/bucles
   * Retorna los bucles de insistencia (expedientes con 2 o más refacturaciones ND tras débitos NC).
   * @param financiador filtro opcional por financiador o código
   * @param medico      filtro opcional por profesional / médico
   * @param periodo     filtro opcional por período YYYY-MM
   * @param fechaDesde  filtro opcional por fecha límite inferior (YYYY-MM-DD)
   * @param fechaHasta  filtro opcional por fecha límite superior (YYYY-MM-DD)
   */
  getBuclesInsistencia(financiador, medico, periodo, fechaDesde, fechaHasta) {
    let params = new HttpParams();
    if (financiador)
      params = params.set("financiador", financiador);
    if (medico)
      params = params.set("medico", medico);
    if (periodo)
      params = params.set("periodo", periodo);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    return this.http.get(`${this.apiGraficosUrl}/bucles`, { params });
  }
  /**
   * GET /api/graficos/desempeno
   * Retorna el reporte unificado de desempeño operativo a 3 niveles
   * (analistas, médicos y operadores) procesando la trazabilidad una sola vez.
   * @param periodo filtro opcional por período YYYY-MM
   * @param fechaDesde fecha límite inferior opcional (YYYY-MM-DD)
   * @param fechaHasta fecha límite superior opcional (YYYY-MM-DD)
   */
  getDesempenoGlobal(periodo, fechaDesde, fechaHasta, criterioFecha) {
    let params = new HttpParams();
    if (periodo && periodo !== "TODOS")
      params = params.set("periodo", periodo);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiGraficosUrl}/desempeno`, { params });
  }
  /**
   * GET /api/graficos/desempeno/analistas
   * Retorna únicamente las métricas de desempeño por Analistas de Débito
   * de forma directa y optimizada.
   */
  getDesempenoAnalistas(periodo, fechaDesde, fechaHasta, criterioFecha) {
    let params = new HttpParams();
    if (periodo && periodo !== "TODOS")
      params = params.set("periodo", periodo);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiGraficosUrl}/desempeno/analistas`, { params });
  }
  /**
   * GET /api/graficos/desempeno/operadores
   * Retorna únicamente las métricas de desempeño por Usuarios de Carga / Operadores
   * de forma directa y optimizada.
   */
  getDesempenoOperadores(periodo, fechaDesde, fechaHasta, criterioFecha, tipoRegistro = "Ambulatorios") {
    let params = new HttpParams();
    if (periodo && periodo !== "TODOS")
      params = params.set("periodo", periodo);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    if (tipoRegistro)
      params = params.set("tipoRegistro", tipoRegistro);
    return this.http.get(`${this.apiGraficosUrl}/desempeno/operadores`, { params });
  }
  /**
   * GET /api/graficos/desempeno/medicos
   * Retorna únicamente las métricas de desempeño por Prestadores / Médicos
   * de forma directa y optimizada.
   */
  getDesempenoMedicos(periodo, fechaDesde, fechaHasta, criterioFecha) {
    let params = new HttpParams();
    if (periodo && periodo !== "TODOS")
      params = params.set("periodo", periodo);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiGraficosUrl}/desempeno/medicos`, { params });
  }
  getPrestacionesFacturadas(codigoCobertura, tipoDoc, fechaDesde, fechaHasta, criterioFecha, tipoRegistro, medico, prestacion, page = 0, size = 50, sortBy, sortDir) {
    let params = new HttpParams().set("page", page.toString()).set("size", size.toString());
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (tipoDoc && tipoDoc !== "TODOS")
      params = params.set("tipoDoc", tipoDoc);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    if (tipoRegistro && tipoRegistro !== "TODOS")
      params = params.set("tipoRegistro", tipoRegistro);
    if (medico && medico.trim())
      params = params.set("medico", medico.trim());
    if (prestacion && prestacion.trim())
      params = params.set("prestacion", prestacion.trim());
    if (sortBy && sortBy.trim())
      params = params.set("sortBy", sortBy.trim());
    if (sortDir && sortDir.trim())
      params = params.set("sortDir", sortDir.trim());
    return this.http.get(`${this.apiUrl}/prestaciones`, { params });
  }
  getSugerenciasMedicos(q, codigoCobertura, fechaDesde, fechaHasta, criterioFecha) {
    let params = new HttpParams().set("q", q);
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiUrl}/prestaciones/sugerencias-medicos`, { params });
  }
  getSugerenciasPrestaciones(q, codigoCobertura, fechaDesde, fechaHasta, criterioFecha) {
    let params = new HttpParams().set("q", q);
    if (codigoCobertura && codigoCobertura !== "TODAS")
      params = params.set("codigoCobertura", codigoCobertura);
    if (fechaDesde)
      params = params.set("fechaDesde", fechaDesde);
    if (fechaHasta)
      params = params.set("fechaHasta", fechaHasta);
    if (criterioFecha)
      params = params.set("criterioFecha", criterioFecha);
    return this.http.get(`${this.apiUrl}/prestaciones/sugerencias-prestaciones`, { params });
  }
  static \u0275fac = function DirectorioService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _DirectorioService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _DirectorioService, factory: _DirectorioService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(DirectorioService, [{
    type: Injectable,
    args: [{
      providedIn: "root"
    }]
  }], null, null);
})();

export {
  DirectorioService
};
//# sourceMappingURL=chunk-NWYG2PAC.js.map
