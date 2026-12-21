import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, of } from 'rxjs';
import { catchError, debounceTime, switchMap } from 'rxjs/operators';
import { AdminService } from '../../core/services/admin.service';
import {
  CoberturaOpcionAdmin,
  FiltroExtraccionDebitos,
  FiltrosDisponiblesDebitos,
  ResumenExtraccionDebitos
} from '../../core/models/admin.model';

export type ColumnaOrdenCobertura = 'seleccionada' | 'codigo' | 'nombre' | 'cantidadRegistros';

@Component({
  selector: 'app-extraer-debitos-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './extraer-debitos-modal.component.html',
  styleUrl: './extraer-debitos-modal.component.css'
})
export class ExtraerDebitosModalComponent implements OnChanges, OnDestroy {
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  @Input() visible = false;
  @Output() cerrar = new EventEmitter<void>();
  @Output() exportacionExitosa = new EventEmitter<string>();

  readonly maxChipsVisibles = 3;

  // Metadatos disponibles desde backend
  cargandoFiltros = false;
  periodoMin: string | null = null;
  periodoMax: string | null = null;
  coberturasDisponibles: CoberturaOpcionAdmin[] = [];

  // Estado del formulario
  todosLosPeriodos = false;
  periodoDesde = '';
  periodoHasta = '';
  tipoRegistro: 'TODOS' | 'AMBULATORIOS' | 'INTERNADOS' = 'TODOS';
  busquedaCobertura = '';
  codigosSeleccionados = new Set<string>();

  // Estado de UI para chips colapsables y ordenamiento de tabla
  chipsExpandidos = false;
  sortColumna: ColumnaOrdenCobertura = 'nombre';
  sortDireccion: 'asc' | 'desc' = 'asc';

  // Estado de resumen previo y exportación
  cargandoResumen = false;
  resumen: ResumenExtraccionDebitos | null = null;
  exportando = false;
  errorValidacion: string | null = null;
  errorOperacion: string | null = null;

  private resumenTrigger$ = new Subject<void>();
  private resumenSub?: Subscription;
  private filtrosCargados = false;

  constructor() {
    this.resumenSub = this.resumenTrigger$
      .pipe(
        debounceTime(300),
        switchMap(() => {
          if (!this.visible || this.validarRangoPeriodos()) {
            this.cargandoResumen = false;
            this.resumen = null;
            this.cdr.markForCheck();
            return of(null);
          }
          this.cargandoResumen = true;
          this.errorOperacion = null;
          this.cdr.markForCheck();
          return this.adminService.obtenerResumenDebitosTrabajados(this.construirPayload()).pipe(
            catchError(err => {
              this.errorOperacion = err?.error?.error || err?.error?.message || 'No se pudo consultar la cantidad de registros para los filtros seleccionados.';
              this.cargandoResumen = false;
              this.resumen = null;
              this.cdr.markForCheck();
              return of(null);
            })
          );
        })
      )
      .subscribe(res => {
        if (res !== null) {
          this.resumen = res;
          this.cargandoResumen = false;
          this.cdr.markForCheck();
        }
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] && this.visible) {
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

  ngOnDestroy(): void {
    this.resumenSub?.unsubscribe();
    this.resumenTrigger$.complete();
  }

  private cargarFiltrosDisponibles(): void {
    this.cargandoFiltros = true;
    this.errorOperacion = null;
    this.cdr.markForCheck();

    this.adminService.obtenerFiltrosDebitosTrabajados().subscribe({
      next: (data: FiltrosDisponiblesDebitos) => {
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
        this.errorOperacion = err?.error?.error || err?.error?.message || 'No se pudieron cargar los filtros disponibles desde el servidor.';
        this.cdr.markForCheck();
      }
    });
  }

  get coberturasFiltradas(): CoberturaOpcionAdmin[] {
    const q = (this.busquedaCobertura || '').trim().toLowerCase();
    const base = !q
      ? [...this.coberturasDisponibles]
      : this.coberturasDisponibles.filter(c =>
          c.codigo.toLowerCase().includes(q) || c.nombre.toLowerCase().includes(q)
        );

    const dir = this.sortDireccion === 'asc' ? 1 : -1;
    base.sort((a, b) => {
      switch (this.sortColumna) {
        case 'seleccionada': {
          const sa = this.codigosSeleccionados.has(a.codigo) ? 1 : 0;
          const sb = this.codigosSeleccionados.has(b.codigo) ? 1 : 0;
          if (sa !== sb) return (sb - sa) * dir;
          return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
        }
        case 'codigo':
          return a.codigo.localeCompare(b.codigo, 'es', { numeric: true, sensitivity: 'base' }) * dir;
        case 'cantidadRegistros': {
          const diff = (a.cantidadRegistros || 0) - (b.cantidadRegistros || 0);
          if (diff !== 0) return diff * dir;
          return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
        }
        case 'nombre':
        default:
          return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }) * dir;
      }
    });
    return base;
  }

