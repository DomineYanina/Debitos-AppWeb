import { Component, inject, Injector, OnInit, OnDestroy, HostListener, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription, firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth';
import { NotificacionService } from '../../services/notificacion.service';
import { Notificacion } from '../../models/notificacion.model';
import { TourService } from '../../services/tour.service';
import { ThemeService } from '../../services/theme.service';
import { MotivosService } from '../../services/motivos.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class NavbarComponent implements OnInit, OnDestroy {
  public authService = inject(AuthService);
  public notificacionService = inject(NotificacionService);
  public themeService = inject(ThemeService);
  private tourService = inject(TourService);
  private motivosService = inject(MotivosService);
  private injector = inject(Injector);
  private router = inject(Router);
  private elementRef = inject(ElementRef);
  private cdr = inject(ChangeDetectorRef);

  usuarioLogueado: string = '';
  rolActual: string = '';
  esAdminReal: boolean = false;
  rolSimulado: string = '';

  rolesDisponibles: string[] = [];
  notificaciones: Notificacion[] = [];
  noLeidasCount: number = 0;

  notificacionesAbiertas: boolean = false;
  menuUsuarioAbierto: boolean = false;
  exportandoCodigos: boolean = false;

  private subs: Subscription = new Subscription();

  get mostrarNavbar(): boolean {
    const enLogin = this.router.url.includes('/login');
    return this.authService.isLoggedIn() && !enLogin;
  }

  ngOnInit(): void {
    this.actualizarEstadoUsuario();

    this.subs.add(
      this.authService.autenticado$.subscribe(isAuth => {
        if (isAuth) {
          this.actualizarEstadoUsuario();
        } else {
          this.usuarioLogueado = '';
          this.esAdminReal = false;
          this.rolActual = '';
          this.rolSimulado = '';
          this.rolesDisponibles = [];
        }
        this.cdr.markForCheck();
      })
    );

    this.subs.add(
      this.authService.rolActual$.subscribe(rol => {
        if (this.authService.isLoggedIn()) {
          this.rolActual = rol;
          this.usuarioLogueado = this.authService.obtenerUsuario();
          this.esAdminReal = this.authService.esAdminReal();
          this.validarRutaParaRol(rol);
          this.cdr.markForCheck();
        }
      })
    );

    this.subs.add(
      this.router.events.subscribe(event => {
        if (event instanceof NavigationEnd) {
          this.actualizarEstadoUsuario();
        }
      })
    );

    this.subs.add(
      this.notificacionService.notificaciones$.subscribe(list => {
        this.notificaciones = list;
        this.cdr.markForCheck();
      })
    );

    this.subs.add(
      this.notificacionService.noLeidasCount$.subscribe(count => {
        this.noLeidasCount = count;
        this.cdr.markForCheck();
      })
    );
  }

  private actualizarEstadoUsuario(): void {
    if (this.authService.isLoggedIn()) {
      this.usuarioLogueado = this.authService.obtenerUsuario();
      this.esAdminReal = this.authService.esAdminReal();
      this.rolActual = this.authService.obtenerRol();
      this.rolSimulado = this.authService.obtenerRolReal() !== this.rolActual ? this.rolActual : '';

      if (this.esAdminReal) {
        this.authService.obtenerRolesDisponibles().subscribe({
          next: (roles) => {
            this.rolesDisponibles = roles || [];
            this.cdr.markForCheck();
          },
          error: (err) => console.warn('Error al cargar roles dinámicos:', err)
        });
      }
      if (this.esAdminReal || this.rolActual === 'ADMIN' || this.rolActual === 'OPERADOR_CONTADURIA' || this.rolActual === 'OPERADOR') {
        this.notificacionService.cargarNotificaciones();
      }
    } else {
      this.usuarioLogueado = '';
      this.esAdminReal = false;
      this.rolActual = '';
      this.rolSimulado = '';
      this.rolesDisponibles = [];
    }
    this.cdr.markForCheck();
  }

  formatearNombreRol(rol: string): string {
    if (!rol) return '';
    const upper = rol.trim().toUpperCase();
    if (upper === 'ADMIN') return 'Administrador del Sistema';
    if (upper === 'OPERADOR') return 'Operador de Débitos';
    if (upper === 'AUDITOR') return 'Auditor (Solo Consulta)';
    if (upper === 'DIRECTORIO') return 'Directorio';
    if (upper === 'GERENTE_DEBITOS') return 'Gerente de Débitos';
    if (upper === 'TESORERIA') return 'Tesorería';
    if (upper === 'OPERADOR_CONTADURIA') return 'Operador Contaduría';
    return rol.charAt(0).toUpperCase() + rol.slice(1).toLowerCase();
  }

  get mostrarSubtituloRol(): boolean {
    if (!this.rolActual) return false;
    const desc = this.formatearNombreRol(this.rolActual);
    return desc.trim().toLowerCase() !== this.usuarioLogueado.trim().toLowerCase();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  toggleNotificaciones(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.notificacionesAbiertas = !this.notificacionesAbiertas;
    this.menuUsuarioAbierto = false;
    if (this.notificacionesAbiertas) {
      this.notificacionService.cargarNotificaciones();
    }
  }

  toggleMenuUsuario(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.menuUsuarioAbierto = !this.menuUsuarioAbierto;
    this.notificacionesAbiertas = false;
  }

  cambiarRolSimulado(nuevoRol: string): void {
    if (nuevoRol === 'REAL' || !nuevoRol) {
      this.authService.simularRol(null);
      this.rolSimulado = '';
    } else {
      this.authService.simularRol(nuevoRol);
      this.rolSimulado = nuevoRol;
    }
    this.validarRutaParaRol(this.authService.obtenerRol());
  }

  private validarRutaParaRol(rol: string): void {
    if (!rol) return;
    const rolUpper = rol.toUpperCase();
    const urlActual = this.router.url;

    if (urlActual.includes('/directorio') && rolUpper !== 'ADMIN' && rolUpper !== 'DIRECTORIO' && rolUpper !== 'GERENTE_DEBITOS' && rolUpper !== 'TESORERIA' && rolUpper !== 'OPERADOR_CONTADURIA') {
      this.router.navigate(['/auditoria']);
    } else if (urlActual.includes('/auditoria') && rolUpper === 'DIRECTORIO') {
      this.router.navigate(['/directorio']);
    } else if (urlActual.includes('/gestion-contable') && rolUpper !== 'ADMIN' && rolUpper !== 'OPERADOR_CONTADURIA') {
      this.router.navigate(['/auditoria']);
    } else if (urlActual.includes('/admin') && rolUpper !== 'ADMIN') {
      this.router.navigate(['/auditoria']);
    }
  }

  marcarComoLeida(notif: Notificacion, event: Event): void {
    event.stopPropagation();
    this.notificacionService.marcarComoLeida(notif.id);
  }

  marcarTodasComoLeidas(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.notificacionService.marcarTodasComoLeidas();
  }

  iniciarTourGuiado(): void {
    if (this.router.url !== '/auditoria') {
      this.router.navigate(['/auditoria']).then(() => {
        setTimeout(() => {
          this.tourService.startFullTour(true);
        }, 350);
      });
    } else {
      this.tourService.startFullTour(true);
    }
  }

  async exportarCodigosMotivos(): Promise<void> {
    if (this.exportandoCodigos) return;
    this.exportandoCodigos = true;
    this.cdr.markForCheck();
    try {
      const cat = await firstValueFrom(this.motivosService.obtenerCatalogo());
      const { ExcelExportService } = await import('../../services/excel-export');
      const excelExportService = this.injector.get(ExcelExportService);
      await excelExportService.exportarTablaCodigosMotivos(cat.debito, cat.refactura);
    } catch (e) {
      console.error('Error al exportar tabla de códigos de motivos:', e);
    } finally {
      this.exportandoCodigos = false;
      this.cdr.markForCheck();
    }
  }

  esNotificacionEspecial(notif: Notificacion): boolean {
    const tipo = notif?.tipoNotificacion || notif?.evento || '';
    return [
      'DOC_NO_ENCONTRADO',
      'SOLICITUD_ANULACION_DOCUMENTO',
      'SOLICITUD_REVERSION_ANULACION',
      'SOLICITUD_REVERSION_APROBADA',
      'SOLICITUD_REVERSION_RECHAZADA',
      'SOLICITUD_ANULACION_RECHAZADA'
    ].includes(tipo);
  }

  obtenerEtiquetaBadge(notif: Notificacion): string {
    const tipo = notif?.tipoNotificacion || notif?.evento || '';
    if (tipo === 'SOLICITUD_ANULACION_DOCUMENTO') return 'ANULACIÓN';
    if (tipo === 'SOLICITUD_REVERSION_ANULACION') return 'REVERSIÓN';
    if (tipo === 'SOLICITUD_REVERSION_APROBADA') return 'APROBADA';
    if (tipo === 'SOLICITUD_REVERSION_RECHAZADA' || tipo === 'SOLICITUD_ANULACION_RECHAZADA') return 'RECHAZADA';
    if (tipo === 'DOC_NO_ENCONTRADO') return 'AUSENTE';
    return notif?.tipoDoc || 'DOC';
  }

  obtenerTextoAccionNotificacion(notif: Notificacion): string {
    const tipo = notif?.tipoNotificacion || notif?.evento || '';
    if (tipo === 'SOLICITUD_ANULACION_DOCUMENTO') return 'Gestionar Anulación ➔';
    if (tipo === 'SOLICITUD_REVERSION_ANULACION') return 'Evaluar Reversión ➔';
    if (tipo === 'DOC_NO_ENCONTRADO') return 'Ver Reporte ➔';
    return 'Ver en Auditoría ➔';
  }

  abrirComprobante(notif: Notificacion): void {
    this.notificacionesAbiertas = false;
    if (notif.tipoNotificacion === 'SOLICITUD_ANULACION_DOCUMENTO') {
      this.notificacionService.marcarComoLeida(notif.id);
      this.router.navigate(['/gestion-contable'], {
        queryParams: {
          subSolapa: 'anuladas',
          tipo: notif.tipoDoc || 'FC',
          letra: notif.letra || notif.letraDoc || 'A',
          ptoVta: notif.puntoVenta ?? notif.ptoVta ?? 30,
          numero: notif.numero,
          abrirModal: 'true'
        }
      });
    } else if (notif.tipoNotificacion === 'SOLICITUD_REVERSION_ANULACION') {
      this.notificacionService.marcarComoLeida(notif.id);
      this.router.navigate(['/gestion-contable'], {
        queryParams: {
          subSolapa: 'anuladas',
          tipo: notif.tipoDoc || 'FC',
          letra: notif.letra || notif.letraDoc || 'A',
          ptoVta: notif.puntoVenta ?? notif.ptoVta ?? 30,
          numero: notif.numero,
          abrirModalDetalle: 'true'
        }
      });
    } else if (
      (notif.tipoNotificacion === 'SOLICITUD_REVERSION_APROBADA' ||
        notif.tipoNotificacion === 'SOLICITUD_REVERSION_RECHAZADA' ||
        notif.tipoNotificacion === 'SOLICITUD_ANULACION_RECHAZADA') &&
      !this.router.url.startsWith('/auditoria')
    ) {
      this.notificacionService.marcarComoLeida(notif.id);
      this.router.navigate(['/auditoria'], {
        queryParams: {
          tipo: notif.tipoDoc || 'FC',
          letra: notif.letra || notif.letraDoc || 'A',
          puntoVenta: notif.puntoVenta ?? notif.ptoVta ?? '',
          numero: notif.numero || ''
        }
      });
    } else {
      this.notificacionService.navegarAComprobante(notif);
    }
  }

  onLogout(): void {
    this.menuUsuarioAbierto = false;
    this.notificacionesAbiertas = false;
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  formatearFecha(fechaStr?: string): string {
    if (!fechaStr) return '';
    try {
      const fecha = new Date(fechaStr);
      if (isNaN(fecha.getTime())) return fechaStr;

      const hoy = new Date();
      const diffMs = hoy.getTime() - fecha.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHoras = Math.floor(diffMins / 60);

      if (diffMins < 1) return 'Hace un momento';
      if (diffMins < 60) return `Hace ${diffMins} min`;
      if (diffHoras < 24) return `Hace ${diffHoras} h`;

      return fecha.toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return fechaStr;
    }
  }

  trackByNotifId(_index: number, notif: Notificacion): number {
    return notif.id;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!this.elementRef.nativeElement.contains(target)) {
      this.notificacionesAbiertas = false;
      this.menuUsuarioAbierto = false;
    }
  }
}
