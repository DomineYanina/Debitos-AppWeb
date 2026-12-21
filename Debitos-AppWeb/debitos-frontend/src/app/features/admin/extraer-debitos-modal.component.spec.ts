import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpHeaders, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SimpleChange } from '@angular/core';
import { ExtraerDebitosModalComponent } from './extraer-debitos-modal.component';
import { AdminService } from '../../core/services/admin.service';
import {
  FiltrosDisponiblesDebitos,
  ResumenExtraccionDebitos
} from '../../core/models/admin.model';

describe('ExtraerDebitosModalComponent', () => {
  let component: ExtraerDebitosModalComponent;
  let fixture: ComponentFixture<ExtraerDebitosModalComponent>;
  let adminServiceMock: {
    obtenerFiltrosDebitosTrabajados: ReturnType<typeof vi.fn>;
    obtenerResumenDebitosTrabajados: ReturnType<typeof vi.fn>;
    exportarDebitosTrabajadosExcel: ReturnType<typeof vi.fn>;
  };

  const mockFiltros: FiltrosDisponiblesDebitos = {
    periodoMin: '2025-01',
    periodoMax: '2026-11',
    coberturas: [
      { codigo: '405', nombre: 'SANCOR SALUD', cantidadRegistros: 1500 },
      { codigo: '776', nombre: 'OSPTV', cantidadRegistros: 420 },
      { codigo: '446', nombre: 'SERVICIO PENITENCIARIO', cantidadRegistros: 880 },
      { codigo: '766', nombre: 'ACTIVA SALUD', cantidadRegistros: 10 },
      { codigo: '404', nombre: 'AMFFA', cantidadRegistros: 1 }
    ]
  };

  const mockResumen: ResumenExtraccionDebitos = {
    totalRegistros: 2800,
    cantidadConNc: 2300,
    cantidadSinNc: 500,
    totalDebitado: 1250000.5,
    totalRefacturar: 980000
  };

  beforeEach(async () => {
    vi.useFakeTimers();

    adminServiceMock = {
      obtenerFiltrosDebitosTrabajados: vi.fn().mockReturnValue(of(mockFiltros)),
      obtenerResumenDebitosTrabajados: vi.fn().mockReturnValue(of(mockResumen)),
      exportarDebitosTrabajadosExcel: vi.fn().mockReturnValue(
        of(
          new HttpResponse<Blob>({
            body: new Blob(['xlsx-data'], {
              type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            }),
            headers: new HttpHeaders({
              'Content-Disposition': 'attachment; filename="Debitos_Trabajados_2025-01_a_2026-11.xlsx"'
            })
          })
        )
      )
    };

    await TestBed.configureTestingModule({
      imports: [ExtraerDebitosModalComponent],
      providers: [{ provide: AdminService, useValue: adminServiceMock }]
    }).compileComponents();

    fixture = TestBed.createComponent(ExtraerDebitosModalComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debe cargar filtros disponibles al abrir el modal y consultar el resumen previo', () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });
    vi.advanceTimersByTime(350);
    fixture.detectChanges();

    expect(adminServiceMock.obtenerFiltrosDebitosTrabajados).toHaveBeenCalledTimes(1);
    expect(component.periodoDesde).toBe('2025-01');
    expect(component.periodoHasta).toBe('2026-11');
    expect(component.coberturasDisponibles.length).toBe(5);
    expect(adminServiceMock.obtenerResumenDebitosTrabajados).toHaveBeenCalledTimes(1);
    expect(component.resumen?.totalRegistros).toBe(2800);
    expect(component.puedeExportar).toBe(true);
  });

  it('debe validar rango invertido de períodos y bloquear exportación', () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });
    vi.advanceTimersByTime(350);

    component.periodoDesde = '2026-10';
    component.periodoHasta = '2026-02';
    component.onCambioPeriodo();
    vi.advanceTimersByTime(350);

    expect(component.errorValidacion).toContain('no puede ser posterior');
    expect(component.puedeExportar).toBe(false);
  });

  it('debe soportar chips colapsables (máximo 3 visibles + chip +N más) y checkbox maestro en tabla', () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });
    vi.advanceTimersByTime(350);

    // Checkbox maestro selecciona las 5 visibles
    component.toggleSeleccionarTodasVisibles();
    expect(component.todasVisiblesSeleccionadas).toBe(true);
    expect(component.coberturasSeleccionadasLista.length).toBe(5);
    expect(component.coberturasChipsVisibles.length).toBe(3);
    expect(component.cantidadChipsOcultos).toBe(2);

    // Expandir chips
    component.toggleChipsExpandidos();
    expect(component.coberturasChipsVisibles.length).toBe(5);

    // Checkbox maestro deselecciona todas
    component.toggleSeleccionarTodasVisibles();
    expect(component.coberturasSeleccionadasLista.length).toBe(0);
    expect(component.chipsExpandidos).toBe(false);
  });

  it('debe ordenar la tabla de instituciones por código, descripción, registros y seleccionadas', () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });
    vi.advanceTimersByTime(350);

    // Por registros (default desc al cambiar a cantidadRegistros)
    component.ordenarPor('cantidadRegistros');
    expect(component.coberturasFiltradas[0].codigo).toBe('405');
    expect(component.coberturasFiltradas[4].codigo).toBe('404');

    // Por código ascendente
    component.ordenarPor('codigo');
    expect(component.coberturasFiltradas[0].codigo).toBe('404');
    expect(component.coberturasFiltradas[4].codigo).toBe('776');

    // Por seleccionadas (seleccionadas primero)
    component.toggleCobertura('776');
    component.ordenarPor('seleccionada');
    expect(component.coberturasFiltradas[0].codigo).toBe('776');
  });

  it('debe soportar modo todos los períodos (histórico) y modalidad Internados', () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });
    vi.advanceTimersByTime(350);

    component.todosLosPeriodos = true;
    component.onCambioTodosLosPeriodos();
    component.onSeleccionarTipoRegistro('INTERNADOS');
    vi.advanceTimersByTime(350);

    const payload = component.construirPayload();
    expect(payload.todosLosPeriodos).toBe(true);
    expect(payload.periodoDesde).toBeNull();
    expect(payload.periodoHasta).toBeNull();
    expect(payload.tipoRegistro).toBe('INTERNADOS');
  });

  it('debe descargar el Excel al confirmar y emitir exportacionExitosa y cerrar', () => {
    const createObjUrlSpy = vi.spyOn(window.URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revokeObjUrlSpy = vi.spyOn(window.URL, 'revokeObjectURL').mockImplementation(() => {});
    const exitoSpy = vi.fn();
    const cerrarSpy = vi.fn();
    component.exportacionExitosa.subscribe(exitoSpy);
    component.cerrar.subscribe(cerrarSpy);

    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });
    vi.advanceTimersByTime(350);

    component.confirmarYExportar();

    expect(adminServiceMock.exportarDebitosTrabajadosExcel).toHaveBeenCalledTimes(1);
    expect(createObjUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjUrlSpy).toHaveBeenCalledTimes(1);
    expect(exitoSpy).toHaveBeenCalledWith(expect.stringContaining('Debitos_Trabajados_2025-01_a_2026-11.xlsx'));
    expect(cerrarSpy).toHaveBeenCalledTimes(1);
  });
});