  get coberturasSeleccionadasLista(): CoberturaOpcionAdmin[] {
    if (this.codigosSeleccionados.size === 0) return [];
    return this.coberturasDisponibles.filter(c => this.codigosSeleccionados.has(c.codigo));
  }

  get coberturasChipsVisibles(): CoberturaOpcionAdmin[] {
    const lista = this.coberturasSeleccionadasLista;
    if (this.chipsExpandidos || lista.length <= this.maxChipsVisibles) {
      return lista;
    }
    return lista.slice(0, this.maxChipsVisibles);
  }

  get cantidadChipsOcultos(): number {
    return Math.max(0, this.coberturasSeleccionadasLista.length - this.maxChipsVisibles);
  }

  get todasVisiblesSeleccionadas(): boolean {
    const visibles = this.coberturasFiltradas;
    return visibles.length > 0 && visibles.every(c => this.codigosSeleccionados.has(c.codigo));
  }

  get algunasVisiblesSeleccionadas(): boolean {
    const visibles = this.coberturasFiltradas;
    if (visibles.length === 0) return false;
    const count = visibles.filter(c => this.codigosSeleccionados.has(c.codigo)).length;
    return count > 0 && count < visibles.length;
  }

  get puedeExportar(): boolean {
    return !this.cargandoFiltros
      && !this.cargandoResumen
      && !this.exportando
      && !this.errorValidacion
      && this.resumen !== null
      && this.resumen.totalRegistros > 0;
  }

  ordenarPor(columna: ColumnaOrdenCobertura): void {
    if (this.sortColumna === columna) {
      this.sortDireccion = this.sortDireccion === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumna = columna;
      this.sortDireccion = columna === 'cantidadRegistros' ? 'desc' : 'asc';
    }
  }

  toggleChipsExpandidos(): void {
    this.chipsExpandidos = !this.chipsExpandidos;
  }

