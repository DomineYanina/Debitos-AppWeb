import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Subject } from 'rxjs';
import { NotificacionService } from './notificacion.service';
import { AuthService } from './auth';
import { environment } from '../../../environments/environment';
import { Notificacion } from '../models/notificacion.model';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('NotificacionService', () => {
  let service: NotificacionService;
  let httpMock: HttpTestingController;
  let authServiceMock: any;
  let autenticadoSubject: Subject<boolean>;

  const recientesUrl = `${environment.apiUrl}/api/notificaciones/recientes`;

  beforeEach(() => {
    autenticadoSubject = new Subject<boolean>();
    authServiceMock = {
      isLoggedIn: vi.fn().mockReturnValue(true),
      esAdminReal: vi.fn().mockReturnValue(true),
      isAdmin: vi.fn().mockReturnValue(true),
      obtenerUsuario: vi.fn().mockReturnValue('admin'),
      autenticado$: autenticadoSubject.asObservable()
    };

    TestBed.configureTestingModule({
      providers: [
        NotificacionService,
        { provide: AuthService, useValue: authServiceMock },
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    httpMock = TestBed.inject(HttpTestingController);
    service = TestBed.inject(NotificacionService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería crearse e iniciar polling/carga inicial si es admin', () => {
    expect(service).toBeTruthy();

    const req = httpMock.expectOne(r => r.url === recientesUrl);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('debería responder ante emisiones de autenticado$', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    // Simular logout
    autenticadoSubject.next(false);
    service.notificaciones$.subscribe(list => expect(list).toEqual([]));
    service.noLeidasCount$.subscribe(count => expect(count).toBe(0));

    // Simular login admin
    autenticadoSubject.next(true);
    const reqAuth = httpMock.expectOne(r => r.url === recientesUrl);
    expect(reqAuth.request.method).toBe('GET');
    reqAuth.flush([]);
  });

  it('debería cargar notificaciones y actualizar contadores de no leídas', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    const mockNotifs: Partial<Notificacion>[] = [
      { id: 1, titulo: 'NC creada', leida: false },
      { id: 2, titulo: 'FC reporte', leida: true }
    ];

    let notifsCount: number | undefined;
    let noLeidasCount: number | undefined;

    service.notificaciones$.subscribe(list => notifsCount = list.length);
    service.noLeidasCount$.subscribe(count => noLeidasCount = count);

    service.cargarNotificaciones();

    const req = httpMock.expectOne(r => r.url === recientesUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockNotifs);

    expect(notifsCount).toBe(2);
    expect(noLeidasCount).toBe(1);
  });

  it('ordenarNotificaciones debería poner no leídas arriba (más recientes primero) y leídas abajo (cronológico ascendente)', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    const lista: Partial<Notificacion>[] = [
      { id: 1, leida: true,  fechaHora: '2026-09-10T10:00:00Z' },  // leída, más antigua
      { id: 2, leida: false, fechaHora: '2026-09-12T08:00:00Z' },  // no leída, más antigua
      { id: 3, leida: true,  fechaHora: '2026-09-11T12:00:00Z' },  // leída, intermedia
      { id: 4, leida: false, fechaHora: '2026-09-13T09:00:00Z' },  // no leída, más reciente
    ];

    const resultado = service.ordenarNotificaciones(lista as Notificacion[]);

    // Primero las no leídas, más reciente primero
    expect(resultado[0].id).toBe(4); // no leída más reciente
    expect(resultado[1].id).toBe(2); // no leída más antigua
    // Luego las leídas, cronológico ascendente (más antigua primero)
    expect(resultado[2].id).toBe(1); // leída más antigua
    expect(resultado[3].id).toBe(3); // leída más reciente
  });

  it('no debería cargar notificaciones si el usuario no está logueado', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    authServiceMock.isLoggedIn.mockReturnValue(false);
    service.cargarNotificaciones();
    httpMock.expectNone(r => r.url === recientesUrl);
  });

  it('debería marcar como leída optimistamente y llamar al endpoint PUT', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    const notifs: any[] = [{ id: 10, titulo: 'Notif 1', leida: false }, { id: 11, titulo: 'Notif 2', leida: false }];
    reqInit.flush(notifs);

    service.marcarComoLeida(10);

    const req = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/10/leer`);
    expect(req.request.method).toBe('PUT');
    req.flush({});

    service.notificaciones$.subscribe(list => {
      const item = list.find(n => n.id === 10);
      expect(item?.leida).toBe(true);
    });
  });

  it('debería marcar todas como leídas optimistamente y llamar al endpoint PUT', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    const notifs: any[] = [{ id: 10, titulo: 'Notif 1', leida: false }, { id: 11, titulo: 'Notif 2', leida: false }];
    reqInit.flush(notifs);

    service.marcarTodasComoLeidas();

    const req = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/leer-todas`);
    expect(req.request.method).toBe('PUT');
    req.flush({});

    service.noLeidasCount$.subscribe(count => {
      expect(count).toBe(0);
    });
  });

  it('navegarAComprobante debería marcar como leída y emitir en notificacionSeleccionada$', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    const notif = { id: 25, titulo: 'NC generada', tipoDoc: 'NC', leida: false } as Notificacion;
    let emitida: Notificacion | undefined;
    service.notificacionSeleccionada$.subscribe(n => emitida = n);

    service.navegarAComprobante(notif);

    const req = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/25/leer`);
    expect(req.request.method).toBe('PUT');
    req.flush({});

    expect(emitida).toEqual(notif);
  });

  it('reportarDocumentoNoEncontrado debería enviar POST con los datos del documento', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    const doc = { tipo: 'FC', letra: 'A', puntoVenta: 1, numero: 999 };
    service.reportarDocumentoNoEncontrado(doc, 'Detalle no encontrado').subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/reportar-no-encontrado`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      usuario: 'admin',
      tipoDoc: 'FC',
      letraDoc: 'A',
      puntoVenta: 1,
      numero: 999,
      detalle: 'Detalle no encontrado'
    });
    req.flush({ exito: true });
  });

  it('debería manejar errores en cargarNotificaciones, marcarComoLeida y marcarTodasComoLeidas', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Error en cargarNotificaciones
    service.cargarNotificaciones();
    const reqGet = httpMock.expectOne(r => r.url === recientesUrl);
    reqGet.error(new ProgressEvent('Network error'));

    // Error en marcarComoLeida
    service.marcarComoLeida(42);
    const reqPut1 = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/42/leer`);
    reqPut1.error(new ProgressEvent('Network error'));
    expect(warnSpy).toHaveBeenCalled();

    // Error en marcarTodasComoLeidas
    service.marcarTodasComoLeidas();
    const reqPut2 = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/leer-todas`);
    reqPut2.error(new ProgressEvent('Network error'));
    expect(warnSpy).toHaveBeenCalled();

    warnSpy.mockRestore();
  });

  it('iniciarPolling debería ejecutar polling periódico', () => {
    vi.useFakeTimers();
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    (service as any).pollingSub?.unsubscribe();
    (service as any).pollingSub = undefined;
    service.iniciarPolling();

    const reqInmediata = httpMock.expectOne(r => r.url === recientesUrl);
    reqInmediata.flush([]);

    vi.advanceTimersByTime(25000);
    const reqPolling = httpMock.expectOne(r => r.url === recientesUrl);
    reqPolling.flush([]);

    (service as any).pollingSub?.unsubscribe();
    vi.useRealTimers();
  });

  it('solicitarAnulacionDocumento debería enviar POST con los datos del documento y motivo', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    service.solicitarAnulacionDocumento({
      tipoDoc: 'FC',
      letraDoc: 'A',
      puntoVenta: 31,
      numero: 1865
    }, 'Factura duplicada').subscribe(res => {
      expect(res).toBeTruthy();
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/solicitar-anulacion`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      usuario: 'admin',
      tipoDoc: 'FC',
      letraDoc: 'A',
      puntoVenta: 31,
      numero: 1865,
      motivo: 'Factura duplicada'
    });
    req.flush({ mensaje: 'ok' });
  });

  it('tieneAccesoNotificaciones debería retornar true para rol OPERADOR', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    authServiceMock.esAdminReal.mockReturnValue(false);
    authServiceMock.isAdmin.mockReturnValue(false);
    authServiceMock.obtenerRol = vi.fn().mockReturnValue('OPERADOR');
    authServiceMock.obtenerRolReal = vi.fn().mockReturnValue('OPERADOR');

    expect(service.tieneAccesoNotificaciones()).toBe(true);
  });

  it('solicitarReversionAnulacion, cancelarSolicitudReversionAnulacion y rechazarSolicitudReversionAnulacion deberían enviar POST correctamente', () => {
    const reqInit = httpMock.expectOne(r => r.url === recientesUrl);
    reqInit.flush([]);

    service.solicitarReversionAnulacion({
      tipoDoc: 'FC',
      letraDoc: 'A',
      puntoVenta: 30,
      numero: 2153
    }, 'Anulación cargada por error').subscribe();

    const reqSol = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/solicitar-reversion-anulacion`);
    expect(reqSol.request.method).toBe('POST');
    expect(reqSol.request.body).toEqual({
      usuario: 'admin',
      tipoDoc: 'FC',
      letraDoc: 'A',
      puntoVenta: 30,
      numero: 2153,
      motivo: 'Anulación cargada por error'
    });
    reqSol.flush({ mensaje: 'ok' });

    service.cancelarSolicitudReversionAnulacion({
      tipoDoc: 'FC',
      letraDoc: 'A',
      puntoVenta: 30,
      numero: 2153
    }).subscribe();

    const reqCan = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/cancelar-solicitud-reversion`);
    expect(reqCan.request.method).toBe('POST');
    reqCan.flush({ mensaje: 'ok' });

    service.rechazarSolicitudReversionAnulacion({
      idNotificacion: 77,
      tipoDoc: 'FC',
      letraDoc: 'A',
      puntoVenta: 30,
      numero: 2153,
      motivoRechazo: 'Confirmada en contabilidad'
    }).subscribe();

    const reqRech = httpMock.expectOne(`${environment.apiUrl}/api/notificaciones/rechazar-solicitud-reversion`);
    expect(reqRech.request.method).toBe('POST');
    expect(reqRech.request.body).toEqual({
      usuario: 'admin',
      idNotificacion: 77,
      tipoDoc: 'FC',
      letraDoc: 'A',
      puntoVenta: 30,
      numero: 2153,
      motivoRechazo: 'Confirmada en contabilidad'
    });
    reqRech.flush({ mensaje: 'ok' });
  });
});
