import {
  AuthService
} from "./chunk-VYKFHHN7.js";
import {
  BehaviorSubject,
  HttpClient,
  Injectable,
  Subject,
  __spreadProps,
  __spreadValues,
  environment,
  inject,
  interval,
  setClassMetadata,
  ɵɵdefineInjectable
} from "./chunk-CJT2CWFS.js";

// src/app/core/services/notificacion.service.ts
var NotificacionService = class _NotificacionService {
  http = inject(HttpClient);
  authService = inject(AuthService);
  apiUrl = `${environment.apiUrl}/api/notificaciones`;
  notificacionesSubject = new BehaviorSubject([]);
  notificaciones$ = this.notificacionesSubject.asObservable();
  noLeidasCountSubject = new BehaviorSubject(0);
  noLeidasCount$ = this.noLeidasCountSubject.asObservable();
  // Emite cuando se selecciona una notificación para que la vista de Auditoría abra ese comprobante o muestre el modal de reporte
  notificacionSeleccionadaSubject = new Subject();
  notificacionSeleccionada$ = this.notificacionSeleccionadaSubject.asObservable();
  pollingSub;
  constructor() {
    this.iniciarPolling();
    this.authService.autenticado$.subscribe((isAuth) => {
      if (isAuth && this.tieneAccesoNotificaciones()) {
        this.cargarNotificaciones();
      } else if (!isAuth) {
        this.notificacionesSubject.next([]);
        this.noLeidasCountSubject.next(0);
      }
    });
    this.authService.rolActual$?.subscribe(() => {
      if (this.tieneAccesoNotificaciones()) {
        this.cargarNotificaciones();
      }
    });
  }
  tieneAccesoNotificaciones() {
    return !!this.authService.isLoggedIn() && ((this.authService.esAdminReal ? this.authService.esAdminReal() : false) || (this.authService.isAdmin ? this.authService.isAdmin() : false) || (this.authService.hasRole ? this.authService.hasRole("OPERADOR_CONTADURIA") : false) || (this.authService.obtenerRol ? this.authService.obtenerRol() === "OPERADOR_CONTADURIA" : false) || (this.authService.obtenerRolReal ? this.authService.obtenerRolReal() === "OPERADOR_CONTADURIA" : false) || (this.authService.hasRole ? this.authService.hasRole("OPERADOR") : false) || (this.authService.obtenerRol ? this.authService.obtenerRol() === "OPERADOR" : false) || (this.authService.obtenerRolReal ? this.authService.obtenerRolReal() === "OPERADOR" : false));
  }
  iniciarPolling() {
    if (this.tieneAccesoNotificaciones()) {
      this.cargarNotificaciones();
    }
    if (!this.pollingSub) {
      this.pollingSub = interval(25e3).subscribe(() => {
        if (this.tieneAccesoNotificaciones()) {
          this.cargarNotificaciones();
        }
      });
    }
  }
  cargarNotificaciones() {
    if (!this.authService.isLoggedIn())
      return;
    const rol = this.authService.obtenerRol ? this.authService.obtenerRol() : "";
    const usuario = this.authService.obtenerUsuario ? this.authService.obtenerUsuario() : "";
    const params = {};
    if (rol && rol !== "ADMIN")
      params["rol"] = rol;
    if (usuario)
      params["usuario"] = usuario;
    const options = Object.keys(params).length > 0 ? { params } : {};
    this.http.get(`${this.apiUrl}/recientes`, options).subscribe({
      next: (data) => {
        const procesadas = (data || []).map((n) => __spreadProps(__spreadValues({}, n), {
          leida: n.leida === true
        }));
        const ordenadas = this.ordenarNotificaciones(procesadas);
        this.notificacionesSubject.next(ordenadas);
        const countNoLeidas = ordenadas.filter((n) => !n.leida).length;
        this.noLeidasCountSubject.next(countNoLeidas);
      },
      error: () => {
      }
    });
  }
  ordenarNotificaciones(lista) {
    return [...lista].sort((a, b) => {
      const aLeida = a.leida === true ? 1 : 0;
      const bLeida = b.leida === true ? 1 : 0;
      if (aLeida !== bLeida) {
        return aLeida - bLeida;
      }
      const timeA = this.obtenerTimestamp(a.fechaHora);
      const timeB = this.obtenerTimestamp(b.fechaHora);
      if (timeA !== timeB) {
        return aLeida === 0 ? timeB - timeA : timeA - timeB;
      }
      return aLeida === 0 ? (b.id ?? 0) - (a.id ?? 0) : (a.id ?? 0) - (b.id ?? 0);
    });
  }
  obtenerTimestamp(fecha) {
    if (!fecha)
      return 0;
    const time = new Date(fecha).getTime();
    return isNaN(time) ? 0 : time;
  }
  marcarComoLeida(id) {
    const listaActual = this.notificacionesSubject.value.map((n) => {
      if (n.id === id) {
        return __spreadProps(__spreadValues({}, n), { leida: true });
      }
      return n;
    });
    const ordenadas = this.ordenarNotificaciones(listaActual);
    this.notificacionesSubject.next(ordenadas);
    this.noLeidasCountSubject.next(ordenadas.filter((n) => !n.leida).length);
    const usuario = this.authService.obtenerUsuario ? this.authService.obtenerUsuario() : "";
    this.http.put(`${this.apiUrl}/${id}/leer`, { usuario }).subscribe({
      error: (err) => console.warn("No se pudo persistir lectura de notificaci\xF3n en BD:", err)
    });
  }
  marcarTodasComoLeidas() {
    const actualizadas = this.notificacionesSubject.value.map((n) => __spreadProps(__spreadValues({}, n), { leida: true }));
    const ordenadas = this.ordenarNotificaciones(actualizadas);
    this.notificacionesSubject.next(ordenadas);
    this.noLeidasCountSubject.next(0);
    const rol = this.authService.obtenerRol ? this.authService.obtenerRol() : "";
    const usuario = this.authService.obtenerUsuario ? this.authService.obtenerUsuario() : "";
    const options = rol && rol !== "ADMIN" ? { params: { rol } } : {};
    this.http.put(`${this.apiUrl}/leer-todas`, { usuario, rol }, options).subscribe({
      error: (err) => console.warn("No se pudo persistir lectura masiva de notificaciones en BD:", err)
    });
  }
  navegarAComprobante(notif) {
    this.marcarComoLeida(notif.id);
    this.notificacionSeleccionadaSubject.next(notif);
  }
  reportarDocumentoNoEncontrado(documento, detalle) {
    return this.http.post(`${this.apiUrl}/reportar-no-encontrado`, {
      usuario: this.authService.obtenerUsuario(),
      tipoDoc: documento.tipo,
      letraDoc: documento.letra,
      puntoVenta: documento.puntoVenta,
      numero: documento.numero,
      detalle: detalle || ""
    });
  }
  solicitarAnulacionDocumento(documento, motivo) {
    return this.http.post(`${this.apiUrl}/solicitar-anulacion`, {
      usuario: this.authService.obtenerUsuario(),
      tipoDoc: documento.tipoDoc,
      letraDoc: documento.letraDoc,
      puntoVenta: documento.puntoVenta,
      numero: documento.numero,
      motivo: motivo || ""
    });
  }
  cancelarSolicitudAnulacionDocumento(documento) {
    return this.http.post(`${this.apiUrl}/cancelar-solicitud-anulacion`, {
      usuario: this.authService.obtenerUsuario(),
      tipoDoc: documento.tipoDoc,
      letraDoc: documento.letraDoc,
      puntoVenta: documento.puntoVenta,
      numero: documento.numero
    });
  }
  rechazarSolicitudAnulacion(datos) {
    return this.http.post(`${this.apiUrl}/rechazar-solicitud-anulacion`, {
      usuario: this.authService.obtenerUsuario(),
      idNotificacion: datos.idNotificacion,
      tipoDoc: datos.tipoDoc,
      letraDoc: datos.letraDoc,
      puntoVenta: datos.puntoVenta,
      numero: datos.numero,
      motivoRechazo: datos.motivoRechazo || ""
    });
  }
  solicitarReversionAnulacion(documento, motivo) {
    return this.http.post(`${this.apiUrl}/solicitar-reversion-anulacion`, {
      usuario: this.authService.obtenerUsuario(),
      tipoDoc: documento.tipoDoc,
      letraDoc: documento.letraDoc,
      puntoVenta: documento.puntoVenta,
      numero: documento.numero,
      motivo: motivo || ""
    });
  }
  cancelarSolicitudReversionAnulacion(documento) {
    return this.http.post(`${this.apiUrl}/cancelar-solicitud-reversion`, {
      usuario: this.authService.obtenerUsuario(),
      tipoDoc: documento.tipoDoc,
      letraDoc: documento.letraDoc,
      puntoVenta: documento.puntoVenta,
      numero: documento.numero
    });
  }
  rechazarSolicitudReversionAnulacion(datos) {
    return this.http.post(`${this.apiUrl}/rechazar-solicitud-reversion`, {
      usuario: this.authService.obtenerUsuario(),
      idNotificacion: datos.idNotificacion,
      tipoDoc: datos.tipoDoc,
      letraDoc: datos.letraDoc,
      puntoVenta: datos.puntoVenta,
      numero: datos.numero,
      motivoRechazo: datos.motivoRechazo || ""
    });
  }
  static \u0275fac = function NotificacionService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _NotificacionService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _NotificacionService, factory: _NotificacionService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(NotificacionService, [{
    type: Injectable,
    args: [{
      providedIn: "root"
    }]
  }], () => [], null);
})();

export {
  NotificacionService
};
//# sourceMappingURL=chunk-R6ZK322P.js.map
