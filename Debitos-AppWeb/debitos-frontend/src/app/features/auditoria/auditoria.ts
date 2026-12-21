import { Component, inject, ChangeDetectorRef, ChangeDetectionStrategy, HostListener, OnInit, OnDestroy, AfterViewInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, Subscription, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth';
import { Router, ActivatedRoute } from '@angular/router';
import { Prestacion } from '../../core/models/prestacion';
import { CommonModule } from '@angular/common';
import { AuditoriaService, PrestacionCatalogo, DebitoConciliadoItem, ResumenConciliacionDebitos, CandidataMismaFactura, CandidataFacturaActualItem, ProrrateoItem, HuellaArchivoPayload } from '../../core/services/auditoria';
import { DocumentoAsociado } from '../../core/models/documento-asociado';
import { ExcelExportService } from '../../core/services/excel-export';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridReadyEvent, ModuleRegistry, AllCommunityModule, themeQuartz, colorSchemeDark, GridApi, CellValueChangedEvent, SelectionChangedEvent } from 'ag-grid-community';
import { GroupedSelectEditor } from '../../core/components/grouped-select-editor/grouped-select-editor';
import { LISTA_MOTIVOS_DEBITO, LISTA_MOTIVOS_REFACTURA } from '../../core/constants/motivos';
import { MotivosService } from '../../core/services/motivos.service';


ModuleRegistry.registerModules([AllCommunityModule]);

import { AuditoriaMathService } from '../../core/services/auditoria-math';
import { AuditoriaGridConfigService } from '../../core/services/auditoria-grid-config';
import { InactividadService } from '../../core/services/InactividadService';
import { TourService } from '../../core/services/tour.service';
import { HelpDrawerComponent } from '../../core/components/help-drawer/help-drawer.component';
import { NotificacionService } from '../../core/services/notificacion.service';
import { ThemeService } from '../../core/services/theme.service';

export interface FilaComparacionVincular {
  campo: string;
  valorDebito: string;
  valorPrestacion: string;
  estado: 'match' | 'diff' | 'warn' | 'info';
  etiquetaEstado: string;
  detalleEstado?: string;
  esNumerico?: boolean;
  esCodigo?: boolean;
}

export interface AlertaComparacionVincular {
  tipo: 'warn' | 'danger' | 'info';
  titulo: string;
  detalle: string;
}

export interface ResumenProrrateoModal {
  cantidadSeleccionadas: number;
  sumaFacturada: number;
  debitadoArchivo: number;
  totalAAplicar: number;
  diferenciaVsFacturado: number;
  diferenciaVsDebitado: number;
  cantidadYaVinculadas: number;
  alertaFacturado: string | null;
  alertaTotalAplicado: string | null;
  alertaYaVinculadas: string | null;
}

export interface DetallePrestacionAsignada {
  idAmbLiquidado: number;
  paciente: string;
  carnet: string;
  plan: string;
  fecha: string;
  codigo: string;
  descripcion: string;
  medico: string;
  efector: string;
  cantidad: number;
  totalNeto: number;
  coseguro: number;
  totalFacturado: number;
  debitadoAplicado: number;
  porcentajeDebito: number;
  ncComprobante: string;
  facturaOrigen: string;
  encontradaEnGrilla: boolean;
}

@Component({
  selector: 'app-auditoria',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, FormsModule, AgGridModule, HelpDrawerComponent],
  templateUrl: './auditoria.html',

  styleUrl: './auditoria.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})

export class AuditoriaComponent implements OnInit, OnDestroy, AfterViewInit {
  isHelpDrawerOpen = false;
  modificadosSinGuardar = new Set<number>(); // Guarda los IDs de las filas tocadas
  prestacionesParaBorrar = new Set<number>(); // Filas con NC ya guardada que fueron limpiadas
  guardandoSilencioso = false;

  // ── Tour guiado ─────────────────────────────────────────────────────────────
  private readonly tourService = inject(TourService);
  private autoguardado$ = new Subject<void>();
  private autoguardadoSub?: Subscription;

  // === CANDADO 1: Bloquea si el usuario intenta cerrar la pestaña del navegador ===
  @HostListener('window:beforeunload', ['$event'])
  alIntentarCerrar($event: BeforeUnloadEvent) {
    if (this.modificadosSinGuardar.size > 0) {

      // 1. Armamos el registro de telemetría (AHORA CON FECHA)
      const payloadTelemetria = {
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: this.tipoBusquedaRealizada ?
          `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}` : 'SIN_DOCUMENTO_CARGADO',
        evento: 'INTENTO_CERRAR_PESTANA_SIN_GUARDAR',
        cantidadRegistrosPendientes: this.modificadosSinGuardar.size,
        fechaHora: new Date().toISOString() // <-- ESTA ES LA MAGIA QUE FALTABA
      };

      // 2. Disparamos la métrica silenciosamente (Fire and Forget)
      this.auditoriaService.registrarMetricaUsabilidad(payloadTelemetria).subscribe({
        error: (err) => {
          console.warn('[Telemetría] Fallo al registrar cierre de pestaña', err);

          // Si el servidor local está apagado, guardamos en la caja negra (Store and Forward)
          if (err.status === 0) {
            this.guardarMetricaEnLocal(payloadTelemetria);
          }
        }
      });

      // 3. Frenamos el cierre y mostramos el cartel nativo del navegador
      $event.preventDefault();
      $event.returnValue = 'Tenés cambios sin guardar. ¿Seguro que querés salir?';
    }
  }

  ngOnInit() {
    this.themeSub = this.themeService.resolvedTheme$.subscribe(resolved => {
      this.theme = resolved === 'dark' ? themeQuartz.withPart(colorSchemeDark) : themeQuartz;
      this.cdr.markForCheck();
    });

    this.autoguardadoSub = this.autoguardado$.pipe(debounceTime(10000)).subscribe(() => {
      if (!this.puedeEditarPrestaciones) return;
      if (this.modificadosSinGuardar.size > 0 || this.prestacionesParaBorrar.size > 0) {
        this.guardarParcialmente(true);
      }
    });

    this.filtroConcPacienteSub = this.filtroConcPaciente$.pipe(
      debounceTime(200),
      distinctUntilChanged()
    ).subscribe(val => {
      const nuevoValor = val || '';
      const cambioFiltro = this.filtroConciliacionPaciente !== nuevoValor;
      this.filtroConciliacionPaciente = nuevoValor;
      this.paginaConciliacion = 1;
      if (cambioFiltro) {
        this.limpiarSeleccionConciliacion();
      }
      this.recalcularSeleccionConciliacion();
      this.cdr.markForCheck();
    });

    // --- NUEVO: STORE AND FORWARD ---
    const pendientesStr = localStorage.getItem('telemetria_pendientes');
    if (pendientesStr) {
      const pendientes = JSON.parse(pendientesStr);
      if (pendientes.length > 0) {
        this.auditoriaService.registrarMetricasLote(pendientes).subscribe({
          next: () => {
            console.log(`[Telemetría] ${pendientes.length} métricas atrasadas sincronizadas con éxito.`);
            localStorage.removeItem('telemetria_pendientes'); // Vaciamos la caja negra
          },
          error: (err) => console.warn('[Telemetría] El servidor sigue caído, las métricas se retendrán.', err)
        });
      }
    }
    // Suscripción al autocompletado en tiempo real de código de prestación
    this.catalogoSub = this.busquedaCodigo$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap(term => {
        const limpio = (term || '').trim();
        if (limpio.length < 2) {
          this.buscandoCatalogo = false;
          this.listaPrestacionesCatalogo = [];
          this.mostrarDropdownCatalogo = false;
          return of([]);
        }
        this.buscandoCatalogo = true;
        this.mostrarDropdownCatalogo = true;
        return this.auditoriaService.buscarPrestacionesCatalogo(limpio).pipe(
          catchError(err => {
            console.warn('Error al buscar en catálogo de prestaciones:', err);
            return of([]);
          })
        );
      })
    ).subscribe(items => {
      this.buscandoCatalogo = false;
      this.listaPrestacionesCatalogo = items || [];
      this.mostrarDropdownCatalogo = true;
      this.cdr.detectChanges();
    });

    this.inactividadService.iniciarSeguimiento();

    this.motivosService.obtenerCatalogo().subscribe();
    this.motivosSub.add(
      this.motivosService.motivosDebito$.subscribe(grupos => {
        if (grupos && grupos.length > 0) {
          this.listaMotivosAgrupados = grupos;
          this.lastColumnConfigKey = '';
          this.configurarColumnas();
          this.cdr.markForCheck();
        }
      })
    );
    this.motivosSub.add(
      this.motivosService.motivosRefactura$.subscribe(grupos => {
        if (grupos && grupos.length > 0) {
          this.listaMotivosRefacturaAgrupados = grupos;
          this.lastColumnConfigKey = '';
          this.configurarColumnas();
          this.cdr.markForCheck();
        }
      })
    );

    this.auditoriaService.obtenerConfiguracion().subscribe({
      next: (cfg) => {
        if (cfg && cfg.permitirNcConjunta !== undefined) {
          this.permitirNcConjunta = cfg.permitirNcConjunta;
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.warn('[Configuración] No se pudo obtener configuración:', err)
    });

    this.notifSub = this.notificacionService.notificacionSeleccionada$.subscribe(notif => {
      if (notif) {
        const tipo = notif.tipoDoc || 'FC';
        const letra = notif.letra || 'A';
        const puntoVenta = notif.puntoVenta ? String(notif.puntoVenta) : '';
        const numero = notif.numero ? String(notif.numero) : '';

        this.busquedaForm.patchValue({
          tipo,
          letra,
          puntoVenta,
          numero
        });
        this.actualizarValidadoresTipo(tipo);

        if (notif.tipoNotificacion === 'DOC_NO_ENCONTRADO' || notif.evento === 'DOC_NO_ENCONTRADO') {
          const docRef = `${tipo} ${letra}-${('0000' + puntoVenta).slice(-4)}-${('00000000' + numero).slice(-8)}`;
          this.docAusenteDetalle = {
            documentoCompleto: notif.documentoReferencia || docRef,
            tipo,
            letra,
            puntoVenta,
            numero,
            usuario: notif.usuario || 'Operador',
            fechaHora: notif.fechaHora,
            mensaje: notif.mensaje
          };
          this.textoCopiadoFeedback = false;
          this.modalReporteDocAusenteVisible = true;
          this.cdr.detectChanges();
        } else {
          this.onBuscar();
        }
      }
    });

    if (this.route) {
      this.routeSub = this.route.queryParams.subscribe(params => {
        const tipo = params['tipo'];
        const numero = params['numero'];
        if (tipo && numero) {
          const letra = params['letra'] || '';
          const puntoVenta = params['puntoVenta'] || '';

          const tipoUpper = String(tipo).trim().toUpperCase();
          const letraUpper = String(letra).trim().toUpperCase();
          const pvStr = puntoVenta ? String(puntoVenta).trim() : '';
          const numStr = String(numero).trim();

          this.busquedaForm.patchValue({
            tipo: tipoUpper,
            letra: letraUpper,
            puntoVenta: pvStr,
            numero: numStr
          });
          this.actualizarValidadoresTipo(tipoUpper);
          this.onBuscar();
        }
      });
    }

    this.busquedaForm.get('tipo')?.valueChanges.subscribe(tipo => {
      this.actualizarValidadoresTipo(tipo);
    });
  }

  actualizarValidadoresTipo(tipo: string | null) {
    const letraControl = this.busquedaForm.get('letra');
    const ptoVtaControl = this.busquedaForm.get('puntoVenta');

    if (tipo === 'RC') {
      letraControl?.disable({ emitEvent: false });
      letraControl?.setValue('', { emitEvent: false });
      letraControl?.clearValidators();
      letraControl?.updateValueAndValidity({ emitEvent: false });

      ptoVtaControl?.disable({ emitEvent: false });
      ptoVtaControl?.setValue('', { emitEvent: false });
      ptoVtaControl?.clearValidators();
      ptoVtaControl?.updateValueAndValidity({ emitEvent: false });
    } else {
      if (letraControl?.disabled) {
        letraControl.enable({ emitEvent: false });
      }
      letraControl?.setValidators([Validators.required, Validators.maxLength(1)]);
      letraControl?.updateValueAndValidity({ emitEvent: false });

      if (ptoVtaControl?.disabled) {
        ptoVtaControl.enable({ emitEvent: false });
      }
      ptoVtaControl?.setValidators([Validators.required, Validators.min(1)]);
      ptoVtaControl?.updateValueAndValidity({ emitEvent: false });
    }
    this.cdr.detectChanges();
  }


  /**
   * Se ejecuta UNA VEZ, después de que Angular renderizó el HTML del componente.
   * Es el momento seguro para iniciar el tour, ya que todos los selectores
   * CSS (.busqueda-section, .btn-buscar, .grilla-section) ya existen en el DOM.
   *
   * El setTimeout de 300 ms le da tiempo a AG Grid para terminar
   * su propia inicialización interna antes de que Shepherd tome el control.
   */
  ngAfterViewInit(): void {
    setTimeout(() => this.tourService.startSearchTour(), 300);
  }

  /**
   * Permite al usuario volver a reproducir el tour guiado completo por toda la plataforma
   * en cualquier momento desde el botón de la cabecera.
   */
  reproducirTourCompleto(): void {
    const tieneResultados = this.prestaciones.length > 0;
    this.tourService.startFullTour(tieneResultados);
  }

  /**
   * Cierra el panel de ayuda y desencadena la reproducción del tour guiado.
   */
  reproducirTourDesdeAyuda(): void {
    this.isHelpDrawerOpen = false;
    this.reproducirTourCompleto();
  }

  ngOnDestroy() {
    if (this.routeSub) this.routeSub.unsubscribe();
    if (this.autoguardadoSub) this.autoguardadoSub.unsubscribe();
    if (this.notifSub) this.notifSub.unsubscribe();
    if (this.catalogoSub) this.catalogoSub.unsubscribe();
    if (this.filtroConcPacienteSub) this.filtroConcPacienteSub.unsubscribe();
    if (this.themeSub) this.themeSub.unsubscribe();
    this.motivosSub.unsubscribe();
    this.inactividadService.pararSeguimiento();
  }
  debitoAceptadoMasivoSeleccionado: string = '';
  listaDebitoAceptado: string[] = ['Borrar', 'SI', 'NO'];
  private excelService = inject(ExcelExportService);
  private notificacionService = inject(NotificacionService);
  private motivosService = inject(MotivosService);
  public themeService = inject(ThemeService);
  private notifSub?: Subscription;
  private themeSub?: Subscription;
  private motivosSub: Subscription = new Subscription();


  listaMotivosAgrupados = LISTA_MOTIVOS_DEBITO;
  listaMotivosRefacturaAgrupados = LISTA_MOTIVOS_REFACTURA;
  motivoMasivoSeleccionado: string = '';
  motivoRefacturaMasivoSeleccionado: string = '';

  private mathService = inject(AuditoriaMathService);
  private gridConfigService = inject(AuditoriaGridConfigService);
  private inactividadService = inject(InactividadService);

  importeDebitadoMasivo?: number;
  importeRefacturaMasivo?: number;
  comentariosMasivo: string = '';
  comentariosDebitoMasivo: string = '';

  cargando: boolean = false;
  private fb = inject(FormBuilder);
  cdr = inject(ChangeDetectorRef);
  public authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute, { optional: true });
  private routeSub?: Subscription;

  get esAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get puedeImportarArchivoDebitos(): boolean {
    return this.authService.hasAnyRole(['ADMIN', 'OPERADOR']);
  }

  get puedeEditarPrestaciones(): boolean {
    return this.authService.hasAnyRole(['ADMIN', 'OPERADOR', 'GERENTE_DEBITOS']);
  }
  private _prestaciones: Prestacion[] = [];
  private prestacionesByIdMap: Map<number, Prestacion> = new Map();
  private _indexedPrestacionesLength: number = -1;
  get prestaciones(): Prestacion[] {
    return this._prestaciones;
  }
  set prestaciones(val: Prestacion[]) {
    this._prestaciones = Array.isArray(val) ? val : [];
    this.rebuildPrestacionesIndex();
    if (this._resumenConciliacion) {
      this.recalcularEstadoConciliacion();
    }
  }
  prestacionesFiltradas: Prestacion[] = [];
  columnaOrden: string = '';
  direccionOrden: 'asc' | 'desc' = 'asc';
  private auditoriaService = inject(AuditoriaService);

  pacientesList: string[] = [];
  profesionalesList: string[] = [];
  prestacionesList: string[] = [];
  gruposList: (string | undefined)[] = [];
  fechasList: string[] = [];

  modalAlertaVisible: boolean = false;
  modalAlertaMensaje: string = '';
  modalAlertaCallback: any = null;
  modalAlertaTipo: 'exito' | 'error' | 'peligro' | 'normal' = 'normal';
  esDocumentoNoEncontrado: boolean = false;
  enviandoNotificacionAdmin: boolean = false;
  notificacionAdminEnviada: boolean = false;
  documentoBuscadoNoEncontrado: { tipo: string; letra: string; puntoVenta: number; numero: number } | null = null;
  alertaColumnasObligatorias: string[] = [];
  alertaColumnasOpcionales: string[] = [];

  modalReporteDocAusenteVisible: boolean = false;
  docAusenteDetalle: any = null;
  textoCopiadoFeedback: boolean = false;

  modalDocumentosAsociadosVisible: boolean = false;

  filtroPaciente: string = '';
  filtroProfesional: string = '';
  filtroPrestacion: string = '';
  filtroGrupo: string = '';
  filtroFecha: string = '';
  tipoBusquedaRealizada: string = '';
  notaDeCreditoYaCreada: boolean = false; // solo se usa para ND (relación 1:1)
  notaDeDebitoYaCreada: boolean = false;  // solo se usa para ND→NC (relación 1:1)

  // Regla 1/2: listas de documentos asociados ya creados
  documentosCreadosInfo: DocumentoAsociado[] = [];
  ndsCreadasDesdeNc: DocumentoAsociado[] = [];

  // Regla 2: indica si la NC buscada es hija de una ND (true) → bloquea nueva ND
  ncEsHijaDeND: boolean = false;

  // Mantener por compatibilidad con /tiene-nc-para-nd (relación 1:1 ND→NC)
  documentoCreadoInfo: DocumentoAsociado | null = null;

  esTipoFactura(tipo?: string): boolean {
    const t = (tipo || this.tipoBusquedaRealizada || '').toUpperCase();
    return t === 'FC' || t === 'FAC' || t === 'FCE';
  }

  esTipoNotaCredito(tipo?: string): boolean {
    const t = (tipo || this.tipoBusquedaRealizada || '').toUpperCase();
    return t === 'NC' || t === 'NCE';
  }

  esTipoNotaDebito(tipo?: string): boolean {
    const t = (tipo || this.tipoBusquedaRealizada || '').toUpperCase();
    return t === 'ND' || t === 'NDE';
  }

  esTipoRecibo(tipo?: string): boolean {
    const t = (tipo || this.tipoBusquedaRealizada || '').toUpperCase();
    return t === 'RC' || t === 'REC';
  }

  soloSinMotivoDebito: boolean = false;
  soloSinMotivoRefactura: boolean = false;
  soloRefacturaSinImporte: boolean = false;
  soloValorizadas: boolean = false;
  soloSinNC: boolean = false;
  soloConDebitoAceptado: boolean = false;
  soloDebitoAceptado: boolean = false;
  soloDebitoRechazado: boolean = false;

  get hayFiltrosActivos(): boolean {
    return !!(
      this.filtroPaciente ||
      this.filtroProfesional ||
      this.filtroPrestacion ||
      this.filtroGrupo ||
      this.filtroFecha ||
      this.soloValorizadas ||
      this.soloSinMotivoDebito ||
      this.soloSinMotivoRefactura ||
      this.soloRefacturaSinImporte ||
      this.soloSinNC ||
      this.soloConDebitoAceptado ||
      this.soloDebitoAceptado ||
      this.soloDebitoRechazado
    );
  }

  get haRealizadoBusqueda(): boolean {
    return !!(
      this.tipoBusquedaRealizada ||
      this.prestaciones.length > 0 ||
      this.filasHistorialComprobantes.length > 0 ||
      this.busquedaForm.get('tipo')?.value ||
      this.busquedaForm.get('letra')?.value ||
      this.busquedaForm.get('puntoVenta')?.value ||
      this.busquedaForm.get('numero')?.value
    );
  }

  onLimpiarBusqueda(): void {
    if (this.modificadosSinGuardar.size > 0) {
      this.mostrarAlerta(
        'Tenés registros sin guardar del documento actual. Por favor, guardá los cambios antes de limpiar la búsqueda.',
        undefined,
        'peligro'
      );
      return;
    }

    // 1. Limpiar campos del formulario
    this.busquedaForm.reset({
      tipo: '',
      letra: '',
      puntoVenta: '',
      numero: ''
    });
    this.actualizarValidadoresTipo('');

    // 2. Limpiar datos del documento y resultados
    this.prestaciones = [];
    this.rebuildPrestacionesIndex();
    this.prestacionesFiltradas = [];
    this.prestacionesPaginadas = [];
    this.tipoBusquedaRealizada = '';
    this.documentosCreadosInfo = [];
    this.documentoCreadoInfo = null;
    this.notaDeCreditoYaCreada = false;
    this.notaDeDebitoYaCreada = false;
    this.ndsCreadasDesdeNc = [];
    this.ncEsHijaDeND = false;
    this.filasHistorialComprobantes = [];
    this.cantidadHistorial = 1;
    this.idCabeceraActiva = null;
    this.esTablaAjusteIva = false;
    this.filasResumenAjusteIva = [];
    this.registrosSeleccionados = [];
    this.todasSeleccionadas = false;
    this.facturasAsociadasInfo = [];
    this.modalImportarPrestacionesVisible = false;
    this.modalPrestacionExternaVisible = false;
    this.prestacionesCandidatasImportar = [];
    this.prestacionesSeleccionadasParaImportar.clear();
    this.modalConciliacionVisible = false;
    this.resumenConciliacion = null;
    this.huboCambiosManualesConciliacion = false;
    this.huellaConciliacionActiva = null;

    // 3. Limpiar filtros dinámicos
    this.limpiarEstadoFiltros();
    this.pacientesList = [];
    this.profesionalesList = [];
    this.prestacionesList = [];
    this.gruposList = [];
    this.fechasList = [];

    // 4. Limpiar totales
    this.totalFacturado = 0;
    this.totalDebitado = 0;
    this.totalCantidad = 0;
    this.totalNetoGlobal = 0;
    this.totalCoseguroGlobal = 0;
    this.totalRefacturadoGlobal = 0;
    this.cantAceptados = 0;
    this.cantDebitosSinMotivo = 0;
    this.cantRefacturasSinImporte = 0;
    this.totalDebitadoAceptado = 0;
    this.totalRefacturarRechazado = 0;

    // 5. Limpiar paginación y candados
    this.paginaActual = 1;
    this.totalPaginas = 1;
    this.modificadosSinGuardar.clear();
    this.prestacionesParaBorrar.clear();
    this.contadorTemporalManual = 1;

    this.cdr.detectChanges();
  }


  // Formatea una fecha ISO 'YYYY-MM-DD' a 'DD/MM/YYYY' sin usar el constructor Date,
  // evitando el desplazamiento de un día causado por la conversión UTC → local.
  formatearFecha(fechaIso: string): string {
    if (!fechaIso) return '';
    const [anio, mes, dia] = fechaIso.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  prestacionesPaginadas: Prestacion[] = []; // Esta es la que va a leer el HTML
  paginaActual: number = 1;
  itemsPorPagina: number = 100;
  totalPaginas: number = 1;
  cantAceptados: number = 0;
  cantDebitosSinMotivo: number = 0;
  cantRefacturasSinImporte: number = 0;
  totalDebitadoAceptado: number = 0;
  totalRefacturarRechazado: number = 0;

  totalFacturado: number = 0;
  totalDebitado: number = 0;
  totalCantidad: number = 0;
  totalNetoGlobal: number = 0;
  totalCoseguroGlobal: number = 0;
  totalRefacturadoGlobal: number = 0;

  todasSeleccionadas: boolean = false;
  registrosSeleccionados: Prestacion[] = [];

  public rowSelection: 'single' | 'multiple' = 'multiple';
  public theme = themeQuartz; // <-- Inyectamos el tema moderno acá

  // Estrategia para que las columnas se adapten al contenido o al título automáticamente
  public autoSizeStrategy: any = {
    type: 'fitCellContents'
  };

  public columnDefs: ColDef[] = []; // Ahora arranca vacío

  private rebuildPrestacionesIndex(): void {
    const mapa = new Map<number, Prestacion>();
    if (Array.isArray(this._prestaciones)) {
      for (let i = 0; i < this._prestaciones.length; i++) {
        const p = this._prestaciones[i];
        if (p && p.id != null) {
          mapa.set(Number(p.id), p);
        }
      }
      this._indexedPrestacionesLength = this._prestaciones.length;
    } else {
      this._indexedPrestacionesLength = 0;
    }
    this.prestacionesByIdMap = mapa;
  }

  private getPrestacionById(id?: number | null): Prestacion | undefined {
    if (id == null) return undefined;
    if (this._indexedPrestacionesLength !== this._prestaciones.length) {
      this.rebuildPrestacionesIndex();
    }
    return this.prestacionesByIdMap.get(Number(id));
  }

  configurarColumnas() {
    const englobante = this.debeMostrarEnglobante();
    const tieneComentariosPrevios = this.prestacionesFiltradas.some(p => p.comentarioPrevio && p.comentarioPrevio.trim() !== '');
    const tramiteFinalizado = this.idEstadoActual === 2 || !this.puedeEditarPrestaciones;
    const tieneImportadas = this.prestaciones.some(p => p.esImportada);
    const tieneManuales = this.prestaciones.some(p => p.esManual);

    const colKey = `${this.tipoBusquedaRealizada}|${englobante}|${tieneComentariosPrevios}|${tramiteFinalizado}|${tieneImportadas}|${tieneManuales}|${this.listaMotivosAgrupados.length}|${this.listaMotivosRefacturaAgrupados.length}`;
    if (this.lastColumnConfigKey === colKey && this.columnDefs && this.columnDefs.length > 0) {
      return;
    }
    this.lastColumnConfigKey = colKey;

    // Delegamos la configuración de AG-Grid al servicio
    this.columnDefs = this.gridConfigService.getConfiguracionColumnas(
      this.tipoBusquedaRealizada,
      englobante,
      tieneComentariosPrevios,
      this.listaMotivosAgrupados,
      this.listaMotivosRefacturaAgrupados,
      GroupedSelectEditor, // Pasamos el componente editor para que el servicio pueda inyectarlo
      tramiteFinalizado,
      tieneImportadas,
      (prestacion: any) => this.quitarPrestacion(prestacion),
      tieneManuales
    );
  }

  public overlayNoRowsTemplate: string = '<span class="ag-overlay-no-rows-center">Sin resultados</span>';
  public localeText: { [key: string]: string } = {
    noRowsToShow: 'Sin resultados'
  };

  // Configuración por defecto para no repetir código en cada columna
  public defaultColDef: ColDef = {
    sortable: true,
    filter: false,
    resizable: true,
    suppressMovable: false, // Permite al usuario mover las columnas de lugar
    wrapHeaderText: true,
    autoHeaderHeight: true
  };

  modalVisible: boolean = false;
  modalMensaje: string = '';
  modalAceptarCb: () => void = () => { };
  modalCancelarCb: () => void = () => { };

  modalNuevaNotaVisible: boolean = false;
  tipoNuevaNota: 'NC' | 'ND' = 'NC'; // Variable para saber qué estamos generando

  cabecerasDisponibles: any[] = [];
  cargandoCabeceras: boolean = false;
  modoIngresoManual: boolean = false;
  cabeceraSeleccionadaId: number | null = null;
  cabeceraSeleccionadaObjeto: any = null;
  idCabeceraActiva: number | null = null;

  cabecerasDisponiblesNdIva: any[] = [];
  cargandoCabecerasNdIva: boolean = false;
  modoIngresoManualNdIva: boolean = false;
  cabeceraSeleccionadaIdNdIva: number | null = null;
  cabeceraSeleccionadaNdIvaObjeto: any = null;

  mostrarRadioTipoNd: boolean = false;
  deshabilitarTipoIva: boolean = false;
  deshabilitarTipoRefactura: boolean = false;
  tooltipTipoIva: string = '';
  tooltipTipoRefactura: string = '';

  busquedaForm = this.fb.group({
    tipo: ['', Validators.required],
    letra: ['', [Validators.required, Validators.maxLength(1)]],
    puntoVenta: ['', [Validators.required, Validators.min(1)]],
    numero: ['', [Validators.required, Validators.min(1)]]
  });

  montoNetoPrestacional: number = 0;
  montoIvaPrestacionalOriginal: number = 0;
  montoIvaCalculado: number = 0;
  hasPrestacionesIvaMalFacturado: boolean = false;

  ncGuardadaExitosamente: boolean = false;
  editandoNcAjusteIva: boolean = false;
  datosNcCreada: any = null;
  netoAjusteIva: number = 0;
  montoIvaNdCalculado: number = 0;
  cargandoNdIva: boolean = false;
  deshabilitarPorAjusteIva: boolean = false;
  esTablaAjusteIva: boolean = false;
  filasResumenAjusteIva: any[] = [];
  soloCrearNdAjusteIva: boolean = false;
  filaNcParaCrearNdAjuste: any = null;
  modalHistorialVisible: boolean = false;
  filasHistorialComprobantes: any[] = [];
  mostrarAnuladosHistorial: boolean = false;

  get tieneDocumentosAnuladosHistorial(): boolean {
    return this.filasHistorialComprobantes?.some(f => !!(f.anulado || f.anulador)) ?? false;
  }

  get filasHistorialComprobantesVisibles(): any[] {
    if (!this.filasHistorialComprobantes || this.filasHistorialComprobantes.length === 0) {
      return [];
    }
    if (!this.tieneDocumentosAnuladosHistorial || this.mostrarAnuladosHistorial) {
      return this.filasHistorialComprobantes;
    }
    return this.filasHistorialComprobantes.filter(f => !f.anulado && !f.anulador);
  }

  actualizarEstadoVerAnulados(): void {
    if (!this.tieneDocumentosAnuladosHistorial) {
      this.mostrarAnuladosHistorial = false;
    } else {
      const buscadoEsAnulado = this.filasHistorialComprobantes.some(f =>
        this.esDocumentoBuscado(f) && (f.anulado || f.anulador)
      );
      this.mostrarAnuladosHistorial = buscadoEsAnulado;
    }
  }
  cantidadHistorial: number = 1;
  modalSolicitudAnulacionVisible: boolean = false;
  comprobanteASolicitarAnulacion: any = null;
  motivoSolicitudAnulacion: string = '';
  guardandoSolicitudAnulacion: boolean = false;
  solicitudesAnulacionEnviadas: Set<string> = new Set<string>();
  modalConfirmarCancelacionSolicitudVisible: boolean = false;
  comprobanteACancelarSolicitud: any = null;
  cancelandoSolicitudAnulacion: boolean = false;
  modalSolicitudReversionVisible: boolean = false;
  comprobanteASolicitarReversion: any = null;
  motivoSolicitudReversion: string = '';
  guardandoSolicitudReversion: boolean = false;
  solicitudesReversionEnviadas: Set<string> = new Set<string>();
  modalConfirmarCancelacionReversionVisible: boolean = false;
  comprobanteACancelarReversion: any = null;
  cancelandoSolicitudReversion: boolean = false;
  readonly PUNTOS_VENTA_CONTABLES_PERMITIDOS: number[] = [30, 31, 32, 36, 53];
  permitirNcConjunta: boolean = true;
  tieneAjusteIvaNcConjunta: boolean = false;
  tieneNdAjusteIvaCreada: boolean = false;
  facturasAsociadasInfo: DocumentoAsociado[] = [];

  importarFacturaForm = this.fb.group({
    tipo: ['FC', Validators.required],
    letra: ['', [Validators.required, Validators.maxLength(1)]],
    puntoVenta: ['', [Validators.required, Validators.min(1)]],
    numero: ['', [Validators.required, Validators.min(1)]]
  });

  modalPrestacionExternaVisible: boolean = false;
  agregandoPrestacionExterna: boolean = false;
  contadorTemporalManual: number = 1;
  prestacionExternaForm = this.fb.group({
    paciente: ['', [Validators.required, Validators.maxLength(150)]],
    pacienteNoEspecificado: [false],
    cobertura: ['', [Validators.required, Validators.maxLength(100)]],
    plan: [''],
    carnet: [''],
    codigo: ['', [Validators.required, Validators.maxLength(50)]],
    descripcion: ['', [Validators.required, Validators.maxLength(250)]],
    fecha: [this.obtenerFechaHoy(), Validators.required],
    cantidad: [1, [Validators.required, Validators.min(1)]],
    importeDebitado: ['', [Validators.required, Validators.min(0.01)]],
    debitoAceptado: ['NO'],
    motivoDebito: [''],
    motivoRefactura: ['']
  });
  // Autocompletado de Código de Prestación en Modal Externa
  busquedaCodigo$ = new Subject<string>();
  listaPrestacionesCatalogo: PrestacionCatalogo[] = [];
  buscandoCatalogo: boolean = false;
  mostrarDropdownCatalogo: boolean = false;
  descripcionPrestacionBloqueada: boolean = false;
  private catalogoSub?: Subscription;

  modalImportarPrestacionesVisible: boolean = false;
  cargandoImportacion: boolean = false;
  prestacionesCandidatasImportar: Prestacion[] = [];
  prestacionesCandidatasFiltradas: Prestacion[] = [];
  prestacionesSeleccionadasParaImportar: Set<number> = new Set();
  facturaCandidataInfo: string = '';
  idPrestacionSugeridaImportar: number | null = null;
  todasCandidatasSeleccionadas: boolean = false;
  errorBusquedaImportacion: string = '';
  columnaOrdenModal: string = '';
  direccionOrdenModal: 'asc' | 'desc' = 'asc';

  // Filtros dinámicos en el modal de importación
  filtroModalPaciente: string = '';
  filtroModalProfesional: string = '';
  filtroModalPrestacion: string = '';
  filtroModalGrupo: string = '';
  filtroModalFecha: string = '';

  modalPacientesList: string[] = [];
  modalProfesionalesList: string[] = [];
  modalPrestacionesList: string[] = [];
  modalGruposList: string[] = [];
  modalFechasList: string[] = [];

  // --- NUEVA FUNCIONALIDAD: CONCILIACIÓN DE ARCHIVOS DE DÉBITOS ---
  modalConciliacionVisible: boolean = false;
  procesandoArchivoDebitos: boolean = false;
  descargandoPlantillaDebitos: boolean = false;
  private _resumenConciliacion: ResumenConciliacionDebitos | null = null;
  get resumenConciliacion(): ResumenConciliacionDebitos | null {
    return this._resumenConciliacion;
  }
  set resumenConciliacion(val: ResumenConciliacionDebitos | null) {
    this._resumenConciliacion = val;
    this._concTextoNormPorItem.clear();
    if (val?.items) {
      for (let i = 0; i < val.items.length; i++) {
        const it = val.items[i];
        this._concTextoNormPorItem.set(it.idTemporal, {
          pac: this.normalizarTextoFiltroConciliacion(it.paciente || 'Sin nombre'),
          soc: this.normalizarTextoFiltroConciliacion(it.socio || '')
        });
      }
    }
    this.recalcularEstadoConciliacion();
  }
  huboCambiosManualesConciliacion: boolean = false;
  filtroEstadoConciliacion: 'TODAS' | 'MATCH' | 'NO_MATCH' | 'AMBIGUO' | 'NO_ENCONTRADO' | 'MOTIVO_INVALIDO' | 'SIN_MOTIVO' | 'SIN_MOTIVO_REFACTURA' | 'CON_MOTIVO_REFACTURA' = 'TODAS';
  readonly FILTRO_CONCILIACION_SIN_MOTIVO = '__SIN_MOTIVO__';
  filtroConciliacionPaciente: string = '';
  filtroConcPacienteInput: string = '';
  filtroConciliacionFecha: string = '';
  filtroConciliacionPractica: string = '';
  filtroConciliacionMotivo: string = '';
  columnaOrdenConciliacion: string = '';
  direccionOrdenConciliacion: 'asc' | 'desc' = 'asc';
  private lastColumnConfigKey: string = '';
  private _concTextoNormPorItem: Map<string, { pac: string; soc: string }> = new Map();
  private _concBaseItemsRef: DebitoConciliadoItem[] | null = null;
  private _concBaseCacheKey: string = '';
  private _concBaseItemsCache: DebitoConciliadoItem[] = [];
  private _concOpcionesFechaCacheKey: string = '';
  private _concOpcionesFechaCache: string[] = [];
  private _concOpcionesPracticaCacheKey: string = '';
  private _concOpcionesPracticaCache: { value: string; label: string }[] = [];
  private _concOpcionesMotivoCacheKey: string = '';
  private _concOpcionesMotivoCache: string[] = [];
  private _concFiltradosCacheKey: string = '';
  private _concFiltradosCache: DebitoConciliadoItem[] = [];
  private _concPaginadosCacheKey: string = '';
  private _concPaginadosCache: DebitoConciliadoItem[] = [];
  private _concVersionMotivos: number = 0;

  // Caché precalculada para vistas y toolbars de conciliación (O(1) en template)
  concTotalesMonetarios: {
    matcheado: number;
    pendiente: number;
    totalArchivo: number;
    diferenciaCuadratura: number | null;
    tieneAlertaCuadratura: boolean;
  } = { matcheado: 0, pendiente: 0, totalArchivo: 0, diferenciaCuadratura: null, tieneAlertaCuadratura: false };
  concContextoFactura: { totalPrestaciones: number; conNcPrevia: number; conDebitoPrevioSinNc: number } = {
    totalPrestaciones: 0, conNcPrevia: 0, conDebitoPrevioSinNc: 0
  };
  concResumenColisiones: { totalColisiones: number; conNcPrevia: number; conDebitoPrevio: number } = {
    totalColisiones: 0, conNcPrevia: 0, conDebitoPrevio: 0
  };
  concCantidadMatchesAplicables: number = 0;
  concCantidadEmparejadas: number = 0;
  concCantidadAmbiguas: number = 0;
  concCantidadSinEmparejar: number = 0;
  concCantidadErroresReporte: number = 0;
  concCantidadSinMotivo: number = 0;
  concCantidadSinMotivoRefactura: number = 0;
  concCantidadConMotivoRefactura: number = 0;
  concCantidadCodigosInvalidos: number = 0;
  concCantidadTotalConSugerenciaPendientes: number = 0;
  concCantidadSeleccionadasConSugerencia: number = 0;
  concTodosFiltradosSeleccionados: boolean = false;
  concColisionPorItem: Map<string, {
    tieneColision: boolean;
    tieneNcPrevia: boolean;
    ncTexto: string;
    tieneDebitoPrevio: boolean;
    importeDebitoPrevio: number;
  }> = new Map();
  concIdsBloqueadasSet: Set<number> = new Set();
  sugIdsSeleccionadasSet: Set<number> = new Set();
  sugAmbsOtroDebitoSet: Set<number> = new Set();

  // Paginación clásica por páginas en conciliación y lazy popover
  paginaConciliacion: number = 1;
  itemsPorPaginaConciliacion: number = 100;
  readonly opcionesItemsPorPaginaConciliacion: number[] = [50, 100, 200];
  totalFiltradosConciliacion: number = 0;
  totalPaginasConciliacion: number = 1;
  paginasVisiblesConciliacion: number[] = [1];
  rangoInicioConciliacion: number = 0;
  rangoFinConciliacion: number = 0;
  hoveredConcItemId: string | null = null;
  private filtroConcPaciente$ = new Subject<string>();
  private filtroConcPacienteSub?: Subscription;
  itemsConciliacionSeleccionados: Set<string> = new Set();
  itemConciliacionEnEspera: DebitoConciliadoItem | null = null;
  private huellaConciliacionActiva: {
    sha256Archivo: string;
    sha256Contenido: string;
    nombreArchivo: string;
    totalDebitado: number;
    cantidadItems: number;
    idsPrestaciones: Set<number>;
  } | null = null;

  // Edición de Motivo Homologado en Conciliación (inline, masiva y en Ver detalles)
  itemEditandoMotivoConcId: string | null = null;
  motivoInlineTemporal: string = '';
  itemEditandoMotivoRefConcId: string | null = null;
  motivoRefInlineTemporal: string = '';
  propagacionMotivoBanner: {
    idTemporalSource: string;
    motivoOriginalNorm: string;
    motivoOriginalTexto: string;
    motivoHomologado: string;
    cantidadSimilares: number;
    puedeRecordarCobertura: boolean;
    guardadoEnCobertura?: boolean;
    propagado?: boolean;
  } | null = null;
  mostrarBarraMotivoMasivoConc: boolean = false;
  motivoMasivoConcSeleccionado: string = '';
  recordarHomologacionMotivoMasivo: boolean = false;
  motivoDetalleSeleccionado: string = '';
  recordarHomologacionMotivoDetalle: boolean = false;

  // Modal de Selección de Prestación de la Misma Factura (Discrepancia de fechas)
  modalSugerenciasMismaFacturaVisible: boolean = false;
  itemConciliacionParaSugerencias: DebitoConciliadoItem | null = null;
  candidataMismaFacturaSeleccionada: CandidataMismaFactura | null = null;
  candidatasMismaFacturaSeleccionadas: CandidataMismaFactura[] = [];
  importesProrrateoSugerencias: Record<number, number> = {};
  prorrateoEditadoManualSugerencias: boolean = false;
  filtroSugerenciasCodigo: string = '';
  filtroSugerenciasDescripcion: string = '';
  columnaOrdenSugerencias: string = '';
  direccionOrdenSugerencias: 'asc' | 'desc' = 'asc';

  // Modal de Búsqueda Manual de Prestaciones en la Factura Actual
  modalBuscarEnFacturaActualVisible: boolean = false;
  itemConciliacionParaFacturaActual: DebitoConciliadoItem | null = null;
  filtroTextoFacturaActual: string = '';
  modoReeleccionFacturaActual: boolean = false;
  soloDisponiblesFacturaActual: boolean = false;
  candidatasFacturaActual: CandidataFacturaActualItem[] = [];
  candidatasFacturaActualFiltradasCache: CandidataFacturaActualItem[] = [];
  candidatasFacturaActualVisiblesCache: CandidataFacturaActualItem[] = [];
  private _facturaActualFilterCacheKey: string = '';
  readonly LOTE_RENDER_FACTURA_ACTUAL = 100;
  limiteRenderFacturaActual: number = 100;
  candidataFacturaActualSeleccionada: CandidataFacturaActualItem | null = null;
  candidatasFacturaActualSeleccionadas: CandidataFacturaActualItem[] = [];
  private _idsSeleccionadosFacturaActual: Set<number> = new Set();
  importesProrrateoFacturaActual: Record<number, number> = {};
  prorrateoEditadoManualFacturaActual: boolean = false;
  recordarEquivalenciaCodigo: boolean = false;

  // Modal Anidado de Detalle (sobre el modal de conciliación)
  modalDetalleConciliacionVisible: boolean = false;
  itemDetalleConciliacion: DebitoConciliadoItem | null = null;

  // Modal de Comparación Rápida desde Hover en botón Vincular
  modalComparacionVincularVisible: boolean = false;
  itemConciliacionParaComparar: DebitoConciliadoItem | null = null;
  candidatasParaComparar: CandidataMismaFactura[] = [];
  indiceCandidataComparacion: number = 0;
  motivoComparacionSeleccionado: string = '';
  recordarEquivalenciaCodigoComparacion: boolean = false;
  recordarHomologacionMotivoComparacion: boolean = false;

  obtenerFechaHoy(): string {
    return new Date().toISOString().split('T')[0];
  }

  nuevaNotaForm = this.fb.group({
    tipo: ['', Validators.required],
    letra: ['', [Validators.required, Validators.maxLength(1)]],
    puntoVenta: ['', [Validators.required, Validators.min(1)]],
    numero: ['', [Validators.required, Validators.min(1)]],
    fecha: ['', Validators.required],
    tipoNc: ['Refactura'],
    subtipoIva: [''],
    netoNc: [null as number | null],
    porcIva: [null as number | null],
    ivaNc: [null as number | null],
    tipoNd: [''],
    importeNd: [null as number | null]
  });

  nuevaNotaDebitoIvaForm = this.fb.group({
    tipo: ['ND', Validators.required],
    letra: ['', [Validators.required, Validators.maxLength(1)]],
    puntoVenta: ['', [Validators.required, Validators.min(1)]],
    numero: ['', [Validators.required, Validators.min(1)]],
    fecha: [this.obtenerFechaHoy(), Validators.required],
    netoNd: [null as number | null],
    porcIva: [null as number | null, Validators.required],
    ivaNd: [null as number | null]
  });

  calcularTotalesIvaPrestacional() {
    const prestIvaMalFacturado = this.prestaciones.filter(
      p => p.motivoDebito && p.motivoDebito.trim().toLowerCase() === 'iva mal facturado'
    );
    this.hasPrestacionesIvaMalFacturado = prestIvaMalFacturado.length > 0;
    this.montoNetoPrestacional = prestIvaMalFacturado.reduce((sum, p) => sum + (p.totalNeto || 0), 0);
    this.montoIvaPrestacionalOriginal = prestIvaMalFacturado.reduce((sum, p) => sum + this.obtenerMontoIva(p), 0);

    const porc = this.nuevaNotaForm.get('porcIva')?.value;
    if (porc !== null && porc !== undefined && String(porc) !== '') {
      this.montoIvaCalculado = Number((this.montoNetoPrestacional * (Number(porc) / 100)).toFixed(2));
    } else {
      this.montoIvaCalculado = Number(this.montoIvaPrestacionalOriginal.toFixed(2));
    }
    this.nuevaNotaForm.patchValue({ ivaNc: this.montoIvaCalculado }, { emitEvent: false });

    if (!this.hasPrestacionesIvaMalFacturado) {
      this.nuevaNotaForm.get('subtipoIva')?.setErrors({ sinIvaMalFacturado: true });
    } else {
      this.nuevaNotaForm.get('subtipoIva')?.setErrors(null);
    }
    if (!this.cabeceraSeleccionadaNdIvaObjeto && !this.modoIngresoManualNdIva) {
      this.netoAjusteIva = this.montoNetoPrestacional;
    }
    this.onPorcIvaNdChange();
    this.cdr.detectChanges();
  }

  onRadioOptionClick(event: MouseEvent, opcion: string) {
    if ((opcion === 'Por ajuste de IVA' || opcion === 'Prestacional y Ajuste de IVA') && this.deshabilitarPorAjusteIva) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  onTipoNcChange() {
    const tipoNc = this.nuevaNotaForm.get('tipoNc')?.value;

    if (this.deshabilitarPorAjusteIva && (tipoNc === 'Por ajuste de IVA' || tipoNc === 'Prestacional y Ajuste de IVA')) {
      this.nuevaNotaForm.patchValue({ tipoNc: 'Refactura' });
      this.cdr.detectChanges();
      return;
    }

    if (tipoNc === 'Por ajuste de IVA') {
      this.cargarCabecerasDisponiblesNdIva();
      this.nuevaNotaForm.get('subtipoIva')?.setValidators([Validators.required]);
      this.nuevaNotaForm.patchValue({ subtipoIva: '', netoNc: null, porcIva: null, ivaNc: null });
      this.nuevaNotaForm.get('subtipoIva')?.updateValueAndValidity();
      this.onSubtipoIvaChange();
    } else if (tipoNc === 'Prestacional y Ajuste de IVA') {
      this.nuevaNotaForm.get('subtipoIva')?.clearValidators();
      this.nuevaNotaForm.patchValue({ subtipoIva: 'No prestacional', netoNc: null, porcIva: null, ivaNc: null });
      this.nuevaNotaForm.get('subtipoIva')?.updateValueAndValidity();
      this.nuevaNotaForm.get('netoNc')?.setValidators([Validators.required, Validators.min(0.01)]);
      this.nuevaNotaForm.get('porcIva')?.setValidators([Validators.required]);
      this.nuevaNotaForm.get('netoNc')?.updateValueAndValidity();
      this.nuevaNotaForm.get('porcIva')?.updateValueAndValidity();
    } else {
      // Refactura
      this.nuevaNotaForm.get('subtipoIva')?.clearValidators();
      this.nuevaNotaForm.get('netoNc')?.clearValidators();
      this.nuevaNotaForm.get('porcIva')?.clearValidators();
      this.nuevaNotaForm.patchValue({ subtipoIva: '', netoNc: null, porcIva: null, ivaNc: null });
      this.nuevaNotaForm.get('subtipoIva')?.updateValueAndValidity();
      this.nuevaNotaForm.get('netoNc')?.updateValueAndValidity();
      this.nuevaNotaForm.get('porcIva')?.updateValueAndValidity();
    }
    this.cdr.detectChanges();
  }

  onSubtipoIvaChange() {
    const subtipoIva = this.nuevaNotaForm.get('subtipoIva')?.value;
    const netoCtrl = this.nuevaNotaForm.get('netoNc');
    const porcCtrl = this.nuevaNotaForm.get('porcIva');

    if (subtipoIva === 'No prestacional' || this.nuevaNotaForm.get('tipoNc')?.value === 'Prestacional y Ajuste de IVA') {
      this.nuevaNotaForm.get('subtipoIva')?.setErrors(null);
      netoCtrl?.setValidators([Validators.required, Validators.min(0.01)]);
      porcCtrl?.setValidators([Validators.required]);
      this.onNetoManualChange();
    } else if (subtipoIva === 'Prestacional') {
      netoCtrl?.clearValidators();
      netoCtrl?.setValue(null);
      porcCtrl?.clearValidators();
      this.calcularTotalesIvaPrestacional();
    } else {
      this.nuevaNotaForm.get('subtipoIva')?.setErrors(null);
      netoCtrl?.clearValidators();
      netoCtrl?.setValue(null);
      porcCtrl?.clearValidators();
      this.nuevaNotaForm.patchValue({ porcIva: null, ivaNc: null });
    }
    netoCtrl?.updateValueAndValidity();
    porcCtrl?.updateValueAndValidity();
    this.cdr.detectChanges();
  }

  onNetoManualChange() {
    const neto = Number(this.nuevaNotaForm.get('netoNc')?.value) || 0;
    const porcVal = this.nuevaNotaForm.get('porcIva')?.value;
    if (neto > 0 && porcVal !== null && porcVal !== undefined && String(porcVal) !== '') {
      const ivaCalc = Number((neto * (Number(porcVal) / 100)).toFixed(2));
      this.nuevaNotaForm.patchValue({ ivaNc: ivaCalc }, { emitEvent: false });
      this.montoIvaCalculado = ivaCalc;
    } else {
      this.nuevaNotaForm.patchValue({ ivaNc: null }, { emitEvent: false });
      this.montoIvaCalculado = 0;
    }
    if (!this.cabeceraSeleccionadaNdIvaObjeto && !this.modoIngresoManualNdIva) {
      this.netoAjusteIva = neto;
    }
    this.onPorcIvaNdChange();
    this.cdr.detectChanges();
  }

  esPorcIvaDeshabilitadoEnNc(porc: number): boolean {
    if (this.nuevaNotaForm.get('tipoNc')?.value !== 'Por ajuste de IVA') return false;
    if (this.nuevaNotaForm.get('subtipoIva')?.value !== 'No prestacional') return false;
    const porcNd = this.nuevaNotaDebitoIvaForm.get('porcIva')?.value;
    return porcNd !== null && porcNd !== undefined && Number(porcNd) === porc;
  }

  esPorcIvaDeshabilitadoEnNd(porc: number): boolean {
    if (this.nuevaNotaForm.get('tipoNc')?.value !== 'Por ajuste de IVA') return false;
    if (this.nuevaNotaForm.get('subtipoIva')?.value !== 'No prestacional') return false;
    const porcNc = this.nuevaNotaForm.get('porcIva')?.value;
    return porcNc !== null && porcNc !== undefined && Number(porcNc) === porc;
  }

  prevenirClickSiDeshabilitado(event: MouseEvent, deshabilitado: boolean) {
    if (deshabilitado) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  onPorcIvaNdChange() {
    const subtipoIva = this.nuevaNotaForm.get('subtipoIva')?.value;
    const porcNd = this.nuevaNotaDebitoIvaForm.get('porcIva')?.value;
    const porcNc = this.nuevaNotaForm.get('porcIva')?.value;

    if (subtipoIva === 'No prestacional' && porcNd !== null && porcNd !== undefined && porcNc !== null && porcNc !== undefined && Number(porcNd) === Number(porcNc)) {
      // Bloqueamos la selección del mismo porcentaje que tiene NC
      this.nuevaNotaDebitoIvaForm.patchValue({ porcIva: null }, { emitEvent: false });
      this.montoIvaNdCalculado = 0;
      this.nuevaNotaDebitoIvaForm.patchValue({ ivaNd: 0 }, { emitEvent: false });
      this.cdr.detectChanges();
      return;
    }

    if (!this.modoIngresoManualNdIva && this.cabeceraSeleccionadaNdIvaObjeto) {
      // Caso 1: ND seleccionada de la lista -> Se calcula desglosando el DEBE de la ND
      const debe = Number(this.cabeceraSeleccionadaNdIvaObjeto.debe) || 0;
      if (debe > 0 && porcNd !== null && porcNd !== undefined && String(porcNd) !== '') {
        const factor = 1 + (Number(porcNd) / 100);
        this.netoAjusteIva = Number((debe / factor).toFixed(2));
        this.montoIvaNdCalculado = Number((debe - this.netoAjusteIva).toFixed(2));
      } else {
        this.montoIvaNdCalculado = 0;
        this.netoAjusteIva = debe;
      }
      this.nuevaNotaDebitoIvaForm.patchValue({ netoNd: this.netoAjusteIva, ivaNd: this.montoIvaNdCalculado }, { emitEvent: false });
    } else if (this.modoIngresoManualNdIva) {
      // Caso 2: ND ingresada manualmente -> Se calcula a partir del neto manual ingresado
      const netoManual = Number(this.nuevaNotaDebitoIvaForm.get('netoNd')?.value) || 0;
      this.netoAjusteIva = netoManual;
      if (netoManual > 0 && porcNd !== null && porcNd !== undefined && String(porcNd) !== '') {
        this.montoIvaNdCalculado = Number((netoManual * (Number(porcNd) / 100)).toFixed(2));
      } else {
        this.montoIvaNdCalculado = 0;
      }
      this.nuevaNotaDebitoIvaForm.patchValue({ ivaNd: this.montoIvaNdCalculado }, { emitEvent: false });
    } else {
      if (this.netoAjusteIva > 0 && porcNd !== null && porcNd !== undefined && String(porcNd) !== '') {
        this.montoIvaNdCalculado = Number((this.netoAjusteIva * (Number(porcNd) / 100)).toFixed(2));
      } else {
        this.montoIvaNdCalculado = 0;
      }
      this.nuevaNotaDebitoIvaForm.patchValue({ ivaNd: this.montoIvaNdCalculado }, { emitEvent: false });
    }
    this.cdr.detectChanges();
  }

  onNetoManualNdChange() {
    const netoManual = Number(this.nuevaNotaDebitoIvaForm.get('netoNd')?.value) || 0;
    this.netoAjusteIva = netoManual;
    const porcNd = this.nuevaNotaDebitoIvaForm.get('porcIva')?.value;
    if (netoManual > 0 && porcNd !== null && porcNd !== undefined && String(porcNd) !== '') {
      this.montoIvaNdCalculado = Number((netoManual * (Number(porcNd) / 100)).toFixed(2));
    } else {
      this.montoIvaNdCalculado = 0;
    }
    this.nuevaNotaDebitoIvaForm.patchValue({ ivaNd: this.montoIvaNdCalculado }, { emitEvent: false });
    this.cdr.detectChanges();
  }

  iniciarEdicionNcAjusteIva() {
    this.editandoNcAjusteIva = true;
    this.nuevaNotaForm.enable();
    this.nuevaNotaDebitoIvaForm.disable();
    this.cdr.detectChanges();
  }

  cancelarEdicionNcAjusteIva() {
    if (this.datosNcCreada) {
      this.nuevaNotaForm.patchValue(this.datosNcCreada);
      this.onNetoManualChange();
    }
    this.editandoNcAjusteIva = false;
    this.nuevaNotaForm.disable();
    this.nuevaNotaDebitoIvaForm.enable();
    this.cdr.detectChanges();
  }

  guardarEdicionNcAjusteIva() {
    if (this.idEstadoActual === 2) {
      this.mostrarAlerta('El trámite se encuentra finalizado. Debe reabrir el trámite para poder modificar un comprobante.', undefined, 'peligro');
      return;
    }

    if (this.nuevaNotaForm.invalid) {
      this.nuevaNotaForm.markAllAsTouched();
      this.mostrarAlerta('Por favor, completá todos los campos requeridos de la Nota de Crédito.', undefined, 'error');
      return;
    }

    const f = this.busquedaForm.value;
    const datosNotaForm: any = { ...this.nuevaNotaForm.getRawValue() };
    datosNotaForm.letra = datosNotaForm.letra ? datosNotaForm.letra.toUpperCase() : '';
    if (datosNotaForm.subtipoIva === 'No prestacional') {
      datosNotaForm.neto = datosNotaForm.netoNc;
      datosNotaForm.iva = datosNotaForm.ivaNc;
    } else {
      datosNotaForm.neto = this.montoNetoPrestacional;
      datosNotaForm.iva = this.montoIvaCalculado;
    }

    const payload = {
      origen: this.tipoBusquedaRealizada,
      usuario: this.authService.obtenerUsuario(),
      letraOriginal: f.letra,
      ptovtaOriginal: f.puntoVenta,
      numeroOriginal: f.numero,
      datosNota: datosNotaForm,
      registros: []
    };

    this.cargando = true;
    this.auditoriaService.editarNcAjusteIva(payload).subscribe({
      next: () => {
        this.cargando = false;
        this.editandoNcAjusteIva = false;
        this.datosNcCreada = datosNotaForm;
        this.netoAjusteIva = Number(datosNotaForm.netoNc) || 0;
        this.onPorcIvaNdChange();

        this.nuevaNotaForm.disable();
        this.nuevaNotaDebitoIvaForm.enable();

        if (this.busquedaForm.valid) {
          this.cargarHistorialComprobantes(f.tipo || 'FC', f.letra || '', f.puntoVenta || '', f.numero || '');
        }

        this.mostrarAlerta('¡Nota de Crédito por Ajuste de IVA modificada con éxito!', undefined, 'exito');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando = false;
        const mensajeServer = err.error?.message || err.error?.mensaje || 'Error al actualizar la Nota de Crédito.';
        this.mostrarAlerta(mensajeServer, undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  abrirModalImportarPrestaciones(datosIniciales?: {
    tipo?: string;
    letra?: string;
    puntoVenta?: string | number;
    numero?: string | number;
    idPrestacionSugerida?: number | null;
  }): boolean {
    if (!this.puedeEditarPrestaciones) {
      return false;
    }
    if (this.idEstadoActual === 2) {
      this.mostrarAlerta('El trámite se encuentra finalizado. Debe reabrir el trámite para poder importar prestaciones.', undefined, 'peligro');
      return false;
    }
    this.importarFacturaForm.reset({
      tipo: (datosIniciales?.tipo || 'FC').toUpperCase(),
      letra: (datosIniciales?.letra || '').toUpperCase(),
      puntoVenta: datosIniciales?.puntoVenta != null && datosIniciales.puntoVenta !== '' ? String(datosIniciales.puntoVenta) : '',
      numero: datosIniciales?.numero != null && datosIniciales.numero !== '' ? String(datosIniciales.numero) : ''
    });
    this.idPrestacionSugeridaImportar = datosIniciales?.idPrestacionSugerida != null
      ? Number(datosIniciales.idPrestacionSugerida)
      : null;
    this.prestacionesCandidatasImportar = [];
    this.prestacionesCandidatasFiltradas = [];
    this.prestacionesSeleccionadasParaImportar.clear();
    this.facturaCandidataInfo = '';
    this.todasCandidatasSeleccionadas = false;
    this.errorBusquedaImportacion = '';
    this.columnaOrdenModal = '';
    this.direccionOrdenModal = 'asc';
    this.resetFiltrosModal();
    this.modalImportarPrestacionesVisible = true;
    this.cdr.detectChanges();
    return true;
  }

  cerrarModalImportarPrestaciones(): void {
    this.modalImportarPrestacionesVisible = false;
    this.itemConciliacionEnEspera = null;
    this.idPrestacionSugeridaImportar = null;
    this.prestacionesCandidatasImportar = [];
    this.prestacionesCandidatasFiltradas = [];
    this.prestacionesSeleccionadasParaImportar.clear();
    this.columnaOrdenModal = '';
    this.direccionOrdenModal = 'asc';
    this.resetFiltrosModal();
    this.cdr.detectChanges();
  }

  esPrestacionSugeridaImportar(p?: Prestacion | null): boolean {
    return this.idPrestacionSugeridaImportar != null &&
      p?.id != null &&
      Number(p.id) === Number(this.idPrestacionSugeridaImportar);
  }

  get prestacionSugeridaEnModal(): Prestacion | null {
    if (this.idPrestacionSugeridaImportar == null) return null;
    return this.prestacionesCandidatasImportar.find(p => this.esPrestacionSugeridaImportar(p)) ?? null;
  }

  prepararFiltrosModal(datos: Prestacion[]): void {
    this.modalPacientesList = [...new Set(datos.map(p => p.paciente).filter((x): x is string => !!x))].sort();
    this.modalProfesionalesList = [...new Set(datos.map(p => p.medico).filter((x): x is string => !!x))].sort();
    this.modalPrestacionesList = [...new Set(datos.map(p => p.codigo).filter((x): x is string => !!x))].sort();
    this.modalGruposList = [...new Set(datos.map(p => p.grupomodulo).filter((x): x is string => !!x))].sort();
    this.modalFechasList = [...new Set(datos.map(p => p.fecha).filter((x): x is string => !!x))].sort();
  }

  tieneNcPrevia(p?: Prestacion | null): boolean {
    return !!p && p.ncNumero != null && Number(p.ncNumero) > 0;
  }

  formatearNcPrevia(p?: Prestacion | null): string {
    if (!this.tieneNcPrevia(p)) return '';
    const tipo = (p!.ncTipo || 'NC').trim().toUpperCase();
    const letra = (p!.ncLetra || '').trim().toUpperCase();
    const pto = ('0000' + (p!.ncPtoVenta || 0)).slice(-4);
    const num = ('00000000' + (p!.ncNumero || 0)).slice(-8);
    return letra ? `${tipo} ${letra}-${pto}-${num}` : `${tipo} ${pto}-${num}`;
  }

  get cantidadCandidatasConNcPrevia(): number {
    return this.prestacionesCandidatasImportar.filter(p => this.tieneNcPrevia(p)).length;
  }

  get cantidadCandidatasDisponiblesImportar(): number {
    return this.prestacionesCandidatasImportar.filter(p => !this.tieneNcPrevia(p)).length;
  }

  get cantidadCandidatasDisponiblesFiltradas(): number {
    return this.prestacionesCandidatasFiltradas.filter(p => !this.tieneNcPrevia(p)).length;
  }

  aplicarFiltrosModal(): void {
    this.prestacionesCandidatasFiltradas = this.prestacionesCandidatasImportar.filter(p => {
      const coincidePaciente = !this.filtroModalPaciente || p.paciente === this.filtroModalPaciente;
      const coincideProfesional = !this.filtroModalProfesional || p.medico === this.filtroModalProfesional;
      const coincidePrestacion = !this.filtroModalPrestacion || p.codigo === this.filtroModalPrestacion;
      const coincideGrupo = !this.filtroModalGrupo || p.grupomodulo === this.filtroModalGrupo;
      const coincideFecha = !this.filtroModalFecha || p.fecha === this.filtroModalFecha;
      return coincidePaciente && coincideProfesional && coincidePrestacion && coincideGrupo && coincideFecha;
    });

    if (this.columnaOrdenModal) {
      this.aplicarOrdenamientoModal();
    }

    const seleccionables = this.prestacionesCandidatasFiltradas.filter(p => p.id != null && !this.tieneNcPrevia(p));
    this.todasCandidatasSeleccionadas = seleccionables.length > 0 &&
      seleccionables.every(p => this.prestacionesSeleccionadasParaImportar.has(p.id!));
    this.cdr.detectChanges();
  }

  limpiarFiltroModal(campo: string): void {
    switch (campo) {
      case 'paciente': this.filtroModalPaciente = ''; break;
      case 'profesional': this.filtroModalProfesional = ''; break;
      case 'prestacion': this.filtroModalPrestacion = ''; break;
      case 'grupo': this.filtroModalGrupo = ''; break;
      case 'fecha': this.filtroModalFecha = ''; break;
    }
    this.aplicarFiltrosModal();
  }

  resetFiltrosModal(): void {
    this.filtroModalPaciente = '';
    this.filtroModalProfesional = '';
    this.filtroModalPrestacion = '';
    this.filtroModalGrupo = '';
    this.filtroModalFecha = '';
    this.aplicarFiltrosModal();
  }

  tieneFiltrosModalActivos(): boolean {
    return !!(this.filtroModalPaciente || this.filtroModalProfesional || this.filtroModalPrestacion || this.filtroModalGrupo || this.filtroModalFecha);
  }

  ordenarModal(columna: string): void {
    if (this.columnaOrdenModal === columna) {
      this.direccionOrdenModal = this.direccionOrdenModal === 'asc' ? 'desc' : 'asc';
    } else {
      this.columnaOrdenModal = columna;
      this.direccionOrdenModal = 'asc';
    }
    this.aplicarOrdenamientoModal();
    this.cdr.detectChanges();
  }

  aplicarOrdenamientoModal(): void {
    if (!this.columnaOrdenModal) return;
    const col = this.columnaOrdenModal;
    const dir = this.direccionOrdenModal === 'asc' ? 1 : -1;

    this.prestacionesCandidatasFiltradas.sort((a, b) => {
      const aEsSugerida = this.esPrestacionSugeridaImportar(a);
      const bEsSugerida = this.esPrestacionSugeridaImportar(b);
      if (aEsSugerida !== bEsSugerida) {
        return aEsSugerida ? -1 : 1;
      }

      let valA: any;
      let valB: any;

      switch (col) {
        case 'paciente':
          valA = a.paciente ?? '';
          valB = b.paciente ?? '';
          return valA.localeCompare(valB, 'es', { sensitivity: 'base' }) * dir;
        case 'medico':
          valA = a.medico || a.efector || '';
          valB = b.medico || b.efector || '';
          return valA.localeCompare(valB, 'es', { sensitivity: 'base' }) * dir;
        case 'codigo':
          valA = a.codigo ?? '';
          valB = b.codigo ?? '';
          return valA.localeCompare(valB, 'es', { numeric: true, sensitivity: 'base' }) * dir;
        case 'descripcion':
          valA = a.descripcion ?? '';
          valB = b.descripcion ?? '';
          return valA.localeCompare(valB, 'es', { sensitivity: 'base' }) * dir;
        case 'cantidad':
          valA = a.cantidad ?? 0;
          valB = b.cantidad ?? 0;
          return (valA - valB) * dir;
        case 'fecha':
          valA = a.fecha ? new Date(a.fecha).getTime() : 0;
          valB = b.fecha ? new Date(b.fecha).getTime() : 0;
          return (valA - valB) * dir;
        case 'totalNeto':
          valA = a.totalNeto ?? 0;
          valB = b.totalNeto ?? 0;
          return (valA - valB) * dir;
        case 'total':
          valA = a.total ?? 0;
          valB = b.total ?? 0;
          return (valA - valB) * dir;
        default:
          return 0;
      }
    });
  }

  getIconoModal(col: string): string {
    if (this.columnaOrdenModal === col) {
      return this.direccionOrdenModal === 'asc' ? '▲' : '▼';
    }
    return '↕';
  }

  buscarFacturaParaImportar(): void {
    if (this.importarFacturaForm.invalid) {
      this.importarFacturaForm.markAllAsTouched();
      this.errorBusquedaImportacion = 'Por favor complete todos los datos requeridos de la factura.';
      this.cdr.detectChanges();
      return;
    }

    const val = this.importarFacturaForm.getRawValue();
    const tipoImportar = (val.tipo || 'FC').toUpperCase();
    const letraImportar = (val.letra || '').toUpperCase();
    const ptoVtaImportar = Number(val.puntoVenta) || 0;
    const numImportar = Number(val.numero) || 0;

    const actual = this.busquedaForm.getRawValue();
    if (
      (actual.tipo || '').toUpperCase() === tipoImportar &&
      (actual.letra || '').toUpperCase() === letraImportar &&
      Number(actual.puntoVenta) === ptoVtaImportar &&
      Number(actual.numero) === numImportar
    ) {
      this.errorBusquedaImportacion = 'No podés importar de la misma factura que ya tenés cargada en la grilla.';
      this.cdr.detectChanges();
      return;
    }

    this.cargandoImportacion = true;
    this.errorBusquedaImportacion = '';
    this.prestacionesCandidatasImportar = [];
    this.prestacionesCandidatasFiltradas = [];
    this.prestacionesSeleccionadasParaImportar.clear();
    this.todasCandidatasSeleccionadas = false;
    this.cdr.detectChanges();

    this.auditoriaService.buscarPrestaciones({
      tipo: tipoImportar,
      letra: letraImportar,
      puntoVenta: ptoVtaImportar,
      numero: numImportar
    }).subscribe({
      next: (res: any) => {
        this.cargandoImportacion = false;
        const lista: Prestacion[] = (res && res.prestaciones) ? res.prestaciones : [];
        if (lista.length === 0) {
          this.errorBusquedaImportacion = 'No se encontraron prestaciones para la factura especificada.';
          this.cdr.detectChanges();
          return;
        }

        const idsYaEnGrilla = new Set(this.prestaciones.map(p => p.id));
        const comprobanteStr = `${tipoImportar} ${letraImportar}${('0000' + ptoVtaImportar).slice(-4)}-${('00000000' + numImportar).slice(-8)}`;
        this.facturaCandidataInfo = comprobanteStr;

        // Mapear datos de factura de origen y filtrar las que ya estén en la grilla
        this.prestacionesCandidatasImportar = lista.map(p => ({
          ...p,
          facturaOrigenTipo: tipoImportar,
          facturaOrigenLetra: letraImportar,
          facturaOrigenPtovta: ptoVtaImportar,
          facturaOrigenNumero: numImportar,
          facturaOrigenComprobante: comprobanteStr
        })).filter(p => !idsYaEnGrilla.has(p.id));

        if (this.idPrestacionSugeridaImportar != null) {
          const idxSugerida = this.prestacionesCandidatasImportar.findIndex(p => this.esPrestacionSugeridaImportar(p));
          if (idxSugerida > 0) {
            const [sugerida] = this.prestacionesCandidatasImportar.splice(idxSugerida, 1);
            this.prestacionesCandidatasImportar.unshift(sugerida);
          }
        }

        if (this.prestacionesCandidatasImportar.length === 0) {
          this.errorBusquedaImportacion = 'Todas las prestaciones de esta factura ya fueron incorporadas a la grilla.';
        } else if (this.cantidadCandidatasDisponiblesImportar === 0) {
          this.errorBusquedaImportacion = 'Todas las prestaciones restantes de esta factura ya se encuentran imputadas en otra Nota de Crédito y no pueden importarse.';
        }

        this.columnaOrdenModal = '';
        this.direccionOrdenModal = 'asc';
        this.prepararFiltrosModal(this.prestacionesCandidatasImportar);
        this.resetFiltrosModal();
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.cargandoImportacion = false;
        if (err.status === 404) {
          this.errorBusquedaImportacion = `No se encontró la factura ${tipoImportar} ${letraImportar} ${ptoVtaImportar}-${numImportar} o no posee prestaciones registradas.`;
        } else {
          this.errorBusquedaImportacion = err.error?.message || err.error?.mensaje || 'Error al buscar las prestaciones de la factura.';
        }
        this.cdr.detectChanges();
      }
    });
  }

  toggleSeleccionCandidata(id?: number): void {
    if (id == null) return;
    const candidata = this.prestacionesCandidatasImportar.find(p => p.id === id);
    if (candidata && this.tieneNcPrevia(candidata)) {
      this.prestacionesSeleccionadasParaImportar.delete(id);
      return;
    }
    if (this.prestacionesSeleccionadasParaImportar.has(id)) {
      this.prestacionesSeleccionadasParaImportar.delete(id);
    } else {
      this.prestacionesSeleccionadasParaImportar.add(id);
    }
    const seleccionables = this.prestacionesCandidatasFiltradas.filter(p => p.id != null && !this.tieneNcPrevia(p));
    this.todasCandidatasSeleccionadas = seleccionables.length > 0 &&
      seleccionables.every(p => this.prestacionesSeleccionadasParaImportar.has(p.id!));
    this.cdr.detectChanges();
  }

  toggleSeleccionarTodasCandidatas(): void {
    const seleccionables = this.prestacionesCandidatasFiltradas.filter(p => p.id != null && !this.tieneNcPrevia(p));
    if (seleccionables.length === 0) {
      this.todasCandidatasSeleccionadas = false;
      this.cdr.detectChanges();
      return;
    }
    if (this.todasCandidatasSeleccionadas) {
      seleccionables.forEach(p => {
        if (p.id != null) this.prestacionesSeleccionadasParaImportar.delete(p.id);
      });
      this.todasCandidatasSeleccionadas = false;
    } else {
      seleccionables.forEach(p => {
        if (p.id != null) this.prestacionesSeleccionadasParaImportar.add(p.id);
      });
      this.todasCandidatasSeleccionadas = true;
    }
    this.cdr.detectChanges();
  }

  confirmarImportacionPrestaciones(): void {
    if (this.prestacionesSeleccionadasParaImportar.size === 0) {
      this.errorBusquedaImportacion = 'Seleccioná al menos una prestación para incorporar.';
      this.cdr.detectChanges();
      return;
    }

    const seleccionadas = this.prestacionesCandidatasImportar
      .filter(p => p.id != null && this.prestacionesSeleccionadasParaImportar.has(p.id));

    const bloqueadasPorNc = seleccionadas.filter(p => this.tieneNcPrevia(p));
    const paraImportar = seleccionadas
      .filter(p => !this.tieneNcPrevia(p))
      .map(p => ({
        ...p,
        esImportada: true,
        ncNumero: undefined,
        ncTipo: undefined,
        ncLetra: undefined,
        ncPtoVenta: undefined,
        ncFecha: undefined,
        debitoAceptado: p.debitoAceptado || '',
        motivoDebito: p.motivoDebito || '',
        importeDebitado: p.importeDebitado ?? undefined
      }));

    if (paraImportar.length === 0) {
      bloqueadasPorNc.forEach(p => {
        if (p.id != null) this.prestacionesSeleccionadasParaImportar.delete(p.id);
      });
      this.errorBusquedaImportacion = 'Las prestaciones seleccionadas ya se encuentran imputadas en otra Nota de Crédito y no pueden importarse.';
      this.cdr.detectChanges();
      return;
    }

    if (this.itemConciliacionEnEspera) {
      const itemEsp = this.itemConciliacionEnEspera;
      paraImportar.forEach(p => {
        this.aplicarDatosConciliacionAPrestacion(p, itemEsp, Number(itemEsp.debitado) || 0, itemEsp.importeRefactura);
      });
      itemEsp.estado = 'MATCH_EXACTO';
      if (this.resumenConciliacion) {
        this.resumenConciliacion.cantidadMatcheadas++;
        this.resumenConciliacion.cantidadPendientes--;
      }
      this.huboCambiosManualesConciliacion = true;
      this.itemConciliacionEnEspera = null;
    }

    paraImportar.forEach(p => {
      if (p.id != null) {
        this.modificadosSinGuardar.add(p.id);
        this.prestacionesParaBorrar.delete(p.id);
      }
    });
    this.autoguardado$.next();

    this.prestaciones = [...this.prestaciones, ...paraImportar];
    this.rebuildPrestacionesIndex();
    this.prestacionesFiltradas = [...this.prestacionesFiltradas, ...paraImportar];
    this.prepararFiltros(this.prestaciones);
    this.calcularTotales();
    this.configurarColumnas();
    if (this.resumenConciliacion) {
      this.recalcularEstadoConciliacion();
    }

    if (this.gridApi) {
      this.gridApi.setGridOption('rowData', this.prestacionesFiltradas);
    }

    const cant = paraImportar.length;
    const info = this.facturaCandidataInfo;
    this.cerrarModalImportarPrestaciones();
    this.mostrarAlerta(
      `¡Se incorporaron ${cant} prestación(es) de la factura ${info}! Ahora podés editar sus débitos directamente en la grilla.`,
      undefined,
      'exito'
    );
    this.cdr.detectChanges();
  }

  quitarPrestacionImportada(prestacion: Prestacion): void {
    if (!prestacion || !prestacion.id) return;
    const id = prestacion.id;
    this.prestaciones = this.prestaciones.filter(p => p.id !== id);
    this.rebuildPrestacionesIndex();
    this.prestacionesFiltradas = this.prestacionesFiltradas.filter(p => p.id !== id);
    this.modificadosSinGuardar.delete(id);
    if (id > 0) {
      this.prestacionesParaBorrar.add(id);
    }

    this.prepararFiltros(this.prestaciones);
    this.calcularTotales();
    this.configurarColumnas();

    if (this.gridApi) {
      this.gridApi.setGridOption('rowData', this.prestacionesFiltradas);
    }

    if (id > 0) {
      this.guardarParcialmente(true);
    }

    this.cdr.detectChanges();
  }

  // =========================================================================
  // MÉTODOS DE LA NUEVA MODAL DE CONCILIACIÓN DE ARCHIVOS DE DÉBITOS
  // =========================================================================

  abrirSelectorArchivoDebitos(inputEl: HTMLInputElement): void {
    if (!this.puedeImportarArchivoDebitos) {
      this.mostrarAlerta('No tenés permisos para importar débitos.', undefined, 'error');
      return;
    }
    inputEl.value = '';
    inputEl.click();
  }

  onArchivoDebitosSeleccionado(event: Event): void {
    if (!this.puedeImportarArchivoDebitos) {
      this.mostrarAlerta('No tenés permisos para importar débitos.', undefined, 'error');
      return;
    }
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    this.procesandoArchivoDebitos = true;
    this.cdr.detectChanges();

    const idCabecera = this.idCabeceraActiva || this.cabeceraSeleccionadaId || undefined;

    this.auditoriaService.importarArchivoDebitos(file, idCabecera).subscribe({
      next: (res) => {
        this.procesandoArchivoDebitos = false;
        if (input) input.value = '';

        if (res && res.bloqueadoPorNcVinculada) {
          this.resumenConciliacion = null;
          this.huboCambiosManualesConciliacion = false;
          this.huellaConciliacionActiva = null;
          this.itemsConciliacionSeleccionados.clear();
          this.modalConciliacionVisible = false;
          const mensaje = (res.mensajeBloqueo && res.mensajeBloqueo.trim())
            ? res.mensajeBloqueo.trim()
            : `No se puede importar el archivo${res.ncBloqueanteComprobante ? ` porque corresponde a la NC ${res.ncBloqueanteComprobante}` : ''}, ya que todos sus débitos están trabajados y vinculados.`;
          this.mostrarAlerta(mensaje, undefined, 'error');
          this.cdr.detectChanges();
          return;
        }

        if (res && (res.discrepanciaComprobante || res.discrepanciaCobertura)) {
          const detalleParts: string[] = [];
          if (res.mensajeDiscrepancia && res.mensajeDiscrepancia.trim()) {
            detalleParts.push(res.mensajeDiscrepancia.trim());
          } else {
            if (res.discrepanciaComprobante) {
              detalleParts.push(
                `El archivo indica el comprobante ${res.facturaArchivoDetectada || 'otro comprobante'}, pero en pantalla tenés abierta ${res.facturaDetectada || 'otra factura'}.`
              );
            }
            if (res.discrepanciaCobertura) {
              detalleParts.push(
                `La cobertura del archivo (${res.nombreCoberturaArchivo || res.codigoCoberturaArchivo || 'otra'}) difiere de la factura (${res.nombreCobertura || res.codigoCobertura || '-'}).`
              );
            }
          }
          this.modalMensaje =
            `⚠️ Discrepancia detectada en "${res.nombreArchivo || file.name}":\n\n` +
            `${detalleParts.join('\n')}\n\n` +
            `¿Deseás continuar e igualmente abrir la conciliación con este archivo?`;
          this.modalAceptarCb = () => {
            this.cerrarModal();
            this.inicializarVistaConciliacion(res);
          };
          this.modalCancelarCb = () => {
            this.cerrarModal();
            this.resumenConciliacion = null;
            this.huboCambiosManualesConciliacion = false;
            this.cdr.detectChanges();
          };
          this.modalVisible = true;
          this.cdr.detectChanges();
          return;
        }

        this.inicializarVistaConciliacion(res);
      },
      error: (err) => {
        this.procesandoArchivoDebitos = false;
        if (input) input.value = '';
        console.error('Error al importar archivo de débitos:', err);
        const oblig: string[] = Array.isArray(err.error?.columnasFaltantesObligatorias)
          ? err.error.columnasFaltantesObligatorias
          : [];
        const opc: string[] = Array.isArray(err.error?.columnasFaltantesOpcionales)
          ? err.error.columnasFaltantesOpcionales
          : [];
        this.alertaColumnasObligatorias = oblig;
        this.alertaColumnasOpcionales = opc;
        const msg = err.error?.message || err.message || 'Ocurrió un error al procesar el archivo.';
        this.mostrarAlerta(`No se pudo procesar el archivo: ${msg}`, undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  descargarPlantillaDebitos(): void {
    if (this.descargandoPlantillaDebitos) return;
    this.descargandoPlantillaDebitos = true;
    this.cdr.detectChanges();
    this.auditoriaService.descargarPlantilla().subscribe({
      next: (blob) => {
        this.descargandoPlantillaDebitos = false;
        this.excelService.guardarArchivo(blob, 'plantilla_debitos_unificada.xlsx');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.descargandoPlantillaDebitos = false;
        console.error('Error al descargar plantilla de débitos:', err);
        this.mostrarAlerta('No se pudo descargar la plantilla de débitos.', undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  getColumnasOpcionalesFaltantes(): string[] {
    const opc = this.resumenConciliacion?.columnasFaltantesOpcionales;
    if (opc && opc.length > 0) return opc;
    return this.resumenConciliacion?.columnasFaltantesArchivo || [];
  }

  private inicializarVistaConciliacion(res: ResumenConciliacionDebitos): void {
    this.resumenConciliacion = res;
    this.huboCambiosManualesConciliacion = false;
    if (res && (res.sha256Archivo || res.sha256Contenido)) {
      this.huellaConciliacionActiva = {
        sha256Archivo: res.sha256Archivo || '',
        sha256Contenido: res.sha256Contenido || '',
        nombreArchivo: res.nombreArchivo || '',
        totalDebitado: Number(res.sumaItemsExtraidos ?? res.totalDebitadoArchivo ?? 0),
        cantidadItems: Number(res.totalFilasArchivo ?? res.items?.length ?? 0),
        idsPrestaciones: new Set<number>()
      };
    } else {
      this.huellaConciliacionActiva = null;
    }
    this.itemsConciliacionSeleccionados.clear();
    this._concTextoNormPorItem.clear();
    if (res?.items) {
      for (let i = 0; i < res.items.length; i++) {
        const it = res.items[i];
        this._concTextoNormPorItem.set(it.idTemporal, {
          pac: this.normalizarTextoFiltroConciliacion(it.paciente || 'Sin nombre'),
          soc: this.normalizarTextoFiltroConciliacion(it.socio || '')
        });
      }
    }
    this.filtroEstadoConciliacion = res.cantidadPendientes > 0 ? 'NO_MATCH' : 'TODAS';
    this.resetFiltrosConciliacion(false);
    this.columnaOrdenConciliacion = '';
    this.direccionOrdenConciliacion = 'asc';
    this.paginaConciliacion = 1;
    this.hoveredConcItemId = null;
    this.recalcularEstadoConciliacion();
    this.modalConciliacionVisible = true;
    this.cdr.detectChanges();
  }

  puedeRetomarConciliacion(): boolean {
    if (
      !this.puedeImportarArchivoDebitos ||
      this.modalConciliacionVisible ||
      !this.resumenConciliacion ||
      this.resumenConciliacion.bloqueadoPorNcVinculada ||
      !this.esTipoFactura() ||
      this.idEstadoActual === 2
    ) {
      return false;
    }
    const total = this.resumenConciliacion.totalFilasArchivo || 0;
    return total > 0;
  }

  retomarUltimaConciliacion(): void {
    if (!this.resumenConciliacion) return;
    this.hoveredConcItemId = null;
    this.recalcularEstadoConciliacion();
    this.modalConciliacionVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalConciliacion(forzar: boolean = false): void {
    const matcheadas = this.resumenConciliacion?.cantidadMatcheadas || 0;
    if (!forzar && this.modalConciliacionVisible && (this.huboCambiosManualesConciliacion || matcheadas > 0)) {
      this.modalMensaje =
        `Tenés ${matcheadas} débito(s) conciliado(s) sin aplicar todavía a la grilla` +
        `${this.huboCambiosManualesConciliacion ? ' (incluyendo cambios o vínculos manuales recientes)' : ''}.\n\n` +
        `Si cerrás ahora no se aplicarán a la factura, aunque podrás retomar esta conciliación más tarde con el botón "Retomar conciliación".\n\n` +
        `¿Deseás cerrar la ventana de conciliación?`;
      this.modalAceptarCb = () => {
        this.cerrarModal();
        this.cerrarModalConciliacion(true);
      };
      this.modalCancelarCb = () => this.cerrarModal();
      this.modalVisible = true;
      this.cdr.detectChanges();
      return;
    }

    this.modalConciliacionVisible = false;
    this.modalDetalleConciliacionVisible = false;
    this.hoveredConcItemId = null;
    this.itemDetalleConciliacion = null;
    this.itemEditandoMotivoConcId = null;
    this.propagacionMotivoBanner = null;
    this.mostrarBarraMotivoMasivoConc = false;
    this.cerrarModalComparacionVincular(false);
    this.cerrarModalSugerenciasMismaFactura();
    this.cerrarModalBuscarEnFacturaActual();
    this.cdr.detectChanges();
  }

  getTotalesMonetariosConciliacion(): {
    matcheado: number;
    pendiente: number;
    totalArchivo: number;
    diferenciaCuadratura: number | null;
    tieneAlertaCuadratura: boolean;
  } {
    const items = this.resumenConciliacion?.items || [];
    let matcheado = 0;
    let pendiente = 0;
    for (const it of items) {
      const imp = Number(it.debitado || 0);
      if (it.estado === 'MATCH_EXACTO' || it.estado === 'MATCH_PRORRATEO') {
        matcheado += imp;
      } else {
        pendiente += imp;
      }
    }
    const matR = this.redondear2(matcheado);
    const penR = this.redondear2(pendiente);
    const totalArchivo = items.length > 0
      ? this.redondear2(matR + penR)
      : this.redondear2(this.resumenConciliacion?.totalDebitadoArchivo || 0);
    const dif = this.resumenConciliacion?.diferenciaTotalArchivo ?? null;
    return {
      matcheado: matR,
      pendiente: penR,
      totalArchivo,
      diferenciaCuadratura: dif != null ? this.redondear2(dif) : null,
      tieneAlertaCuadratura: dif != null && Math.abs(Number(dif)) > 5
    };
  }

  getInfoContextoFacturaConciliacion(): {
    totalPrestaciones: number;
    conNcPrevia: number;
    conDebitoPrevioSinNc: number;
  } {
    let conNcPrevia = 0;
    let conDebitoPrevioSinNc = 0;
    for (const p of this.prestaciones) {
      if (this.tieneNcPrevia(p)) {
        conNcPrevia++;
      } else if (this.prestacionTieneDebitoONcPrevio(p)) {
        conDebitoPrevioSinNc++;
      }
    }
    return {
      totalPrestaciones: this.prestaciones.length,
      conNcPrevia,
      conDebitoPrevioSinNc
    };
  }

  getColisionPreviaItem(it: DebitoConciliadoItem | null | undefined): {
    tieneColision: boolean;
    tieneNcPrevia: boolean;
    ncTexto: string;
    tieneDebitoPrevio: boolean;
    importeDebitoPrevio: number;
  } {
    const vacio = {
      tieneColision: false,
      tieneNcPrevia: false,
      ncTexto: '',
      tieneDebitoPrevio: false,
      importeDebitoPrevio: 0
    };
    if (!it || (it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO')) {
      return vacio;
    }
    const ids = this.getIdsAsignadosEnItem(it);
    if (ids.length === 0) return vacio;

    let tieneNcPrevia = false;
    let ncTexto = '';
    let tieneDebitoPrevio = false;
    let importeDebitoPrevio = 0;

    for (const id of ids) {
      const p = this.getPrestacionById(id);
      if (!p) continue;
      if (this.tieneNcPrevia(p)) {
        tieneNcPrevia = true;
        if (!ncTexto) ncTexto = this.formatearNcPrevia(p);
      } else if (this.prestacionTieneDebitoONcPrevio(p)) {
        tieneDebitoPrevio = true;
        importeDebitoPrevio = this.redondear2(importeDebitoPrevio + (Number(p.importeDebitado) || 0));
      }
    }
    if (!tieneNcPrevia && !tieneDebitoPrevio && it.bloqueadaYaTrabajada) {
      const mot = (it.motivoBloqueoPrestacion || '').trim();
      if (mot.toUpperCase().includes('NC')) {
        tieneNcPrevia = true;
        ncTexto = mot;
      } else {
        tieneDebitoPrevio = true;
      }
    }
    return {
      tieneColision: tieneNcPrevia || tieneDebitoPrevio,
      tieneNcPrevia,
      ncTexto,
      tieneDebitoPrevio,
      importeDebitoPrevio
    };
  }

  esPrestacionProtegidaPorId(idAmb?: number | null): boolean {
    if (idAmb == null) return false;
    const p = this.getPrestacionById(idAmb);
    return !!p && this.prestacionTieneDebitoONcPrevio(p);
  }

  esItemConciliacionBloqueado(it?: DebitoConciliadoItem | null): boolean {
    if (!it || (it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO')) {
      return false;
    }
    if (it.bloqueadaYaTrabajada) return true;
    const ids = this.getIdsAsignadosEnItem(it);
    return ids.some(id => this.esPrestacionProtegidaPorId(id));
  }

  getCantidadMatchesAplicables(): number {
    const items = this.resumenConciliacion?.items || [];
    return items.filter(it =>
      (it.estado === 'MATCH_EXACTO' || it.estado === 'MATCH_PRORRATEO') &&
      it.idAmbLiquidado != null &&
      Number(it.debitado) > 0 &&
      !this.esItemConciliacionBloqueado(it)
    ).length;
  }

  isCandidataLocalBloqueada(cand?: CandidataMismaFactura | null): boolean {
    return !!cand && cand.idAmbLiquidado != null && this.esPrestacionProtegidaPorId(cand.idAmbLiquidado);
  }

  getResumenColisionesMatches(): {
    totalColisiones: number;
    conNcPrevia: number;
    conDebitoPrevio: number;
  } {
    const items = this.resumenConciliacion?.items || [];
    let totalColisiones = 0;
    let conNcPrevia = 0;
    let conDebitoPrevio = 0;
    for (const it of items) {
      if ((it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO') ||
        it.idAmbLiquidado == null || Number(it.debitado) <= 0) {
        continue;
      }
      const col = this.getColisionPreviaItem(it);
      if (col.tieneColision) {
        totalColisiones++;
        if (col.tieneNcPrevia) conNcPrevia++;
        if (col.tieneDebitoPrevio) conDebitoPrevio++;
      }
    }
    return { totalColisiones, conNcPrevia, conDebitoPrevio };
  }

  private calcularPaginasVisiblesConc(actual: number, total: number): number[] {
    if (total <= 7) {
      const arr: number[] = [];
      for (let i = 1; i <= total; i++) arr.push(i);
      return arr;
    }
    const pages: number[] = [1];
    const start = Math.max(2, actual - 1);
    const end = Math.min(total - 1, actual + 1);
    if (start > 2) pages.push(-1);
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push(-1);
    pages.push(total);
    return pages;
  }

  /**
   * Recalcula en una sola pasada (O(P + N)) todas las métricas de cabecera,
   * colisiones, ítems bloqueados, botones de aplicación masiva y selección.
   */
  private recalcularEstadoConciliacion(): void {
    const prems = this.prestaciones || [];
    let conNcPreviaFact = 0;
    let conDebitoPrevioSinNcFact = 0;
    const bloqueadas = new Set<number>();

    for (let i = 0; i < prems.length; i++) {
      const p = prems[i];
      if (!p) continue;
      const tieneNc = this.tieneNcPrevia(p);
      const tieneDebONc = tieneNc || this.prestacionTieneDebitoONcPrevio(p);
      if (tieneNc) {
        conNcPreviaFact++;
      } else if (tieneDebONc) {
        conDebitoPrevioSinNcFact++;
      }
      if (tieneDebONc && p.id != null) {
        bloqueadas.add(Number(p.id));
      }
    }
    this.concIdsBloqueadasSet = bloqueadas;
    this.concContextoFactura = {
      totalPrestaciones: prems.length,
      conNcPrevia: conNcPreviaFact,
      conDebitoPrevioSinNc: conDebitoPrevioSinNcFact
    };

    const items = this.resumenConciliacion?.items || [];
    let matcheado = 0;
    let pendiente = 0;
    let emparejadas = 0;
    let ambiguas = 0;
    let sinEmparejar = 0;
    let sinMotivo = 0;
    let sinMotivoRefactura = 0;
    let conMotivoRefactura = 0;
    let codigosInvalidos = 0;
    let erroresReporte = 0;
    let totalConSugPendientes = 0;
    let aplicables = 0;
    let totalColisiones = 0;
    let colConNc = 0;
    let colConDeb = 0;
    const colMap = new Map<string, {
      tieneColision: boolean;
      tieneNcPrevia: boolean;
      ncTexto: string;
      tieneDebitoPrevio: boolean;
      importeDebitoPrevio: number;
    }>();

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const imp = Number(it.debitado || 0);
      if (!it.motivoHomologado || it.motivoHomologado.trim() === '') {
        sinMotivo++;
      }
      if (this.tieneMotivoRefacturaConciliacion(it)) {
        conMotivoRefactura++;
      } else {
        sinMotivoRefactura++;
      }
      if (it.motivoCodigoInvalido || it.motivoRefacturaCodigoInvalido) {
        codigosInvalidos++;
      }

      const tieneErrReporte =
        it.estado === 'NO_ENCONTRADO' ||
        it.estado === 'AMBIGUO' ||
        !!it.motivoCodigoInvalido ||
        !!it.motivoRefacturaCodigoInvalido;
      if (tieneErrReporte) {
        erroresReporte++;
      }

      if (it.estado === 'MATCH_EXACTO' || it.estado === 'MATCH_PRORRATEO') {
        emparejadas++;
        matcheado += imp;
        const col = this.getColisionPreviaItem(it);
        if (col.tieneColision) {
          colMap.set(it.idTemporal, col);
        }
        if (it.idAmbLiquidado != null && imp > 0) {
          if (col.tieneColision) {
            totalColisiones++;
            if (col.tieneNcPrevia) colConNc++;
            if (col.tieneDebitoPrevio) colConDeb++;
          }
          if (!this.esItemConciliacionBloqueado(it)) {
            aplicables++;
          }
        }
      } else {
        if (it.estado === 'AMBIGUO') {
          ambiguas++;
        } else {
          sinEmparejar++;
        }
        pendiente += imp;
        if (
          (it.estado === 'NO_ENCONTRADO' || it.estado === 'AMBIGUO') &&
          it.candidataRecomendada &&
          it.candidataRecomendada.idAmbLiquidado != null &&
          !bloqueadas.has(Number(it.candidataRecomendada.idAmbLiquidado))
        ) {
          totalConSugPendientes++;
        }
      }
    }

    const matR = this.redondear2(matcheado);
    const penR = this.redondear2(pendiente);
    const totalArchivo = items.length > 0
      ? this.redondear2(matR + penR)
      : this.redondear2(this.resumenConciliacion?.totalDebitadoArchivo || 0);
    const dif = this.resumenConciliacion?.diferenciaTotalArchivo ?? null;

    this.concTotalesMonetarios = {
      matcheado: matR,
      pendiente: penR,
      totalArchivo,
      diferenciaCuadratura: dif != null ? this.redondear2(dif) : null,
      tieneAlertaCuadratura: dif != null && Math.abs(Number(dif)) > 5
    };
    this.concColisionPorItem = colMap;
    this.concResumenColisiones = {
      totalColisiones,
      conNcPrevia: colConNc,
      conDebitoPrevio: colConDeb
    };
    this.concCantidadMatchesAplicables = aplicables;
    this.concCantidadEmparejadas = emparejadas;
    this.concCantidadAmbiguas = ambiguas;
    this.concCantidadSinEmparejar = sinEmparejar;
    this.concCantidadSinMotivo = sinMotivo;
    this.concCantidadSinMotivoRefactura = sinMotivoRefactura;
    this.concCantidadConMotivoRefactura = conMotivoRefactura;
    this.concCantidadCodigosInvalidos = codigosInvalidos;
    this.concCantidadErroresReporte = erroresReporte + (this.resumenConciliacion?.erroresFilas?.length || 0);
    this.concCantidadTotalConSugerenciaPendientes = totalConSugPendientes;
    this._concPaginadosCacheKey = '';

    this.recalcularSeleccionConciliacion();
    if (this.modalSugerenciasMismaFacturaVisible) {
      this.recalcularEstadoSugerencias();
    }
  }

  private recalcularSeleccionConciliacion(): void {
    const items = this.resumenConciliacion?.items || [];
    const selSize = this.itemsConciliacionSeleccionados.size;
    if (selSize === 0 || items.length === 0) {
      this.concCantidadSeleccionadasConSugerencia = 0;
      this.concTodosFiltradosSeleccionados = false;
      return;
    }
    let selConSug = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (
        this.itemsConciliacionSeleccionados.has(it.idTemporal) &&
        it.estado !== 'MATCH_EXACTO' &&
        it.estado !== 'MATCH_PRORRATEO' &&
        it.candidataRecomendada &&
        it.candidataRecomendada.idAmbLiquidado != null &&
        !this.concIdsBloqueadasSet.has(Number(it.candidataRecomendada.idAmbLiquidado))
      ) {
        selConSug++;
      }
    }
    this.concCantidadSeleccionadasConSugerencia = selConSug;

    const filtrados = this.getItemsConciliacionFiltrados();
    this.concTodosFiltradosSeleccionados =
      filtrados.length > 0 &&
      selSize >= filtrados.length &&
      filtrados.every(it => this.itemsConciliacionSeleccionados.has(it.idTemporal));
  }

  private recalcularEstadoSugerencias(): void {
    const sel = new Set<number>();
    for (let i = 0; i < this.candidatasMismaFacturaSeleccionadas.length; i++) {
      sel.add(Number(this.candidatasMismaFacturaSeleccionadas[i].idAmbLiquidado));
    }
    this.sugIdsSeleccionadasSet = sel;
    this.sugAmbsOtroDebitoSet = this.getAmbsYaVinculadosEnConciliacion(
      this.itemConciliacionParaSugerencias?.idTemporal
    );
  }

  private limpiarSeleccionConciliacion(): void {
    this.itemsConciliacionSeleccionados.clear();
    this.concCantidadSeleccionadasConSugerencia = 0;
    this.concTodosFiltradosSeleccionados = false;
    this.mostrarBarraMotivoMasivoConc = false;
    this.motivoMasivoConcSeleccionado = '';
    this.recordarHomologacionMotivoMasivo = false;
  }

  cambiarFiltroConciliacion(
    filtro: 'TODAS' | 'MATCH' | 'NO_MATCH' | 'AMBIGUO' | 'NO_ENCONTRADO' | 'MOTIVO_INVALIDO' | 'SIN_MOTIVO' | 'SIN_MOTIVO_REFACTURA' | 'CON_MOTIVO_REFACTURA'
  ): void {
    const cambioFiltro = this.filtroEstadoConciliacion !== filtro;
    this.filtroEstadoConciliacion = filtro;
    this.paginaConciliacion = 1;
    if (cambioFiltro) {
      this.limpiarSeleccionConciliacion();
    }
    this.recalcularSeleccionConciliacion();
    this.cdr.detectChanges();
  }

  tienePrestacionesDebitadasEnArchivo(): boolean {
    return (this.resumenConciliacion?.items?.length || 0) > 0;
  }

  getCantidadSinDebitoOmitidas(): number {
    return this.resumenConciliacion?.cantidadSinDebitoOmitidas || 0;
  }

  getCantidadConciliacionSinMotivo(): number {
    if (!this.resumenConciliacion || !this.resumenConciliacion.items) return 0;
    return this.resumenConciliacion.items.filter(it =>
      !it.motivoHomologado || it.motivoHomologado.trim() === ''
    ).length;
  }

  esMotivoHeredadoConciliacion(it: DebitoConciliadoItem): boolean {
    return !!it?.motivoOriginal && it.motivoOriginal.includes('(heredado de:');
  }

  getTooltipMotivoConciliacion(it: DebitoConciliadoItem): string {
    if (it?.motivoCodigoInvalido) {
      return it.motivoErrorDetalle || `Código de motivo de débito inválido (${it.motivoOriginal || ''}). Seleccioná el motivo correcto.`;
    }
    const orig = it?.motivoOriginal?.trim() || '';
    if (it?.motivoHomologado && it.motivoHomologado.trim() !== '') {
      return orig ? `Motivo original en archivo: ${orig}` : it.motivoHomologado.trim();
    }
    const baseSinMotivo = 'Este débito no tiene un motivo homologado asignado; deberás completarlo en la grilla';
    return orig ? `${baseSinMotivo}. Motivo original en archivo: ${orig}` : baseSinMotivo;
  }

  getTooltipMotivoRefConciliacion(it: DebitoConciliadoItem): string {
    if (it?.motivoRefacturaCodigoInvalido) {
      return it.motivoRefacturaErrorDetalle || `Código de motivo de refactura inválido (${it.motivoRefacturaOriginal || ''}). Seleccioná el motivo correcto.`;
    }
    const orig = it?.motivoRefacturaOriginal?.trim() || '';
    if (it?.motivoRefacturaHomologado && it.motivoRefacturaHomologado.trim() !== '') {
      return orig ? `Código en archivo: ${orig}` : it.motivoRefacturaHomologado.trim();
    }
    return 'Sin motivo de refactura informado';
  }

  private tieneMotivoRefacturaConciliacion(it: DebitoConciliadoItem): boolean {
    return !!(it?.motivoRefacturaHomologado && it.motivoRefacturaHomologado.trim() !== '');
  }

  private getFirmaBaseConciliacion(): string {
    const items = this.resumenConciliacion?.items;
    if (!items || items.length === 0) return `0|${this.filtroEstadoConciliacion}`;
    let matches = 0;
    let pendientes = 0;
    let sinMotivo = 0;
    let conMotivoRef = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.estado === 'MATCH_EXACTO' || it.estado === 'MATCH_PRORRATEO') matches++;
      else if (it.estado === 'NO_ENCONTRADO' || it.estado === 'AMBIGUO') pendientes++;
      if (!it.motivoHomologado || it.motivoHomologado.trim() === '') sinMotivo++;
      if (this.tieneMotivoRefacturaConciliacion(it)) conMotivoRef++;
    }
    return `${items.length}|${matches}|${pendientes}|${sinMotivo}|${conMotivoRef}|${this.filtroEstadoConciliacion}|v${this._concVersionMotivos}`;
  }

  getItemsConciliacionPorEstado(): DebitoConciliadoItem[] {
    const items = this.resumenConciliacion?.items || null;
    if (!items || items.length === 0) {
      this._concBaseItemsRef = null;
      this._concBaseCacheKey = '';
      if (this._concBaseItemsCache.length > 0) this._concBaseItemsCache = [];
      return this._concBaseItemsCache;
    }
    const firma = this.getFirmaBaseConciliacion();
    if (this._concBaseItemsRef === items && this._concBaseCacheKey === firma) {
      return this._concBaseItemsCache;
    }
    this._concBaseItemsRef = items;
    this._concBaseCacheKey = firma;

    if (this.filtroEstadoConciliacion === 'MATCH') {
      this._concBaseItemsCache = items.filter(it => it.estado === 'MATCH_EXACTO' || it.estado === 'MATCH_PRORRATEO');
    } else if (this.filtroEstadoConciliacion === 'NO_MATCH') {
      this._concBaseItemsCache = items.filter(it => it.estado === 'NO_ENCONTRADO' || it.estado === 'AMBIGUO');
    } else if (this.filtroEstadoConciliacion === 'AMBIGUO') {
      this._concBaseItemsCache = items.filter(it => it.estado === 'AMBIGUO');
    } else if (this.filtroEstadoConciliacion === 'NO_ENCONTRADO') {
      this._concBaseItemsCache = items.filter(it => it.estado === 'NO_ENCONTRADO');
    } else if (this.filtroEstadoConciliacion === 'MOTIVO_INVALIDO') {
      this._concBaseItemsCache = items.filter(it => !!it.motivoCodigoInvalido || !!it.motivoRefacturaCodigoInvalido);
    } else if (this.filtroEstadoConciliacion === 'SIN_MOTIVO') {
      this._concBaseItemsCache = items.filter(it => !it.motivoHomologado || it.motivoHomologado.trim() === '');
    } else if (this.filtroEstadoConciliacion === 'SIN_MOTIVO_REFACTURA') {
      this._concBaseItemsCache = items.filter(it => !this.tieneMotivoRefacturaConciliacion(it));
    } else if (this.filtroEstadoConciliacion === 'CON_MOTIVO_REFACTURA') {
      this._concBaseItemsCache = items.filter(it => this.tieneMotivoRefacturaConciliacion(it));
    } else {
      this._concBaseItemsCache = items;
    }
    return this._concBaseItemsCache;
  }

  private normalizarTextoFiltroConciliacion(valor?: string | null): string {
    return (valor || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  private parseFechaConciliacionMs(fecha?: string | null): number {
    const f = (fecha || '').trim();
    if (!f) return 0;
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(f);
    if (isoMatch) {
      return Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    }
    const latamMatch = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(f);
    if (latamMatch) {
      return Date.UTC(Number(latamMatch[3]), Number(latamMatch[2]) - 1, Number(latamMatch[1]));
    }
    const parsed = Date.parse(f);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  getClavePracticaConciliacion(it: DebitoConciliadoItem): string {
    return (it?.codigo || '').trim() || (it?.descripcion || '').trim();
  }

  formatearCodigoPracticaConciliacion(codigo?: string | null): string {
    const limpio = (codigo || '').trim();
    if (!limpio) return '';
    return limpio.replace(/\s*-\s*/g, ' · ');
  }

  getOpcionesFechaConciliacion(): string[] {
    const base = this.getItemsConciliacionPorEstado();
    const cacheKey = `${this._concBaseCacheKey}|${this.filtroConciliacionFecha}`;
    if (this._concOpcionesFechaCacheKey === cacheKey && this._concBaseItemsRef === (this.resumenConciliacion?.items || null)) {
      return this._concOpcionesFechaCache;
    }
    const set = new Set<string>();
    base.forEach(it => {
      const fecha = (it.fecha || '').trim();
      if (fecha) set.add(fecha);
    });
    if (this.filtroConciliacionFecha && !set.has(this.filtroConciliacionFecha)) {
      set.add(this.filtroConciliacionFecha);
    }
    this._concOpcionesFechaCacheKey = cacheKey;
    this._concOpcionesFechaCache = [...set].sort((a, b) => {
      const diff = this.parseFechaConciliacionMs(a) - this.parseFechaConciliacionMs(b);
      return diff !== 0 ? diff : a.localeCompare(b, 'es', { numeric: true });
    });
    return this._concOpcionesFechaCache;
  }

  getOpcionesPracticaConciliacion(): { value: string; label: string }[] {
    const base = this.getItemsConciliacionPorEstado();
    const cacheKey = `${this._concBaseCacheKey}|${this.filtroConciliacionPractica}`;
    if (this._concOpcionesPracticaCacheKey === cacheKey && this._concBaseItemsRef === (this.resumenConciliacion?.items || null)) {
      return this._concOpcionesPracticaCache;
    }
    const mapa = new Map<string, string>();
    base.forEach(it => {
      const clave = this.getClavePracticaConciliacion(it);
      if (!clave) return;
      const cod = (it.codigo || '').trim();
      const desc = (it.descripcion || '').trim();
      const label = cod && desc ? `${cod} (${desc})` : clave;
      if (!mapa.has(clave) || (mapa.get(clave) === clave && label !== clave)) {
        mapa.set(clave, label);
      }
    });
    if (this.filtroConciliacionPractica && !mapa.has(this.filtroConciliacionPractica)) {
      mapa.set(this.filtroConciliacionPractica, this.filtroConciliacionPractica);
    }
    this._concOpcionesPracticaCacheKey = cacheKey;
    this._concOpcionesPracticaCache = [...mapa.entries()]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.value.localeCompare(b.value, 'es', { numeric: true, sensitivity: 'base' }));
    return this._concOpcionesPracticaCache;
  }

  getOpcionesMotivoConciliacion(): string[] {
    const base = this.getItemsConciliacionPorEstado();
    const cacheKey = `${this._concBaseCacheKey}|${this.filtroConciliacionMotivo}`;
    if (this._concOpcionesMotivoCacheKey === cacheKey && this._concBaseItemsRef === (this.resumenConciliacion?.items || null)) {
      return this._concOpcionesMotivoCache;
    }
    const set = new Set<string>();
    base.forEach(it => {
      const motivo = (it.motivoHomologado || '').trim();
      if (motivo) set.add(motivo);
    });
    if (
      this.filtroConciliacionMotivo &&
      this.filtroConciliacionMotivo !== this.FILTRO_CONCILIACION_SIN_MOTIVO &&
      !set.has(this.filtroConciliacionMotivo)
    ) {
      set.add(this.filtroConciliacionMotivo);
    }
    this._concOpcionesMotivoCacheKey = cacheKey;
    this._concOpcionesMotivoCache = [...set].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
    return this._concOpcionesMotivoCache;
  }

  trackByValorConciliacion(_index: number, val: string): string {
    return val;
  }

  trackByPracticaConciliacion(_index: number, opt: { value: string; label: string }): string {
    return opt.value;
  }

  tieneSinMotivoEnEstadoConciliacion(): boolean {
    if (this.filtroConciliacionMotivo === this.FILTRO_CONCILIACION_SIN_MOTIVO) return true;
    return this.getItemsConciliacionPorEstado().some(it => !it.motivoHomologado || it.motivoHomologado.trim() === '');
  }

  onInputFiltroConciliacion(valor: string): void {
    this.filtroConcPacienteInput = valor ?? '';
    this.filtroConcPaciente$.next(this.filtroConcPacienteInput);
  }

  onCambioFiltroConciliacion(): void {
    this.paginaConciliacion = 1;
    this.limpiarSeleccionConciliacion();
    this.recalcularSeleccionConciliacion();
    this.cdr.detectChanges();
  }

  limpiarFiltroConciliacion(campo: 'paciente' | 'fecha' | 'practica' | 'motivo'): void {
    switch (campo) {
      case 'paciente':
        this.filtroConcPacienteInput = '';
        this.filtroConciliacionPaciente = '';
        break;
      case 'fecha': this.filtroConciliacionFecha = ''; break;
      case 'practica': this.filtroConciliacionPractica = ''; break;
      case 'motivo': this.filtroConciliacionMotivo = ''; break;
    }
    this.paginaConciliacion = 1;
    this.limpiarSeleccionConciliacion();
    this.recalcularSeleccionConciliacion();
    this.cdr.detectChanges();
  }

  resetFiltrosConciliacion(detectarCambios: boolean = true): void {
    this.filtroConcPacienteInput = '';
    this.filtroConciliacionPaciente = '';
    this.filtroConciliacionFecha = '';
    this.filtroConciliacionPractica = '';
    this.filtroConciliacionMotivo = '';
    this.paginaConciliacion = 1;
    this.limpiarSeleccionConciliacion();
    if (detectarCambios) {
      this.recalcularSeleccionConciliacion();
      this.cdr.detectChanges();
    }
  }

  tieneFiltrosConciliacionActivos(): boolean {
    return !!(
      this.filtroConcPacienteInput.trim() ||
      this.filtroConciliacionPaciente.trim() ||
      this.filtroConciliacionFecha ||
      this.filtroConciliacionPractica ||
      this.filtroConciliacionMotivo
    );
  }

  ordenarConciliacion(columna: string): void {
    if (this.columnaOrdenConciliacion === columna) {
      if (this.direccionOrdenConciliacion === 'asc') {
        this.direccionOrdenConciliacion = 'desc';
      } else {
        this.columnaOrdenConciliacion = '';
        this.direccionOrdenConciliacion = 'asc';
      }
    } else {
      this.columnaOrdenConciliacion = columna;
      this.direccionOrdenConciliacion = 'asc';
    }
    this.paginaConciliacion = 1;
    this.cdr.detectChanges();
  }

  getIconoOrdenConciliacion(columna: string): string {
    if (this.columnaOrdenConciliacion === columna) {
      return this.direccionOrdenConciliacion === 'asc' ? '▲' : '▼';
    }
    return '↕';
  }

  private getEtiquetaEstadoConciliacion(it: DebitoConciliadoItem): string {
    switch (it.estado) {
      case 'MATCH_EXACTO': return 'Match Exacto';
      case 'MATCH_PRORRATEO': return 'Prorrateado';
      case 'AMBIGUO': return 'Múltiples';
      case 'NO_ENCONTRADO': return 'Pendiente';
      default: return it.estado || '';
    }
  }

  private getEtiquetaResolucionConciliacion(it: DebitoConciliadoItem): string {
    if (it.estado === 'MATCH_EXACTO') return '1_Lista para grilla';
    if (it.estado === 'MATCH_PRORRATEO') return '2_Prorrateado';
    if (it.candidataRecomendada) return '3_Vincular sugerencia en factura';
    if (it.comprobanteSugerido) return `4_De ${it.comprobanteSugerido}`;
    if (it.candidatasMismaFactura && it.candidatasMismaFactura.length > 0) return '5_Sugerencias en factura';
    return '6_Buscar manualmente';
  }

  trackByConciliacionId(_index: number, item: DebitoConciliadoItem): string {
    return item.idTemporal;
  }

  getItemsConciliacionFiltrados(): DebitoConciliadoItem[] {
    let items = this.getItemsConciliacionPorEstado();
    const cacheKey = [
      this._concBaseCacheKey,
      this.filtroConciliacionPaciente,
      this.filtroConciliacionFecha,
      this.filtroConciliacionPractica,
      this.filtroConciliacionMotivo,
      this.columnaOrdenConciliacion,
      this.direccionOrdenConciliacion
    ].join('||');

    if (
      this._concFiltradosCacheKey === cacheKey &&
      this._concBaseItemsRef === (this.resumenConciliacion?.items || null)
    ) {
      return this._concFiltradosCache;
    }

    const termPaciente = this.normalizarTextoFiltroConciliacion(this.filtroConciliacionPaciente);
    const fechaSel = this.filtroConciliacionFecha;
    const practicaSel = this.filtroConciliacionPractica;
    const motivoSel = this.filtroConciliacionMotivo;

    if (termPaciente || fechaSel || practicaSel || motivoSel) {
      items = items.filter(it => {
        if (termPaciente) {
          const norm = this._concTextoNormPorItem.get(it.idTemporal);
          const nombre = norm ? norm.pac : this.normalizarTextoFiltroConciliacion(it.paciente || 'Sin nombre');
          const carnet = norm ? norm.soc : this.normalizarTextoFiltroConciliacion(it.socio || '');
          if (!nombre.includes(termPaciente) && !carnet.includes(termPaciente)) return false;
        }
        if (fechaSel && (it.fecha || '').trim() !== fechaSel) {
          return false;
        }
        if (practicaSel && this.getClavePracticaConciliacion(it) !== practicaSel) {
          return false;
        }
        if (motivoSel) {
          const motivo = (it.motivoHomologado || '').trim();
          if (motivoSel === this.FILTRO_CONCILIACION_SIN_MOTIVO) {
            if (motivo !== '') return false;
          } else if (motivo !== motivoSel) {
            return false;
          }
        }
        return true;
      });
    }

    if (!this.columnaOrdenConciliacion) {
      this._concFiltradosCacheKey = cacheKey;
      this._concFiltradosCache = items;
      return this._concFiltradosCache;
    }

    const col = this.columnaOrdenConciliacion;
    const dir = this.direccionOrdenConciliacion === 'asc' ? 1 : -1;

    this._concFiltradosCacheKey = cacheKey;
    this._concFiltradosCache = [...items].sort((a, b) => {
      switch (col) {
        case 'estado':
          return this.getEtiquetaEstadoConciliacion(a).localeCompare(
            this.getEtiquetaEstadoConciliacion(b), 'es', { sensitivity: 'base' }
          ) * dir;
        case 'socio':
          return (a.socio || '').localeCompare(b.socio || '', 'es', { numeric: true, sensitivity: 'base' }) * dir;
        case 'paciente':
          return (a.paciente || 'Sin nombre').localeCompare(b.paciente || 'Sin nombre', 'es', { sensitivity: 'base' }) * dir;
        case 'fecha': {
          const diff = this.parseFechaConciliacionMs(a.fecha) - this.parseFechaConciliacionMs(b.fecha);
          if (diff !== 0) return diff * dir;
          return (a.fecha || '').localeCompare(b.fecha || '', 'es', { numeric: true }) * dir;
        }
        case 'practica': {
          const cmpCod = (a.codigo || '').localeCompare(b.codigo || '', 'es', { numeric: true, sensitivity: 'base' });
          if (cmpCod !== 0) return cmpCod * dir;
          return (a.descripcion || '').localeCompare(b.descripcion || '', 'es', { sensitivity: 'base' }) * dir;
        }
        case 'facturado':
          return ((Number(a.facturado) || 0) - (Number(b.facturado) || 0)) * dir;
        case 'debitado':
          return ((Number(a.debitado) || 0) - (Number(b.debitado) || 0)) * dir;
        case 'motivo': {
          const motA = (a.motivoHomologado || '').trim();
          const motB = (b.motivoHomologado || '').trim();
          if (!motA && !motB) return 0;
          if (!motA) return 1 * dir;
          if (!motB) return -1 * dir;
          return motA.localeCompare(motB, 'es', { sensitivity: 'base' }) * dir;
        }
        case 'resolucion':
          return this.getEtiquetaResolucionConciliacion(a).localeCompare(
            this.getEtiquetaResolucionConciliacion(b), 'es', { numeric: true, sensitivity: 'base' }
          ) * dir;
        default:
          return 0;
      }
    });
    return this._concFiltradosCache;
  }

  getItemsConciliacionPaginados(): DebitoConciliadoItem[] {
    const filtrados = this.getItemsConciliacionFiltrados();
    const total = filtrados.length;
    const tamano = Math.max(1, Number(this.itemsPorPaginaConciliacion) || 100);
    const totalPags = Math.max(1, Math.ceil(total / tamano));
    const pagina = Math.min(Math.max(1, this.paginaConciliacion), totalPags);
    if (pagina !== this.paginaConciliacion) {
      this.paginaConciliacion = pagina;
    }

    const pageKey = `${this._concFiltradosCacheKey}|p${pagina}|s${tamano}|t${total}`;
    if (this._concPaginadosCacheKey === pageKey && this._concBaseItemsRef === (this.resumenConciliacion?.items || null)) {
      return this._concPaginadosCache;
    }

    this.totalFiltradosConciliacion = total;
    this.totalPaginasConciliacion = totalPags;
    this.paginasVisiblesConciliacion = this.calcularPaginasVisiblesConc(pagina, totalPags);

    if (total === 0) {
      this.rangoInicioConciliacion = 0;
      this.rangoFinConciliacion = 0;
      this._concPaginadosCache = [];
      this._concPaginadosCacheKey = pageKey;
      return this._concPaginadosCache;
    }

    const inicio = (pagina - 1) * tamano;
    const fin = Math.min(inicio + tamano, total);
    this.rangoInicioConciliacion = inicio + 1;
    this.rangoFinConciliacion = fin;
    this._concPaginadosCache = filtrados.slice(inicio, fin);
    this._concPaginadosCacheKey = pageKey;
    return this._concPaginadosCache;
  }

  irAPaginaConciliacion(pagina: number): void {
    const p = Number(pagina);
    if (!Number.isFinite(p) || p < 1 || p > this.totalPaginasConciliacion || p === this.paginaConciliacion) {
      return;
    }
    this.paginaConciliacion = p;
    this.hoveredConcItemId = null;
    this.cdr.detectChanges();
  }

  cambiarItemsPorPaginaConciliacion(nuevoTamano: number | string): void {
    const n = Number(nuevoTamano);
    if (!Number.isFinite(n) || n <= 0) return;
    this.itemsPorPaginaConciliacion = n;
    this.paginaConciliacion = 1;
    this.hoveredConcItemId = null;
    this.cdr.detectChanges();
  }

  esFiltroConciliacionExportable(): boolean {
    return (
      this.filtroEstadoConciliacion === 'MATCH' ||
      this.filtroEstadoConciliacion === 'NO_MATCH' ||
      this.filtroEstadoConciliacion === 'SIN_MOTIVO' ||
      this.filtroEstadoConciliacion === 'SIN_MOTIVO_REFACTURA' ||
      this.filtroEstadoConciliacion === 'CON_MOTIVO_REFACTURA' ||
      this.filtroConciliacionMotivo === this.FILTRO_CONCILIACION_SIN_MOTIVO
    );
  }

  private obtenerMetaFiltroExportacionConciliacion(): { label: string; slug: string } {
    if (this.filtroEstadoConciliacion === 'MATCH') {
      return { label: 'Solo matcheadas', slug: 'solo_matcheadas' };
    }
    if (this.filtroEstadoConciliacion === 'NO_MATCH') {
      return { label: 'Solo no matcheadas', slug: 'solo_no_matcheadas' };
    }
    if (this.filtroEstadoConciliacion === 'SIN_MOTIVO_REFACTURA') {
      return { label: 'Sin motivo de refactura', slug: 'sin_motivo_de_refactura' };
    }
    if (this.filtroEstadoConciliacion === 'CON_MOTIVO_REFACTURA') {
      return { label: 'Con motivo de refactura', slug: 'con_motivo_de_refactura' };
    }
    return { label: 'Sin motivo de débito', slug: 'sin_motivo_debito' };
  }

  exportarConciliacionAExcel(): void {
    if (!this.esFiltroConciliacionExportable()) return;

    // Exporta todos los débitos incluidos en el filtro activo sin paginación ni límite.
    const datosAExportar = this.getItemsConciliacionFiltrados();
    if (!datosAExportar || datosAExportar.length === 0) {
      this.mostrarAlerta('No hay débitos en el filtro seleccionado para exportar.', undefined, 'error');
      return;
    }

    const metaFiltro = this.obtenerMetaFiltroExportacionConciliacion();
    const partesFiltrosSecundarios: string[] = [];
    if (this.filtroConciliacionPaciente.trim()) {
      partesFiltrosSecundarios.push(`Paciente/Carnet: "${this.filtroConciliacionPaciente.trim()}"`);
    }
    if (this.filtroConciliacionFecha) {
      partesFiltrosSecundarios.push(`Fecha: ${this.filtroConciliacionFecha}`);
    }
    if (this.filtroConciliacionPractica) {
      partesFiltrosSecundarios.push(`Práctica: ${this.filtroConciliacionPractica}`);
    }
    if (this.filtroConciliacionMotivo) {
      const motLabel = this.filtroConciliacionMotivo === this.FILTRO_CONCILIACION_SIN_MOTIVO
        ? 'Sin motivo'
        : this.filtroConciliacionMotivo;
      partesFiltrosSecundarios.push(`Motivo: ${motLabel}`);
    }

    const baseDocRaw = (
      this.resumenConciliacion?.facturaDetectada ||
      this.resumenConciliacion?.nombreArchivo?.replace(/\.[^.]+$/, '') ||
      'conciliacion'
    ).trim();
    const baseDocSlug = baseDocRaw
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const fechaHoy = new Date().toISOString().split('T')[0];
    const filename = `Conciliacion_${baseDocSlug || 'debitos'}_${metaFiltro.slug}_${fechaHoy}.xlsx`;

    this.auditoriaService.registrarMetricaUsabilidad({
      usuario: this.authService.obtenerUsuario(),
      documentoReferencia: this.resumenConciliacion?.facturaDetectada || this.resumenConciliacion?.nombreArchivo || 'CONCILIACION',
      evento: `EXPORTACION_EXCEL_CONCILIACION_${metaFiltro.slug.toUpperCase()}`,
      fechaHora: new Date().toISOString(),
      cantidadRegistrosPendientes: datosAExportar.length
    }).subscribe({ error: () => { } });

    this.excelService.exportarConciliacionDebitos(
      datosAExportar,
      {
        filtroLabel: metaFiltro.label,
        nombreArchivoOrigen: this.resumenConciliacion?.nombreArchivo,
        nombreCobertura: this.resumenConciliacion?.nombreCobertura,
        facturaDetectada: this.resumenConciliacion?.facturaDetectada,
        filtrosSecundarios: partesFiltrosSecundarios.length > 0 ? partesFiltrosSecundarios.join(', ') : undefined
      },
      filename
    );
  }

  descargarReporteErroresConciliacion(): void {
    const res = this.resumenConciliacion;
    if (!res) return;
    const items = res.items || [];
    const incidencias = items.filter(it =>
      it.estado === 'NO_ENCONTRADO' ||
      it.estado === 'AMBIGUO' ||
      !!it.motivoCodigoInvalido ||
      !!it.motivoRefacturaCodigoInvalido
    );
    const erroresFilas = res.erroresFilas || [];
    if (incidencias.length === 0 && erroresFilas.length === 0) {
      this.mostrarAlerta('No hay filas sin emparejar, ambiguas o con motivo inválido para reportar.', undefined, 'normal');
      return;
    }

    const baseDocRaw = (
      res.facturaDetectada ||
      res.nombreArchivo?.replace(/\.[^.]+$/, '') ||
      'conciliacion'
    ).trim();
    const baseDocSlug = baseDocRaw.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
    const fechaHoy = new Date().toISOString().split('T')[0];
    const filename = `Reporte_Errores_${baseDocSlug || 'debitos'}_${fechaHoy}.xlsx`;

    this.excelService.exportarReporteErroresConciliacion(
      incidencias,
      {
        filtroLabel: 'Errores y pendientes',
        nombreArchivoOrigen: res.nombreArchivo,
        nombreCobertura: res.nombreCobertura,
        facturaDetectada: res.facturaDetectada,
        erroresFilas,
        avisosFilas: res.avisosFilas,
        columnasFaltantesObligatorias: res.columnasFaltantesObligatorias,
        columnasFaltantesOpcionales: res.columnasFaltantesOpcionales
      },
      filename
    );
  }

  toggleSeleccionItemConciliacion(idTemporal: string): void {
    if (this.itemsConciliacionSeleccionados.has(idTemporal)) {
      this.itemsConciliacionSeleccionados.delete(idTemporal);
    } else {
      this.itemsConciliacionSeleccionados.add(idTemporal);
    }
    this.recalcularSeleccionConciliacion();
    this.cdr.detectChanges();
  }

  estanTodosFiltradosSeleccionados(): boolean {
    const filtrados = this.getItemsConciliacionFiltrados();
    if (filtrados.length === 0) return false;
    return filtrados.every(it => this.itemsConciliacionSeleccionados.has(it.idTemporal));
  }

  toggleSeleccionarTodosConciliacion(): void {
    const filtrados = this.getItemsConciliacionFiltrados();
    if (this.estanTodosFiltradosSeleccionados()) {
      filtrados.forEach(it => this.itemsConciliacionSeleccionados.delete(it.idTemporal));
    } else {
      filtrados.forEach(it => this.itemsConciliacionSeleccionados.add(it.idTemporal));
    }
    this.recalcularSeleccionConciliacion();
    this.cdr.detectChanges();
  }

  private aplicarDatosConciliacionAPrestacion(
    p: Prestacion,
    item: DebitoConciliadoItem,
    importeDebitadoOverride?: number,
    importeRefacturaOverride?: number | null
  ): { sinMotivoDebito: boolean; refacturaSinImporte: boolean } {
    p.importeDebitado = importeDebitadoOverride !== undefined ? importeDebitadoOverride : (Number(item.debitado) || 0);
    p.motivoDebito = item.motivoHomologado ? item.motivoHomologado.trim() : '';
    p.comentariosDebito = (item.comentarios && item.comentarios.trim()) ? item.comentarios.trim() : '';
    if (item.prestacionEnglobante) {
      p.prestacionEnglobante = item.prestacionEnglobante;
    }

    const motRef = item.motivoRefacturaHomologado ? item.motivoRefacturaHomologado.trim() : '';
    const comRef = item.comentarioRefactura ? item.comentarioRefactura.trim() : '';
    const impRefRaw = importeRefacturaOverride !== undefined ? importeRefacturaOverride : item.importeRefactura;
    const impRef = (impRefRaw !== null && impRefRaw !== undefined && String(impRefRaw).trim() !== '' && !Number.isNaN(Number(impRefRaw)))
      ? Number(impRefRaw)
      : undefined;

    const tieneRefactura = !!(motRef || comRef || (impRef !== undefined && impRef > 0));
    if (tieneRefactura) {
      p.debitoAceptado = 'NO';
      p.motivoRefactura = motRef;
      p.importeRefactura = impRef;
      p.comentarios = comRef;
    } else {
      p.debitoAceptado = 'SI';
      p.motivoRefactura = '';
      p.importeRefactura = undefined;
      p.comentarios = '';
    }

    const refacturaSinImporte = tieneRefactura && !!motRef && motRef !== 'Borrar' && motRef !== 'No aplica' && p.importeRefactura == null;
    return {
      sinMotivoDebito: !p.motivoDebito,
      refacturaSinImporte
    };
  }

  aplicarMatchesAGrilla(): void {
    if (!this.resumenConciliacion || !this.resumenConciliacion.items || this.resumenConciliacion.bloqueadoPorNcVinculada) {
      this.cerrarModalConciliacion(true);
      return;
    }

    const matches = this.resumenConciliacion.items.filter(it =>
      (it.estado === 'MATCH_EXACTO' || it.estado === 'MATCH_PRORRATEO') &&
      it.idAmbLiquidado != null &&
      Number(it.debitado) > 0
    );

    let aplicadas = 0;
    let sinMotivoAplicadas = 0;
    let refacturasSinImporteAplicadas = 0;
    let omitidasProtegidas = 0;
    matches.forEach(m => {
      if (m.bloqueadaYaTrabajada) {
        omitidasProtegidas++;
        return;
      }
      if (m.prorrateoItems && m.prorrateoItems.length > 0) {
        const hayProtegida = m.prorrateoItems.some(pi => this.esPrestacionProtegidaPorId(pi.idAmbLiquidado));
        if (hayProtegida) {
          omitidasProtegidas++;
          return;
        }
        m.prorrateoItems.forEach(pi => {
          const p = this.getPrestacionById(pi.idAmbLiquidado);
          if (p && p.id != null && !this.prestacionTieneDebitoONcPrevio(p)) {
            const res = this.aplicarDatosConciliacionAPrestacion(
              p,
              m,
              Number(pi.importeDebitado) || 0,
              pi.importeRefactura !== undefined ? pi.importeRefactura : m.importeRefactura
            );
            if (res.sinMotivoDebito) sinMotivoAplicadas++;
            if (res.refacturaSinImporte) refacturasSinImporteAplicadas++;
            this.modificadosSinGuardar.add(p.id);
            this.prestacionesParaBorrar.delete(p.id);
            this.huellaConciliacionActiva?.idsPrestaciones.add(p.id);
            aplicadas++;
          }
        });
      } else {
        const p = this.getPrestacionById(m.idAmbLiquidado);
        if (p && p.id != null) {
          if (this.prestacionTieneDebitoONcPrevio(p)) {
            omitidasProtegidas++;
            return;
          }
          const res = this.aplicarDatosConciliacionAPrestacion(p, m, Number(m.debitado) || 0, m.importeRefactura);
          if (res.sinMotivoDebito) sinMotivoAplicadas++;
          if (res.refacturaSinImporte) refacturasSinImporteAplicadas++;
          this.modificadosSinGuardar.add(p.id);
          this.prestacionesParaBorrar.delete(p.id);
          this.huellaConciliacionActiva?.idsPrestaciones.add(p.id);
          aplicadas++;
        }
      }
    });

    if (aplicadas === 0 && omitidasProtegidas > 0) {
      this.mostrarAlerta(
        `No se aplicó ningún débito porque ${omitidasProtegidas} prestación(es) matcheada(s) ya se encuentran trabajadas y están protegidas contra modificaciones por importación.`,
        undefined,
        'error'
      );
      this.cdr.detectChanges();
      return;
    }

    if (aplicadas > 0) {
      this.aplicarFiltros();
      this.calcularTotales();
      this.configurarColumnas();
      if (this.gridApi) {
        this.gridApi.setGridOption('rowData', [...this.prestacionesFiltradas]);
        this.gridApi.refreshCells({ force: true });
      }
      this.guardarParcialmente(true, true);
      const sufijoOmitidas = omitidasProtegidas > 0
        ? ` (${omitidasProtegidas} omitida(s) por encontrarse ya trabajadas y protegidas).`
        : '';
      const partesPendientes: string[] = [];
      if (sinMotivoAplicadas > 0) {
        partesPendientes.push(`${sinMotivoAplicadas} quedaron sin Motivo de Débito (usá el indicador "Sin Motivo")`);
      }
      if (refacturasSinImporteAplicadas > 0) {
        partesPendientes.push(`${refacturasSinImporteAplicadas} quedaron con Motivo de Refactura sin Importe Refactura (usá el indicador "Refact. sin Imp.")`);
      }
      if (partesPendientes.length > 0) {
        this.mostrarAlerta(
          `Se aplicaron y guardaron ${aplicadas} débito(s) en la grilla, pero ${partesPendientes.join(' y ')}${sufijoOmitidas}`,
          undefined,
          'peligro'
        );
      } else {
        this.mostrarAlerta(`¡Se aplicaron y guardaron ${aplicadas} débitos en la grilla con éxito!${sufijoOmitidas}`, undefined, 'exito');
      }
    }

    const totalFilas = this.resumenConciliacion.totalFilasArchivo || this.resumenConciliacion.items.length || 0;
    const matcheadas = this.resumenConciliacion.cantidadMatcheadas || 0;
    const pendientes = this.resumenConciliacion.cantidadPendientes || 0;
    const conciliacionCompleta = totalFilas > 0 && pendientes === 0 && matcheadas >= totalFilas;

    this.huboCambiosManualesConciliacion = false;
    this.cerrarModalConciliacion(true);
    if (conciliacionCompleta) {
      this.resumenConciliacion = null;
      this.itemsConciliacionSeleccionados.clear();
    }
    this.cdr.detectChanges();
  }

  cargarSeleccionadasComoExternas(): void {
    if (!this.resumenConciliacion || this.itemsConciliacionSeleccionados.size === 0) return;

    const seleccionados = this.resumenConciliacion.items.filter(it =>
      this.itemsConciliacionSeleccionados.has(it.idTemporal)
    );

    let tempIdBase = -Date.now();
    const nuevasExternas: Prestacion[] = seleccionados.map(it => {
      const p: Prestacion = {
        id: tempIdBase--,
        paciente: it.paciente || 'PACIENTE EXTERNO',
        plan: 'EXT',
        efector: 'EXTERNO',
        medico: 'MEDICO EXTERNO',
        fecha: it.fecha || this.obtenerFechaHoy(),
        codigo: it.codigo || 'EXT',
        descripcion: it.descripcion || 'PRESTACION EXTERNA',
        modulo: '0',
        cantidad: 1,
        totalNeto: it.facturado || 0,
        coseguro: 0,
        total: it.facturado || 0,
        debitoAceptado: 'SI',
        motivoDebito: '',
        importeDebitado: it.debitado || 0,
        comentariosDebito: '',
        carnet: it.socio || '',
        esManual: true
      };
      this.aplicarDatosConciliacionAPrestacion(p, it, Number(it.debitado) || 0, it.importeRefactura);
      return p;
    });

    nuevasExternas.forEach(p => {
      if (p.id != null) {
        this.modificadosSinGuardar.add(p.id);
        this.huellaConciliacionActiva?.idsPrestaciones.add(p.id);
      }
    });

    this.prestaciones = [...this.prestaciones, ...nuevasExternas];
    this.rebuildPrestacionesIndex();
    this.prestacionesFiltradas = [...this.prestacionesFiltradas, ...nuevasExternas];
    this.prepararFiltros(this.prestaciones);
    this.calcularTotales();
    this.configurarColumnas();
    if (this.gridApi) {
      this.gridApi.setGridOption('rowData', this.prestacionesFiltradas);
    }

    seleccionados.forEach(it => {
      it.estado = 'MATCH_EXACTO';
      this.itemsConciliacionSeleccionados.delete(it.idTemporal);
    });

    if (this.resumenConciliacion) {
      this.resumenConciliacion.cantidadMatcheadas += seleccionados.length;
      this.resumenConciliacion.cantidadPendientes -= seleccionados.length;
    }
    this.huboCambiosManualesConciliacion = true;
    this.recalcularEstadoConciliacion();

    this.mostrarAlerta(`Se agregaron ${nuevasExternas.length} prestaciones externas pre-completadas a la grilla.`, undefined, 'exito');
    this.cdr.detectChanges();
  }

  abrirModalImportarParaItemConciliacion(it: DebitoConciliadoItem): void {
    this.itemConciliacionEnEspera = it;
    this.abrirModalImportarPrestaciones();
  }

  private parsearComprobanteSugerido(comprobante?: string | null): {
    tipo: string;
    letra: string;
    puntoVenta: number;
    numero: number;
  } | null {
    if (!comprobante) return null;
    const texto = comprobante.trim().toUpperCase();
    const match = texto.match(/^([A-Z]+)\s+([A-Z])[\s-]*(\d+)\s*-\s*(\d+)$/);
    if (!match) return null;

    const tipo = match[1];
    const letra = match[2];
    const puntoVenta = parseInt(match[3], 10);
    const numero = parseInt(match[4], 10);
    if (Number.isNaN(puntoVenta) || puntoVenta <= 0 || Number.isNaN(numero) || numero <= 0) {
      return null;
    }
    return { tipo, letra, puntoVenta, numero };
  }

  aplicarSugerenciaOtraFactura(it: DebitoConciliadoItem): void {
    if (!it.comprobanteSugerido) return;
    this.itemConciliacionEnEspera = it;

    const datosFactura = this.parsearComprobanteSugerido(it.comprobanteSugerido);
    const abierto = this.abrirModalImportarPrestaciones(datosFactura
      ? { ...datosFactura, idPrestacionSugerida: it.idPrestacionSugerida ?? null }
      : { idPrestacionSugerida: it.idPrestacionSugerida ?? null });
    if (!abierto) {
      this.itemConciliacionEnEspera = null;
      return;
    }

    if (datosFactura) {
      this.buscarFacturaParaImportar();
    }
  }

  vincularCandidataDirecta(it: DebitoConciliadoItem, cand: CandidataMismaFactura): void {
    if (this.isCandidataLocalBloqueada(cand)) {
      this.mostrarAlerta('Esta prestación ya se encuentra trabajada y está protegida contra modificaciones por importación.', undefined, 'error');
      return;
    }
    this.snapshotOriginalDebitoItem(it);
    it.idAmbLiquidado = cand.idAmbLiquidado;
    it.estado = 'MATCH_EXACTO';
    it.descripcion = cand.descripcion;
    if (this.resumenConciliacion) {
      this.resumenConciliacion.cantidadMatcheadas++;
      this.resumenConciliacion.cantidadPendientes--;
    }
    this.huboCambiosManualesConciliacion = true;
    this.itemsConciliacionSeleccionados.delete(it.idTemporal);
    this.recalcularEstadoConciliacion();
    this.mostrarAlerta(`Débito de ${it.paciente} vinculado a la prestación del ${cand.fecha} (${cand.codigo} - ${cand.medico || 'Médico'}).`, undefined, 'exito');
    this.cdr.detectChanges();
  }

  getCantidadSeleccionadasConSugerencia(): number {
    if (!this.resumenConciliacion || !this.resumenConciliacion.items) return 0;
    return this.resumenConciliacion.items.filter(it =>
      this.itemsConciliacionSeleccionados.has(it.idTemporal) &&
      it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO' &&
      !!it.candidataRecomendada &&
      !this.isCandidataLocalBloqueada(it.candidataRecomendada)
    ).length;
  }

  getCantidadTotalConSugerenciaPendientes(): number {
    if (!this.resumenConciliacion || !this.resumenConciliacion.items) return 0;
    return this.resumenConciliacion.items.filter(it =>
      (it.estado === 'NO_ENCONTRADO' || it.estado === 'AMBIGUO') &&
      !!it.candidataRecomendada &&
      !this.isCandidataLocalBloqueada(it.candidataRecomendada)
    ).length;
  }

  seleccionarPendientesConSugerencia(): void {
    if (!this.resumenConciliacion || !this.resumenConciliacion.items) return;
    const pendientesConSug = this.resumenConciliacion.items.filter(it =>
      (it.estado === 'NO_ENCONTRADO' || it.estado === 'AMBIGUO') &&
      !!it.candidataRecomendada &&
      !this.isCandidataLocalBloqueada(it.candidataRecomendada)
    );
    pendientesConSug.forEach(it => this.itemsConciliacionSeleccionados.add(it.idTemporal));
    this.recalcularSeleccionConciliacion();
    this.cdr.detectChanges();
  }

  vincularSeleccionadasASugeridas(): void {
    if (!this.resumenConciliacion || !this.resumenConciliacion.items) return;

    const aVincular = this.resumenConciliacion.items.filter(it =>
      this.itemsConciliacionSeleccionados.has(it.idTemporal) &&
      (it.estado === 'NO_ENCONTRADO' || it.estado === 'AMBIGUO') &&
      !!it.candidataRecomendada
    );

    if (aVincular.length === 0) return;

    const ambsAsignados = this.getAmbsYaVinculadosEnConciliacion();

    let vinculadas = 0;
    let noPudoPorConflicto = 0;

    aVincular.forEach(it => {
      const rec = it.candidataRecomendada;
      if (!rec || rec.idAmbLiquidado == null) return;

      let elegida: CandidataMismaFactura | undefined;
      if (!ambsAsignados.has(Number(rec.idAmbLiquidado)) && !this.isCandidataLocalBloqueada(rec)) {
        elegida = rec;
      } else if (it.candidatasMismaFactura && it.candidatasMismaFactura.length > 1) {
        const recScore = Number(rec.score) || 0;
        elegida = it.candidatasMismaFactura.find(c =>
          c.idAmbLiquidado != null &&
          !ambsAsignados.has(Number(c.idAmbLiquidado)) &&
          !this.isCandidataLocalBloqueada(c) &&
          (Number(c.score) || 0) > 0 &&
          (Number(c.score) || 0) === recScore
        );
      }

      if (elegida && elegida.idAmbLiquidado != null) {
        it.idAmbLiquidado = elegida.idAmbLiquidado;
        it.estado = 'MATCH_EXACTO';
        it.descripcion = elegida.descripcion;
        ambsAsignados.add(Number(elegida.idAmbLiquidado));
        this.itemsConciliacionSeleccionados.delete(it.idTemporal);
        vinculadas++;
      } else {
        noPudoPorConflicto++;
      }
    });

    if (vinculadas > 0) {
      this.resumenConciliacion.cantidadMatcheadas += vinculadas;
      this.resumenConciliacion.cantidadPendientes = Math.max(0, this.resumenConciliacion.cantidadPendientes - vinculadas);
      this.huboCambiosManualesConciliacion = true;
      this.recalcularEstadoConciliacion();
      if (noPudoPorConflicto > 0) {
        this.mostrarAlerta(`Se vincularon ${vinculadas} débito(s) a sus prestaciones sugeridas. (${noPudoPorConflicto} no se pudieron vincular por compartir la misma prestación).`, undefined, 'exito');
      } else {
        this.mostrarAlerta(`¡Se vincularon ${vinculadas} débito(s) a sus prestaciones sugeridas con éxito!`, undefined, 'exito');
      }
    } else if (noPudoPorConflicto > 0) {
      this.mostrarAlerta('Las prestaciones sugeridas ya estaban asignadas a otros débitos.', undefined, 'peligro');
    }

    this.cdr.detectChanges();
  }

  abrirModalSugerenciasMismaFactura(it: DebitoConciliadoItem): void {
    this.itemConciliacionParaSugerencias = it;
    const candidatas = it.candidatasMismaFactura || [];
    const rec = it.candidataRecomendada && !this.isCandidataLocalBloqueada(it.candidataRecomendada)
      ? it.candidataRecomendada
      : null;
    const pre = rec || candidatas.find(c => !this.isCandidataLocalBloqueada(c)) || null;
    this.candidatasMismaFacturaSeleccionadas = pre ? [pre] : [];
    this.candidataMismaFacturaSeleccionada = pre;
    this.prorrateoEditadoManualSugerencias = false;
    this.filtroSugerenciasCodigo = '';
    this.filtroSugerenciasDescripcion = '';
    this.columnaOrdenSugerencias = '';
    this.direccionOrdenSugerencias = 'asc';
    this.recalcularDistribucionSugerencias();
    this.recalcularEstadoSugerencias();
    this.recordarEquivalenciaCodigo = false;
    this.modalSugerenciasMismaFacturaVisible = true;
    this.cdr.detectChanges();
  }

  // =========================================================================
  // MODAL: COMPARAR DÉBITO VS. PRESTACIÓN SUGERIDA (DESDE HOVER EN VINCULAR)
  // =========================================================================

  @HostListener('document:keydown', ['$event'])
  onKeydownComparacionVincular(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.modalVisible) {
        event.preventDefault();
        if (this.modalCancelarCb) {
          this.modalCancelarCb();
        } else {
          this.cerrarModal();
        }
        return;
      }
      if (this.itemEditandoMotivoConcId !== null) {
        event.preventDefault();
        this.cancelarEdicionMotivoInline();
        return;
      }
      if (this.modalDetalleConciliacionVisible) {
        event.preventDefault();
        this.cerrarModalDetalleConciliacion();
        return;
      }
      if (this.modalComparacionVincularVisible) {
        event.preventDefault();
        this.cerrarModalComparacionVincular();
        return;
      }
      if (this.modalBuscarEnFacturaActualVisible) {
        event.preventDefault();
        this.cerrarModalBuscarEnFacturaActual();
        return;
      }
      if (this.modalSugerenciasMismaFacturaVisible) {
        event.preventDefault();
        this.cerrarModalSugerenciasMismaFactura();
        return;
      }
      if (this.modalConciliacionVisible) {
        event.preventDefault();
        this.cerrarModalConciliacion();
        return;
      }
    }

    if (!this.modalComparacionVincularVisible) return;

    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toUpperCase() || '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      return;
    }

    if (event.key === 'ArrowLeft' && this.candidatasParaComparar.length > 1) {
      event.preventDefault();
      this.navegarCandidataComparacion(-1);
    } else if (event.key === 'ArrowRight' && this.candidatasParaComparar.length > 1) {
      event.preventDefault();
      this.navegarCandidataComparacion(1);
    }
  }

  abrirModalComparacionVincular(
    it: DebitoConciliadoItem,
    candInicial?: CandidataMismaFactura | null,
    event?: Event
  ): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const baseLista = (Array.isArray(it.candidatasMismaFactura) ? it.candidatasMismaFactura : [])
      .filter(c => !this.isCandidataLocalBloqueada(c));
    const recLibre = it.candidataRecomendada && !this.isCandidataLocalBloqueada(it.candidataRecomendada)
      ? it.candidataRecomendada
      : null;
    const preferida = candInicial || recLibre || baseLista[0] || null;
    if (!preferida) {
      this.mostrarAlerta('No hay prestaciones libres disponibles para sugerir en este débito.', undefined, 'peligro');
      return;
    }

    const yaIncluida = baseLista.some(c => Number(c.idAmbLiquidado) === Number(preferida.idAmbLiquidado));
    if (!yaIncluida) {
      baseLista.unshift(preferida);
    }

    const idxInicial = baseLista.findIndex(c => Number(c.idAmbLiquidado) === Number(preferida.idAmbLiquidado));

    this.itemConciliacionParaComparar = it;
    this.candidatasParaComparar = baseLista;
    this.indiceCandidataComparacion = idxInicial >= 0 ? idxInicial : 0;
    this.motivoComparacionSeleccionado = (it.motivoHomologado || '').trim();
    this.recordarEquivalenciaCodigoComparacion = false;
    this.recordarHomologacionMotivoComparacion = false;
    this.modalComparacionVincularVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalComparacionVincular(detectarCambios: boolean = true): void {
    this.modalComparacionVincularVisible = false;
    this.itemConciliacionParaComparar = null;
    this.candidatasParaComparar = [];
    this.indiceCandidataComparacion = 0;
    this.motivoComparacionSeleccionado = '';
    this.recordarEquivalenciaCodigoComparacion = false;
    this.recordarHomologacionMotivoComparacion = false;
    if (detectarCambios) {
      this.cdr.detectChanges();
    }
  }

  get candidataActualComparacion(): CandidataMismaFactura | null {
    if (!this.candidatasParaComparar || this.candidatasParaComparar.length === 0) {
      return null;
    }
    return this.candidatasParaComparar[this.indiceCandidataComparacion] || null;
  }

  esCandidataRecomendadaActualComparacion(): boolean {
    const it = this.itemConciliacionParaComparar;
    const cand = this.candidataActualComparacion;
    if (!it?.candidataRecomendada || !cand) return false;
    return Number(it.candidataRecomendada.idAmbLiquidado) === Number(cand.idAmbLiquidado);
  }

  navegarCandidataComparacion(delta: -1 | 1): void {
    const total = this.candidatasParaComparar.length;
    if (total <= 1) return;
    this.indiceCandidataComparacion = (this.indiceCandidataComparacion + delta + total) % total;
    this.recordarEquivalenciaCodigoComparacion = false;
    this.cdr.detectChanges();
  }

  getPrestacionLocalParaCandidata(cand?: CandidataMismaFactura | null): Prestacion | null {
    if (!cand || cand.idAmbLiquidado == null) {
      return null;
    }
    return this.getPrestacionById(cand.idAmbLiquidado) || null;
  }

  private formatearImporteComparacion(valor?: number | null): string {
    const num = Number(valor || 0);
    return '$' + num.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private normalizarCarnetComparacion(valor?: string | null): string {
    return (valor || '').replace(/[^0-9A-Za-z]/g, '').replace(/^0+/, '').toUpperCase();
  }

  getComparacionCamposVincular(): FilaComparacionVincular[] {
    const it = this.itemConciliacionParaComparar;
    const cand = this.candidataActualComparacion;
    if (!it || !cand) return [];

    const prest = this.getPrestacionLocalParaCandidata(cand);
    const filas: FilaComparacionVincular[] = [];

    // 1. Paciente
    const pacDeb = (it.paciente || '').trim();
    const pacPrest = (cand.paciente || prest?.paciente || (!cand.pacienteDistinto ? pacDeb : '') || '').trim();
    if (cand.pacienteDistinto) {
      filas.push({
        campo: 'Paciente',
        valorDebito: pacDeb || 'Sin nombre',
        valorPrestacion: pacPrest || '-',
        estado: 'warn',
        etiquetaEstado: 'Otro paciente'
      });
    } else if (pacDeb && pacPrest) {
      const mismoPac = this.normalizarTextoFiltroConciliacion(pacDeb) === this.normalizarTextoFiltroConciliacion(pacPrest);
      filas.push({
        campo: 'Paciente',
        valorDebito: pacDeb,
        valorPrestacion: pacPrest,
        estado: 'match',
        etiquetaEstado: mismoPac ? 'Coincide' : 'Equivalente'
      });
    } else {
      filas.push({
        campo: 'Paciente',
        valorDebito: pacDeb || 'Sin nombre',
        valorPrestacion: pacPrest || '-',
        estado: 'info',
        etiquetaEstado: 'Sin dato'
      });
    }

    // 2. Socio / Carnet
    const carnetDeb = (it.socio || '').trim();
    const carnetPrest = (cand.carnet || prest?.carnet || '').trim();
    const cDebNorm = this.normalizarCarnetComparacion(carnetDeb);
    const cPrestNorm = this.normalizarCarnetComparacion(carnetPrest);
    let estCarnet: FilaComparacionVincular['estado'] = 'info';
    let lblCarnet = 'Sin dato';
    if (cDebNorm && cPrestNorm) {
      const igualCarnet = cDebNorm === cPrestNorm || cDebNorm.includes(cPrestNorm) || cPrestNorm.includes(cDebNorm);
      estCarnet = igualCarnet ? 'match' : 'diff';
      lblCarnet = igualCarnet ? 'Coincide' : 'Difiere';
    }
    filas.push({
      campo: 'Socio / Carnet',
      valorDebito: carnetDeb || '-',
      valorPrestacion: carnetPrest || '-',
      estado: estCarnet,
      etiquetaEstado: lblCarnet,
      esNumerico: true
    });

    // 3. Fecha
    const fechaDeb = (it.fecha || '').trim();
    const fechaPrest = (cand.fecha || prest?.fecha || '').trim();
    let estFecha: FilaComparacionVincular['estado'] = 'info';
    let lblFecha = 'Sin dato';
    let detFecha: string | undefined;
    if (fechaDeb && fechaPrest) {
      const msDeb = this.parseFechaConciliacionMs(fechaDeb);
      const msPrest = this.parseFechaConciliacionMs(fechaPrest);
      if (fechaDeb === fechaPrest || (msDeb > 0 && msDeb === msPrest)) {
        estFecha = 'match';
        lblFecha = 'Misma fecha';
      } else {
        estFecha = 'diff';
        lblFecha = 'Fecha distinta';
        if (msDeb > 0 && msPrest > 0) {
          const diffDias = Math.round(Math.abs(msDeb - msPrest) / 86400000);
          detFecha = `${diffDias} día${diffDias === 1 ? '' : 's'} de diferencia`;
        }
      }
    }
    filas.push({
      campo: 'Fecha',
      valorDebito: fechaDeb || '-',
      valorPrestacion: fechaPrest || '-',
      estado: estFecha,
      etiquetaEstado: lblFecha,
      detalleEstado: detFecha,
      esNumerico: true
    });

    // 4. Código de práctica
    const codDeb = (it.codigo || '').trim();
    const codPrest = (cand.codigo || prest?.codigo || '').trim();
    const nCodDeb = this.normalizarCodigoParaEquivalencia(codDeb);
    const nCodPrest = this.normalizarCodigoParaEquivalencia(codPrest);
    const mismoCod = !!cand.coincideCodigo || (!!nCodDeb && nCodDeb === nCodPrest);
    filas.push({
      campo: 'Código',
      valorDebito: codDeb ? this.formatearCodigoPracticaConciliacion(codDeb) : '-',
      valorPrestacion: codPrest ? this.formatearCodigoPracticaConciliacion(codPrest) : '-',
      estado: !codDeb || !codPrest ? 'info' : (mismoCod ? 'match' : 'diff'),
      etiquetaEstado: !codDeb || !codPrest ? 'Sin dato' : (mismoCod ? 'Mismo código' : 'Código distinto'),
      esCodigo: true
    });

    // 5. Descripción
    const descDeb = (it.descripcion || '').trim();
    const descPrest = (cand.descripcion || prest?.descripcion || '').trim();
    const descIgual = !!descDeb && !!descPrest &&
      this.normalizarTextoFiltroConciliacion(descDeb) === this.normalizarTextoFiltroConciliacion(descPrest);
    filas.push({
      campo: 'Descripción',
      valorDebito: descDeb || '-',
      valorPrestacion: descPrest || '-',
      estado: descIgual ? 'match' : 'info',
      etiquetaEstado: descIgual ? 'Idéntica' : 'Referencia'
    });

    // 6. Médico / Efector
    const medDeb = (it.medico || '').trim();
    const medPrest = (cand.medico || prest?.medico || '').trim();
    const efectorPrest = (cand.efector || prest?.efector || '').trim();
    let textoMedPrest = medPrest;
    if (efectorPrest && this.normalizarTextoFiltroConciliacion(efectorPrest) !== this.normalizarTextoFiltroConciliacion(medPrest)) {
      textoMedPrest = medPrest ? `${medPrest} (Efector: ${efectorPrest})` : efectorPrest;
    }
    let estMed: FilaComparacionVincular['estado'] = 'info';
    let lblMed = medPrest || efectorPrest ? 'Dato de factura' : 'Sin dato';
    if (cand.coincideMedico) {
      estMed = 'match';
      lblMed = 'Mismo médico';
    } else if (medDeb && (medPrest || efectorPrest)) {
      const igualMed = this.normalizarTextoFiltroConciliacion(medDeb) === this.normalizarTextoFiltroConciliacion(medPrest || efectorPrest);
      estMed = igualMed ? 'match' : 'diff';
      lblMed = igualMed ? 'Mismo médico' : 'Otro médico';
    }
    filas.push({
      campo: 'Médico / Efector',
      valorDebito: medDeb || '-',
      valorPrestacion: textoMedPrest || '-',
      estado: estMed,
      etiquetaEstado: lblMed
    });

    // 7. Importe Facturado
    const facDeb = Number(it.facturado || 0);
    const facPrest = Number(cand.totalFacturado ?? prest?.total ?? 0);
    const diffFac = facDeb - facPrest;
    let estFac: FilaComparacionVincular['estado'] = 'info';
    let lblFac = 'Referencia';
    let detFac: string | undefined;
    if (facDeb <= 0 && facPrest > 0) {
      estFac = 'info';
      lblFac = 'No informado';
    } else if (cand.coincideImporte || Math.abs(diffFac) <= 0.05) {
      estFac = 'match';
      lblFac = 'Mismo importe';
    } else {
      estFac = 'diff';
      lblFac = 'Difiere';
      const signo = diffFac > 0 ? '+' : '-';
      detFac = `Dif. ${signo}${this.formatearImporteComparacion(Math.abs(diffFac))}`;
    }
    filas.push({
      campo: 'Facturado',
      valorDebito: facDeb > 0 ? this.formatearImporteComparacion(facDeb) : '-',
      valorPrestacion: this.formatearImporteComparacion(facPrest),
      estado: estFac,
      etiquetaEstado: lblFac,
      detalleEstado: detFac,
      esNumerico: true
    });

    // 8. Importe Debitado vs. Total Facturado
    const debAmt = Number(it.debitado || 0);
    let estDeb: FilaComparacionVincular['estado'] = 'info';
    let lblDeb = 'A aplicar';
    let detDeb: string | undefined;
    let textoPrestDeb = facPrest > 0 ? `Sobre ${this.formatearImporteComparacion(facPrest)}` : '-';
    if (facPrest > 0) {
      const pct = Math.round((debAmt / facPrest) * 1000) / 10;
      const pctFmt = pct.toLocaleString('es-AR');
      if (debAmt > facPrest + 0.05) {
        estDeb = 'warn';
        lblDeb = `Supera facturado · ${pctFmt}%`;
        detDeb = `${pctFmt}% del total`;
      } else if (Math.abs(debAmt - facPrest) <= 0.05) {
        estDeb = 'match';
        lblDeb = 'Débito total (100%)';
      } else {
        estDeb = 'info';
        lblDeb = `Débito parcial (${pctFmt}%)`;
      }
    }
    filas.push({
      campo: 'Debitado',
      valorDebito: this.formatearImporteComparacion(debAmt),
      valorPrestacion: textoPrestDeb,
      estado: estDeb,
      etiquetaEstado: lblDeb,
      detalleEstado: detDeb,
      esNumerico: true
    });

    return filas;
  }

  getAlertasComparacionVincular(): AlertaComparacionVincular[] {
    const it = this.itemConciliacionParaComparar;
    const cand = this.candidataActualComparacion;
    if (!it || !cand) return [];

    const alertas: AlertaComparacionVincular[] = [];
    const prest = this.getPrestacionLocalParaCandidata(cand);

    if (cand.pacienteDistinto) {
      alertas.push({
        tipo: 'warn',
        titulo: 'Paciente distinto en factura',
        detalle: `La prestación pertenece a ${cand.paciente || prest?.paciente || 'otro paciente'}${cand.carnet || prest?.carnet ? ' (Carnet ' + (cand.carnet || prest?.carnet) + ')' : ''}. Verificá que corresponda antes de vincular.`
      });
    }

    if (this.tieneNcPrevia(prest)) {
      alertas.push({
        tipo: 'danger',
        titulo: 'Prestación con Nota de Crédito previa',
        detalle: `Esta prestación ya figura imputada en ${this.formatearNcPrevia(prest)} y está protegida contra modificaciones por importación.`
      });
    } else if (prest && this.prestacionTieneDebitoONcPrevio(prest)) {
      alertas.push({
        tipo: 'danger',
        titulo: 'Prestación ya trabajada',
        detalle: `Esta prestación ya registra débito o auditoría previa ($${(Number(prest.importeDebitado) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) y está protegida contra modificaciones por importación.`
      });
    }

    const conflicto = (this.resumenConciliacion?.items || []).find(other => {
      if (other.idTemporal === it.idTemporal) return false;
      if (other.estado !== 'MATCH_EXACTO' && other.estado !== 'MATCH_PRORRATEO') return false;
      if (other.idAmbLiquidado != null && Number(other.idAmbLiquidado) === Number(cand.idAmbLiquidado)) {
        return true;
      }
      return Array.isArray(other.prorrateoItems) &&
        other.prorrateoItems.some(pi => Number(pi.idAmbLiquidado) === Number(cand.idAmbLiquidado));
    });
    if (conflicto) {
      alertas.push({
        tipo: 'warn',
        titulo: 'Prestación ya vinculada en esta conciliación',
        detalle: `Actualmente está asociada al débito de ${conflicto.paciente || 'otro ítem'} (${conflicto.codigo || '-'} · ${this.formatearImporteComparacion(conflicto.debitado)}).`
      });
    }

    return alertas;
  }

  puedeRecordarHomologacionMotivoComparacion(): boolean {
    const it = this.itemConciliacionParaComparar;
    const codCob = (this.resumenConciliacion?.codigoCobertura || '').trim();
    const motOrig = (it?.motivoOriginal || '').trim();
    const motNuevo = (this.motivoComparacionSeleccionado || '').trim();
    if (!it || !codCob || !motOrig || !motNuevo) return false;
    if (this.esMotivoHeredadoConciliacion(it)) return false;
    return motNuevo !== (it.motivoHomologado || '').trim();
  }

  confirmarVinculacionDesdeComparacion(): void {
    const it = this.itemConciliacionParaComparar;
    const cand = this.candidataActualComparacion;
    if (!it || !cand) return;
    if (this.isCandidataLocalBloqueada(cand)) {
      this.mostrarAlerta('Esta prestación ya se encuentra trabajada y está protegida contra modificaciones por importación.', undefined, 'error');
      return;
    }

    const motivoNuevo = (this.motivoComparacionSeleccionado || '').trim();
    const motivoAnterior = (it.motivoHomologado || '').trim();
    const recordarMotivo = this.recordarHomologacionMotivoComparacion && this.puedeRecordarHomologacionMotivoComparacion();
    const guardarEqCodigo = this.recordarEquivalenciaCodigoComparacion;
    const descDebito = it.descripcion;
    const motOriginalLimpio = (it.motivoOriginal || '').trim();
    const codCob = (this.resumenConciliacion?.codigoCobertura || '').trim();

    if (motivoNuevo !== motivoAnterior) {
      it.motivoHomologado = motivoNuevo;
      this._concVersionMotivos++;
    }

    if (recordarMotivo && codCob && motOriginalLimpio && motivoNuevo) {
      // Propagar también al resto de filas sin motivo que compartan el mismo motivo original en el modal
      const origNorm = motOriginalLimpio.toUpperCase();
      (this.resumenConciliacion?.items || []).forEach(otro => {
        if (
          otro.idTemporal !== it.idTemporal &&
          (!otro.motivoHomologado || otro.motivoHomologado.trim() === '') &&
          (otro.motivoOriginal || '').trim().toUpperCase() === origNorm
        ) {
          otro.motivoHomologado = motivoNuevo;
        }
      });
      this._concVersionMotivos++;

      this.guardarHomologacionMotivoEnCobertura(motOriginalLimpio, motivoNuevo);
    }

    this.vincularCandidataDirecta(it, cand);

    if (guardarEqCodigo && this.codigosDifierenParaEquivalencia(it.codigo, cand.codigo)) {
      this.guardarEquivalenciaCodigoAprendida(it.codigo, cand.codigo, descDebito, cand.descripcion);
    }

    this.cerrarModalComparacionVincular();
  }

  abrirSugerenciasDesdeComparacion(): void {
    const it = this.itemConciliacionParaComparar;
    if (!it) return;
    this.cerrarModalComparacionVincular(false);
    this.abrirModalSugerenciasMismaFactura(it);
  }

  abrirBuscarFacturaActualDesdeComparacion(): void {
    const it = this.itemConciliacionParaComparar;
    if (!it) return;
    this.cerrarModalComparacionVincular(false);
    this.abrirModalBuscarEnFacturaActual(it);
  }

  detectarEnOtraFacturaDesdeComparacion(): void {
    const it = this.itemConciliacionParaComparar;
    if (!it) return;
    this.cerrarModalComparacionVincular(false);
    if (it.comprobanteSugerido) {
      this.aplicarSugerenciaOtraFactura(it);
    } else {
      this.abrirModalImportarParaItemConciliacion(it);
    }
  }

  cargarComoExternaDesdeComparacion(): void {
    const it = this.itemConciliacionParaComparar;
    if (!it) return;
    this.cerrarModalComparacionVincular(false);
    this.itemsConciliacionSeleccionados.clear();
    this.itemsConciliacionSeleccionados.add(it.idTemporal);
    this.cargarSeleccionadasComoExternas();
  }

  cerrarModalSugerenciasMismaFactura(): void {
    this.modalSugerenciasMismaFacturaVisible = false;
    this.itemConciliacionParaSugerencias = null;
    this.candidataMismaFacturaSeleccionada = null;
    this.candidatasMismaFacturaSeleccionadas = [];
    this.importesProrrateoSugerencias = {};
    this.prorrateoEditadoManualSugerencias = false;
    this.filtroSugerenciasCodigo = '';
    this.filtroSugerenciasDescripcion = '';
    this.columnaOrdenSugerencias = '';
    this.direccionOrdenSugerencias = 'asc';
    this.sugIdsSeleccionadasSet = new Set();
    this.sugAmbsOtroDebitoSet = new Set();
    this.recordarEquivalenciaCodigo = false;
    this.cdr.detectChanges();
  }

  onCambioFiltroSugerencias(): void {
    this.cdr.detectChanges();
  }

  limpiarFiltrosSugerenciasMismaFactura(): void {
    this.filtroSugerenciasCodigo = '';
    this.filtroSugerenciasDescripcion = '';
    this.cdr.detectChanges();
  }

  tieneFiltrosSugerenciasActivos(): boolean {
    return !!(this.filtroSugerenciasCodigo.trim() || this.filtroSugerenciasDescripcion.trim());
  }

  ordenarSugerenciasMismaFactura(columna: string): void {
    if (this.columnaOrdenSugerencias === columna) {
      if (this.direccionOrdenSugerencias === 'asc') {
        this.direccionOrdenSugerencias = 'desc';
      } else {
        this.columnaOrdenSugerencias = '';
        this.direccionOrdenSugerencias = 'asc';
      }
    } else {
      this.columnaOrdenSugerencias = columna;
      this.direccionOrdenSugerencias = 'asc';
    }
    this.cdr.detectChanges();
  }

  trackByCandidataSugerencias(_index: number, cand: CandidataMismaFactura): number {
    return cand.idAmbLiquidado;
  }

  private getValorCoincidenciasSugerencia(cand: CandidataMismaFactura): string {
    const itemId = this.itemConciliacionParaSugerencias?.idTemporal;
    const etiquetas: string[] = [];
    if (itemId && this.isAmbYaVinculadoEnConciliacion(cand.idAmbLiquidado, itemId)) {
      etiquetas.push('Ya vinculada');
    }
    if (cand.pacienteDistinto) etiquetas.push('Otro paciente');
    if (cand.coincideImporte) etiquetas.push('Mismo Importe');
    if (cand.coincideMedico) etiquetas.push('Mismo Médico');
    if (cand.coincideCodigo) etiquetas.push('Misma Práctica');
    return etiquetas.join(' ');
  }

  getCandidatasSugerenciasVisibles(): CandidataMismaFactura[] {
    const base = this.itemConciliacionParaSugerencias?.candidatasMismaFactura || [];
    const codFiltro = this.normalizarTextoFiltroConciliacion(this.filtroSugerenciasCodigo);
    const descFiltro = this.normalizarTextoFiltroConciliacion(this.filtroSugerenciasDescripcion);

    const filtradas = (codFiltro || descFiltro)
      ? base.filter(cand => {
          if (codFiltro) {
            const codNorm = this.normalizarTextoFiltroConciliacion(cand.codigo || '');
            if (!codNorm.includes(codFiltro)) return false;
          }
          if (descFiltro) {
            const descNorm = this.normalizarTextoFiltroConciliacion(cand.descripcion || '');
            if (!descNorm.includes(descFiltro)) return false;
          }
          return true;
        })
      : base;

    if (!this.columnaOrdenSugerencias) {
      return filtradas;
    }

    const factor = this.direccionOrdenSugerencias === 'asc' ? 1 : -1;
    const col = this.columnaOrdenSugerencias;
    return [...filtradas].sort((a, b) => {
      let cmp = 0;
      switch (col) {
        case 'fecha': {
          const msA = this.parseFechaConciliacionMs(a.fecha || '');
          const msB = this.parseFechaConciliacionMs(b.fecha || '');
          cmp = msA !== msB
            ? msA - msB
            : (a.fecha || '').localeCompare(b.fecha || '', 'es', { sensitivity: 'base' });
          break;
        }
        case 'codigo':
          cmp = (a.codigo || '').localeCompare(b.codigo || '', 'es', { numeric: true, sensitivity: 'base' });
          break;
        case 'descripcion':
          cmp = (a.descripcion || '').localeCompare(b.descripcion || '', 'es', { sensitivity: 'base' });
          break;
        case 'medico': {
          const medA = (a.medico || a.efector || '').trim();
          const medB = (b.medico || b.efector || '').trim();
          cmp = medA.localeCompare(medB, 'es', { sensitivity: 'base' });
          break;
        }
        case 'totalFacturado':
          cmp = (a.totalFacturado || 0) - (b.totalFacturado || 0);
          break;
        case 'debitoAplicar':
          cmp = (this.importesProrrateoSugerencias[a.idAmbLiquidado] || 0) -
                (this.importesProrrateoSugerencias[b.idAmbLiquidado] || 0);
          break;
        case 'coincidencias': {
          const cA = this.getValorCoincidenciasSugerencia(a);
          const cB = this.getValorCoincidenciasSugerencia(b);
          cmp = cA.localeCompare(cB, 'es', { sensitivity: 'base' });
          break;
        }
      }
      return cmp * factor;
    });
  }

  isCandidataLocalSeleccionada(cand: CandidataMismaFactura): boolean {
    return this.candidatasMismaFacturaSeleccionadas.some(c => c.idAmbLiquidado === cand.idAmbLiquidado);
  }

  seleccionarCandidataLocal(cand: CandidataMismaFactura): void {
    this.toggleCandidataLocal(cand);
  }

  toggleCandidataLocal(cand: CandidataMismaFactura): void {
    const yaEstaba = this.isCandidataLocalSeleccionada(cand);
    if (!yaEstaba && this.isCandidataLocalBloqueada(cand)) {
      return;
    }
    if (yaEstaba) {
      this.candidatasMismaFacturaSeleccionadas = this.candidatasMismaFacturaSeleccionadas.filter(
        c => c.idAmbLiquidado !== cand.idAmbLiquidado
      );
    } else {
      this.candidatasMismaFacturaSeleccionadas = [...this.candidatasMismaFacturaSeleccionadas, cand];
    }
    this.candidataMismaFacturaSeleccionada = this.candidatasMismaFacturaSeleccionadas[0] || null;
    this.prorrateoEditadoManualSugerencias = false;
    this.recalcularDistribucionSugerencias();
    this.recalcularEstadoSugerencias();
    this.recordarEquivalenciaCodigo = false;
    this.cdr.detectChanges();
  }

  onImporteProrrateoSugerenciaChange(cand: CandidataMismaFactura, valor: unknown): void {
    const num = Math.max(0, this.redondear2(Number(valor)));
    this.importesProrrateoSugerencias = {
      ...this.importesProrrateoSugerencias,
      [cand.idAmbLiquidado]: Number.isFinite(num) ? num : 0
    };
    this.prorrateoEditadoManualSugerencias = true;
    this.cdr.detectChanges();
  }

  recalcularProrrateoSugerencias(): void {
    this.prorrateoEditadoManualSugerencias = false;
    this.recalcularDistribucionSugerencias();
    this.cdr.detectChanges();
  }

  confirmarVinculacionMismaFactura(): void {
    const it = this.itemConciliacionParaSugerencias;
    const seleccionadas = this.candidatasMismaFacturaSeleccionadas;
    if (!it || !seleccionadas || seleccionadas.length === 0) return;

    const entradas = seleccionadas.map(c => ({
      idAmbLiquidado: c.idAmbLiquidado,
      codigo: c.codigo || '',
      descripcion: c.descripcion || '',
      facturado: Number(c.totalFacturado || c.totalNeto || 0),
      paciente: c.paciente || it.paciente || '',
      fecha: c.fecha || it.fecha || '',
      medico: c.medico || c.efector || ''
    }));
    const equiv = this.getCodigoEquivalenciaParaModal('sugerencias');
    this.aplicarVinculacionManualModal(it, entradas, this.importesProrrateoSugerencias, equiv);
    this.cerrarModalSugerenciasMismaFactura();
  }

  abrirModalBuscarFacturaActualDesdeModal(): void {
    const it = this.itemConciliacionParaSugerencias;
    if (!it) return;
    this.cerrarModalSugerenciasMismaFactura();
    this.abrirModalBuscarEnFacturaActual(it);
  }

  detectarEnOtraFacturaDesdeModal(): void {
    const it = this.itemConciliacionParaSugerencias;
    if (!it) return;
    this.cerrarModalSugerenciasMismaFactura();
    if (it.comprobanteSugerido) {
      this.aplicarSugerenciaOtraFactura(it);
    } else {
      this.abrirModalImportarParaItemConciliacion(it);
    }
  }

  cargarComoExternaDesdeModal(): void {
    const it = this.itemConciliacionParaSugerencias;
    if (!it) return;
    this.cerrarModalSugerenciasMismaFactura();
    this.itemsConciliacionSeleccionados.clear();
    this.itemsConciliacionSeleccionados.add(it.idTemporal);
    this.cargarSeleccionadasComoExternas();
  }

  abrirModalReelegirPrestacion(it: DebitoConciliadoItem): void {
    this.abrirModalBuscarEnFacturaActual(it, { modoReeleccion: true });
  }

  abrirModalBuscarEnFacturaActual(it: DebitoConciliadoItem, opciones?: { modoReeleccion?: boolean }): void {
    const yaMatcheado = it.estado === 'MATCH_EXACTO' || it.estado === 'MATCH_PRORRATEO';
    this.itemConciliacionParaFacturaActual = it;
    this.filtroTextoFacturaActual = '';
    this.limiteRenderFacturaActual = this.LOTE_RENDER_FACTURA_ACTUAL;
    this._facturaActualFilterCacheKey = '';
    this.modoReeleccionFacturaActual = !!opciones?.modoReeleccion || yaMatcheado;
    this.soloDisponiblesFacturaActual = this.modoReeleccionFacturaActual;
    this.candidataFacturaActualSeleccionada = null;
    this.candidatasFacturaActualSeleccionadas = [];
    this._idsSeleccionadosFacturaActual.clear();
    this.importesProrrateoFacturaActual = {};
    this.prorrateoEditadoManualFacturaActual = false;
    this.recordarEquivalenciaCodigo = false;
    this.prepararCandidatasFacturaActual(it);
    this.modalBuscarEnFacturaActualVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalBuscarEnFacturaActual(): void {
    this.modalBuscarEnFacturaActualVisible = false;
    this.itemConciliacionParaFacturaActual = null;
    this.modoReeleccionFacturaActual = false;
    this.soloDisponiblesFacturaActual = false;
    this.candidatasFacturaActual = [];
    this.candidatasFacturaActualFiltradasCache = [];
    this.candidatasFacturaActualVisiblesCache = [];
    this._facturaActualFilterCacheKey = '';
    this.candidataFacturaActualSeleccionada = null;
    this.candidatasFacturaActualSeleccionadas = [];
    this._idsSeleccionadosFacturaActual.clear();
    this.importesProrrateoFacturaActual = {};
    this.prorrateoEditadoManualFacturaActual = false;
    this.recordarEquivalenciaCodigo = false;
    this.cdr.detectChanges();
  }

  private normalizarRapidoUpper(valor?: string | null): string {
    const raw = (valor || '').trim();
    if (!raw) return '';
    const upper = raw.toUpperCase();
    return /[ÁÉÍÓÚÀÈÌÒÙÄËÏÖÜÑ]/.test(upper)
      ? upper.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      : upper;
  }

  prepararCandidatasFacturaActual(it: DebitoConciliadoItem): void {
    const nCode = (it.codigo || '').replace(/[^0-9A-Za-z]/g, '').replace(/^0+/, '');
    const itMed = this.normalizarRapidoUpper(it.medico || it.candidataRecomendada?.medico || '');
    const itPac = this.normalizarRapidoUpper(it.paciente || '');
    const itAmt = Number(it.facturadoArchivo ?? it.facturado ?? it.debitado ?? 0) || Number(it.debitado || 0);
    const idsAsignadosActual = new Set(this.getIdsAsignadosEnItem(it));
    const ambsOtroDebito = this.getAmbsYaVinculadosEnConciliacion(it.idTemporal);
    const fechaItem = it.fecha || '';

    const prestacionesList = this.prestaciones || [];
    const lista: CandidataFacturaActualItem[] = [];
    for (let i = 0; i < prestacionesList.length; i++) {
      const p = prestacionesList[i];
      if (p.id == null) continue;
      const pid = Number(p.id);
      const asignadaActual = idsAsignadosActual.has(pid);
      const ocupadaOtroDebito = ambsOtroDebito.has(pid);
      const tieneDebitoONcPrevio = !asignadaActual && this.prestacionTieneDebitoONcPrevio(p);

      let score = 0;
      const pCode = (p.codigo || '').replace(/[^0-9A-Za-z]/g, '').replace(/^0+/, '');
      const pMed = this.normalizarRapidoUpper(p.medico || p.efector || '');
      const pPac = this.normalizarRapidoUpper(p.paciente || '');
      const pAmt = p.total || p.totalNeto || 0;
      const pFecha = p.fecha || '';

      if (asignadaActual) score += 200;
      if (itPac && pPac && (pPac.includes(itPac) || itPac.includes(pPac))) score += 25;

      const coincideFecha = !!pFecha && pFecha === fechaItem;
      if (coincideFecha) score += 40;

      const coincideCodigo = !!pCode && !!nCode && (pCode === nCode || nCode.startsWith(pCode) || pCode.startsWith(nCode));
      if (coincideCodigo) score += 40;

      const coincideImporte = Math.abs(pAmt - itAmt) < 0.05;
      if (coincideImporte) score += 40;

      const coincideMedico = !!itMed && !!pMed && (pMed.includes(itMed) || itMed.includes(pMed));
      if (coincideMedico) score += 30;

      lista.push({
        id: pid,
        paciente: p.paciente || '',
        carnet: p.carnet || '',
        fecha: pFecha,
        codigo: p.codigo || '',
        descripcion: p.descripcion || '',
        medico: p.medico || '',
        efector: p.efector || '',
        totalNeto: p.totalNeto || 0,
        total: p.total || 0,
        coincideFecha,
        coincideCodigo,
        coincideMedico,
        coincideImporte,
        score,
        asignadaActual,
        ocupadaOtroDebito,
        tieneDebitoONcPrevio
      });
    }

    // Ordenar: asignadas actuales / libres de mayor score primero, luego prestaciones con valor, luego fecha descendente
    lista.sort((a, b) => {
      if (!!a.asignadaActual !== !!b.asignadaActual) return a.asignadaActual ? -1 : 1;
      const aOcup = !!a.ocupadaOtroDebito || !!a.tieneDebitoONcPrevio;
      const bOcup = !!b.ocupadaOtroDebito || !!b.tieneDebitoONcPrevio;
      if (aOcup !== bOcup) return aOcup ? 1 : -1;
      if (b.score !== a.score) return b.score - a.score;
      const aVal = (Number(a.total || a.totalNeto || 0) > 0) ? 1 : 0;
      const bVal = (Number(b.total || b.totalNeto || 0) > 0) ? 1 : 0;
      if (bVal !== aVal) return bVal - aVal;
      if (a.fecha !== b.fecha) return b.fecha > a.fecha ? 1 : -1;
      return 0;
    });

    this.candidatasFacturaActual = lista;
    this._facturaActualFilterCacheKey = '';
    if (idsAsignadosActual.size > 0) {
      const actuales = lista.filter(c => idsAsignadosActual.has(c.id));
      this.candidatasFacturaActualSeleccionadas = actuales;
      this._idsSeleccionadosFacturaActual = new Set(actuales.map(a => a.id));
      this.candidataFacturaActualSeleccionada = actuales[0] || null;
      if (it.prorrateoItems && it.prorrateoItems.length > 0 && actuales.length >= 2) {
        const mapaInicial: Record<number, number> = {};
        actuales.forEach(a => {
          const pi = it.prorrateoItems!.find(x => Number(x.idAmbLiquidado) === Number(a.id));
          mapaInicial[a.id] = this.redondear2(pi ? Number(pi.importeDebitado || 0) : 0);
        });
        this.importesProrrateoFacturaActual = mapaInicial;
      } else {
        this.recalcularDistribucionFacturaActual();
      }
    } else if (lista.length > 0 && lista[0].score > 0 && !lista[0].ocupadaOtroDebito && !lista[0].tieneDebitoONcPrevio) {
      this.candidataFacturaActualSeleccionada = lista[0];
      this.candidatasFacturaActualSeleccionadas = [lista[0]];
      this._idsSeleccionadosFacturaActual = new Set([lista[0].id]);
      this.recalcularDistribucionFacturaActual();
    }
  }

  getCandidatasFacturaActualFiltradas(): CandidataFacturaActualItem[] {
    const q = (this.filtroTextoFacturaActual || '').trim().toUpperCase();
    const key = `${this.candidatasFacturaActual.length}|${this.soloDisponiblesFacturaActual}|${this.limiteRenderFacturaActual}|${q}`;
    if (this._facturaActualFilterCacheKey === key) {
      return this.candidatasFacturaActualFiltradasCache;
    }
    this._facturaActualFilterCacheKey = key;

    if (!this.soloDisponiblesFacturaActual && !q) {
      this.candidatasFacturaActualFiltradasCache = this.candidatasFacturaActual;
    } else {
      const out: CandidataFacturaActualItem[] = [];
      for (let i = 0; i < this.candidatasFacturaActual.length; i++) {
        const c = this.candidatasFacturaActual[i];
        if (this.soloDisponiblesFacturaActual && !c.asignadaActual && (c.ocupadaOtroDebito || c.tieneDebitoONcPrevio)) {
          continue;
        }
        if (q) {
          const coincide =
            (c.paciente && c.paciente.toUpperCase().includes(q)) ||
            (c.carnet && c.carnet.toUpperCase().includes(q)) ||
            (c.codigo && c.codigo.toUpperCase().includes(q)) ||
            (c.descripcion && c.descripcion.toUpperCase().includes(q)) ||
            (c.medico && c.medico.toUpperCase().includes(q)) ||
            (c.efector && c.efector.toUpperCase().includes(q));
          if (!coincide) continue;
        }
        out.push(c);
      }
      this.candidatasFacturaActualFiltradasCache = out;
    }
    this.candidatasFacturaActualVisiblesCache =
      this.candidatasFacturaActualFiltradasCache.length > this.limiteRenderFacturaActual
        ? this.candidatasFacturaActualFiltradasCache.slice(0, this.limiteRenderFacturaActual)
        : this.candidatasFacturaActualFiltradasCache;
    return this.candidatasFacturaActualFiltradasCache;
  }

  getCandidatasFacturaActualVisibles(): CandidataFacturaActualItem[] {
    this.getCandidatasFacturaActualFiltradas();
    return this.candidatasFacturaActualVisiblesCache;
  }

  trackByCandidataFacturaActual(_index: number, c: CandidataFacturaActualItem): number {
    return c.id;
  }

  cargarMasCandidatasFacturaActual(incremento: number = 150): void {
    this.limiteRenderFacturaActual += incremento;
    this._facturaActualFilterCacheKey = '';
    this.cdr.detectChanges();
  }

  onScrollTablaFacturaActual(event: Event): void {
    const el = event.target as HTMLElement | null;
    if (!el) return;
    if (this.candidatasFacturaActualVisiblesCache.length >= this.candidatasFacturaActualFiltradasCache.length) {
      return;
    }
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
      this.cargarMasCandidatasFacturaActual(150);
    }
  }

  onFiltroFacturaActualChange(): void {
    this.limiteRenderFacturaActual = this.LOTE_RENDER_FACTURA_ACTUAL;
    this._facturaActualFilterCacheKey = '';
    this.cdr.detectChanges();
  }

  onToggleSoloDisponiblesFacturaActual(): void {
    this.limiteRenderFacturaActual = this.LOTE_RENDER_FACTURA_ACTUAL;
    this._facturaActualFilterCacheKey = '';
    this.cdr.detectChanges();
  }

  desvincularItemConciliacion(it: DebitoConciliadoItem): void {
    if (!it || (it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO')) return;
    this.snapshotOriginalDebitoItem(it);
    it.estado = 'NO_ENCONTRADO';
    it.idAmbLiquidado = undefined;
    it.prorrateoItems = undefined;
    it.prestacionEnglobante = undefined;
    if (it.descripcionArchivo !== undefined) {
      it.descripcion = it.descripcionArchivo;
    }
    if (it.facturadoArchivo !== undefined) {
      it.facturado = this.redondear2(Number(it.facturadoArchivo || 0));
    }
    if (this.resumenConciliacion) {
      this.resumenConciliacion.cantidadMatcheadas = Math.max(0, this.resumenConciliacion.cantidadMatcheadas - 1);
      this.resumenConciliacion.cantidadPendientes++;
    }
    this.huboCambiosManualesConciliacion = true;
    this.itemsConciliacionSeleccionados.delete(it.idTemporal);
    this.recalcularEstadoConciliacion();
    this.mostrarAlerta(`Prestación desvinculada. El débito de ${it.paciente || 'este paciente'} volvió a estado Pendiente.`, undefined, 'normal');
    this.cdr.detectChanges();
  }

  desvincularDesdeFacturaActual(): void {
    const it = this.itemConciliacionParaFacturaActual;
    if (!it) return;
    this.desvincularItemConciliacion(it);
    this.cerrarModalBuscarEnFacturaActual();
  }

  abrirModalDetalleConciliacion(it: DebitoConciliadoItem): void {
    this.itemDetalleConciliacion = it;
    this.motivoDetalleSeleccionado = (it.motivoHomologado || '').trim();
    this.recordarHomologacionMotivoDetalle = false;
    this.modalDetalleConciliacionVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalDetalleConciliacion(): void {
    this.modalDetalleConciliacionVisible = false;
    this.itemDetalleConciliacion = null;
    this.motivoDetalleSeleccionado = '';
    this.recordarHomologacionMotivoDetalle = false;
    this.cdr.detectChanges();
  }

  // =========================================================================
  // EDICIÓN DE MOTIVO HOMOLOGADO EN CONCILIACIÓN (INLINE, MASIVA Y DETALLES)
  // =========================================================================

  iniciarEdicionMotivoInline(it: DebitoConciliadoItem, event?: Event): void {
    event?.stopPropagation();
    this.itemEditandoMotivoConcId = it.idTemporal;
    this.motivoInlineTemporal = (it.motivoHomologado || '').trim();
    this.cdr.detectChanges();
  }

  confirmarEdicionMotivoInline(it: DebitoConciliadoItem, nuevoMotivo: string): void {
    const limpio = (nuevoMotivo || '').trim();
    const anterior = (it.motivoHomologado || '').trim();
    this.itemEditandoMotivoConcId = null;
    if (limpio === anterior) {
      this.cdr.detectChanges();
      return;
    }
    this.aplicarCambioMotivoItem(it, limpio, { mostrarBanner: true });
    this.cdr.detectChanges();
  }

  cancelarEdicionMotivoInline(): void {
    this.itemEditandoMotivoConcId = null;
    this.cdr.detectChanges();
  }

  iniciarEdicionMotivoRefInline(it: DebitoConciliadoItem, event?: Event): void {
    event?.stopPropagation();
    this.itemEditandoMotivoRefConcId = it.idTemporal;
    this.motivoRefInlineTemporal = (it.motivoRefacturaHomologado || '').trim();
    this.cdr.detectChanges();
  }

  confirmarEdicionMotivoRefInline(it: DebitoConciliadoItem, nuevoMotivo: string): void {
    const limpio = (nuevoMotivo || '').trim();
    this.itemEditandoMotivoRefConcId = null;
    it.motivoRefacturaHomologado = limpio;
    it.motivoRefacturaCodigoInvalido = false;
    it.motivoRefacturaErrorDetalle = undefined;
    this._concVersionMotivos++;
    this.huboCambiosManualesConciliacion = true;
    this.recalcularEstadoConciliacion();
    this.cdr.detectChanges();
  }

  cancelarEdicionMotivoRefInline(): void {
    this.itemEditandoMotivoRefConcId = null;
    this.cdr.detectChanges();
  }

  private aplicarCambioMotivoItem(
    it: DebitoConciliadoItem,
    nuevoMotivo: string,
    opciones?: { mostrarBanner?: boolean }
  ): void {
    const limpio = (nuevoMotivo || '').trim();
    it.motivoHomologado = limpio;
    it.motivoCodigoInvalido = false;
    it.motivoErrorDetalle = undefined;
    this._concVersionMotivos++;
    this.huboCambiosManualesConciliacion = true;
    this.recalcularEstadoConciliacion();
    if (this.itemDetalleConciliacion?.idTemporal === it.idTemporal) {
      this.motivoDetalleSeleccionado = limpio;
    }

    if (opciones?.mostrarBanner) {
      const motOrigTexto = (it.motivoOriginal || '').trim();
      const motOrigNorm = motOrigTexto.toUpperCase();
      const cantidadSimilares = this.contarFilasSimilaresParaMotivo(it);
      const codCob = (this.resumenConciliacion?.codigoCobertura || '').trim();
      const puedeRecordarCobertura = !!codCob && !!motOrigTexto && !!limpio && !this.esMotivoHeredadoConciliacion(it);
      if (cantidadSimilares > 0 || puedeRecordarCobertura) {
        this.propagacionMotivoBanner = {
          idTemporalSource: it.idTemporal,
          motivoOriginalNorm: motOrigNorm,
          motivoOriginalTexto: motOrigTexto,
          motivoHomologado: limpio,
          cantidadSimilares,
          puedeRecordarCobertura,
          guardadoEnCobertura: false,
          propagado: false
        };
      } else {
        this.propagacionMotivoBanner = null;
      }
    }
  }

  contarFilasSimilaresParaMotivo(sourceItem: DebitoConciliadoItem | null): number {
    if (!sourceItem || this.esMotivoHeredadoConciliacion(sourceItem)) return 0;
    const motOrigNorm = (sourceItem.motivoOriginal || '').trim().toUpperCase();
    if (!motOrigNorm || !this.resumenConciliacion?.items) return 0;
    return this.resumenConciliacion.items.filter(otro =>
      otro.idTemporal !== sourceItem.idTemporal &&
      !this.esMotivoHeredadoConciliacion(otro) &&
      (otro.motivoOriginal || '').trim().toUpperCase() === motOrigNorm &&
      (otro.motivoHomologado || '').trim() !== (sourceItem.motivoHomologado || '').trim()
    ).length;
  }

  private propagarMotivoAFilasSimilares(sourceItem: DebitoConciliadoItem, nuevoMotivo: string): number {
    if (!sourceItem || this.esMotivoHeredadoConciliacion(sourceItem) || !this.resumenConciliacion?.items) {
      return 0;
    }
    const motOrigNorm = (sourceItem.motivoOriginal || '').trim().toUpperCase();
    if (!motOrigNorm) return 0;
    const limpio = (nuevoMotivo || '').trim();
    let actualizadas = 0;
    this.resumenConciliacion.items.forEach(otro => {
      if (
        otro.idTemporal !== sourceItem.idTemporal &&
        !this.esMotivoHeredadoConciliacion(otro) &&
        (otro.motivoOriginal || '').trim().toUpperCase() === motOrigNorm &&
        (otro.motivoHomologado || '').trim() !== limpio
      ) {
        otro.motivoHomologado = limpio;
        actualizadas++;
      }
    });
    if (actualizadas > 0) {
      this._concVersionMotivos++;
      this.huboCambiosManualesConciliacion = true;
      this.recalcularEstadoConciliacion();
    }
    return actualizadas;
  }

  private guardarHomologacionMotivoEnCobertura(motivoOriginal: string, motivoHomologado: string): boolean {
    const codCob = (this.resumenConciliacion?.codigoCobertura || '').trim();
    const origLimpio = (motivoOriginal || '').trim();
    const homLimpio = (motivoHomologado || '').trim();
    if (!codCob || !origLimpio || !homLimpio) return false;
    this.auditoriaService.homologarMotivo(codCob, origLimpio, homLimpio).subscribe({
      error: (err) => {
        console.warn('[Auditoria] No se pudo guardar la homologación de motivo:', err);
      }
    });
    return true;
  }

  aplicarPropagacionMotivoDesdeBanner(): void {
    const banner = this.propagacionMotivoBanner;
    if (!banner || !this.resumenConciliacion?.items) return;
    const src = this.resumenConciliacion.items.find(i => i.idTemporal === banner.idTemporalSource);
    if (!src) return;
    const cant = this.propagarMotivoAFilasSimilares(src, banner.motivoHomologado);
    banner.propagado = true;
    banner.cantidadSimilares = 0;
    if (cant > 0) {
      this.mostrarAlerta(`Motivo aplicado también a ${cant} débito(s) con el mismo texto original.`, undefined, 'exito');
    }
    this.cdr.detectChanges();
  }

  recordarHomologacionDesdeBanner(): void {
    const banner = this.propagacionMotivoBanner;
    if (!banner) return;
    if (this.guardarHomologacionMotivoEnCobertura(banner.motivoOriginalTexto, banner.motivoHomologado)) {
      banner.guardadoEnCobertura = true;
      this.mostrarAlerta(`Homologación guardada para la cobertura ${this.resumenConciliacion?.codigoCobertura}.`, undefined, 'exito');
    }
    this.cdr.detectChanges();
  }

  cerrarBannerPropagacionMotivo(): void {
    this.propagacionMotivoBanner = null;
    this.cdr.detectChanges();
  }

  abrirBarraMotivoMasivoConc(): void {
    if (this.itemsConciliacionSeleccionados.size === 0) return;
    this.mostrarBarraMotivoMasivoConc = !this.mostrarBarraMotivoMasivoConc;
    if (this.mostrarBarraMotivoMasivoConc) {
      this.motivoMasivoConcSeleccionado = '';
      this.recordarHomologacionMotivoMasivo = false;
    }
    this.cdr.detectChanges();
  }

  cerrarBarraMotivoMasivoConc(): void {
    this.mostrarBarraMotivoMasivoConc = false;
    this.motivoMasivoConcSeleccionado = '';
    this.recordarHomologacionMotivoMasivo = false;
    this.cdr.detectChanges();
  }

  getMotivoOriginalUnicoSeleccionados(): string | null {
    const codCob = (this.resumenConciliacion?.codigoCobertura || '').trim();
    if (!codCob || !this.resumenConciliacion?.items) return null;
    const sel = this.resumenConciliacion.items.filter(it => this.itemsConciliacionSeleccionados.has(it.idTemporal));
    const originales = new Set(
      sel
        .filter(it => !this.esMotivoHeredadoConciliacion(it))
        .map(it => (it.motivoOriginal || '').trim())
        .filter(Boolean)
    );
    if (originales.size !== 1) return null;
    return [...originales][0];
  }

  aplicarMotivoMasivoSeleccionadasConc(): void {
    if (!this.resumenConciliacion?.items || this.itemsConciliacionSeleccionados.size === 0) return;
    const limpio = (this.motivoMasivoConcSeleccionado || '').trim();
    const seleccionadas = this.resumenConciliacion.items.filter(it =>
      this.itemsConciliacionSeleccionados.has(it.idTemporal)
    );
    if (seleccionadas.length === 0) return;

    seleccionadas.forEach(it => {
      it.motivoHomologado = limpio;
      it.motivoCodigoInvalido = false;
      it.motivoErrorDetalle = undefined;
      if (this.itemDetalleConciliacion?.idTemporal === it.idTemporal) {
        this.motivoDetalleSeleccionado = limpio;
      }
    });
    this._concVersionMotivos++;
    this.huboCambiosManualesConciliacion = true;
    this.recalcularEstadoConciliacion();

    const origUnico = this.getMotivoOriginalUnicoSeleccionados();
    if (this.recordarHomologacionMotivoMasivo && limpio && origUnico) {
      this.guardarHomologacionMotivoEnCobertura(origUnico, limpio);
    }

    this.mostrarBarraMotivoMasivoConc = false;
    this.mostrarAlerta(
      limpio
        ? `Motivo "${limpio}" asignado a ${seleccionadas.length} débito(s).`
        : `Motivo limpiado en ${seleccionadas.length} débito(s).`,
      undefined,
      'exito'
    );
    this.cdr.detectChanges();
  }

  onCambioMotivoDetalle(nuevoMotivo: string): void {
    const it = this.itemDetalleConciliacion;
    if (!it) return;
    const limpio = (nuevoMotivo || '').trim();
    this.motivoDetalleSeleccionado = limpio;
    this.aplicarCambioMotivoItem(it, limpio, { mostrarBanner: false });
    this.cdr.detectChanges();
  }

  puedeRecordarHomologacionDetalle(it: DebitoConciliadoItem | null): boolean {
    if (!it || this.esMotivoHeredadoConciliacion(it)) return false;
    const codCob = (this.resumenConciliacion?.codigoCobertura || '').trim();
    const motOrig = (it.motivoOriginal || '').trim();
    const motHom = (it.motivoHomologado || '').trim();
    return !!codCob && !!motOrig && !!motHom;
  }

  aplicarMotivoDetalleASimilares(): void {
    const it = this.itemDetalleConciliacion;
    if (!it) return;
    const cant = this.propagarMotivoAFilasSimilares(it, (it.motivoHomologado || '').trim());
    if (cant > 0) {
      this.mostrarAlerta(`Motivo propagado también a ${cant} débito(s) con igual motivo original.`, undefined, 'exito');
    }
    this.cdr.detectChanges();
  }

  recordarHomologacionDesdeDetalle(): void {
    const it = this.itemDetalleConciliacion;
    if (!it) return;
    if (this.guardarHomologacionMotivoEnCobertura(it.motivoOriginal, it.motivoHomologado)) {
      this.recordarHomologacionMotivoDetalle = true;
      this.mostrarAlerta(`Homologación guardada para la cobertura ${this.resumenConciliacion?.codigoCobertura}.`, undefined, 'exito');
    }
    this.cdr.detectChanges();
  }

  reelegirDesdeDetalle(): void {
    const it = this.itemDetalleConciliacion;
    if (!it) return;
    this.cerrarModalDetalleConciliacion();
    this.abrirModalReelegirPrestacion(it);
  }

  desvincularDesdeDetalle(): void {
    const it = this.itemDetalleConciliacion;
    if (!it) return;
    this.desvincularItemConciliacion(it);
    this.cdr.detectChanges();
  }

  abrirSugerenciasDesdeDetalle(): void {
    const it = this.itemDetalleConciliacion;
    if (!it) return;
    this.cerrarModalDetalleConciliacion();
    this.abrirModalSugerenciasMismaFactura(it);
  }

  abrirBuscarFacturaActualDesdeDetalle(): void {
    const it = this.itemDetalleConciliacion;
    if (!it) return;
    this.cerrarModalDetalleConciliacion();
    this.abrirModalBuscarEnFacturaActual(it);
  }

  getDetallePrestacionesAsignadas(it: DebitoConciliadoItem | null): DetallePrestacionAsignada[] {
    if (!it || (it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO')) {
      return [];
    }

    const construirFila = (idAmb: number, debAplicado: number, codFallback?: string, descFallback?: string, facFallback?: number): DetallePrestacionAsignada => {
      const p = this.getPrestacionById(idAmb);
      const totalFac = this.redondear2(Number(p ? (p.total || p.totalNeto || 0) : (facFallback || 0)));
      const deb = this.redondear2(Number(debAplicado || 0));
      const pct = totalFac > 0 ? Math.round((deb / totalFac) * 1000) / 10 : 0;
      const ncComp = p && this.tieneNcPrevia(p) ? this.formatearNcPrevia(p) : '';
      return {
        idAmbLiquidado: idAmb,
        paciente: p?.paciente || it.paciente || '-',
        carnet: p?.carnet || it.socio || '-',
        plan: p?.plan || '-',
        fecha: p?.fecha || it.fecha || '-',
        codigo: p?.codigo || codFallback || '-',
        descripcion: p?.descripcion || descFallback || '-',
        medico: p?.medico || '-',
        efector: p?.efector || '-',
        cantidad: Number(p?.cantidad || 1),
        totalNeto: this.redondear2(Number(p?.totalNeto || 0)),
        coseguro: this.redondear2(Number(p?.coseguro || 0)),
        totalFacturado: totalFac,
        debitadoAplicado: deb,
        porcentajeDebito: pct,
        ncComprobante: ncComp,
        facturaOrigen: p?.facturaOrigenComprobante || '',
        encontradaEnGrilla: !!p
      };
    };

    if (it.prorrateoItems && it.prorrateoItems.length > 0) {
      return it.prorrateoItems.map(pi =>
        construirFila(Number(pi.idAmbLiquidado), Number(pi.importeDebitado || 0), pi.codigo, pi.descripcion, pi.importeFacturado)
      );
    }
    if (it.idAmbLiquidado != null) {
      return [construirFila(Number(it.idAmbLiquidado), Number(it.debitado || 0), it.codigo, it.descripcion, it.facturado)];
    }
    return [];
  }

  getTotalFacturadoDetalleAsignado(it: DebitoConciliadoItem | null): number {
    return this.redondear2(this.getDetallePrestacionesAsignadas(it).reduce((s, r) => s + r.totalFacturado, 0));
  }

  getTotalDebitadoDetalleAsignado(it: DebitoConciliadoItem | null): number {
    return this.redondear2(this.getDetallePrestacionesAsignadas(it).reduce((s, r) => s + r.debitadoAplicado, 0));
  }

  isCandidataFacturaActualSeleccionada(c: CandidataFacturaActualItem): boolean {
    return this._idsSeleccionadosFacturaActual.has(c.id);
  }

  seleccionarCandidataFacturaActual(c: CandidataFacturaActualItem): void {
    this.toggleCandidataFacturaActual(c);
  }

  toggleCandidataFacturaActual(c: CandidataFacturaActualItem): void {
    const yaEstaba = this.isCandidataFacturaActualSeleccionada(c);
    if (!yaEstaba && !c.asignadaActual && (c.tieneDebitoONcPrevio || (this.modoReeleccionFacturaActual && c.ocupadaOtroDebito))) {
      return;
    }
    if (yaEstaba) {
      this.candidatasFacturaActualSeleccionadas = this.candidatasFacturaActualSeleccionadas.filter(sel => sel.id !== c.id);
      this._idsSeleccionadosFacturaActual.delete(c.id);
    } else {
      this.candidatasFacturaActualSeleccionadas = [...this.candidatasFacturaActualSeleccionadas, c];
      this._idsSeleccionadosFacturaActual.add(c.id);
    }
    this.candidataFacturaActualSeleccionada = this.candidatasFacturaActualSeleccionadas[0] || null;
    this.prorrateoEditadoManualFacturaActual = false;
    this.recalcularDistribucionFacturaActual();
    this.recordarEquivalenciaCodigo = false;
    this.cdr.detectChanges();
  }

  onImporteProrrateoFacturaActualChange(c: CandidataFacturaActualItem, valor: unknown): void {
    const num = Math.max(0, this.redondear2(Number(valor)));
    this.importesProrrateoFacturaActual = {
      ...this.importesProrrateoFacturaActual,
      [c.id]: Number.isFinite(num) ? num : 0
    };
    this.prorrateoEditadoManualFacturaActual = true;
    this.cdr.detectChanges();
  }

  recalcularProrrateoFacturaActual(): void {
    this.prorrateoEditadoManualFacturaActual = false;
    this.recalcularDistribucionFacturaActual();
    this.cdr.detectChanges();
  }

  confirmarVinculacionFacturaActual(): void {
    const it = this.itemConciliacionParaFacturaActual;
    const seleccionadas = this.candidatasFacturaActualSeleccionadas;
    if (!it || !seleccionadas || seleccionadas.length === 0) return;

    const entradas = seleccionadas.map(c => ({
      idAmbLiquidado: c.id,
      codigo: c.codigo || '',
      descripcion: c.descripcion || '',
      facturado: Number(c.total || c.totalNeto || 0),
      paciente: c.paciente || it.paciente || '',
      fecha: c.fecha || it.fecha || '',
      medico: c.medico || c.efector || ''
    }));
    const equiv = this.getCodigoEquivalenciaParaModal('facturaActual');
    this.aplicarVinculacionManualModal(it, entradas, this.importesProrrateoFacturaActual, equiv);
    this.cerrarModalBuscarEnFacturaActual();
  }

  private snapshotOriginalDebitoItem(it: DebitoConciliadoItem): void {
    if (it.descripcionArchivo === undefined) {
      it.descripcionArchivo = it.descripcion || '';
    }
    if (it.facturadoArchivo === undefined) {
      it.facturadoArchivo = this.redondear2(Number(it.facturado || 0));
    }
  }

  private getIdsAsignadosEnItem(it: DebitoConciliadoItem): number[] {
    if (!it || (it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO')) {
      return [];
    }
    if (it.prorrateoItems && it.prorrateoItems.length > 0) {
      return it.prorrateoItems
        .filter(pi => pi.idAmbLiquidado != null)
        .map(pi => Number(pi.idAmbLiquidado));
    }
    if (it.idAmbLiquidado != null) {
      return [Number(it.idAmbLiquidado)];
    }
    return [];
  }

  private prestacionTieneDebitoONcPrevio(p: Prestacion): boolean {
    return (
      this.tieneNcPrevia(p) ||
      p.debitoAceptado === 'SI' ||
      p.debitoAceptado === 'NO' ||
      (Number(p.importeDebitado) || 0) > 0
    );
  }

  private redondear2(n: number): number {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  private getAmbsYaVinculadosEnConciliacion(excluirIdTemporal?: string): Set<number> {
    const ambsAsignados = new Set<number>();
    this.resumenConciliacion?.items?.forEach(it => {
      if (excluirIdTemporal && it.idTemporal === excluirIdTemporal) return;
      if (it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO') return;
      if (it.prorrateoItems && it.prorrateoItems.length > 0) {
        it.prorrateoItems.forEach(pi => {
          if (pi.idAmbLiquidado != null) ambsAsignados.add(Number(pi.idAmbLiquidado));
        });
      } else if (it.idAmbLiquidado != null) {
        ambsAsignados.add(Number(it.idAmbLiquidado));
      }
    });
    return ambsAsignados;
  }

  private calcularDistribucionProporcional(
    debitadoTotal: number,
    filas: Array<{ id: number; montoFacturado: number }>
  ): Record<number, number> {
    const mapa: Record<number, number> = {};
    if (!filas || filas.length === 0) return mapa;
    const debitado = this.redondear2(debitadoTotal);
    if (filas.length === 1) {
      mapa[filas[0].id] = debitado;
      return mapa;
    }

    const sumaFacturada = this.redondear2(filas.reduce((s, f) => s + (Number(f.montoFacturado) || 0), 0));
    let acumulado = 0;

    if (Math.abs(sumaFacturada - debitado) <= 0.05) {
      filas.forEach((f, idx) => {
        if (idx === filas.length - 1) {
          mapa[f.id] = this.redondear2(debitado - acumulado);
        } else {
          const val = this.redondear2(f.montoFacturado);
          mapa[f.id] = val;
          acumulado = this.redondear2(acumulado + val);
        }
      });
      return mapa;
    }

    if (sumaFacturada > 0) {
      filas.forEach((f, idx) => {
        if (idx === filas.length - 1) {
          mapa[f.id] = this.redondear2(debitado - acumulado);
        } else {
          const val = this.redondear2((debitado * (Number(f.montoFacturado) || 0)) / sumaFacturada);
          mapa[f.id] = val;
          acumulado = this.redondear2(acumulado + val);
        }
      });
      return mapa;
    }

    const parteIgual = this.redondear2(debitado / filas.length);
    filas.forEach((f, idx) => {
      if (idx === filas.length - 1) {
        mapa[f.id] = this.redondear2(debitado - acumulado);
      } else {
        mapa[f.id] = parteIgual;
        acumulado = this.redondear2(acumulado + parteIgual);
      }
    });
    return mapa;
  }

  private recalcularDistribucionSugerencias(): void {
    const deb = Number(this.itemConciliacionParaSugerencias?.debitado || 0);
    const filas = this.candidatasMismaFacturaSeleccionadas.map(c => ({
      id: c.idAmbLiquidado,
      montoFacturado: Number(c.totalFacturado || c.totalNeto || 0)
    }));
    this.importesProrrateoSugerencias = this.calcularDistribucionProporcional(deb, filas);
  }

  private recalcularDistribucionFacturaActual(): void {
    const deb = Number(this.itemConciliacionParaFacturaActual?.debitado || 0);
    const filas = this.candidatasFacturaActualSeleccionadas.map(c => ({
      id: c.id,
      montoFacturado: Number(c.total || c.totalNeto || 0)
    }));
    this.importesProrrateoFacturaActual = this.calcularDistribucionProporcional(deb, filas);
  }

  isAmbYaVinculadoEnConciliacion(idAmbLiquidado: number, excluirIdTemporal?: string): boolean {
    return this.getAmbsYaVinculadosEnConciliacion(excluirIdTemporal).has(Number(idAmbLiquidado));
  }

  getResumenProrrateoModal(modo: 'sugerencias' | 'facturaActual'): ResumenProrrateoModal | null {
    const it = modo === 'sugerencias' ? this.itemConciliacionParaSugerencias : this.itemConciliacionParaFacturaActual;
    if (!it) return null;

    const filas = modo === 'sugerencias'
      ? this.candidatasMismaFacturaSeleccionadas.map(c => ({
          id: c.idAmbLiquidado,
          montoFacturado: Number(c.totalFacturado || c.totalNeto || 0)
        }))
      : this.candidatasFacturaActualSeleccionadas.map(c => ({
          id: c.id,
          montoFacturado: Number(c.total || c.totalNeto || 0)
        }));
    const importesMap = modo === 'sugerencias' ? this.importesProrrateoSugerencias : this.importesProrrateoFacturaActual;

    const cantidadSeleccionadas = filas.length;
    const debitadoArchivo = this.redondear2(Number(it.debitado || 0));
    const sumaFacturada = this.redondear2(filas.reduce((s, f) => s + f.montoFacturado, 0));
    const totalAAplicar = cantidadSeleccionadas === 0
      ? 0
      : cantidadSeleccionadas === 1
        ? debitadoArchivo
        : this.redondear2(filas.reduce((s, f) => s + Math.max(0, Number(importesMap[f.id] ?? 0)), 0));
    const diferenciaVsFacturado = this.redondear2(debitadoArchivo - sumaFacturada);
    const diferenciaVsDebitado = this.redondear2(totalAAplicar - debitadoArchivo);

    const yaAsignados = this.getAmbsYaVinculadosEnConciliacion(it.idTemporal);
    const cantidadYaVinculadas = filas.filter(f => yaAsignados.has(Number(f.id))).length;

    let alertaFacturado: string | null = null;
    if (cantidadSeleccionadas >= 1 && Math.abs(diferenciaVsFacturado) > 0.05) {
      if (debitadoArchivo > sumaFacturada) {
        alertaFacturado = `El débito ($${debitadoArchivo.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) supera lo facturado seleccionado ($${sumaFacturada.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}).`;
      } else {
        alertaFacturado = `Débito parcial: la suma facturada ($${sumaFacturada.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) supera al débito ($${debitadoArchivo.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}).`;
      }
    }

    let alertaTotalAplicado: string | null = null;
    if (cantidadSeleccionadas >= 2 && Math.abs(diferenciaVsDebitado) > 0.05) {
      alertaTotalAplicado = `El total a aplicar ($${totalAAplicar.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) difiere del débito del archivo ($${debitadoArchivo.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}).`;
    }

    const alertaYaVinculadas = cantidadYaVinculadas > 0
      ? `Atención: ${cantidadYaVinculadas} prestación(es) seleccionada(s) ya figuran vinculadas a otro ítem en esta conciliación.`
      : null;

    return {
      cantidadSeleccionadas,
      sumaFacturada,
      debitadoArchivo,
      totalAAplicar,
      diferenciaVsFacturado,
      diferenciaVsDebitado,
      cantidadYaVinculadas,
      alertaFacturado,
      alertaTotalAplicado,
      alertaYaVinculadas
    };
  }

  getCodigoEquivalenciaParaModal(modo: 'sugerencias' | 'facturaActual'): { codigoInterno: string; descripcionInterna: string } | null {
    const it = modo === 'sugerencias' ? this.itemConciliacionParaSugerencias : this.itemConciliacionParaFacturaActual;
    if (!it) return null;
    const filas = modo === 'sugerencias'
      ? this.candidatasMismaFacturaSeleccionadas.map(c => ({ codigo: c.codigo || '', descripcion: c.descripcion || '' }))
      : this.candidatasFacturaActualSeleccionadas.map(c => ({ codigo: c.codigo || '', descripcion: c.descripcion || '' }));
    if (filas.length === 0) return null;
    const codigosNorm = new Set(filas.map(f => this.normalizarCodigoParaEquivalencia(f.codigo)).filter(Boolean));
    if (codigosNorm.size !== 1) return null;
    const primera = filas[0];
    if (!this.codigosDifierenParaEquivalencia(it.codigo, primera.codigo)) return null;
    return {
      codigoInterno: primera.codigo,
      descripcionInterna: primera.descripcion
    };
  }

  private aplicarVinculacionManualModal(
    it: DebitoConciliadoItem,
    entradas: Array<{
      idAmbLiquidado: number;
      codigo: string;
      descripcion: string;
      facturado: number;
      paciente: string;
      fecha: string;
      medico: string;
    }>,
    importesMap: Record<number, number>,
    equiv: { codigoInterno: string; descripcionInterna: string } | null
  ): void {
    this.snapshotOriginalDebitoItem(it);
    const guardarEq = this.recordarEquivalenciaCodigo;
    const descDebito = it.descripcionArchivo || it.descripcion;
    const facArchivo = Number(it.facturadoArchivo ?? 0);
    const eraPendiente = it.estado !== 'MATCH_EXACTO' && it.estado !== 'MATCH_PRORRATEO';

    if (entradas.length === 1) {
      const cand = entradas[0];
      it.idAmbLiquidado = cand.idAmbLiquidado;
      it.estado = 'MATCH_EXACTO';
      it.descripcion = cand.descripcion || it.descripcionArchivo || it.descripcion;
      it.prorrateoItems = undefined;
      it.prestacionEnglobante = undefined;
      if (facArchivo <= 0 || !it.facturado || it.facturado === 0) {
        it.facturado = this.redondear2(cand.facturado);
      }
      this.mostrarAlerta(`Débito de ${it.paciente} vinculado a la prestación de ${cand.paciente} (${cand.codigo} - ${cand.medico || 'Médico'}).`, undefined, 'exito');
    } else {
      const sumFac = this.redondear2(entradas.reduce((s, e) => s + e.facturado, 0));
      const prorrateoItems: ProrrateoItem[] = entradas.map(e => ({
        idAmbLiquidado: e.idAmbLiquidado,
        importeDebitado: this.redondear2(Math.max(0, Number(importesMap[e.idAmbLiquidado] ?? 0))),
        importeFacturado: this.redondear2(e.facturado),
        codigo: e.codigo,
        descripcion: e.descripcion
      }));
      const totalAplicado = this.redondear2(prorrateoItems.reduce((s, pi) => s + pi.importeDebitado, 0));

      it.estado = 'MATCH_PRORRATEO';
      it.idAmbLiquidado = entradas[0].idAmbLiquidado;
      it.prestacionEnglobante = (it.codigo && it.codigo.trim() !== '-') ? it.codigo.trim() : (it.descripcionArchivo || it.descripcion);
      it.descripcion = it.descripcionArchivo || it.descripcion;
      it.prorrateoItems = prorrateoItems;
      if (facArchivo <= 0 || !it.facturado || it.facturado === 0) {
        it.facturado = sumFac;
      }
      this.mostrarAlerta(
        `Débito de ${it.paciente} prorrateado en ${entradas.length} prestaciones por $${totalAplicado.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`,
        undefined,
        'exito'
      );
    }

    if (eraPendiente && this.resumenConciliacion) {
      this.resumenConciliacion.cantidadMatcheadas++;
      this.resumenConciliacion.cantidadPendientes = Math.max(0, this.resumenConciliacion.cantidadPendientes - 1);
    }
    this.huboCambiosManualesConciliacion = true;
    this.itemsConciliacionSeleccionados.delete(it.idTemporal);
    this.recalcularEstadoConciliacion();
    if (guardarEq && equiv) {
      this.guardarEquivalenciaCodigoAprendida(it.codigo, equiv.codigoInterno, descDebito, equiv.descripcionInterna);
    }
  }

  normalizarCodigoParaEquivalencia(codigo?: string): string {
    if (!codigo) return '';
    return codigo.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+/, '');
  }

  codigosDifierenParaEquivalencia(codDebito?: string, codPrestacion?: string): boolean {
    const codCob = (this.resumenConciliacion?.codigoCobertura || '').trim();
    if (!codCob) return false;
    const nDeb = this.normalizarCodigoParaEquivalencia(codDebito);
    const nPrest = this.normalizarCodigoParaEquivalencia(codPrestacion);
    if (!nDeb || !nPrest || nDeb === nPrest) return false;
    if (nDeb === 'MD' || nDeb === 'ME' || nDeb.startsWith('680000') || nDeb.startsWith('600000') || nDeb.startsWith('650000')) {
      return false;
    }
    return true;
  }

  private guardarEquivalenciaCodigoAprendida(
    codigoInstitucion: string,
    codigoInterno: string,
    descripcionInstitucion?: string,
    descripcionInterna?: string
  ): void {
    const codCob = (this.resumenConciliacion?.codigoCobertura || '').trim();
    if (!codCob) return;
    this.auditoriaService.homologarCodigo({
      codigoCobertura: codCob,
      codigoInstitucion: codigoInstitucion.trim(),
      codigoInterno: codigoInterno.trim(),
      descripcionInstitucion: descripcionInstitucion?.trim() || undefined,
      descripcionInterna: descripcionInterna?.trim() || undefined
    }).subscribe({
      next: () => {
        this.mostrarAlerta(
          `Equivalencia recordada para cobertura ${codCob}: ${codigoInstitucion} ↔ ${codigoInterno}.`,
          undefined,
          'exito'
        );
      },
      error: (err) => {
        console.warn('[Auditoria] No se pudo guardar la equivalencia de código:', err);
      }
    });
  }

  abrirModalPrestacionExterna(): void {
    if (!this.puedeEditarPrestaciones) {
      return;
    }
    if (this.idEstadoActual === 2) {
      this.mostrarAlerta('El trámite se encuentra finalizado. Debe reabrir el trámite para poder agregar prestaciones a un comprobante.', undefined, 'peligro');
      return;
    }

    const coberturaActual = (this.prestaciones && this.prestaciones.length > 0 && this.prestaciones[0].cobertura)
      ? this.prestaciones[0].cobertura
      : '';

    this.descripcionPrestacionBloqueada = false;
    this.listaPrestacionesCatalogo = [];
    this.mostrarDropdownCatalogo = false;
    this.buscandoCatalogo = false;
    this.prestacionExternaForm.get('paciente')?.enable();
    this.prestacionExternaForm.reset({
      paciente: '',
      pacienteNoEspecificado: false,
      cobertura: coberturaActual,
      plan: '',
      carnet: '',
      codigo: '',
      descripcion: '',
      fecha: this.obtenerFechaHoy(),
      cantidad: 1,
      importeDebitado: '',
      debitoAceptado: 'NO',
      motivoDebito: 'Prestación no realizada',
      motivoRefactura: ''
    });

    this.modalPrestacionExternaVisible = true;
    this.cdr.detectChanges();
  }

  onPacienteNoEspecificadoChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const ctrlPaciente = this.prestacionExternaForm.get('paciente');
    if (checked) {
      ctrlPaciente?.setValue('Paciente no Especificado');
      ctrlPaciente?.disable();
    } else {
      ctrlPaciente?.enable();
      ctrlPaciente?.setValue('');
    }
  }

  onCodigoPrestacionInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value || '';
    if (this.descripcionPrestacionBloqueada) {
      this.descripcionPrestacionBloqueada = false;
    }
    this.busquedaCodigo$.next(val);
  }

  onCodigoPrestacionFocus(): void {
    const val = (this.prestacionExternaForm.get('codigo')?.value || '').trim();
    if (val.length >= 2 && this.listaPrestacionesCatalogo.length > 0) {
      this.mostrarDropdownCatalogo = true;
    }
  }

  seleccionarPrestacionCatalogo(p: PrestacionCatalogo): void {
    this.prestacionExternaForm.patchValue({
      codigo: p.codigo,
      descripcion: p.descripcion
    });
    this.descripcionPrestacionBloqueada = true;
    this.mostrarDropdownCatalogo = false;
    this.cdr.detectChanges();
  }

  desbloquearDescripcion(): void {
    this.descripcionPrestacionBloqueada = false;
    this.cdr.detectChanges();
  }

  cerrarDropdownCatalogo(): void {
    this.mostrarDropdownCatalogo = false;
    this.cdr.detectChanges();
  }

  cerrarModalPrestacionExterna(): void {
    this.mostrarDropdownCatalogo = false;
    this.descripcionPrestacionBloqueada = false;
    this.modalPrestacionExternaVisible = false;
    this.agregandoPrestacionExterna = false;
    this.cdr.detectChanges();
  }

  confirmarPrestacionExterna(): void {
    if (this.agregandoPrestacionExterna) {
      return;
    }
    if (this.prestacionExternaForm.invalid) {
      this.prestacionExternaForm.markAllAsTouched();
      this.mostrarAlerta('Por favor, complete los campos obligatorios del formulario.', undefined, 'error');
      return;
    }

    const val = this.prestacionExternaForm.getRawValue();
    const importeNum = Number(val.importeDebitado) || 0;

    if (importeNum <= 0) {
      this.mostrarAlerta('El importe debitado debe ser mayor a 0.', undefined, 'error');
      return;
    }

    this.agregandoPrestacionExterna = true;
    try {
      const idProvisorio = -1 * (this.contadorTemporalManual++);
      const busq = this.busquedaForm.getRawValue();
      const ptoVta = String(busq.puntoVenta || '').padStart(4, '0');
      const num = String(busq.numero || '').padStart(8, '0');
      const compOrigen = `${(busq.tipo || 'FC').toUpperCase()} ${(busq.letra || '').toUpperCase()}-${ptoVta}-${num}`;

      const nuevaPrestacion: Prestacion = {
        id: idProvisorio,
        esManual: true,
        paciente: (val.paciente || '').trim(),
        cobertura: (val.cobertura || '').trim(),
        plan: (val.plan || '').trim(),
        carnet: (val.carnet || '').trim(),
        codigo: (val.codigo || '').trim(),
        descripcion: (val.descripcion || '').trim(),
        fecha: val.fecha || this.obtenerFechaHoy(),
        cantidad: Number(val.cantidad) || 1,
        totalNeto: 0,
        coseguro: 0,
        total: 0,
        importeDebitado: importeNum,
        importeRefactura: importeNum,
        debitoAceptado: val.debitoAceptado || 'NO',
        motivoDebito: (val.motivoDebito || '').trim(),
        motivoRefactura: (val.motivoRefactura || '').trim(),
        efector: '',
        medico: 'NO APLICA / EXTERNA',
        modulo: '',
        facturaOrigenTipo: (busq.tipo || 'FC').toUpperCase(),
        facturaOrigenLetra: (busq.letra || '').toUpperCase(),
        facturaOrigenPtovta: Number(busq.puntoVenta) || 0,
        facturaOrigenNumero: Number(busq.numero) || 0,
        facturaOrigenComprobante: compOrigen
      };

      this.modificadosSinGuardar.add(idProvisorio);
      this.prestaciones = [...this.prestaciones, nuevaPrestacion];
      this.rebuildPrestacionesIndex();
      this.prestacionesFiltradas = [...this.prestacionesFiltradas, nuevaPrestacion];

      this.prepararFiltros(this.prestaciones);
      this.calcularTotales();
      this.configurarColumnas();

      if (this.gridApi) {
        this.gridApi.setGridOption('rowData', this.prestacionesFiltradas);
      }

      this.cerrarModalPrestacionExterna();
      this.mostrarAlerta('¡Prestación externa agregada con éxito! Podés editar sus valores en la grilla antes de guardar.', undefined, 'exito');
    } finally {
      this.agregandoPrestacionExterna = false;
      this.cdr.detectChanges();
    }
  }

  quitarPrestacionManual(prestacion: Prestacion): void {
    if (!prestacion) return;
    const id = prestacion.id;
    if (id != null) {
      this.modificadosSinGuardar.delete(id);
      if (id > 0) {
        this.prestacionesParaBorrar.add(id);
      }
    }
    this.prestaciones = this.prestaciones.filter(p => p !== prestacion && (id == null || p.id !== id));
    this.rebuildPrestacionesIndex();
    this.prestacionesFiltradas = this.prestacionesFiltradas.filter(p => p !== prestacion && (id == null || p.id !== id));

    this.prepararFiltros(this.prestaciones);
    this.calcularTotales();
    this.configurarColumnas();

    if (this.gridApi) {
      this.gridApi.setGridOption('rowData', this.prestacionesFiltradas);
    }

    if (id != null && id > 0) {
      this.guardarParcialmente(true);
    }

    this.cdr.detectChanges();
  }

  quitarPrestacion(prestacion: Prestacion): void {
    if (prestacion.esManual) {
      this.quitarPrestacionManual(prestacion);
    } else if (prestacion.esImportada) {
      this.quitarPrestacionImportada(prestacion);
    }
  }

  guardarNotaDebitoAjusteIva() {
    if (this.idEstadoActual === 2) {
      this.mostrarAlerta('El trámite se encuentra finalizado. Debe reabrir el trámite para poder generar o agregar prestaciones a un comprobante.', undefined, 'peligro');
      return;
    }

    if (this.soloCrearNdAjusteIva) {
      this.guardarNdAjusteIvaSolo();
      return;
    }

    if (this.nuevaNotaDebitoIvaForm.invalid || !this.datosNcCreada) {
      this.mostrarAlerta('Por favor, complete todos los campos requeridos de la Nota de Débito.', undefined, 'error');
      return;
    }

    const payload = {
      tipoNc: this.datosNcCreada.tipo,
      letraNc: this.datosNcCreada.letra,
      ptovtaNc: this.datosNcCreada.puntoVenta,
      numeroNc: this.datosNcCreada.numero,

      tipoNd: this.nuevaNotaDebitoIvaForm.value.tipo,
      letraNd: this.nuevaNotaDebitoIvaForm.value.letra?.toUpperCase(),
      ptovtaNd: this.nuevaNotaDebitoIvaForm.value.puntoVenta,
      numeroNd: this.nuevaNotaDebitoIvaForm.value.numero,

      neto: this.modoIngresoManualNdIva ? (Number(this.nuevaNotaDebitoIvaForm.value.netoNd) || this.netoAjusteIva) : this.netoAjusteIva,
      iva: this.montoIvaNdCalculado,
      porcIva: this.nuevaNotaDebitoIvaForm.value.porcIva,
      fecha: this.nuevaNotaDebitoIvaForm.value.fecha,
      idCabeceraSeleccionada: this.cabeceraSeleccionadaIdNdIva,
      creadoManualmente: this.modoIngresoManualNdIva || !this.cabeceraSeleccionadaIdNdIva,
      usuario: this.authService.obtenerUsuario()
    };

    this.cargandoNdIva = true;
    this.cdr.detectChanges();

    this.auditoriaService.guardarNuevaNotaDebitoAjusteIva(payload).subscribe({
      next: () => {
        this.cargandoNdIva = false;
        this.cerrarModalNuevaNota();
        this.mostrarAlerta('¡Nota de Crédito y Nota de Débito por Ajuste de IVA generadas y guardadas con éxito!', undefined, 'exito');
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.cargandoNdIva = false;
        const mensajeServer = err.error?.message || err.error?.mensaje || 'Error al procesar la Nota de Débito por Ajuste de IVA.';
        this.mostrarAlerta(mensajeServer, undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  onPorcIvaChange() {
    const subtipoIva = this.nuevaNotaForm.get('subtipoIva')?.value;
    if (subtipoIva === 'No prestacional') {
      const porcNc = this.nuevaNotaForm.get('porcIva')?.value;
      const porcNd = this.nuevaNotaDebitoIvaForm.get('porcIva')?.value;
      if (porcNc !== null && porcNc !== undefined && porcNd !== null && porcNd !== undefined && Number(porcNc) === Number(porcNd)) {
        // Bloqueamos la selección del mismo porcentaje que tiene ND
        this.nuevaNotaForm.patchValue({ porcIva: null }, { emitEvent: false });
        this.onNetoManualChange();
        this.cdr.detectChanges();
        return;
      }
      this.onNetoManualChange();
    } else {
      this.calcularTotalesIvaPrestacional();
    }
  }

  onTipoNdChange() {
    const val = this.nuevaNotaForm.get('tipoNd')?.value;
    const ctrl = this.nuevaNotaForm.get('importeNd');
    if (val === 'Por ajuste de IVA') {
      ctrl?.setValidators([Validators.required, Validators.min(0.01)]);
    } else {
      ctrl?.clearValidators();
      ctrl?.setValue(null);
    }
    ctrl?.updateValueAndValidity();
    this.cdr.detectChanges();
  }

  cerrarModal() {
    this.modalVisible = false;
    this.cdr.detectChanges();
  }

  actualizarPaginacion() {
    this.totalPaginas = Math.ceil(this.prestacionesFiltradas.length / this.itemsPorPagina);

    // Validamos que la página actual no quede fuera de rango tras un filtro
    if (this.paginaActual > this.totalPaginas && this.totalPaginas > 0) {
      this.paginaActual = 1;
    }

    const indiceInicio = (this.paginaActual - 1) * this.itemsPorPagina;
    const indiceFin = indiceInicio + this.itemsPorPagina;

    // Le pasamos al HTML solo la porción que debe renderizar
    this.prestacionesPaginadas = this.prestacionesFiltradas.slice(indiceInicio, indiceFin);
  }

  registrarCambio(p?: Prestacion) {
    // Le agregamos la validación p.id != null para calmar a TypeScript
    if (p && p.id != null) {
      // Evaluamos si la fila realmente tiene algo digno de ser guardado
      const tieneDebito = !!p.motivoDebito && p.motivoDebito.trim() !== '';
      const tieneRefactura = !!p.motivoRefactura && p.motivoRefactura.trim() !== '';
      const tieneDebitoAceptado = !!p.debitoAceptado && (p.debitoAceptado === 'SI' || p.debitoAceptado === 'NO');

      if (tieneDebito || tieneRefactura || p.esImportada || tieneDebitoAceptado || this.tieneOtrasColumnasEdicion(p)) {
        this.modificadosSinGuardar.add(p.id); // Lo marcamos como pendiente
      } else {
        this.modificadosSinGuardar.delete(p.id); // Lo sacamos de la lista si quedó vacío
      }
    }

    // Le avisa a RxJS que hubo actividad, reiniciando los 10 segundos
    this.autoguardado$.next();
    this.cdr.detectChanges();
  }

  limpiarFilasSeleccionadas() {
    if (this.registrosSeleccionados.length === 0) return;

    this.modalMensaje = `¿Estás seguro de que querés borrar el contenido de las ${this.registrosSeleccionados.length} filas seleccionadas?`;

    this.modalAceptarCb = () => {
      // Métrica: El usuario borró sus propios datos conscientemente
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
        evento: 'LIMPIEZA_FILAS_CONFIRMADA',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: this.registrosSeleccionados.length // Cantidad de filas blanqueadas
      }).subscribe({ error: () => { } });

      this.registrosSeleccionados.forEach(p => {
        // Si la prestación ya estaba en base de datos o trabajada (y no es importada), la marcamos para borrar en el backend
        if (p.id != null && !p.esImportada) {
          this.prestacionesParaBorrar.add(p.id);
        }
        p.debitoAceptado = '';
        p.motivoDebito = '';
        p.importeDebitado = undefined;  // Queda vacío en la grilla
        p.comentariosDebito = '';
        p.motivoRefactura = '';
        p.importeRefactura = undefined;
        p.comentarios = '';
        p.ncNumero = undefined;
        p.ncLetra = undefined;
        this.registrarCambio(p);
      });
      this.calcularTotales();
      this.cerrarModal();
      this.gridApi?.refreshCells();

      // Sincronizamos de inmediato la eliminación o limpieza en la base de datos (notadecredito o notadedebito)
      if (this.prestacionesParaBorrar.size > 0 || this.modificadosSinGuardar.size > 0) {
        this.guardarParcialmente(true);
      }
    };

    this.modalCancelarCb = () => this.cerrarModal();
    this.modalVisible = true;
  }

  aplicarMotivoRefacturaMasivo() {
    if (this.registrosSeleccionados.length === 0 || !this.motivoRefacturaMasivoSeleccionado) return;

    const motivo = this.motivoRefacturaMasivoSeleccionado;
    const filasSinDebito = this.registrosSeleccionados.filter(p => !this.tieneDebitoAceptado(p));

    if (filasSinDebito.length === this.registrosSeleccionados.length) {
      this.mostrarAlerta("Solo se puede asignar un Motivo de Refactura a prestaciones con 'Débito Aceptado' definido ('SI' o 'NO').", undefined, 'error');
      this.motivoRefacturaMasivoSeleccionado = '';
      this.cdr.detectChanges();
      return;
    }

    const registrosAptos = this.registrosSeleccionados.filter(p => this.tieneDebitoAceptado(p));
    const registrosConPrevio = registrosAptos.filter(p => p.motivoRefactura && p.motivoRefactura !== '');

    if (registrosConPrevio.length > 0) {
      this.modalMensaje = `Hay ${registrosConPrevio.length} registro(s) seleccionado(s) que ya tienen un motivo de refactura.\n\n¿Desea REEMPLAZAR los motivos existentes?\n\n(Si selecciona Cancelar, se aplicará el nuevo motivo únicamente a las filas que estén vacías)`;

      this.modalAceptarCb = () => {
        // Disparamos métrica: Sobreescritura masiva confirmada (Refactura)
        this.auditoriaService.registrarMetricaUsabilidad({
          usuario: this.authService.obtenerUsuario(),
          documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
          evento: 'SOBREESCRIBIR_MASIVO_CONFIRMADO_REFACTURA',
          fechaHora: new Date().toISOString(),
          cantidadRegistrosPendientes: registrosConPrevio.length
        }).subscribe({ error: () => { } });

        this.ejecutarMasivoRefactura(motivo, true, filasSinDebito.length);
        this.cerrarModal();
      };

      this.modalCancelarCb = () => {
        this.ejecutarMasivoRefactura(motivo, false, filasSinDebito.length);
        this.cerrarModal();
      };

      this.modalVisible = true;
    } else {
      this.ejecutarMasivoRefactura(motivo, true, filasSinDebito.length);
    }
  }

  ejecutarMasivoRefactura(motivo: string, sobreescribirTodos: boolean, cantidadIgnorados: number = 0) {
    let aplicados = 0;
    this.registrosSeleccionados.forEach(p => {
      if (!this.tieneDebitoAceptado(p)) return;
      if (!sobreescribirTodos && p.motivoRefactura && p.motivoRefactura !== '') return;
      if (motivo === 'Borrar') {
        p.motivoRefactura = '';
        p.importeRefactura = undefined;
      } else if (motivo === 'No aplica') {
        p.motivoRefactura = motivo;
        p.importeRefactura = undefined;
      } else {
        p.motivoRefactura = motivo;
        p.importeRefactura = p.total;
      }
      this.registrarCambio(p);
      aplicados++;
    });

    this.motivoRefacturaMasivoSeleccionado = '';
    this.calcularTotales();
    this.gridApi?.refreshCells();
    this.cdr.detectChanges();

    if (cantidadIgnorados > 0) {
      this.mostrarAlerta(`El motivo de refactura se aplicó a ${aplicados} fila(s). Se ignoraron ${cantidadIgnorados} fila(s) sin 'Débito Aceptado' definido.`);
    }
  }

  aplicarDebitoAceptadoMasivo() {
    if (this.registrosSeleccionados.length === 0 || !this.debitoAceptadoMasivoSeleccionado) return;

    const valor = this.debitoAceptadoMasivoSeleccionado === 'Borrar' ? '' : this.debitoAceptadoMasivoSeleccionado;

    if (valor === 'NO') {
      const filasConImporte = this.registrosSeleccionados.filter(p => p.importeDebitado != null && p.importeDebitado !== undefined);

      if (filasConImporte.length > 0) {
        this.modalMensaje = `Hay ${filasConImporte.length} registro(s) seleccionado(s) que ya tienen un importe debitado ingresado.\n\n¿Desea REEMPLAZAR los importes existentes al marcar el débito como 'NO'?\n\n(Si selecciona Cancelar, se aplicará el cambio conservando los importes ya ingresados)`;

        this.modalAceptarCb = () => {
          this.ejecutarMasivoDebitoAceptado(valor, true);
          this.cerrarModal();
        };

        this.modalCancelarCb = () => {
          this.ejecutarMasivoDebitoAceptado(valor, false);
          this.cerrarModal();
        };

        this.modalVisible = true;
        this.cdr.detectChanges();
        return;
      }
    }

    this.ejecutarMasivoDebitoAceptado(valor, true);
  }

  ejecutarMasivoDebitoAceptado(valor: string, sobreescribirImporte: boolean = true) {
    this.registrosSeleccionados.forEach(p => {
      p.debitoAceptado = valor;
      if (valor === 'NO') {
        if (sobreescribirImporte || p.importeDebitado == null) {
          p.importeDebitado = undefined;
        }
        if (p.motivoRefactura && p.motivoRefactura.trim() !== '' && p.motivoRefactura.trim() !== 'No aplica' && p.importeRefactura == null) {
          p.importeRefactura = p.total;
        }
      } else if (valor === '') {
        p.comentarios = '';
      }
      this.registrarCambio(p);
    });

    this.debitoAceptadoMasivoSeleccionado = '';
    this.calcularTotales();
    this.gridApi?.refreshCells();
    this.cdr.detectChanges(); // Vital para que la pantalla se actualice
  }

  aplicarImporteDebitadoMasivo() {
    if (this.registrosSeleccionados.length === 0 || this.importeDebitadoMasivo == null) return;

    const filasSinDebito = this.registrosSeleccionados.filter(p => !this.tieneDebitoAceptado(p));
    if (filasSinDebito.length > 0) {
      this.mostrarAlerta(
        `Hay ${filasSinDebito.length} registro(s) seleccionado(s) cuyo campo 'Débito Aceptado' no está definido. Por favor, definí si el débito es 'SI' o 'NO' antes de asignar un importe debitado.`,
        undefined,
        'error'
      );
      return;
    }

    this.registrosSeleccionados.forEach(p => {
      p.importeDebitado = this.importeDebitadoMasivo;
      this.registrarCambio(p);
    });

    this.importeDebitadoMasivo = undefined; // Limpiamos el input
    this.calcularTotales();
    this.gridApi?.refreshCells();
    this.cdr.detectChanges();
  }

  aplicarImporteRefacturaMasivo() {
    if (this.registrosSeleccionados.length === 0 || this.importeRefacturaMasivo == null) return;

    const filasSinDebito = this.registrosSeleccionados.filter(p => !this.tieneDebitoAceptado(p));

    if (filasSinDebito.length === this.registrosSeleccionados.length) {
      this.mostrarAlerta("Solo se puede asignar un Importe de Refactura a prestaciones con 'Débito Aceptado' definido ('SI' o 'NO').", undefined, 'error');
      this.importeRefacturaMasivo = undefined;
      this.cdr.detectChanges();
      return;
    }

    let aplicados = 0;
    this.registrosSeleccionados.forEach(p => {
      if (!this.tieneDebitoAceptado(p)) return;
      p.importeRefactura = this.importeRefacturaMasivo;
      this.registrarCambio(p);
      aplicados++;
    });

    this.importeRefacturaMasivo = undefined; // Limpiamos el input
    this.calcularTotales();
    this.gridApi?.refreshCells();
    this.cdr.detectChanges();

    if (filasSinDebito.length > 0) {
      this.mostrarAlerta(`El importe de refactura se aplicó a ${aplicados} fila(s). Se ignoraron ${filasSinDebito.length} fila(s) sin 'Débito Aceptado' definido.`);
    }
  }

  aplicarComentariosMasivo() {
    if (this.registrosSeleccionados.length === 0 || !this.comentariosMasivo) return;

    const filasSinDebito = this.registrosSeleccionados.filter(p => !this.tieneDebitoAceptado(p));

    if (filasSinDebito.length === this.registrosSeleccionados.length) {
      this.mostrarAlerta("No se pueden asignar Comentarios de Refactura a prestaciones sin 'Débito Aceptado' definido.", undefined, 'error');
      this.comentariosMasivo = '';
      this.cdr.detectChanges();
      return;
    }

    let aplicados = 0;
    this.registrosSeleccionados.forEach(p => {
      if (this.tieneDebitoAceptado(p)) {
        p.comentarios = this.comentariosMasivo;
        this.registrarCambio(p);
        aplicados++;
      }
    });

    if (filasSinDebito.length > 0) {
      this.mostrarAlerta(`El comentario se aplicó a ${aplicados} fila(s) con 'Débito Aceptado' definido. Se ignoraron ${filasSinDebito.length} fila(s) sin 'Débito Aceptado' definido.`);
    }

    this.comentariosMasivo = ''; // Limpiamos el input
    this.gridApi?.refreshCells();
    this.cdr.detectChanges();
  }

  aplicarComentariosDebitoMasivo() {
    if (this.registrosSeleccionados.length === 0 || !this.comentariosDebitoMasivo) return;

    const filasSinDebito = this.registrosSeleccionados.filter(p => !this.tieneDebitoAceptado(p));
    if (filasSinDebito.length === this.registrosSeleccionados.length) {
      this.mostrarAlerta("No se pueden asignar Comentarios de Débito a prestaciones sin 'Débito Aceptado' definido.", undefined, 'error');
      this.comentariosDebitoMasivo = '';
      this.cdr.detectChanges();
      return;
    }

    let aplicados = 0;
    this.registrosSeleccionados.forEach(p => {
      // NUEVA REGLA: Solo inyectamos si hay un motivo de débito cargado
      if (p.motivoDebito && p.motivoDebito !== '') {
        p.comentariosDebito = this.comentariosDebitoMasivo;
        this.registrarCambio(p);
        aplicados++;
      }
    });

    if (aplicados === 0) {
      // Disparar métrica
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}...`,
        evento: 'ACCION_MASIVA_FALLIDA_COMENTARIOS',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: this.registrosSeleccionados.length // Guardamos cuántas filas seleccionó mal
      }).subscribe({ error: () => { } });

      this.mostrarAlerta("No se aplicó el comentario porque ninguna fila seleccionada tiene un Motivo de Débito cargado.", undefined, 'error');
    } else if (aplicados < this.registrosSeleccionados.length) {
      this.mostrarAlerta(`El comentario se aplicó solo a ${aplicados} fila(s). Las demás fueron ignoradas por no tener Motivo de Débito.`);
    }

    this.comentariosDebitoMasivo = ''; // Limpiamos el input
    this.gridApi?.refreshCells();
    this.cdr.detectChanges();
  }

  cambiarPagina(nuevaPagina: number) {
    if (nuevaPagina >= 1 && nuevaPagina <= this.totalPaginas) {
      this.paginaActual = nuevaPagina;
      this.actualizarPaginacion();
      this.cdr.detectChanges(); // Forzamos el renderizado de la nueva página
    }
  }

  onBuscar() {
    // 1. PRIMER CANDADO: Verificar si hay cambios sin guardar
    if (this.modificadosSinGuardar.size > 0) {

      const payloadTelemetria = {
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: this.tipoBusquedaRealizada ?
          `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}` : 'SIN_DOCUMENTO_CARGADO',
        evento: 'INTENTO_BUSCAR_SIN_GUARDAR',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: this.modificadosSinGuardar.size
      };

      this.auditoriaService.registrarMetricaUsabilidad(payloadTelemetria).subscribe({
        error: (e) => console.warn('Fallo silencioso al registrar métrica', e)
      });

      this.mostrarAlerta("Tenés registros sin guardar del documento actual. Por favor, guardá los cambios antes de buscar uno nuevo.", undefined, 'peligro');
      return; // Cortamos la ejecución
    }

    // 2. SEGUNDO CANDADO: Verificar si el formulario de búsqueda es inválido
    if (this.busquedaForm.invalid) {
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: 'FORMULARIO_BUSQUEDA',
        evento: 'INTENTO_BUSQUEDA_FORMULARIO_INVALIDO',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: 0
      }).subscribe({ error: () => { } });

      this.mostrarAlerta('Revise los datos de búsqueda, faltan campos obligatorios.', undefined, 'error');
      return; // Cortamos la ejecución
    }

    // 3. SI PASÓ LOS DOS CANDADOS, SE EJECUTA LA BÚSQUEDA
    if (this.hayFiltrosActivos) {
      this.resetFiltros();
    }
    this.paginaActual = 1;
    this.cargando = true; // Bloqueamos la UI

    const rawVal = this.busquedaForm.getRawValue();
    const filtros: any = {
      tipo: rawVal.tipo || '',
      numero: rawVal.numero || ''
    };
    if (rawVal.tipo !== 'RC') {
      filtros.letra = rawVal.letra ? rawVal.letra.toUpperCase() : '';
      filtros.puntoVenta = rawVal.puntoVenta;
    }

    this.auditoriaService.buscarPrestaciones(filtros).subscribe({
      next: (res: any) => {
        this.modalConciliacionVisible = false;
        this.resumenConciliacion = null;
        this.huboCambiosManualesConciliacion = false;
        this.tipoBusquedaRealizada = rawVal.tipo || '';
        this.idCabeceraActiva = (res && res.idCabecera) ? res.idCabecera : null;

        // Asignación directa de datos consolidados recibidos en la respuesta única de /buscar
        this.documentosCreadosInfo = (res && res.documentosCreadosInfo) ? res.documentosCreadosInfo : [];
        this.documentoCreadoInfo = (res && res.documentoCreadoInfo) ? res.documentoCreadoInfo : null;
        this.notaDeCreditoYaCreada = !!this.documentoCreadoInfo;
        this.facturasAsociadasInfo = (res && res.facturasAsociadas) ? res.facturasAsociadas : [];

        this.filasHistorialComprobantes = (res && res.historialComprobantes) ? res.historialComprobantes : [];
        if (this.filasHistorialComprobantes && this.filasHistorialComprobantes.length > 0) {
          this.filasHistorialComprobantes.forEach(f => {
            if (f.anulado && f.anulador) {
              if (f.detalleAnulacion && f.detalleAnulacion.toLowerCase().startsWith('anulado por')) {
                f.anulador = false;
              } else {
                f.anulado = false;
              }
            }
            if (f.solicitudAnulacionPendiente) {
              this.solicitudesAnulacionEnviadas.add(this.obtenerClaveDocumento(f));
            }
            const claveDoc = this.obtenerClaveDocumento(f);
            if (f.solicitudReversionPendiente) {
              this.solicitudesReversionEnviadas.add(claveDoc);
            } else {
              this.solicitudesReversionEnviadas.delete(claveDoc);
            }
          });
        }
        this.cantidadHistorial = this.filasHistorialComprobantes.length > 0 ? this.filasHistorialComprobantes.length : 1;
        this.actualizarEstadoVerAnulados();

        if (this.tipoBusquedaRealizada === 'NC' || this.tipoBusquedaRealizada === 'NCE') {
          this.tieneAjusteIvaNcConjunta = !!(res && res.resumenAjusteIva && res.resumenAjusteIva.length > 1);
          this.filasResumenAjusteIva = (res && res.resumenAjusteIva) ? res.resumenAjusteIva : [];
          if (this.filasHistorialComprobantes && this.filasHistorialComprobantes.length > 0) {
            this.tieneNdAjusteIvaCreada = this.filasHistorialComprobantes.some(f =>
              (f.tipoDocumento === 'ND' || f.tipoDocumento === 'NDE') &&
              f.origenTipo === 'IVA' && !f.placeholderNdAjusteIva
            );
          } else {
            this.tieneNdAjusteIvaCreada = false;
          }
        } else {
          this.tieneAjusteIvaNcConjunta = false;
          this.tieneNdAjusteIvaCreada = false;
        }

        if (this.esTipoRecibo()) {
          this.esTablaAjusteIva = false;
          this.filasResumenAjusteIva = [];
          this.prestaciones = [];
          this.rebuildPrestacionesIndex();
          this.prestacionesFiltradas = [];
          this.cargando = false;
          this.modalHistorialVisible = true;
          this.cdr.detectChanges();
          return;
        }

        if (res && res.tipoVista === 'TABLA_AJUSTE_IVA') {
          // Los documentos de ajuste de IVA ya vienen integrados en filasHistorialComprobantes
          // (con sus campos origenTipo="IVA", nivel, porcentajeIva, montoIva).
          // Abrimos directamente el modal de historial en lugar de mostrar la tabla separada.
          this.esTablaAjusteIva = false;
          this.filasResumenAjusteIva = [];
          this.prestaciones = [];
          this.rebuildPrestacionesIndex();
          this.prestacionesFiltradas = [];
          this.cargando = false;
          this.modalHistorialVisible = true;
          this.cdr.detectChanges();
          return;
        }

        this.esTablaAjusteIva = false;
        this.filasResumenAjusteIva = [];

        const data = (res && res.prestaciones) ? res.prestaciones : (Array.isArray(res) ? res : []);
        const fcPrincipal = this.facturasAsociadasInfo && this.facturasAsociadasInfo.length > 0 ? this.facturasAsociadasInfo[0] : null;
        const esBusquedaFc = this.esTipoFactura(this.tipoBusquedaRealizada);
        const letraBuscada = (rawVal.letra || '').trim().toUpperCase();
        const ptoVtaBuscado = Number(rawVal.puntoVenta) || 0;
        const numBuscado = Number(rawVal.numero) || 0;

        this.prestaciones = data.map((p: any) => {
          p.debitoAceptado = p.debitoAceptado || '';

          if (p.facturaOrigenLetra && p.facturaOrigenNumero) {
            const tipoFc = p.facturaOrigenTipo || 'FAC';
            const ptoVta = ('0000' + (p.facturaOrigenPtovta || 0)).slice(-4);
            const num = ('00000000' + p.facturaOrigenNumero).slice(-8);
            p.facturaOrigenComprobante = `${tipoFc} ${p.facturaOrigenLetra}-${ptoVta}-${num}`;

            if (fcPrincipal && (
              Number(p.facturaOrigenNumero) !== Number(fcPrincipal.numero) ||
              Number(p.facturaOrigenPtovta) !== Number(fcPrincipal.ptovta) ||
              (p.facturaOrigenLetra || '').toUpperCase() !== (fcPrincipal.letra || '').toUpperCase()
            )) {
              p.esImportada = true;
            } else if (esBusquedaFc && (
              Number(p.facturaOrigenNumero) !== numBuscado ||
              Number(p.facturaOrigenPtovta) !== ptoVtaBuscado ||
              (p.facturaOrigenLetra || '').toUpperCase() !== letraBuscada
            )) {
              p.esImportada = true;
            }
          }

          return p as Prestacion;
        });

        this.rebuildPrestacionesIndex();
        this.prestacionesFiltradas = [...this.prestaciones];

        this.prepararFiltros(this.prestaciones);
        this.aplicarFiltros();
        this.configurarColumnas();

        this.cargando = false;
        this.cdr.detectChanges();

        // Disparar la Fase 2 del tour guiado cuando los datos están renderizados
        if (this.prestaciones.length > 0) {
          setTimeout(() => this.tourService.startResultsTour(), 400);
        }
      },
      error: (err) => {
        console.error(err);
        this.cargando = false;

        const tipoDoc = (rawVal.tipo || '').toUpperCase();
        const docRef = tipoDoc === 'RC'
          ? `RC-${rawVal.numero || ''}`
          : `${tipoDoc}-${rawVal.letra || ''}-${rawVal.puntoVenta || ''}-${rawVal.numero || ''}`;

        if (err.status === 0) {
          this.guardarMetricaEnLocal({
            usuario: this.authService.obtenerUsuario(),
            documentoReferencia: docRef,
            evento: 'ERROR_CONEXION_0_AL_BUSCAR',
            cantidadRegistrosPendientes: this.modificadosSinGuardar.size
          });

          this.mostrarAlerta('No hay conexión con el servidor. Verifique que la computadora central esté encendida y conectada a la red.', undefined, 'error');
          this.cdr.detectChanges();
          return;
        }

        this.auditoriaService.registrarMetricaUsabilidad({
          usuario: this.authService.obtenerUsuario(),
          documentoReferencia: docRef,
          evento: `ERROR_HTTP_${err.status}_AL_BUSCAR`,
          cantidadRegistrosPendientes: this.modificadosSinGuardar.size
        }).subscribe({ error: () => { } });

        if (err.status === 404) {
          this.documentoBuscadoNoEncontrado = {
            tipo: tipoDoc || 'FC',
            letra: (rawVal.letra || '').toUpperCase(),
            puntoVenta: Number(rawVal.puntoVenta) || 0,
            numero: Number(rawVal.numero) || 0
          };
          this.esDocumentoNoEncontrado = true;
          this.notificacionAdminEnviada = false;
          this.mostrarAlerta('Documento no encontrado. Verifique los datos ingresados.', undefined, 'error');
        } else {
          this.esDocumentoNoEncontrado = false;
          this.mostrarAlerta(`Ocurrió un error (Código ${err.status}) al intentar comunicarse con el servidor.`, undefined, 'error');
        }
        this.cdr.detectChanges();
      }
    });
  }

  ejecutarIndividualRefactura(p: Prestacion, nuevoMotivo: string) {
    p.motivoRefactura = nuevoMotivo;
    if (nuevoMotivo === 'Borrar') {
      p.motivoRefactura = '';
      p.importeRefactura = undefined;
    } else if (nuevoMotivo === 'No aplica') {
      p.importeRefactura = undefined;
    } else if (nuevoMotivo && this.tieneDebitoAceptado(p)) {
      p.importeRefactura = p.total;
    }
    (p as any)._motivoRefacturaPrevio = p.motivoRefactura;
    this.registrarCambio(p);
    this.calcularTotales();
  }

  alCambiarMotivoRefactura(p: Prestacion) {
    const previo = (p as any)._motivoRefacturaPrevio;
    const nuevo = p.motivoRefactura || '';

    if (previo && previo !== '' && previo !== nuevo) {
      this.modalMensaje = `Este registro ya tenía un motivo de refactura ("${previo}").\n¿Desea reemplazarlo?`;

      this.modalAceptarCb = () => {
        this.ejecutarIndividualRefactura(p, nuevo);
        this.cerrarModal();
      };

      this.modalCancelarCb = () => {
        p.motivoRefactura = previo; // Revertimos
        this.cerrarModal();
      };

      this.modalVisible = true;
    } else {
      this.ejecutarIndividualRefactura(p, nuevo);
    }
  }

  aplicarMotivoMasivo() {
    // 1. Validación: Intento de aplicar sin seleccionar filas
    if (this.registrosSeleccionados.length === 0) {
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: this.tipoBusquedaRealizada ?
          `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}` : 'SIN_DOCUMENTO_CARGADO',
        evento: 'INTENTO_ACCION_MASIVA_SIN_FILAS',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: 0
      }).subscribe({ error: () => { } });

      this.mostrarAlerta('Primero tenés que seleccionar al menos una fila en la grilla usando las casillas de verificación.', undefined, 'error');
      return;
    }

    // 2. Validación: Intento de aplicar sin elegir un motivo del combo
    if (!this.motivoMasivoSeleccionado) {
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
        evento: 'INTENTO_ACCION_MASIVA_SIN_MOTIVO',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: this.registrosSeleccionados.length
      }).subscribe({ error: () => { } });

      this.mostrarAlerta('Seleccioná un motivo de débito del menú desplegable antes de aplicar.', undefined, 'error');
      return;
    }

    // 3. Validación: Ninguna fila seleccionada puede tener Débito Aceptado sin definir
    const filasSinDebito = this.registrosSeleccionados.filter(p => !this.tieneDebitoAceptado(p));
    if (filasSinDebito.length > 0) {
      this.mostrarAlerta(
        `Hay ${filasSinDebito.length} registro(s) seleccionado(s) cuyo campo 'Débito Aceptado' no está definido. Por favor, definí si el débito es 'SI' o 'NO' antes de asignar un motivo.`,
        undefined,
        'error'
      );
      return;
    }

    // 4. Ejecución normal si pasa las validaciones
    const motivo = this.motivoMasivoSeleccionado;
    const registrosConPrevio = this.registrosSeleccionados.filter(p => p.motivoDebito && p.motivoDebito !== '');

    const verificarImportesMasivos = (sobreescribirMotivos: boolean) => {
      const filasDestino = this.registrosSeleccionados.filter(p => sobreescribirMotivos || !p.motivoDebito || p.motivoDebito === '');
      const esMotivoConImporte = motivo !== 'Borrar' && motivo !== 'No aplica';

      const filasConImporte = esMotivoConImporte
        ? filasDestino.filter(p => {
          const nuevoImp = (motivo.trim().toLowerCase() === 'iva mal facturado') ? this.obtenerMontoIva(p) : p.total;
          return p.importeDebitado != null && p.importeDebitado !== undefined && p.importeDebitado !== nuevoImp;
        })
        : [];

      if (filasConImporte.length > 0) {
        this.modalMensaje = `Hay ${filasConImporte.length} registro(s) seleccionado(s) que ya tienen un importe debitado ingresado.\n\n¿Desea REEMPLAZAR los importes existentes por el nuevo valor?\n\n(Si selecciona Cancelar, se aplicará el motivo conservando los importes ya ingresados)`;

        this.modalAceptarCb = () => {
          this.ejecutarMasivoDebito(motivo, sobreescribirMotivos, true);
          this.cerrarModal();
        };

        this.modalCancelarCb = () => {
          this.ejecutarMasivoDebito(motivo, sobreescribirMotivos, false);
          this.cerrarModal();
        };

        this.modalVisible = true;
        this.cdr.detectChanges();
      } else {
        this.ejecutarMasivoDebito(motivo, sobreescribirMotivos, true);
      }
    };

    if (registrosConPrevio.length > 0) {
      this.modalMensaje = `Hay ${registrosConPrevio.length} registro(s) seleccionado(s) que ya tienen un motivo de débito.\n\n¿Desea REEMPLAZAR los motivos existentes?\n\n(Si selecciona Cancelar, se aplicará el nuevo motivo únicamente a las filas que estén vacías)`;

      this.modalAceptarCb = () => {
        // Disparamos métrica: Sobreescritura masiva confirmada (Débito)
        this.auditoriaService.registrarMetricaUsabilidad({
          usuario: this.authService.obtenerUsuario(),
          documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
          evento: 'SOBREESCRIBIR_MASIVO_CONFIRMADO_DEBITO',
          fechaHora: new Date().toISOString(),
          cantidadRegistrosPendientes: registrosConPrevio.length // Cantidad de celdas pisadas
        }).subscribe({ error: () => { } });

        this.cerrarModal();
        verificarImportesMasivos(true);
      };

      this.modalCancelarCb = () => {
        this.cerrarModal();
        verificarImportesMasivos(false);
      };

      this.modalVisible = true;
    } else {
      verificarImportesMasivos(true);
    }
  }

  private obtenerMontoIva(p: Prestacion): number {
    if ((p as any).iva != null && !isNaN(Number((p as any).iva))) {
      return Number((p as any).iva);
    }
    const total = p.total || 0;
    const totalNeto = p.totalNeto || 0;
    const diferencia = total - totalNeto;
    return diferencia > 0 ? Number(diferencia.toFixed(2)) : 0;
  }

  ejecutarMasivoDebito(motivo: string, sobreescribirTodos: boolean, sobreescribirImporte: boolean = true) {
    this.registrosSeleccionados.forEach(p => {
      if (!sobreescribirTodos && p.motivoDebito && p.motivoDebito !== '') return;

      if (motivo === 'Borrar') {
        p.motivoDebito = '';
        p.importeDebitado = undefined;
        p.comentariosDebito = ''; // <--- Agregamos la limpieza acá también
      } else {
        p.motivoDebito = motivo;
        if (motivo !== 'No aplica') {
          const nuevoImporte = (motivo.trim().toLowerCase() === 'iva mal facturado')
            ? this.obtenerMontoIva(p)
            : p.total;

          if (sobreescribirImporte || p.importeDebitado == null) {
            p.importeDebitado = nuevoImporte;
          }
        }
      }
      this.registrarCambio(p);
    });

    this.motivoMasivoSeleccionado = '';
    this.calcularTotales();
    this.gridApi?.refreshCells();
    this.cdr.detectChanges();
  }

  guardarMotivoPrevio(p: Prestacion, tipo: 'debito' | 'refactura') {
    if (tipo === 'debito') {
      (p as any)._motivoDebitoPrevio = p.motivoDebito;
    } else {
      (p as any)._motivoRefacturaPrevio = p.motivoRefactura;
    }
  }

  alCambiarMotivoDebito(p: Prestacion) {
    const previo = (p as any)._motivoDebitoPrevio;
    const nuevo = p.motivoDebito || '';

    const verificarImporteYSobreescribir = () => {
      const esMotivoConImporte = nuevo && nuevo !== 'Borrar' && nuevo !== 'No aplica';
      const nuevoImporte = esMotivoConImporte
        ? (nuevo.trim().toLowerCase() === 'iva mal facturado' ? this.obtenerMontoIva(p) : p.total)
        : undefined;

      const tieneImportePrevio = esMotivoConImporte && p.importeDebitado != null && p.importeDebitado !== undefined && p.importeDebitado !== nuevoImporte;

      if (tieneImportePrevio) {
        const importeFormateado = p.importeDebitado?.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? p.importeDebitado;
        const nuevoImporteFormateado = nuevoImporte?.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? nuevoImporte;

        this.modalMensaje = `Este registro ya tiene un importe debitado ingresado ($${importeFormateado}).\n\n¿Desea REEMPLAZAR el importe existente por el nuevo valor ($${nuevoImporteFormateado})?\n\n(Si selecciona Cancelar, se mantendrá el importe ya ingresado)`;

        this.modalAceptarCb = () => {
          this.ejecutarIndividualDebito(p, nuevo, true);
          this.cerrarModal();
        };

        this.modalCancelarCb = () => {
          this.ejecutarIndividualDebito(p, nuevo, false);
          this.cerrarModal();
        };

        this.modalVisible = true;
      } else {
        this.ejecutarIndividualDebito(p, nuevo, true);
      }
    };

    if (previo && previo !== '' && previo !== nuevo) {
      this.modalMensaje = `Este registro ya tenía un motivo de débito ("${previo}").\n¿Desea reemplazarlo?`;

      this.modalAceptarCb = () => {
        this.cerrarModal();
        verificarImporteYSobreescribir();
      };

      this.modalCancelarCb = () => {
        p.motivoDebito = previo; // Revertimos el combo al valor anterior
        this.cerrarModal();
      };

      this.modalVisible = true;
    } else {
      verificarImporteYSobreescribir();
    }
  }

  ejecutarIndividualDebito(p: Prestacion, nuevoMotivo: string, sobreescribirImporte: boolean = true) {
    p.motivoDebito = nuevoMotivo;
    if (nuevoMotivo === 'Borrar') {
      p.motivoDebito = '';
      p.importeDebitado = undefined;
      p.comentariosDebito = ''; // <--- Agregamos la limpieza acá
    } else if (nuevoMotivo && nuevoMotivo !== 'No aplica') {
      const nuevoImporte = (nuevoMotivo.trim().toLowerCase() === 'iva mal facturado')
        ? this.obtenerMontoIva(p)
        : p.total;

      if (sobreescribirImporte || p.importeDebitado == null) {
        p.importeDebitado = nuevoImporte;
      }
    }
    (p as any)._motivoDebitoPrevio = p.motivoDebito;
    this.calcularTotales();
  }

  limpiarFiltro(campo: string) {
    // Reseteamos solo el campo solicitado
    switch (campo) {
      case 'paciente': this.filtroPaciente = ''; break;
      case 'profesional': this.filtroProfesional = ''; break;
      case 'prestacion': this.filtroPrestacion = ''; break;
      case 'grupo': this.filtroGrupo = ''; break;
      case 'fecha': this.filtroFecha = ''; break;
    }

    // Re-aplicamos filtros para que la grilla y los combos se expandan
    this.aplicarFiltros();
  }

  prepararFiltros(datos: Prestacion[]) {
    // Extraemos valores únicos usando Set y ordenamos alfabéticamente
    this.pacientesList = [...new Set(datos.map(p => p.paciente))].sort();
    this.profesionalesList = [...new Set(datos.map(p => p.medico))].sort();
    this.prestacionesList = [...new Set(datos.map(p => p.codigo))].sort();
    this.gruposList = [...new Set(datos.map(p => p.grupomodulo))].sort();
    this.fechasList = [...new Set(datos.map(p => p.fecha))].sort();
  }

  onCambiarFiltroDebitoAceptado() {
    if (this.soloDebitoAceptado) {
      this.soloDebitoRechazado = false;
    }
    this.aplicarFiltros();
  }

  onCambiarFiltroDebitoRechazado() {
    if (this.soloDebitoRechazado) {
      this.soloDebitoAceptado = false;
    }
    this.aplicarFiltros();
  }

  esDebitoAceptado(p: Prestacion): boolean {
    const val = (p?.debitoAceptado != null ? String(p.debitoAceptado) : '').trim().toUpperCase();
    return val === 'SI' || val === 'TRUE' || (p as any)?.debitoAceptado === true;
  }

  esDebitoRechazado(p: Prestacion): boolean {
    const val = (p?.debitoAceptado != null ? String(p.debitoAceptado) : '').trim().toUpperCase();
    return val === 'NO' || val === 'FALSE' || (p as any)?.debitoAceptado === false;
  }

  aplicarFiltros() {
    this.prestacionesFiltradas = this.prestaciones.filter(p => {
      const cumpleCombos =
        (this.filtroPaciente === '' || p.paciente === this.filtroPaciente) &&
        (this.filtroProfesional === '' || p.medico === this.filtroProfesional) &&
        (this.filtroPrestacion === '' || p.codigo === this.filtroPrestacion) &&
        (this.filtroGrupo === '' || p.grupomodulo === this.filtroGrupo) &&
        (this.filtroFecha === '' || p.fecha === this.filtroFecha);

      const cumpleSinDebito = !this.soloSinMotivoDebito || (!p.motivoDebito || p.motivoDebito.trim() === '');
      const cumpleSinRefactura = !this.soloSinMotivoRefactura || (!p.motivoRefactura || p.motivoRefactura.trim() === '');
      const cumpleRefacturaSinImporte = !this.soloRefacturaSinImporte || this.tieneRefacturaSinImporte(p);
      const cumpleValorizadas = !this.soloValorizadas || (p.total > 0);
      const cumpleSinNC = !this.soloSinNC || !p.ncNumero;
      const cumpleConDebitoAceptado = !this.soloConDebitoAceptado || (!!p.debitoAceptado && p.debitoAceptado.trim() !== '');

      let cumpleDebitoEstado = true;
      if (this.soloDebitoAceptado && this.soloDebitoRechazado) {
        cumpleDebitoEstado = this.esDebitoAceptado(p) || this.esDebitoRechazado(p);
      } else if (this.soloDebitoAceptado) {
        cumpleDebitoEstado = this.esDebitoAceptado(p);
      } else if (this.soloDebitoRechazado) {
        cumpleDebitoEstado = this.esDebitoRechazado(p);
      }

      return cumpleCombos && cumpleSinDebito && cumpleSinRefactura && cumpleRefacturaSinImporte && cumpleValorizadas && cumpleSinNC && cumpleConDebitoAceptado && cumpleDebitoEstado;
    });

    this.prepararFiltros(this.prestacionesFiltradas);

    // ¡CLAVE! Calculamos totales solo una vez después de filtrar
    // Al final del método aplicarFiltros()
    this.calcularTotales();
    this.actualizarEstadoSeleccion();
    this.actualizarPaginacion();

    // Métrica: Los filtros ocultaron toda la información
    if (this.prestaciones.length > 0 && this.prestacionesFiltradas.length === 0) {
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
        evento: 'GRILLA_VACIA_POR_FILTROS_ACTIVOS',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: 0
      }).subscribe({ error: () => { } });
    }
  }

  actualizarEstadoSeleccion() {
    this.registrosSeleccionados = this.prestacionesFiltradas.filter(p => p.seleccionada);
    this.todasSeleccionadas = this.prestacionesFiltradas.length > 0 &&
      this.registrosSeleccionados.length === this.prestacionesFiltradas.length;
  }

  /** Restablece el estado interno de todos los filtros dinámicos de la grilla. */
  private limpiarEstadoFiltros(): void {
    this.filtroPaciente = '';
    this.filtroProfesional = '';
    this.filtroPrestacion = '';
    this.filtroGrupo = '';
    this.filtroFecha = '';
    this.soloSinMotivoDebito = false;
    this.soloSinMotivoRefactura = false;
    this.soloRefacturaSinImporte = false;
    this.soloValorizadas = false;
    this.soloSinNC = false;
    this.soloConDebitoAceptado = false;
    this.soloDebitoAceptado = false;
    this.soloDebitoRechazado = false;
  }

  resetFiltros() {
    this.limpiarEstadoFiltros();
    this.prepararFiltros(this.prestaciones);
    this.aplicarFiltros();
  }

  getIcono(col: string) {
    if (this.columnaOrden === col) {
      return this.direccionOrden === 'asc' ? '▲' : '▼';
    }
    return '';
  }

  onLogout() {
    if (this.modificadosSinGuardar.size > 0) {

      const payloadTelemetria = {
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: this.tipoBusquedaRealizada ?
          `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}` : 'SIN_DOCUMENTO_CARGADO',
        evento: 'INTENTO_LOGOUT_SIN_GUARDAR',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: this.modificadosSinGuardar.size
      };

      this.auditoriaService.registrarMetricaUsabilidad(payloadTelemetria).subscribe({
        error: (e) => console.warn('Fallo silencioso al registrar métrica', e)
      });

      this.mostrarAlerta("Tenés registros sin guardar. Por favor, guardá los cambios antes de cerrar sesión.", undefined, 'peligro');
      return;
    }
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  onSort(columna: keyof Prestacion) {
    // Si cliqueamos la misma columna, invertimos la dirección
    if (this.columnaOrden === columna) {
      this.direccionOrden = this.direccionOrden === 'asc' ? 'desc' : 'asc';
    } else {
      // Si es una columna nueva, empezamos por ascendente
      this.columnaOrden = columna;
      this.direccionOrden = 'asc';
    }

    // Aplicamos el ordenamiento al array
    this.prestacionesFiltradas.sort((a, b) => {
      const valorA = a[columna];
      const valorB = b[columna];

      // Manejo de valores nulos o indefinidos
      if (valorA == null) return 1;
      if (valorB == null) return -1;

      // Comparación lógica
      if (valorA < valorB) {
        return this.direccionOrden === 'asc' ? -1 : 1;
      }
      if (valorA > valorB) {
        return this.direccionOrden === 'asc' ? 1 : -1;
      }
      return 0;
    });
    this.actualizarPaginacion();
    this.auditoriaService.registrarMetricaUsabilidad({
      usuario: this.authService.obtenerUsuario(),
      documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
      evento: `GRILLA_ORDENADA_POR_${String(columna).toUpperCase()}_${this.direccionOrden.toUpperCase()}`,
      fechaHora: new Date().toISOString(),
      cantidadRegistrosPendientes: 0
    }).subscribe({ error: () => { } });
  }

  toggleSelectAll(event: Event) {
    const checkbox = event.target as HTMLInputElement;
    const marcado = checkbox.checked;

    this.prestacionesFiltradas.forEach(p => p.seleccionada = marcado);
    this.actualizarEstadoSeleccion();
    this.cdr.detectChanges();

  }

  trackByPrestacion(index: number, p: Prestacion): any {
    return p.id || index;
  }

  toggleRow(p: Prestacion, event: Event) {
    const checkbox = event.target as HTMLInputElement;
    p.seleccionada = checkbox.checked;
    this.actualizarEstadoSeleccion();
    this.cdr.detectChanges();
  }

  calcularTotales() {
    // 1. Delegamos el cálculo al servicio
    const totales = this.mathService.calcularTotales(this.prestacionesFiltradas);

    // 2. Asignamos los resultados devueltos a las variables del componente
    this.totalFacturado = totales.totalFacturado;
    this.totalDebitado = totales.totalDebitado;
    this.totalCantidad = totales.totalCantidad;
    this.totalNetoGlobal = totales.totalNetoGlobal;
    this.totalCoseguroGlobal = totales.totalCoseguroGlobal;
    this.totalRefacturadoGlobal = totales.totalRefacturadoGlobal;
    this.cantAceptados = totales.cantAceptados;
    this.totalDebitadoAceptado = totales.totalDebitadoAceptado;
    this.totalRefacturarRechazado = totales.totalRefacturarRechazado;
    this.cantDebitosSinMotivo = this.esTipoNotaCredito() ? 0 : this.obtenerPrestacionesConDebitoSinMotivo(false).length;
    this.cantRefacturasSinImporte = this.esTipoNotaCredito() ? 0 : this.obtenerPrestacionesConRefacturaSinImporte().length;

    this.cdr.detectChanges();
  }

  exportarAExcel() {
    if (this.prestacionesFiltradas.length === 0) {
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
        evento: 'INTENTO_EXPORTAR_EXCEL_VACIO',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: 0
      }).subscribe({ error: () => { } });

      this.mostrarAlerta('No hay datos visibles en la grilla para exportar. Revisá los filtros aplicados.', undefined, 'error');
      return;
    }

    let datosAExportar = this.prestacionesFiltradas;
    if (!this.esTipoNotaCredito()) {
      datosAExportar = this.prestacionesFiltradas.filter(p => {
        const deb = p.debitoAceptado ? p.debitoAceptado.trim().toUpperCase() : '';
        return deb === 'SI' || deb === 'NO';
      });

      if (datosAExportar.length === 0) {
        this.auditoriaService.registrarMetricaUsabilidad({
          usuario: this.authService.obtenerUsuario(),
          documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
          evento: 'INTENTO_EXPORTAR_EXCEL_SIN_DEBITO_ACEPTADO',
          fechaHora: new Date().toISOString(),
          cantidadRegistrosPendientes: 0
        }).subscribe({ error: () => { } });

        this.mostrarAlerta('No hay prestaciones con Débito Aceptado (SI o NO) para exportar.', undefined, 'error');
        return;
      }
    }

    // Métrica opcional: Exportación exitosa (te sirve para saber qué tanto usan esta función)
    this.auditoriaService.registrarMetricaUsabilidad({
      usuario: this.authService.obtenerUsuario(),
      documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
      evento: 'EXPORTACION_EXCEL_EXITOSA',
      fechaHora: new Date().toISOString(),
      cantidadRegistrosPendientes: datosAExportar.length
    }).subscribe({ error: () => { } });

    const f = this.busquedaForm.value;
    const nombreArchivo = `${f.tipo}-${f.letra}-${f.puntoVenta}-${f.numero}.xlsx`;

    this.excelService.exportarPrestaciones(
      datosAExportar,
      this.tipoBusquedaRealizada,
      nombreArchivo
    );
  }

  private actualizarIdsMapeados(idsMapeados: Record<string, number>): void {
    if (!idsMapeados) return;
    let huboCambios = false;
    Object.entries(idsMapeados).forEach(([idProvStr, idRealNum]) => {
      const idProv = Number(idProvStr);
      const idReal = Number(idRealNum);
      if (isNaN(idProv) || isNaN(idReal)) return;

      const fila = this.getPrestacionById(idProv);
      if (fila) {
        fila.id = idReal;
        this.prestacionesByIdMap.delete(idProv);
        this.prestacionesByIdMap.set(idReal, fila);
        huboCambios = true;
      }
      const filaFilt = this.prestacionesFiltradas.find(p => p.id === idProv);
      if (filaFilt) {
        filaFilt.id = idReal;
        huboCambios = true;
      }
    });

    if (huboCambios && this.gridApi) {
      this.gridApi.refreshCells();
    }
  }

  tieneDebitoAceptado(p: Prestacion): boolean {
    const val = (p?.debitoAceptado || '').trim().toUpperCase();
    return val === 'SI' || val === 'NO';
  }

  tieneOtrasColumnasEdicion(p: Prestacion): boolean {
    const tieneMotivoDeb = !!p.motivoDebito && p.motivoDebito.trim() !== '' && p.motivoDebito !== 'Borrar' && p.motivoDebito !== 'No aplica';
    const tieneDias = p.diasFacturados != null && p.diasFacturados !== undefined && String(p.diasFacturados).trim() !== '';
    const tieneEnglobante = !!p.prestacionEnglobante && p.prestacionEnglobante.trim() !== '';
    const tieneImporteDeb = p.importeDebitado != null && p.importeDebitado !== undefined && !isNaN(Number(p.importeDebitado));
    const tieneComentariosDeb = !!p.comentariosDebito && p.comentariosDebito.trim() !== '';
    const tieneMotivoRef = !!p.motivoRefactura && p.motivoRefactura.trim() !== '' && p.motivoRefactura !== 'Borrar' && p.motivoRefactura !== 'No aplica';
    const tieneImporteRef = p.importeRefactura != null && p.importeRefactura !== undefined && !isNaN(Number(p.importeRefactura));
    const tieneComentariosRef = !!p.comentarios && p.comentarios.trim() !== '';

    return tieneMotivoDeb || tieneDias || tieneEnglobante || tieneImporteDeb ||
      tieneComentariosDeb || tieneMotivoRef || tieneImporteRef || tieneComentariosRef;
  }

  obtenerPrestacionesConDebitoAceptadoIncompleto(): Prestacion[] {
    return this.prestaciones.filter(p => !this.tieneDebitoAceptado(p) && this.tieneOtrasColumnasEdicion(p));
  }

  tieneDebitoSinMotivo(p: Prestacion): boolean {
    if (!p) return false;
    const tieneMotivo = !!p.motivoDebito && p.motivoDebito.trim() !== '' && p.motivoDebito !== 'Borrar' && p.motivoDebito !== 'No aplica';
    if (tieneMotivo) return false;
    return this.tieneDebitoAceptado(p) || (p.importeDebitado != null && Number(p.importeDebitado) > 0);
  }

  obtenerPrestacionesConDebitoSinMotivo(soloSinNcPrevia: boolean = false): Prestacion[] {
    return this.prestaciones.filter(p => {
      if (soloSinNcPrevia && this.esTipoFactura() && p.ncNumero) {
        return false;
      }
      return this.tieneDebitoSinMotivo(p);
    });
  }

  filtrarDebitosSinMotivo(): void {
    const yaActivo = this.soloConDebitoAceptado && this.soloSinMotivoDebito && !this.soloDebitoAceptado && !this.soloDebitoRechazado && !this.soloRefacturaSinImporte;
    if (yaActivo) {
      this.soloConDebitoAceptado = false;
      this.soloSinMotivoDebito = false;
    } else {
      this.filtroPaciente = '';
      this.filtroProfesional = '';
      this.filtroPrestacion = '';
      this.filtroGrupo = '';
      this.filtroFecha = '';
      this.soloDebitoAceptado = false;
      this.soloDebitoRechazado = false;
      this.soloRefacturaSinImporte = false;
      this.soloConDebitoAceptado = true;
      this.soloSinMotivoDebito = true;
    }
    this.aplicarFiltros();
    if (this.gridApi) {
      this.gridApi.setGridOption('rowData', [...this.prestacionesFiltradas]);
      this.gridApi.refreshCells({ force: true });
    }
    this.cdr.detectChanges();
  }

  tieneDatosRefactura(p: Prestacion): boolean {
    if (!p) return false;
    const motRef = p.motivoRefactura != null ? p.motivoRefactura.trim() : '';
    const tieneMotivo = motRef !== '' && motRef !== 'Borrar' && motRef !== 'No aplica';
    const tieneImporte = p.importeRefactura != null && String(p.importeRefactura).trim() !== '' && Number(p.importeRefactura) > 0;
    const tieneCom = !!(p.comentarios && p.comentarios.trim() !== '');
    return tieneMotivo || tieneImporte || tieneCom;
  }

  tieneRefacturaSinImporte(p: Prestacion): boolean {
    if (!p) return false;
    const motRef = p.motivoRefactura != null ? p.motivoRefactura.trim() : '';
    const tieneMotivoRef = motRef !== '' && motRef !== 'Borrar' && motRef !== 'No aplica';
    if (!tieneMotivoRef) return false;
    return p.importeRefactura == null || String(p.importeRefactura).trim() === '';
  }

  obtenerPrestacionesConRefacturaSinImporte(): Prestacion[] {
    return this.prestaciones.filter(p => this.tieneRefacturaSinImporte(p));
  }

  filtrarRefacturasSinImporte(): void {
    const yaActivo = this.soloRefacturaSinImporte;
    if (yaActivo) {
      this.soloRefacturaSinImporte = false;
    } else {
      this.filtroPaciente = '';
      this.filtroProfesional = '';
      this.filtroPrestacion = '';
      this.filtroGrupo = '';
      this.filtroFecha = '';
      this.soloDebitoAceptado = false;
      this.soloConDebitoAceptado = false;
      this.soloSinMotivoDebito = false;
      this.soloSinMotivoRefactura = false;
      this.soloRefacturaSinImporte = true;
    }
    this.aplicarFiltros();
    if (this.gridApi) {
      this.gridApi.setGridOption('rowData', [...this.prestacionesFiltradas]);
      this.gridApi.refreshCells({ force: true });
    }
    this.cdr.detectChanges();
  }

  guardarParcialmente(silencioso: boolean = false, desdeImportacionArchivo: boolean = false) {
    if (!this.puedeEditarPrestaciones) {
      return;
    }

    if (this.cargando || (silencioso && this.guardandoSilencioso)) {
      return;
    }

    if (this.idEstadoActual === 2) {
      if (!silencioso) {
        this.mostrarAlerta('El trámite se encuentra finalizado. Debe reabrir el trámite para poder guardar modificaciones.', undefined, 'peligro');
      }
      return;
    }

    const prestacionesIncompletas = this.obtenerPrestacionesConDebitoAceptadoIncompleto();
    if (prestacionesIncompletas.length > 0) {
      if (!silencioso) {
        this.auditoriaService.registrarMetricaUsabilidad({
          usuario: this.authService.obtenerUsuario(),
          documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
          evento: 'INTENTO_GUARDAR_DEBITO_ACEPTADO_INCOMPLETO',
          fechaHora: new Date().toISOString(),
          cantidadRegistrosPendientes: prestacionesIncompletas.length
        }).subscribe({ error: () => { } });

        this.mostrarAlerta(
          `Hay ${prestacionesIncompletas.length} prestación(es) cuyo campo 'Débito Aceptado' está incompleto pero tienen datos cargados en otras columnas. Por favor, definí si el débito es 'SI' o 'NO' antes de guardar.`,
          undefined,
          'error'
        );
      }
      return;
    }

    const registrosParaGuardar = this.prestaciones.filter(p => {
      if (p.id == null || !this.modificadosSinGuardar.has(p.id)) return false;
      if (this.esTipoNotaCredito()) return p.motivoRefactura && p.motivoRefactura.trim() !== '';
      const tieneMotivo = !!p.motivoDebito && p.motivoDebito.trim() !== '';
      const tieneDebitoCargado = this.tieneDebitoAceptado(p) || (p.importeDebitado != null && Number(p.importeDebitado) > 0);
      return tieneMotivo || tieneDebitoCargado || !!p.esImportada;
    });

    const idsParaBorrar = Array.from(this.prestacionesParaBorrar);

    if (registrosParaGuardar.length === 0 && idsParaBorrar.length === 0) {
      if (!silencioso) {
        // Disparar métrica
        this.auditoriaService.registrarMetricaUsabilidad({
          usuario: this.authService.obtenerUsuario(),
          documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
          evento: 'INTENTO_GUARDAR_VACIO',
          fechaHora: new Date().toISOString(),
          cantidadRegistrosPendientes: 0
        }).subscribe({ error: () => { } });

        this.mostrarAlerta('No hay registros con débitos o motivos asignados para guardar.', undefined, 'error');
      }
      return;
    }

    const payload: any = {
      documentoOrigen: this.tipoBusquedaRealizada,
      letra: this.busquedaForm.value.letra ? this.busquedaForm.value.letra.toUpperCase() : '',
      ptovta: this.busquedaForm.value.puntoVenta,
      numero: this.busquedaForm.value.numero,
      usuario: this.authService.obtenerUsuario(),
      registros: registrosParaGuardar,
      idsParaBorrar: idsParaBorrar
    };
    const huellaPayload = this.construirHuellaArchivoPayload();
    if (huellaPayload) {
      payload.huellaArchivo = huellaPayload;
    }
    if (desdeImportacionArchivo) {
      payload.desdeImportacionArchivo = true;
    }

    if (silencioso) {
      this.guardandoSilencioso = true;
    } else {
      this.cargando = true;
      this.cdr.detectChanges();
    }

    const idsEnviados = registrosParaGuardar.map(r => r.id).filter((id): id is number => id != null);

    this.auditoriaService.guardarParcialmente(payload, silencioso).subscribe({
      next: (resp: any) => {
        if (resp?.idsMapeados) {
          this.actualizarIdsMapeados(resp.idsMapeados);
          this.actualizarIdsHuellaConMapeo(resp.idsMapeados);
          Object.keys(resp.idsMapeados).forEach(k => this.modificadosSinGuardar.delete(Number(k)));
          Object.values(resp.idsMapeados).forEach(v => this.modificadosSinGuardar.delete(Number(v)));
        }
        idsEnviados.forEach(id => this.modificadosSinGuardar.delete(id));
        idsParaBorrar.forEach(id => {
          this.prestacionesParaBorrar.delete(id);
          this.modificadosSinGuardar.delete(id);
        });

        if (silencioso) {
          this.guardandoSilencioso = false;
        } else {
          this.cargando = false;
          const sinMotivo = this.esTipoNotaCredito() ? 0 : this.obtenerPrestacionesConDebitoSinMotivo(false).length;
          if (sinMotivo > 0) {
            this.mostrarAlerta(
              `¡Los registros se guardaron parcialmente con éxito! Recordá que todavía hay ${sinMotivo} prestación(es) con débito cargado sin Motivo de Débito.`,
              undefined,
              'peligro'
            );
          } else {
            this.mostrarAlerta('¡Los registros se guardaron parcialmente con éxito!', undefined, 'exito');
          }
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error(err);

        if (err.status === 0) {
          // Guardamos en la caja negra
          this.guardarMetricaEnLocal({
            usuario: this.authService.obtenerUsuario(),
            documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
            evento: 'ERROR_CONEXION_0_AL_GUARDAR_PARCIAL',
            fechaHora: new Date().toISOString(),
            cantidadRegistrosPendientes: registrosParaGuardar.length
          });

          if (!silencioso) {
            this.cargando = false;
            this.mostrarAlerta('No hay conexión con el servidor. Verifique que la computadora central esté encendida y conectada a la red.', undefined, 'error');
            this.cdr.detectChanges();
          } else {
            this.guardandoSilencioso = false;
          }
          return;
        }

        // Métrica específica para fallos al guardar
        this.auditoriaService.registrarMetricaUsabilidad({
          usuario: this.authService.obtenerUsuario(),
          documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
          evento: `ERROR_HTTP_${err.status}_AL_GUARDAR`,
          fechaHora: new Date().toISOString(),
          cantidadRegistrosPendientes: registrosParaGuardar.length
        }).subscribe({ error: () => { } });

        if (silencioso) {
          this.guardandoSilencioso = false;
        } else {
          this.cargando = false;
          this.mostrarAlerta('Ocurrió un error al intentar guardar en la base de datos.', undefined, 'error');
          this.cdr.detectChanges();
        }
      }
    });
  }

  debeMostrarEnglobante(): boolean {
    return this.prestacionesFiltradas.some(p => p.motivoDebito === 'Prestacion incluida en otra');
  }

  mostrarAlerta(mensaje: string, callback?: () => void, tipo: 'exito' | 'error' | 'peligro' | 'normal' = 'normal') {
    this.modalAlertaMensaje = mensaje;
    this.modalAlertaCallback = callback || null;
    this.modalAlertaTipo = tipo;
    this.modalAlertaVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalAlerta() {
    this.modalAlertaVisible = false;
    this.esDocumentoNoEncontrado = false;
    this.notificacionAdminEnviada = false;
    this.documentoBuscadoNoEncontrado = null;
    this.alertaColumnasObligatorias = [];
    this.alertaColumnasOpcionales = [];

    // Si había una orden pendiente (como borrar un campo), la ejecutamos al cerrar
    if (this.modalAlertaCallback) {
      this.modalAlertaCallback();
      this.modalAlertaCallback = null; // Limpiamos
    }
    this.cdr.detectChanges();
  }

  notificarAdminDocumentoNoEncontrado() {
    if (!this.documentoBuscadoNoEncontrado || this.enviandoNotificacionAdmin) return;
    this.enviandoNotificacionAdmin = true;
    this.cdr.detectChanges();

    this.notificacionService.reportarDocumentoNoEncontrado(this.documentoBuscadoNoEncontrado).subscribe({
      next: () => {
        this.enviandoNotificacionAdmin = false;
        this.notificacionAdminEnviada = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al notificar al administrador:', err);
        this.enviandoNotificacionAdmin = false;
        this.cdr.detectChanges();
      }
    });
  }

  cerrarModalReporteDocAusente() {
    this.modalReporteDocAusenteVisible = false;
    this.docAusenteDetalle = null;
    this.textoCopiadoFeedback = false;
    this.cdr.detectChanges();
  }

  copiarDatosDocAusente() {
    if (!this.docAusenteDetalle) return;
    const info = `Comprobante Ausente: ${this.docAusenteDetalle.documentoCompleto} | Reportado por: ${this.docAusenteDetalle.usuario} | Fecha: ${this.formatearFechaHora(this.docAusenteDetalle.fechaHora)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(info).then(() => {
        this.textoCopiadoFeedback = true;
        this.cdr.detectChanges();
        setTimeout(() => {
          this.textoCopiadoFeedback = false;
          this.cdr.detectChanges();
        }, 3000);
      }).catch(() => {});
    }
  }

  formatearFechaHora(fechaStr?: string): string {
    if (!fechaStr) return '';
    try {
      const fecha = new Date(fechaStr);
      if (isNaN(fecha.getTime())) return fechaStr;
      return fecha.toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return fechaStr;
    }
  }

  validarLetraInput(event: Event, tipoFormulario: 'busqueda' | 'nuevaNota' | 'nuevaNotaDebitoIva' | 'importarFactura') {
    const input = event.target as HTMLInputElement;
    const valor = input.value;

    // Identificamos dinámicamente cuál formulario estamos tocando
    const formActual = tipoFormulario === 'busqueda'
      ? this.busquedaForm
      : tipoFormulario === 'importarFactura'
        ? this.importarFacturaForm
        : (tipoFormulario === 'nuevaNotaDebitoIva' ? this.nuevaNotaDebitoIvaForm : this.nuevaNotaForm);

    // Si el valor contiene algún dígito del 0 al 9
    if (/[0-9]/.test(valor)) {
      // Disparar métrica
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        // Usamos un ternario para saber exactamente dónde se equivocó el usuario
        documentoReferencia: tipoFormulario === 'busqueda' ? 'FORMULARIO_BUSQUEDA' : 'FORMULARIO_NUEVA_NOTA',
        evento: 'ERROR_TIPEO_LETRA_NUMERO',
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: this.modificadosSinGuardar.size // Dato real
      }).subscribe({ error: () => { } });

      this.mostrarAlerta(
        'El campo "Letra" no puede contener números. Por favor, ingrese una letra válida.',
        () => {
          // Limpiamos el campo del formulario correspondiente
          formActual.patchValue({ letra: '' });
        },
        'error'
      );
    } else {
      // Forzamos la mayúscula en el formulario correspondiente
      formActual.patchValue({ letra: valor.toUpperCase() }, { emitEvent: false });
    }
  }

  abrirModalNuevaNota(tipo: 'NC' | 'ND') {
    if (!this.puedeEditarPrestaciones) {
      return;
    }

    if (this.idEstadoActual === 2) {
      this.mostrarAlerta('El trámite se encuentra finalizado. Debe reabrir el trámite para poder generar o agregar prestaciones a un comprobante.', undefined, 'peligro');
      return;
    }

    const prestacionesIncompletas = this.obtenerPrestacionesConDebitoAceptadoIncompleto();
    if (prestacionesIncompletas.length > 0) {
      this.mostrarAlerta(
        `Hay ${prestacionesIncompletas.length} prestación(es) cuyo campo 'Débito Aceptado' está incompleto. Por favor, completá este campo antes de generar una nueva Nota.`,
        undefined,
        'error'
      );
      return;
    }

    if (tipo === 'NC' && !this.esTipoNotaCredito()) {
      const sinMotivo = this.obtenerPrestacionesConDebitoSinMotivo(true);
      if (sinMotivo.length > 0) {
        this.mostrarAlerta(
          `No se puede generar una Nueva Nota de Crédito porque hay ${sinMotivo.length} prestación(es) con débito cargado pero sin Motivo de Débito. Hacé clic en el indicador "Sin Motivo" para filtrarlas y completarles el motivo antes de continuar.`,
          undefined,
          'error'
        );
        return;
      }
    }

    this.tipoNuevaNota = tipo;

    // Validación según el tipo de nota
    if (tipo === 'NC') {
      if (this.esTipoNotaDebito()) {
        const motivosND = this.prestaciones.map(p => p.motivoRefactura?.trim()).filter(Boolean);
        const esAjusteIVA = motivosND.some(m => m === 'Por ajuste de IVA');
        if (esAjusteIVA) {
          this.mostrarAlerta(
            'No se puede generar una Nota de Crédito a partir de una Nota de Débito cuyo motivo sea "Por ajuste de IVA".',
            undefined,
            'error'
          );
          return;
        }
      }

      this.mostrarRadioTipoNd = false;
      this.nuevaNotaForm.get('tipoNd')?.clearValidators();
      this.nuevaNotaForm.get('tipoNd')?.updateValueAndValidity();

      this.ncGuardadaExitosamente = false;
      this.datosNcCreada = null;
      this.netoAjusteIva = 0;
      this.montoIvaNdCalculado = 0;
      this.nuevaNotaForm.enable();

      this.nuevaNotaForm.reset({
        tipo: 'NC',
        letra: '',
        puntoVenta: null,
        numero: null,
        fecha: this.obtenerFechaHoy(),
        tipoNc: 'Refactura',
        subtipoIva: '',
        netoNc: null,
        porcIva: null,
        ivaNc: null,
        tipoNd: '',
        importeNd: null
      });

      this.nuevaNotaDebitoIvaForm.reset({
        tipo: 'ND',
        letra: '',
        puntoVenta: null,
        numero: null,
        fecha: this.obtenerFechaHoy(),
        netoNd: null,
        porcIva: null,
        ivaNd: null
      });

      this.deshabilitarPorAjusteIva = false;

      if (this.esTipoFactura()) {
        const letra = this.busquedaForm.value.letra ?? '';
        const ptoVta = this.busquedaForm.value.puntoVenta ?? 0;
        const numero = this.busquedaForm.value.numero ?? 0;

        this.auditoriaService.verificarTieneNcAjusteIva('FC', letra, ptoVta, numero).subscribe({
          next: (existe) => {
            this.deshabilitarPorAjusteIva = existe;
            if (existe && (this.nuevaNotaForm.get('tipoNc')?.value === 'Por ajuste de IVA' || this.nuevaNotaForm.get('tipoNc')?.value === 'Prestacional y Ajuste de IVA')) {
              this.nuevaNotaForm.patchValue({ tipoNc: 'Refactura' });
              this.onTipoNcChange();
            }
            this.cdr.detectChanges();
          },
          error: (err) => console.error('Error al verificar NC por Ajuste de IVA previa:', err)
        });
      }

      this.onTipoNcChange();
      this.calcularTotalesIvaPrestacional();
    } else {
      const prestacionesConRefactura = this.prestaciones.filter(p => p.debitoAceptado === 'NO' || this.tieneDatosRefactura(p));

      if (prestacionesConRefactura.length === 0) {
        this.mostrarAlerta('No hay registros con Débito Aceptado en "NO" o con datos de refactura cargados para generar una ND por Refactura.', undefined, 'error');
        return;
      }

      this.mostrarRadioTipoNd = false;
      this.deshabilitarTipoIva = false;
      this.deshabilitarTipoRefactura = false;
      this.tooltipTipoIva = '';
      this.tooltipTipoRefactura = '';
      this.nuevaNotaForm.get('tipoNd')?.clearValidators();
      this.nuevaNotaForm.get('tipoNd')?.updateValueAndValidity();
      this.nuevaNotaForm.get('importeNd')?.clearValidators();
      this.nuevaNotaForm.get('importeNd')?.updateValueAndValidity();
      this.nuevaNotaForm.get('netoNc')?.clearValidators();
      this.nuevaNotaForm.get('porcIva')?.clearValidators();
      this.nuevaNotaForm.get('netoNc')?.updateValueAndValidity();
      this.nuevaNotaForm.get('porcIva')?.updateValueAndValidity();

      this.nuevaNotaForm.reset({
        tipo: 'ND',
        letra: '',
        puntoVenta: null,
        numero: null,
        fecha: this.obtenerFechaHoy(),
        tipoNd: 'Por Refactura',
        importeNd: null
      });
    }

    // Cargar comprobantes existentes en Cabecera
    this.cargarCabecerasDisponibles(tipo);

    this.modalNuevaNotaVisible = true;
    this.cdr.detectChanges();
  }

  cargarCabecerasDisponibles(tipo: string) {
    this.cargandoCabeceras = true;
    this.cabecerasDisponibles = [];
    this.cabeceraSeleccionadaId = null;

    const origen = this.tipoBusquedaRealizada;
    const letra = this.busquedaForm.value.letra ?? '';
    const puntoVenta = this.busquedaForm.value.puntoVenta ?? '';
    const numero = this.busquedaForm.value.numero ?? '';

    this.auditoriaService.obtenerCabecerasDisponibles(tipo, origen, letra, puntoVenta, numero).subscribe({
      next: (res) => {
        this.cabecerasDisponibles = res || [];
        this.cargandoCabeceras = false;
        this.modoIngresoManual = false;
        if (this.cabecerasDisponibles.length === 1 && !this.cabecerasDisponibles[0].tienePrestacionesImputadas) {
          this.onSeleccionarCabecera(this.cabecerasDisponibles[0].id);
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.warn('Error al obtener cabeceras disponibles:', err);
        this.cargandoCabeceras = false;
        this.modoIngresoManual = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSeleccionarCabecera(event: any) {
    const id = event && event.target ? event.target.value : event;
    if (!id || id === 'MANUAL') {
      this.cabeceraSeleccionadaId = null;
      this.cabeceraSeleccionadaObjeto = null;
      return;
    }

    const cab = this.cabecerasDisponibles.find(c => String(c.id) === String(id));
    if (cab) {
      if (cab.tienePrestacionesImputadas) {
        const docLabel = cab.label || `${cab.tipo || ''} ${cab.letra || ''}-${cab.ptovta || ''}-${cab.numero || ''}`;
        this.modalMensaje = `El documento ${docLabel} ya tiene prestaciones imputadas.\n¿Desea imputar nuevas prestaciones en este documento?`;
        this.modalAceptarCb = () => {
          this.modalVisible = false;
          this.aplicarSeleccionCabecera(cab);
        };
        this.modalCancelarCb = () => {
          this.modalVisible = false;
          this.cabeceraSeleccionadaId = null;
          this.cabeceraSeleccionadaObjeto = null;
          this.nuevaNotaForm.patchValue({
            tipo: this.tipoNuevaNota === 'NC' ? 'NC' : 'ND',
            letra: '',
            puntoVenta: null,
            numero: null,
            fecha: this.obtenerFechaHoy()
          });
          if (event && event.target) {
            event.target.value = '';
          }
          this.cdr.detectChanges();
        };
        this.modalVisible = true;
        this.cdr.detectChanges();
        return;
      }
      this.aplicarSeleccionCabecera(cab);
    } else {
      this.cabeceraSeleccionadaObjeto = null;
    }
  }

  aplicarSeleccionCabecera(cab: any) {
    this.cabeceraSeleccionadaId = cab.id;
    this.cabeceraSeleccionadaObjeto = cab;
    this.nuevaNotaForm.patchValue({
      tipo: cab.tipo || (this.tipoNuevaNota === 'NC' ? 'NC' : 'ND'),
      letra: cab.letra || '',
      puntoVenta: cab.ptovta || '',
      numero: cab.numero || '',
      fecha: cab.fecha || this.obtenerFechaHoy()
    });
    this.cdr.detectChanges();
  }

  alternarModoIngresoManual(manual: boolean) {
    this.modoIngresoManual = manual;
    if (manual) {
      this.cabeceraSeleccionadaId = null;
      this.cabeceraSeleccionadaObjeto = null;
      this.nuevaNotaForm.patchValue({
        tipo: this.tipoNuevaNota === 'NC' ? 'NC' : 'ND',
        letra: '',
        puntoVenta: null,
        numero: null,
        fecha: this.obtenerFechaHoy()
      });
    } else {
      if (this.cabecerasDisponibles.length > 0 && this.cabeceraSeleccionadaId) {
        const cab = this.cabecerasDisponibles.find(c => c.id === this.cabeceraSeleccionadaId);
        if (cab) {
          this.cabeceraSeleccionadaObjeto = cab;
        }
      }
    }
    this.cdr.detectChanges();
  }

  cerrarModalNuevaNota() {
    this.modalNuevaNotaVisible = false;
    this.soloCrearNdAjusteIva = false;
    this.ncGuardadaExitosamente = false;
    this.editandoNcAjusteIva = false;
    this.datosNcCreada = null;
    this.cabeceraSeleccionadaId = null;
    this.cabeceraSeleccionadaObjeto = null;
    this.modoIngresoManual = false;
    this.cabecerasDisponibles = [];
    this.cabeceraSeleccionadaIdNdIva = null;
    this.cabeceraSeleccionadaNdIvaObjeto = null;
    this.modoIngresoManualNdIva = false;
    this.cabecerasDisponiblesNdIva = [];
    this.nuevaNotaForm.enable();
    this.nuevaNotaDebitoIvaForm.enable();
    this.nuevaNotaForm.reset();
    this.nuevaNotaDebitoIvaForm.reset();
    this.cdr.detectChanges();
  }

  cargarCabecerasDisponiblesNdIva() {
    this.cargandoCabecerasNdIva = true;
    this.cabecerasDisponiblesNdIva = [];
    this.cabeceraSeleccionadaIdNdIva = null;
    this.cabeceraSeleccionadaNdIvaObjeto = null;

    const origen = 'NC';
    const letra = this.busquedaForm.value.letra ?? '';
    const puntoVenta = this.busquedaForm.value.puntoVenta ?? '';
    const numero = this.busquedaForm.value.numero ?? '';

    this.auditoriaService.obtenerCabecerasDisponibles('ND', origen, letra, puntoVenta, numero).subscribe({
      next: (res) => {
        this.cabecerasDisponiblesNdIva = res || [];
        this.cargandoCabecerasNdIva = false;
        this.modoIngresoManualNdIva = false;
        if (this.cabecerasDisponiblesNdIva.length === 1 && !this.cabecerasDisponiblesNdIva[0].tienePrestacionesImputadas) {
          this.onSeleccionarCabeceraNdIva(this.cabecerasDisponiblesNdIva[0].id);
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargandoCabecerasNdIva = false;
        this.modoIngresoManualNdIva = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSeleccionarCabeceraNdIva(event: any) {
    const id = event && event.target ? event.target.value : event;
    if (!id || id === 'MANUAL') {
      this.cabeceraSeleccionadaIdNdIva = null;
      this.cabeceraSeleccionadaNdIvaObjeto = null;
      return;
    }

    const cab = this.cabecerasDisponiblesNdIva.find(c => String(c.id) === String(id));
    if (cab) {
      if (cab.tienePrestacionesImputadas) {
        const docLabel = cab.label || `${cab.tipo || ''} ${cab.letra || ''}-${cab.ptovta || ''}-${cab.numero || ''}`;
        this.modalMensaje = `El documento ${docLabel} ya tiene prestaciones imputadas.\n¿Desea imputar nuevas prestaciones en este documento?`;
        this.modalAceptarCb = () => {
          this.modalVisible = false;
          this.aplicarSeleccionCabeceraNdIva(cab);
        };
        this.modalCancelarCb = () => {
          this.modalVisible = false;
          this.cabeceraSeleccionadaIdNdIva = null;
          this.cabeceraSeleccionadaNdIvaObjeto = null;
          this.nuevaNotaDebitoIvaForm.patchValue({
            tipo: 'ND',
            letra: '',
            puntoVenta: null,
            numero: null,
            fecha: this.obtenerFechaHoy()
          });
          if (event && event.target) {
            event.target.value = '';
          }
          this.cdr.detectChanges();
        };
        this.modalVisible = true;
        this.cdr.detectChanges();
        return;
      }
      this.aplicarSeleccionCabeceraNdIva(cab);
    } else {
      this.cabeceraSeleccionadaNdIvaObjeto = null;
    }
  }

  aplicarSeleccionCabeceraNdIva(cab: any) {
    this.cabeceraSeleccionadaIdNdIva = cab.id;
    this.cabeceraSeleccionadaNdIvaObjeto = cab;
    this.nuevaNotaDebitoIvaForm.patchValue({
      tipo: cab.tipo || 'ND',
      letra: cab.letra || '',
      puntoVenta: cab.ptovta || '',
      numero: cab.numero || '',
      fecha: cab.fecha || this.obtenerFechaHoy()
    });
    this.nuevaNotaDebitoIvaForm.get('netoNd')?.clearValidators();
    this.nuevaNotaDebitoIvaForm.get('netoNd')?.updateValueAndValidity();
    this.onPorcIvaNdChange();
    this.cdr.detectChanges();
  }

  alternarModoIngresoManualNdIva(manual: boolean) {
    this.modoIngresoManualNdIva = manual;
    const netoCtrl = this.nuevaNotaDebitoIvaForm.get('netoNd');
    if (manual) {
      this.cabeceraSeleccionadaIdNdIva = null;
      this.cabeceraSeleccionadaNdIvaObjeto = null;
      netoCtrl?.setValidators([Validators.required, Validators.min(0.01)]);
      this.nuevaNotaDebitoIvaForm.patchValue({
        tipo: 'ND',
        letra: '',
        puntoVenta: null,
        numero: null,
        fecha: this.obtenerFechaHoy(),
        netoNd: null,
        ivaNd: null
      });
      this.netoAjusteIva = 0;
      this.montoIvaNdCalculado = 0;
    } else {
      netoCtrl?.clearValidators();
      if (this.cabecerasDisponiblesNdIva.length > 0 && this.cabeceraSeleccionadaIdNdIva) {
        const cab = this.cabecerasDisponiblesNdIva.find(c => c.id === this.cabeceraSeleccionadaIdNdIva);
        if (cab) {
          this.cabeceraSeleccionadaNdIvaObjeto = cab;
        }
      }
      this.onPorcIvaNdChange();
    }
    netoCtrl?.updateValueAndValidity();
    this.cdr.detectChanges();
  }

  abrirModalCrearNdAjusteIvaDesdeTabla(filaDoc?: any) {
    if (this.idEstadoActual === 2) {
      this.mostrarAlerta('El trámite se encuentra finalizado. Debe reabrir el trámite para poder generar o agregar prestaciones a un comprobante.', undefined, 'peligro');
      return;
    }

    let filaNc: any = null;
    if (filaDoc) {
      filaNc = filaDoc;
    } else if (this.filasResumenAjusteIva && this.filasResumenAjusteIva.length > 1) {
      filaNc = this.filasResumenAjusteIva[1];
    } else if (this.filasHistorialComprobantes && this.filasHistorialComprobantes.length > 0) {
      filaNc = this.filasHistorialComprobantes.find(f => (f.tipoDocumento === 'NC' || f.tipoDocumento === 'NCE') && f.porcentajeIva != null);
    }

    if (!filaNc) {
      this.mostrarAlerta('No se encontraron los datos de la Nota de Crédito por Ajuste de IVA.', undefined, 'error');
      return;
    }

    this.filaNcParaCrearNdAjuste = filaNc;
    this.soloCrearNdAjusteIva = true;
    this.modalNuevaNotaVisible = true;
    this.tipoNuevaNota = 'NC';

    this.nuevaNotaForm.patchValue({
      tipo: filaNc.tipoDocumento || 'NC',
      letra: filaNc.letra || '',
      puntoVenta: filaNc.puntoVenta || '',
      numero: filaNc.numero || '',
      fecha: filaNc.fechaDocumento || this.obtenerFechaHoy(),
      tipoNc: 'Por ajuste de IVA',
      subtipoIva: 'No prestacional',
      netoNc: filaNc.montoNeto,
      porcIva: filaNc.porcentajeIva,
      ivaNc: filaNc.montoIva
    });

    this.nuevaNotaForm.disable();

    this.nuevaNotaDebitoIvaForm.enable();
    this.nuevaNotaDebitoIvaForm.patchValue({
      tipo: 'ND',
      letra: '',
      puntoVenta: '',
      numero: '',
      fecha: this.obtenerFechaHoy(),
      porcIva: filaNc.porcentajeIva
    });

    this.netoAjusteIva = filaNc.montoNeto || 0;
    this.onPorcIvaNdChange();

    this.cargarCabecerasDisponiblesNdIva();

    this.cdr.detectChanges();
  }

  abrirModalCrearNdAjusteIvaDesdeNcConjunta() {
    this.abrirModalCrearNdAjusteIvaDesdeTabla();
  }

  guardarNdAjusteIvaSolo() {
    if (this.nuevaNotaDebitoIvaForm.invalid) {
      this.nuevaNotaDebitoIvaForm.markAllAsTouched();
      this.mostrarAlerta('Por favor, complete todos los campos obligatorios de la Nota de Débito por Ajuste de IVA.', undefined, 'error');
      return;
    }

    const filaNc = this.filaNcParaCrearNdAjuste ||
      (this.filasResumenAjusteIva && this.filasResumenAjusteIva.length > 1 ? this.filasResumenAjusteIva[1] : null);
    if (!filaNc) {
      this.mostrarAlerta('No se encontraron los datos de la Nota de Crédito padre.', undefined, 'error');
      return;
    }

    const payload = {
      tipoNc: filaNc.tipoDocumento || 'NC',
      letraNc: filaNc.letra,
      ptovtaNc: filaNc.puntoVenta,
      numeroNc: filaNc.numero,

      tipoNd: this.nuevaNotaDebitoIvaForm.value.tipo,
      letraNd: this.nuevaNotaDebitoIvaForm.value.letra?.toUpperCase(),
      ptovtaNd: this.nuevaNotaDebitoIvaForm.value.puntoVenta,
      numeroNd: this.nuevaNotaDebitoIvaForm.value.numero,

      neto: this.modoIngresoManualNdIva ? (Number(this.nuevaNotaDebitoIvaForm.value.netoNd) || this.netoAjusteIva) : this.netoAjusteIva,
      iva: this.montoIvaNdCalculado,
      porcIva: this.nuevaNotaDebitoIvaForm.value.porcIva,
      fecha: this.nuevaNotaDebitoIvaForm.value.fecha,
      idCabeceraSeleccionada: this.cabeceraSeleccionadaIdNdIva,
      creadoManualmente: this.modoIngresoManualNdIva || !this.cabeceraSeleccionadaIdNdIva,
      usuario: this.authService.obtenerUsuario()
    };

    this.cargandoNdIva = true;
    this.cdr.detectChanges();

    this.auditoriaService.guardarNuevaNotaDebitoAjusteIva(payload).subscribe({
      next: () => {
        this.cargandoNdIva = false;
        this.cerrarModalNuevaNota();
        this.mostrarAlerta('¡Nota de Débito por Ajuste de IVA generada y guardada con éxito!', undefined, 'exito');
        this.onBuscar();
      },
      error: (err) => {
        console.error(err);
        this.cargandoNdIva = false;
        const mensajeServer = err.error?.message || err.error?.mensaje || 'Error al procesar la Nota de Débito por Ajuste de IVA.';
        this.mostrarAlerta(mensajeServer, undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  abrirModalDocumentosAsociados() {
    this.abrirModalHistorialComprobantes();
  }

  cerrarModalDocumentosAsociados() {
    this.cerrarModalHistorialComprobantes();
  }

  cargarHistorialComprobantes(tipo: string, letra?: string, puntoVenta?: string | number, numero?: string | number) {
    this.auditoriaService.obtenerHistorialComprobantes(tipo, letra, puntoVenta, numero).subscribe({
      next: (res) => {
        this.filasHistorialComprobantes = res || [];
        if (this.filasHistorialComprobantes && this.filasHistorialComprobantes.length > 0) {
          this.filasHistorialComprobantes.forEach(f => {
            if (f.solicitudAnulacionPendiente) {
              this.solicitudesAnulacionEnviadas.add(this.obtenerClaveDocumento(f));
            }
            const claveDoc = this.obtenerClaveDocumento(f);
            if (f.solicitudReversionPendiente) {
              this.solicitudesReversionEnviadas.add(claveDoc);
            } else {
              this.solicitudesReversionEnviadas.delete(claveDoc);
            }
          });
        }
        this.cantidadHistorial = this.filasHistorialComprobantes.length;
        this.actualizarEstadoVerAnulados();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.warn('Error al obtener historial de comprobantes', err);
      }
    });
  }

  abrirModalHistorialComprobantes() {
    if (this.filasHistorialComprobantes.length === 0 && this.busquedaForm.valid) {
      const rawVal = this.busquedaForm.getRawValue();
      this.cargarHistorialComprobantes(rawVal.tipo || 'FC', rawVal.letra || '', rawVal.puntoVenta || '', rawVal.numero || '');
    } else {
      this.actualizarEstadoVerAnulados();
    }
    this.modalHistorialVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalHistorialComprobantes() {
    this.modalHistorialVisible = false;
    this.cdr.detectChanges();
  }

  exportarHistorialAExcel() {
    const filasAExportar = this.filasHistorialComprobantesVisibles;
    if (!filasAExportar || filasAExportar.length === 0) {
      this.mostrarAlerta('No hay comprobantes en el historial para exportar.', undefined, 'error');
      return;
    }

    const rawVal = this.busquedaForm?.getRawValue() || {};
    const tipo = (rawVal.tipo || 'FC').toUpperCase();
    const letra = (rawVal.letra || '').toUpperCase();
    const ptovta = rawVal.puntoVenta || '';
    const numero = rawVal.numero || '';
    const fechaHoy = new Date().toISOString().split('T')[0];

    const filename = tipo === 'RC'
      ? `Historial_Comprobantes_${tipo}_${numero}_${fechaHoy}.xlsx`
      : `Historial_Comprobantes_${tipo}_${letra}_${ptovta}_${numero}_${fechaHoy}.xlsx`;

    const infoBuscado = {
      tipo,
      letra,
      puntoVenta: ptovta,
      numero
    };

    // Telemetría / Usabilidad
    this.auditoriaService.registrarMetricaUsabilidad({
      usuario: this.authService.obtenerUsuario(),
      documentoReferencia: tipo === 'RC' ? `RC-${numero}` : `${tipo}-${letra}-${ptovta}-${numero}`,
      evento: 'EXPORTACION_EXCEL_HISTORIAL',
      fechaHora: new Date().toISOString(),
      cantidadRegistrosPendientes: filasAExportar.length
    }).subscribe({ error: () => { } });

    this.excelService.exportarHistorialComprobantes(filasAExportar, infoBuscado, filename);
  }

  obtenerTipoDisplay(tipo: string): string {
    if (!tipo) return 'FC';
    const t = tipo.trim();
    if (t === 'Internados' || t === 'Ambulatorios' || t === 'FAC' || t === 'FCE') return 'FC';
    return t;
  }

  esRecibo(fila: any): boolean {
    if (!fila) return false;
    const tipo = (fila.tipoDocumento || '').trim().toUpperCase();
    return tipo === 'RC' || tipo === 'RCA' || tipo === 'RCB' || tipo === 'REC';
  }

  esDocumentoBuscado(fila: any): boolean {
    if (!fila || !this.busquedaForm) return false;
    // Los placeholders de ND de ajuste IVA nunca se resaltan
    if (fila.placeholderNdAjusteIva) return false;

    const rawVal = this.busquedaForm.getRawValue();
    const tipo = (rawVal.tipo || '').toUpperCase();
    const numero = Number(rawVal.numero);
    const filaTipo = this.obtenerTipoDisplay(fila.tipoDocumento).toUpperCase();
    const filaNumero = Number(fila.numero);

    if (tipo === 'RC') {
      return (filaTipo === 'RC' || (fila.tipoDocumento || '').toUpperCase() === 'RC') && filaNumero === numero;
    }

    const letra = (rawVal.letra || '').toUpperCase();
    const ptovta = Number(rawVal.puntoVenta);
    const filaLetra = (fila.letra || '').toUpperCase();
    const filaPtovta = Number(fila.puntoVenta);

    if (filaLetra !== letra || filaPtovta !== ptovta || filaNumero !== numero) {
      return false;
    }

    if ((tipo === 'FC' || tipo === 'FAC' || tipo === 'FCE') && (filaTipo === 'FC' || filaTipo === 'FAC' || filaTipo === 'FCE')) return true;
    if ((tipo === 'NC' || tipo === 'NCE') && (filaTipo === 'NC' || filaTipo === 'NCE')) return true;
    if ((tipo === 'ND' || tipo === 'NDE') && (filaTipo === 'ND' || filaTipo === 'NDE')) return true;

    return tipo === filaTipo;
  }

  cargarDocumentoDesdeHistorial(fila: any) {
    if (!fila || fila.tienePrestaciones === false) return;

    // Si es el placeholder de ND de ajuste IVA pendiente de crear → abrir modal de crear ND
    if (fila.placeholderNdAjusteIva) {
      this.cerrarModalHistorialComprobantes();
      this.abrirModalCrearNdAjusteIvaDesdeTabla();
      return;
    }

    // Si es una fila de ajuste de IVA ya existente (NC o ND con número real) → no tiene prestaciones
    if (fila.origenTipo === 'IVA') {
      return;
    }

    this.cerrarModalHistorialComprobantes();

    // Usar el tipo original del documento (sin normalizar a través de obtenerTipoDisplay),
    // para no perder variantes como FAC, FCE, NDE, NCE que sí existen en la BD.
    const tipoOriginal = (fila.tipoDocumento || 'FC').trim().toUpperCase();

    this.busquedaForm.patchValue({
      tipo: tipoOriginal,
      letra: fila.letra || '',
      puntoVenta: fila.puntoVenta || '',
      numero: fila.numero || ''
    });
    this.actualizarValidadoresTipo(tipoOriginal);

    this.onBuscar();
  }

  esComprobanteAnulable(fila: any): boolean {
    if (!fila || fila.anulado || fila.anulador || fila.placeholderNdAjusteIva) {
      return false;
    }
    // No se debe poder solicitar la anulación de documentos que tengan prestaciones vinculadas
    if (fila.tienePrestaciones !== false) {
      return false;
    }
    const tipo = (fila.tipoDocumento || fila.tipo || '').toUpperCase();
    if (tipo === 'RC') {
      return false;
    }
    const pv = Number(fila.puntoVenta);
    if (!pv || !this.PUNTOS_VENTA_CONTABLES_PERMITIDOS.includes(pv)) {
      return false;
    }
    const num = Number(fila.numero);
    if (!num || num <= 0) {
      return false;
    }
    return true;
  }

  obtenerClaveDocumento(fila: any): string {
    const tipo = (fila.tipoDocumento || fila.tipo || '').toUpperCase();
    const letra = (fila.letra || '').toUpperCase();
    const pv = Number(fila.puntoVenta || 0);
    const num = Number(fila.numero || 0);
    return `${tipo}-${letra}-${pv}-${num}`;
  }

  esSolicitudAnulacionEnviada(fila: any): boolean {
    if (!fila) return false;
    if (fila.solicitudAnulacionEnviada || fila.solicitudAnulacionPendiente) return true;
    return this.solicitudesAnulacionEnviadas.has(this.obtenerClaveDocumento(fila));
  }

  abrirModalSolicitarAnulacion(fila: any): void {
    if (!this.esComprobanteAnulable(fila)) {
      if (fila?.tienePrestaciones !== false) {
        this.mostrarAlerta('No se puede solicitar la anulación de documentos que tengan prestaciones vinculadas.', undefined, 'error');
      }
      return;
    }
    this.comprobanteASolicitarAnulacion = fila;
    this.motivoSolicitudAnulacion = '';
    this.guardandoSolicitudAnulacion = false;
    this.modalSolicitudAnulacionVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalSolicitarAnulacion(): void {
    this.modalSolicitudAnulacionVisible = false;
    this.comprobanteASolicitarAnulacion = null;
    this.motivoSolicitudAnulacion = '';
    this.guardandoSolicitudAnulacion = false;
    this.cdr.detectChanges();
  }

  confirmarSolicitudAnulacion(): void {
    if (!this.comprobanteASolicitarAnulacion || !this.esComprobanteAnulable(this.comprobanteASolicitarAnulacion)) {
      return;
    }

    this.guardandoSolicitudAnulacion = true;
    const fila = this.comprobanteASolicitarAnulacion;
    const tipoDoc = fila.tipoDocumento || fila.tipo || 'FC';
    const letraDoc = fila.letra || 'A';
    const puntoVenta = Number(fila.puntoVenta || 0);
    const numero = Number(fila.numero || 0);
    const motivo = this.motivoSolicitudAnulacion ? this.motivoSolicitudAnulacion.trim() : '';

    this.notificacionService.solicitarAnulacionDocumento({
      tipoDoc,
      letraDoc,
      puntoVenta,
      numero
    }, motivo).subscribe({
      next: () => {
        this.guardandoSolicitudAnulacion = false;
        this.solicitudesAnulacionEnviadas.add(this.obtenerClaveDocumento(fila));
        fila.solicitudAnulacionEnviada = true;
        fila.solicitudAnulacionPendiente = true;
        this.cerrarModalSolicitarAnulacion();
        const docRef = `${tipoDoc} ${letraDoc} ${('0000' + puntoVenta).slice(-4)}-${('00000000' + numero).slice(-8)}`;
        this.mostrarAlerta(
          `Solicitud de anulación enviada con éxito para ${docRef}. Se ha notificado a Contaduría y Administración.`,
          undefined,
          'exito'
        );
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoSolicitudAnulacion = false;
        console.error('Error al solicitar anulación de documento:', err);
        this.mostrarAlerta('No se pudo enviar la solicitud de anulación. Por favor reintente.', undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  abrirModalCancelarSolicitudAnulacion(fila: any): void {
    this.comprobanteACancelarSolicitud = fila;
    this.modalConfirmarCancelacionSolicitudVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalCancelarSolicitudAnulacion(): void {
    this.modalConfirmarCancelacionSolicitudVisible = false;
    this.comprobanteACancelarSolicitud = null;
    this.cancelandoSolicitudAnulacion = false;
    this.cdr.detectChanges();
  }

  confirmarCancelarSolicitudAnulacion(): void {
    if (!this.comprobanteACancelarSolicitud) return;
    const fila = this.comprobanteACancelarSolicitud;
    const tipoDoc = fila.tipoDocumento || fila.tipo || 'FC';
    const letraDoc = fila.letra || 'A';
    const puntoVenta = Number(fila.puntoVenta || 0);
    const numero = Number(fila.numero || 0);

    this.cancelandoSolicitudAnulacion = true;
    this.notificacionService.cancelarSolicitudAnulacionDocumento({
      tipoDoc,
      letraDoc,
      puntoVenta,
      numero
    }).subscribe({
      next: () => {
        this.cancelandoSolicitudAnulacion = false;
        const clave = this.obtenerClaveDocumento(fila);
        this.solicitudesAnulacionEnviadas.delete(clave);
        fila.solicitudAnulacionEnviada = false;
        fila.solicitudAnulacionPendiente = false;
        this.cerrarModalCancelarSolicitudAnulacion();
        const docRef = `${tipoDoc} ${letraDoc} ${('0000' + puntoVenta).slice(-4)}-${('00000000' + numero).slice(-8)}`;
        this.mostrarAlerta(`Se canceló la solicitud de anulación para ${docRef}.`, undefined, 'exito');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cancelandoSolicitudAnulacion = false;
        console.error('Error al cancelar solicitud de anulación:', err);
        this.mostrarAlerta('No se pudo cancelar la solicitud de anulación. Por favor intente nuevamente.', undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  get esRolOperador(): boolean {
    const rol = this.authService.obtenerRol ? this.authService.obtenerRol() : '';
    return (rol || '').trim().toUpperCase() === 'OPERADOR';
  }

  puedeReportarAnulacionErronea(fila: any): boolean {
    if (!this.esRolOperador) {
      return false;
    }
    if (!fila || !fila.anulado || fila.anulador || fila.placeholderNdAjusteIva || fila.origenTipo === 'IVA') {
      return false;
    }
    const tipo = (fila.tipoDocumento || fila.tipo || '').trim().toUpperCase();
    if (!tipo || tipo === 'RC' || tipo === 'REC' || tipo === 'RCA' || tipo === 'RCB' || tipo === 'OP') {
      return false;
    }
    const num = Number(fila.numero);
    if (!num || num <= 0) {
      return false;
    }
    return true;
  }

  esSolicitudReversionEnviada(fila: any): boolean {
    if (!fila) return false;
    if (fila.solicitudReversionEnviada || fila.solicitudReversionPendiente) return true;
    return this.solicitudesReversionEnviadas.has(this.obtenerClaveDocumento(fila));
  }

  abrirModalSolicitarReversion(fila: any): void {
    if (!this.puedeReportarAnulacionErronea(fila)) {
      return;
    }
    this.comprobanteASolicitarReversion = fila;
    this.motivoSolicitudReversion = '';
    this.guardandoSolicitudReversion = false;
    this.modalSolicitudReversionVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalSolicitarReversion(): void {
    this.modalSolicitudReversionVisible = false;
    this.comprobanteASolicitarReversion = null;
    this.motivoSolicitudReversion = '';
    this.guardandoSolicitudReversion = false;
    this.cdr.detectChanges();
  }

  confirmarSolicitudReversion(): void {
    if (!this.comprobanteASolicitarReversion || !this.puedeReportarAnulacionErronea(this.comprobanteASolicitarReversion)) {
      return;
    }
    const motivo = this.motivoSolicitudReversion ? this.motivoSolicitudReversion.trim() : '';
    if (!motivo) {
      this.mostrarAlerta('Debe ingresar un motivo explicando por qué la anulación es errónea.', undefined, 'error');
      return;
    }

    this.guardandoSolicitudReversion = true;
    const fila = this.comprobanteASolicitarReversion;
    const tipoDoc = fila.tipoDocumento || fila.tipo || 'FC';
    const letraDoc = fila.letra || 'A';
    const puntoVenta = Number(fila.puntoVenta || 0);
    const numero = Number(fila.numero || 0);

    this.notificacionService.solicitarReversionAnulacion({
      tipoDoc,
      letraDoc,
      puntoVenta,
      numero
    }, motivo).subscribe({
      next: () => {
        this.guardandoSolicitudReversion = false;
        this.solicitudesReversionEnviadas.add(this.obtenerClaveDocumento(fila));
        fila.solicitudReversionEnviada = true;
        fila.solicitudReversionPendiente = true;
        this.cerrarModalSolicitarReversion();
        const docRef = `${tipoDoc} ${letraDoc} ${('0000' + puntoVenta).slice(-4)}-${('00000000' + numero).slice(-8)}`;
        this.mostrarAlerta(
          `Solicitud por anulación errónea enviada con éxito para ${docRef}. Se notificó a Contaduría y Administración para su evaluación.`,
          undefined,
          'exito'
        );
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoSolicitudReversion = false;
        console.error('Error al solicitar reversión de anulación:', err);
        this.mostrarAlerta(err?.error?.message || 'No se pudo enviar la solicitud de anulación errónea. Por favor reintente.', undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  abrirModalCancelarSolicitudReversion(fila: any): void {
    this.comprobanteACancelarReversion = fila;
    this.modalConfirmarCancelacionReversionVisible = true;
    this.cdr.detectChanges();
  }

  cerrarModalCancelarSolicitudReversion(): void {
    this.modalConfirmarCancelacionReversionVisible = false;
    this.comprobanteACancelarReversion = null;
    this.cancelandoSolicitudReversion = false;
    this.cdr.detectChanges();
  }

  confirmarCancelarSolicitudReversion(): void {
    if (!this.comprobanteACancelarReversion) return;
    const fila = this.comprobanteACancelarReversion;
    const tipoDoc = fila.tipoDocumento || fila.tipo || 'FC';
    const letraDoc = fila.letra || 'A';
    const puntoVenta = Number(fila.puntoVenta || 0);
    const numero = Number(fila.numero || 0);

    this.cancelandoSolicitudReversion = true;
    this.notificacionService.cancelarSolicitudReversionAnulacion({
      tipoDoc,
      letraDoc,
      puntoVenta,
      numero
    }).subscribe({
      next: () => {
        this.cancelandoSolicitudReversion = false;
        const clave = this.obtenerClaveDocumento(fila);
        this.solicitudesReversionEnviadas.delete(clave);
        fila.solicitudReversionEnviada = false;
        fila.solicitudReversionPendiente = false;
        this.cerrarModalCancelarSolicitudReversion();
        const docRef = `${tipoDoc} ${letraDoc} ${('0000' + puntoVenta).slice(-4)}-${('00000000' + numero).slice(-8)}`;
        this.mostrarAlerta(`Se canceló la solicitud de anulación errónea para ${docRef}.`, undefined, 'exito');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cancelandoSolicitudReversion = false;
        console.error('Error al cancelar solicitud de reversión:', err);
        this.mostrarAlerta('No se pudo cancelar la solicitud. Por favor intente nuevamente.', undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  get filaFacturaRaiz(): any {
    if (!this.filasHistorialComprobantes || this.filasHistorialComprobantes.length === 0) return null;
    return this.filasHistorialComprobantes.find(f => f.nivel === 0) || this.filasHistorialComprobantes[0] || null;
  }

  get idGrupoActual(): number | string | null {
    return this.filaFacturaRaiz?.idGrupo || null;
  }

  get idEstadoActual(): number {
    return this.filaFacturaRaiz?.idEstado ?? 1;
  }

  get puedeOperarConciliacion(): boolean {
    return this.authService.hasAnyRole(['ADMIN']);
  }

  cambiarEstadoGrupo(idGrupo: number | string, nuevoEstado: number, forzar: boolean = false) {
    if (!idGrupo) {
      this.mostrarAlerta('No se identificó el ID de grupo para este comprobante.', undefined, 'error');
      return;
    }

    if (nuevoEstado === 2 && !this.esTipoNotaCredito()) {
      const sinMotivo = this.obtenerPrestacionesConDebitoSinMotivo(false);
      if (sinMotivo.length > 0) {
        this.mostrarAlerta(
          `No se puede finalizar el trámite porque hay ${sinMotivo.length} prestación(es) con débito cargado pero sin Motivo de Débito. Hacé clic en el indicador "Sin Motivo" para filtrarlas y completarles el motivo antes de finalizar.`,
          undefined,
          'error'
        );
        return;
      }
    }

    this.auditoriaService.cambiarEstadoGrupo(idGrupo, nuevoEstado, forzar).subscribe({
      next: (res) => {
        if (res.requiereConfirmacion) {
          this.modalMensaje = res.mensajeAlerta || 'Los débitos no aceptados no coinciden con los importes refacturados. ¿Desea forzar el cierre del trámite de todas formas?';
          this.modalAceptarCb = () => {
            this.cerrarModal();
            this.cambiarEstadoGrupo(idGrupo, nuevoEstado, true);
          };
          this.modalCancelarCb = () => this.cerrarModal();
          this.modalVisible = true;
          this.cdr.detectChanges();
        } else if (res.exito) {
          const accion = nuevoEstado === 2 ? 'finalizado' : 'reabierto';
          this.mostrarAlerta(`El trámite fue ${accion} exitosamente.`, undefined, 'exito');
          if (this.filaFacturaRaiz) {
            this.filaFacturaRaiz.idEstado = nuevoEstado;
          }
          this.configurarColumnas();
          const rawVal = this.busquedaForm.getRawValue();
          this.cargarHistorialComprobantes(rawVal.tipo || 'FC', rawVal.letra || '', rawVal.puntoVenta || '', rawVal.numero || '');
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        const errorMsg = err?.error?.mensaje || err?.message || 'Ocurrió un error al cambiar el estado del trámite.';
        this.mostrarAlerta(errorMsg, undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  guardarNuevaNotaBD() {
    if (this.idEstadoActual === 2) {
      this.mostrarAlerta('El trámite se encuentra finalizado. Debe reabrir el trámite para poder generar o agregar prestaciones a un comprobante.', undefined, 'peligro');
      return;
    }

    const prestacionesIncompletas = this.obtenerPrestacionesConDebitoAceptadoIncompleto();
    if (prestacionesIncompletas.length > 0) {
      this.mostrarAlerta(
        `No se puede generar la Nota de ${this.tipoNuevaNota === 'NC' ? 'Crédito' : 'Débito'} porque hay ${prestacionesIncompletas.length} prestación(es) cuyo campo 'Débito Aceptado' está incompleto. Por favor, definí si el débito es 'SI' o 'NO' antes de continuar.`,
        undefined,
        'error'
      );
      return;
    }

    if (this.nuevaNotaForm.invalid) {
      this.auditoriaService.registrarMetricaUsabilidad({
        usuario: this.authService.obtenerUsuario(),
        documentoReferencia: 'MODAL_NUEVA_NOTA',
        evento: `INTENTO_CREAR_NOTA_FORMULARIO_INVALIDO`,
        fechaHora: new Date().toISOString(),
        cantidadRegistrosPendientes: 0
      }).subscribe({ error: () => { } });

      this.mostrarAlerta('Por favor, complete todos los campos correctamente.', undefined, 'error');
      return;
    }

    if (this.esTipoFactura() && this.tipoNuevaNota === 'NC') {
      const modificadosConNcPrevia = this.prestaciones.filter(p => p.ncNumero && this.modificadosSinGuardar.has(p.id!));
      if (modificadosConNcPrevia.length > 0) {
        this.guardarParcialmente(true);
      }
    }

    const tipoNdSeleccionado = this.nuevaNotaForm.get('tipoNd')?.value;
    let registrosParaGuardar: Prestacion[] = [];

    if (this.tipoNuevaNota === 'NC') {
      const tipoNc = this.nuevaNotaForm.get('tipoNc')?.value;
      const subtipoIva = this.nuevaNotaForm.get('subtipoIva')?.value;

      if (!(tipoNc === 'Por ajuste de IVA' && subtipoIva === 'No prestacional')) {
        const sinMotivo = this.obtenerPrestacionesConDebitoSinMotivo(true);
        if (sinMotivo.length > 0) {
          this.mostrarAlerta(
            `No se puede generar la Nota de Crédito porque hay ${sinMotivo.length} prestación(es) con débito cargado pero sin Motivo de Débito. Completá el motivo en todas ellas antes de continuar.`,
            undefined,
            'error'
          );
          return;
        }
      }

      if (tipoNc === 'Por ajuste de IVA') {
        if (subtipoIva === 'No prestacional') {
          registrosParaGuardar = [];
        } else {
          // Prestacional
          registrosParaGuardar = this.prestaciones.filter(p => {
            if (this.esTipoFactura() && p.ncNumero) {
              return false;
            }
            return p.motivoDebito && p.motivoDebito.trim().toLowerCase() === 'iva mal facturado';
          });

          if (registrosParaGuardar.length === 0) {
            this.mostrarAlerta('No hay prestaciones con Motivo de Débito "Iva mal facturado" para generar una NC por Ajuste de IVA Prestacional.', undefined, 'error');
            return;
          }
        }
      } else if (tipoNc === 'Prestacional y Ajuste de IVA') {
        registrosParaGuardar = this.prestaciones.filter(p => {
          if (this.esTipoFactura() && p.ncNumero) {
            return false;
          }
          return p.motivoDebito && p.motivoDebito.trim() !== '';
        });

        if (registrosParaGuardar.length === 0) {
          this.mostrarAlerta('No hay prestaciones pendientes (sin NC previa) con Motivo de Débito cargado para generar una nueva NC.', undefined, 'error');
          return;
        }

        const netoNc = Number(this.nuevaNotaForm.get('netoNc')?.value) || 0;
        const porcIva = this.nuevaNotaForm.get('porcIva')?.value;
        if (netoNc <= 0 || porcIva === null || porcIva === undefined || String(porcIva) === '') {
          this.mostrarAlerta('Debe ingresar un Monto Neto y Porcentaje de IVA válidos para el Ajuste de IVA.', undefined, 'error');
          return;
        }
      } else {
        // Refactura
        registrosParaGuardar = this.prestaciones.filter(p => {
          if (this.esTipoFactura() && p.ncNumero) {
            return false;
          }
          return p.motivoDebito && p.motivoDebito.trim() !== '';
        });

        if (registrosParaGuardar.length === 0) {
          this.mostrarAlerta('No hay prestaciones pendientes (sin NC previa) con Motivo de Débito cargado para generar una nueva NC.', undefined, 'error');
          return;
        }
      }
    } else if (tipoNdSeleccionado === 'Por ajuste de IVA') {
      registrosParaGuardar = [];
    } else {
      registrosParaGuardar = this.prestaciones.filter(p => p.debitoAceptado === 'NO' || this.tieneDatosRefactura(p));

      if (registrosParaGuardar.length === 0) {
        this.mostrarAlerta('No hay prestaciones con Débito Aceptado en "NO" o con datos de refactura cargados para generar una ND por Refactura.', undefined, 'error');
        return;
      }
    }

    const datosNotaForm: any = { ...this.nuevaNotaForm.getRawValue() };
    datosNotaForm.letra = datosNotaForm.letra ? datosNotaForm.letra.toUpperCase() : '';
    if (this.tipoNuevaNota === 'NC' && datosNotaForm.tipoNc === 'Por ajuste de IVA') {
      if (datosNotaForm.subtipoIva === 'No prestacional') {
        datosNotaForm.neto = datosNotaForm.netoNc;
        datosNotaForm.iva = datosNotaForm.ivaNc;
        datosNotaForm.porcIva = datosNotaForm.porcIva;
      } else {
        datosNotaForm.neto = this.montoNetoPrestacional;
        datosNotaForm.iva = this.montoIvaCalculado;
        datosNotaForm.porcIva = datosNotaForm.porcIva;
      }
    } else if (this.tipoNuevaNota === 'NC' && datosNotaForm.tipoNc === 'Prestacional y Ajuste de IVA') {
      datosNotaForm.neto = datosNotaForm.netoNc;
      datosNotaForm.iva = datosNotaForm.ivaNc;
      datosNotaForm.porcIva = datosNotaForm.porcIva;
    } else if (tipoNdSeleccionado === 'Por ajuste de IVA') {
      datosNotaForm.importeRefactura = datosNotaForm.importeNd;
    }

    datosNotaForm.idCabeceraSeleccionada = this.cabeceraSeleccionadaId;
    datosNotaForm.creadoManualmente = this.modoIngresoManual || !this.cabeceraSeleccionadaId;

    // 4. Armamos el Payload "Todo en Uno"
    const payload: any = {
      // Datos del documento que está cargado en la grilla (Original)
      origen: this.tipoBusquedaRealizada,
      letraOriginal: this.busquedaForm.value.letra?.toUpperCase(),
      ptovtaOriginal: this.busquedaForm.value.puntoVenta,
      numeroOriginal: this.busquedaForm.value.numero,

      // Datos de la nueva nota y registros
      datosNota: datosNotaForm,
      registros: registrosParaGuardar,
      usuario: this.authService.obtenerUsuario()
    };
    if (this.tipoNuevaNota === 'NC') {
      const huellaPayload = this.construirHuellaArchivoPayload();
      if (huellaPayload) {
        payload.huellaArchivo = huellaPayload;
      }
    }

    this.cargando = true;
    this.cdr.detectChanges();

    const request$ = this.tipoNuevaNota === 'NC'
      ? this.auditoriaService.guardarNuevaNotaCredito(payload)
      : this.auditoriaService.guardarNuevaNotaDebito(payload);

    request$.subscribe({
      next: (resp: any) => {
        if (resp?.idsMapeados) {
          this.actualizarIdsMapeados(resp.idsMapeados);
        }
        if (this.tipoNuevaNota === 'NC') {
          this.huellaConciliacionActiva = null;
        }
        this.modificadosSinGuardar.clear(); // <-- Limpiamos PRIMERO la lista de pendientes sin guardar
        this.cargando = false;

        // Construimos el objeto del documento recién creado
        const nuevaEntrada: DocumentoAsociado = {
          tipo: datosNotaForm.tipo ?? '',
          letra: datosNotaForm.letra ?? '',
          ptovta: Number(datosNotaForm.puntoVenta) || 0,
          numero: Number(datosNotaForm.numero) || 0,
          fecha: datosNotaForm.fecha ?? '',
          tipoNd: datosNotaForm.tipoNd || undefined
        };

        if (this.tipoNuevaNota === 'NC') {
          // Actualizamos en memoria local del frontend solo los registros que NO pertenecían a una NC previa
          registrosParaGuardar.forEach(p => {
            if (!p.ncNumero) {
              p.ncNumero = Number(datosNotaForm.numero) || 0;
              p.ncTipo = datosNotaForm.tipo ?? '';
              p.ncLetra = datosNotaForm.letra ?? '';
              p.ncPtoVenta = Number(datosNotaForm.puntoVenta) || 0;
              p.ncFecha = datosNotaForm.fecha ?? '';
            }
          });

          // Regla 1: agregamos al historial sin reemplazar (puede haber varias NC)
          this.documentosCreadosInfo = [...this.documentosCreadosInfo, nuevaEntrada];
          // Para FC el botón nunca se bloquea; para ND sí (relación 1:1)
          if (this.esTipoNotaDebito()) {
            this.notaDeCreditoYaCreada = true;
            this.documentoCreadoInfo = nuevaEntrada;
          }
        } else if (this.tipoNuevaNota === 'ND') {
          // Guardamos la ND creada en la lista interna para validar los radiobuttons
          this.ndsCreadasDesdeNc = [...this.ndsCreadasDesdeNc, nuevaEntrada];
        }

        this.aplicarFiltros();

        if (this.tipoNuevaNota === 'NC' && datosNotaForm.tipoNc === 'Por ajuste de IVA') {
          this.datosNcCreada = datosNotaForm;
          this.ncGuardadaExitosamente = true;
          this.nuevaNotaForm.disable();
          this.cdr.detectChanges();
          return;
        }

        this.cerrarModalNuevaNota();
        this.mostrarAlerta(`¡Nota de ${this.tipoNuevaNota === 'NC' ? 'Crédito' : 'Débito'} generada y guardada con éxito!`, undefined, 'exito');
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.cargando = false;

        if (err.status === 0) {
          // Guardamos en la caja negra
          this.guardarMetricaEnLocal({
            usuario: this.authService.obtenerUsuario(),
            documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
            evento: `ERROR_CONEXION_0_AL_CREAR_NOTA_${this.tipoNuevaNota}`,
            fechaHora: new Date().toISOString(),
            cantidadRegistrosPendientes: registrosParaGuardar.length
          });

          this.mostrarAlerta('No hay conexión con el servidor. Verifique que la computadora central esté encendida y conectada a la red.', undefined, 'error');
          this.cdr.detectChanges();
          return;
        }

        // Métrica específica para fallos al generar notas
        this.auditoriaService.registrarMetricaUsabilidad({
          usuario: this.authService.obtenerUsuario(),
          documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
          evento: `ERROR_HTTP_${err.status}_AL_CREAR_NOTA_${this.tipoNuevaNota}`,
          cantidadRegistrosPendientes: registrosParaGuardar.length,
          fechaHora: new Date().toISOString(),
        }).subscribe({ error: () => { } });

        const mensajeServer = err.error?.message || err.error?.mensaje || `Error al procesar la Nota de ${this.tipoNuevaNota === 'NC' ? 'Crédito' : 'Débito'}.`;
        this.mostrarAlerta(mensajeServer, undefined, 'error');
        this.cdr.detectChanges();
      }
    });
  }

  // 1. Guardamos la API de la grilla para poder darle órdenes directas
  private gridApi!: GridApi;

  onGridReady(params: GridReadyEvent) {
    this.gridApi = params.api;
  }

  // 2. Evento: Cuando el usuario arrastra el mouse por los checkboxes
  onSelectionChanged(event: SelectionChangedEvent) {
    this.registrosSeleccionados = event.api.getSelectedRows();
    this.cdr.detectChanges(); // Habilita los botones de acciones masivas
  }

  private guardarMetricaEnLocal(payload: any) {
    // 1. Le estampamos la fecha y hora EXACTA del momento del error (en formato ISO 8601)
    payload.fechaHora = new Date().toISOString();

    // 2. Leemos la "caja negra" del navegador
    const pendientesStr = localStorage.getItem('telemetria_pendientes');
    const pendientes: any[] = pendientesStr ? JSON.parse(pendientesStr) : [];

    // 3. Agregamos el nuevo error y volvemos a cerrar la caja
    pendientes.push(payload);
    localStorage.setItem('telemetria_pendientes', JSON.stringify(pendientes));
  }

  // 3. Evento: Cuando el usuario edita una celda (selects o inputs numéricos)
  onCellValueChanged(event: CellValueChangedEvent) {
    const p = event.data as Prestacion;
    const colId = event.colDef.field;
    const nuevo = event.newValue;
    const previo = event.oldValue;

    if (nuevo === previo) return;

    // --- LÓGICA PARA EL CAMBIO DE "DÉBITO ACEPTADO" ---
    if (colId === 'debitoAceptado') {
      if (nuevo === 'NO') {
        const tieneImportePrevio = p.importeDebitado != null && p.importeDebitado !== undefined;

        if (tieneImportePrevio) {
          const importeFormateado = p.importeDebitado?.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? p.importeDebitado;

          this.modalMensaje = `Este registro ya tiene un importe debitado ingresado ($${importeFormateado}).\n\n¿Desea REEMPLAZAR los importes existentes al marcar el débito como 'NO'?\n\n(Si selecciona Cancelar, se aplicará el cambio conservando los importes ya ingresados)`;

          this.modalAceptarCb = () => {
            p.importeDebitado = undefined;
            if (p.motivoRefactura && p.motivoRefactura.trim() !== '' && p.motivoRefactura.trim() !== 'No aplica' && p.importeRefactura == null) {
              p.importeRefactura = p.total;
            }
            this.calcularTotales();
            this.registrarCambio(p);
            event.api.refreshCells({ rowNodes: [event.node], force: true });
            this.cerrarModal();
          };

          this.modalCancelarCb = () => {
            if (p.motivoRefactura && p.motivoRefactura.trim() !== '' && p.motivoRefactura.trim() !== 'No aplica' && p.importeRefactura == null) {
              p.importeRefactura = p.total;
            }
            this.calcularTotales();
            this.registrarCambio(p);
            event.api.refreshCells({ rowNodes: [event.node], force: true });
            this.cerrarModal();
          };

          this.modalVisible = true;
          this.cdr.detectChanges();
          return;
        } else {
          p.importeDebitado = undefined;
          if (p.motivoRefactura && p.motivoRefactura.trim() !== '' && p.motivoRefactura.trim() !== 'No aplica' && p.importeRefactura == null) {
            p.importeRefactura = p.total;
          }
        }
      } else if (nuevo !== 'SI') {
        // Si cambió a "Borrar" / '', limpiamos los comentarios
        p.comentarios = '';
      }

      this.calcularTotales();
      this.registrarCambio(p);
      // Refrescamos la fila completa para que la celda de Comentarios y Refactura se sincronicen instantáneamente
      event.api.refreshCells({ rowNodes: [event.node], force: true });
      return;
    }

    if (colId === 'motivoDebito') {
      const tieneMotivoPrevio = previo && previo !== '' && previo !== nuevo;

      const verificarImporteYSobreescribir = () => {
        const esMotivoConImporte = nuevo && nuevo !== 'Borrar' && nuevo !== 'No aplica';
        const nuevoImporte = esMotivoConImporte
          ? (nuevo.trim().toLowerCase() === 'iva mal facturado' ? this.obtenerMontoIva(p) : p.total)
          : undefined;

        const tieneImportePrevio = esMotivoConImporte && p.importeDebitado != null && p.importeDebitado !== undefined && p.importeDebitado !== nuevoImporte;

        if (tieneImportePrevio) {
          const importeFormateado = p.importeDebitado?.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? p.importeDebitado;
          const nuevoImporteFormateado = nuevoImporte?.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? nuevoImporte;

          this.modalMensaje = `Este registro ya tiene un importe debitado ingresado ($${importeFormateado}).\n\n¿Desea REEMPLAZAR el importe existente por el nuevo valor ($${nuevoImporteFormateado})?\n\n(Si selecciona Cancelar, se mantendrá el importe ya ingresado)`;

          this.modalAceptarCb = () => {
            this.ejecutarIndividualDebito(p, nuevo, true);
            event.api.refreshCells({ rowNodes: [event.node] });
            this.cerrarModal();
          };

          this.modalCancelarCb = () => {
            this.ejecutarIndividualDebito(p, nuevo, false);
            event.api.refreshCells({ rowNodes: [event.node] });
            this.cerrarModal();
          };

          this.modalVisible = true;
          this.cdr.detectChanges();
        } else {
          this.ejecutarIndividualDebito(p, nuevo, true);
          event.api.refreshCells({ rowNodes: [event.node] });
        }
      };

      if (tieneMotivoPrevio) {
        this.modalMensaje = `Este registro ya tenía un motivo de débito ("${previo}").\n¿Desea reemplazarlo?`;

        this.modalAceptarCb = () => {
          // Disparamos métrica: Sobreescritura individual confirmada (Débito)
          this.auditoriaService.registrarMetricaUsabilidad({
            usuario: this.authService.obtenerUsuario(),
            documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
            evento: 'SOBREESCRIBIR_CELDA_CONFIRMADO_DEBITO',
            fechaHora: new Date().toISOString(),
            cantidadRegistrosPendientes: 1
          }).subscribe({ error: () => { } });

          this.cerrarModal();
          verificarImporteYSobreescribir();
        };

        this.modalCancelarCb = () => {
          p.motivoDebito = previo; // Revertimos en el objeto
          event.node.setDataValue('motivoDebito', previo); // Revertimos visualmente en la grilla
          this.cerrarModal();
        };

        this.modalVisible = true;
        this.cdr.detectChanges();
      } else {
        verificarImporteYSobreescribir();
      }
    }
    else if (colId === 'motivoRefactura') {
      if (previo && previo !== '' && previo !== nuevo) {
        this.modalMensaje = `Este registro ya tenía un motivo de refactura ("${previo}").\n¿Desea reemplazarlo?`;

        this.modalAceptarCb = () => {
          // Disparamos métrica: Sobreescritura individual confirmada (Refactura)
          this.auditoriaService.registrarMetricaUsabilidad({
            usuario: this.authService.obtenerUsuario(),
            documentoReferencia: `${this.tipoBusquedaRealizada}-${this.busquedaForm.value.letra}-${this.busquedaForm.value.puntoVenta}-${this.busquedaForm.value.numero}`,
            evento: 'SOBREESCRIBIR_CELDA_CONFIRMADO_REFACTURA',
            fechaHora: new Date().toISOString(),
            cantidadRegistrosPendientes: 1
          }).subscribe({ error: () => { } });

          this.ejecutarIndividualRefactura(p, nuevo);
          event.api.refreshCells({ rowNodes: [event.node] });
          this.cerrarModal();
        };

        this.modalCancelarCb = () => {
          p.motivoRefactura = previo;
          event.node.setDataValue('motivoRefactura', previo);
          this.cerrarModal();
        };

        this.modalVisible = true;
        this.cdr.detectChanges();
      } else {
        this.ejecutarIndividualRefactura(p, nuevo);
        event.api.refreshCells({ rowNodes: [event.node] });
      }
    }
    else {
      // Si tocó importes manuales, aceptado, días facturados o englobante:
      if (colId === 'importeDebitado' || colId === 'importeRefactura') {

        let valorIngresado = nuevo;

        // Si el usuario metió una coma, la cambiamos por un punto silenciosamente
        if (typeof valorIngresado === 'string') {
          valorIngresado = valorIngresado.replace(',', '.');
        }

        // Convertimos el texto ya limpio a número decimal
        const numeroParseado = parseFloat(valorIngresado);

        // Si es un número válido lo guardamos, si lo dejó en blanco o escribió letras lo dejamos vacío
        p[colId] = isNaN(numeroParseado) ? undefined : numeroParseado;
      }
      this.calcularTotales();
    }
    this.registrarCambio(p);
  }

  private construirHuellaArchivoPayload(): HuellaArchivoPayload | null {
    const h = this.huellaConciliacionActiva;
    if (!h || (!h.sha256Archivo && !h.sha256Contenido) || h.idsPrestaciones.size === 0) {
      return null;
    }
    return {
      sha256Archivo: h.sha256Archivo,
      sha256Contenido: h.sha256Contenido,
      nombreArchivo: h.nombreArchivo,
      totalDebitado: this.redondear2(h.totalDebitado),
      cantidadItems: h.cantidadItems,
      idsPrestaciones: Array.from(h.idsPrestaciones)
    };
  }

  private actualizarIdsHuellaConMapeo(idsMapeados: Record<string, number>): void {
    const h = this.huellaConciliacionActiva;
    if (!h || !idsMapeados) return;
    Object.entries(idsMapeados).forEach(([provStr, realId]) => {
      const provId = Number(provStr);
      if (h.idsPrestaciones.delete(provId) && realId != null && Number(realId) > 0) {
        h.idsPrestaciones.add(Number(realId));
      }
    });
  }
}
