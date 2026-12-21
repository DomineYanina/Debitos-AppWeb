import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import {
  EstadoSincronizacion,
  PrevisualizacionSincronizacion,
  ResumenSincronizacion,
  ComprobanteCandidato,
  ComprobanteSinAsociar,
  EstadoSincronizacionPrestaciones,
  PrevisualizacionPrestaciones,
  PrestacionCandidata,
  ResumenSincronizacionPrestaciones,
  ResumenRefrescoPrestaciones,
  ModificacionDetalle,
  EstadoEquivalenciasCodigo
} from '../../core/models/admin.model';
import { AuthService } from '../../core/services/auth';
import { ExcelExportService } from '../../core/services/excel-export';
import { HistorialModificacionesModalComponent } from './historial-modificaciones-modal.component';
import { EquivalenciasCodigosModalComponent } from './equivalencias-codigos-modal.component';
import { ExtraerDebitosModalComponent } from './extraer-debitos-modal.component';

// Sincronización de Prestaciones amb_liquidado
@Component({
  selector: 'app-admin-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, HistorialModificacionesModalComponent, EquivalenciasCodigosModalComponent, ExtraerDebitosModalComponent],
  templateUrl: './admin-home.component.html',
  styleUrl: './admin-home.component.css'
})
export class AdminHomeComponent implements OnInit {
  private adminService = inject(AdminService);
  private authService = inject(AuthService);
  private excelExportService = inject(ExcelExportService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  usuarioLogueado: string = '';
  anioActual: number = new Date().getFullYear();
  anioSeleccionado: number = new Date().getFullYear();
  aniosDisponibles: number[] = [];

  estado: EstadoSincronizacion | null = null;
  cargandoEstado: boolean = false;
  sincronizando: boolean = false;
  exportandoSinAsociar: boolean = false;
  mensajeExitoExportacion: string = '';
  errorCarga: string = '';

  // Modal de Previsualización
  mostrarModalPrevisualizacion: boolean = false;
  cargandoPrevisualizacion: boolean = false;
  datosPrevisualizacion: PrevisualizacionSincronizacion | null = null;
  filtroTextoPrev: string = '';
  filtroTipoPrev: string = 'TODOS';

  // Modal de resultado
  mostrarModalResultado: boolean = false;
  resumenResultado: ResumenSincronizacion | null = null;

  // Estado Prestaciones (amb_liquidado)
  estadoPrestaciones: EstadoSincronizacionPrestaciones | null = null;
  cargandoEstadoPrestaciones: boolean = false;
  sincronizandoPrestaciones: boolean = false;
  reconciliandoPrestaciones: boolean = false;
  refrescandoCambiosPrestaciones: boolean = false;
  refrescandoInternadosCero: boolean = false;

  // Equivalencias de Códigos de Prestaciones (Opción B)
  estadoEquivalencias: EstadoEquivalenciasCodigo | null = null;
  cargandoEquivalencias: boolean = false;
  sincronizandoEquivalencias: boolean = false;
  mostrarModalEquivalencias: boolean = false;

  // Modal de Extracción de Débitos Trabajados a Excel
  mostrarModalExtraerDebitos: boolean = false;

  // Modal de Historial de Modificaciones
  mostrarModalHistorialModificaciones: boolean = false;
  idModificacionInicialHistorial: number | null = null;
  resumenRefrescoAnual: ResumenRefrescoPrestaciones | null = null;

  // Modal unificado de Simulación y Confirmación de Cambios desde Gestión
  mostrarModalRefrescoCambios: boolean = false;
  alcanceRefrescoModo: 'ANIO' | 'MES' = 'ANIO';
  mesRefrescoSeleccionado: number = new Date().getMonth() + 1;
  readonly mesesOpciones = [
    { valor: 1, nombre: 'Enero' },
    { valor: 2, nombre: 'Febrero' },
    { valor: 3, nombre: 'Marzo' },
    { valor: 4, nombre: 'Abril' },
    { valor: 5, nombre: 'Mayo' },
    { valor: 6, nombre: 'Junio' },
    { valor: 7, nombre: 'Julio' },
    { valor: 8, nombre: 'Agosto' },
    { valor: 9, nombre: 'Septiembre' },
    { valor: 10, nombre: 'Octubre' },
    { valor: 11, nombre: 'Noviembre' },
    { valor: 12, nombre: 'Diciembre' }
  ];
  simulandoRefrescoCambios: boolean = false;
  aplicandoRefrescoCambios: boolean = false;
  errorRefrescoCambios: string = '';
  datosSimulacionRefresco: ResumenRefrescoPrestaciones | null = null;
  filtroEstadoRefresco: string = 'TODOS';
  filtroPrestacionRefresco: string = '';
  filtroPacienteRefresco: string = '';
  camposDetectadosRefresco: { tipo: string; label: string; count: number }[] = [];
  camposSeleccionadosRefresco: Set<string> = new Set<string>();
  ordenColumnaRefresco: string = '';
  ordenDireccionRefresco: 'asc' | 'desc' = 'asc';
  exportandoRefrescoExcel: boolean = false;

  // Modal de Previsualización Prestaciones
  mostrarModalPrevPrestaciones: boolean = false;
  cargandoPrevPrestaciones: boolean = false;
  datosPrevPrestaciones: PrevisualizacionPrestaciones | null = null;
  filtroTipoPrevPrestaciones: string = 'TODOS';
  soloReimputacionesPrev: boolean = false;
  filtroTextoPrevPrestaciones: string = '';

  // Modal de resultado Prestaciones
  mostrarModalResultadoPrestaciones: boolean = false;
  resumenResultadoPrestaciones: ResumenSincronizacionPrestaciones | null = null;

  ngOnInit(): void {
    this.usuarioLogueado = this.authService.obtenerUsuario() || 'Administrador';
    this.generarAniosDisponibles();
    this.cargarEstado();
    this.cargarEstadoPrestaciones();
    this.cargarEstadoEquivalencias();
  }

  generarAniosDisponibles(): void {
    const anioBase = new Date().getFullYear();
    this.aniosDisponibles = [];
    for (let y = anioBase; y >= anioBase - 4; y--) {
      this.aniosDisponibles.push(y);
    }
  }

  cargarEstado(): void {
    this.cargandoEstado = true;
    this.errorCarga = '';
    this.cdr.markForCheck();

    this.adminService.obtenerEstado(this.anioSeleccionado).subscribe({
      next: (resp) => {
        this.estado = resp;
        this.cargandoEstado = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargandoEstado = false;
        this.errorCarga = 'No se pudo obtener el estado del servidor. Verifique que el servicio esté activo.';
        this.cdr.markForCheck();
      }
    });
  }

  onCambioAnio(): void {
    this.cargarEstado();
    this.cargarEstadoPrestaciones();
  }

  abrirPrevisualizacion(): void {
    this.cargandoPrevisualizacion = true;
    this.filtroTextoPrev = '';
    this.filtroTipoPrev = 'TODOS';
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
        this.errorCarga = 'No se pudo cargar la previsualización de comprobantes.';
        this.cdr.markForCheck();
      }
    });
  }

  cerrarModalPrevisualizacion(): void {
    this.mostrarModalPrevisualizacion = false;
    this.datosPrevisualizacion = null;
    this.cdr.markForCheck();
  }

  exportandoComprobantes: boolean = false;

  exportarComprobantesExcel(): void {
    if (this.exportandoComprobantes) return;
    this.exportandoComprobantes = true;
    this.cdr.markForCheck();

    this.adminService.obtenerCandidatosAExportar(this.anioSeleccionado, this.filtroTipoPrev).subscribe({
      next: (lista) => {
        if (!lista || lista.length === 0) {
          this.exportandoComprobantes = false;
          this.cdr.markForCheck();
          return;
        }

        const fechaStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const tipoStr = this.filtroTipoPrev || 'TODOS';
        const filename = `Comprobantes_A_Importar_${tipoStr}_${this.anioSeleccionado}_${fechaStr}.xlsx`;

        this.excelExportService.exportarComprobantesCandidatos(lista, this.anioSeleccionado, filename)
          .then(() => {
            this.exportandoComprobantes = false;
            this.cdr.markForCheck();
          })
          .catch((err) => {
            console.error('Error al generar Excel de comprobantes:', err);
            this.exportandoComprobantes = false;
            this.cdr.markForCheck();
          });
      },
      error: (err) => {
        console.error('Error al obtener comprobantes candidatos para Excel:', err);
        this.exportandoComprobantes = false;
        this.cdr.markForCheck();
      }
    });
  }

  confirmarDesdePrevisualizacion(): void {
    this.cerrarModalPrevisualizacion();
    this.ejecutarSincronizacion();
  }

  seleccionarTipo(tipo: string): void {
    if (this.filtroTipoPrev === tipo) return;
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

  get comprobantesFiltrados(): ComprobanteCandidato[] {
    if (!this.datosPrevisualizacion?.comprobantes) return [];

    let lista = this.datosPrevisualizacion.comprobantes;

    if (this.filtroTipoPrev !== 'TODOS') {
      lista = lista.filter(c => (c.tipo || '').toUpperCase() === this.filtroTipoPrev.toUpperCase());
    }

    if (this.filtroTextoPrev.trim()) {
      const q = this.filtroTextoPrev.trim().toLowerCase();
      lista = lista.filter(c =>
        (c.comprobante && c.comprobante.toLowerCase().includes(q)) ||
        (c.cobertura && c.cobertura.toLowerCase().includes(q)) ||
        (c.codigoCobertura && c.codigoCobertura.toLowerCase().includes(q)) ||
        (c.comprobanteAsociado && c.comprobanteAsociado.toLowerCase().includes(q))
      );
    }

    return lista;
  }

  get tiposDisponiblesPrev(): string[] {
    if (!this.datosPrevisualizacion?.desglosePorTipo) return [];
    return Object.keys(this.datosPrevisualizacion.desglosePorTipo);
  }

  ejecutarSincronizacion(): void {
    if (this.sincronizando) return;

    this.sincronizando = true;
    this.cdr.markForCheck();

    this.adminService.ejecutarSincronizacion(this.anioSeleccionado).subscribe({
      next: (resumen) => {
        this.sincronizando = false;
        this.resumenResultado = resumen;
        this.mostrarModalResultado = true;
        this.cargarEstado(); // refrescar contadores
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.sincronizando = false;
        this.resumenResultado = {
          exito: false,
          mensaje: err?.error?.message || 'Error al ejecutar la sincronización. Verifique la conexión con Gestión.',
          anioProcesado: this.anioSeleccionado,
          totalLeidosGestion: 0,
          nuevosInsertados: 0,
          existentesOmitidos: 0,
          asociadosActualizados: 0,
          duracionMs: 0,
          fechaHora: new Date().toISOString()
        };
        this.mostrarModalResultado = true;
        this.cdr.markForCheck();
      }
    });
  }

  cerrarModalResultado(): void {
    this.mostrarModalResultado = false;
    this.resumenResultado = null;
    this.cdr.markForCheck();
  }

  irAAuditoria(): void {
    this.router.navigate(['/auditoria']);
  }

  irADirectorio(): void {
    this.router.navigate(['/directorio']);
  }

  exportarSinAsociar(): void {
    if (this.exportandoSinAsociar) return;
    this.exportandoSinAsociar = true;
    this.mensajeExitoExportacion = '';
    this.cdr.markForCheck();

    this.adminService.obtenerComprobantesSinAsociar().subscribe({
      next: async (docs) => {
        if (!docs || docs.length === 0) {
          this.exportandoSinAsociar = false;
          this.cdr.markForCheck();
          return;
        }

        const fechaStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const filename = `Comprobantes_Sin_Asociar_${fechaStr}.xlsx`;
        await this.excelExportService.exportarComprobantesSinAsociar(docs, filename);

        this.exportandoSinAsociar = false;
        this.mensajeExitoExportacion = `Se descargó con éxito el archivo Excel con ${docs.length} comprobantes sin asociar.`;
        setTimeout(() => {
          this.mensajeExitoExportacion = '';
          this.cdr.markForCheck();
        }, 6000);
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error al exportar comprobantes sin asociar:', err);
        this.exportandoSinAsociar = false;
        this.errorCarga = 'Ocurrió un error al consultar los comprobantes para la exportación.';
        this.cdr.markForCheck();
      }
    });
  }

  // --- MÉTODOS DE SINCRONIZACIÓN DE PRESTACIONES (amb_liquidado) ---

  cargarEstadoPrestaciones(): void {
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

  abrirPrevisualizacionPrestaciones(): void {
    this.cargandoPrevPrestaciones = true;
    this.filtroTextoPrevPrestaciones = '';
    this.filtroTipoPrevPrestaciones = 'TODOS';
    this.soloReimputacionesPrev = false;
    this.mostrarModalPrevPrestaciones = true;
    this.cdr.markForCheck();

    this.adminService.previsualizarPrestaciones(this.anioSeleccionado, 300, 'TODOS', false).subscribe({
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

  seleccionarTipoPrestacion(tipo: string): void {
    const esResetTodos = tipo === 'TODOS' && this.soloReimputacionesPrev;
    if (this.filtroTipoPrevPrestaciones === tipo && !esResetTodos) return;
    this.filtroTipoPrevPrestaciones = tipo;
    if (tipo === 'TODOS') {
      this.soloReimputacionesPrev = false;
    }
    this.cargarMuestraPrestaciones();
  }

  toggleFiltroReimputaciones(): void {
    this.soloReimputacionesPrev = !this.soloReimputacionesPrev;
    this.cargarMuestraPrestaciones();
  }

  private cargarMuestraPrestaciones(): void {
    this.cargandoPrevPrestaciones = true;
    this.cdr.markForCheck();

    this.adminService.previsualizarPrestaciones(
      this.anioSeleccionado,
      300,
      this.filtroTipoPrevPrestaciones,
      this.soloReimputacionesPrev
    ).subscribe({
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

  cerrarModalPrevPrestaciones(): void {
    this.mostrarModalPrevPrestaciones = false;
    this.datosPrevPrestaciones = null;
    this.cdr.markForCheck();
  }

  confirmarDesdePrevisualizacionPrestaciones(): void {
    this.cerrarModalPrevPrestaciones();
    this.ejecutarSincronizacionPrestaciones();
  }

  ejecutarSincronizacionPrestaciones(): void {
    if (this.sincronizandoPrestaciones) return;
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
          mensaje: err?.error?.message || 'Error al ejecutar sincronización de prestaciones.',
          anioProcesado: this.anioSeleccionado,
          totalLeidosGestion: 0,
          nuevasInsertadas: 0,
          existentesOmitidas: 0,
          vinculadasCabecera: 0,
          huerfanasSinCabecera: 0,
          huerfanasPreviasReconciliadas: 0,
          duracionMs: 0,
          fechaHora: new Date().toISOString()
        };
        this.mostrarModalResultadoPrestaciones = true;
        this.cdr.markForCheck();
      }
    });
  }

  reconciliarPrestaciones(): void {
    if (this.reconciliandoPrestaciones) return;
    this.reconciliandoPrestaciones = true;
    this.cdr.markForCheck();

    this.adminService.reconciliarPrestacionesCabecera(this.anioSeleccionado).subscribe({
      next: (resp) => {
        this.reconciliandoPrestaciones = false;
        this.mensajeExitoExportacion = resp?.mensaje || 'Reconciliación de prestaciones completada.';
        setTimeout(() => {
          this.mensajeExitoExportacion = '';
          this.cdr.markForCheck();
        }, 8000);
        this.cargarEstadoPrestaciones();
        this.cdr.markForCheck();
      },
      error: () => {
        this.reconciliandoPrestaciones = false;
        this.cdr.markForCheck();
      }
    });
  }

  cerrarModalResultadoPrestaciones(): void {
    this.mostrarModalResultadoPrestaciones = false;
    this.resumenResultadoPrestaciones = null;
    this.cdr.markForCheck();
  }

  abrirModalRefrescoCambios(): void {
    this.mostrarModalRefrescoCambios = true;
    this.errorRefrescoCambios = '';
    this.cdr.markForCheck();
  }

  cerrarModalRefrescoCambios(): void {
    if (this.simulandoRefrescoCambios || this.aplicandoRefrescoCambios) return;
    this.mostrarModalRefrescoCambios = false;
    this.errorRefrescoCambios = '';
    this.cdr.markForCheck();
  }

  simularRefrescoCambios(): void {
    if (this.simulandoRefrescoCambios || this.aplicandoRefrescoCambios) return;
    const mes = this.alcanceRefrescoModo === 'MES' ? this.mesRefrescoSeleccionado : null;
    this.simulandoRefrescoCambios = true;
    this.errorRefrescoCambios = '';
    this.datosSimulacionRefresco = null;
    this.cdr.markForCheck();

    this.adminService.refrescarCambiosPrestaciones(this.anioSeleccionado, true, mes).subscribe({
      next: (res) => {
        this.simulandoRefrescoCambios = false;
        this.datosSimulacionRefresco = res;
        if (!res?.exito) {
          this.errorRefrescoCambios = res?.mensaje || 'No se pudo completar la simulación contra Gestión.';
        }
        this.inicializarFiltrosSimulacion(res?.detalles || []);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.simulandoRefrescoCambios = false;
        this.errorRefrescoCambios = err?.error?.message || 'Error al consultar Gestión para simular cambios.';
        this.cdr.markForCheck();
      }
    });
  }

  confirmarRefrescoCambios(): void {
    if (this.aplicandoRefrescoCambios || this.simulandoRefrescoCambios) return;
    const mes = this.alcanceRefrescoModo === 'MES' ? this.mesRefrescoSeleccionado : null;
    this.aplicandoRefrescoCambios = true;
    this.refrescandoCambiosPrestaciones = true;
    this.errorRefrescoCambios = '';
    this.cdr.markForCheck();

    this.adminService.refrescarCambiosPrestaciones(this.anioSeleccionado, false, mes).subscribe({
      next: (res) => {
        this.aplicandoRefrescoCambios = false;
        this.refrescandoCambiosPrestaciones = false;
        this.resumenRefrescoAnual = res;
        if (!res?.exito) {
          this.errorRefrescoCambios = res?.mensaje || 'No se pudieron aplicar las actualizaciones desde Gestión.';
          this.cdr.markForCheck();
          return;
        }
        this.mostrarModalRefrescoCambios = false;
        this.datosSimulacionRefresco = null;
        this.mensajeExitoExportacion = res?.mensaje || 'Actualización de cambios completada.';
        setTimeout(() => {
          this.mensajeExitoExportacion = '';
          this.cdr.markForCheck();
        }, 10000);
        this.cargarEstadoPrestaciones();
        if (res?.idModificacion) {
          this.abrirHistorialModificaciones(res.idModificacion);
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.aplicandoRefrescoCambios = false;
        this.refrescandoCambiosPrestaciones = false;
        this.errorRefrescoCambios = err?.error?.message || 'Error al aplicar cambios desde Gestión.';
        this.cdr.markForCheck();
      }
    });
  }

  private inicializarFiltrosSimulacion(detalles: ModificacionDetalle[]): void {
    this.filtroEstadoRefresco = 'TODOS';
    this.filtroPrestacionRefresco = '';
    this.filtroPacienteRefresco = '';
    this.ordenColumnaRefresco = '';
    this.ordenDireccionRefresco = 'asc';

    const conteos = new Map<string, number>();
    for (const d of detalles) {
      const tipo = (d.tipoModificacion || '').toUpperCase();
      if (!tipo) continue;
      conteos.set(tipo, (conteos.get(tipo) || 0) + 1);
    }

    const ordenPreferido = [
      'COSEGURO', 'CODIGO', 'DESCRIPCION', 'CANTIDAD',
      'ESPECIALISTA', 'AYUDANTES', 'ANESTESISTA', 'GASTOS',
      'IVA', 'TOTAL_NETO', 'TOTAL'
    ];
    const tiposOrdenados = Array.from(conteos.keys()).sort((a, b) => {
      const ia = ordenPreferido.indexOf(a);
      const ib = ordenPreferido.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    this.camposDetectadosRefresco = tiposOrdenados.map(tipo => ({
      tipo,
      label: this.etiquetaCampoModificacion(tipo),
      count: conteos.get(tipo) || 0
    }));
    this.camposSeleccionadosRefresco = new Set<string>(tiposOrdenados);
  }

  etiquetaCampoModificacion(tipo: string): string {
    switch ((tipo || '').toUpperCase()) {
      case 'CODIGO': return 'Código';
      case 'DESCRIPCION': return 'Descripción';
      case 'CANTIDAD': return 'Cantidad';
      case 'COSEGURO': return 'Coseguro';
      case 'ESPECIALISTA': return 'Especialista';
      case 'AYUDANTES': return 'Ayudantes';
      case 'ANESTESISTA': return 'Anestesista';
      case 'GASTOS': return 'Gastos';
      case 'IVA': return 'IVA';
      case 'TOTAL_NETO': return 'Total Neto';
      case 'TOTAL': return 'Total';
      default: return tipo;
    }
  }

  toggleCampoRefresco(tipo: string): void {
    const t = (tipo || '').toUpperCase();
    if (this.camposSeleccionadosRefresco.has(t)) {
      this.camposSeleccionadosRefresco.delete(t);
    } else {
      this.camposSeleccionadosRefresco.add(t);
    }
    this.cdr.markForCheck();
  }

  seleccionarTodosCamposRefresco(todos: boolean): void {
    if (todos) {
      this.camposSeleccionadosRefresco = new Set(this.camposDetectadosRefresco.map(c => c.tipo));
    } else {
      this.camposSeleccionadosRefresco = new Set<string>();
    }
    this.cdr.markForCheck();
  }

  limpiarFiltrosRefresco(): void {
    this.filtroEstadoRefresco = 'TODOS';
    this.filtroPrestacionRefresco = '';
    this.filtroPacienteRefresco = '';
    this.camposSeleccionadosRefresco = new Set(this.camposDetectadosRefresco.map(c => c.tipo));
    this.cdr.markForCheck();
  }

  ordenarTablaRefresco(columna: string): void {
    if (this.ordenColumnaRefresco === columna) {
      this.ordenDireccionRefresco = this.ordenDireccionRefresco === 'asc' ? 'desc' : 'asc';
    } else {
      this.ordenColumnaRefresco = columna;
      this.ordenDireccionRefresco = 'asc';
    }
    this.cdr.markForCheck();
  }

  get detallesRefrescoFiltrados(): ModificacionDetalle[] {
    const listaBase = this.datosSimulacionRefresco?.detalles || [];
    if (listaBase.length === 0) return [];

    const qPrest = (this.filtroPrestacionRefresco || '').trim().toLowerCase();
    const qPac = (this.filtroPacienteRefresco || '').trim().toLowerCase();

    let filtrada = listaBase.filter(d => {
      const est = (d.estado || '').toUpperCase();
      if (this.filtroEstadoRefresco === 'SIN_NC_ND' && est !== 'ACTUALIZABLE' && est !== 'APLICADA') {
        return false;
      }
      if (this.filtroEstadoRefresco === 'CON_NC_ND' && est !== 'ACTUALIZABLE_CON_NC_ND' && est !== 'APLICADA_CON_NC_ND') {
        return false;
      }

      const campo = (d.tipoModificacion || '').toUpperCase();
      if (this.camposDetectadosRefresco.length > 0 && !this.camposSeleccionadosRefresco.has(campo)) {
        return false;
      }

      if (qPac) {
        const pac = (d.paciente || '').toLowerCase();
        if (!pac.includes(qPac)) return false;
      }

      if (qPrest) {
        const cod = (d.codigo || '').toLowerCase();
        const desc = (d.descripcion || '').toLowerCase();
        const idReg = String(d.idregistro ?? '');
        const prev = (d.valorPrevio || '').toLowerCase();
        const nuevo = (d.valorNuevo || '').toLowerCase();
        const matchPrest = cod.includes(qPrest) || desc.includes(qPrest) || idReg.includes(qPrest)
          || ((campo === 'CODIGO' || campo === 'DESCRIPCION') && (prev.includes(qPrest) || nuevo.includes(qPrest)));
        if (!matchPrest) return false;
      }

      return true;
    });

    if (this.ordenColumnaRefresco) {
      const col = this.ordenColumnaRefresco;
      const dir = this.ordenDireccionRefresco === 'asc' ? 1 : -1;
      filtrada = [...filtrada].sort((a, b) => this.compararDetallesRefresco(a, b, col) * dir);
    }

    return filtrada;
  }

  private compararDetallesRefresco(a: ModificacionDetalle, b: ModificacionDetalle, col: string): number {
    switch (col) {
      case 'idregistro':
        return (a.idregistro || 0) - (b.idregistro || 0);
      case 'valorPrevio':
      case 'valorNuevo': {
        const va = col === 'valorPrevio' ? (a.valorPrevio || '') : (a.valorNuevo || '');
        const vb = col === 'valorPrevio' ? (b.valorPrevio || '') : (b.valorNuevo || '');
        const na = Number(va);
        const nb = Number(vb);
        if (va !== '' && vb !== '' && !isNaN(na) && !isNaN(nb)) {
          return na - nb;
        }
        return va.localeCompare(vb, 'es-AR', { numeric: true });
      }
      case 'codigo': {
        const pa = `${a.codigo || ''} ${a.descripcion || ''}`.trim();
        const pb = `${b.codigo || ''} ${b.descripcion || ''}`.trim();
        return pa.localeCompare(pb, 'es-AR', { numeric: true });
      }
      default: {
        const va = String((a as unknown as Record<string, unknown>)[col] ?? '');
        const vb = String((b as unknown as Record<string, unknown>)[col] ?? '');
        return va.localeCompare(vb, 'es-AR', { numeric: true });
      }
    }
  }

  get conteoSinNcNdSimulacion(): number {
    if (!this.datosSimulacionRefresco) return 0;
    const total = this.datosSimulacionRefresco.prestacionesActualizadas || 0;
    const conNc = this.datosSimulacionRefresco.prestacionesConNcNdActualizadas || 0;
    return Math.max(0, total - conNc);
  }

  exportarSimulacionRefrescoExcel(): void {
    const lista = this.detallesRefrescoFiltrados;
    if (!lista.length || this.exportandoRefrescoExcel) return;
    this.exportandoRefrescoExcel = true;
    this.cdr.markForCheck();

    const fechaStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const periodo = this.alcanceRefrescoModo === 'MES'
      ? `${String(this.mesRefrescoSeleccionado).padStart(2, '0')}_${this.anioSeleccionado}`
      : `${this.anioSeleccionado}`;
    const titulo = `Simulación Cambios desde Gestión (${periodo.replace('_', '/')})`;
    const filename = `Simulacion_Cambios_Gestion_${periodo}_${fechaStr}.xlsx`;

    this.excelExportService.exportarDetalleModificaciones(lista, titulo, filename)
      .then(() => {
        this.exportandoRefrescoExcel = false;
        this.cdr.markForCheck();
      })
      .catch(() => {
        this.exportandoRefrescoExcel = false;
        this.cdr.markForCheck();
      });
  }

  abrirHistorialModificaciones(idModInicial: number | null = null): void {
    this.idModificacionInicialHistorial = idModInicial;
    this.mostrarModalHistorialModificaciones = true;
    this.cdr.markForCheck();
  }

  verModificacionDesdeResultado(idModificacion?: number): void {
    this.cerrarModalResultadoPrestaciones();
    this.abrirHistorialModificaciones(idModificacion ?? null);
  }

  cerrarHistorialModificaciones(): void {
    this.mostrarModalHistorialModificaciones = false;
    this.idModificacionInicialHistorial = null;
    this.cdr.markForCheck();
  }

  ejecutarRefrescoInternadosCero(): void {
    if (this.refrescandoInternadosCero) return;
    this.refrescandoInternadosCero = true;
    this.errorCarga = '';
    this.cdr.markForCheck();

    this.adminService.refrescarImportesInternadosCero(this.anioSeleccionado).subscribe({
      next: (res) => {
        this.refrescandoInternadosCero = false;
        this.mensajeExitoExportacion = res?.mensaje || 'Refresco de importes en $0 de Internados completado.';
        setTimeout(() => {
          this.mensajeExitoExportacion = '';
          this.cdr.markForCheck();
        }, 10000);
        this.cargarEstadoPrestaciones();
        if (res?.idModificacion) {
          this.abrirHistorialModificaciones(res.idModificacion);
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.refrescandoInternadosCero = false;
        this.errorCarga = err?.error?.message || 'Error al refrescar importes en $0 de Internados desde Gestión.';
        this.cdr.markForCheck();
      }
    });
  }

  // --- EQUIVALENCIAS DE CÓDIGOS DE PRESTACIONES (Opción B) ---

  cargarEstadoEquivalencias(): void {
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

  sincronizarEquivalenciasDesdeCard(): void {
    if (this.sincronizandoEquivalencias) return;
    this.sincronizandoEquivalencias = true;
    this.errorCarga = '';
    this.cdr.markForCheck();

    this.adminService.sincronizarEquivalenciasCodigos().subscribe({
      next: (res) => {
        this.sincronizandoEquivalencias = false;
        if (res.exito) {
          this.mensajeExitoExportacion = res.mensaje || `Equivalencias sincronizadas: ${res.totalSincronizadasGestion} de Gestión (${res.totalManualesPreservadas} manuales preservadas).`;
          setTimeout(() => {
            this.mensajeExitoExportacion = '';
            this.cdr.markForCheck();
          }, 10000);
          this.cargarEstadoEquivalencias();
        } else {
          this.errorCarga = res.mensaje || 'No se pudo sincronizar las equivalencias de códigos desde Gestión.';
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.sincronizandoEquivalencias = false;
        this.errorCarga = err?.error?.message || 'Error al sincronizar equivalencias de códigos desde Gestión.';
        this.cdr.markForCheck();
      }
    });
  }

  abrirModalEquivalencias(): void {
    this.mostrarModalEquivalencias = true;
    this.cdr.markForCheck();
  }

  cerrarModalEquivalencias(): void {
    this.mostrarModalEquivalencias = false;
    this.cdr.markForCheck();
  }

  abrirModalExtraerDebitos(): void {
    this.mostrarModalExtraerDebitos = true;
    this.cdr.markForCheck();
  }

  cerrarModalExtraerDebitos(): void {
    this.mostrarModalExtraerDebitos = false;
    this.cdr.markForCheck();
  }

  onExportacionDebitosExitosa(mensaje: string): void {
    this.mensajeExitoExportacion = mensaje;
    this.cdr.markForCheck();
    setTimeout(() => {
      this.mensajeExitoExportacion = '';
      this.cdr.markForCheck();
    }, 8000);
  }

  exportandoPrestaciones: boolean = false;
  mensajeExitoExportacionPrestaciones: string = '';

  exportarPrestacionesExcel(): void {
    if (this.exportandoPrestaciones) return;
    const lista = this.prestacionesFiltradas;
    if (!lista || lista.length === 0) return;

    this.exportandoPrestaciones = true;
    this.cdr.markForCheck();

    try {
      const fechaStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const tipo = this.filtroTipoPrevPrestaciones || 'TODOS';
      const sufijoReimp = this.soloReimputacionesPrev ? '_Reimputaciones' : '';
      const filename = `Prestaciones_A_Importar_${tipo}${sufijoReimp}_${this.anioSeleccionado}_${fechaStr}.xlsx`;

      this.excelExportService.exportarPrestacionesCandidatas(lista, this.anioSeleccionado, filename)
        .then(() => {
          this.exportandoPrestaciones = false;
          this.mensajeExitoExportacionPrestaciones = `Se descargó con éxito el archivo Excel con ${lista.length} prestaciones a importar.`;
          setTimeout(() => {
            this.mensajeExitoExportacionPrestaciones = '';
            this.cdr.markForCheck();
          }, 5000);
          this.cdr.markForCheck();
        })
        .catch((err) => {
          console.error('Error al exportar prestaciones a Excel:', err);
          this.exportandoPrestaciones = false;
          this.cdr.markForCheck();
        });
    } catch (e) {
      console.error('Error al generar Excel de prestaciones:', e);
      this.exportandoPrestaciones = false;
      this.cdr.markForCheck();
    }
  }

  exportarPrestacionesDesdeCard(): void {
    if (this.exportandoPrestaciones) return;
    this.exportandoPrestaciones = true;
    this.cdr.markForCheck();

    if (this.datosPrevPrestaciones?.prestaciones && this.datosPrevPrestaciones.prestaciones.length > 0) {
      const fechaStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const filename = `Prestaciones_A_Importar_${this.anioSeleccionado}_${fechaStr}.xlsx`;
      this.excelExportService.exportarPrestacionesCandidatas(this.datosPrevPrestaciones.prestaciones, this.anioSeleccionado, filename)
        .then(() => {
          this.exportandoPrestaciones = false;
          this.cdr.markForCheck();
        })
        .catch(() => {
          this.exportandoPrestaciones = false;
          this.cdr.markForCheck();
        });
    } else {
      this.adminService.previsualizarPrestaciones(this.anioSeleccionado, 500, 'TODOS').subscribe({
        next: (data) => {
          const lista = data?.prestaciones || [];
          if (lista.length === 0) {
            this.exportandoPrestaciones = false;
            this.cdr.markForCheck();
            return;
          }
          const fechaStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
          const filename = `Prestaciones_A_Importar_${this.anioSeleccionado}_${fechaStr}.xlsx`;
          this.excelExportService.exportarPrestacionesCandidatas(lista, this.anioSeleccionado, filename)
            .then(() => {
              this.exportandoPrestaciones = false;
              this.cdr.markForCheck();
            })
            .catch(() => {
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

  get prestacionesFiltradas(): PrestacionCandidata[] {
    if (!this.datosPrevPrestaciones?.prestaciones) return [];
    let lista = this.datosPrevPrestaciones.prestaciones;
    if (this.filtroTipoPrevPrestaciones !== 'TODOS') {
      lista = lista.filter(p => p.tiporegistro === this.filtroTipoPrevPrestaciones);
    }
    if (this.soloReimputacionesPrev) {
      lista = lista.filter(p => !!p.esReimputacionOtraFactura);
    }
    if (this.filtroTextoPrevPrestaciones && this.filtroTextoPrevPrestaciones.trim() !== '') {
      const q = this.filtroTextoPrevPrestaciones.trim().toLowerCase();
      lista = lista.filter(p =>
        (p.codigo && p.codigo.toLowerCase().includes(q)) ||
        (p.descripcion && p.descripcion.toLowerCase().includes(q)) ||
        (p.paciente && p.paciente.toLowerCase().includes(q)) ||
        (p.medico && p.medico.toLowerCase().includes(q)) ||
        (p.facturaComprobante && p.facturaComprobante.toLowerCase().includes(q)) ||
        (p.codigoCobertura && p.codigoCobertura.toLowerCase().includes(q))
      );
    }
    return lista;
  }
}
