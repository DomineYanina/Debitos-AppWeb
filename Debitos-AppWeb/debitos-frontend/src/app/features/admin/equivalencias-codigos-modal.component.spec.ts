import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { SimpleChange } from '@angular/core';
import { EquivalenciasCodigosModalComponent } from './equivalencias-codigos-modal.component';
import { AdminService } from '../../core/services/admin.service';
import {
  EquivalenciaCodigoPrestacion,
  ResumenSincronizacionEquivalencias
} from '../../core/models/admin.model';

describe('EquivalenciasCodigosModalComponent', () => {
  let component: EquivalenciasCodigosModalComponent;
  let fixture: ComponentFixture<EquivalenciasCodigosModalComponent>;
  let adminServiceMock: {
    listarEquivalenciasCodigos: ReturnType<typeof vi.fn>;
    guardarEquivalenciaCodigoManual: ReturnType<typeof vi.fn>;
    eliminarEquivalenciaCodigo: ReturnType<typeof vi.fn>;
    sincronizarEquivalenciasCodigos: ReturnType<typeof vi.fn>;
  };

  const mockLista: EquivalenciaCodigoPrestacion[] = [
    {
      id: 1,
      codigoCobertura: '750',
      codigoInterno: '1000',
      codigoInstitucion: '667001',
      idespe: 0,
      descripcionInterna: 'ACTO PROFESIONAL BIOQUIMICO (APB)',
      descripcionInstitucion: 'Acto Profesional Bioquimico APB',
      origen: 'MANUAL',
      activo: true,
      usuario: 'SEED_OMINT'
    }
  ];

  beforeEach(async () => {
    adminServiceMock = {
      listarEquivalenciasCodigos: vi.fn().mockReturnValue(of(mockLista)),
      guardarEquivalenciaCodigoManual: vi.fn().mockReturnValue(of({
        id: 2,
        codigoCobertura: '750',
        codigoInterno: '6171',
        codigoInstitucion: '661035',
        origen: 'MANUAL',
        activo: true
      })),
      eliminarEquivalenciaCodigo: vi.fn().mockReturnValue(of({ mensaje: 'Eliminada' })),
      sincronizarEquivalenciasCodigos: vi.fn().mockReturnValue(of({
        exito: true,
        totalLeidasGestion: 24991,
        totalSincronizadasGestion: 24991,
        totalManualesPreservadas: 33,
        coberturasProcesadas: 384,
        duracionMs: 1200,
        mensaje: 'Sincronización OK'
      } as ResumenSincronizacionEquivalencias))
    };

    await TestBed.configureTestingModule({
      imports: [EquivalenciasCodigosModalComponent],
      providers: [
        { provide: AdminService, useValue: adminServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EquivalenciasCodigosModalComponent);
    component = fixture.componentInstance;
  });

  it('debe cargar las equivalencias al abrir el modal', () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });
    fixture.detectChanges();

    expect(adminServiceMock.listarEquivalenciasCodigos).toHaveBeenCalledTimes(1);
    expect(component.equivalencias.length).toBe(1);
    expect(component.equivalencias[0].codigoInstitucion).toBe('667001');
  });

  it('debe guardar una nueva equivalencia manual y emitir actualizado', () => {
    const actualizadoSpy = vi.fn();
    component.actualizado.subscribe(actualizadoSpy);

    component.nuevaRegla = {
      codigoCobertura: '750',
      codigoInterno: '6171',
      codigoInstitucion: '66.10.35'
    };
    component.guardarNuevaManual();

    expect(adminServiceMock.guardarEquivalenciaCodigoManual).toHaveBeenCalledWith(expect.objectContaining({
      codigoCobertura: '750',
      codigoInterno: '6171',
      codigoInstitucion: '66.10.35'
    }));
    expect(actualizadoSpy).toHaveBeenCalledTimes(1);
    expect(component.exitoMsg).toContain('661035');
  });

  it('debe eliminar una equivalencia y quitarla de la lista local', () => {
    component.equivalencias = [...mockLista];
    const actualizadoSpy = vi.fn();
    component.actualizado.subscribe(actualizadoSpy);

    component.eliminarRegla(mockLista[0]);

    expect(adminServiceMock.eliminarEquivalenciaCodigo).toHaveBeenCalledWith(1);
    expect(component.equivalencias.length).toBe(0);
    expect(actualizadoSpy).toHaveBeenCalledTimes(1);
  });

  it('debe sincronizar equivalencias desde Gestión y recargar la tabla', () => {
    const actualizadoSpy = vi.fn();
    component.actualizado.subscribe(actualizadoSpy);

    component.sincronizarDesdeGestion();

    expect(adminServiceMock.sincronizarEquivalenciasCodigos).toHaveBeenCalledTimes(1);
    expect(actualizadoSpy).toHaveBeenCalledTimes(1);
    expect(component.exitoMsg).toContain('Sincronización OK');
  });
});
