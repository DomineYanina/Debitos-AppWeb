import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';
import { ExcelExportService } from '../../core/services/excel-export';
import { ModificacionLote, ModificacionDetalle } from '../../core/models/admin.model';

@Component({
  selector: 'app-historial-modificaciones-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './historial-modificaciones-modal.component.html',
  styleUrl: './historial-modificaciones-modal.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HistorialModificacionesModalComponent implements OnChanges {
  private readonly adminService = inject(AdminService);
  private readonly excelExportService = inject(ExcelExportService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() visible: boolean = false;
  @Input() idCabeceraFiltro: number | null = null;
  @Input() comprobanteTitulo: string = '';
  @Input() idModificacionInicial: number | null = null;
  @Output() cerrar = new EventEmitter<void>();

  // Filtros de cabecera
  filtroOrigen: string = 'TODOS';
  filtroFechaDesde: string = '';
  filtroFechaHasta: string = '';
  soloConAlertas: boolean = false;

  // Estado listado maestro
  cargandoLotes: boolean = false;
  errorCarga: string = '';
  lotes: ModificacionLote[] = [];
  loteSeleccionado: ModificacionLote | null = null;

  // Estado detalle
  cargandoDetalle: boolean = false;
  detalles: ModificacionDetalle[] = [];
  filtroEstadoDetalle: string = 'TODOS';
  filtroTextoDetalle: string = '';
  exportandoExcel: boolean = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] && this.visible) {
      this.filtroOrigen = 'TODOS';
      this.filtroFechaDesde = '';
      this.filtroFechaHasta = '';
      this.soloConAlertas = false;
      this.filtroEstadoDetalle = 'TODOS';
      this.filtroTextoDetalle = '';
      this.loteSeleccionado = null;
      this.detalles = [];
      this.cargarHistorial();
    }
  }

  cargarHistorial(): void {
    this.cargandoLotes = true;
    this.errorCarga = '';
    this.cdr.markForCheck();

    this.adminService.obtenerHistorialModificaciones({
      fechaDesde: this.filtroFechaDesde || undefined,
      fechaHasta: this.filtroFechaHasta || undefined,
      origen: this.filtroOrigen,
      idCabecera: this.idCabeceraFiltro,
      soloConAlertas: this.soloConAlertas,
      limite: 150
    }).subscribe({
      next: (lista) => {
        this.lotes = lista || [];
        this.cargandoLotes = false;

        if (this.lotes.length > 0) {
          const objetivo = this.idModificacionInicial
            ? this.lotes.find(l => l.id === this.idModificacionInicial) || this.lotes[0]
            : this.lotes[0];
          this.seleccionarLote(objetivo);
        } else {
          this.loteSeleccionado = null;
          this.detalles = [];
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoLotes = false;
        this.errorCarga = 'No se pudo cargar el historial de modificaciones desde el servidor.';
        this.cdr.markForCheck();
      }
    });
  }

  seleccionarLote(lote: ModificacionLote): void {
    this.loteSeleccionado = lote;
    this.filtroEstadoDetalle = 'TODOS';
    this.filtroTextoDetalle = '';
    this.cargandoDetalle = true;
    this.detalles = [];
    this.cdr.markForCheck();

    this.adminService.obtenerDetalleModificacion(lote.id, undefined, undefined, this.idCabeceraFiltro).subscribe({
      next: (lista) => {
        this.detalles = lista || [];
        this.cargandoDetalle = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoDetalle = false;
        this.errorCarga = 'No se pudo obtener el detalle de la ejecución seleccionada.';
        this.cdr.markForCheck();
      }
    });
  }

  get detallesFiltrados(): ModificacionDetalle[] {
    let lista = this.detalles;
    if (this.filtroEstadoDetalle === 'APLICADA') {
      lista = lista.filter(d => {
        const est = (d.estado || 'APLICADA').toUpperCase();
        return est === 'APLICADA' || est === 'APLICADA_CON_NC_ND';
      });
    } else if (this.filtroEstadoDetalle !== 'TODOS') {
      lista = lista.filter(d => (d.estado || 'APLICADA').toUpperCase() === this.filtroEstadoDetalle);
    }
    const q = (this.filtroTextoDetalle || '').trim().toLowerCase();
    if (q) {
      lista = lista.filter(d =>
        String(d.idregistro ?? '').includes(q) ||
        (d.codigo && d.codigo.toLowerCase().includes(q)) ||
        (d.descripcion && d.descripcion.toLowerCase().includes(q)) ||
        (d.paciente && d.paciente.toLowerCase().includes(q)) ||
        (d.comprobante && d.comprobante.toLowerCase().includes(q)) ||
        (d.tipoModificacion && d.tipoModificacion.toLowerCase().includes(q)) ||
        (d.valorPrevio && d.valorPrevio.toLowerCase().includes(q)) ||
        (d.valorNuevo && d.valorNuevo.toLowerCase().includes(q))
      );
    }
    return lista;
  }

  get totalBloqueadasEnDetalle(): number {
    return this.detalles.filter(d => d.estado === 'BLOQUEADA_NC_ND').length;
  }

  get totalAplicadasConNcNdEnDetalle(): number {
    return this.detalles.filter(d => d.estado === 'APLICADA_CON_NC_ND').length;
  }

  etiquetaEstadoDetalle(estado?: string): string {
    switch ((estado || '').toUpperCase()) {
      case 'BLOQUEADA_NC_ND': return '⚠️ Bloqueada NC/ND';
      case 'APLICADA_CON_NC_ND': return '✓ Aplicada (NC/ND)';
      default: return '✓ Aplicada';
    }
  }

  etiquetaOrigen(origen: string): string {
    switch ((origen || '').toUpperCase()) {
      case 'SYNC_AUTO': return 'Cron Nocturno';
      case 'SYNC_MANUAL': return 'Sync Manual';
      case 'FACTURA_MANUAL': return 'Refresco Factura';
      case 'INT_CERO_AUTO': return 'Cron Internados $0';
      case 'INT_CERO_MANUAL': return 'Refresco Internados $0';
      case 'AMB_LEGACY_MANUAL': return 'Saneamiento Amb. OPEN';
      case 'SQL_MANUAL': return 'Script SQL';
      default: return origen || '-';
    }
  }

  exportarDetalleExcel(): void {
    const lista = this.detallesFiltrados;
    if (!lista.length || !this.loteSeleccionado || this.exportandoExcel) return;

    this.exportandoExcel = true;
    this.cdr.markForCheck();

    const fechaStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const titulo = `Modificación #${this.loteSeleccionado.id} (${this.etiquetaOrigen(this.loteSeleccionado.origen)})${this.loteSeleccionado.comprobante ? ' - ' + this.loteSeleccionado.comprobante : ''}`;
    const filename = `Modificaciones_Prestaciones_Lote_${this.loteSeleccionado.id}_${fechaStr}.xlsx`;

    this.excelExportService.exportarDetalleModificaciones(lista, titulo, filename)
      .then(() => {
        this.exportandoExcel = false;
        this.cdr.markForCheck();
      })
      .catch(() => {
        this.exportandoExcel = false;
        this.cdr.markForCheck();
      });
  }

  onCerrar(): void {
    this.cerrar.emit();
  }
}
