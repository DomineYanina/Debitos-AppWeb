import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { SimpleChange } from '@angular/core';
import { HistorialModificacionesModalComponent } from './historial-modificaciones-modal.component';
import { AdminService } from '../../core/services/admin.service';
import { ExcelExportService } from '../../core/services/excel-export';
import { ModificacionLote, ModificacionDetalle } from '../../core/models/admin.model';

describe('HistorialModificacionesModalComponent', () => {
  let component: HistorialModificacionesModalComponent;
  let fixture: ComponentFixture<HistorialModificacionesModalComponent>;
  let adminServiceMock: {
    obtenerHistorialModificaciones: ReturnType<typeof vi.fn>;
    obtenerDetalleModificacion: ReturnType<typeof vi.fn>;
  };
  let excelServiceMock: {
    exportarDetalleModificaciones: ReturnType<typeof vi.fn>;
  };

  const mockLotes: ModificacionLote[] = [
    {
      id: 10,
      fechaHora: '2026-12-04T09:00:00',
      origen: 'FACTURA_MANUAL',
      usuario: 'yanina',
      idCabecera: 143093,
      comprobante: 'FAC B0030-00004484',
      cantidadPrestaciones: 430,
      cantidadCambios: 1058,
      cantidadBloqueadas: 1,
      observaciones: 'Refresco puntual'
    }
  ];

  const mockDetalles: ModificacionDetalle[] = [
    {
      id: 1,
      idModificacion: 10,
      idPrestacion: 32788602,
      idregistro: 15598797,
      paciente: 'HERRERA NORMA GRACIELA',
      fechaPrestacion: '2026-09-21',
      comprobante: 'FAC B0030-00004484',
      tipoModificacion: 'CODIGO',
      valorPrevio: '1791',
      valorNuevo: '180',
      estado: 'APLICADA'
    },
    {
      id: 2,
      idModificacion: 10,
      idPrestacion: 32778578,
      idregistro: 15598798,
      paciente: 'HERRERA NORMA GRACIELA',
      fechaPrestacion: '2026-09-21',
      comprobante: 'FAC B0030-00004484',
      tipoModificacion: 'TOTAL',
      valorPrevio: '0.00',
      valorNuevo: '5448.79',
      estado: 'BLOQUEADA_NC_ND'
    }
  ];

  beforeEach(async () => {
    adminServiceMock = {
      obtenerHistorialModificaciones: vi.fn().mockReturnValue(of(mockLotes)),
      obtenerDetalleModificacion: vi.fn().mockReturnValue(of(mockDetalles))
    };
    excelServiceMock = {
      exportarDetalleModificaciones: vi.fn().mockResolvedValue(undefined)
    };

    await TestBed.configureTestingModule({
      imports: [HistorialModificacionesModalComponent],
      providers: [
        { provide: AdminService, useValue: adminServiceMock },
        { provide: ExcelExportService, useValue: excelServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HistorialModificacionesModalComponent);
    component = fixture.componentInstance;
  });

  it('debe cargar historial y seleccionar el primer lote al abrir el modal', () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });
    fixture.detectChanges();

    expect(adminServiceMock.obtenerHistorialModificaciones).toHaveBeenCalled();
    expect(adminServiceMock.obtenerDetalleModificacion).toHaveBeenCalledWith(10, undefined, undefined, null);
    expect(component.lotes.length).toBe(1);
    expect(component.detalles.length).toBe(2);
    expect(component.totalBloqueadasEnDetalle).toBe(1);
  });

  it('debe filtrar el detalle por estado BLOQUEADA_NC_ND y texto', () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });

    component.filtroEstadoDetalle = 'BLOQUEADA_NC_ND';
    expect(component.detallesFiltrados.length).toBe(1);
    expect(component.detallesFiltrados[0].idregistro).toBe(15598798);

    component.filtroEstadoDetalle = 'TODOS';
    component.filtroTextoDetalle = '1791';
    expect(component.detallesFiltrados.length).toBe(1);
    expect(component.detallesFiltrados[0].valorNuevo).toBe('180');
  });

  it('debe exportar el detalle filtrado a Excel', async () => {
    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });

    component.exportarDetalleExcel();
    await Promise.resolve();

    expect(excelServiceMock.exportarDetalleModificaciones).toHaveBeenCalledTimes(1);
  });

  it('debe filtrar y etiquetar correctamente registros con estado APLICADA_CON_NC_ND', () => {
    const lotesConNcNd = [
      ...mockLotes
    ];
    const detallesConNcNd: ModificacionDetalle[] = [
      ...mockDetalles,
      {
        id: 3,
        idModificacion: 10,
        idPrestacion: 32790001,
        idregistro: 15599999,
        codigo: '420101',
        descripcion: 'CONSULTA MEDICA',
        paciente: 'UBERMAN LAURA',
        fechaPrestacion: '2026-09-22',
        comprobante: 'FAC A0031-00002153',
        tipoModificacion: 'COSEGURO',
        valorPrevio: '0.00',
        valorNuevo: '2500.00',
        estado: 'APLICADA_CON_NC_ND'
      }
    ];
    adminServiceMock.obtenerHistorialModificaciones.mockReturnValue(of(lotesConNcNd));
    adminServiceMock.obtenerDetalleModificacion.mockReturnValue(of(detallesConNcNd));

    component.visible = true;
    component.ngOnChanges({ visible: new SimpleChange(false, true, true) });

    component.filtroEstadoDetalle = 'APLICADA_CON_NC_ND';
    expect(component.detallesFiltrados.length).toBe(1);
    expect(component.detallesFiltrados[0].idregistro).toBe(15599999);
    expect(component.etiquetaEstadoDetalle('APLICADA_CON_NC_ND')).toContain('NC/ND');
  });
});
