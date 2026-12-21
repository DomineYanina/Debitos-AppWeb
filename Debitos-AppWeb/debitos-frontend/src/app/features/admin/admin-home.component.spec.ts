import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { AdminHomeComponent } from './admin-home.component';
import { AdminService } from '../../core/services/admin.service';
import { AuthService } from '../../core/services/auth';
import { ExcelExportService } from '../../core/services/excel-export';
import { ModificacionDetalle, ResumenRefrescoPrestaciones } from '../../core/models/admin.model';

describe('AdminHomeComponent', () => {
  let component: AdminHomeComponent;
  let fixture: ComponentFixture<AdminHomeComponent>;
  let adminServiceMock: {
    obtenerEstado: ReturnType<typeof vi.fn>;
    obtenerEstadoPrestaciones: ReturnType<typeof vi.fn>;
    obtenerEstadoEquivalenciasCodigos: ReturnType<typeof vi.fn>;
    refrescarCambiosPrestaciones: ReturnType<typeof vi.fn>;
    obtenerHistorialModificaciones: ReturnType<typeof vi.fn>;
    obtenerDetalleModificacion: ReturnType<typeof vi.fn>;
  };
  let authServiceMock: {
    obtenerUsuario: ReturnType<typeof vi.fn>;
  };
  let excelServiceMock: {
    exportarDetalleModificaciones: ReturnType<typeof vi.fn>;
  };

  const mockDetalles: ModificacionDetalle[] = [
    {
      id: 1,
      idModificacion: undefined,
      idPrestacion: 1001,
      idregistro: 9001,
      codigo: '420101',
      descripcion: 'CONSULTA MEDICA',
      paciente: 'PEREZ JUAN',
      fechaPrestacion: '2026-08-03',
      comprobante: 'FAC A0031-00009364',
      tipoModificacion: 'COSEGURO',
      valorPrevio: '0.00',
      valorNuevo: '1500.00',
      estado: 'ACTUALIZABLE_CON_NC_ND'
    },
    {
      id: 2,
      idModificacion: undefined,
      idPrestacion: 1002,
      idregistro: 9002,
      codigo: '258801',
      descripcion: 'ECOGRAFIA ABDOMINAL',
      paciente: 'GOMEZ MARIA',
      fechaPrestacion: '2026-08-05',
      comprobante: 'FAC A0031-00009365',
      tipoModificacion: 'CODIGO',
      valorPrevio: '258800',
      valorNuevo: '258801',
      estado: 'ACTUALIZABLE'
    },
    {
      id: 3,
      idModificacion: undefined,
      idPrestacion: 1003,
      idregistro: 9003,
      codigo: '1791',
      descripcion: 'PRACTICA RADIOLOGICA',
      paciente: 'ALVAREZ LUCAS',
      fechaPrestacion: '2026-08-10',
      comprobante: 'FAC A0031-00009366',
      tipoModificacion: 'COSEGURO',
      valorPrevio: '250.00',
      valorNuevo: '3200.00',
      estado: 'ACTUALIZABLE'
    }
  ];

  const mockSimulacion: ResumenRefrescoPrestaciones = {
    exito: true,
    mensaje: 'Simulación completada',
    dryRun: true,
    anioProcesado: 2026,
    mesProcesado: undefined,
    idModificacion: undefined,
    facturasEvaluadas: 15,
    prestacionesEvaluadas: 120,
    prestacionesActualizadas: 3,
    prestacionesConNcNdActualizadas: 1,
    camposActualizados: 3,
    prestacionesBloqueadasNcNd: 0,
    totalDetallesDetectados: 3,
    detallesTruncados: false,
    alertasNuevasRegistradas: 0,
    huerfanasReconciliadas: 0,
    totalAntes: 10000,
    totalDespues: 14450,
    duracionMs: 420,
    fechaHora: '2026-12-04T13:50:00',
    detalles: mockDetalles
  };

  beforeEach(async () => {
    adminServiceMock = {
      obtenerEstado: vi.fn().mockReturnValue(of({
        conexionGestionOk: true,
        ultimaSincronizacion: null,
        comprobantesEnBaseLocal: 100,
        pendientesDeSincronizar: 0,
        comprobantesSinAsociar: 0,
        estadoActual: 'IDLE'
      })),
      obtenerEstadoPrestaciones: vi.fn().mockReturnValue(of({
        conexionGestionOk: true,
        ultimaSincronizacion: null,
        prestacionesEnBaseLocal: 500,
        pendientesDeSincronizar: 0,
        reimputacionesPendientes: 0,
        reconciliacionesPendientes: 0,
        estadoActual: 'IDLE'
      })),
      obtenerEstadoEquivalenciasCodigos: vi.fn().mockReturnValue(of({
        totalActivas: 10,
        automaticas: 8,
        manuales: 2,
        pendientesRevision: 0,
        ultimaEjecucion: null
      })),
      refrescarCambiosPrestaciones: vi.fn().mockReturnValue(of(mockSimulacion)),
      obtenerHistorialModificaciones: vi.fn().mockReturnValue(of([])),
      obtenerDetalleModificacion: vi.fn().mockReturnValue(of([]))
    };

    authServiceMock = {
      obtenerUsuario: vi.fn().mockReturnValue('yanina')
    };

    excelServiceMock = {
      exportarDetalleModificaciones: vi.fn().mockResolvedValue(undefined)
    };

    await TestBed.configureTestingModule({
      imports: [AdminHomeComponent],
      providers: [
        provideRouter([]),
        { provide: AdminService, useValue: adminServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: ExcelExportService, useValue: excelServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminHomeComponent);
    component = fixture.componentInstance;
    component.anioSeleccionado = 2026;
    fixture.detectChanges();
  });

  it('debe abrir el modal de selector de alcance sin disparar la consulta masiva automáticamente', () => {
    component.abrirModalRefrescoCambios();
    expect(component.mostrarModalRefrescoCambios).toBe(true);
    expect(adminServiceMock.refrescarCambiosPrestaciones).not.toHaveBeenCalled();
  });

  it('debe simular con Todo el año (mes = null) y con Mes puntual antes de aplicar', () => {
    component.abrirModalRefrescoCambios();
    component.alcanceRefrescoModo = 'ANIO';
    component.simularRefrescoCambios();
    expect(adminServiceMock.refrescarCambiosPrestaciones).toHaveBeenCalledWith(2026, true, null);

    component.alcanceRefrescoModo = 'MES';
    component.mesRefrescoSeleccionado = 8;
    component.simularRefrescoCambios();
    expect(adminServiceMock.refrescarCambiosPrestaciones).toHaveBeenCalledWith(2026, true, 8);
    expect(component.datosSimulacionRefresco?.detalles.length).toBe(3);
  });

  it('debe filtrar por prestación, paciente, estado NC/ND y checkboxes de campo detectado', () => {
    component.abrirModalRefrescoCambios();
    component.simularRefrescoCambios();

    expect(component.camposDetectadosRefresco.map(c => c.tipo)).toEqual(['COSEGURO', 'CODIGO']);

    // Filtro por paciente
    component.filtroPacienteRefresco = 'GOMEZ';
    expect(component.detallesRefrescoFiltrados.map(d => d.idregistro)).toEqual([9002]);

    // Filtro por prestación (código o descripción)
    component.filtroPacienteRefresco = '';
    component.filtroPrestacionRefresco = 'RADIOLOGICA';
    expect(component.detallesRefrescoFiltrados.map(d => d.idregistro)).toEqual([9003]);

    // Filtro por estado Con NC/ND
    component.filtroPrestacionRefresco = '';
    component.filtroEstadoRefresco = 'CON_NC_ND';
    expect(component.detallesRefrescoFiltrados.map(d => d.idregistro)).toEqual([9001]);

    // Checkboxes de campo detectado
    component.filtroEstadoRefresco = 'TODOS';
    component.toggleCampoRefresco('COSEGURO');
    expect(component.detallesRefrescoFiltrados.map(d => d.idregistro)).toEqual([9002]);

    component.seleccionarTodosCamposRefresco(true);
    expect(component.detallesRefrescoFiltrados.length).toBe(3);
  });

  it('debe ordenar por cabeceras de texto y columnas numéricas', () => {
    component.abrirModalRefrescoCambios();
    component.simularRefrescoCambios();

    component.ordenarTablaRefresco('paciente');
    expect(component.detallesRefrescoFiltrados.map(d => d.paciente)).toEqual([
      'ALVAREZ LUCAS',
      'GOMEZ MARIA',
      'PEREZ JUAN'
    ]);

    component.ordenarTablaRefresco('paciente');
    expect(component.detallesRefrescoFiltrados.map(d => d.paciente)).toEqual([
      'PEREZ JUAN',
      'GOMEZ MARIA',
      'ALVAREZ LUCAS'
    ]);

    component.ordenarTablaRefresco('valorNuevo');
    expect(component.detallesRefrescoFiltrados.map(d => d.idregistro)).toEqual([9001, 9003, 9002]);

    component.ordenarTablaRefresco('valorNuevo');
    expect(component.detallesRefrescoFiltrados.map(d => d.idregistro)).toEqual([9002, 9003, 9001]);
  });

  it('debe aplicar los cambios confirmados enviando dryRun=false y abrir el historial generado', () => {
    const mockAplicado: ResumenRefrescoPrestaciones = {
      ...mockSimulacion,
      dryRun: false,
      idModificacion: 77,
      mensaje: 'Sincronización aplicada'
    };
    adminServiceMock.refrescarCambiosPrestaciones.mockReturnValue(of(mockAplicado));

    component.abrirModalRefrescoCambios();
    component.alcanceRefrescoModo = 'MES';
    component.mesRefrescoSeleccionado = 10;
    component.confirmarRefrescoCambios();

    expect(adminServiceMock.refrescarCambiosPrestaciones).toHaveBeenCalledWith(2026, false, 10);
    expect(component.mostrarModalRefrescoCambios).toBe(false);
    expect(component.mostrarModalHistorialModificaciones).toBe(true);
    expect(component.idModificacionInicialHistorial).toBe(77);
  });
});
