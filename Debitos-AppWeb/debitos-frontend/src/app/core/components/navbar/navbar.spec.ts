import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { NavbarComponent } from './navbar';
import { AuthService } from '../../services/auth';
import { NotificacionService } from '../../services/notificacion.service';
import { TourService } from '../../services/tour.service';
import { vi } from 'vitest';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;
  let authServiceSpy: any;
  let notificacionServiceSpy: any;
  let tourServiceSpy: any;
  let router: Router;

  let autenticadoSub: Subject<boolean>;
  let rolActualSub: Subject<string>;
  let notificacionesSub: Subject<any[]>;
  let noLeidasCountSub: Subject<number>;

  beforeEach(async () => {
    autenticadoSub = new Subject<boolean>();
    rolActualSub = new Subject<string>();
    notificacionesSub = new Subject<any[]>();
    noLeidasCountSub = new Subject<number>();

    authServiceSpy = {
      isLoggedIn: vi.fn().mockReturnValue(true),
      obtenerUsuario: vi.fn().mockReturnValue('admin_user'),
      esAdminReal: vi.fn().mockReturnValue(true),
      obtenerRol: vi.fn().mockReturnValue('ADMIN'),
      obtenerRolReal: vi.fn().mockReturnValue('ADMIN'),
      simularRol: vi.fn(),
      logout: vi.fn(),
      obtenerRolesDisponibles: vi.fn().mockReturnValue(of(['ADMIN', 'OPERADOR'])),
      autenticado$: autenticadoSub.asObservable(),
      rolActual$: rolActualSub.asObservable()
    };

    notificacionServiceSpy = {
      notificaciones$: notificacionesSub.asObservable(),
      noLeidasCount$: noLeidasCountSub.asObservable(),
      cargarNotificaciones: vi.fn(),
      marcarComoLeida: vi.fn(),
      marcarTodasComoLeidas: vi.fn(),
      navegarAComprobante: vi.fn()
    };

    tourServiceSpy = {
      startFullTour: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
        { provide: NotificacionService, useValue: notificacionServiceSpy },
        { provide: TourService, useValue: tourServiceSpy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('debería crearse e inicializar datos del usuario autenticado', () => {
    expect(component).toBeTruthy();
    expect(component.usuarioLogueado).toBe('admin_user');
    expect(component.rolActual).toBe('ADMIN');
    expect(component.esAdminReal).toBe(true);
    expect(component.mostrarNavbar).toBe(true);
  });

  it('formatearNombreRol debería formatear roles conocidos y personalizados', () => {
    expect(component.formatearNombreRol('')).toBe('');
    expect(component.formatearNombreRol('ADMIN')).toBe('Administrador del Sistema');
    expect(component.formatearNombreRol('OPERADOR')).toBe('Operador de Débitos');
    expect(component.formatearNombreRol('AUDITOR')).toBe('Auditor (Solo Consulta)');
    expect(component.formatearNombreRol('DIRECTORIO')).toBe('Directorio');
    expect(component.formatearNombreRol('GERENTE_DEBITOS')).toBe('Gerente de Débitos');
    expect(component.formatearNombreRol('OTRO')).toBe('Otro');
  });

  it('mostrarSubtituloRol debería comparar descripción de rol con nombre de usuario', () => {
    component.rolActual = 'ADMIN';
    component.usuarioLogueado = 'admin';
    expect(component.mostrarSubtituloRol).toBe(true);

    component.rolActual = '';
    expect(component.mostrarSubtituloRol).toBe(false);
  });

  it('toggleNotificaciones y toggleMenuUsuario deberían alternar estados y cargar datos', () => {
    const ev = new MouseEvent('click');
    component.toggleNotificaciones(ev);
    expect(component.notificacionesAbiertas).toBe(true);
    expect(component.menuUsuarioAbierto).toBe(false);
    expect(notificacionServiceSpy.cargarNotificaciones).toHaveBeenCalled();

    component.toggleMenuUsuario(ev);
    expect(component.menuUsuarioAbierto).toBe(true);
    expect(component.notificacionesAbiertas).toBe(false);
  });

  it('cambiarRolSimulado debería invocar simularRol del servicio', () => {
    component.cambiarRolSimulado('OPERADOR');
    expect(authServiceSpy.simularRol).toHaveBeenCalledWith('OPERADOR');
    expect(component.rolSimulado).toBe('OPERADOR');

    component.cambiarRolSimulado('REAL');
    expect(authServiceSpy.simularRol).toHaveBeenCalledWith(null);
    expect(component.rolSimulado).toBe('');
  });

  it('cambiarRolSimulado debería redirigir a /auditoria si está en /directorio y simula OPERADOR', () => {
    vi.spyOn(router, 'url', 'get').mockReturnValue('/directorio');
    authServiceSpy.obtenerRol.mockReturnValue('OPERADOR');

    component.cambiarRolSimulado('OPERADOR');
    expect(router.navigate).toHaveBeenCalledWith(['/auditoria']);
  });

  it('cambiarRolSimulado NO debería redirigir si está en /directorio y simula GERENTE_DEBITOS', () => {
    vi.spyOn(router, 'url', 'get').mockReturnValue('/directorio');
    authServiceSpy.obtenerRol.mockReturnValue('GERENTE_DEBITOS');

    component.cambiarRolSimulado('GERENTE_DEBITOS');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('cambiarRolSimulado debería redirigir a /directorio si está en /auditoria y simula DIRECTORIO', () => {
    vi.spyOn(router, 'url', 'get').mockReturnValue('/auditoria');
    authServiceSpy.obtenerRol.mockReturnValue('DIRECTORIO');

    component.cambiarRolSimulado('DIRECTORIO');
    expect(router.navigate).toHaveBeenCalledWith(['/directorio']);
  });

  it('marcarComoLeida y marcarTodasComoLeidas deberían delegar al servicio', () => {
    const notif = { id: 5 } as any;
    const ev = new MouseEvent('click');
    component.marcarComoLeida(notif, ev);
    expect(notificacionServiceSpy.marcarComoLeida).toHaveBeenCalledWith(5);

    component.marcarTodasComoLeidas(ev);
    expect(notificacionServiceSpy.marcarTodasComoLeidas).toHaveBeenCalled();
  });

  it('abrirComprobante y onLogout deberían cerrar dropdowns y navegar', () => {
    const notif = { id: 7 } as any;
    component.abrirComprobante(notif);
    expect(component.notificacionesAbiertas).toBe(false);
    expect(notificacionServiceSpy.navegarAComprobante).toHaveBeenCalledWith(notif);

    component.onLogout();
    expect(authServiceSpy.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('iniciarTourGuiado debería invocar startFullTour', () => {
    vi.spyOn(router, 'url', 'get').mockReturnValue('/auditoria');
    component.iniciarTourGuiado();
    expect(tourServiceSpy.startFullTour).toHaveBeenCalledWith(true);

    vi.spyOn(router, 'url', 'get').mockReturnValue('/otra-ruta');
    component.iniciarTourGuiado();
    expect(router.navigate).toHaveBeenCalledWith(['/auditoria']);
  });

  it('formatearFecha debería formatear fechas relativas o locales', () => {
    expect(component.formatearFecha('')).toBe('');
    expect(component.formatearFecha('fecha-invalida')).toBe('fecha-invalida');

    const ahora = new Date().toISOString();
    expect(component.formatearFecha(ahora)).toBe('Hace un momento');

    const hace10Min = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    expect(component.formatearFecha(hace10Min)).toContain('Hace 10 min');

    const hace2Horas = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    expect(component.formatearFecha(hace2Horas)).toContain('Hace 2 h');

    const hace2Dias = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
    expect(component.formatearFecha(hace2Dias)).toBeDefined();
  });

  it('debería limpiar propiedades si el usuario no está autenticado', () => {
    authServiceSpy.isLoggedIn.mockReturnValue(false);
    (component as any).actualizarEstadoUsuario();
    expect(component.usuarioLogueado).toBe('');
    expect(component.esAdminReal).toBe(false);
    expect(component.rolActual).toBe('');
    expect(component.rolesDisponibles).toEqual([]);
  });

  it('iniciarTourGuiado debería navegar a /auditoria si está en otra ruta', async () => {
    vi.spyOn(router, 'url', 'get').mockReturnValue('/login');
    component.iniciarTourGuiado();
    expect(router.navigate).toHaveBeenCalledWith(['/auditoria']);
  });

  it('formatearFecha debería manejar fechas inválidas y excepciones', () => {
    expect(component.formatearFecha(undefined as any)).toBe('');
    expect(component.formatearFecha('fecha-invalida')).toBe('fecha-invalida');
  });

  it('mostrarSubtituloRol debería retornar false si rolActual está vacío', () => {
    component.rolActual = '';
    expect(component.mostrarSubtituloRol).toBe(false);
  });

  it('actualizarEstadoUsuario debería capturar error al cargar roles disponibles', () => {
    authServiceSpy.isLoggedIn.mockReturnValue(true);
    authServiceSpy.esAdminReal.mockReturnValue(true);
    authServiceSpy.obtenerRolesDisponibles.mockReturnValue(throwError(() => new Error('err')));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    (component as any).actualizarEstadoUsuario();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('onDocumentClick debería cerrar menús si el clic fue afuera', () => {
    component.notificacionesAbiertas = true;
    component.menuUsuarioAbierto = true;

    const fakeOutsideElement = document.createElement('div');
    document.body.appendChild(fakeOutsideElement);

    const event = new MouseEvent('click', { bubbles: true });
    Object.defineProperty(event, 'target', { value: fakeOutsideElement });

    component.onDocumentClick(event);

    expect(component.notificacionesAbiertas).toBe(false);
    expect(component.menuUsuarioAbierto).toBe(false);

    document.body.removeChild(fakeOutsideElement);
  });

  it('debería renderizar la lista de notificaciones y sus variantes en el DOM', () => {
    component.esAdminReal = true;
    component.rolActual = 'ADMIN';
    component.noLeidasCount = 105;
    component.notificaciones = [
      {
        id: 1,
        usuario: 'juan',
        mensaje: 'Nueva NC generada',
        tipoDoc: 'NC',
        tipoNotificacion: 'NC_CREADA',
        leida: false,
        fechaHora: new Date().toISOString()
      },
      {
        id: 2,
        usuario: 'maria',
        mensaje: 'Nueva ND generada',
        tipoDoc: 'ND',
        tipoNotificacion: 'ND_CREADA',
        leida: true,
        fechaHora: new Date().toISOString()
      },
      {
        id: 3,
        usuario: 'pedro',
        mensaje: 'Doc ausente',
        tipoDoc: 'FC',
        tipoNotificacion: 'DOC_NO_ENCONTRADO',
        leida: false,
        fechaHora: new Date().toISOString()
      }
    ] as any;

    component.notificacionesAbiertas = true;
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.notification-badge');
    expect(badge?.textContent).toContain('99+');

    const notifItems = fixture.nativeElement.querySelectorAll('.notification-item');
    expect(notifItems.length).toBe(3);

    const markAllBtn = fixture.nativeElement.querySelector('.btn-mark-all');
    markAllBtn?.click();
    expect(notificacionServiceSpy.marcarTodasComoLeidas).toHaveBeenCalled();

    const markReadBtn = fixture.nativeElement.querySelector('.btn-mark-read');
    markReadBtn?.click();
    expect(notificacionServiceSpy.marcarComoLeida).toHaveBeenCalledWith(1);

    notifItems[0]?.click();
    expect(notificacionServiceSpy.navegarAComprobante).toHaveBeenCalled();
  });

  it('debería renderizar estado vacío cuando no hay notificaciones', () => {
    component.esAdminReal = true;
    component.notificaciones = [];
    component.notificacionesAbiertas = true;
    fixture.detectChanges();

    const empty = fixture.nativeElement.querySelector('.empty-notifications');
    expect(empty).toBeTruthy();
    expect(empty.textContent).toContain('No hay notificaciones registradas');
  });

  it('debería renderizar el menú de usuario abierto con información y permitir logout', () => {
    component.usuarioLogueado = 'admin_user';
    component.rolActual = 'ADMIN';
    component.menuUsuarioAbierto = true;
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('.user-info-card');
    expect(card?.textContent).toContain('admin_user');
    expect(card?.textContent).toContain('Administrador del Sistema');

    const logoutBtn = fixture.nativeElement.querySelector('.logout-item');
    logoutBtn?.click();
    expect(authServiceSpy.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('debería reaccionar a la emisión de autenticado$ y rolActual$', () => {
    autenticadoSub.next(false);
    expect(component.usuarioLogueado).toBe('');
    expect(component.esAdminReal).toBe(false);

    authServiceSpy.isLoggedIn.mockReturnValue(true);
    authServiceSpy.obtenerUsuario.mockReturnValue('nuevo_user');
    authServiceSpy.esAdminReal.mockReturnValue(true);
    authServiceSpy.obtenerRol.mockReturnValue('OPERADOR');

    autenticadoSub.next(true);
    expect(component.usuarioLogueado).toBe('nuevo_user');

    rolActualSub.next('OPERADOR');
    expect(component.rolActual).toBe('OPERADOR');

    notificacionesSub.next([{ id: 99 } as any]);
    expect(component.notificaciones.length).toBe(1);

    noLeidasCountSub.next(3);
    expect(component.noLeidasCount).toBe(3);
  });

  it('debería permitir alternar el tema a través de themeService', () => {
    component.themeService.setTheme('light');
    expect(component.themeService.getTheme()).toBe('light');

    const btnTheme = fixture.nativeElement.querySelector('.btn-theme-toggle');
    expect(btnTheme).toBeTruthy();

    btnTheme.click();
    fixture.detectChanges();
    expect(component.themeService.getTheme()).toBe('dark');
  });

  it('debería redirigir a gestion-contable con queryParams cuando la notificación es de tipo SOLICITUD_ANULACION_DOCUMENTO', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    const notif: any = {
      id: 55,
      tipoNotificacion: 'SOLICITUD_ANULACION_DOCUMENTO',
      tipoDoc: 'FC',
      letra: 'A',
      puntoVenta: 31,
      numero: 1865
    };

    component.abrirComprobante(notif);

    expect(notificacionServiceSpy.marcarComoLeida).toHaveBeenCalledWith(55);
    expect(navigateSpy).toHaveBeenCalledWith(['/gestion-contable'], {
      queryParams: {
        subSolapa: 'anuladas',
        tipo: 'FC',
        letra: 'A',
        ptoVta: 31,
        numero: 1865,
        abrirModal: 'true'
      }
    });
  });

  it('debería mostrar la campana de notificaciones para el rol OPERADOR', () => {
    component.esAdminReal = false;
    component.rolActual = 'OPERADOR';
    fixture.detectChanges();

    const bell = fixture.nativeElement.querySelector('.notification-wrapper');
    expect(bell).toBeTruthy();
  });

  it('debería redirigir a gestion-contable con abrirModalDetalle cuando la notificación es SOLICITUD_REVERSION_ANULACION', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    const notif: any = {
      id: 88,
      tipoNotificacion: 'SOLICITUD_REVERSION_ANULACION',
      tipoDoc: 'NCE',
      letra: 'A',
      puntoVenta: 30,
      numero: 1100
    };

    component.abrirComprobante(notif);

    expect(notificacionServiceSpy.marcarComoLeida).toHaveBeenCalledWith(88);
    expect(navigateSpy).toHaveBeenCalledWith(['/gestion-contable'], {
      queryParams: {
        subSolapa: 'anuladas',
        tipo: 'NCE',
        letra: 'A',
        ptoVta: 30,
        numero: 1100,
        abrirModalDetalle: 'true'
      }
    });
    expect(component.obtenerEtiquetaBadge(notif)).toBe('REVERSIÓN');
    expect(component.obtenerTextoAccionNotificacion(notif)).toBe('Evaluar Reversión ➔');
  });

  it('debería etiquetar correctamente las notificaciones de aprobación y rechazo de reversión', () => {
    expect(component.obtenerEtiquetaBadge({ tipoNotificacion: 'SOLICITUD_REVERSION_APROBADA' } as any)).toBe('APROBADA');
    expect(component.obtenerEtiquetaBadge({ tipoNotificacion: 'SOLICITUD_REVERSION_RECHAZADA' } as any)).toBe('RECHAZADA');
  });

  it('debería mostrar el botón de exportar códigos de motivos solo cuando el rol activo es OPERADOR', () => {
    rolActualSub.next('ADMIN');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.btn-navbar-codigos')).toBeNull();

    rolActualSub.next('OPERADOR');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.btn-navbar-codigos')).toBeTruthy();
  });
});