  toggleSeleccionarTodasVisibles(): void {
    const visibles = this.coberturasFiltradas;
    if (visibles.length === 0) return;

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

  onCambioTodosLosPeriodos(): void {
    this.validarRangoPeriodos();
    this.solicitarResumen();
  }

  onCambioPeriodo(): void {
    this.validarRangoPeriodos();
    this.solicitarResumen();
  }

  onSeleccionarTipoRegistro(tipo: 'TODOS' | 'AMBULATORIOS' | 'INTERNADOS'): void {
    if (this.tipoRegistro === tipo) return;
    this.tipoRegistro = tipo;
    this.solicitarResumen();
  }

  toggleCobertura(codigo: string): void {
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

  estaSeleccionada(codigo: string): boolean {
    return this.codigosSeleccionados.has(codigo);
  }

  limpiarCoberturas(): void {
    if (this.codigosSeleccionados.size === 0) return;
    this.codigosSeleccionados.clear();
    this.chipsExpandidos = false;
    this.solicitarResumen();
  }

  quitarCobertura(codigo: string): void {
    if (this.codigosSeleccionados.delete(codigo)) {
      if (this.codigosSeleccionados.size <= this.maxChipsVisibles) {
        this.chipsExpandidos = false;
      }
      this.solicitarResumen();
    }
  }

  validarRangoPeriodos(): string | null {
    if (this.todosLosPeriodos) {
      this.errorValidacion = null;
      return null;
    }
    if (!this.periodoDesde && !this.periodoHasta) {
      this.errorValidacion = 'Seleccioná al menos un Período Desde/Hasta o marcá "Todos los períodos".';
      return this.errorValidacion;
    }
    if (this.periodoDesde && this.periodoHasta && this.periodoDesde > this.periodoHasta) {
      this.errorValidacion = 'El Período Desde no puede ser posterior al Período Hasta.';
      return this.errorValidacion;
    }
    this.errorValidacion = null;
    return null;
  }

  solicitarResumen(): void {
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

  construirPayload(): FiltroExtraccionDebitos {
    return {
      todosLosPeriodos: this.todosLosPeriodos,
      periodoDesde: this.todosLosPeriodos ? null : (this.periodoDesde || null),
      periodoHasta: this.todosLosPeriodos ? null : (this.periodoHasta || null),
      codigosCobertura: Array.from(this.codigosSeleccionados),
      tipoRegistro: this.tipoRegistro
    };
  }

  confirmarYExportar(): void {
    if (!this.puedeExportar) return;

    this.exportando = true;
    this.errorOperacion = null;
    this.cdr.markForCheck();

    const payload = this.construirPayload();
    this.adminService.exportarDebitosTrabajadosExcel(payload).subscribe({
      next: (resp) => {
        const blob = resp.body;
        if (!blob) {
          this.exportando = false;
          this.errorOperacion = 'El servidor devolvió una respuesta vacía al generar el archivo Excel.';
          this.cdr.markForCheck();
          return;
        }

        const filename = this.extraerNombreArchivo(resp.headers.get('Content-Disposition'))
          || this.generarNombreFallback();
        this.dispararDescarga(blob, filename);

        const totalReg = this.resumen?.totalRegistros ?? 0;
        this.exportando = false;
        this.cdr.markForCheck();
        this.exportacionExitosa.emit(
          `Excel "${filename}" descargado correctamente (${totalReg.toLocaleString('es-AR')} débitos trabajados).`
        );
        this.cerrar.emit();
      },
      error: (err) => {
        this.exportando = false;
        if (err?.error instanceof Blob) {
          err.error.text().then((texto: string) => {
            try {
              const parsed = JSON.parse(texto);
              this.errorOperacion = parsed.error || parsed.message || 'Ocurrió un error al generar el archivo Excel.';
            } catch {
              this.errorOperacion = 'Ocurrió un error al generar el archivo Excel.';
            }
            this.cdr.markForCheck();
          });
        } else {
          this.errorOperacion = err?.error?.error || err?.error?.message || 'Ocurrió un error al generar el archivo Excel.';
          this.cdr.markForCheck();
        }
      }
    });
  }

  cerrarModal(): void {
    if (this.exportando) return;
    this.cerrar.emit();
  }

  formatearPeriodoLegible(ym: string | null): string {
    if (!ym) return '—';
    const [anio, mes] = ym.split('-');
    return anio && mes ? `${mes}/${anio}` : ym;
  }

  formatearMoneda(valor?: number | null): string {
    const n = Number(valor || 0);
    return n.toLocaleString('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  private extraerNombreArchivo(contentDisposition: string | null): string | null {
    if (!contentDisposition) return null;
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

  private generarNombreFallback(): string {
    const hoy = new Date().toISOString().slice(0, 10);
    if (this.todosLosPeriodos) {
      return `Debitos_Trabajados_Historico_${hoy}.xlsx`;
    }
    return `Debitos_Trabajados_${this.periodoDesde || 'Inicio'}_a_${this.periodoHasta || 'Actual'}.xlsx`;
  }

  private dispararDescarga(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
}
