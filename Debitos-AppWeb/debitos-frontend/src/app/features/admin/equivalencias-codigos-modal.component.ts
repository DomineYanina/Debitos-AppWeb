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
import {
  EquivalenciaCodigoPrestacion,
  EquivalenciaCodigoRequest
} from '../../core/models/admin.model';

@Component({
  selector: 'app-equivalencias-codigos-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './equivalencias-codigos-modal.component.html',
  styleUrl: './equivalencias-codigos-modal.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EquivalenciasCodigosModalComponent implements OnChanges {
  private readonly adminService = inject(AdminService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() visible: boolean = false;
  @Output() cerrar = new EventEmitter<void>();
  @Output() actualizado = new EventEmitter<void>();

  // Filtros
  filtroCobertura: string = '';
  filtroBusqueda: string = '';
  filtroOrigen: string = 'TODOS';

  // Listado y estados
  cargando: boolean = false;
  sincronizando: boolean = false;
  guardando: boolean = false;
  eliminandoId: number | null = null;
  errorMsg: string = '';
  exitoMsg: string = '';
  equivalencias: EquivalenciaCodigoPrestacion[] = [];

  // Formulario alta manual
  mostrarFormularioAlta: boolean = false;
  nuevaRegla: EquivalenciaCodigoRequest = {
    codigoCobertura: '',
    codigoInterno: '',
    codigoInstitucion: '',
    especialidad: '',
    descripcionInterna: '',
    descripcionInstitucion: ''
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] && this.visible) {
      this.errorMsg = '';
      this.exitoMsg = '';
      this.mostrarFormularioAlta = false;
      this.cargarEquivalencias();
    }
  }

  cargarEquivalencias(): void {
    this.cargando = true;
    this.errorMsg = '';
    this.cdr.markForCheck();

    this.adminService.listarEquivalenciasCodigos({
      codigoCobertura: this.filtroCobertura,
      busqueda: this.filtroBusqueda,
      origen: this.filtroOrigen,
      limite: 200
    }).subscribe({
      next: (lista) => {
        this.equivalencias = lista || [];
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.cargando = false;
        this.errorMsg = err?.error?.message || 'No se pudo cargar el catálogo de equivalencias de códigos.';
        this.cdr.markForCheck();
      }
    });
  }

  toggleFormularioAlta(): void {
    this.mostrarFormularioAlta = !this.mostrarFormularioAlta;
    this.errorMsg = '';
    if (this.mostrarFormularioAlta && this.filtroCobertura.trim()) {
      this.nuevaRegla.codigoCobertura = this.filtroCobertura.trim();
    }
    this.cdr.markForCheck();
  }

  guardarNuevaManual(): void {
    const cob = (this.nuevaRegla.codigoCobertura || '').trim();
    const codInt = (this.nuevaRegla.codigoInterno || '').trim();
    const codInst = (this.nuevaRegla.codigoInstitucion || '').trim();

    if (!cob || !codInt || !codInst) {
      this.errorMsg = 'Completá Cobertura, Código Interno (clínica) y Código Institución (financiador).';
      this.cdr.markForCheck();
      return;
    }

    this.guardando = true;
    this.errorMsg = '';
    this.exitoMsg = '';
    this.cdr.markForCheck();

    this.adminService.guardarEquivalenciaCodigoManual({
      codigoCobertura: cob,
      codigoInterno: codInt,
      codigoInstitucion: codInst,
      especialidad: (this.nuevaRegla.especialidad || '').trim() || undefined,
      descripcionInterna: (this.nuevaRegla.descripcionInterna || '').trim() || undefined,
      descripcionInstitucion: (this.nuevaRegla.descripcionInstitucion || '').trim() || undefined
    }).subscribe({
      next: (guardada) => {
        this.guardando = false;
        this.exitoMsg = `Equivalencia manual guardada: ${guardada.codigoInstitucion} ↔ ${guardada.codigoInterno} (Cobertura ${guardada.codigoCobertura}).`;
        this.nuevaRegla = {
          codigoCobertura: cob,
          codigoInterno: '',
          codigoInstitucion: '',
          especialidad: '',
          descripcionInterna: '',
          descripcionInstitucion: ''
        };
        this.actualizado.emit();
        this.cargarEquivalencias();
      },
      error: (err) => {
        this.guardando = false;
        this.errorMsg = err?.error?.message || 'Error al guardar la equivalencia manual.';
        this.cdr.markForCheck();
      }
    });
  }

  eliminarRegla(eq: EquivalenciaCodigoPrestacion): void {
    if (!eq.id || this.eliminandoId !== null) return;
    this.eliminandoId = eq.id;
    this.errorMsg = '';
    this.exitoMsg = '';
    this.cdr.markForCheck();

    this.adminService.eliminarEquivalenciaCodigo(eq.id).subscribe({
      next: () => {
        this.eliminandoId = null;
        this.exitoMsg = `Se eliminó la equivalencia ${eq.codigoInstitucion} ↔ ${eq.codigoInterno} (Cobertura ${eq.codigoCobertura}).`;
        this.equivalencias = this.equivalencias.filter(item => item.id !== eq.id);
        this.actualizado.emit();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.eliminandoId = null;
        this.errorMsg = err?.error?.message || 'No se pudo eliminar la equivalencia.';
        this.cdr.markForCheck();
      }
    });
  }

  sincronizarDesdeGestion(): void {
    if (this.sincronizando) return;
    this.sincronizando = true;
    this.errorMsg = '';
    this.exitoMsg = '';
    this.cdr.markForCheck();

    this.adminService.sincronizarEquivalenciasCodigos().subscribe({
      next: (res) => {
        this.sincronizando = false;
        if (res.exito) {
          this.exitoMsg = res.mensaje || `Sincronizadas ${res.totalSincronizadasGestion} equivalencias de Gestión (${res.totalManualesPreservadas} manuales preservadas).`;
          this.actualizado.emit();
          this.cargarEquivalencias();
        } else {
          this.errorMsg = res.mensaje || 'No se pudo sincronizar equivalencias desde Gestión.';
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.sincronizando = false;
        this.errorMsg = err?.error?.message || 'Error de conexión al sincronizar equivalencias desde Gestión.';
        this.cdr.markForCheck();
      }
    });
  }

  onCerrar(): void {
    this.cerrar.emit();
  }
}
