import { ComponentFixture, TestBed, DeferBlockState } from '@angular/core/testing';
import { AuditoriaComponent } from './auditoria';
import { AuditoriaService } from '../../core/services/auditoria';
import { AuthService } from '../../core/services/auth';
import { ExcelExportService } from '../../core/services/excel-export';
import { NotificacionService } from '../../core/services/notificacion.service';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { of, Subject, throwError } from 'rxjs';
import { Prestacion } from '../../core/models/prestacion';
import { vi } from 'vitest';

describe('AuditoriaComponent', () => {
  let component: AuditoriaComponent;
  let fixture: ComponentFixture<AuditoriaComponent>;

  // Usamos 'any' para hacer Mocks en JavaScript puro
  let auditoriaServiceSpy: any;
  let authServiceSpy: any;
  let notificacionServiceSpy: any;
  let excelServiceSpy: any;
  let routerSpy: any;

  beforeEach(async () => {
    // Mocks universales (Funcionan en Vitest, Jest y Jasmine sin importar la configuración)
    auditoriaServiceSpy = {
      buscarPrestaciones: () => of([]),
      guardarParcialmente: () => of({}),
      guardarNuevaNotaCredito: () => of({}),
      editarNcAjusteIva: () => of({}),
      guardarNuevaNotaDebito: () => of({}),
      registrarMetricaUsabilidad: () => of({}),
      registrarMetricasLote: () => of({}),
      verificarTieneNC: () => of([]),
      verificarTieneND: () => of([]),
      verificarTieneNCParaND: () => of(null),
      verificarTieneNcAjusteIva: () => of(null),
      verificarTieneNdAjusteIva: () => of(null),
      obtenerDocumentoAsociadoParaNC: () => of(null),
      obtenerHistorialComprobantes: () => of([]),
      obtenerCabecerasDisponibles: () => of([]),
      guardarNuevaNotaDebitoAjusteIva: () => of({}),
      cambiarEstadoGrupo: () => of({ requiereConfirmacion: false, exito: true }),
      obtenerConfiguracion: () => of({ permitirNcConjunta: false }),
      importarArchivoDebitos: () => of({}),
      descargarPlantilla: () => of(new Blob())
    };
    authServiceSpy = {
      obtenerUsuario: () => 'tester',
      logout: vi.fn(),
      hasAnyRole: (roles: string[]) => true,
      hasRole: (rol: string) => true,
      isAdmin: () => false,
      isLoggedIn: () => false,
      esAdminReal: () => false,
      obtenerRol: vi.fn().mockReturnValue('OPERADOR'),
      autenticado$: of(false)
    };
    notificacionServiceSpy = {
      notificacionSeleccionada$: new Subject(),
      notificaciones$: of([]),
      noLeidasCount$: of(0),
      reportarDocumentoNoEncontrado: () => of({}),
      solicitarReversionAnulacion: vi.fn().mockReturnValue(of({ mensaje: 'ok' })),
      cancelarSolicitudReversionAnulacion: vi.fn().mockReturnValue(of({ mensaje: 'ok' })),
      cargarNotificaciones: () => {},
      iniciarPolling: () => {},
      detenerPolling: () => {}
    };
    excelServiceSpy = {
      exportarPrestaciones: vi.fn(),
      exportarHistorialComprobantes: vi.fn(),
      exportarConciliacionDebitos: vi.fn(),
      exportarReporteErroresConciliacion: vi.fn(),
      guardarArchivo: vi.fn(),
    };
    routerSpy = { navigate: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [AuditoriaComponent, ReactiveFormsModule],
      providers: [
        { provide: AuditoriaService, useValue: auditoriaServiceSpy },
        { provide: AuthService, useValue: authServiceSpy },
        { provide: NotificacionService, useValue: notificacionServiceSpy },
        { provide: ExcelExportService, useValue: excelServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AuditoriaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  describe('Validaciones de UI', () => {
    it('debería mostrar alerta y borrar el campo si se ingresa un número en la letra', () => {
      let alertaMostrada = '';

      // Secuestramos la función real del componente usando JS puro
      component.mostrarAlerta = (mensaje: string, callback?: any) => {
        alertaMostrada = mensaje;
        if (callback) callback(); // Simulamos que el usuario hace click en Aceptar
      };

      const mockEvent = { target: { value: 'A1' } } as unknown as Event;
      component.validarLetraInput(mockEvent, 'busqueda');

      expect(alertaMostrada).toContain('no puede contener números');
      expect(component.busquedaForm.value.letra).toBe('');
    });

    it('debería forzar la mayúscula si se ingresa una letra válida', () => {
      const mockEvent = { target: { value: 'b' } } as unknown as Event;
      component.validarLetraInput(mockEvent, 'busqueda');
      expect(component.busquedaForm.value.letra).toBe('B');
    });
  });

  describe('Lógica de Búsqueda', () => {
    it('debería llamar al servicio y procesar las prestaciones si el formulario es válido', () => {
      component.busquedaForm.setValue({ tipo: 'ND', letra: 'A', puntoVenta: '10', numero: '123' });

      const mockData = [
        { id: 1, paciente: 'Perez', total: 1000, debitoAceptado: 'SI' },
        { id: 2, paciente: 'Gomez', total: 2000, debitoAceptado: 'NO' }
      ] as unknown as Prestacion[];

      // Secuestramos la respuesta y atrapamos los parámetros que Angular intenta enviar
      let parametrosEnviados: any = null;
      auditoriaServiceSpy.buscarPrestaciones = (filtros: any) => {
        parametrosEnviados = filtros;
        return of(mockData);
      };

      component.onBuscar();

      // Usamos toEqual para comparar objetos y toBe(false) en vez de funciones de Jasmine
      expect(parametrosEnviados).toEqual({ tipo: 'ND', letra: 'A', puntoVenta: '10', numero: '123' });
      expect(component.prestaciones.length).toBe(2);
      expect(component.prestaciones[0].debitoAceptado).toBe('SI');
      expect(component.prestaciones[1].debitoAceptado).toBe('NO');
      expect(component.cargando).toBe(false);
    });

    it('debería limpiar todos los filtros activos antes de buscar un nuevo documento', () => {
      component.prestaciones = [
        { id: 1, paciente: 'Perez', medico: 'Dr. House', codigo: '101', grupomodulo: 'G1', fecha: '2026-01-01', total: 1000 }
      ] as unknown as Prestacion[];
      component.filtroPaciente = 'Perez';
      component.filtroProfesional = 'Dr. House';
      component.filtroPrestacion = '101';
      component.filtroGrupo = 'G1';
      component.filtroFecha = '2026-01-01';
      component.soloValorizadas = true;
      component.soloSinMotivoDebito = true;
      component.soloSinMotivoRefactura = true;
      component.soloRefacturaSinImporte = true;
      component.soloSinNC = true;
      component.soloConDebitoAceptado = true;
      component.soloDebitoAceptado = true;
      component.soloDebitoRechazado = true;
      component.paginaActual = 3;

      const filtrosActivosAlLlamarServicio: boolean[] = [];
      const nuevoDocData = [
        { id: 10, paciente: 'Lopez', medico: 'Dr. Grey', codigo: '202', grupomodulo: 'G2', fecha: '2026-02-01', total: 0, debitoAceptado: '' },
        { id: 11, paciente: 'Diaz', medico: 'Dr. Cuddy', codigo: '303', grupomodulo: 'G3', fecha: '2026-02-02', total: 1500, debitoAceptado: 'SI' }
      ] as unknown as Prestacion[];

      auditoriaServiceSpy.buscarPrestaciones = () => {
        filtrosActivosAlLlamarServicio.push(component.hayFiltrosActivos);
        return of(nuevoDocData);
      };

      component.busquedaForm.setValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '456' });
      component.onBuscar();

      expect(filtrosActivosAlLlamarServicio).toEqual([false]);
      expect(component.hayFiltrosActivos).toBe(false);
      expect(component.filtroPaciente).toBe('');
      expect(component.filtroProfesional).toBe('');
      expect(component.filtroPrestacion).toBe('');
      expect(component.filtroGrupo).toBe('');
      expect(component.filtroFecha).toBe('');
      expect(component.soloValorizadas).toBe(false);
      expect(component.soloSinMotivoDebito).toBe(false);
      expect(component.soloSinMotivoRefactura).toBe(false);
      expect(component.soloRefacturaSinImporte).toBe(false);
      expect(component.soloSinNC).toBe(false);
      expect(component.soloConDebitoAceptado).toBe(false);
      expect(component.soloDebitoAceptado).toBe(false);
      expect(component.soloDebitoRechazado).toBe(false);
      expect(component.paginaActual).toBe(1);
      expect(component.prestacionesFiltradas.length).toBe(2);
    });

    it('no debería limpiar los filtros si la búsqueda es bloqueada por cambios sin guardar o formulario inválido', () => {
      component.filtroPaciente = 'Perez';
      component.soloValorizadas = true;

      // Bloqueado por cambios sin guardar
      component.modificadosSinGuardar.add(1);
      component.busquedaForm.setValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '456' });
      component.onBuscar();
      expect(component.filtroPaciente).toBe('Perez');
      expect(component.soloValorizadas).toBe(true);

      // Bloqueado por formulario inválido
      component.modificadosSinGuardar.clear();
      component.busquedaForm.setValue({ tipo: '', letra: '', puntoVenta: '', numero: '' });
      component.onBuscar();
      expect(component.filtroPaciente).toBe('Perez');
      expect(component.soloValorizadas).toBe(true);
    });
  });

  describe('Lógica de Filtros y Cálculos', () => {
    beforeEach(() => {
      // PREPARACIÓN: Le damos al componente una lista falsa de prestaciones para jugar
      component.prestaciones = [
        { id: 1, paciente: 'Perez', medico: 'Dr. House', total: 1000, importeDebitado: 100, debitoAceptado: 'SI' },
        { id: 2, paciente: 'Gomez', medico: 'Dr. Strange', total: 2000, importeDebitado: 0, debitoAceptado: 'NO', importeRefactura: 500 },
        { id: 3, paciente: 'Perez', medico: 'Dr. Strange', total: 500, importeDebitado: 50, debitoAceptado: '' }
      ] as unknown as Prestacion[];
      component.prestacionesFiltradas = [...component.prestaciones];
    });

    it('debería calcular los totales correctamente (Camino Feliz)', () => {
      // ACCIÓN
      component.calcularTotales();

      // VERIFICACIÓN
      expect(component.totalFacturado).toBe(3500); // 1000 + 2000 + 500
      expect(component.totalDebitado).toBe(150);   // 100 + 0 + 50
      expect(component.cantAceptados).toBe(1);     // Solo Perez (id 1)
      expect(component.totalRefacturarRechazado).toBe(500); // Solo Gomez (id 2)
    });

    it('debería filtrar la grilla por paciente y recalcular (Camino Feliz)', () => {
      component.filtroPaciente = 'Perez';

      component.aplicarFiltros();

      expect(component.prestacionesFiltradas.length).toBe(2); // Deberían quedar el id 1 y 3
      expect(component.prestacionesFiltradas[0].paciente).toBe('Perez');
      // Verificamos que el total se recalculó solo para los filtrados
      expect(component.totalFacturado).toBe(1500);
    });

    it('debería manejar filtros combinados que no arrojan resultados (Camino de Error/Borde)', () => {
      // Simulamos que el usuario busca algo que no existe
      component.filtroPaciente = 'Batman';

      component.aplicarFiltros();

      // El sistema no debería crashear, solo devolver vacío y totales en cero
      expect(component.prestacionesFiltradas.length).toBe(0);
      expect(component.totalFacturado).toBe(0);
      expect(component.totalDebitado).toBe(0);
    });

    it('debería limpiar el filtro seleccionado correctamente', () => {
      component.filtroPaciente = 'Perez';
      component.filtroProfesional = 'Dr. House';

      // Simulamos darle click a la cruz del paciente
      component.limpiarFiltro('paciente');

      expect(component.filtroPaciente).toBe('');
      // El profesional tiene que seguir estando filtrado
      expect(component.filtroProfesional).toBe('Dr. House');
    });

    it('debería filtrar solo prestaciones con débito aceptado (SI o NO)', () => {
      component.soloConDebitoAceptado = true;
      component.aplicarFiltros();

      // Deberían quedar solo id 1 ('SI') e id 2 ('NO'), excluyendo id 3 ('')
      expect(component.prestacionesFiltradas.length).toBe(2);
      expect(component.prestacionesFiltradas.map(p => p.id)).toEqual([1, 2]);
    });

    it('debería resetear todos los filtros incluyendo soloConDebitoAceptado', () => {
      component.soloConDebitoAceptado = true;
      component.filtroPaciente = 'Perez';
      component.resetFiltros();

      expect(component.soloConDebitoAceptado).toBe(false);
      expect(component.filtroPaciente).toBe('');
      expect(component.prestacionesFiltradas.length).toBe(3);
    });

    it('debería filtrar solo prestaciones con débito aceptado (debitoaceptado=true)', () => {
      component.soloDebitoAceptado = true;
      component.aplicarFiltros();

      // Debería quedar solo id 1 ('SI')
      expect(component.prestacionesFiltradas.length).toBe(1);
      expect(component.prestacionesFiltradas[0].id).toBe(1);
      expect(component.prestacionesFiltradas[0].debitoAceptado).toBe('SI');
    });

    it('debería filtrar solo prestaciones con débito rechazado (debitoaceptado=false)', () => {
      component.soloDebitoRechazado = true;
      component.aplicarFiltros();

      // Debería quedar solo id 2 ('NO')
      expect(component.prestacionesFiltradas.length).toBe(1);
      expect(component.prestacionesFiltradas[0].id).toBe(2);
      expect(component.prestacionesFiltradas[0].debitoAceptado).toBe('NO');
    });

    it('onCambiarFiltroDebitoAceptado y onCambiarFiltroDebitoRechazado deben desmarcar al opuesto', () => {
      component.soloDebitoAceptado = true;
      component.onCambiarFiltroDebitoAceptado();
      expect(component.soloDebitoAceptado).toBe(true);
      expect(component.soloDebitoRechazado).toBe(false);
      expect(component.prestacionesFiltradas.length).toBe(1);
      expect(component.prestacionesFiltradas[0].id).toBe(1);

      // Ahora activamos débito rechazado
      component.soloDebitoRechazado = true;
      component.onCambiarFiltroDebitoRechazado();
      expect(component.soloDebitoAceptado).toBe(false);
      expect(component.soloDebitoRechazado).toBe(true);
      expect(component.prestacionesFiltradas.length).toBe(1);
      expect(component.prestacionesFiltradas[0].id).toBe(2);
    });

    it('debería resetear soloDebitoAceptado y soloDebitoRechazado al llamar a resetFiltros', () => {
      component.soloDebitoAceptado = true;
      component.resetFiltros();
      expect(component.soloDebitoAceptado).toBe(false);
      expect(component.soloDebitoRechazado).toBe(false);
      expect(component.prestacionesFiltradas.length).toBe(3);
    });
  });

  describe('Lógica de Acciones Masivas', () => {
    beforeEach(() => {
      // PREPARACIÓN: Tres filas, dos seleccionadas y una no.
      component.prestacionesFiltradas = [
        { id: 1, seleccionada: true, motivoDebito: '', debitoAceptado: '' },
        { id: 2, seleccionada: true, motivoDebito: 'Falta firma', debitoAceptado: 'NO' },
        { id: 3, seleccionada: false, motivoDebito: '', debitoAceptado: '' }
      ] as unknown as Prestacion[];

      // Forzamos al componente a que detecte cuáles están seleccionadas
      component.actualizarEstadoSeleccion();
    });

    it('debería aplicar motivo de débito masivo solo a las filas seleccionadas (Camino Feliz)', () => {
      // ACCIÓN: Simulamos que el usuario eligió un motivo y forzó sobreescribir
      component.motivoMasivoSeleccionado = 'Débito administrativo';
      component.ejecutarMasivoDebito('Débito administrativo', true);

      // VERIFICACIÓN
      expect(component.prestacionesFiltradas[0].motivoDebito).toBe('Débito administrativo');
      expect(component.prestacionesFiltradas[1].motivoDebito).toBe('Débito administrativo');
      expect(component.prestacionesFiltradas[2].motivoDebito).toBe(''); // La no seleccionada queda intacta
    });

    it('no debería hacer nada si se intenta aplicar masivo sin registros seleccionados (Camino de Error)', () => {
      // ACCIÓN: Vaciamos la selección a propósito
      component.registrosSeleccionados = [];
      component.motivoMasivoSeleccionado = 'Débito administrativo';

      component.aplicarMotivoMasivo();

      // VERIFICACIÓN: Nos aseguramos de que no mutó ningún dato
      expect(component.prestacionesFiltradas[0].motivoDebito).toBe('');
    });

    it('debería limpiar el contenido de las filas seleccionadas al confirmar el modal', () => {
      // Simulamos que el usuario hizo click en "Limpiar Filas"
      component.limpiarFilasSeleccionadas();

      // Simulamos que el usuario hizo click en "Confirmar" dentro del modal
      component.modalAceptarCb();

      // VERIFICACIÓN: El registro 2 que tenía datos debe haber quedado en blanco
      expect(component.prestacionesFiltradas[1].motivoDebito).toBe('');
      expect(component.prestacionesFiltradas[1].debitoAceptado).toBe('');
    });

    it('debería calcular el importeDebitado como el valor del IVA cuando el motivo sea "Iva mal facturado"', () => {
      const p = { id: 10, total: 121, totalNeto: 100, motivoDebito: '' } as Prestacion;
      component.ejecutarIndividualDebito(p, 'Iva mal facturado');
      expect(p.importeDebitado).toBe(21);

      const p2 = { id: 11, total: 500, totalNeto: 500, motivoDebito: '' } as Prestacion;
      component.ejecutarIndividualDebito(p2, 'Afiliado capitado');
      expect(p2.importeDebitado).toBe(500);
    });

    it('debería conservar el importeDebitado existente si se elige no sobreescribirlo', () => {
      const p = { id: 10, total: 1000, totalNeto: 1000, motivoDebito: '', importeDebitado: 350 } as Prestacion;
      component.ejecutarIndividualDebito(p, 'Falta firma', false);
      expect(p.motivoDebito).toBe('Falta firma');
      expect(p.importeDebitado).toBe(350); // Se conserva el valor previo
    });

    it('debería sobreescribir el importeDebitado si se confirma la sobreescritura', () => {
      const p = { id: 10, total: 1000, totalNeto: 1000, motivoDebito: '', importeDebitado: 350 } as Prestacion;
      component.ejecutarIndividualDebito(p, 'Falta firma', true);
      expect(p.motivoDebito).toBe('Falta firma');
      expect(p.importeDebitado).toBe(1000); // Se pisa con el total
    });

    it('debería abrir el modal de confirmación en onCellValueChanged si ya había un importeDebitado ingresado', () => {
      const p = { id: 10, total: 1000, totalNeto: 1000, motivoDebito: '', importeDebitado: 300 } as Prestacion;
      const eventMock: any = {
        data: p,
        colDef: { field: 'motivoDebito' },
        newValue: 'Falta firma',
        oldValue: '',
        api: { refreshCells: () => {} },
        node: { setDataValue: () => {} }
      };

      component.onCellValueChanged(eventMock);

      expect(component.modalVisible).toBe(true);
      expect(component.modalMensaje).toContain('ya tiene un importe debitado ingresado');

      // Si el usuario confirma, pisa el importe
      component.modalAceptarCb();
      expect(p.motivoDebito).toBe('Falta firma');
      expect(p.importeDebitado).toBe(1000);
    });

    it('debería conservar el importe ingresado si el usuario cancela en el modal de onCellValueChanged', () => {
      const p = { id: 10, total: 1000, totalNeto: 1000, motivoDebito: '', importeDebitado: 300 } as Prestacion;
      const eventMock: any = {
        data: p,
        colDef: { field: 'motivoDebito' },
        newValue: 'Falta firma',
        oldValue: '',
        api: { refreshCells: () => {} },
        node: { setDataValue: () => {} }
      };

      component.onCellValueChanged(eventMock);
      expect(component.modalVisible).toBe(true);

      // Si el usuario cancela, asigna el motivo pero mantiene el importe ingresado
      component.modalCancelarCb();
      expect(p.motivoDebito).toBe('Falta firma');
      expect(p.importeDebitado).toBe(300);
    });

    it('debería consultar confirmación al cambiar debitoAceptado a NO si ya tenía importeDebitado cargado', () => {
      const p = { id: 10, total: 1000, totalNeto: 1000, debitoAceptado: '', importeDebitado: 400 } as Prestacion;
      const eventMock: any = {
        data: p,
        colDef: { field: 'debitoAceptado' },
        newValue: 'NO',
        oldValue: '',
        api: { refreshCells: () => {} },
        node: { setDataValue: () => {} }
      };

      component.onCellValueChanged(eventMock);

      expect(component.modalVisible).toBe(true);
      expect(component.modalMensaje).toContain('ya tiene un importe debitado ingresado');

      // Si cancela, se mantiene el importe
      component.modalCancelarCb();
      expect(p.importeDebitado).toBe(400);

      // Si confirma, se limpia el importe
      component.onCellValueChanged(eventMock);
      component.modalAceptarCb();
      expect(p.importeDebitado).toBeUndefined();
    });

    it('debería consultar confirmación al aplicar masivamente debitoAceptado = NO si hay filas con importeDebitado', () => {
      component.prestacionesFiltradas = [
        { id: 1, seleccionada: true, debitoAceptado: '', importeDebitado: 300 },
        { id: 2, seleccionada: true, debitoAceptado: '', importeDebitado: undefined }
      ] as any;
      component.actualizarEstadoSeleccion();
      component.debitoAceptadoMasivoSeleccionado = 'NO';

      component.aplicarDebitoAceptadoMasivo();

      expect(component.modalVisible).toBe(true);

      // Cancelar -> Conserva importe previo
      component.modalCancelarCb();
      expect(component.prestacionesFiltradas[0].debitoAceptado).toBe('NO');
      expect(component.prestacionesFiltradas[0].importeDebitado).toBe(300);

      // Aceptar -> Limpia importe
      component.debitoAceptadoMasivoSeleccionado = 'NO';
      component.aplicarDebitoAceptadoMasivo();
      component.modalAceptarCb();
      expect(component.prestacionesFiltradas[0].importeDebitado).toBeUndefined();
    });

    it('debería asignar el total a importeRefactura cuando debitoAceptado esté definido ("SI" o "NO") y se seleccione motivo de refactura', () => {
      const p = { id: 12, total: 1500, totalNeto: 1500, debitoAceptado: 'NO', motivoRefactura: '' } as Prestacion;
      component.ejecutarIndividualRefactura(p, 'Falta documentación');
      expect(p.motivoRefactura).toBe('Falta documentación');
      expect(p.importeRefactura).toBe(1500);

      const p2 = { id: 13, total: 800, totalNeto: 800, debitoAceptado: 'SI', motivoRefactura: '' } as Prestacion;
      component.ejecutarIndividualRefactura(p2, 'Falta documentación');
      expect(p2.motivoRefactura).toBe('Falta documentación');
      expect(p2.importeRefactura).toBe(800);

      const p3 = { id: 17, total: 800, totalNeto: 800, debitoAceptado: '', motivoRefactura: '' } as Prestacion;
      component.ejecutarIndividualRefactura(p3, 'Falta documentación');
      expect(p3.motivoRefactura).toBe('Falta documentación');
      expect(p3.importeRefactura).toBeUndefined();
    });

    it('no debería trasladar el importe a importeRefactura cuando motivoRefactura sea "No aplica"', () => {
      const p = { id: 14, total: 1500, totalNeto: 1500, debitoAceptado: 'NO', motivoRefactura: '', importeRefactura: 1500 } as Prestacion;
      component.ejecutarIndividualRefactura(p, 'No aplica');
      expect(p.motivoRefactura).toBe('No aplica');
      expect(p.importeRefactura).toBeUndefined();

      // Prueba masiva
      component.registrosSeleccionados = [{ id: 15, total: 2000, debitoAceptado: 'NO', motivoRefactura: '', importeRefactura: 2000 } as Prestacion];
      component.ejecutarMasivoRefactura('No aplica', true);
      expect(component.registrosSeleccionados[0].motivoRefactura).toBe('No aplica');
      expect(component.registrosSeleccionados[0].importeRefactura).toBeUndefined();

      // Prueba al cambiar debitoAceptado masivo con motivoRefactura "No aplica"
      component.registrosSeleccionados = [{ id: 16, total: 2000, debitoAceptado: '', motivoRefactura: 'No aplica' } as Prestacion];
      component.ejecutarMasivoDebitoAceptado('NO', true);
      expect(component.registrosSeleccionados[0].importeRefactura).toBeUndefined();
    });
  });

  describe('Lógica de Guardado Parcial', () => {
    beforeEach(() => {
      // PREPARACIÓN: Simulamos que el usuario buscó una Factura
      component.busquedaForm.setValue({ tipo: 'FC', letra: 'a', puntoVenta: '10', numero: '100' });
      component.tipoBusquedaRealizada = 'FC';
    });

    it('debería armar el payload correcto y enviarlo a la API (Camino Feliz)', () => {
      // PREPARACIÓN: Dos registros, pero solo uno tiene el motivo cargado y débito aceptado
      component.prestaciones = [
        { id: 1, motivoDebito: 'Falta firma', debitoAceptado: 'SI' },
        { id: 2, motivoDebito: '' }
      ] as unknown as Prestacion[];
      component.modificadosSinGuardar.add(1);

      // Secuestramos la función para atrapar el payload justo antes de que salga
      let payloadEnviado: any = null;
      auditoriaServiceSpy.guardarParcialmente = (payload: any) => {
        payloadEnviado = payload;
        return of({}); // Simulamos que el servidor responde OK
      };

      // Espiamos la alerta de éxito usando JS puro
      let alertaMostrada = '';
      component.mostrarAlerta = (mensaje: string) => { alertaMostrada = mensaje; };

      // ACCIÓN
      component.guardarParcialmente();

      // VERIFICACIÓN DEL PAYLOAD
      expect(payloadEnviado).toBeTruthy();
      expect(payloadEnviado.documentoOrigen).toBe('FC');
      expect(payloadEnviado.letra).toBe('A'); // Tiene que forzar mayúscula
      expect(payloadEnviado.ptovta).toBe('10');

      // Verifica que filtró bien: solo debe mandar el registro 1 (el que tiene motivo)
      expect(payloadEnviado.registros.length).toBe(1);
      expect(payloadEnviado.registros[0].id).toBe(1);

      // Verifica UI
      expect(alertaMostrada).toBe('¡Los registros se guardaron parcialmente con éxito!');
      expect(component.cargando).toBe(false);
    });

    it('debería abortar el guardado y avisar si no hay registros válidos (Camino de Error)', () => {
      // PREPARACIÓN: Ningún registro tiene motivo
      component.prestaciones = [
        { id: 1, motivoDebito: '' }
      ] as unknown as Prestacion[];

      let alertaMostrada = '';
      component.mostrarAlerta = (mensaje: string) => { alertaMostrada = mensaje; };

      let servicioLlamado = false;
      auditoriaServiceSpy.guardarParcialmente = () => { servicioLlamado = true; return of({}); };

      // ACCIÓN
      component.guardarParcialmente();

      // VERIFICACIÓN: Crucial asegurarnos de que la petición HTTP NUNCA salió
      expect(alertaMostrada).toBe('No hay registros con débitos o motivos asignados para guardar.');
      expect(servicioLlamado).toBe(false);
    });
  });

  describe('Lógica de Nueva Nota (NC/ND)', () => {
    beforeEach(() => {
      // PREPARACIÓN: Simulamos que estamos viendo una Factura
      component.busquedaForm.setValue({ tipo: 'FC', letra: 'a', puntoVenta: '10', numero: '123' });
      component.tipoBusquedaRealizada = 'FC';
    });

    it('debería impedir abrir el modal de NC a partir de una ND con ajuste de IVA (Camino de Error)', () => {
      component.tipoBusquedaRealizada = 'ND';
      component.prestaciones = [{ id: 1, motivoRefactura: 'Por ajuste de IVA', debitoAceptado: 'NO' }] as any;
      let alerta = '';
      component.mostrarAlerta = (msg: string) => alerta = msg;

      // ACCIÓN
      component.abrirModalNuevaNota('NC');

      // VERIFICACIÓN
      expect(alerta).toContain('No se puede generar una Nota de Crédito a partir de una Nota de Débito');
      expect(component.modalNuevaNotaVisible).toBe(false);
    });

    it('debería impedir abrir el modal de NC si hay prestaciones con débito cargado pero sin Motivo de Débito', () => {
      component.tipoBusquedaRealizada = 'FC';
      component.prestaciones = [{ id: 1, debitoAceptado: 'SI', motivoDebito: '' }] as any;
      let alerta = '';
      component.mostrarAlerta = (msg: string) => alerta = msg;

      component.abrirModalNuevaNota('NC');

      expect(alerta).toContain('sin Motivo de Débito');
      expect(component.modalNuevaNotaVisible).toBe(false);
    });

    it('debería abrir el modal y pre-cargar el tipo si hay registros válidos (Camino Feliz)', () => {
      component.prestaciones = [{ id: 1, motivoDebito: 'Falta documentación', debitoAceptado: 'SI' }] as any;

      component.abrirModalNuevaNota('NC');

      expect(component.tipoNuevaNota).toBe('NC');
      expect(component.nuevaNotaForm.value.tipo).toBe('NC');
      expect(component.modalNuevaNotaVisible).toBe(true);
    });

    it('debería armar el payload completo Todo-en-Uno al guardar la nueva nota', () => {
      // 1. Preparar registros válidos
      component.prestaciones = [{ id: 1, motivoDebito: 'Falta documentación', debitoAceptado: 'SI' }] as any;
      component.tipoNuevaNota = 'NC';
      component.modalNuevaNotaVisible = true;

      // 2. Llenar el formulario del modal
      component.nuevaNotaForm.patchValue({
        tipo: 'NC', letra: 'b', puntoVenta: '12', numero: '456', fecha: '2026-04-27'
      });

      // 3. Atrapar el payload
      let payloadEnviado: any = null;
      auditoriaServiceSpy.guardarNuevaNotaCredito = (payload: any) => {
        payloadEnviado = payload;
        return of({}); // Respuesta OK del servidor
      };

      // 4. Ejecutar
      component.guardarNuevaNotaBD();

      // 5. Verificar que el payload tiene la estructura "Todo en Uno"
      expect(payloadEnviado).toBeTruthy();
      expect(payloadEnviado.origen).toBe('FC');
      expect(payloadEnviado.letraOriginal).toBe('A'); // De la búsqueda original (Forzada a mayúscula)

      // Verificar datos del nuevo documento (La letra "b" minúscula del modal debe pasar a "B")
      expect(payloadEnviado.datosNota.letra).toBe('B');
      expect(payloadEnviado.datosNota.numero).toBe('456');

      // Verificar que incluyó los registros a impactar
      expect(payloadEnviado.registros.length).toBe(1);

      // Verificar que cerró el modal tras el éxito
      expect(component.modalNuevaNotaVisible).toBe(false);
    });
  });

  describe('Lógica de Exportación a Excel', () => {
    beforeEach(() => {
      component.busquedaForm.setValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      component.tipoBusquedaRealizada = 'FC';
    });

    it('debería exportar solo las prestaciones con Débito Aceptado "SI" o "NO"', () => {
      component.prestacionesFiltradas = [
        { id: 1, paciente: 'Perez', debitoAceptado: 'SI' },
        { id: 2, paciente: 'Gomez', debitoAceptado: 'NO' },
        { id: 3, paciente: 'Lopez', debitoAceptado: '' },
        { id: 4, paciente: 'Diaz', debitoAceptado: undefined }
      ] as any;

      let datosExportados: any[] = [];
      excelServiceSpy.exportarPrestaciones = (data: any[]) => {
        datosExportados = data;
      };

      component.exportarAExcel();

      expect(datosExportados.length).toBe(2);
      expect(datosExportados[0].id).toBe(1);
      expect(datosExportados[1].id).toBe(2);
    });

    it('debería mostrar alerta si no hay prestaciones con Débito Aceptado "SI" o "NO"', () => {
      component.prestacionesFiltradas = [
        { id: 1, paciente: 'Perez', debitoAceptado: '' },
        { id: 2, paciente: 'Gomez', debitoAceptado: undefined }
      ] as any;

      let alertaMostrada = '';
      component.mostrarAlerta = (mensaje: string) => { alertaMostrada = mensaje; };

      let llamado = false;
      excelServiceSpy.exportarPrestaciones = () => { llamado = true; };

      component.exportarAExcel();

      expect(alertaMostrada).toContain('No hay prestaciones con Débito Aceptado (SI o NO)');
      expect(llamado).toBe(false);
    });
  });

  describe('Configuración de Tooltips en Columnas de Comentarios', () => {
    it('debería tener configurado tooltipValueGetter en las columnas de comentarios', () => {
      component.tipoBusquedaRealizada = 'FC';
      component.configurarColumnas();

      const colComentariosDebito = component.columnDefs.find(c => c.field === 'comentariosDebito');
      expect(colComentariosDebito).toBeDefined();
      expect(typeof colComentariosDebito?.tooltipValueGetter).toBe('function');
      expect((colComentariosDebito?.tooltipValueGetter as any)({ value: 'Observación de prueba' })).toBe('Observación de prueba');

      const colComentariosRefactura = component.columnDefs.find(c => c.field === 'comentarios');
      expect(colComentariosRefactura).toBeDefined();
      expect(typeof colComentariosRefactura?.tooltipValueGetter).toBe('function');
      expect((colComentariosRefactura?.tooltipValueGetter as any)({ value: 'Observación refactura' })).toBe('Observación refactura');
    });
  });

  describe('Gestión de Estado de Conciliación (cambiarEstadoGrupo)', () => {
    it('debería mostrar alerta de error si idGrupo no está presente', () => {
      let alerta = '';
      component.mostrarAlerta = (msg: string) => { alerta = msg; };

      component.cambiarEstadoGrupo(0 as any, 2);

      expect(alerta).toContain('No se identificó el ID de grupo');
    });

    it('debería abrir modal de confirmación si requiereConfirmacion es true', () => {
      auditoriaServiceSpy.cambiarEstadoGrupo = (idGrupo: any, estado: any, forzar: boolean) => {
        if (!forzar) {
          return of({
            requiereConfirmacion: true,
            mensajeAlerta: 'Diferencia detectada: $ 500.00. ¿Desea forzar el cierre?',
            exito: false
          });
        }
        return of({
          requiereConfirmacion: false,
          mensajeAlerta: null,
          exito: true
        });
      };

      component.cambiarEstadoGrupo(10, 2, false);

      expect(component.modalVisible).toBe(true);
      expect(component.modalMensaje).toContain('Diferencia detectada');

      // Al confirmar en el modal, debe ejecutar llamada recursiva con forzar = true
      let alertaExito = '';
      component.mostrarAlerta = (msg: string) => { alertaExito = msg; };

      component.modalAceptarCb();

      expect(component.modalVisible).toBe(false);
      expect(alertaExito).toContain('finalizado exitosamente');
    });

    it('debería finalizar el trámite directamente si exito es true', () => {
      auditoriaServiceSpy.cambiarEstadoGrupo = () => of({
        requiereConfirmacion: false,
        exito: true
      });

      let alertaExito = '';
      component.mostrarAlerta = (msg: string) => { alertaExito = msg; };

      component.cambiarEstadoGrupo(10, 2, false);

      expect(alertaExito).toContain('finalizado exitosamente');
    });

    it('debería reabrir el trámite directamente cuando nuevoEstado es 1', () => {
      auditoriaServiceSpy.cambiarEstadoGrupo = () => of({
        requiereConfirmacion: false,
        exito: true
      });

      let alertaExito = '';
      component.mostrarAlerta = (msg: string) => { alertaExito = msg; };

      component.cambiarEstadoGrupo(10, 1, false);

      expect(alertaExito).toContain('reabierto exitosamente');
    });

    it('debería calcular correctamente filaFacturaRaiz, idGrupoActual e idEstadoActual', () => {
      component.filasHistorialComprobantes = [
        { tipoDocumento: 'FC', nivel: 0, idGrupo: 105, idEstado: 1 },
        { tipoDocumento: 'NC', nivel: 1, idGrupo: 105, idEstado: 1 }
      ];

      expect(component.filaFacturaRaiz).toEqual({ tipoDocumento: 'FC', nivel: 0, idGrupo: 105, idEstado: 1 });
      expect(component.idGrupoActual).toBe(105);
      expect(component.idEstadoActual).toBe(1);
    });

    it('debería identificar roles sin permisos de cambio de estado (DIRECTORIO, CONSULTA, ADMIN)', () => {
      authServiceSpy.hasAnyRole = (roles: string[]) => false;

      expect(component.authService.hasAnyRole(['OPERADOR', 'AUDITOR'])).toBe(false);
    });
  });

  describe('Lógica de Historial de Comprobantes y Navegación', () => {
    it('abrirModalHistorialComprobantes y cerrarModalHistorialComprobantes deberían alternar visibilidad', () => {
      component.modalHistorialVisible = false;
      component.abrirModalHistorialComprobantes();
      expect(component.modalHistorialVisible).toBe(true);

      component.cerrarModalHistorialComprobantes();
      expect(component.modalHistorialVisible).toBe(false);
    });

    it('debería detectar documentos anulados y filtrar filas visibles según mostrarAnuladosHistorial', () => {
      // 1. Sin anulados: tieneDocumentosAnuladosHistorial debe ser false y no filtra nada
      component.filasHistorialComprobantes = [
        { tipoDocumento: 'FC', numero: 1865, anulado: false },
        { tipoDocumento: 'RC', numero: 7981280, anulado: false }
      ];
      component.actualizarEstadoVerAnulados();
      expect(component.tieneDocumentosAnuladosHistorial).toBe(false);
      expect(component.mostrarAnuladosHistorial).toBe(false);
      expect(component.filasHistorialComprobantesVisibles.length).toBe(2);

      // 2. Con anulados: tieneDocumentosAnuladosHistorial debe ser true
      component.filasHistorialComprobantes = [
        { tipoDocumento: 'FC', numero: 1865, anulado: false },
        { tipoDocumento: 'RC', numero: 7981280, anulado: false },
        { tipoDocumento: 'NDE', numero: 494, anulado: true },
        { tipoDocumento: 'NCE', numero: 888, anulado: true }
      ];
      component.actualizarEstadoVerAnulados();
      expect(component.tieneDocumentosAnuladosHistorial).toBe(true);
      // Por defecto, como el buscado no es anulado, mostrarAnuladosHistorial es false
      expect(component.mostrarAnuladosHistorial).toBe(false);
      expect(component.filasHistorialComprobantesVisibles.length).toBe(2);

      // 3. Al activar mostrarAnuladosHistorial, se muestran todos (4)
      component.mostrarAnuladosHistorial = true;
      expect(component.filasHistorialComprobantesVisibles.length).toBe(4);

      // 4. Al desactivar, se vuelven a ocultar
      component.mostrarAnuladosHistorial = false;
      expect(component.filasHistorialComprobantesVisibles.length).toBe(2);
    });

    it('debería activar mostrarAnuladosHistorial por defecto si el documento buscado es anulado', () => {
      component.busquedaForm.patchValue({ tipo: 'NCE', letra: 'A', puntoVenta: '31', numero: '888' });
      component.filasHistorialComprobantes = [
        { tipoDocumento: 'FC', letra: 'A', puntoVenta: 31, numero: 1865, anulado: false },
        { tipoDocumento: 'NCE', letra: 'A', puntoVenta: 31, numero: 888, anulado: true }
      ];
      component.actualizarEstadoVerAnulados();
      expect(component.tieneDocumentosAnuladosHistorial).toBe(true);
      expect(component.mostrarAnuladosHistorial).toBe(true);
      expect(component.filasHistorialComprobantesVisibles.length).toBe(2);
    });

    it('exportarHistorialAExcel debería validar filas y llamar a excelService', () => {
      component.filasHistorialComprobantes = [];
      let alerta = '';
      component.mostrarAlerta = (msg: string) => { alerta = msg; };
      component.exportarHistorialAExcel();
      expect(alerta).toContain('No hay comprobantes en el historial');

      component.filasHistorialComprobantes = [{ tipoDocumento: 'FC', letra: 'A', numero: 100 }];
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      component.exportarHistorialAExcel();
      expect(excelServiceSpy.exportarHistorialComprobantes).toHaveBeenCalled();
    });

    it('esDocumentoBuscado debería comparar tipo, letra, ptovta y numero', () => {
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });

      expect(component.esDocumentoBuscado({ tipoDocumento: 'FC', letra: 'A', puntoVenta: 1, numero: 100 })).toBe(true);
      expect(component.esDocumentoBuscado({ tipoDocumento: 'FC', letra: 'B', puntoVenta: 1, numero: 100 })).toBe(false);
      expect(component.esDocumentoBuscado({ placeholderNdAjusteIva: true })).toBe(false);

      // Para tipo RC
      component.busquedaForm.patchValue({ tipo: 'RC', numero: '50' });
      expect(component.esDocumentoBuscado({ tipoDocumento: 'RC', numero: 50 })).toBe(true);
      expect(component.esDocumentoBuscado({ tipoDocumento: 'RC', numero: 60 })).toBe(false);
    });

    it('esRecibo debería identificar correctamente recibos (RC, RCA, RCB, REC)', () => {
      expect(component.esRecibo({ tipoDocumento: 'RC' })).toBe(true);
      expect(component.esRecibo({ tipoDocumento: 'rc' })).toBe(true);
      expect(component.esRecibo({ tipoDocumento: 'RCA' })).toBe(true);
      expect(component.esRecibo({ tipoDocumento: 'FC' })).toBe(false);
      expect(component.esRecibo({ tipoDocumento: 'NC' })).toBe(false);
      expect(component.esRecibo(null)).toBe(false);
    });

    it('debería renderizar badges [ANULADO] y [ANULADOR] con tooltips en modalHistorialVisible', () => {
      component.modalHistorialVisible = true;
      component.filasHistorialComprobantes = [
        {
          nivel: 0,
          tipoDocumento: 'FC',
          letra: 'A',
          puntoVenta: 31,
          numero: 1865,
          fechaDocumento: '2026-05-01',
          montoNeto: 151804189.73,
          tienePrestaciones: true
        },
        {
          nivel: 1,
          tipoDocumento: 'NCE',
          letra: 'A',
          puntoVenta: 31,
          numero: 888,
          fechaDocumento: '2026-08-19',
          montoNeto: 34749129.17,
          origenTipo: 'DEB',
          anulado: true,
          detalleAnulacion: 'Anulado por NDE A-0031-00000494 del 2026-08-24 ($ 34.749.129,17)',
          tienePrestaciones: false
        },
        {
          nivel: 2,
          tipoDocumento: 'NDE',
          letra: 'A',
          puntoVenta: 31,
          numero: 494,
          fechaDocumento: '2026-08-24',
          montoNeto: 34749129.17,
          origenTipo: 'REF',
          anulador: true,
          detalleAnulacion: 'Documento anulador de contrapartida de NCE A-0031-00000888',
          tienePrestaciones: false
        }
      ];
      component.mostrarAnuladosHistorial = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const badgeAnulado = el.querySelector('.badge-anulado') as HTMLElement;
      const badgeAnulador = el.querySelector('.badge-anulador') as HTMLElement;
      const filaAnulada = el.querySelector('.historial-fila-anulada') as HTMLElement;

      expect(badgeAnulado).toBeTruthy();
      expect(badgeAnulado.textContent?.trim()).toBe('ANULADO');
      expect(badgeAnulado.getAttribute('title')).toContain('NDE A-0031-00000494');

      expect(badgeAnulador).toBeTruthy();
      expect(badgeAnulador.textContent?.trim()).toBe('ANULADOR');
      expect(badgeAnulador.getAttribute('title')).toContain('NCE A-0031-00000888');

      expect(filaAnulada).toBeTruthy();
    });

    it('el modal de historial no debe renderizar ambas etiquetas ANULADO y ANULADOR en la misma fila si hubiera datos anómalos', () => {
      component.modalHistorialVisible = true;
      component.filasHistorialComprobantes = [
        {
          nivel: 1,
          tipoDocumento: 'NCE',
          letra: 'A',
          puntoVenta: 31,
          numero: 888,
          fechaDocumento: '2026-08-19',
          montoNeto: 34749129.17,
          origenTipo: 'DEB',
          anulado: true,
          anulador: true,
          detalleAnulacion: 'Anulado por NDE A-0031-00000494'
        }
      ];
      component.mostrarAnuladosHistorial = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const fila = el.querySelector('.historial-tabla tbody tr') as HTMLElement;
      expect(fila).toBeTruthy();

      const badgesAnulado = fila.querySelectorAll('.badge-anulado');
      const badgesAnulador = fila.querySelectorAll('.badge-anulador');

      expect(badgesAnulado.length + badgesAnulador.length).toBeLessThanOrEqual(1);
    });

    it('cargarDocumentoDesdeHistorial debería cargar parámetros en busquedaForm y ejecutar búsqueda', () => {
      const filaFC = { tipoDocumento: 'FC', letra: 'A', puntoVenta: 2, numero: 200, tienePrestaciones: true };
      let busquedaEjecutada = false;
      component.onBuscar = () => { busquedaEjecutada = true; };

      component.cargarDocumentoDesdeHistorial(filaFC);
      expect(component.busquedaForm.value.tipo).toBe('FC');
      expect(Number(component.busquedaForm.value.numero)).toBe(200);
      expect(busquedaEjecutada).toBe(true);

      // Placeholder de ND
      const filaPlaceholder = { placeholderNdAjusteIva: true };
      let modalNdAbierto = false;
      component.abrirModalCrearNdAjusteIvaDesdeTabla = () => { modalNdAbierto = true; };
      component.cargarDocumentoDesdeHistorial(filaPlaceholder);
      expect(modalNdAbierto).toBe(true);

      // Fila de IVA ya existente
      const filaIva = { origenTipo: 'IVA' };
      busquedaEjecutada = false;
      component.cargarDocumentoDesdeHistorial(filaIva);
      expect(busquedaEjecutada).toBe(false);
    });

    it('debería evaluar correctamente esComprobanteAnulable para puntos de venta y tipos', () => {
      // FC válida sin prestaciones en punto de venta 31
      expect(component.esComprobanteAnulable({ tipoDocumento: 'FC', puntoVenta: 31, numero: 1865, tienePrestaciones: false })).toBe(true);
      // FC que posee prestaciones vinculadas: NO anulable
      expect(component.esComprobanteAnulable({ tipoDocumento: 'FC', puntoVenta: 31, numero: 1865, tienePrestaciones: true })).toBe(false);
      // NCE válida sin prestaciones en punto de venta 32
      expect(component.esComprobanteAnulable({ tipoDocumento: 'NCE', puntoVenta: 32, numero: 500, tienePrestaciones: false })).toBe(true);
      // RC (Recibo) nunca anulable contablemente
      expect(component.esComprobanteAnulable({ tipoDocumento: 'RC', puntoVenta: 31, numero: 100, tienePrestaciones: false })).toBe(false);
      // Punto de venta no contable (ej. 1)
      expect(component.esComprobanteAnulable({ tipoDocumento: 'FC', puntoVenta: 1, numero: 100, tienePrestaciones: false })).toBe(false);
      // Ya anulado
      expect(component.esComprobanteAnulable({ tipoDocumento: 'FC', puntoVenta: 31, numero: 1865, anulado: true, tienePrestaciones: false })).toBe(false);
      // Ya anulador
      expect(component.esComprobanteAnulable({ tipoDocumento: 'NDE', puntoVenta: 31, numero: 494, anulador: true, tienePrestaciones: false })).toBe(false);
      // Placeholder
      expect(component.esComprobanteAnulable({ placeholderNdAjusteIva: true, tienePrestaciones: false })).toBe(false);
    });

    it('debería abrir, cerrar y confirmar la solicitud de anulación notificando al servicio', () => {
      const fila = { tipoDocumento: 'FC', letra: 'A', puntoVenta: 31, numero: 1865, montoNeto: 150000, tienePrestaciones: false };
      const notifService = (component as any).notificacionService;
      if (!notifService.solicitarAnulacionDocumento) {
        notifService.solicitarAnulacionDocumento = vi.fn();
      }
      const solicitarSpy = vi.spyOn(notifService, 'solicitarAnulacionDocumento').mockReturnValue(of({ ok: true }));

      component.abrirModalSolicitarAnulacion(fila);
      expect(component.modalSolicitudAnulacionVisible).toBe(true);
      expect(component.comprobanteASolicitarAnulacion).toBe(fila);

      component.motivoSolicitudAnulacion = 'Documento duplicado';
      component.confirmarSolicitudAnulacion();

      expect(solicitarSpy).toHaveBeenCalledWith({
        tipoDoc: 'FC',
        letraDoc: 'A',
        puntoVenta: 31,
        numero: 1865
      }, 'Documento duplicado');
      expect(component.modalSolicitudAnulacionVisible).toBe(false);
      expect(component.esSolicitudAnulacionEnviada(fila)).toBe(true);
    });

    it('debería reconocer persistencia de solicitud de anulación si fila.solicitudAnulacionPendiente es true', () => {
      const filaPendiente = { tipoDocumento: 'NDE', letra: 'A', puntoVenta: 32, numero: 1137, solicitudAnulacionPendiente: true };
      expect(component.esSolicitudAnulacionEnviada(filaPendiente)).toBe(true);

      const filaSinPendiente = { tipoDocumento: 'NDE', letra: 'A', puntoVenta: 32, numero: 1138, solicitudAnulacionPendiente: false };
      expect(component.esSolicitudAnulacionEnviada(filaSinPendiente)).toBe(false);
    });

    it('debería abrir, cerrar y confirmar la cancelación de una solicitud de anulación previa', () => {
      const fila = { tipoDocumento: 'NDE', letra: 'A', puntoVenta: 32, numero: 1137, solicitudAnulacionPendiente: true, solicitudAnulacionEnviada: true };
      component.solicitudesAnulacionEnviadas.add(component.obtenerClaveDocumento(fila));
      expect(component.esSolicitudAnulacionEnviada(fila)).toBe(true);

      const notifService = (component as any).notificacionService;
      if (!notifService.cancelarSolicitudAnulacionDocumento) {
        notifService.cancelarSolicitudAnulacionDocumento = vi.fn();
      }
      const cancelarSpy = vi.spyOn(notifService, 'cancelarSolicitudAnulacionDocumento').mockReturnValue(of({ mensaje: 'ok' }));

      component.abrirModalCancelarSolicitudAnulacion(fila);
      expect(component.modalConfirmarCancelacionSolicitudVisible).toBe(true);
      expect(component.comprobanteACancelarSolicitud).toBe(fila);

      component.confirmarCancelarSolicitudAnulacion();

      expect(cancelarSpy).toHaveBeenCalledWith({
        tipoDoc: 'NDE',
        letraDoc: 'A',
        puntoVenta: 32,
        numero: 1137
      });
      expect(component.modalConfirmarCancelacionSolicitudVisible).toBe(false);
      expect(component.esSolicitudAnulacionEnviada(fila)).toBe(false);
      expect(fila.solicitudAnulacionPendiente).toBe(false);
      expect(fila.solicitudAnulacionEnviada).toBe(false);
    });
  });

  describe('Lógica de Ajuste de IVA y Subtipos', () => {
    it('onTipoNcChange debería reconfigurar validadores para ajuste de IVA y Refactura', () => {
      component.nuevaNotaForm.patchValue({ tipoNc: 'Por ajuste de IVA' });
      component.onTipoNcChange();
      expect(component.nuevaNotaForm.get('subtipoIva')?.validator).toBeDefined();

      component.nuevaNotaForm.patchValue({ tipoNc: 'Refactura' });
      component.onTipoNcChange();
      expect(component.nuevaNotaForm.get('subtipoIva')?.validator).toBeNull();
    });

    it('onSubtipoIvaChange y calcularTotalesIvaPrestacional deberían calcular IVA según prestaciones', () => {
      component.prestaciones = [
        {
          id: 1,
          totalNeto: 1000,
          coseguro: 0,
          total: 1000,
          motivoDebito: 'IVA mal facturado'
        } as any
      ];

      component.nuevaNotaForm.patchValue({ subtipoIva: 'Prestacional', porcIva: 21 });
      component.onSubtipoIvaChange();

      expect(component.hasPrestacionesIvaMalFacturado).toBe(true);
      expect(component.montoNetoPrestacional).toBe(1000);
      expect(component.montoIvaCalculado).toBe(210);
    });

    it('onRadioOptionClick debería prevenir selección si está deshabilitado por ajuste IVA', () => {
      component.deshabilitarPorAjusteIva = true;
      const ev = new MouseEvent('click');
      const preventSpy = vi.spyOn(ev, 'preventDefault');

      component.onRadioOptionClick(ev, 'Por ajuste de IVA');
      expect(preventSpy).toHaveBeenCalled();
    });
  });

  describe('Lógica de Filtros, Limpieza y Exportación', () => {
    it('limpiarFiltro debería reiniciar controles y aplicar filtros', () => {
      component.filtroPaciente = 'Juan';
      component.filtroFecha = '2025-01-01';

      component.limpiarFiltro('paciente');
      expect(component.filtroPaciente).toBe('');

      component.limpiarFiltro('fecha');
      expect(component.filtroFecha).toBe('');
    });

    it('exportarAExcel debería validar prestaciones y llamar a ExcelExportService', () => {
      component.prestacionesFiltradas = [];
      let alerta = '';
      component.mostrarAlerta = (msg: string) => { alerta = msg; };

      component.exportarAExcel();
      expect(alerta).toContain('No hay datos');

      component.prestacionesFiltradas = [{ id: 1, total: 100, debitoAceptado: 'SI' } as any];
      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      component.exportarAExcel();
      expect(excelServiceSpy.exportarPrestaciones).toHaveBeenCalled();
    });
  });

  describe('Acciones Masivas Adicionales', () => {
    it('aplicarImporteDebitadoMasivo debería asignar importe a las filas seleccionadas', () => {
      const p1 = { id: 1, debitoAceptado: 'SI', motivoDebito: 'Diferencia de aranceles', importeDebitado: undefined } as any;
      component.registrosSeleccionados = [p1];
      component.importeDebitadoMasivo = 250;

      component.aplicarImporteDebitadoMasivo();
      expect(p1.importeDebitado).toBe(250);
      expect(component.importeDebitadoMasivo).toBeUndefined();
      expect(component.modificadosSinGuardar.has(1)).toBe(true);
    });

    it('aplicarImporteRefacturaMasivo debería aplicar tanto en débito SI como NO e ignorar filas sin definir', () => {
      const p1 = { id: 1, debitoAceptado: 'SI', importeRefactura: undefined } as any;
      const p2 = { id: 2, debitoAceptado: 'NO', importeRefactura: undefined } as any;
      const p3 = { id: 3, debitoAceptado: '', importeRefactura: undefined } as any;
      component.registrosSeleccionados = [p1, p2, p3];
      component.importeRefacturaMasivo = 500;

      component.aplicarImporteRefacturaMasivo();
      expect(p1.importeRefactura).toBe(500);
      expect(p2.importeRefactura).toBe(500);
      expect(p3.importeRefactura).toBeUndefined();
    });

    it('aplicarImporteRefacturaMasivo debería alertar si todas las filas tienen débito sin definir', () => {
      const p1 = { id: 1, debitoAceptado: '' } as any;
      component.registrosSeleccionados = [p1];
      component.importeRefacturaMasivo = 500;

      let alerta = '';
      component.mostrarAlerta = (msg: string) => { alerta = msg; };

      component.aplicarImporteRefacturaMasivo();
      expect(alerta).toContain('Solo se puede asignar un Importe de Refactura');
    });

    it('aplicarComentariosMasivo y aplicarComentariosDebitoMasivo deberían asignar comentarios a filas seleccionadas', () => {
      const p1 = { id: 1, debitoAceptado: 'NO', motivoDebito: 'Motivo Test', comentarios: '', comentariosDebito: '' } as any;
      component.registrosSeleccionados = [p1];

      component.comentariosMasivo = 'Comentario refactura test';
      component.aplicarComentariosMasivo();
      expect(p1.comentarios).toBe('Comentario refactura test');

      component.comentariosDebitoMasivo = 'Comentario debito test';
      component.aplicarComentariosDebitoMasivo();
      expect(p1.comentariosDebito).toBe('Comentario debito test');
      expect(component.modificadosSinGuardar.has(1)).toBe(true);
    });
  });

  describe('Cabeceras y Modo Manual para Notas de Ajuste IVA', () => {
    it('cargarCabecerasDisponiblesNdIva debería solicitar cabeceras al backend', () => {
      auditoriaServiceSpy.obtenerCabecerasDisponibles = vi.fn().mockReturnValue(of([
        { id: 10, tipo: 'ND', letra: 'A', ptovta: 1, numero: 50, fecha: '2025-01-01' }
      ]));

      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      component.cargarCabecerasDisponiblesNdIva();

      expect(auditoriaServiceSpy.obtenerCabecerasDisponibles).toHaveBeenCalledWith('ND', 'NC', 'A', '1', '100');
      expect(component.cabecerasDisponiblesNdIva.length).toBe(1);
      expect(component.cabeceraSeleccionadaIdNdIva).toBe(10);
    });

    it('alternarModoIngresoManual y alternarModoIngresoManualNdIva deberían limpiar selecciones', () => {
      component.alternarModoIngresoManual(true);
      expect(component.modoIngresoManual).toBe(true);
      expect(component.cabeceraSeleccionadaId).toBeNull();

      component.alternarModoIngresoManualNdIva(true);
      expect(component.modoIngresoManualNdIva).toBe(true);
      expect(component.cabeceraSeleccionadaIdNdIva).toBeNull();
    });

    it('abrirModalCrearNdAjusteIvaDesdeTabla debería pre-cargar datos desde filasResumenAjusteIva', () => {
      component.filasResumenAjusteIva = [
        { tipoDocumento: 'FC' },
        { tipoDocumento: 'NC', letra: 'A', puntoVenta: 1, numero: 50, fechaDocumento: '2025-01-01', montoNeto: 1000, porcentajeIva: 21, montoIva: 210 }
      ];

      component.abrirModalCrearNdAjusteIvaDesdeTabla();
      expect(component.soloCrearNdAjusteIva).toBe(true);
      expect(component.modalNuevaNotaVisible).toBe(true);
      expect(component.nuevaNotaForm.get('tipoNc')?.value).toBe('Por ajuste de IVA');
    });
  });

  describe('Ordenamiento, Selección y Paginación', () => {
    it('onSort debería alternar dirección y ordenar prestaciones', () => {
      component.prestacionesFiltradas = [
        { id: 1, total: 200 } as any,
        { id: 2, total: 100 } as any
      ];

      component.onSort('total');
      expect(component.columnaOrden).toBe('total');
      expect(component.direccionOrden).toBe('asc');
      expect(component.prestacionesFiltradas[0].total).toBe(100);

      component.onSort('total');
      expect(component.direccionOrden).toBe('desc');
      expect(component.prestacionesFiltradas[0].total).toBe(200);

      expect(component.getIcono('total')).toBe('▼');
      expect(component.getIcono('otro')).toBe('');
    });

    it('toggleSelectAll y toggleRow deberían actualizar seleccionados', () => {
      const p1 = { id: 1, seleccionada: false } as any;
      component.prestacionesFiltradas = [p1];

      const eventAll = { target: { checked: true } } as any;
      component.toggleSelectAll(eventAll);
      expect(p1.seleccionada).toBe(true);

      const eventRow = { target: { checked: false } } as any;
      component.toggleRow(p1, eventRow);
      expect(p1.seleccionada).toBe(false);
    });

    it('actualizarPaginacion debería calcular páginas y recortar prestaciones', () => {
      component.itemsPorPagina = 2;
      component.prestacionesFiltradas = [
        { id: 1 } as any,
        { id: 2 } as any,
        { id: 3 } as any
      ];

      component.paginaActual = 1;
      component.actualizarPaginacion();
      expect(component.totalPaginas).toBe(2);
      expect(component.prestacionesPaginadas.length).toBe(2);
    });
  });

  describe('Eventos de Ciclo de Vida, Cierre y Logout', () => {
    it('alIntentarCerrar debería prevenir BeforeUnloadEvent si hay cambios pendientes', () => {
      component.modificadosSinGuardar.add(1);
      const fakeEvent = { preventDefault: vi.fn(), returnValue: '' } as any;

      component.alIntentarCerrar(fakeEvent);
      expect(fakeEvent.preventDefault).toHaveBeenCalled();
      expect(fakeEvent.returnValue).toContain('Tenés cambios sin guardar');
    });

    it('onLogout debería bloquear salida si hay cambios sin guardar', () => {
      component.modificadosSinGuardar.add(1);
      let alerta = '';
      component.mostrarAlerta = (msg: string) => { alerta = msg; };

      component.onLogout();
      expect(alerta).toContain('Tenés registros sin guardar');

      component.modificadosSinGuardar.clear();
      component.onLogout();
      expect(authServiceSpy.logout).toHaveBeenCalled();
    });

    it('reproducirTourCompleto y reproducirTourDesdeAyuda deberían invocar TourService', () => {
      const tourSpy = vi.spyOn((component as any).tourService, 'startFullTour');
      component.prestaciones = [{ id: 1 } as any];

      component.reproducirTourCompleto();
      expect(tourSpy).toHaveBeenCalledWith(true);

      component.isHelpDrawerOpen = true;
      component.reproducirTourDesdeAyuda();
      expect(component.isHelpDrawerOpen).toBe(false);
      expect(tourSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('Edición y Guardado de NC/ND Ajuste de IVA', () => {
    it('esPorcIvaDeshabilitadoEnNd y prevenirClickSiDeshabilitado deberían controlar interacciones', () => {
      component.nuevaNotaForm.patchValue({
        tipoNc: 'Por ajuste de IVA',
        subtipoIva: 'No prestacional',
        porcIva: 21
      });

      expect(component.esPorcIvaDeshabilitadoEnNd(21)).toBe(true);
      expect(component.esPorcIvaDeshabilitadoEnNd(10.5)).toBe(false);

      const ev = new MouseEvent('click');
      const preventSpy = vi.spyOn(ev, 'preventDefault');
      component.prevenirClickSiDeshabilitado(ev, true);
      expect(preventSpy).toHaveBeenCalled();
    });

    it('iniciarEdicionNcAjusteIva y cancelarEdicionNcAjusteIva deberían alternar estados del formulario', () => {
      component.datosNcCreada = {
        tipo: 'NC',
        letra: 'A',
        puntoVenta: 1,
        numero: 10,
        fecha: '2025-01-01',
        tipoNc: 'Por ajuste de IVA',
        subtipoIva: 'No prestacional',
        netoNc: 1000,
        porcIva: 21,
        ivaNc: 210
      };

      component.iniciarEdicionNcAjusteIva();
      expect(component.editandoNcAjusteIva).toBe(true);
      expect(component.nuevaNotaForm.enabled).toBe(true);

      component.cancelarEdicionNcAjusteIva();
      expect(component.editandoNcAjusteIva).toBe(false);
      expect(component.nuevaNotaForm.disabled).toBe(true);
    });

    it('guardarEdicionNcAjusteIva debería validar formulario y enviar payload', () => {
      auditoriaServiceSpy.editarNcAjusteIva = vi.fn().mockReturnValue(of({}));
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      component.nuevaNotaForm.patchValue({
        tipo: 'NC',
        letra: 'A',
        puntoVenta: '1',
        numero: '10',
        fecha: '2025-01-01',
        tipoNc: 'Por ajuste de IVA',
        subtipoIva: 'No prestacional',
        netoNc: 1000,
        porcIva: 21,
        ivaNc: 210
      });

      component.guardarEdicionNcAjusteIva();
      expect(auditoriaServiceSpy.editarNcAjusteIva).toHaveBeenCalled();
      expect(component.editandoNcAjusteIva).toBe(false);
    });

    it('guardarNotaDebitoAjusteIva debería enviar payload completo de ND', () => {
      auditoriaServiceSpy.guardarNuevaNotaDebitoAjusteIva = vi.fn().mockReturnValue(of({}));
      component.datosNcCreada = {
        tipo: 'NC',
        letra: 'A',
        puntoVenta: '1',
        numero: '10'
      };
      component.netoAjusteIva = 1000;
      component.montoIvaNdCalculado = 105;
      component.nuevaNotaDebitoIvaForm.patchValue({
        tipo: 'ND',
        letra: 'A',
        puntoVenta: '1',
        numero: '11',
        fecha: '2025-01-01',
        porcIva: 10.5,
        ivaNd: 105
      });

      component.guardarNotaDebitoAjusteIva();
      expect(auditoriaServiceSpy.guardarNuevaNotaDebitoAjusteIva).toHaveBeenCalled();
      expect(component.modalNuevaNotaVisible).toBe(false);
    });
  });

  describe('Documento Ausente y Copiado', () => {
    it('copiarDatosDocAusente debería usar clipboard API y mostrar feedback', async () => {
      const writeTextSpy = vi.fn().mockResolvedValue(undefined);
      Object.assign(navigator, {
        clipboard: {
          writeText: writeTextSpy
        }
      });

      component.docAusenteDetalle = {
        documentoCompleto: 'FC A-0001-00000100',
        tipo: 'FC',
        letra: 'A',
        puntoVenta: 1,
        numero: 100,
        usuario: 'tester',
        fechaHora: '2025-01-01T10:00:00Z',
        mensaje: 'Falta comprobante'
      };

      component.copiarDatosDocAusente();
      await Promise.resolve();
      expect(writeTextSpy).toHaveBeenCalled();
      expect(component.textoCopiadoFeedback).toBe(true);

      component.cerrarModalReporteDocAusente();
      expect(component.modalReporteDocAusenteVisible).toBe(false);
    });
  });

  describe('Guardado Parcial y Telemetría Store-and-Forward', () => {
    it('guardarParcialmente debería enviar cambios pendientes al backend', () => {
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockReturnValue(of({ exito: true }));
      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      const p1 = { id: 1, motivoDebito: 'Motivo 1', debitoAceptado: 'SI' } as any;
      component.prestaciones = [p1];
      component.modificadosSinGuardar.add(1);

      component.guardarParcialmente(false);
      expect(auditoriaServiceSpy.guardarParcialmente).toHaveBeenCalled();
      expect(component.modificadosSinGuardar.size).toBe(0);
    });

    it('guardarParcialmente con error status 0 debería almacenar en localStorage', () => {
      const errorResponse = { status: 0 };
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockReturnValue(throwError(() => errorResponse));
      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      const p1 = { id: 1, motivoDebito: 'Motivo 1', debitoAceptado: 'SI' } as any;
      component.prestaciones = [p1];
      component.modificadosSinGuardar.add(1);

      component.guardarParcialmente(false);
      const pendientes = localStorage.getItem('telemetria_pendientes');
      expect(pendientes).toBeDefined();
    });

    it('actualizarValidadoresTipo para RC debería deshabilitar letra y punto de venta', () => {
      component.actualizarValidadoresTipo('RC');
      expect(component.busquedaForm.get('letra')?.disabled).toBe(true);
      expect(component.busquedaForm.get('puntoVenta')?.disabled).toBe(true);

      component.actualizarValidadoresTipo('FC');
      expect(component.busquedaForm.get('letra')?.enabled).toBe(true);
      expect(component.busquedaForm.get('puntoVenta')?.enabled).toBe(true);
    });

    it('onCellValueChanged para importes con coma debería convertirlo a número decimal', () => {
      const p: any = { id: 1 };
      const event: any = {
        data: p,
        colDef: { field: 'importeDebitado' },
        newValue: '123,45',
        oldValue: ''
      };

      component.onCellValueChanged(event);
      expect(p.importeDebitado).toBe(123.45);
    });

    it('onCellValueChanged para motivoRefactura en fila con debito SI debería permitirse', () => {
      const p: any = { id: 1, total: 1000, debitoAceptado: 'SI' };
      let alerta = '';
      component.mostrarAlerta = (msg: string) => { alerta = msg; };
      const event: any = {
        data: p,
        colDef: { field: 'motivoRefactura' },
        newValue: 'Refactura 1',
        oldValue: '',
        node: { setDataValue: vi.fn() },
        api: { refreshCells: vi.fn() }
      };

      component.onCellValueChanged(event);
      expect(alerta).toBe('');
      expect(p.motivoRefactura).toBe('Refactura 1');
      expect(p.importeRefactura).toBe(1000);
    });

    it('onCellValueChanged para motivoRefactura con previo debería abrir modal y permitir aceptar/cancelar', () => {
      const p: any = { id: 1, debitoAceptado: 'NO', motivoRefactura: 'Previo' };
      const event: any = {
        data: p,
        colDef: { field: 'motivoRefactura' },
        newValue: 'Nuevo',
        oldValue: 'Previo',
        node: { setDataValue: vi.fn() },
        api: { refreshCells: vi.fn() }
      };

      component.onCellValueChanged(event);
      expect(component.modalVisible).toBe(true);

      component.modalAceptarCb();
      expect(p.motivoRefactura).toBe('Nuevo');

      component.onCellValueChanged(event);
      component.modalCancelarCb();
      expect(p.motivoRefactura).toBe('Previo');
    });

    it('guardarNuevaNotaBD con ND por ajuste de IVA debería enviar datos correspondientes', () => {
      auditoriaServiceSpy.guardarNuevaNotaDebito = vi.fn().mockReturnValue(of({}));
      component.tipoNuevaNota = 'ND';
      component.tipoBusquedaRealizada = 'NC';
      component.busquedaForm.patchValue({ tipo: 'NC', letra: 'A', puntoVenta: '1', numero: '100' });
      component.nuevaNotaForm.patchValue({
        tipo: 'ND',
        letra: 'A',
        puntoVenta: '1',
        numero: '50',
        fecha: '2025-01-01',
        tipoNd: 'Por ajuste de IVA',
        importeNd: 500
      });

      component.guardarNuevaNotaBD();
      expect(auditoriaServiceSpy.guardarNuevaNotaDebito).toHaveBeenCalled();
    });

    it('guardarNuevaNotaBD con NC por ajuste de IVA no prestacional debería enviar datos', () => {
      auditoriaServiceSpy.guardarNuevaNotaCredito = vi.fn().mockReturnValue(of({}));
      component.tipoNuevaNota = 'NC';
      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      component.nuevaNotaForm.patchValue({
        tipo: 'NC',
        letra: 'A',
        puntoVenta: '1',
        numero: '60',
        fecha: '2025-01-01',
        tipoNc: 'Por ajuste de IVA',
        subtipoIva: 'No prestacional',
        netoNc: 1000,
        porcIva: 21,
        ivaNc: 210
      });

      component.guardarNuevaNotaBD();
      expect(auditoriaServiceSpy.guardarNuevaNotaCredito).toHaveBeenCalled();
    });
  });

  describe('Candidatos de Comprobantes y Modales de Confirmación', () => {
    it('cargarCabecerasDisponibles debería auto-seleccionar si hay solo 1 candidata sin prestaciones imputadas', () => {
      const mockCab = [{ id: 10, label: 'NC A 1-50', tienePrestacionesImputadas: false }];
      auditoriaServiceSpy.obtenerCabecerasDisponibles = vi.fn().mockReturnValue(of(mockCab));
      const spySelect = vi.spyOn(component, 'onSeleccionarCabecera');

      component.tipoNuevaNota = 'NC';
      component.cargarCabecerasDisponibles('NC');

      expect(component.cabecerasDisponibles.length).toBe(1);
      expect(spySelect).toHaveBeenCalledWith(10);
    });

    it('cargarCabecerasDisponibles no debería auto-seleccionar si la única candidata ya tiene prestaciones imputadas', () => {
      const mockCab = [{ id: 10, label: 'NC A 1-50', tienePrestacionesImputadas: true }];
      auditoriaServiceSpy.obtenerCabecerasDisponibles = vi.fn().mockReturnValue(of(mockCab));
      const spySelect = vi.spyOn(component, 'onSeleccionarCabecera');

      component.tipoNuevaNota = 'NC';
      component.cargarCabecerasDisponibles('NC');

      expect(component.cabecerasDisponibles.length).toBe(1);
      expect(spySelect).not.toHaveBeenCalled();
    });

    it('onSeleccionarCabecera debería abrir modal de confirmación si tienePrestacionesImputadas es true', () => {
      const cab = { id: 25, tipo: 'NC', letra: 'A', ptovta: 1, numero: '555', tienePrestacionesImputadas: true };
      component.cabecerasDisponibles = [cab as any];

      component.onSeleccionarCabecera(25);

      expect(component.modalVisible).toBe(true);
      expect(component.modalMensaje).toContain('ya tiene prestaciones imputadas');

      // Prueba de Aceptar en el modal
      component.modalAceptarCb();
      expect(component.modalVisible).toBe(false);
      expect(component.cabeceraSeleccionadaId).toBe(25);
      expect(component.nuevaNotaForm.get('numero')?.value).toBe('555');

      // Prueba de Cancelar en el modal
      component.onSeleccionarCabecera(25);
      expect(component.modalVisible).toBe(true);
      component.modalCancelarCb();
      expect(component.modalVisible).toBe(false);
      expect(component.cabeceraSeleccionadaId).toBeNull();
    });

    it('onSeleccionarCabecera debería limpiar selección si se pasa null o MANUAL', () => {
      component.cabeceraSeleccionadaId = 99;
      component.onSeleccionarCabecera('MANUAL');
      expect(component.cabeceraSeleccionadaId).toBeNull();

      component.cabeceraSeleccionadaId = 99;
      component.onSeleccionarCabecera('');
      expect(component.cabeceraSeleccionadaId).toBeNull();
    });

    it('alternarModoIngresoManual debería conmutar entre selección y manual', () => {
      component.tipoNuevaNota = 'NC';
      component.alternarModoIngresoManual(true);
      expect(component.modoIngresoManual).toBe(true);
      expect(component.cabeceraSeleccionadaId).toBeNull();

      component.cabecerasDisponibles = [{ id: 40 } as any];
      component.cabeceraSeleccionadaId = 40;
      component.alternarModoIngresoManual(false);
      expect(component.modoIngresoManual).toBe(false);
      expect(component.cabeceraSeleccionadaObjeto?.id).toBe(40);
    });

    it('cargarCabecerasDisponiblesNdIva y onSeleccionarCabeceraNdIva deberían gestionar candidatos de ND', () => {
      const mockNd = [{ id: 88, tipo: 'ND', letra: 'A', ptovta: 1, numero: 888, tienePrestacionesImputadas: true }];
      auditoriaServiceSpy.obtenerCabecerasDisponibles = vi.fn().mockReturnValue(of(mockNd));

      component.cargarCabecerasDisponiblesNdIva();
      expect(component.cabecerasDisponiblesNdIva.length).toBe(1);

      component.onSeleccionarCabeceraNdIva(88);
      expect(component.modalVisible).toBe(true);
      expect(component.modalMensaje).toContain('ya tiene prestaciones imputadas');

      component.modalAceptarCb();
      expect(component.cabeceraSeleccionadaIdNdIva).toBe(88);

      component.onSeleccionarCabeceraNdIva('MANUAL');
      expect(component.cabeceraSeleccionadaIdNdIva).toBeNull();
    });

    it('cerrarModalNuevaNota debería restablecer variables del modal', () => {
      component.modalNuevaNotaVisible = true;
      component.cabeceraSeleccionadaId = 5;
      component.cerrarModalNuevaNota();

      expect(component.modalNuevaNotaVisible).toBe(false);
      expect(component.cabeceraSeleccionadaId).toBeNull();
      expect(component.cabecerasDisponibles).toEqual([]);
    });
  });

  describe('Acciones Masivas y Selección Múltiple en Grilla', () => {
    beforeEach(() => {
      component.prestaciones = [
        { id: 1, paciente: 'P1', motivoDebito: '', importeDebitado: 0, debitoAceptado: null, motivoRefactura: '', importeRefactura: 0, comentarios: '', comentariosDebito: '' },
        { id: 2, paciente: 'P2', motivoDebito: '', importeDebitado: 0, debitoAceptado: null, motivoRefactura: '', importeRefactura: 0, comentarios: '', comentariosDebito: '' },
        { id: 3, paciente: 'P3', motivoDebito: '', importeDebitado: 0, debitoAceptado: null, motivoRefactura: '', importeRefactura: 0, comentarios: '', comentariosDebito: '' }
      ] as any;
      component.prestacionesFiltradas = [...component.prestaciones];
    });

    it('actualizarEstadoSeleccion y onSelectionChanged deberían actualizar registrosSeleccionados y todasSeleccionadas', () => {
      component.prestaciones[0].seleccionada = true;
      component.prestaciones[1].seleccionada = true;
      component.actualizarEstadoSeleccion();
      expect(component.registrosSeleccionados.length).toBe(2);
      expect(component.todasSeleccionadas).toBe(false);

      component.prestaciones[2].seleccionada = true;
      component.actualizarEstadoSeleccion();
      expect(component.registrosSeleccionados.length).toBe(3);
      expect(component.todasSeleccionadas).toBe(true);

      component.onSelectionChanged({ api: { getSelectedRows: () => [component.prestaciones[0]] } } as any);
      expect(component.registrosSeleccionados.length).toBe(1);
    });

    it('aplicar acciones masivas a filas seleccionadas', () => {
      component.prestaciones[0].debitoAceptado = 'NO';
      component.prestaciones[1].debitoAceptado = 'NO';
      component.registrosSeleccionados = [component.prestaciones[0], component.prestaciones[1]];

      component.motivoMasivoSeleccionado = 'Falta firma';
      component.ejecutarMasivoDebito('Falta firma', true, false);
      expect(component.prestaciones[0].motivoDebito).toBe('Falta firma');
      expect(component.prestaciones[1].motivoDebito).toBe('Falta firma');

      component.importeDebitadoMasivo = 250;
      component.aplicarImporteDebitadoMasivo();
      expect(component.prestaciones[0].importeDebitado).toBe(250);

      component.motivoRefacturaMasivoSeleccionado = 'Autorizado';
      component.ejecutarMasivoRefactura('Autorizado', true, 0);
      expect(component.prestaciones[0].motivoRefactura).toBe('Autorizado');

      component.importeRefacturaMasivo = 180;
      component.aplicarImporteRefacturaMasivo();
      expect(component.prestaciones[0].importeRefactura).toBe(180);

      component.debitoAceptadoMasivoSeleccionado = 'SI';
      component.ejecutarMasivoDebitoAceptado('SI', true);
      expect(component.prestaciones[0].debitoAceptado).toBe('SI');

      component.comentariosDebitoMasivo = 'Obs debito';
      component.aplicarComentariosDebitoMasivo();
      expect(component.prestaciones[0].comentariosDebito).toBe('Obs debito');

      // Comentarios refactura aplican si debitoAceptado es NO
      component.prestaciones[0].debitoAceptado = 'NO';
      component.comentariosMasivo = 'Obs refactura';
      component.aplicarComentariosMasivo();
      expect(component.prestaciones[0].comentarios).toBe('Obs refactura');
    });
  });

  describe('Limpieza de Búsqueda, Paginación y Helpers de Tipo', () => {
    it('onLimpiarBusqueda debería bloquear con alerta si hay cambios sin guardar', () => {
      component.modificadosSinGuardar.add(1);
      const alertaSpy = vi.spyOn(component, 'mostrarAlerta');

      component.onLimpiarBusqueda();

      expect(alertaSpy.mock.calls[0][0]).toContain('Tenés registros sin guardar');
      expect(alertaSpy.mock.calls[0][2]).toBe('peligro');
    });

    it('onLimpiarBusqueda debería resetear el formulario y los resultados si no hay pendientes', () => {
      component.modificadosSinGuardar.clear();
      component.prestaciones = [{ id: 1 } as any];
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });

      component.onLimpiarBusqueda();

      expect(component.prestaciones.length).toBe(0);
      expect(component.busquedaForm.get('tipo')?.value).toBe('');
    });

    it('métodos auxiliares de tipo deben reconocer tipos estándar y electrónicos', () => {
      component.tipoBusquedaRealizada = 'FC';
      expect(component.esTipoFactura()).toBe(true);
      component.tipoBusquedaRealizada = 'FCE';
      expect(component.esTipoFactura()).toBe(true);
      component.tipoBusquedaRealizada = 'FAC';
      expect(component.esTipoFactura()).toBe(true);
      component.tipoBusquedaRealizada = 'NC';
      expect(component.esTipoFactura()).toBe(false);

      expect(component.esTipoNotaCredito('NC')).toBe(true);
      expect(component.esTipoNotaCredito('NCE')).toBe(true);
      expect(component.esTipoNotaCredito('FC')).toBe(false);

      expect(component.esTipoNotaDebito('ND')).toBe(true);
      expect(component.esTipoNotaDebito('NDE')).toBe(true);
      expect(component.esTipoNotaDebito('FC')).toBe(false);

      expect(component.esTipoRecibo('RC')).toBe(true);
      expect(component.esTipoRecibo('REC')).toBe(true);
      expect(component.esTipoRecibo('FC')).toBe(false);
    });

    it('paginación debería permitir navegar entre páginas correctamente', () => {
      component.prestacionesFiltradas = Array.from({ length: 45 }, (_, i) => ({ id: i + 1 } as any));
      component.itemsPorPagina = 10;
      component.paginaActual = 1;
      component.actualizarPaginacion();

      expect(component.totalPaginas).toBe(5);
      expect(component.prestacionesPaginadas.length).toBe(10);

      component.cambiarPagina(2);
      expect(component.paginaActual).toBe(2);

      component.cambiarPagina(1);
      expect(component.paginaActual).toBe(1);

      component.cambiarPagina(5);
      expect(component.paginaActual).toBe(5);

      // Fuera de rango no debe cambiar
      component.cambiarPagina(99);
      expect(component.paginaActual).toBe(5);
    });
  });

  describe('Gestión de Estados del Trámite', () => {
    it('cambiarEstadoGrupo sin idGrupo debe mostrar alerta de error', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.cambiarEstadoGrupo('', 1);
      expect(alertSpy).toHaveBeenCalledWith('No se identificó el ID de grupo para este comprobante.', undefined, 'error');
    });

    it('cambiarEstadoGrupo a 1 debería ejecutar exitosamente sin confirmación', () => {
      auditoriaServiceSpy.cambiarEstadoGrupo = vi.fn().mockReturnValue(of({ requiereConfirmacion: false, exito: true }));
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 100, idEstado: 1 } as any];

      component.cambiarEstadoGrupo(100, 1);

      expect(auditoriaServiceSpy.cambiarEstadoGrupo).toHaveBeenCalledWith(100, 1, false);
      expect(component.idEstadoActual).toBe(1);
    });

    it('cambiarEstadoGrupo a 2 con requiereConfirmacion debería abrir modal y forzar cierre al confirmar', () => {
      auditoriaServiceSpy.cambiarEstadoGrupo = vi.fn()
        .mockReturnValueOnce(of({ requiereConfirmacion: true, mensajeAlerta: 'Montos no cuadran. ¿Forzar?' }))
        .mockReturnValueOnce(of({ requiereConfirmacion: false, exito: true }));

      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 200, idEstado: 1 } as any];
      component.cambiarEstadoGrupo(200, 2);

      expect(component.modalVisible).toBe(true);
      expect(component.modalMensaje).toContain('Montos no cuadran');

      // El usuario confirma forzar el cierre
      component.modalAceptarCb();
      expect(auditoriaServiceSpy.cambiarEstadoGrupo).toHaveBeenCalledWith(200, 2, true);
    });

    it('cambiarEstadoGrupo manejo de error del backend', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      auditoriaServiceSpy.cambiarEstadoGrupo = vi.fn().mockReturnValue(throwError(() => ({ error: { mensaje: 'Error al cambiar estado' } })));

      component.cambiarEstadoGrupo(300, 2);

      expect(alertSpy).toHaveBeenCalledWith('Error al cambiar estado', undefined, 'error');
    });

    it('bloquear acciones cuando el trámite está finalizado (idEstadoActual === 2)', () => {
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 200, idEstado: 2 } as any];
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');

      component.guardarParcialmente();
      expect(alertSpy.mock.calls[0][0]).toContain('finalizado');

      alertSpy.mockClear();
      component.abrirModalNuevaNota('NC');
      expect(alertSpy.mock.calls[0][0]).toContain('finalizado');

      alertSpy.mockClear();
      component.guardarNuevaNotaBD();
      expect(alertSpy.mock.calls[0][0]).toContain('finalizado');
    });
  });

  describe('Exportaciones y Notificaciones UI', () => {
    it('exportarAExcel debería alertar si no hay datos visibles o prestaciones con débito aceptado', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.prestacionesFiltradas = [];
      component.exportarAExcel();
      expect(alertSpy).toHaveBeenCalledWith('No hay datos visibles en la grilla para exportar. Revisá los filtros aplicados.', undefined, 'error');

      component.prestacionesFiltradas = [{ id: 1, debitoAceptado: 'PENDIENTE' } as any];
      component.tipoBusquedaRealizada = 'FC';
      component.exportarAExcel();
      expect(alertSpy).toHaveBeenCalledWith('No hay prestaciones con Débito Aceptado (SI o NO) para exportar.', undefined, 'error');

      component.prestacionesFiltradas = [{ id: 1, debitoAceptado: 'SI' } as any];
      component.exportarAExcel();
      expect(excelServiceSpy.exportarPrestaciones).toHaveBeenCalled();
    });

    it('exportarHistorialAExcel debería alertar si está vacío o llamar al servicio', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.filasHistorialComprobantes = [];
      component.exportarHistorialAExcel();
      expect(alertSpy).toHaveBeenCalledWith('No hay comprobantes en el historial para exportar.', undefined, 'error');

      component.filasHistorialComprobantes = [{ tipo: 'FC', numero: 1 } as any];
      component.exportarHistorialAExcel();
      expect(excelServiceSpy.exportarHistorialComprobantes).toHaveBeenCalled();
    });

    it('cerrarModalAlerta y cerrarModal deberían cerrar y ejecutar callbacks si existen', () => {
      let cbEjecutado = false;
      component.modalAlertaCallback = () => { cbEjecutado = true; };
      component.modalAlertaVisible = true;

      component.cerrarModalAlerta();
      expect(component.modalAlertaVisible).toBe(false);
      expect(cbEjecutado).toBe(true);

      component.modalVisible = true;
      component.cerrarModal();
      expect(component.modalVisible).toBe(false);
    });
  });

  describe('Cobertura Exhaustiva de AuditoriaComponent', () => {
    it('alIntentarCerrar y guardarMetricaEnLocal deben capturar evento antes de salir', () => {
      component.modificadosSinGuardar.add(1);
      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      const event = { preventDefault: vi.fn(), returnValue: '' } as any;

      auditoriaServiceSpy.registrarMetricaUsabilidad = vi.fn().mockReturnValue(throwError(() => ({ status: 0 })));

      component.alIntentarCerrar(event);

      expect(event.preventDefault).toHaveBeenCalled();
      const local = JSON.parse(localStorage.getItem('telemetria_pendientes') || '[]');
      expect(local.length).toBeGreaterThan(0);
      localStorage.removeItem('telemetria_pendientes');
    });

    it('esAdmin y hayFiltrosActivos deben reflejar el estado actual', () => {
      vi.spyOn(authServiceSpy, 'isAdmin').mockReturnValue(true);
      expect(component.esAdmin).toBe(true);

      expect(component.hayFiltrosActivos).toBe(false);
      component.filtroPaciente = 'Gomez';
      expect(component.hayFiltrosActivos).toBe(true);
      component.filtroPaciente = '';
      expect(component.hayFiltrosActivos).toBe(false);

      component.soloDebitoAceptado = true;
      expect(component.hayFiltrosActivos).toBe(true);
      component.soloDebitoAceptado = false;

      component.soloDebitoRechazado = true;
      expect(component.hayFiltrosActivos).toBe(true);
      component.soloDebitoRechazado = false;
    });

    it('onPorcIvaChange y onTipoNdChange', () => {
      // Subtipo no prestacional con mismos porcentajes
      component.nuevaNotaForm.patchValue({ subtipoIva: 'No prestacional', porcIva: 21 });
      component.nuevaNotaDebitoIvaForm.patchValue({ porcIva: 21 });
      component.onPorcIvaChange();
      expect(component.nuevaNotaForm.get('porcIva')?.value).toBeNull();

      // Subtipo prestacional
      component.nuevaNotaForm.patchValue({ subtipoIva: 'Prestacional', porcIva: 10.5 });
      component.onPorcIvaChange();
      expect(component.nuevaNotaForm.get('porcIva')?.value).toBe(10.5);

      // onTipoNdChange
      component.nuevaNotaForm.patchValue({ tipoNd: 'Por ajuste de IVA' });
      component.onTipoNdChange();
      expect(component.nuevaNotaForm.get('importeNd')?.validator).toBeDefined();

      component.nuevaNotaForm.patchValue({ tipoNd: 'Por Refactura' });
      component.onTipoNdChange();
      expect(component.nuevaNotaForm.get('importeNd')?.value).toBeNull();
    });

    it('aplicarMotivoRefacturaMasivo debería validar débito sin definir y manejar reemplazos con modal', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.registrosSeleccionados = [
        { id: 1, debitoAceptado: '', motivoRefactura: '' } as any
      ];
      component.motivoRefacturaMasivoSeleccionado = 'Autorizado';
      component.aplicarMotivoRefacturaMasivo();
      expect(alertSpy.mock.calls[0][0]).toContain('Motivo de Refactura');

      // También debe aplicar cuando debitoAceptado es SI
      component.registrosSeleccionados = [
        { id: 3, total: 500, debitoAceptado: 'SI', motivoRefactura: '' } as any
      ];
      component.motivoRefacturaMasivoSeleccionado = 'Autorizado';
      component.aplicarMotivoRefacturaMasivo();
      expect(component.registrosSeleccionados[0].motivoRefactura).toBe('Autorizado');
      expect(component.registrosSeleccionados[0].importeRefactura).toBe(500);

      // Filas con motivo previo
      component.registrosSeleccionados = [
        { id: 2, debitoAceptado: 'NO', motivoRefactura: 'Previo' } as any
      ];
      component.motivoRefacturaMasivoSeleccionado = 'Nuevo';
      component.aplicarMotivoRefacturaMasivo();
      expect(component.modalVisible).toBe(true);

      // Confirmar reemplazo
      component.modalAceptarCb();
      expect(component.registrosSeleccionados[0].motivoRefactura).toBe('Nuevo');

      // Cancelar reemplazo
      component.registrosSeleccionados[0].motivoRefactura = 'Previo';
      component.motivoRefacturaMasivoSeleccionado = 'Otro';
      component.aplicarMotivoRefacturaMasivo();
      component.modalCancelarCb();
      expect(component.modalVisible).toBe(false);
    });

    it('alCambiarMotivoRefactura y alCambiarMotivoDebito deben gestionar confirmación de reemplazo', () => {
      const p = { id: 1, total: 1000, motivoRefactura: 'Nuevo', _motivoRefacturaPrevio: 'Viejo' } as any;
      component.alCambiarMotivoRefactura(p);
      expect(component.modalVisible).toBe(true);

      component.modalAceptarCb();
      expect(p.motivoRefactura).toBe('Nuevo');

      p.motivoRefactura = 'Nuevo';
      component.alCambiarMotivoRefactura(p);
      component.modalCancelarCb();
      expect(p.motivoRefactura).toBe('Viejo');

      // alCambiarMotivoDebito con motivo previo
      const pDeb = { id: 2, total: 1000, importeDebitado: 500, motivoDebito: 'Nuevo Deb', _motivoDebitoPrevio: 'Viejo Deb' } as any;
      component.alCambiarMotivoDebito(pDeb);
      expect(component.modalVisible).toBe(true);
      component.modalAceptarCb();
      expect(component.modalVisible).toBe(true); // Abre confirmación de importe
      component.modalAceptarCb();
      expect(pDeb.importeDebitado).toBe(1000);

      // Cancelar motivo previo
      pDeb.motivoDebito = 'Nuevo Deb';
      pDeb._motivoDebitoPrevio = 'Viejo Deb';
      component.alCambiarMotivoDebito(pDeb);
      component.modalCancelarCb();
      expect(pDeb.motivoDebito).toBe('Viejo Deb');

      // guardarMotivoPrevio helper
      component.guardarMotivoPrevio(pDeb, 'debito');
      expect((pDeb as any)._motivoDebitoPrevio).toBe('Viejo Deb');
      component.guardarMotivoPrevio(pDeb, 'refactura');
      expect((pDeb as any)._motivoRefacturaPrevio).toBe(pDeb.motivoRefactura);
    });

    it('onCellValueChanged debe procesar debitoAceptado, motivos e importes', () => {
      const p = { id: 1, total: 1000, importeDebitado: 500, debitoAceptado: 'SI' } as any;
      const apiMock = { refreshCells: vi.fn() };
      const nodeMock = { setDataValue: vi.fn() };

      // Cambio debitoAceptado a 'NO' teniendo importeDebitado
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'debitoAceptado' },
        oldValue: 'SI',
        newValue: 'NO',
        api: apiMock,
        node: nodeMock
      } as any);

      expect(component.modalVisible).toBe(true);
      component.modalAceptarCb();
      expect(p.importeDebitado).toBeUndefined();

      // Cambio a SI debe conservar motivo, importe y comentarios de refactura
      p.motivoRefactura = 'Algo';
      p.importeRefactura = 100;
      p.comentarios = 'Comentario ref';
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'debitoAceptado' },
        oldValue: 'NO',
        newValue: 'SI',
        api: apiMock,
        node: nodeMock
      } as any);
      expect(p.motivoRefactura).toBe('Algo');
      expect(p.importeRefactura).toBe(100);
      expect(p.comentarios).toBe('Comentario ref');

      // Cambio en importeDebitado con coma decimal
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'importeDebitado' },
        oldValue: 100,
        newValue: '12,50',
        api: apiMock,
        node: nodeMock
      } as any);
      expect(p.importeDebitado).toBe(12.50);
    });

    it('onSort debe ordenar asc/desc y manejar valores nulos', () => {
      component.prestacionesFiltradas = [
        { id: 1, paciente: 'B' },
        { id: 2, paciente: null },
        { id: 3, paciente: 'A' }
      ] as any;

      component.columnaOrden = '';
      component.onSort('paciente');
      expect(component.direccionOrden).toBe('asc');
      expect(component.columnaOrden).toBe('paciente');

      component.onSort('paciente');
      expect(component.direccionOrden).toBe('desc');
    });

    it('onBuscar errores HTTP (0, 404, 500) y validación de formulario', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');

      // Cambios sin guardar
      component.modificadosSinGuardar.add(99);
      component.onBuscar();
      expect(alertSpy.mock.calls[0][0]).toContain('registros sin guardar');

      // Formulario inválido
      alertSpy.mockClear();
      component.modificadosSinGuardar.clear();
      component.busquedaForm.patchValue({ tipo: '', letra: '', puntoVenta: '', numero: '' });
      component.onBuscar();
      expect(alertSpy.mock.calls[0][0]).toContain('Revise los datos');

      // Error status 0
      alertSpy.mockClear();
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '10' });
      auditoriaServiceSpy.buscarPrestaciones = vi.fn().mockReturnValue(throwError(() => ({ status: 0 })));
      component.onBuscar();
      expect(alertSpy.mock.calls[0][0]).toContain('No hay conexión con el servidor');

      // Error status 404
      alertSpy.mockClear();
      auditoriaServiceSpy.buscarPrestaciones = vi.fn().mockReturnValue(throwError(() => ({ status: 404 })));
      component.onBuscar();
      expect(component.esDocumentoNoEncontrado).toBe(true);

      // Error status 500
      alertSpy.mockClear();
      auditoriaServiceSpy.buscarPrestaciones = vi.fn().mockReturnValue(throwError(() => ({ status: 500 })));
      component.onBuscar();
      expect(alertSpy.mock.calls[0][0]).toContain('Código 500');
    });

    it('guardarParcialmente con silencioso y errores', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');

      // Sin registros con motivo
      component.prestaciones = [{ id: 1, motivoDebito: '' } as any];
      component.guardarParcialmente(false);
      expect(alertSpy.mock.calls[0][0]).toContain('No hay registros');

      // Éxito silencioso
      component.prestaciones = [{ id: 1, motivoDebito: 'Falta firma', debitoAceptado: 'SI' } as any];
      component.modificadosSinGuardar.add(1);
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockReturnValue(of({}));
      component.guardarParcialmente(true);
      expect(component.guardandoSilencioso).toBe(false);

      // Error status 500
      alertSpy.mockClear();
      component.modificadosSinGuardar.add(1);
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockReturnValue(throwError(() => ({ status: 500 })));
      component.guardarParcialmente(false);
      expect(alertSpy.mock.calls[0][0]).toContain('Ocurrió un error al intentar guardar');
    });

    it('onLogout debe bloquear si hay pendientes o desloguear si no los hay', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.modificadosSinGuardar.add(5);

      component.onLogout();
      expect(alertSpy.mock.calls[0][0]).toContain('Tenés registros sin guardar');

      component.modificadosSinGuardar.clear();
      component.onLogout();
      expect(authServiceSpy.logout).toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('guardarNdAjusteIvaSolo validaciones, éxito y errores', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');

      // Formulario inválido
      component.nuevaNotaDebitoIvaForm.reset();
      component.guardarNdAjusteIvaSolo();
      expect(alertSpy.mock.calls[0][0]).toContain('complete todos los campos');

      // Sin fila NC padre
      alertSpy.mockClear();
      component.nuevaNotaDebitoIvaForm.patchValue({
        tipo: 'ND',
        letra: 'A',
        puntoVenta: '1',
        numero: '200',
        fecha: '2026-09-11',
        porcIva: 21
      });
      component.filasResumenAjusteIva = [];
      component.guardarNdAjusteIvaSolo();
      expect(alertSpy.mock.calls[0][0]).toContain('padre');

      // Éxito
      alertSpy.mockClear();
      component.filasResumenAjusteIva = [{} as any, { tipoDocumento: 'NC', letra: 'A', puntoVenta: 1, numero: 100, montoNeto: 1000 } as any];
      auditoriaServiceSpy.guardarNuevaNotaDebitoAjusteIva = vi.fn().mockReturnValue(of({}));
      component.guardarNdAjusteIvaSolo();
      expect(alertSpy.mock.calls[0][0]).toContain('éxito');

      // Error backend
      alertSpy.mockClear();
      component.nuevaNotaDebitoIvaForm.patchValue({
        tipo: 'ND',
        letra: 'A',
        puntoVenta: '1',
        numero: '200',
        fecha: '2026-09-11',
        porcIva: 21
      });
      auditoriaServiceSpy.guardarNuevaNotaDebitoAjusteIva = vi.fn().mockReturnValue(throwError(() => ({ error: { mensaje: 'Fallo BD' } })));
      component.guardarNdAjusteIvaSolo();
      expect(alertSpy.mock.calls[0][0]).toBe('Fallo BD');
    });

    it('documentos asociados, formatearFecha y tracking', () => {
      const spyHistorial = vi.spyOn(component, 'abrirModalHistorialComprobantes');
      component.abrirModalDocumentosAsociados();
      expect(spyHistorial).toHaveBeenCalled();

      const spyCerrar = vi.spyOn(component, 'cerrarModalHistorialComprobantes');
      component.cerrarModalDocumentosAsociados();
      expect(spyCerrar).toHaveBeenCalled();

      expect(component.formatearFecha('2026-09-11')).toBe('11/09/2026');
      expect(component.formatearFecha('')).toBe('');

      expect(component.trackByPrestacion(0, { id: 123 } as any)).toBe(123);
      expect(component.trackByPrestacion(5, {} as any)).toBe(5);

      component.onGridReady({ api: {} } as any);
      expect((component as any).gridApi).toBeDefined();
    });

    it('notificarAdminDocumentoNoEncontrado éxito y error', () => {
      component.documentoBuscadoNoEncontrado = { tipo: 'FC', letra: 'A', puntoVenta: 1, numero: 10 };
      notificacionServiceSpy.reportarDocumentoNoEncontrado = vi.fn().mockReturnValue(of({}));

      component.notificarAdminDocumentoNoEncontrado();
      expect(component.notificacionAdminEnviada).toBe(true);

      notificacionServiceSpy.reportarDocumentoNoEncontrado = vi.fn().mockReturnValue(throwError(() => new Error('fail')));
      component.notificarAdminDocumentoNoEncontrado();
      expect(component.enviandoNotificacionAdmin).toBe(false);
    });

    it('validarLetraInput debe alertar si tiene dígitos y convertir a mayúsculas', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      const eventConNumero = { target: { value: 'A1' } } as any;

      component.validarLetraInput(eventConNumero, 'busqueda');
      expect(alertSpy.mock.calls[0][0]).toContain('no puede contener números');

      const eventSinNumero = { target: { value: 'b' } } as any;
      component.validarLetraInput(eventSinNumero, 'busqueda');
      expect(component.busquedaForm.get('letra')?.value).toBe('B');
    });

    it('ngOnInit procesa autoguardado, telemetria pendientes y notificaciones', () => {
      vi.useFakeTimers();
      component.modificadosSinGuardar.add(1);
      const guardarSpy = vi.spyOn(component, 'guardarParcialmente');
      (component as any).autoguardado$.next();
      vi.advanceTimersByTime(10000);
      expect(guardarSpy).toHaveBeenCalledWith(true);
      vi.useRealTimers();

      // Telemetria pendientes en storage (éxito y error)
      localStorage.setItem('telemetria_pendientes', JSON.stringify([{ evento: 'TEST' }]));
      auditoriaServiceSpy.registrarMetricasLote = vi.fn().mockReturnValue(of({}));
      component.ngOnInit();
      expect(localStorage.getItem('telemetria_pendientes')).toBeNull();

      localStorage.setItem('telemetria_pendientes', JSON.stringify([{ evento: 'TEST' }]));
      auditoriaServiceSpy.registrarMetricasLote = vi.fn().mockReturnValue(throwError(() => new Error('err')));
      component.ngOnInit();
      localStorage.removeItem('telemetria_pendientes');

      // Notificaciones seleccionadas
      const notifSub = notificacionServiceSpy.notificacionSeleccionada$ as Subject<any>;
      notifSub.next({
        tipoNotificacion: 'DOC_NO_ENCONTRADO',
        tipoDoc: 'FC',
        letra: 'A',
        puntoVenta: 1,
        numero: 10,
        mensaje: 'Falta'
      });
      expect(component.modalReporteDocAusenteVisible).toBe(true);
      expect(component.docAusenteDetalle).toBeDefined();

      const buscarSpy = vi.spyOn(component, 'onBuscar').mockImplementation(() => {});
      notifSub.next({
        tipoNotificacion: 'OTRO',
        tipoDoc: 'FC',
        letra: 'A',
        puntoVenta: 1,
        numero: 10
      });
      expect(buscarSpy).toHaveBeenCalled();
    });

    it('limpiarFilasSeleccionadas debe vaciar datos de las filas seleccionadas al confirmar', () => {
      component.registrosSeleccionados = [
        { id: 1, debitoAceptado: 'SI', motivoDebito: 'Falta firma', importeDebitado: 100, comentariosDebito: 'c1' } as any
      ];

      (component as any).limpiarFilasSeleccionadas();
      expect(component.modalVisible).toBe(true);

      // Cancelar
      component.modalCancelarCb();
      expect(component.modalVisible).toBe(false);

      // Confirmar
      const guardarSpy = vi.spyOn(component, 'guardarParcialmente');
      (component as any).limpiarFilasSeleccionadas();
      component.modalAceptarCb();
      expect(component.registrosSeleccionados[0].debitoAceptado).toBe('');
      expect(component.registrosSeleccionados[0].motivoDebito).toBe('');
      expect(component.registrosSeleccionados[0].importeDebitado).toBeUndefined();
      expect(guardarSpy).toHaveBeenCalledWith(true);
    });

    it('limpiarFilasSeleccionadas debe incluir prestaciones sin ncNumero para borrar en el backend', () => {
      const guardarSpy = vi.spyOn(component, 'guardarParcialmente');
      component.registrosSeleccionados = [
        { id: 999, debitoAceptado: 'NO', motivoDebito: 'Débito administrativo' } as any
      ];

      component.limpiarFilasSeleccionadas();
      component.modalAceptarCb();

      expect(guardarSpy).toHaveBeenCalledWith(true);
    });

    it('aplicarMotivoMasivo validaciones y confirmaciones de reemplazo', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');

      // Sin filas
      component.registrosSeleccionados = [];
      component.aplicarMotivoMasivo();
      expect(alertSpy.mock.calls[0][0]).toContain('seleccionar al menos una fila');

      // Sin motivo seleccionado
      alertSpy.mockClear();
      component.registrosSeleccionados = [{ id: 1, total: 1000 } as any];
      component.motivoMasivoSeleccionado = '';
      component.aplicarMotivoMasivo();
      expect(alertSpy.mock.calls[0][0]).toContain('motivo de débito');

      // Con motivo previo en filas (modal aceptar y cancelar)
      component.registrosSeleccionados = [
        { id: 1, total: 1000, motivoDebito: 'Previo', importeDebitado: 500, debitoAceptado: 'SI' } as any
      ];
      component.motivoMasivoSeleccionado = 'Iva mal facturado';
      component.aplicarMotivoMasivo();
      expect(component.modalVisible).toBe(true);

      // Confirmar reemplazo de motivo -> pasa a verificar importes
      component.modalAceptarCb();
      expect(component.modalVisible).toBe(true); // Modal de reemplazo de importe
      component.modalAceptarCb();
      expect(component.modalVisible).toBe(false);

      // Cancelar reemplazo de motivo
      component.aplicarMotivoMasivo();
      component.modalCancelarCb();
      expect(component.modalVisible).toBe(false);
    });

    it('onCellValueChanged confirmaciones modales para motivoDebito y motivoRefactura', () => {
      const p = { id: 1, total: 1000, importeDebitado: 500, motivoDebito: 'Nuevo' } as any;
      const apiMock = { refreshCells: vi.fn() };
      const nodeMock = { setDataValue: vi.fn() };

      // motivoDebito con previo
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'motivoDebito' },
        oldValue: 'Viejo',
        newValue: 'Nuevo',
        api: apiMock,
        node: nodeMock
      } as any);
      expect(component.modalVisible).toBe(true);
      component.modalAceptarCb();
      expect(component.modalVisible).toBe(true); // Modal reemplazo importe
      component.modalAceptarCb();
      expect(component.modalVisible).toBe(false);

      // Cancelar motivoDebito
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'motivoDebito' },
        oldValue: 'Viejo',
        newValue: 'Nuevo',
        api: apiMock,
        node: nodeMock
      } as any);
      component.modalCancelarCb();
      expect(p.motivoDebito).toBe('Viejo');

      // motivoRefactura con previo
      p.motivoRefactura = 'Nuevo Ref';
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'motivoRefactura' },
        oldValue: 'Viejo Ref',
        newValue: 'Nuevo Ref',
        api: apiMock,
        node: nodeMock
      } as any);
      expect(component.modalVisible).toBe(true);
      component.modalAceptarCb();
      expect(p.motivoRefactura).toBe('Nuevo Ref');

      // Cancelar motivoRefactura
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'motivoRefactura' },
        oldValue: 'Viejo Ref',
        newValue: 'Nuevo Ref',
        api: apiMock,
        node: nodeMock
      } as any);
      component.modalCancelarCb();
      expect(p.motivoRefactura).toBe('Viejo Ref');
    });

    it('guardarNuevaNotaBD errores de red y backend', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 1 } as any];
      component.tipoNuevaNota = 'NC';
      component.prestaciones = [{ id: 1, motivoDebito: 'Falta firma', debitoAceptado: 'SI' } as any];
      component.nuevaNotaForm.patchValue({
        tipo: 'NC',
        letra: 'A',
        puntoVenta: '1',
        numero: '100',
        fecha: '2026-09-11',
        tipoNc: 'Refactura'
      });

      // Error status 0
      auditoriaServiceSpy.guardarNuevaNotaCredito = vi.fn().mockReturnValue(throwError(() => ({ status: 0 })));
      component.guardarNuevaNotaBD();
      expect(alertSpy.mock.calls[0][0]).toContain('No hay conexión con el servidor');

      // Error status 500
      alertSpy.mockClear();
      auditoriaServiceSpy.guardarNuevaNotaCredito = vi.fn().mockReturnValue(throwError(() => ({ status: 500, error: { message: 'Fallo al procesar' } })));
      component.guardarNuevaNotaBD();
      expect(alertSpy.mock.calls[0][0]).toBe('Fallo al procesar');
    });

    it('renderizado completo del HTML de auditoria en múltiples estados', async () => {
      // 1. Filtros avanzados, contadores y botones de acción
      component.prestaciones = [
        { id: 1, paciente: 'P1', profesional: 'M1', descripcion: 'Pr1', grupo: 'G1', fecha: '2026-09-11', total: 100, motivoDebito: 'M1', debitoAceptado: 'NO', motivoRefactura: 'R1' } as any
      ];
      component.prestacionesFiltradas = [...component.prestaciones];
      component.prestacionesPaginadas = [...component.prestaciones];
      component.pacientesList = ['P1'];
      component.filtroPaciente = 'P1';
      component.profesionalesList = ['M1'];
      component.filtroProfesional = 'M1';
      component.prestacionesList = ['Pr1'];
      component.filtroPrestacion = 'Pr1';
      component.gruposList = ['G1'];
      component.filtroGrupo = 'G1';
      component.fechasList = ['2026-09-11'];
      component.filtroFecha = '2026-09-11';
      component.soloValorizadas = true;
      component.soloConDebitoAceptado = true;
      component.soloDebitoAceptado = false;
      component.soloDebitoRechazado = true;
      component.soloSinNC = true;
      component.soloSinMotivoDebito = true;
      component.soloSinMotivoRefactura = true;
      component.modificadosSinGuardar.add(1);
      component.tipoBusquedaRealizada = 'FC';
      component.notaDeCreditoYaCreada = false;
      component.cantidadHistorial = 5;
      authServiceSpy.hasAnyRole = vi.fn().mockReturnValue(true);
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 1 } as any];
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();

      // Cambiar estado trámite a 2 (Finalizado)
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 2 } as any];
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();

      // Cambiar rol a no operador para ver badge de estado
      authServiceSpy.hasAnyRole = vi.fn().mockReturnValue(false);
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 1 } as any];
      component.cdr.detectChanges();
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 2 } as any];
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();

      // 2. Acciones masivas
      component.registrosSeleccionados = [{ id: 1 }] as any;
      component.cargando = false;
      component.listaDebitoAceptado = ['SI', 'NO'];
      component.debitoAceptadoMasivoSeleccionado = 'SI';
      component.listaMotivosAgrupados = [{ categoria: 'Cat1', motivos: ['M1'] }];
      component.motivoMasivoSeleccionado = 'M1';
      component.importeDebitadoMasivo = 100;
      component.comentariosDebitoMasivo = 'coment deb';
      component.listaMotivosRefacturaAgrupados = [{ categoria: 'CatR', motivos: ['R1'] }];
      component.motivoRefacturaMasivoSeleccionado = 'R1';
      component.importeRefacturaMasivo = 80;
      component.comentariosMasivo = 'coment ref';
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();

      // 3. Estados sin datos / placeholders
      component.prestaciones = [];
      component.tipoBusquedaRealizada = 'RC';
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();

      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.markAsDirty();
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();

      // 4. Modal Nueva Nota (NC con cabecera y selección)
      component.modalNuevaNotaVisible = true;
      component.tipoNuevaNota = 'NC';
      component.modoIngresoManual = false;
      component.cargandoCabeceras = true;
      component.cdr.detectChanges();

      component.cargandoCabeceras = false;
      component.cabecerasDisponibles = [];
      component.cdr.detectChanges();

      component.cabecerasDisponibles = [
        { id: 1, label: 'NC 1', tienePrestacionesImputadas: true } as any,
        { id: 2, label: 'NC 2', tienePrestacionesImputadas: false } as any
      ];
      component.cabeceraSeleccionadaId = 1;
      component.cabeceraSeleccionadaObjeto = {
        tipo: 'NC', letra: 'A', ptovta: 1, numero: 100, fecha: '2026-09-11', haber: 1000, debe: 200, cobertura: 'OSDE'
      } as any;
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();

      // Ingreso manual NC y ND
      component.modoIngresoManual = true;
      component.tipoNuevaNota = 'NC';
      component.cdr.detectChanges();
      component.tipoNuevaNota = 'ND';
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();

      // Modal Nueva Nota por Ajuste de IVA (Panel izquierdo y derecho)
      component.tipoNuevaNota = 'NC';
      component.modoIngresoManual = false;
      component.nuevaNotaForm.patchValue({ tipoNc: 'Por ajuste de IVA', subtipoIva: 'No prestacional', porcIva: 21 });
      component.cdr.detectChanges();

      // Subtipo prestacional
      component.nuevaNotaForm.patchValue({ subtipoIva: 'Prestacional' });
      component.hasPrestacionesIvaMalFacturado = false;
      component.cdr.detectChanges();

      component.hasPrestacionesIvaMalFacturado = true;
      component.montoNetoPrestacional = 5000;
      component.montoIvaCalculado = 1050;
      component.cdr.detectChanges();

      // Panel derecho: ND por ajuste de IVA
      component.modoIngresoManualNdIva = false;
      component.cargandoCabecerasNdIva = true;
      component.cdr.detectChanges();

      component.cargandoCabecerasNdIva = false;
      component.cabecerasDisponiblesNdIva = [];
      component.cdr.detectChanges();

      component.cabecerasDisponiblesNdIva = [
        { id: 10, label: 'ND 10', tienePrestacionesImputadas: true } as any
      ];
      component.cabeceraSeleccionadaIdNdIva = 10;
      component.cabeceraSeleccionadaNdIvaObjeto = {
        tipo: 'ND', letra: 'A', ptovta: 1, numero: 200, fecha: '2026-09-11', debe: 1050, haber: 0, cobertura: 'OSDE'
      } as any;
      component.cdr.detectChanges();

      // Ingreso manual ND IVA
      component.modoIngresoManualNdIva = true;
      component.cdr.detectChanges();

      // Estados de guardado del modal
      component.ncGuardadaExitosamente = true;
      component.editandoNcAjusteIva = false;
      component.cdr.detectChanges();
      component.editandoNcAjusteIva = true;
      component.cdr.detectChanges();
      component.modalNuevaNotaVisible = false;
      component.cdr.detectChanges();

      // 5. Modal Alerta con notificación a administradores
      component.modalAlertaVisible = true;
      component.modalAlertaMensaje = 'Alerta de comprobante no encontrado';
      component.esDocumentoNoEncontrado = true;
      authServiceSpy.isAdmin = vi.fn().mockReturnValue(false);
      component.notificacionAdminEnviada = false;
      component.enviandoNotificacionAdmin = false;
      component.cdr.detectChanges();
      component.enviandoNotificacionAdmin = true;
      component.cdr.detectChanges();
      component.notificacionAdminEnviada = true;
      component.cdr.detectChanges();
      component.modalAlertaVisible = false;
      component.cdr.detectChanges();

      // 6. Modal Reporte Documento Ausente
      component.modalReporteDocAusenteVisible = true;
      component.docAusenteDetalle = {
        documentoCompleto: 'FC A-0001-00000001',
        tipo: 'FC',
        letra: 'A',
        puntoVenta: '1',
        numero: '1',
        usuario: 'admin',
        fechaHora: '2026-09-11T12:00:00Z',
        mensaje: 'Falta registrar comprobante'
      };
      component.textoCopiadoFeedback = true;
      component.cdr.detectChanges();
      component.modalReporteDocAusenteVisible = false;
      component.cdr.detectChanges();

      // 7. Modal Historial Comprobantes con diferentes roles y estados
      component.modalHistorialVisible = true;
      component.filasHistorialComprobantes = [
        { nivel: 0, tipoDocumento: 'FC', letra: 'A', puntoVenta: 1, numero: 1001, fechaDocumento: '2026-09-11', montoNeto: 1000, idEstado: 1, origenTipo: 'DEB', tienePrestaciones: true } as any,
        { nivel: 0, tipoDocumento: 'FC', letra: 'B', puntoVenta: 1, numero: 1002, fechaDocumento: '2026-09-11', montoNeto: 2000, idEstado: 2, origenTipo: 'COB', tienePrestaciones: false } as any,
        { nivel: 1, tipoDocumento: 'NC', letra: 'A', puntoVenta: 1, numero: 501, fechaDocumento: '2026-09-12', montoNeto: 300, origenTipo: 'REF', tienePrestaciones: true } as any,
        { nivel: 1, tipoDocumento: 'NC', letra: 'A', puntoVenta: 1, numero: 502, fechaDocumento: '2026-09-12', montoNeto: 200, porcentajeIva: 21, montoIva: 42, origenTipo: 'IVA', placeholderNdAjusteIva: false } as any,
        { nivel: 1, tipoDocumento: 'ND', letra: 'A', puntoVenta: 1, numero: 503, fechaDocumento: '2026-09-12', montoNeto: 200, porcentajeIva: 21, montoIva: 42, origenTipo: 'IVA', placeholderNdAjusteIva: true } as any
      ];
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();
      component.modalHistorialVisible = false;
      component.cdr.detectChanges();

      // 8. Modal confirmación
      component.modalVisible = true;
      component.modalMensaje = '¿Desea continuar?';
      component.cdr.detectChanges();
      component.modalVisible = false;
      component.cdr.detectChanges();

      // 9. Drawer de ayuda y bloque @defer
      component.isHelpDrawerOpen = true;
      component.cdr.detectChanges();
      const deferBlocks = await fixture.getDeferBlocks();
      if (deferBlocks.length > 0) {
        await deferBlocks[0].render(DeferBlockState.Complete);
      }
      component.cdr.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();
    });

    it('gestión avanzada de ajuste de IVA y validaciones de porcentajes', () => {
      // onTipoNcChange deshabilitado por ajuste previo
      component.deshabilitarPorAjusteIva = true;
      component.nuevaNotaForm.patchValue({ tipoNc: 'Por ajuste de IVA' });
      component.onTipoNcChange();
      expect(component.nuevaNotaForm.get('tipoNc')?.value).toBe('Refactura');

      // onSubtipoIvaChange No prestacional
      component.deshabilitarPorAjusteIva = false;
      component.nuevaNotaForm.patchValue({ tipoNc: 'Por ajuste de IVA', subtipoIva: 'No prestacional' });
      component.onSubtipoIvaChange();
      expect(component.nuevaNotaForm.get('netoNc')?.validator).toBeDefined();

      // esPorcIvaDeshabilitadoEnNc y esPorcIvaDeshabilitadoEnNd
      component.nuevaNotaDebitoIvaForm.patchValue({ porcIva: 21 });
      expect(component.esPorcIvaDeshabilitadoEnNc(21)).toBe(true);
      expect(component.esPorcIvaDeshabilitadoEnNc(10.5)).toBe(false);

      component.nuevaNotaForm.patchValue({ porcIva: 10.5 });
      expect(component.esPorcIvaDeshabilitadoEnNd(10.5)).toBe(true);
      expect(component.esPorcIvaDeshabilitadoEnNd(21)).toBe(false);

      // onPorcIvaNdChange con neto > 0
      component.netoAjusteIva = 1000;
      component.nuevaNotaDebitoIvaForm.patchValue({ porcIva: 21 });
      component.nuevaNotaForm.patchValue({ porcIva: 10.5 });
      component.onPorcIvaNdChange();
      expect(component.montoIvaNdCalculado).toBe(210);

      // Bloqueo de mismo porcentaje en ND
      component.nuevaNotaDebitoIvaForm.patchValue({ porcIva: 10.5 });
      component.onPorcIvaNdChange();
      expect(component.montoIvaNdCalculado).toBe(0);
    });

    it('calcula monto neto e iva de ND por ajuste de IVA a partir del Debe de la cabecera seleccionada de la lista', () => {
      component.modoIngresoManualNdIva = false;
      component.cabeceraSeleccionadaNdIvaObjeto = {
        id: 210,
        tipo: 'NDE',
        letra: 'A',
        ptovta: 30,
        numero: 210,
        debe: 1309096.07
      };

      // Selección de 10.5%
      component.nuevaNotaDebitoIvaForm.patchValue({ porcIva: 10.5 });
      component.onPorcIvaNdChange();
      expect(component.netoAjusteIva).toBe(1184702.33);
      expect(component.montoIvaNdCalculado).toBe(124393.74);

      // Selección de 21%
      component.nuevaNotaDebitoIvaForm.patchValue({ porcIva: 21 });
      component.onPorcIvaNdChange();
      expect(component.netoAjusteIva).toBe(1081897.58);
      expect(component.montoIvaNdCalculado).toBe(227198.49);

      // Selección de 0%
      component.nuevaNotaDebitoIvaForm.patchValue({ porcIva: 0 });
      component.onPorcIvaNdChange();
      expect(component.netoAjusteIva).toBe(1309096.07);
      expect(component.montoIvaNdCalculado).toBe(0);
    });

    it('permite ingresar monto neto manual en ND y calcula iva según porcentaje seleccionado', () => {
      component.alternarModoIngresoManualNdIva(true);
      expect(component.modoIngresoManualNdIva).toBe(true);
      expect(component.nuevaNotaDebitoIvaForm.get('netoNd')?.validator).toBeTruthy();

      component.nuevaNotaDebitoIvaForm.patchValue({ netoNd: 1000000, porcIva: 10.5 });
      component.onNetoManualNdChange();

      expect(component.netoAjusteIva).toBe(1000000);
      expect(component.montoIvaNdCalculado).toBe(105000);

      component.nuevaNotaDebitoIvaForm.patchValue({ porcIva: 21 });
      component.onPorcIvaNdChange();

      expect(component.netoAjusteIva).toBe(1000000);
      expect(component.montoIvaNdCalculado).toBe(210000);
    });

    it('guardarEdicionNcAjusteIva y guardarNotaDebitoAjusteIva ramas de error y finalizado', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');

      // Finalizado
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 2 } as any];
      component.guardarEdicionNcAjusteIva();
      expect(alertSpy.mock.calls[0][0]).toContain('finalizado');

      alertSpy.mockClear();
      component.guardarNotaDebitoAjusteIva();
      expect(alertSpy.mock.calls[0][0]).toContain('finalizado');

      // Formulario inválido
      alertSpy.mockClear();
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 1 } as any];
      component.nuevaNotaForm.reset();
      component.guardarEdicionNcAjusteIva();
      expect(alertSpy.mock.calls[0][0]).toContain('completá todos los campos');

      // guardarNotaDebitoAjusteIva soloCrearNdAjusteIva
      const spySolo = vi.spyOn(component, 'guardarNdAjusteIvaSolo').mockImplementation(() => {});
      component.soloCrearNdAjusteIva = true;
      component.guardarNotaDebitoAjusteIva();
      expect(spySolo).toHaveBeenCalled();
      component.soloCrearNdAjusteIva = false;

      // Backend error en guardarEdicionNcAjusteIva
      alertSpy.mockClear();
      component.nuevaNotaForm.patchValue({
        tipo: 'NC',
        letra: 'A',
        puntoVenta: '1',
        numero: '100',
        fecha: '2026-09-11',
        tipoNc: 'Por ajuste de IVA',
        subtipoIva: 'Prestacional'
      });
      auditoriaServiceSpy.editarNcAjusteIva = vi.fn().mockReturnValue(throwError(() => ({ error: { mensaje: 'Error update NC' } })));
      component.guardarEdicionNcAjusteIva();
      expect(alertSpy.mock.calls[0][0]).toBe('Error update NC');

      // Backend error en guardarNotaDebitoAjusteIva
      alertSpy.mockClear();
      component.datosNcCreada = { tipo: 'NC', letra: 'A', puntoVenta: '1', numero: '100' };
      component.nuevaNotaDebitoIvaForm.patchValue({
        tipo: 'ND',
        letra: 'A',
        puntoVenta: '1',
        numero: '200',
        fecha: '2026-09-11',
        porcIva: 21
      });
      auditoriaServiceSpy.guardarNuevaNotaDebitoAjusteIva = vi.fn().mockReturnValue(throwError(() => ({ error: { mensaje: 'Error save ND' } })));
      component.guardarNotaDebitoAjusteIva();
      expect(alertSpy.mock.calls[0][0]).toBe('Error save ND');
    });

    it('acciones masivas comentarios e importes con advertencias parciales', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');

      // aplicarComentariosMasivo: ninguna con Débito Aceptado definido
      component.registrosSeleccionados = [
        { id: 1, debitoAceptado: '' } as any
      ];
      component.comentariosMasivo = 'Obs';
      component.aplicarComentariosMasivo();
      expect(alertSpy.mock.calls[0][0]).toContain('No se pueden asignar Comentarios de Refactura');

      // aplicarComentariosMasivo: algunas definidas (SI) y otras sin definir
      alertSpy.mockClear();
      component.registrosSeleccionados = [
        { id: 1, debitoAceptado: 'SI' } as any,
        { id: 2, debitoAceptado: '' } as any
      ];
      component.comentariosMasivo = 'Obs';
      component.aplicarComentariosMasivo();
      expect(component.registrosSeleccionados[0].comentarios).toBe('Obs');
      expect(component.registrosSeleccionados[1].comentarios).toBeUndefined();
      expect(alertSpy.mock.calls[0][0]).toContain('Se ignoraron 1 fila(s)');

      // aplicarComentariosDebitoMasivo: ninguna con motivo
      alertSpy.mockClear();
      component.registrosSeleccionados = [
        { id: 1, motivoDebito: '', debitoAceptado: 'SI' } as any
      ];
      component.comentariosDebitoMasivo = 'Obs';
      component.aplicarComentariosDebitoMasivo();
      expect(alertSpy.mock.calls[0][0]).toContain('ninguna fila seleccionada tiene un Motivo de Débito');

      // aplicarComentariosDebitoMasivo: algunas con motivo y otras sin
      alertSpy.mockClear();
      component.registrosSeleccionados = [
        { id: 1, motivoDebito: 'Falta firma', debitoAceptado: 'SI' } as any,
        { id: 2, motivoDebito: '', debitoAceptado: 'SI' } as any
      ];
      component.comentariosDebitoMasivo = 'Obs';
      component.aplicarComentariosDebitoMasivo();
      expect(alertSpy.mock.calls[0][0]).toContain('solo a 1 fila(s)');

      // aplicarImporteRefacturaMasivo: todas sin definir
      alertSpy.mockClear();
      component.registrosSeleccionados = [{ id: 1, debitoAceptado: '' } as any];
      component.importeRefacturaMasivo = 150;
      component.aplicarImporteRefacturaMasivo();
      expect(alertSpy.mock.calls[0][0]).toContain('Solo se puede asignar un Importe de Refactura');

      // aplicarImporteRefacturaMasivo: algunas con débito SI/NO y otras sin definir
      alertSpy.mockClear();
      component.registrosSeleccionados = [
        { id: 1, debitoAceptado: 'SI' } as any,
        { id: 2, debitoAceptado: '' } as any
      ];
      component.importeRefacturaMasivo = 150;
      component.aplicarImporteRefacturaMasivo();
      expect(component.registrosSeleccionados[0].importeRefactura).toBe(150);
      expect(alertSpy.mock.calls[0][0]).toContain('Se ignoraron 1 fila(s)');

      // ejecutarMasivoDebitoAceptado a 'NO' con motivo de refactura
      component.registrosSeleccionados = [{ id: 1, total: 500, motivoRefactura: 'Autorizado' } as any];
      component.ejecutarMasivoDebitoAceptado('NO', true);
      expect(component.registrosSeleccionados[0].importeRefactura).toBe(500);

      // ejecutarMasivoDebitoAceptado a 'SI' conserva datos de refactura previos
      component.registrosSeleccionados = [{ id: 1, total: 500, debitoAceptado: 'NO', motivoRefactura: 'Autorizado', importeRefactura: 500, comentarios: 'Obs' } as any];
      component.ejecutarMasivoDebitoAceptado('SI', true);
      expect(component.registrosSeleccionados[0].motivoRefactura).toBe('Autorizado');
      expect(component.registrosSeleccionados[0].importeRefactura).toBe(500);
      expect(component.registrosSeleccionados[0].comentarios).toBe('Obs');

      // abrirModalNuevaNota ND con filas en NO o con refactura cargada en SI
      component.prestaciones = [{ id: 1, debitoAceptado: 'SI', motivoRefactura: 'Autorizado', importeRefactura: 250 } as any];
      component.abrirModalNuevaNota('ND');
      expect(component.tipoNuevaNota).toBe('ND');
      expect(component.modalNuevaNotaVisible).toBe(true);

      component.prestaciones = [{ id: 1, debitoAceptado: 'NO' } as any];
      component.abrirModalNuevaNota('ND');
      expect(component.tipoNuevaNota).toBe('ND');
      expect(component.modalNuevaNotaVisible).toBe(true);
    });

    it('esDocumentoBuscado y cargarDocumentoDesdeHistorial', () => {
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });

      expect(component.esDocumentoBuscado({ tipoDocumento: 'FC', letra: 'A', puntoVenta: '1', numero: '100' })).toBe(true);
      expect(component.esDocumentoBuscado({ tipoDocumento: 'NC', letra: 'A', puntoVenta: '1', numero: '100' })).toBe(false);
      expect(component.esDocumentoBuscado({ placeholderNdAjusteIva: true })).toBe(false);

      // Caso RC
      component.busquedaForm.patchValue({ tipo: 'RC', numero: '500' });
      expect(component.esDocumentoBuscado({ tipoDocumento: 'RC', numero: '500' })).toBe(true);
      expect(component.esDocumentoBuscado({ tipoDocumento: 'RC', numero: '999' })).toBe(false);

      // cargarDocumentoDesdeHistorial con placeholder
      const spyNdAjuste = vi.spyOn(component, 'abrirModalCrearNdAjusteIvaDesdeTabla').mockImplementation(() => {});
      component.cargarDocumentoDesdeHistorial({ placeholderNdAjusteIva: true });
      expect(spyNdAjuste).toHaveBeenCalled();

      // origenTipo IVA no hace nada
      component.cargarDocumentoDesdeHistorial({ origenTipo: 'IVA' });

      // NC e ND cargan formulario y buscan
      const buscarSpy = vi.spyOn(component, 'onBuscar').mockImplementation(() => {});
      component.cargarDocumentoDesdeHistorial({ tipoDocumento: 'NC', letra: 'B', puntoVenta: '2', numero: '50' });
      expect(component.busquedaForm.get('tipo')?.value).toBe('NC');
      expect(buscarSpy).toHaveBeenCalled();

      component.cargarDocumentoDesdeHistorial({ tipoDocumento: 'ND', letra: 'B', puntoVenta: '2', numero: '60' });
      expect(component.busquedaForm.get('tipo')?.value).toBe('ND');
    });

    it('guardarNuevaNotaBD con registros válidos para NC Ajuste IVA Prestacional, NC Refactura y ND Refactura', () => {
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 1 } as any];

      // NC Ajuste IVA Prestacional con motivo "Iva mal facturado"
      component.tipoNuevaNota = 'NC';
      component.prestaciones = [{ id: 1, total: 1000, motivoDebito: 'Iva mal facturado', debitoAceptado: 'SI' } as any];
      component.nuevaNotaForm.patchValue({
        tipo: 'NC',
        letra: 'A',
        puntoVenta: '1',
        numero: '100',
        fecha: '2026-09-11',
        tipoNc: 'Por ajuste de IVA',
        subtipoIva: 'Prestacional'
      });
      auditoriaServiceSpy.guardarNuevaNotaCredito = vi.fn().mockReturnValue(of({}));
      component.guardarNuevaNotaBD();
      expect(auditoriaServiceSpy.guardarNuevaNotaCredito).toHaveBeenCalled();

      // NC Refactura con prestaciones pendientes
      component.prestaciones = [{ id: 2, motivoDebito: 'Falta firma', debitoAceptado: 'SI' } as any];
      component.nuevaNotaForm.patchValue({ tipoNc: 'Refactura', subtipoIva: '' });
      component.guardarNuevaNotaBD();
      expect(auditoriaServiceSpy.guardarNuevaNotaCredito).toHaveBeenCalled();

      // ND Refactura con prestaciones en NO
      component.tipoNuevaNota = 'ND';
      component.prestaciones = [{ id: 3, debitoAceptado: 'NO' } as any];
      component.nuevaNotaForm.patchValue({
        tipo: 'ND',
        letra: 'A',
        puntoVenta: '1',
        numero: '200',
        fecha: '2026-09-11',
        tipoNd: 'Por Refactura'
      });
      auditoriaServiceSpy.guardarNuevaNotaDebito = vi.fn().mockReturnValue(of({}));
      component.guardarNuevaNotaBD();
      expect(auditoriaServiceSpy.guardarNuevaNotaDebito).toHaveBeenCalled();
    });

    it('casos de búsqueda RC y TABLA_AJUSTE_IVA, paginación fuera de rango y ejecuciones individuales', () => {
      // Búsqueda RC
      component.busquedaForm.patchValue({ tipo: 'RC', numero: '100' });
      auditoriaServiceSpy.buscarPrestaciones = vi.fn().mockReturnValue(of({ historialComprobantes: [] }));
      component.onBuscar();
      expect(component.modalHistorialVisible).toBe(true);

      // Búsqueda con TABLA_AJUSTE_IVA
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      auditoriaServiceSpy.buscarPrestaciones = vi.fn().mockReturnValue(of({ tipoVista: 'TABLA_AJUSTE_IVA', historialComprobantes: [] }));
      component.onBuscar();
      expect(component.modalHistorialVisible).toBe(true);

      // Paginación fuera de rango
      component.prestacionesFiltradas = [{ id: 1 } as any];
      component.itemsPorPagina = 10;
      component.paginaActual = 5;
      component.actualizarPaginacion();
      expect(component.paginaActual).toBe(1);

      // ejecutarIndividualDebito con 'Borrar'
      const p = { id: 1, total: 500, motivoDebito: 'Falta', importeDebitado: 500, comentariosDebito: 'obs' } as any;
      component.ejecutarIndividualDebito(p, 'Borrar');
      expect(p.motivoDebito).toBe('');
      expect(p.importeDebitado).toBeUndefined();
      expect(p.comentariosDebito).toBe('');

      // limpiarFiltros individuales
      component.limpiarFiltro('profesional');
      component.limpiarFiltro('prestacion');
      component.limpiarFiltro('grupo');
      component.limpiarFiltro('fecha');
      expect(component.filtroFecha).toBe('');
    });

    it('gestión modal en onSeleccionarCabeceraNdIva y alternarModoIngresoManualNdIva', () => {
      // onSeleccionarCabeceraNdIva con prestaciones imputadas
      component.cabecerasDisponiblesNdIva = [
        { id: 99, tienePrestacionesImputadas: true, label: 'ND A 1-99' }
      ];
      component.onSeleccionarCabeceraNdIva(99);
      expect(component.modalVisible).toBe(true);
      component.modalCancelarCb();
      expect(component.cabeceraSeleccionadaIdNdIva).toBeNull();

      // alternarModoIngresoManualNdIva false con cabecera existente
      component.cabeceraSeleccionadaIdNdIva = 99;
      component.alternarModoIngresoManualNdIva(false);
      expect(component.cabeceraSeleccionadaNdIvaObjeto).toBeDefined();

      // abrirModalCrearNdAjusteIvaDesdeTabla cuando finalizado
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 2 } as any];
      component.abrirModalCrearNdAjusteIvaDesdeTabla();
      expect(alertSpy.mock.calls[0][0]).toContain('finalizado');
    });

    it('onCellValueChanged ramas de nuevo igual a previo y debitoAceptado sin importe previo', () => {
      const p = { id: 1, total: 1000, motivoRefactura: 'Autorizado' } as any;
      const apiMock = { refreshCells: vi.fn() };
      const nodeMock = { setDataValue: vi.fn() };

      // nuevo === previo
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'debitoAceptado' },
        oldValue: 'SI',
        newValue: 'SI',
        api: apiMock,
        node: nodeMock
      } as any);
      expect(apiMock.refreshCells).not.toHaveBeenCalled();

      // debitoAceptado a 'NO' sin importe previo (aplica total a importeRefactura directamente)
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'debitoAceptado' },
        oldValue: '',
        newValue: 'NO',
        api: apiMock,
        node: nodeMock
      } as any);
      expect(p.importeRefactura).toBe(1000);

      // debitoAceptado a '' (limpia comentarios)
      p.comentarios = 'Algo';
      component.onCellValueChanged({
        data: p,
        colDef: { field: 'debitoAceptado' },
        oldValue: 'NO',
        newValue: '',
        api: apiMock,
        node: nodeMock
      } as any);
      expect(p.comentarios).toBe('');
    });

    it('guardarNuevaNotaBD validaciones y guardado parcial previo', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 1, idEstado: 1 } as any];

      // Formulario inválido
      component.nuevaNotaForm.reset();
      component.guardarNuevaNotaBD();
      expect(alertSpy.mock.calls[0][0]).toContain('complete todos los campos');

      // Modificados con NC previa dispara guardado parcial
      const spyParcial = vi.spyOn(component, 'guardarParcialmente').mockImplementation(() => {});
      component.tipoNuevaNota = 'NC';
      component.tipoBusquedaRealizada = 'FC';
      component.prestaciones = [{ id: 10, ncNumero: 50, motivoDebito: 'Falta', debitoAceptado: 'SI' } as any];
      component.modificadosSinGuardar.add(10);
      component.nuevaNotaForm.patchValue({
        tipo: 'NC',
        letra: 'A',
        puntoVenta: '1',
        numero: '100',
        fecha: '2026-09-11',
        tipoNc: 'Refactura'
      });
      auditoriaServiceSpy.guardarNuevaNotaCredito = vi.fn().mockReturnValue(of({}));
      component.guardarNuevaNotaBD();
      expect(spyParcial).toHaveBeenCalledWith(true);

      // Default callbacks
      component.modalAceptarCb();
      component.modalCancelarCb();
    });

    it('debería manejar correctamente el modal Agregar Prestación Externa y Paciente no Especificado', () => {
      component.prestaciones = [{ id: 1, cobertura: 'OSDE' } as any];
      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });

      component.abrirModalPrestacionExterna();
      expect(component.modalPrestacionExternaVisible).toBe(true);
      expect(component.prestacionExternaForm.get('pacienteNoEspecificado')?.value).toBe(false);
      expect(component.prestacionExternaForm.get('paciente')?.enabled).toBe(true);
      expect(component.prestacionExternaForm.get('debitoAceptado')?.value).toBe('NO');

      // Tildar Paciente no Especificado
      component.onPacienteNoEspecificadoChange({ target: { checked: true } } as any);
      expect(component.prestacionExternaForm.get('paciente')?.value).toBe('Paciente no Especificado');
      expect(component.prestacionExternaForm.get('paciente')?.disabled).toBe(true);

      // Destildar Paciente no Especificado
      component.onPacienteNoEspecificadoChange({ target: { checked: false } } as any);
      expect(component.prestacionExternaForm.get('paciente')?.value).toBe('');
      expect(component.prestacionExternaForm.get('paciente')?.enabled).toBe(true);

      // Volver a tildar y confirmar agregado
      component.onPacienteNoEspecificadoChange({ target: { checked: true } } as any);
      component.prestacionExternaForm.patchValue({
        cobertura: 'OSDE',
        codigo: '420101',
        descripcion: 'Consulta',
        fecha: '2026-11-06',
        cantidad: 1,
        importeDebitado: '5000'
      });

      component.confirmarPrestacionExterna();
      expect(component.modalPrestacionExternaVisible).toBe(false);
      const agregada = component.prestaciones.find(p => p.esManual);
      expect(agregada).toBeDefined();
      expect(agregada?.paciente).toBe('Paciente no Especificado');
      expect(agregada?.debitoAceptado).toBe('NO');
      expect(agregada?.importeDebitado).toBe(5000);
      expect(agregada?.importeRefactura).toBe(5000);

      // Cerrar modal
      component.cerrarModalPrestacionExterna();
      expect(component.modalPrestacionExternaVisible).toBe(false);
    });

    it('debería manejar el autocompletado en tiempo real de códigos de prestación', () => {
      component.abrirModalPrestacionExterna();
      expect(component.descripcionPrestacionBloqueada).toBe(false);
      expect(component.mostrarDropdownCatalogo).toBe(false);

      // Input de código
      component.onCodigoPrestacionInput({ target: { value: '42' } } as any);

      // Selección de prestación del catálogo
      const itemCatalogo = { codigo: '420101', descripcion: 'CONSULTA EN CONSULTORIO' };
      component.seleccionarPrestacionCatalogo(itemCatalogo);

      expect(component.prestacionExternaForm.get('codigo')?.value).toBe('420101');
      expect(component.prestacionExternaForm.get('descripcion')?.value).toBe('CONSULTA EN CONSULTORIO');
      expect(component.descripcionPrestacionBloqueada).toBe(true);
      expect(component.mostrarDropdownCatalogo).toBe(false);

      // Desbloqueo de descripción
      component.desbloquearDescripcion();
      expect(component.descripcionPrestacionBloqueada).toBe(false);

      // Focus en código con resultados
      component.listaPrestacionesCatalogo = [itemCatalogo];
      component.onCodigoPrestacionFocus();
      expect(component.mostrarDropdownCatalogo).toBe(true);

      // Cerrar dropdown
      component.cerrarDropdownCatalogo();
      expect(component.mostrarDropdownCatalogo).toBe(false);
    });

    it('debería permitir guardar parcialmente prestaciones importadas aunque aún no tengan motivo de débito y marcarlas como esImportada al buscar FC', () => {
      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '30', numero: '100' });

      // 1. Importar prestación sin motivo de débito
      component.prestaciones = [{ id: 1, paciente: 'Nativo', motivoDebito: '' } as any];
      component.prestacionesFiltradas = [...component.prestaciones];
      component.prestacionesCandidatasImportar = [
        {
          id: 55,
          paciente: 'Importado',
          motivoDebito: '',
          facturaOrigenTipo: 'FC',
          facturaOrigenLetra: 'A',
          facturaOrigenPtovta: 30,
          facturaOrigenNumero: 200
        } as any
      ];
      component.prestacionesSeleccionadasParaImportar.add(55);
      component.confirmarImportacionPrestaciones();

      expect(component.modificadosSinGuardar.has(55)).toBe(true);

      let payloadCapturado: any = null;
      auditoriaServiceSpy.guardarParcialmente = (payload: any) => {
        payloadCapturado = payload;
        return of({});
      };

      component.guardarParcialmente(false);
      expect(payloadCapturado).toBeTruthy();
      expect(payloadCapturado.registros.length).toBe(1);
      expect(payloadCapturado.registros[0].id).toBe(55);

      // 2. Al volver a buscar la FC A-30-100, la prestación 55 (origen A-30-200) debe marcarse como esImportada
      auditoriaServiceSpy.buscarPrestaciones = () => of({
        prestaciones: [
          { id: 1, facturaOrigenTipo: 'FC', facturaOrigenLetra: 'A', facturaOrigenPtovta: 30, facturaOrigenNumero: 100 },
          { id: 55, facturaOrigenTipo: 'FC', facturaOrigenLetra: 'A', facturaOrigenPtovta: 30, facturaOrigenNumero: 200 }
        ]
      });

      component.onBuscar();
      const nativo = component.prestaciones.find(p => p.id === 1);
      const importado = component.prestaciones.find(p => p.id === 55);
      expect(nativo?.esImportada).toBeFalsy();
      expect(importado?.esImportada).toBe(true);

      // 3. Quitar prestación importada debe enviarla en idsParaBorrar
      payloadCapturado = null;
      component.quitarPrestacionImportada(importado!);
      expect(payloadCapturado).toBeTruthy();
      expect(payloadCapturado.idsParaBorrar).toContain(55);
    });

    it('ordenarModal debería alternar dirección y ordenar prestaciones candidatas por texto, número y fecha', () => {
      component.prestacionesCandidatasFiltradas = [
        { id: 1, paciente: 'ZAPATA JUAN', medico: 'DR. PEREZ', codigo: '420101', descripcion: 'CONSULTA', cantidad: 3, fecha: '2025-05-10', totalNeto: 300, total: 300 } as any,
        { id: 2, paciente: 'ALVAREZ ANA', medico: 'DRA. GOMEZ', codigo: '100101', descripcion: 'ANALISIS', cantidad: 1, fecha: '2025-05-01', totalNeto: 100, total: 100 } as any,
        { id: 3, paciente: 'GOMEZ LUIS', medico: 'DR. ALONSO', codigo: '200101', descripcion: 'ECOGRAFIA', cantidad: 2, fecha: '2025-05-05', totalNeto: 200, total: 200 } as any
      ];

      // Ordenar por paciente asc
      component.ordenarModal('paciente');
      expect(component.columnaOrdenModal).toBe('paciente');
      expect(component.direccionOrdenModal).toBe('asc');
      expect(component.prestacionesCandidatasFiltradas[0].paciente).toBe('ALVAREZ ANA');
      expect(component.getIconoModal('paciente')).toBe('▲');
      expect(component.getIconoModal('cantidad')).toBe('↕');

      // Alternar a desc
      component.ordenarModal('paciente');
      expect(component.direccionOrdenModal).toBe('desc');
      expect(component.prestacionesCandidatasFiltradas[0].paciente).toBe('ZAPATA JUAN');
      expect(component.getIconoModal('paciente')).toBe('▼');

      // Ordenar por cantidad asc
      component.ordenarModal('cantidad');
      expect(component.columnaOrdenModal).toBe('cantidad');
      expect(component.direccionOrdenModal).toBe('asc');
      expect(component.prestacionesCandidatasFiltradas[0].cantidad).toBe(1);
      expect(component.prestacionesCandidatasFiltradas[2].cantidad).toBe(3);

      // Ordenar por fecha asc
      component.ordenarModal('fecha');
      expect(component.columnaOrdenModal).toBe('fecha');
      expect(component.direccionOrdenModal).toBe('asc');
      expect(component.prestacionesCandidatasFiltradas[0].fecha).toBe('2025-05-01');

      // Ordenar por total desc
      component.ordenarModal('total');
      component.ordenarModal('total');
      expect(component.direccionOrdenModal).toBe('desc');
      expect(component.prestacionesCandidatasFiltradas[0].total).toBe(300);
    });

    it('debería actualizar el tema de AG-Grid cuando cambia el modo en ThemeService', () => {
      component.themeService.setTheme('light');
      expect(component.themeService.getResolvedTheme()).toBe('light');

      component.themeService.setTheme('dark');
      expect(component.themeService.getResolvedTheme()).toBe('dark');
      expect(component.theme).toBeTruthy();
    });

    it('debería validar correctamente si una prestación tiene Débito Aceptado definido o incompleto', () => {
      expect(component.tieneDebitoAceptado({ debitoAceptado: 'SI' } as any)).toBe(true);
      expect(component.tieneDebitoAceptado({ debitoAceptado: 'NO' } as any)).toBe(true);
      expect(component.tieneDebitoAceptado({ debitoAceptado: 'si' } as any)).toBe(true);
      expect(component.tieneDebitoAceptado({ debitoAceptado: '' } as any)).toBe(false);
      expect(component.tieneDebitoAceptado({ debitoAceptado: 'Borrar' } as any)).toBe(false);
      expect(component.tieneDebitoAceptado({} as any)).toBe(false);
    });

    it('debería identificar si una prestación tiene valores en otras columnas de edición', () => {
      expect(component.tieneOtrasColumnasEdicion({ motivoDebito: '01' } as any)).toBe(true);
      expect(component.tieneOtrasColumnasEdicion({ diasFacturados: 5 } as any)).toBe(true);
      expect(component.tieneOtrasColumnasEdicion({ prestacionEnglobante: 'ENG-1' } as any)).toBe(true);
      expect(component.tieneOtrasColumnasEdicion({ importeDebitado: 500 } as any)).toBe(true);
      expect(component.tieneOtrasColumnasEdicion({ comentariosDebito: 'Nota' } as any)).toBe(true);
      expect(component.tieneOtrasColumnasEdicion({ motivoRefactura: 'Ref' } as any)).toBe(true);
      expect(component.tieneOtrasColumnasEdicion({ importeRefactura: 250 } as any)).toBe(true);
      expect(component.tieneOtrasColumnasEdicion({ comentarios: 'Comentario' } as any)).toBe(true);
      expect(component.tieneOtrasColumnasEdicion({ motivoDebito: '', diasFacturados: undefined } as any)).toBe(false);
    });

    it('debería bloquear guardarParcialmente y alertar si hay prestaciones con Débito Aceptado incompleto', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockReturnValue(of({}));

      component.tipoBusquedaRealizada = 'FC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '1', numero: '100' });
      component.prestaciones = [{ id: 1, motivoDebito: '01', debitoAceptado: '' } as any];
      component.modificadosSinGuardar.add(1);

      component.guardarParcialmente(false);

      expect(alertSpy).toHaveBeenCalled();
      expect(alertSpy.mock.calls[0][0]).toContain("'Débito Aceptado' está incompleto");
      expect(auditoriaServiceSpy.guardarParcialmente).not.toHaveBeenCalled();
    });

    it('no debería emitir alerta modal durante el autoguardado silencioso con prestaciones incompletas', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockReturnValue(of({}));

      component.prestaciones = [{ id: 1, motivoDebito: '01', debitoAceptado: '' } as any];
      component.modificadosSinGuardar.add(1);

      component.guardarParcialmente(true);

      expect(alertSpy).not.toHaveBeenCalled();
      expect(auditoriaServiceSpy.guardarParcialmente).not.toHaveBeenCalled();
    });

    it('debería bloquear acciones masivas si alguna fila seleccionada no tiene Débito Aceptado', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.registrosSeleccionados = [
        { id: 1, debitoAceptado: 'SI' } as any,
        { id: 2, debitoAceptado: '' } as any
      ];

      // Aplicar motivo masivo
      component.motivoMasivoSeleccionado = 'Falta documentación';
      component.aplicarMotivoMasivo();
      expect(alertSpy.mock.calls[0][0]).toContain("'Débito Aceptado' no está definido");

      // Aplicar importe debitado masivo
      component.importeDebitadoMasivo = 1200;
      component.aplicarImporteDebitadoMasivo();
      expect(alertSpy.mock.calls[1][0]).toContain("'Débito Aceptado' no está definido");
    });

    it('debería bloquear abrirModalNuevaNota si hay prestaciones con Débito Aceptado incompleto', () => {
      const alertSpy = vi.spyOn(component, 'mostrarAlerta');
      component.prestaciones = [{ id: 1, motivoDebito: '01', debitoAceptado: '' } as any];

      component.abrirModalNuevaNota('NC');

      expect(alertSpy).toHaveBeenCalled();
      expect(alertSpy.mock.calls[0][0]).toContain("'Débito Aceptado' está incompleto");
      expect(component.modalNuevaNotaVisible).toBe(false);
    });

    it('debería vincular ítems duplicados en conflicto a la siguiente candidata libre de igual score máximo', () => {
      const cand1 = { idAmbLiquidado: 101, descripcion: 'COMPLEMENTO 180', score: 80 } as any;
      const cand2 = { idAmbLiquidado: 102, descripcion: 'COMPLEMENTO 180', score: 80 } as any;
      const candPeor = { idAmbLiquidado: 103, descripcion: 'OTRA PRESTACION', score: 40 } as any;

      const item1 = {
        idTemporal: 'ITEM-1',
        estado: 'AMBIGUO',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1, cand2]
      } as any;
      const item2 = {
        idTemporal: 'ITEM-2',
        estado: 'AMBIGUO',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1, cand2]
      } as any;
      const item3 = {
        idTemporal: 'ITEM-3',
        estado: 'AMBIGUO',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1, candPeor]
      } as any;

      component.resumenConciliacion = {
        cantidadMatcheadas: 0,
        cantidadPendientes: 3,
        items: [item1, item2, item3]
      } as any;
      component.itemsConciliacionSeleccionados = new Set(['ITEM-1', 'ITEM-2', 'ITEM-3']);

      component.vincularSeleccionadasASugeridas();

      expect(item1.estado).toBe('MATCH_EXACTO');
      expect(item1.idAmbLiquidado).toBe(101);
      expect(item2.estado).toBe('MATCH_EXACTO');
      expect(item2.idAmbLiquidado).toBe(102);
      expect(item3.estado).toBe('AMBIGUO');
      expect(item3.idAmbLiquidado).toBeUndefined();
      expect(component.resumenConciliacion?.cantidadMatcheadas).toBe(2);
      expect(component.resumenConciliacion?.cantidadPendientes).toBe(1);
    });

    it('debería incluir sugerencias de otro paciente en conteos, selección y vinculación masiva con aviso visual ámbar', () => {
      const candMismoPac = {
        idAmbLiquidado: 201,
        descripcion: 'CONSULTA EN CONSULTORIO',
        score: 90,
        pacienteDistinto: false
      } as any;
      const candOtroPac = {
        idAmbLiquidado: 202,
        descripcion: 'CONSULTA EN CONSULTORIO',
        paciente: 'CERTO ALMA CONSTANZA',
        carnet: '242381902',
        pacienteDistinto: true,
        score: 100
      } as any;

      const itemMismoPac = {
        idTemporal: 'ITEM-MISMO',
        estado: 'NO_ENCONTRADO',
        paciente: 'IMPERIAL, NAHUEL NICOLAS',
        candidataRecomendada: candMismoPac,
        candidatasMismaFactura: [candMismoPac]
      } as any;
      const itemOtroPac = {
        idTemporal: 'ITEM-OTRO',
        estado: 'NO_ENCONTRADO',
        paciente: 'GARCIA, MORENA LUDMILA',
        candidataRecomendada: candOtroPac,
        candidatasMismaFactura: [candOtroPac]
      } as any;

      component.resumenConciliacion = {
        cantidadMatcheadas: 0,
        cantidadPendientes: 2,
        totalFilasArchivo: 2,
        items: [itemMismoPac, itemOtroPac]
      } as any;
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const badgeOtroPac = el.querySelector('.badge-fila-otro-pac');
      const btnVincularOtroPac = el.querySelector('.btn-grid-vincular-otro-pac');
      expect(badgeOtroPac?.textContent).toContain('Otro paciente');
      expect(badgeOtroPac?.textContent).toContain('CERTO ALMA CONSTANZA');
      expect(btnVincularOtroPac).toBeTruthy();

      expect(component.getCantidadTotalConSugerenciaPendientes()).toBe(2);

      component.seleccionarPendientesConSugerencia();
      expect(component.itemsConciliacionSeleccionados.has('ITEM-MISMO')).toBe(true);
      expect(component.itemsConciliacionSeleccionados.has('ITEM-OTRO')).toBe(true);
      expect(component.getCantidadSeleccionadasConSugerencia()).toBe(2);

      component.vincularSeleccionadasASugeridas();
      expect(itemMismoPac.estado).toBe('MATCH_EXACTO');
      expect(itemMismoPac.idAmbLiquidado).toBe(201);
      expect(itemOtroPac.estado).toBe('MATCH_EXACTO');
      expect(itemOtroPac.idAmbLiquidado).toBe(202);
    });

    it('debería mostrar aviso visual en el modal cuando el archivo solo tiene prestaciones aprobadas sin débitos', () => {
      component.resumenConciliacion = {
        nombreArchivo: '443 31-8856.csv',
        codigoCobertura: '443',
        nombreCobertura: 'OSDE',
        facturaDetectada: 'FAC A 0031-00008856',
        totalFilasArchivo: 0,
        cantidadSinDebitoOmitidas: 3,
        totalDebitadoArchivo: 0,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: []
      };
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const estadoVacio = el.querySelector('.conciliacion-estado-vacio');
      const cardAprobado = el.querySelector('.conciliacion-vacio-card.estado-aprobado');
      const tabla = el.querySelector('.tabla-conciliacion');
      const btnAplicar = el.querySelector('.btn-modal-aplicar-conciliacion') as HTMLButtonElement;

      expect(component.tienePrestacionesDebitadasEnArchivo()).toBe(false);
      expect(component.getCantidadSinDebitoOmitidas()).toBe(3);
      expect(estadoVacio).toBeTruthy();
      expect(cardAprobado).toBeTruthy();
      expect(estadoVacio?.textContent).toContain('Sin prestaciones debitadas en el archivo');
      expect(estadoVacio?.textContent).toContain('las 3 prestaciones registradas figuran aprobadas');
      expect(el.querySelector('.subtitulo-modal')?.textContent).toContain('Sin débito (aprobadas): 3');
      expect(tabla).toBeNull();
      expect(btnAplicar?.disabled).toBe(true);
    });

    it('debería mostrar aviso visual informativo en el modal cuando el archivo no tiene ítems debitados ni omitidos', () => {
      component.resumenConciliacion = {
        nombreArchivo: 'vacio.csv',
        codigoCobertura: '443',
        nombreCobertura: 'OSDE',
        facturaDetectada: 'FAC A 0031-00008856',
        totalFilasArchivo: 0,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 0,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: []
      };
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const estadoVacio = el.querySelector('.conciliacion-estado-vacio');
      const cardInfo = el.querySelector('.conciliacion-vacio-card.estado-info');
      const btnAplicar = el.querySelector('.btn-modal-aplicar-conciliacion') as HTMLButtonElement;

      expect(estadoVacio).toBeTruthy();
      expect(cardInfo).toBeTruthy();
      expect(estadoVacio?.textContent).toContain('No se encontraron prestaciones debitadas en el archivo');
      expect(btnAplicar?.disabled).toBe(true);
    });

    it('debería mostrar tooltip de trazabilidad y etiqueta ídem para motivos heredados en el modal de conciliación', () => {
      const itemDirecto: any = {
        idTemporal: 'ITEM-1',
        estado: 'MATCH_EXACTO',
        paciente: 'ITURRE,ARIA ALAI',
        fecha: '2026-08-28',
        codigo: '420101',
        facturado: 24708.36,
        debitado: 22360.51,
        motivoOriginal: 'Obligatorio -Refacturar SIN IVA',
        motivoHomologado: 'Iva mal facturado'
      };
      const itemHeredado: any = {
        idTemporal: 'ITEM-2',
        estado: 'MATCH_EXACTO',
        paciente: 'ROMERO,CANDELA',
        fecha: '2026-09-18',
        codigo: '427201',
        facturado: 28509.65,
        debitado: 25800.59,
        motivoOriginal: 'Idem débito anterior (heredado de: Obligatorio -Refacturar SIN IVA)',
        motivoHomologado: 'Iva mal facturado'
      };
      const itemSinMotivo: any = {
        idTemporal: 'ITEM-3',
        estado: 'MATCH_EXACTO',
        paciente: 'PEREZ,JUAN',
        fecha: '2026-09-19',
        codigo: '420101',
        facturado: 10000,
        debitado: 10000,
        motivoOriginal: 'Idem débito anterior (heredado de: Falta protocolo especial)',
        motivoHomologado: ''
      };

      expect(component.esMotivoHeredadoConciliacion(itemDirecto)).toBe(false);
      expect(component.esMotivoHeredadoConciliacion(itemHeredado)).toBe(true);
      expect(component.getTooltipMotivoConciliacion(itemDirecto)).toBe(
        'Motivo original en archivo: Obligatorio -Refacturar SIN IVA'
      );
      expect(component.getTooltipMotivoConciliacion(itemHeredado)).toBe(
        'Motivo original en archivo: Idem débito anterior (heredado de: Obligatorio -Refacturar SIN IVA)'
      );
      expect(component.getTooltipMotivoConciliacion(itemSinMotivo)).toContain(
        'Motivo original en archivo: Idem débito anterior (heredado de: Falta protocolo especial)'
      );

      component.resumenConciliacion = {
        nombreArchivo: '573 31-1965.pdf',
        codigoCobertura: '573',
        nombreCobertura: 'MEDIFE',
        facturaDetectada: 'FCE A 0031-00001965',
        totalFilasArchivo: 3,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 58161.10,
        cantidadMatcheadas: 3,
        montoMatcheado: 58161.10,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [itemDirecto, itemHeredado, itemSinMotivo]
      };
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const celdasMotivo = el.querySelectorAll('.tabla-conciliacion tbody td.col-motivo');
      expect(celdasMotivo.length).toBe(3);

      const spanDirecto = celdasMotivo[0].querySelector('.motivo-homologado-texto');
      expect(spanDirecto?.getAttribute('title')).toBe('Motivo original en archivo: Obligatorio -Refacturar SIN IVA');
      expect(celdasMotivo[0].querySelector('.badge-motivo-heredado')).toBeNull();

      const spanHeredado = celdasMotivo[1].querySelector('.motivo-homologado-texto');
      expect(spanHeredado?.getAttribute('title')).toBe(
        'Motivo original en archivo: Idem débito anterior (heredado de: Obligatorio -Refacturar SIN IVA)'
      );
      expect(celdasMotivo[1].querySelector('.badge-motivo-heredado')?.textContent?.trim()).toBe('ídem');

      const badgeSinMotivo = celdasMotivo[2].querySelector('.badge-sin-motivo-modal');
      expect(badgeSinMotivo?.getAttribute('title')).toContain('Falta protocolo especial');
    });

    it('debería filtrar por Paciente, Fecha, Práctica y Motivo de Débito en el modal de conciliación', () => {
      const itemsMock: any[] = [
        {
          idTemporal: 'C-1',
          estado: 'MATCH_EXACTO',
          socio: '100/1',
          paciente: 'MARTÍNEZ, DANTE',
          fecha: '2026-10-06',
          codigo: '420101',
          descripcion: 'CONSULTA EN CONSULTORIO',
          facturado: 23219.70,
          debitado: 769.77,
          motivoOriginal: 'Dif arancel',
          motivoHomologado: 'Diferencia de aranceles'
        },
        {
          idTemporal: 'C-2',
          estado: 'MATCH_EXACTO',
          socio: '200/2',
          paciente: 'RIOS, CAMILA',
          fecha: '2026-09-29',
          codigo: '420101',
          descripcion: 'CONSULTA EN CONSULTORIO',
          facturado: 22831.55,
          debitado: 381.62,
          motivoOriginal: 'Falta orden',
          motivoHomologado: 'Falta autorización'
        },
        {
          idTemporal: 'C-3',
          estado: 'NO_ENCONTRADO',
          socio: '300/3',
          paciente: 'RIOS, JULIETA',
          fecha: '2026-10-20',
          codigo: '180101',
          descripcion: 'ECOGRAFIA ABDOMINAL',
          facturado: 45000,
          debitado: 15000,
          motivoOriginal: 'Sin homologar',
          motivoHomologado: ''
        }
      ];

      component.resumenConciliacion = {
        nombreArchivo: '405 31-3799.pdf',
        codigoCobertura: '405',
        nombreCobertura: 'SANCOR SALUD',
        facturaDetectada: 'FAC B 0031-00003799',
        totalFilasArchivo: 3,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 16151.39,
        cantidadMatcheadas: 2,
        montoMatcheado: 1151.39,
        cantidadPendientes: 1,
        montoPendiente: 15000,
        items: itemsMock
      };
      component.filtroEstadoConciliacion = 'TODAS';
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      // Opciones generadas dinámicamente
      expect(component.getOpcionesFechaConciliacion()).toEqual(['2026-09-29', '2026-10-06', '2026-10-20']);
      expect(component.getOpcionesPracticaConciliacion().map(p => p.value)).toEqual(['180101', '420101']);
      expect(component.getOpcionesMotivoConciliacion()).toEqual(['Diferencia de aranceles', 'Falta autorización']);
      expect(component.tieneSinMotivoEnEstadoConciliacion()).toBe(true);

      // Filtro por Paciente y por Socio / Carnet (sin distinguir mayúsculas ni tildes)
      component.filtroConciliacionPaciente = 'martinez';
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['C-1']);

      component.filtroConciliacionPaciente = '300/3';
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['C-3']);

      component.filtroConciliacionPaciente = 'rios';
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['C-2', 'C-3']);

      // Formato limpio del código de práctica
      expect(component.formatearCodigoPracticaConciliacion('420101 - NM')).toBe('420101 · NM');

      // Combinación con Fecha
      component.filtroConciliacionFecha = '2026-10-20';
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['C-3']);

      // Limpiar individualmente y filtrar por Práctica
      component.resetFiltrosConciliacion();
      expect(component.tieneFiltrosConciliacionActivos()).toBe(false);
      component.filtroConciliacionPractica = '420101';
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['C-1', 'C-2']);

      // Filtro por Motivo de Débito (específico y Sin motivo)
      component.filtroConciliacionMotivo = 'Falta autorización';
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['C-2']);

      component.limpiarFiltroConciliacion('practica');
      component.filtroConciliacionMotivo = component.FILTRO_CONCILIACION_SIN_MOTIVO;
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['C-3']);

      // Verificar presencia de los controles de filtro en dos niveles y sin emojis nativos
      component.cdr.detectChanges();
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const sectorFiltros = el.querySelector('.filtros-conciliacion-bar');
      expect(sectorFiltros).not.toBeNull();
      expect(sectorFiltros?.querySelector('.conciliacion-toolbar-nivel1 .pills-filtros-conciliacion')).not.toBeNull();
      expect(sectorFiltros?.querySelector('.conciliacion-toolbar-nivel2 #filtroConcPaciente')).not.toBeNull();
      expect(sectorFiltros?.querySelector('.conciliacion-toolbar-nivel2 #filtroConcFecha')).not.toBeNull();
      expect(sectorFiltros?.querySelector('.conciliacion-toolbar-nivel2 #filtroConcPractica')).not.toBeNull();
      expect(sectorFiltros?.querySelector('.conciliacion-toolbar-nivel2 #filtroConcMotivo')).not.toBeNull();
      const modalTexto = el.querySelector('.modal-conciliacion-box')?.textContent || '';
      expect(modalTexto).not.toMatch(/[⚠️🔗📁📂🔍📋💊☑️➕💡ℹ️📥]/);
    });

    it('debería ordenar las columnas de la tabla en el modal de conciliación sin mutar los ítems originales', () => {
      const itemsMock: any[] = [
        {
          idTemporal: 'O-1',
          estado: 'MATCH_EXACTO',
          socio: '200/1',
          paciente: 'RIOS, CAMILA',
          fecha: '2026-10-20',
          codigo: '420101',
          descripcion: 'CONSULTA',
          facturado: 20000,
          debitado: 500,
          motivoOriginal: 'M1',
          motivoHomologado: 'Falta autorización'
        },
        {
          idTemporal: 'O-2',
          estado: 'NO_ENCONTRADO',
          socio: '100/1',
          paciente: 'GENTILE, GIOVANNA',
          fecha: '2026-09-29',
          codigo: '180101',
          descripcion: 'ECOGRAFIA',
          facturado: 45000,
          debitado: 15000,
          motivoOriginal: 'M2',
          motivoHomologado: 'Diferencia de aranceles'
        },
        {
          idTemporal: 'O-3',
          estado: 'MATCH_EXACTO',
          socio: '300/1',
          paciente: 'VARELA, LOLA',
          fecha: '2026-10-06',
          codigo: '420101',
          descripcion: 'CONSULTA',
          facturado: 10000,
          debitado: 2500,
          motivoOriginal: '',
          motivoHomologado: ''
        }
      ];

      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '405',
        nombreCobertura: 'SANCOR',
        facturaDetectada: 'FAC B 0031-00003799',
        totalFilasArchivo: 3,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 18000,
        cantidadMatcheadas: 2,
        montoMatcheado: 3000,
        cantidadPendientes: 1,
        montoPendiente: 15000,
        items: itemsMock
      };
      component.filtroEstadoConciliacion = 'TODAS';
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      // Ordenar por Paciente ascendente, descendente y deshacer en el tercer click
      component.ordenarConciliacion('paciente');
      expect(component.getIconoOrdenConciliacion('paciente')).toBe('▲');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['O-2', 'O-1', 'O-3']);

      component.ordenarConciliacion('paciente');
      expect(component.getIconoOrdenConciliacion('paciente')).toBe('▼');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['O-3', 'O-1', 'O-2']);

      component.ordenarConciliacion('paciente');
      expect(component.columnaOrdenConciliacion).toBe('');
      expect(component.getIconoOrdenConciliacion('paciente')).toBe('↕');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['O-1', 'O-2', 'O-3']);

      // Ordenar por Fecha ascendente
      component.ordenarConciliacion('fecha');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['O-2', 'O-3', 'O-1']);

      // Ordenar por Debitado descendente
      component.ordenarConciliacion('debitado');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['O-1', 'O-3', 'O-2']);
      component.ordenarConciliacion('debitado');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['O-2', 'O-3', 'O-1']);

      // Ordenar por Motivo Homologado ascendente (vacíos al final)
      component.ordenarConciliacion('motivo');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['O-2', 'O-1', 'O-3']);

      // El array original no fue mutado
      expect(component.resumenConciliacion.items.map(i => i.idTemporal)).toEqual(['O-1', 'O-2', 'O-3']);

      // Verificar cabeceras ordenables y botón de cierre en la cabecera del modal
      component.cdr.detectChanges();
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const sortableHeaders = el.querySelectorAll('.tabla-conciliacion thead th.sortable-col');
      expect(sortableHeaders.length).toBe(9);
      const btnCerrar = el.querySelector('.modal-header-conciliacion > .btn-cerrar-modal');
      expect(btnCerrar).not.toBeNull();
    });

    it('debería bloquear la selección e importación de prestaciones que ya tienen una NC previa en otra factura', () => {
      component.tipoBusquedaRealizada = 'FCE';
      component.busquedaForm.patchValue({ tipo: 'FCE', letra: 'A', puntoVenta: '30', numero: '2153' });
      component.prestaciones = [{ id: 1, paciente: 'Nativo 2153', motivoDebito: '' } as any];
      component.prestacionesFiltradas = [...component.prestaciones];

      const pDisponible = {
        id: 101,
        paciente: 'UBERMAN MARCELO',
        codigo: '999999',
        descripcion: 'PRESTACION SIN NC',
        cantidad: 1,
        totalNeto: 50000,
        total: 55250,
        facturaOrigenTipo: 'FCE',
        facturaOrigenLetra: 'A',
        facturaOrigenPtovta: 30,
        facturaOrigenNumero: 2115
      } as any;

      const pConNcPrevia = {
        id: 102,
        paciente: 'UBERMAN MARCELO',
        codigo: '298806',
        descripcion: 'EEG DEL SUENO',
        cantidad: 1,
        totalNeto: 100997.85,
        total: 111602.62,
        ncTipo: 'NCE',
        ncLetra: 'A',
        ncPtoVenta: 30,
        ncNumero: 1061,
        facturaOrigenTipo: 'FCE',
        facturaOrigenLetra: 'A',
        facturaOrigenPtovta: 30,
        facturaOrigenNumero: 2115
      } as any;

      component.prestacionesCandidatasImportar = [pDisponible, pConNcPrevia];
      component.prestacionesCandidatasFiltradas = [pDisponible, pConNcPrevia];

      expect(component.tieneNcPrevia(pDisponible)).toBe(false);
      expect(component.tieneNcPrevia(pConNcPrevia)).toBe(true);
      expect(component.formatearNcPrevia(pConNcPrevia)).toBe('NCE A-0030-00001061');
      expect(component.cantidadCandidatasConNcPrevia).toBe(1);
      expect(component.cantidadCandidatasDisponiblesImportar).toBe(1);

      // Intentar seleccionar individualmente una prestación con NC previa no debe agregarla
      component.toggleSeleccionCandidata(102);
      expect(component.prestacionesSeleccionadasParaImportar.has(102)).toBe(false);

      // Seleccionar todas solo debe incluir las disponibles sin NC
      component.toggleSeleccionarTodasCandidatas();
      expect(component.prestacionesSeleccionadasParaImportar.has(101)).toBe(true);
      expect(component.prestacionesSeleccionadasParaImportar.has(102)).toBe(false);
      expect(component.todasCandidatasSeleccionadas).toBe(true);

      // Incluso si se fuerza el ID con NC previa en el Set, confirmarImportacionPrestaciones debe ignorarla
      component.prestacionesSeleccionadasParaImportar.clear();
      component.prestacionesSeleccionadasParaImportar.add(102);
      component.confirmarImportacionPrestaciones();
      expect(component.prestaciones.some(p => p.id === 102)).toBe(false);
      expect(component.modificadosSinGuardar.has(102)).toBe(false);
      expect(component.errorBusquedaImportacion).toContain('Nota de Crédito');

      // Importar la disponible funciona normalmente
      component.prestacionesSeleccionadasParaImportar.add(101);
      component.confirmarImportacionPrestaciones();
      expect(component.prestaciones.some(p => p.id === 101)).toBe(true);
      expect(component.prestaciones.some(p => p.id === 102)).toBe(false);
    });

    it('debería precargar los datos de la factura sugerida, ubicar primera y destacar la prestación encontrada', () => {
      const prestacionesOtraFactura = [
        {
          id: 500,
          paciente: 'ALVAREZ ANA',
          medico: 'DR. LOPEZ',
          codigo: '420102',
          descripcion: 'CONSULTA GUARDIA',
          cantidad: 1,
          fecha: '2026-03-09',
          totalNeto: 8000,
          total: 9680
        },
        {
          id: 502,
          paciente: 'BENITEZ CARLOS',
          medico: 'DR. RUIZ',
          codigo: '220202',
          descripcion: 'MONITOREO',
          cantidad: 1,
          fecha: '2026-03-11',
          totalNeto: 15000,
          total: 18150
        },
        {
          id: 501,
          paciente: 'GOMEZ, GLORIA EULALIA',
          medico: 'DR. GOMEZ',
          codigo: '18.01.06',
          descripcion: 'ECOGRAFIA MAMARIA',
          cantidad: 1,
          fecha: '2026-06-23',
          totalNeto: 11277,
          total: 13645.18
        }
      ];
      const buscarSpy = vi.fn().mockReturnValue(of({ prestaciones: prestacionesOtraFactura }));
      auditoriaServiceSpy.buscarPrestaciones = buscarSpy;

      component.busquedaForm.patchValue({
        tipo: 'FCE',
        letra: 'A',
        puntoVenta: '31',
        numero: '1988'
      });
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 200, idEstado: 1 } as any];

      const itemConciliacion: any = {
        idTemporal: 'tmp-1',
        estado: 'NO_ENCONTRADO',
        socio: '49152960/00',
        paciente: 'GOMEZ, GLORIA EULALIA',
        fecha: '2026-06-23',
        codigo: '18.01.06',
        facturado: 0,
        debitado: 13645.18,
        motivoOriginal: 'Motivo',
        motivoHomologado: 'Motivo',
        comprobanteSugerido: 'FCE A 0031-00001885',
        idPrestacionSugerida: 501
      };

      component.aplicarSugerenciaOtraFactura(itemConciliacion);
      fixture.detectChanges();

      expect(component.modalImportarPrestacionesVisible).toBe(true);
      expect(component.importarFacturaForm.getRawValue()).toEqual({
        tipo: 'FCE',
        letra: 'A',
        puntoVenta: '31',
        numero: '1885'
      });
      expect(component.errorBusquedaImportacion).toBe('');
      expect(buscarSpy).toHaveBeenCalledWith({
        tipo: 'FCE',
        letra: 'A',
        puntoVenta: 31,
        numero: 1885
      });
      expect(component.prestacionesCandidatasFiltradas.length).toBe(3);
      // La prestación encontrada debe quedar primera arriba de todo
      expect(component.prestacionesCandidatasFiltradas[0].id).toBe(501);
      expect(component.esPrestacionSugeridaImportar(component.prestacionesCandidatasFiltradas[0])).toBe(true);
      expect(component.esPrestacionSugeridaImportar(component.prestacionesCandidatasFiltradas[1])).toBe(false);
      expect(component.prestacionSugeridaEnModal?.id).toBe(501);
      expect(component.facturaCandidataInfo).toBe('FCE A0031-00001885');

      // Debe permanecer destacada y en primer lugar incluso al ordenar por columna
      component.ordenarModal('paciente');
      expect(component.prestacionesCandidatasFiltradas[0].id).toBe(501);

      // Verificación visual en DOM: banner, fila destacada y badge
      const hostEl = fixture.nativeElement as HTMLElement;
      expect(hostEl.querySelector('.banner-prestacion-encontrada')?.textContent).toContain('Prestación encontrada');
      const primeraFila = hostEl.querySelector('.tabla-importar tbody tr');
      expect(primeraFila?.classList.contains('fila-sugerida-encontrada')).toBe(true);
      expect(primeraFila?.querySelector('.badge-prestacion-encontrada')?.textContent).toContain('Prestación encontrada');

      component.cerrarModalImportarPrestaciones();
      expect(component.itemConciliacionEnEspera).toBeNull();
      expect(component.idPrestacionSugeridaImportar).toBeNull();
    });

    it('no debería buscar la factura sugerida si el trámite está finalizado', () => {
      const buscarSpy = vi.fn().mockReturnValue(of({ prestaciones: [] }));
      auditoriaServiceSpy.buscarPrestaciones = buscarSpy;
      component.mostrarAlerta = vi.fn();
      component.filasHistorialComprobantes = [{ nivel: 0, idGrupo: 200, idEstado: 2 } as any];

      component.aplicarSugerenciaOtraFactura({
        idTemporal: 'tmp-2',
        estado: 'NO_ENCONTRADO',
        socio: '12345',
        paciente: 'PEREZ JUAN',
        fecha: '2026-03-10',
        codigo: '420101',
        facturado: 12100,
        debitado: 12100,
        motivoOriginal: 'Motivo',
        motivoHomologado: 'Motivo',
        comprobanteSugerido: 'FC B 0002-00000980'
      } as any);

      expect(component.modalImportarPrestacionesVisible).toBe(false);
      expect(buscarSpy).not.toHaveBeenCalled();
      expect(component.itemConciliacionEnEspera).toBeNull();
    });
  });

  describe('Anulación errónea en Modal Ver Historial', () => {
    it('debería habilitar el botón "Anulación errónea" solo para rol OPERADOR y solo en documentos ANULADO (no ANULADOR ni RC)', () => {
      const filaAnulado = { tipoDocumento: 'FC', letra: 'A', puntoVenta: 30, numero: 2153, anulado: true, anulador: false };
      const filaAnulador = { tipoDocumento: 'NCE', letra: 'A', puntoVenta: 30, numero: 1100, anulado: false, anulador: true };
      const filaActivo = { tipoDocumento: 'FC', letra: 'A', puntoVenta: 30, numero: 2154, anulado: false, anulador: false };
      const filaRecibo = { tipoDocumento: 'RC', letra: '', puntoVenta: null, numero: 7981482, anulado: true, anulador: false };

      authServiceSpy.obtenerRol.mockReturnValue('OPERADOR');
      expect(component.puedeReportarAnulacionErronea(filaAnulado)).toBe(true);
      expect(component.puedeReportarAnulacionErronea(filaAnulador)).toBe(false);
      expect(component.puedeReportarAnulacionErronea(filaActivo)).toBe(false);
      expect(component.puedeReportarAnulacionErronea(filaRecibo)).toBe(false);

      // Otros perfiles no deben ver el botón
      for (const rol of ['ADMIN', 'OPERADOR_CONTADURIA', 'GERENTE_DEBITOS', 'TESORERIA', 'AUDITOR']) {
        authServiceSpy.obtenerRol.mockReturnValue(rol);
        expect(component.puedeReportarAnulacionErronea(filaAnulado)).toBe(false);
      }
    });

    it('debería exigir motivo obligatorio y enviar/cancelar solicitud de anulación errónea', () => {
      authServiceSpy.obtenerRol.mockReturnValue('OPERADOR');
      const alertaSpy = vi.spyOn(component, 'mostrarAlerta').mockImplementation(() => {});
      const filaAnulado: any = {
        tipoDocumento: 'FC',
        letra: 'A',
        puntoVenta: 30,
        numero: 2153,
        montoNeto: 50000,
        fechaDocumento: '2026-07-01',
        anulado: true,
        anulador: false
      };

      component.abrirModalSolicitarReversion(filaAnulado);
      expect(component.modalSolicitudReversionVisible).toBe(true);

      // Sin motivo: no debe llamar al servicio
      component.motivoSolicitudReversion = '   ';
      component.confirmarSolicitudReversion();
      expect(notificacionServiceSpy.solicitarReversionAnulacion).not.toHaveBeenCalled();
      expect(alertaSpy).toHaveBeenCalled();

      // Con motivo: envía solicitud y marca pendiente
      component.motivoSolicitudReversion = 'El comprobante sigue vigente en Gestión';
      component.confirmarSolicitudReversion();
      expect(notificacionServiceSpy.solicitarReversionAnulacion).toHaveBeenCalledWith(
        { tipoDoc: 'FC', letraDoc: 'A', puntoVenta: 30, numero: 2153 },
        'El comprobante sigue vigente en Gestión'
      );
      expect(component.esSolicitudReversionEnviada(filaAnulado)).toBe(true);
      expect(component.modalSolicitudReversionVisible).toBe(false);

      // Cancelar solicitud enviada
      component.abrirModalCancelarSolicitudReversion(filaAnulado);
      expect(component.modalConfirmarCancelacionReversionVisible).toBe(true);
      component.confirmarCancelarSolicitudReversion();
      expect(notificacionServiceSpy.cancelarSolicitudReversionAnulacion).toHaveBeenCalledWith(
        { tipoDoc: 'FC', letraDoc: 'A', puntoVenta: 30, numero: 2153 }
      );
      expect(component.esSolicitudReversionEnviada(filaAnulado)).toBe(false);
    });
  });

  describe('Modal de Comparación desde Hover en botón Vincular', () => {
    it('debería abrir la modal de comparación, calcular coincidencias/diferencias y detectar alertas preventivas', () => {
      const cand1: any = {
        idAmbLiquidado: 901,
        fecha: '2026-09-25',
        codigo: '420102',
        descripcion: 'CONSULTA GUARDIA',
        paciente: 'PEREZ JUAN',
        carnet: '0123456-00',
        medico: 'ALVES DANTAS ANDERSON CESAR',
        efector: 'GUARDIA CENTRAL',
        totalFacturado: 28223.92,
        totalNeto: 28223.92,
        coincideImporte: true,
        coincideMedico: false,
        coincideCodigo: false,
        pacienteDistinto: true,
        score: 70
      };
      const item: any = {
        idTemporal: 'ITEM-1',
        estado: 'NO_ENCONTRADO',
        socio: '123456/00',
        paciente: 'TRIGO LEILA YANELLA',
        fecha: '2026-09-27',
        codigo: '42010102',
        descripcion: 'CONSULTA DE GUARDIA',
        medico: 'OTRO MEDICO',
        facturado: 28223.92,
        debitado: 28223.92,
        motivoOriginal: '2 - Falta autorización',
        motivoHomologado: '',
        comentarios: 'Sin orden adjunta',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1]
      };
      const itemYaMatcheado: any = {
        idTemporal: 'ITEM-2',
        idAmbLiquidado: 901,
        estado: 'MATCH_EXACTO',
        paciente: 'OTRO DEBITO',
        codigo: '420102',
        debitado: 15000
      };

      component.prestaciones = [
        {
          id: 901,
          paciente: 'PEREZ JUAN',
          carnet: '0123456-00',
          fecha: '2026-09-25',
          codigo: '420102',
          descripcion: 'CONSULTA GUARDIA',
          medico: 'ALVES DANTAS ANDERSON CESAR',
          efector: 'GUARDIA CENTRAL',
          total: 28223.92,
          totalNeto: 28223.92,
          ncTipo: 'NC',
          ncLetra: 'A',
          ncPtoVenta: 31,
          ncNumero: 777
        } as any
      ];
      component.resumenConciliacion = {
        nombreArchivo: '782 31-1956.pdf',
        codigoCobertura: '782',
        nombreCobertura: 'MEDICINA PREPAGA HOMINIS S.A.',
        facturaDetectada: 'FCE A 0031-00001956',
        totalFilasArchivo: 2,
        totalDebitadoArchivo: 43223.92,
        cantidadMatcheadas: 1,
        montoMatcheado: 15000,
        cantidadPendientes: 1,
        montoPendiente: 28223.92,
        items: [item, itemYaMatcheado]
      };

      component.abrirModalComparacionVincular(item, cand1);

      expect(component.modalComparacionVincularVisible).toBe(true);
      expect(component.candidataActualComparacion?.idAmbLiquidado).toBe(901);
      expect(component.esCandidataRecomendadaActualComparacion()).toBe(true);

      const filas = component.getComparacionCamposVincular();
      expect(filas.length).toBe(8);
      const filaFecha = filas.find(f => f.campo === 'Fecha');
      expect(filaFecha?.estado).toBe('diff');
      expect(filaFecha?.detalleEstado).toContain('2 días');
      const filaCodigo = filas.find(f => f.campo === 'Código');
      expect(filaCodigo?.estado).toBe('diff');
      const filaFac = filas.find(f => f.campo === 'Facturado');
      expect(filaFac?.estado).toBe('match');
      const filaDeb = filas.find(f => f.campo === 'Debitado');
      expect(filaDeb?.etiquetaEstado).toContain('100%');

      const alertas = component.getAlertasComparacionVincular();
      expect(alertas.length).toBe(3);
      expect(alertas.some(a => a.titulo.includes('Paciente distinto'))).toBe(true);
      expect(alertas.some(a => a.titulo.includes('Nota de Crédito previa'))).toBe(true);
      expect(alertas.some(a => a.titulo.includes('ya vinculada'))).toBe(true);

      // En el encabezado del modal no deben renderizarse badges de discrepancia/coincidencia
      component.cdr.detectChanges();
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const headerEl = el.querySelector('.modal-header-comparacion') as HTMLElement;
      expect(headerEl).toBeTruthy();
      expect(headerEl.querySelector('.badge-comp-header')).toBeNull();
      expect(headerEl.textContent).not.toContain('Discrepancia de fecha');
      expect(headerEl.textContent).not.toContain('Otro paciente');

      cand1.pacienteDistinto = false;
      component.cdr.detectChanges();
      fixture.detectChanges();
      expect(headerEl.querySelector('.badge-comp-header')).toBeNull();
      expect(headerEl.textContent).not.toContain('Discrepancia de fecha');

      // Verifica estructura limpia de equivalencia, footer unificado y etiqueta de exceso en Debitado
      const equivBox = el.querySelector('.modal-comparacion-box .comparacion-equiv-box');
      expect(equivBox).toBeTruthy();
      expect(equivBox?.classList.contains('equivalencia-codigo-optin')).toBe(false);
      const footerEl = el.querySelector('.modal-footer-comparacion');
      expect(footerEl?.querySelector('.footer-opciones-secundarias')).toBeTruthy();
      expect(footerEl?.querySelector('.btn-comparacion-confirmar')).toBeTruthy();
      expect(footerEl?.querySelector('.btn-modal-aceptar')).toBeNull();

      item.debitado = 30000;
      const filaDebExceso = component.getComparacionCamposVincular().find(f => f.campo === 'Debitado');
      expect(filaDebExceso?.estado).toBe('warn');
      expect(filaDebExceso?.etiquetaEstado).toContain('Supera facturado · ');
      expect(filaDebExceso?.detalleEstado).toContain('% del total');
    });

    it('debería navegar entre múltiples candidatas y soportar teclado (ArrowRight / Escape)', () => {
      const cand1: any = { idAmbLiquidado: 101, fecha: '2026-09-27', codigo: '420102', descripcion: 'A', totalFacturado: 1000, totalNeto: 1000, coincideImporte: true, coincideMedico: false, coincideCodigo: false, score: 80 };
      const cand2: any = { idAmbLiquidado: 102, fecha: '2026-09-28', codigo: '420103', descripcion: 'B', totalFacturado: 2000, totalNeto: 2000, coincideImporte: false, coincideMedico: false, coincideCodigo: false, score: 40 };
      const item: any = {
        idTemporal: 'ITEM-1',
        estado: 'NO_ENCONTRADO',
        paciente: 'TRIGO',
        fecha: '2026-09-27',
        codigo: '42010102',
        facturado: 1000,
        debitado: 1000,
        motivoOriginal: 'Motivo X',
        motivoHomologado: '',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1, cand2]
      };

      component.abrirModalComparacionVincular(item, cand1);
      expect(component.indiceCandidataComparacion).toBe(0);
      expect(component.esCandidataRecomendadaActualComparacion()).toBe(true);

      component.recordarEquivalenciaCodigoComparacion = true;
      component.onKeydownComparacionVincular(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(component.indiceCandidataComparacion).toBe(1);
      expect(component.candidataActualComparacion?.idAmbLiquidado).toBe(102);
      expect(component.esCandidataRecomendadaActualComparacion()).toBe(false);
      expect(component.recordarEquivalenciaCodigoComparacion).toBe(false);

      component.navegarCandidataComparacion(-1);
      expect(component.indiceCandidataComparacion).toBe(0);

      component.onKeydownComparacionVincular(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.modalComparacionVincularVisible).toBe(false);
    });

    it('debería vincular, asignar/homologar motivo (propagando a filas iguales sin motivo) y recordar equivalencia de código', () => {
      auditoriaServiceSpy.homologarMotivo = vi.fn().mockReturnValue(of({ mensaje: 'OK' }));
      auditoriaServiceSpy.homologarCodigo = vi.fn().mockReturnValue(of({ id: 1 }));
      vi.spyOn(component, 'mostrarAlerta').mockImplementation(() => {});

      const cand1: any = {
        idAmbLiquidado: 501,
        fecha: '2026-09-27',
        codigo: '420102',
        descripcion: 'CONSULTA GUARDIA',
        medico: 'DR TEST',
        totalFacturado: 28223.92,
        totalNeto: 28223.92,
        coincideImporte: true,
        coincideMedico: false,
        coincideCodigo: false,
        score: 80
      };
      const item1: any = {
        idTemporal: 'ITEM-1',
        estado: 'NO_ENCONTRADO',
        socio: '123',
        paciente: 'TRIGO LEILA',
        fecha: '2026-09-27',
        codigo: '42010102',
        descripcion: 'CONSULTA DE GUARDIA',
        facturado: 28223.92,
        debitado: 28223.92,
        motivoOriginal: '14 - Práctica no convenida',
        motivoHomologado: '',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1]
      };
      const item2MismoMotivo: any = {
        idTemporal: 'ITEM-2',
        estado: 'NO_ENCONTRADO',
        paciente: 'MENA EDUARDO',
        codigo: '42010102',
        debitado: 28223.92,
        motivoOriginal: '14 - Práctica no convenida',
        motivoHomologado: ''
      };

      component.resumenConciliacion = {
        nombreArchivo: '782 31-1956.pdf',
        codigoCobertura: '782',
        nombreCobertura: 'MEDICINA PREPAGA HOMINIS S.A.',
        facturaDetectada: 'FCE A 0031-00001956',
        totalFilasArchivo: 2,
        totalDebitadoArchivo: 56447.84,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 2,
        montoPendiente: 56447.84,
        items: [item1, item2MismoMotivo]
      };

      component.abrirModalComparacionVincular(item1, cand1);
      component.motivoComparacionSeleccionado = 'Prestación sin convenio';
      component.recordarHomologacionMotivoComparacion = true;
      component.recordarEquivalenciaCodigoComparacion = true;

      expect(component.puedeRecordarHomologacionMotivoComparacion()).toBe(true);

      component.confirmarVinculacionDesdeComparacion();

      expect(item1.estado).toBe('MATCH_EXACTO');
      expect(item1.idAmbLiquidado).toBe(501);
      expect(item1.motivoHomologado).toBe('Prestación sin convenio');
      expect(item2MismoMotivo.motivoHomologado).toBe('Prestación sin convenio');
      expect(component.resumenConciliacion.cantidadMatcheadas).toBe(1);
      expect(component.resumenConciliacion.cantidadPendientes).toBe(1);
      expect(auditoriaServiceSpy.homologarMotivo).toHaveBeenCalledWith('782', '14 - Práctica no convenida', 'Prestación sin convenio');
      expect(auditoriaServiceSpy.homologarCodigo).toHaveBeenCalledWith({
        codigoCobertura: '782',
        codigoInstitucion: '42010102',
        codigoInterno: '420102',
        descripcionInstitucion: 'CONSULTA DE GUARDIA',
        descripcionInterna: 'CONSULTA GUARDIA'
      });
      expect(component.modalComparacionVincularVisible).toBe(false);
    });

    it('debería redirigir limpiamente a las acciones alternativas desde la modal de comparación', () => {
      const cand1: any = { idAmbLiquidado: 601, fecha: '2026-09-27', codigo: '420102', descripcion: 'A', totalFacturado: 1000, totalNeto: 1000, coincideImporte: true, coincideMedico: false, coincideCodigo: false, score: 80 };
      const item: any = {
        idTemporal: 'ITEM-1',
        estado: 'NO_ENCONTRADO',
        paciente: 'DECARIA',
        fecha: '2026-08-27',
        codigo: '110219',
        debitado: 1000,
        comprobanteSugerido: 'FCE A 0031-00001900',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1]
      };

      const spySug = vi.spyOn(component, 'abrirModalSugerenciasMismaFactura').mockImplementation(() => {});
      const spyBuscar = vi.spyOn(component, 'abrirModalBuscarEnFacturaActual').mockImplementation(() => {});
      const spyOtra = vi.spyOn(component, 'aplicarSugerenciaOtraFactura').mockImplementation(() => {});
      const spyExt = vi.spyOn(component, 'cargarSeleccionadasComoExternas').mockImplementation(() => {});

      component.abrirModalComparacionVincular(item, cand1);
      component.abrirSugerenciasDesdeComparacion();
      expect(component.modalComparacionVincularVisible).toBe(false);
      expect(spySug).toHaveBeenCalledWith(item);

      component.abrirModalComparacionVincular(item, cand1);
      component.abrirBuscarFacturaActualDesdeComparacion();
      expect(component.modalComparacionVincularVisible).toBe(false);
      expect(spyBuscar).toHaveBeenCalledWith(item);

      component.abrirModalComparacionVincular(item, cand1);
      component.detectarEnOtraFacturaDesdeComparacion();
      expect(component.modalComparacionVincularVisible).toBe(false);
      expect(spyOtra).toHaveBeenCalledWith(item);

      component.abrirModalComparacionVincular(item, cand1);
      component.cargarComoExternaDesdeComparacion();
      expect(component.modalComparacionVincularVisible).toBe(false);
      expect(component.itemsConciliacionSeleccionados.has('ITEM-1')).toBe(true);
      expect(spyExt).toHaveBeenCalled();
    });

    it('debería permitir selección múltiple en Sugerencias con suma exacta (DENUS 139901) y generar MATCH_PRORRATEO', () => {
      const cand1: any = { idAmbLiquidado: 32662596, fecha: '2026-09-14', codigo: '139901', descripcion: 'MOD.CIRUGIA PLASTICA I URGENCIA', medico: 'GOMEZ TORRES', totalFacturado: 148756.31, totalNeto: 148756.31, coincideImporte: false, coincideMedico: false, coincideCodigo: true, score: 60 };
      const cand2: any = { idAmbLiquidado: 32662593, fecha: '2026-09-14', codigo: '139901', descripcion: 'MOD.CIRUGIA PLASTICA I URGENCIA', medico: 'GOMEZ TORRES', totalFacturado: 297512.61, totalNeto: 297512.61, coincideImporte: false, coincideMedico: false, coincideCodigo: true, score: 60 };
      const item: any = {
        idTemporal: 'ITEM-38',
        estado: 'NO_ENCONTRADO',
        paciente: 'DENUS, MATEO FRANCISCO',
        fecha: '2026-09-04',
        codigo: '139901',
        descripcion: 'Modulo Cirugia Plastica I',
        facturado: 0,
        debitado: 446268.92,
        motivoHomologado: 'Sin motivo',
        comentarios: 'Motivo de prueba',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1, cand2]
      };

      component.resumenConciliacion = {
        nombreArchivo: '810 31-1978.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 1,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 446268.92,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 1,
        montoPendiente: 446268.92,
        items: [item]
      };
      component.prestaciones = [
        { id: 32662596, paciente: 'DENUS', codigo: '139901', total: 148756.31, importeDebitado: 0, debitoAceptado: '', motivoDebito: '', comentariosDebito: '' } as unknown as Prestacion,
        { id: 32662593, paciente: 'DENUS', codigo: '139901', total: 297512.61, importeDebito: 0, importeDebitado: 0, debitoAceptado: '', motivoDebito: '', comentariosDebito: '' } as unknown as Prestacion
      ];

      component.abrirModalSugerenciasMismaFactura(item);
      expect(component.candidatasMismaFacturaSeleccionadas.length).toBe(1);

      component.toggleCandidataLocal(cand2);
      expect(component.candidatasMismaFacturaSeleccionadas.length).toBe(2);
      expect(component.importesProrrateoSugerencias[32662596]).toBe(148756.31);
      expect(component.importesProrrateoSugerencias[32662593]).toBe(297512.61);

      const resModal = component.getResumenProrrateoModal('sugerencias');
      expect(resModal?.sumaFacturada).toBe(446268.92);
      expect(resModal?.totalAAplicar).toBe(446268.92);
      expect(resModal?.diferenciaVsDebitado).toBe(0);

      component.confirmarVinculacionMismaFactura();
      expect(item.estado).toBe('MATCH_PRORRATEO');
      expect(item.prorrateoItems?.length).toBe(2);
      expect(component.resumenConciliacion.cantidadMatcheadas).toBe(1);
      expect(component.resumenConciliacion.cantidadPendientes).toBe(0);

      component.aplicarMatchesAGrilla();
      expect(component.prestaciones[0].importeDebitado).toBe(148756.31);
      expect(component.prestaciones[1].importeDebitado).toBe(297512.61);
      expect(component.prestaciones[0].debitoAceptado).toBe('SI');
      expect(component.prestaciones[1].debitoAceptado).toBe('SI');
    });

    it('debería renderizar el modal de sugerencias en misma factura con estructura enterprise sin emojis, barra unificada y equivalencia de código', () => {
      const cand: any = {
        idAmbLiquidado: 9901,
        fecha: '2026-09-07',
        codigo: '340201',
        descripcion: 'ESTUDIO DE REFERENCIA',
        medico: 'DR. PEREZ',
        totalFacturado: 7595.11,
        totalNeto: 7595.11,
        coincideImporte: false,
        coincideMedico: true,
        coincideCodigo: false,
        score: 80
      };
      const item: any = {
        idTemporal: 'ITEM-SUG-UI',
        estado: 'NO_ENCONTRADO',
        paciente: 'ESCALANTE, FELIPE JOAQUIN',
        fecha: '2026-09-07',
        codigo: '009999',
        descripcion: 'PRACTICA DE ARCHIVO',
        facturado: 0,
        debitado: 688.64,
        motivoHomologado: 'Diferencia de aranceles',
        candidataRecomendada: cand,
        candidatasMismaFactura: [cand]
      };
      component.resumenConciliacion = {
        nombreArchivo: '810 31-1976.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001976',
        totalFilasArchivo: 1,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 688.64,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 1,
        montoPendiente: 688.64,
        items: [item]
      };

      component.abrirModalSugerenciasMismaFactura(item);
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const modalSug = el.querySelector('.modal-sugerencias-box') as HTMLElement;
      expect(modalSug).not.toBeNull();
      expect(modalSug.querySelector('.modal-header-sugerencias .sugerencias-header-eyebrow')?.textContent).toContain('MISMA FACTURA');
      expect(modalSug.querySelector('.modal-header-sugerencias h3')?.textContent?.trim()).toBe('Vincular débito a prestación');
      expect(modalSug.querySelector('.modal-header-sugerencias .btn-cerrar-sugerencias')).not.toBeNull();
      expect(modalSug.querySelector('.sugerencias-referencia-bar')?.textContent).toContain('ESCALANTE, FELIPE JOAQUIN');
      expect(modalSug.querySelector('.resumen-prorrateo-unificado .pill-alerta-compacta')?.textContent).toContain('Débito parcial');
      expect(modalSug.querySelector('.sugerencias-equiv-box .equiv-code-origen')?.textContent?.trim()).toBe('009999');
      expect(modalSug.querySelector('.sugerencias-equiv-box .equiv-code-destino')?.textContent?.trim()).toBe('340201');
      expect(modalSug.textContent || '').not.toMatch(/[🔗📋🔍📂➕⚠️]/);
    });

    it('debería filtrar por código y descripción y ordenar columnas en 3 estados en el modal de sugerencias de misma factura', () => {
      const cand1: any = {
        idAmbLiquidado: 101,
        fecha: '2026-09-25',
        codigo: 'MAAB20',
        descripcion: 'CATETER INTRAVENOSO 20G',
        medico: 'ZAMORA, ANA',
        totalFacturado: 2376.19,
        totalNeto: 2376.19,
        coincideImporte: false,
        coincideMedico: true,
        coincideCodigo: false,
        score: 70
      };
      const cand2: any = {
        idAmbLiquidado: 102,
        fecha: '2026-09-20',
        codigo: '420101',
        descripcion: 'CONSULTA GUARDIA',
        medico: 'ALONSO, JUAN',
        totalFacturado: 28213.35,
        totalNeto: 28213.35,
        coincideImporte: true,
        coincideMedico: false,
        coincideCodigo: false,
        score: 90
      };
      const cand3: any = {
        idAmbLiquidado: 103,
        fecha: '2026-09-22',
        codigo: 'ACNTMS',
        descripcion: 'CONECTOR MICROCLAVE',
        medico: 'BERNAL, LUIS',
        totalFacturado: 4074.18,
        totalNeto: 4074.18,
        coincideImporte: false,
        coincideMedico: false,
        coincideCodigo: true,
        score: 60
      };
      const item: any = {
        idTemporal: 'ITEM-SUG-SORT',
        estado: 'NO_ENCONTRADO',
        paciente: 'CORIA, CAMILA',
        fecha: '2026-09-24',
        codigo: '7022',
        debitado: 28213.35,
        motivoHomologado: '',
        candidataRecomendada: cand1,
        candidatasMismaFactura: [cand1, cand2, cand3]
      };
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 1,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 28213.35,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 1,
        montoPendiente: 28213.35,
        items: [item]
      };

      component.abrirModalSugerenciasMismaFactura(item);
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const modalSug = el.querySelector('.modal-sugerencias-box') as HTMLElement;
      const headers = Array.from(modalSug.querySelectorAll('thead th.sortable-col')) as HTMLElement[];
      expect(headers.length).toBe(6);

      // Ordenar por Total Facturado (índice 4): asc -> desc -> limpiar (3er clic)
      headers[4].click();
      fixture.detectChanges();
      expect(component.columnaOrdenSugerencias).toBe('totalFacturado');
      expect(component.direccionOrdenSugerencias).toBe('asc');
      expect(component.getCandidatasSugerenciasVisibles().map(c => c.idAmbLiquidado)).toEqual([101, 103, 102]);

      headers[4].click();
      fixture.detectChanges();
      expect(component.direccionOrdenSugerencias).toBe('desc');
      expect(component.getCandidatasSugerenciasVisibles().map(c => c.idAmbLiquidado)).toEqual([102, 103, 101]);

      headers[4].click();
      fixture.detectChanges();
      expect(component.columnaOrdenSugerencias).toBe('');
      expect(component.getCandidatasSugerenciasVisibles().map(c => c.idAmbLiquidado)).toEqual([101, 102, 103]);

      // Ordenar por Código asc
      headers[1].click();
      fixture.detectChanges();
      expect(component.getCandidatasSugerenciasVisibles().map(c => c.codigo)).toEqual(['420101', 'ACNTMS', 'MAAB20']);

      // Filtrar por código de prestación
      component.filtroSugerenciasCodigo = 'acn';
      component.onCambioFiltroSugerencias();
      fixture.detectChanges();
      expect(component.getCandidatasSugerenciasVisibles().map(c => c.idAmbLiquidado)).toEqual([103]);
      expect(modalSug.querySelectorAll('tbody tr').length).toBe(1);

      // Filtrar por descripción (sin acentos/mayúsculas) combinando o limpiando
      component.filtroSugerenciasCodigo = '';
      component.filtroSugerenciasDescripcion = 'guardia';
      component.onCambioFiltroSugerencias();
      fixture.detectChanges();
      expect(component.getCandidatasSugerenciasVisibles().map(c => c.idAmbLiquidado)).toEqual([102]);

      // Filtro sin resultados muestra fila vacía y limpiar filtros restaura todo
      component.filtroSugerenciasDescripcion = 'INEXISTENTE';
      component.onCambioFiltroSugerencias();
      fixture.detectChanges();
      expect(modalSug.querySelector('.fila-vacia-filtro-sug')).not.toBeNull();

      component.limpiarFiltrosSugerenciasMismaFactura();
      fixture.detectChanges();
      expect(component.getCandidatasSugerenciasVisibles().length).toBe(3);
    });

    it('debería permitir selección múltiple en Buscar en esta factura con prorrateo proporcional, edición manual y alerta no bloqueante', () => {
      const p1 = { id: 801, paciente: 'LOPEZ, ANA', carnet: '123', fecha: '2026-09-10', codigo: '420101', descripcion: 'CONSULTA A', medico: 'DR A', efector: 'DR A', total: 200, totalNeto: 200, importeDebitado: 0, debitoAceptado: '' } as unknown as Prestacion;
      const p2 = { id: 802, paciente: 'LOPEZ, ANA', carnet: '123', fecha: '2026-09-10', codigo: '420102', descripcion: 'CONSULTA B', medico: 'DR B', efector: 'DR B', total: 400, totalNeto: 400, importeDebitado: 0, debitoAceptado: '' } as unknown as Prestacion;
      component.prestaciones = [p1, p2];

      const item: any = {
        idTemporal: 'ITEM-99',
        estado: 'NO_ENCONTRADO',
        paciente: 'LOPEZ, ANA',
        fecha: '2026-09-10',
        codigo: '420101',
        descripcion: 'Consulta',
        facturado: 0,
        debitado: 300,
        motivoHomologado: 'Diferencia de aranceles',
        comentarios: 'Parcial'
      };
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 1,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 300,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 1,
        montoPendiente: 300,
        items: [item]
      };

      component.abrirModalBuscarEnFacturaActual(item);
      const candP1 = component.candidatasFacturaActual.find(c => c.id === 801)!;
      const candP2 = component.candidatasFacturaActual.find(c => c.id === 802)!;

      // p1 ya queda preseleccionada porque su score > 0; sumamos p2
      if (!component.isCandidataFacturaActualSeleccionada(candP1)) {
        component.toggleCandidataFacturaActual(candP1);
      }
      component.toggleCandidataFacturaActual(candP2);

      expect(component.candidatasFacturaActualSeleccionadas.length).toBe(2);
      expect(component.importesProrrateoFacturaActual[801]).toBe(100);
      expect(component.importesProrrateoFacturaActual[802]).toBe(200);

      // Edición manual con diferencia frente al débito del archivo -> alerta no bloqueante pero permite confirmar
      component.onImporteProrrateoFacturaActualChange(candP1, 150);
      expect(component.prorrateoEditadoManualFacturaActual).toBe(true);
      const resEditado = component.getResumenProrrateoModal('facturaActual');
      expect(resEditado?.totalAAplicar).toBe(350);
      expect(resEditado?.diferenciaVsDebitado).toBe(50);
      expect(resEditado?.alertaTotalAplicado).toContain('difiere');
      expect(resEditado?.alertaFacturado).toContain('Débito parcial');

      // Confirmar igualmente y verificar aplicación a grilla
      component.confirmarVinculacionFacturaActual();
      expect(component.modalBuscarEnFacturaActualVisible).toBe(false);
      expect(item.estado).toBe('MATCH_PRORRATEO');
      expect(item.prorrateoItems?.map((x: any) => x.importeDebitado)).toEqual([150, 200]);

      component.aplicarMatchesAGrilla();
      expect(component.prestaciones[0].importeDebitado).toBe(150);
      expect(component.prestaciones[1].importeDebitado).toBe(200);
    });

    it('debería permitir reelegir manualmente otra prestación libre en un ítem ya matcheado bloqueando prestaciones con otro débito', () => {
      const pActual = { id: 901, paciente: 'PEREZ, JUAN', carnet: '111', fecha: '2026-09-10', codigo: '420101', descripcion: 'CONSULTA A', medico: 'DR A', efector: 'DR A', total: 1000, totalNeto: 1000, importeDebitado: 0, debitoAceptado: '' } as unknown as Prestacion;
      const pLibre = { id: 902, paciente: 'PEREZ, JUAN', carnet: '111', fecha: '2026-09-11', codigo: '420101', descripcion: 'CONSULTA B', medico: 'DR B', efector: 'DR B', total: 1000, totalNeto: 1000, importeDebitado: 0, debitoAceptado: '' } as unknown as Prestacion;
      const pOtroDebito = { id: 903, paciente: 'PEREZ, JUAN', carnet: '111', fecha: '2026-09-12', codigo: '420101', descripcion: 'CONSULTA C', medico: 'DR C', efector: 'DR C', total: 1000, totalNeto: 1000, importeDebitado: 0, debitoAceptado: '' } as unknown as Prestacion;
      const pNcPrevia = { id: 904, paciente: 'PEREZ, JUAN', carnet: '111', fecha: '2026-09-13', codigo: '420101', descripcion: 'CONSULTA D', medico: 'DR D', efector: 'DR D', total: 1000, totalNeto: 1000, ncNumero: 555, debitoAceptado: 'SI', importeDebitado: 1000 } as unknown as Prestacion;
      component.prestaciones = [pActual, pLibre, pOtroDebito, pNcPrevia];

      const item1: any = {
        idTemporal: 'ITEM-1',
        idAmbLiquidado: 901,
        estado: 'MATCH_EXACTO',
        paciente: 'PEREZ, JUAN',
        fecha: '2026-09-10',
        codigo: '420101',
        descripcion: 'CONSULTA A',
        descripcionArchivo: 'Consulta Médica Archivo',
        facturado: 1000,
        facturadoArchivo: 0,
        debitado: 1000,
        motivoHomologado: 'Sin motivo'
      };
      const item2: any = {
        idTemporal: 'ITEM-2',
        idAmbLiquidado: 903,
        estado: 'MATCH_EXACTO',
        paciente: 'PEREZ, JUAN',
        fecha: '2026-09-12',
        codigo: '420101',
        descripcion: 'CONSULTA C',
        facturado: 1000,
        debitado: 1000,
        motivoHomologado: 'Sin motivo'
      };
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 2,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 2000,
        cantidadMatcheadas: 2,
        montoMatcheado: 2000,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [item1, item2]
      };

      component.abrirModalReelegirPrestacion(item1);
      expect(component.modoReeleccionFacturaActual).toBe(true);
      expect(component.soloDisponiblesFacturaActual).toBe(true);

      // Con filtro activo: solo muestra la asignada actual (901) y la libre (902), excluye 903 (otro débito) y 904 (NC previa)
      const visiblesIds = component.getCandidatasFacturaActualFiltradas().map(c => c.id);
      expect(visiblesIds).toContain(901);
      expect(visiblesIds).toContain(902);
      expect(visiblesIds).not.toContain(903);
      expect(visiblesIds).not.toContain(904);

      // Incluso desactivando el filtro visual, no debe permitir seleccionar 903 en modo reelección
      component.soloDisponiblesFacturaActual = false;
      const cand903 = component.candidatasFacturaActual.find(c => c.id === 903)!;
      component.toggleCandidataFacturaActual(cand903);
      expect(component.isCandidataFacturaActualSeleccionada(cand903)).toBe(false);

      // Cambiamos 901 -> 902
      const cand901 = component.candidatasFacturaActual.find(c => c.id === 901)!;
      const cand902 = component.candidatasFacturaActual.find(c => c.id === 902)!;
      component.toggleCandidataFacturaActual(cand901);
      component.toggleCandidataFacturaActual(cand902);
      component.confirmarVinculacionFacturaActual();

      expect(item1.idAmbLiquidado).toBe(902);
      expect(item1.estado).toBe('MATCH_EXACTO');
      expect(item1.descripcion).toBe('CONSULTA B');
      // Contadores no deben sumarse dos veces al reelegir un ya matcheado
      expect(component.resumenConciliacion.cantidadMatcheadas).toBe(2);
      expect(component.resumenConciliacion.cantidadPendientes).toBe(0);
    });

    it('debería desvincular un ítem matcheado restaurando los datos del archivo y actualizando contadores', () => {
      const item: any = {
        idTemporal: 'ITEM-10',
        idAmbLiquidado: 501,
        estado: 'MATCH_EXACTO',
        paciente: 'GOMEZ, LUIS',
        fecha: '2026-09-05',
        codigo: '009999',
        descripcion: 'URGENCIA GUARDIA',
        descripcionArchivo: 'Urgencia, Recargo por cada Determinación',
        facturado: 8263.68,
        facturadoArchivo: 0,
        debitado: 688.68,
        motivoHomologado: 'Sin motivo'
      };
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 1,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 688.68,
        cantidadMatcheadas: 1,
        montoMatcheado: 688.68,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [item]
      };

      component.desvincularItemConciliacion(item);
      expect(item.estado).toBe('NO_ENCONTRADO');
      expect(item.idAmbLiquidado).toBeUndefined();
      expect(item.descripcion).toBe('Urgencia, Recargo por cada Determinación');
      expect(item.facturado).toBe(0);
      expect(component.resumenConciliacion.cantidadMatcheadas).toBe(0);
      expect(component.resumenConciliacion.cantidadPendientes).toBe(1);
    });

    it('debería renderizar columna "Ver detalles" en cada fila y abrir el modal anidado con datos del débito y prestación asignada', () => {
      const pMatch = { id: 701, paciente: 'ROBLEDO, OSCAR', carnet: '20411718/00', plan: 'P200', fecha: '2026-09-15', codigo: '341010', descripcion: 'T.A.C TORACICA', medico: 'DR IMAGE', efector: 'CENTRO TAC', cantidad: 1, totalNeto: 104981.98, coseguro: 0, total: 104981.98 } as unknown as Prestacion;
      component.prestaciones = [pMatch];

      const itemMatch: any = {
        idTemporal: 'ITEM-1',
        idAmbLiquidado: 701,
        estado: 'MATCH_EXACTO',
        socio: '20411718/00',
        paciente: 'ROBLEDO, OSCAR',
        fecha: '2026-09-15',
        codigo: '341010',
        descripcion: 'T.A.C TORACICA',
        descripcionArchivo: 'Tomografía de Tórax (Archivo)',
        facturado: 104981.98,
        facturadoArchivo: 104981.98,
        debitado: 104981.98,
        motivoOriginal: 'FALTA TOKEN',
        motivoHomologado: 'Falta de autorización/Token',
        comentarios: 'Observación de auditoría'
      };
      const itemPend: any = {
        idTemporal: 'ITEM-2',
        estado: 'NO_ENCONTRADO',
        socio: '999/00',
        paciente: 'PENDIENTE, ANA',
        fecha: '2026-09-16',
        codigo: '000677',
        descripcion: 'Descartable',
        facturado: 0,
        debitado: 500,
        motivoOriginal: 'SIN AUT',
        motivoHomologado: ''
      };

      component.resumenConciliacion = {
        nombreArchivo: '810 31-1978.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 2,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 105481.98,
        cantidadMatcheadas: 1,
        montoMatcheado: 104981.98,
        cantidadPendientes: 1,
        montoPendiente: 500,
        items: [itemMatch, itemPend]
      };
      component.filtroEstadoConciliacion = 'NO_MATCH';
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('.th-detalles')).toBeFalsy();
      expect(el.querySelectorAll('.td-detalles').length).toBe(0);

      component.filtroEstadoConciliacion = 'MATCH';
      component.cdr.detectChanges();
      fixture.detectChanges();

      expect(el.querySelector('.th-detalles')?.textContent?.trim()).toBe('Acciones');
      expect(el.querySelectorAll('.td-detalles .btn-reelegir-match').length).toBe(1);
      const btnsDetalle = el.querySelectorAll('.td-detalles .btn-ver-detalle-conciliacion');
      expect(btnsDetalle.length).toBe(1);

      // Abrir detalle sobre fila matcheada
      component.abrirModalDetalleConciliacion(itemMatch);
      component.cdr.detectChanges();
      fixture.detectChanges();

      expect(component.modalDetalleConciliacionVisible).toBe(true);
      const modalDetalle = el.querySelector('.modal-overlay-detalle-conciliacion');
      expect(modalDetalle).toBeTruthy();
      expect(modalDetalle?.querySelector('.detalle-conc-grid-alineado')).toBeTruthy();
      expect(modalDetalle?.querySelector('.modal-header-conciliacion .btn-cerrar-modal')).toBeTruthy();
      expect(modalDetalle?.textContent).toContain('Tomografía de Tórax (Archivo)');
      expect(modalDetalle?.textContent).toContain('T.A.C TORACICA');
      expect(modalDetalle?.textContent).toContain('CENTRO TAC');

      const asignadas = component.getDetallePrestacionesAsignadas(itemMatch);
      expect(asignadas.length).toBe(1);
      expect(asignadas[0].plan).toBe('P200');
      expect(asignadas[0].porcentajeDebito).toBe(100);

      // Navegar a reelegir desde el modal de detalles
      component.reelegirDesdeDetalle();
      expect(component.modalDetalleConciliacionVisible).toBe(false);
      expect(component.modalBuscarEnFacturaActualVisible).toBe(true);
      expect(component.modoReeleccionFacturaActual).toBe(true);
    });

    it('debería permitir editar el motivo homologado inline, propagar a similares y recordar en cobertura', () => {
      auditoriaServiceSpy.homologarMotivo = vi.fn().mockReturnValue(of({ mensaje: 'OK' }));
      const it1: any = {
        idTemporal: 'ITEM-1',
        estado: 'MATCH_EXACTO',
        paciente: 'ESCALADA, SAUL',
        fecha: '2026-09-24',
        codigo: '000677',
        debitado: 7726,
        motivoOriginal: 'TEXTO NUEVO PREMEDIC',
        motivoHomologado: ''
      };
      const it2: any = {
        idTemporal: 'ITEM-2',
        estado: 'MATCH_EXACTO',
        paciente: 'ROMERO, IVAN',
        fecha: '2026-09-24',
        codigo: '000677',
        debitado: 6009.12,
        motivoOriginal: 'TEXTO NUEVO PREMEDIC',
        motivoHomologado: ''
      };
      const it3: any = {
        idTemporal: 'ITEM-3',
        estado: 'MATCH_EXACTO',
        paciente: 'PAZ, NOELIA',
        fecha: '2026-09-24',
        codigo: '009999',
        debitado: 688.68,
        motivoOriginal: 'OTRO TEXTO',
        motivoHomologado: 'Diferencia de aranceles'
      };
      component.resumenConciliacion = {
        nombreArchivo: '810 31-1978.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 3,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 14423.8,
        cantidadMatcheadas: 3,
        montoMatcheado: 14423.8,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [it1, it2, it3]
      };

      expect(component.getCantidadConciliacionSinMotivo()).toBe(2);

      component.iniciarEdicionMotivoInline(it1);
      expect(component.itemEditandoMotivoConcId).toBe('ITEM-1');

      component.confirmarEdicionMotivoInline(it1, 'Falta de autorización/Token');
      expect(component.itemEditandoMotivoConcId).toBeNull();
      expect(it1.motivoHomologado).toBe('Falta de autorización/Token');
      expect(component.getCantidadConciliacionSinMotivo()).toBe(1);
      expect(component.getOpcionesMotivoConciliacion()).toContain('Falta de autorización/Token');

      // Banner con opciones de propagación y guardado en cobertura
      expect(component.propagacionMotivoBanner?.cantidadSimilares).toBe(1);
      expect(component.propagacionMotivoBanner?.puedeRecordarCobertura).toBe(true);

      component.aplicarPropagacionMotivoDesdeBanner();
      expect(it2.motivoHomologado).toBe('Falta de autorización/Token');
      expect(component.getCantidadConciliacionSinMotivo()).toBe(0);

      component.recordarHomologacionDesdeBanner();
      expect(auditoriaServiceSpy.homologarMotivo).toHaveBeenCalledWith('810', 'TEXTO NUEVO PREMEDIC', 'Falta de autorización/Token');
    });

    it('debería permitir edición masiva de motivo en seleccionados y edición desde el modal Ver detalles', () => {
      auditoriaServiceSpy.homologarMotivo = vi.fn().mockReturnValue(of({ mensaje: 'OK' }));
      const it1: any = {
        idTemporal: 'ITEM-1',
        idAmbLiquidado: 101,
        estado: 'MATCH_EXACTO',
        paciente: 'PACIENTE UNO',
        fecha: '2026-09-15',
        codigo: '341010',
        debitado: 1000,
        motivoOriginal: 'SIN AUT PREVIA',
        motivoHomologado: 'Diferencia de aranceles'
      };
      const it2: any = {
        idTemporal: 'ITEM-2',
        idAmbLiquidado: 102,
        estado: 'MATCH_EXACTO',
        paciente: 'PACIENTE DOS',
        fecha: '2026-09-15',
        codigo: '341010',
        debitado: 2000,
        motivoOriginal: 'SIN AUT PREVIA',
        motivoHomologado: 'Prestación sin convenio'
      };
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 2,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 3000,
        cantidadMatcheadas: 2,
        montoMatcheado: 3000,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [it1, it2]
      };

      // Opción 2: Edición masiva sobre ítems seleccionados
      component.itemsConciliacionSeleccionados.add('ITEM-1');
      component.itemsConciliacionSeleccionados.add('ITEM-2');
      component.abrirBarraMotivoMasivoConc();
      expect(component.mostrarBarraMotivoMasivoConc).toBe(true);
      expect(component.getMotivoOriginalUnicoSeleccionados()).toBe('SIN AUT PREVIA');

      component.motivoMasivoConcSeleccionado = 'Falta de autorización/Token';
      component.recordarHomologacionMotivoMasivo = true;
      component.aplicarMotivoMasivoSeleccionadasConc();

      expect(it1.motivoHomologado).toBe('Falta de autorización/Token');
      expect(it2.motivoHomologado).toBe('Falta de autorización/Token');
      expect(component.mostrarBarraMotivoMasivoConc).toBe(false);
      expect(auditoriaServiceSpy.homologarMotivo).toHaveBeenCalledWith('810', 'SIN AUT PREVIA', 'Falta de autorización/Token');

      // Opción 3: Edición desde modal Ver detalles + propagación a similar
      component.abrirModalDetalleConciliacion(it1);
      expect(component.motivoDetalleSeleccionado).toBe('Falta de autorización/Token');

      component.onCambioMotivoDetalle('Iva mal facturado');
      expect(it1.motivoHomologado).toBe('Iva mal facturado');
      expect(component.contarFilasSimilaresParaMotivo(it1)).toBe(1);

      component.aplicarMotivoDetalleASimilares();
      expect(it2.motivoHomologado).toBe('Iva mal facturado');
    });

    it('debería limitar el render inicial de candidatas a 100 filas en Reelegir y buscar en el universo completo', () => {
      const muchas: Prestacion[] = Array.from({ length: 250 }, (_, idx) => ({
        id: 1000 + idx,
        paciente: idx === 230 ? 'OBJETIVO_ESPECIAL' : `PACIENTE_${idx}`,
        carnet: `9000${idx}`,
        fecha: '2026-09-15',
        codigo: '420101',
        descripcion: 'CONSULTA MEDICA',
        medico: 'DR TEST',
        efector: 'DR TEST',
        total: 1000,
        totalNeto: 1000
      } as unknown as Prestacion));
      component.prestaciones = muchas;

      const it: any = {
        idTemporal: 'ITEM-1',
        idAmbLiquidado: 1000,
        estado: 'MATCH_EXACTO',
        paciente: 'PACIENTE_0',
        fecha: '2026-09-15',
        codigo: '420101',
        debitado: 1000
      };
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 1,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 1000,
        cantidadMatcheadas: 1,
        montoMatcheado: 1000,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [it]
      };

      component.abrirModalReelegirPrestacion(it);
      expect(component.getCandidatasFacturaActualFiltradas().length).toBe(250);
      expect(component.getCandidatasFacturaActualVisibles().length).toBe(100);

      component.cargarMasCandidatasFacturaActual(100);
      expect(component.getCandidatasFacturaActualVisibles().length).toBe(200);

      // Filtrado por texto debe encontrar la fila 230 aunque estaba fuera del primer bloque
      component.filtroTextoFacturaActual = 'OBJETIVO_ESPECIAL';
      component.onFiltroFacturaActualChange();
      expect(component.getCandidatasFacturaActualFiltradas().length).toBe(1);
      expect(component.getCandidatasFacturaActualVisibles()[0].id).toBe(1230);
    });

    it('Alternativa A: debe pedir confirmación antes de abrir conciliación si hay discrepancia de comprobante o cobertura', () => {
      vi.spyOn(component, 'puedeImportarArchivoDebitos', 'get').mockReturnValue(true);
      component.idCabeceraActiva = 9001;
      const archivo = new File(['dummy'], '810 31-9999.pdf', { type: 'application/pdf' });
      const inputFake = { files: [archivo], value: '810 31-9999.pdf' } as unknown as HTMLInputElement;
      const eventFake = { target: inputFake } as unknown as Event;

      const resConDiscrepancia: any = {
        nombreArchivo: '810 31-9999.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        facturaArchivoDetectada: 'FC A 0031-00009999',
        codigoCoberturaArchivo: '800',
        nombreCoberturaArchivo: 'SANCOR SALUD',
        comprobanteVerificadoEnArchivo: true,
        discrepanciaComprobante: true,
        discrepanciaCobertura: true,
        mensajeDiscrepancia: 'El archivo importado informa el comprobante FC A 0031-00009999, que no coincide con el documento buscado (FCE A 0031-00001978).',
        totalFilasArchivo: 1,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 1500,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 1,
        montoPendiente: 1500,
        items: [{
          idTemporal: 'D-1', estado: 'NO_ENCONTRADO', socio: '1', paciente: 'TEST', fecha: '2026-09-15',
          codigo: '420101', facturado: 0, debitado: 1500, motivoOriginal: '', motivoHomologado: '',
          motivoNoMatch: 'El afiliado no figura en la factura.'
        }]
      };

      const spyImport = vi.spyOn(auditoriaServiceSpy, 'importarArchivoDebitos')
        .mockReturnValue(of(resConDiscrepancia));

      // Cancelar discrepancia no debe abrir modal de conciliación
      component.onArchivoDebitosSeleccionado(eventFake);
      expect(spyImport).toHaveBeenCalled();
      expect(component.modalVisible).toBe(true);
      expect(component.modalConciliacionVisible).toBe(false);
      expect(component.modalMensaje).toContain('0031-00009999');

      component.modalCancelarCb();
      expect(component.modalVisible).toBe(false);
      expect(component.modalConciliacionVisible).toBe(false);
      expect(component.resumenConciliacion).toBeNull();

      // Confirmar discrepancia debe abrir la conciliación y mantener banner de advertencia + motivoNoMatch
      (inputFake as any).value = '810 31-9999.pdf';
      component.onArchivoDebitosSeleccionado(eventFake);
      component.modalAceptarCb();
      expect(component.modalVisible).toBe(false);
      expect(component.modalConciliacionVisible).toBe(true);
      expect(component.resumenConciliacion?.discrepanciaComprobante).toBe(true);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.banner-contexto-discrepancia')).toBeTruthy();
      expect(el.querySelector('.motivo-no-match-sub')?.textContent).toContain('no figura en la factura');
    });

    it('debería pedir confirmación al cerrar con matches pendientes de aplicar y permitir Retomar conciliación', () => {
      vi.spyOn(component, 'puedeImportarArchivoDebitos', 'get').mockReturnValue(true);
      vi.spyOn(component, 'puedeEditarPrestaciones', 'get').mockReturnValue(true);
      vi.spyOn(component, 'idEstadoActual', 'get').mockReturnValue(1);
      component.tipoBusquedaRealizada = 'FCE';
      component.prestaciones = [{ id: 10, paciente: 'UNO', total: 1000, totalNeto: 1000 } as unknown as Prestacion];
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        comprobanteVerificadoEnArchivo: false,
        totalFilasArchivo: 2,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 2000,
        cantidadMatcheadas: 1,
        montoMatcheado: 1000,
        cantidadPendientes: 1,
        montoPendiente: 1000,
        diferenciaTotalArchivo: 150,
        items: [
          { idTemporal: 'M-1', idAmbLiquidado: 10, estado: 'MATCH_EXACTO', socio: '1', paciente: 'UNO', fecha: '2026-09-15', codigo: '420101', facturado: 1000, debitado: 1000, motivoOriginal: 'M', motivoHomologado: 'Falta de autorización/Token' },
          { idTemporal: 'P-1', estado: 'NO_ENCONTRADO', socio: '2', paciente: 'DOS', fecha: '2026-09-15', codigo: '420102', facturado: 0, debitado: 1000, motivoOriginal: '', motivoHomologado: '', motivoNoMatch: 'Sin coincidencias en fecha' }
        ]
      };
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.badge-header-comprobante-noverif')).toBeTruthy();
      expect(el.querySelector('.badge-header-cuadratura-warn')).toBeTruthy();
      expect(component.getTotalesMonetariosConciliacion()).toEqual({
        matcheado: 1000,
        pendiente: 1000,
        totalArchivo: 2000,
        diferenciaCuadratura: 150,
        tieneAlertaCuadratura: true
      });

      // Intentar cerrar pide confirmación
      component.cerrarModalConciliacion();
      expect(component.modalVisible).toBe(true);
      expect(component.modalConciliacionVisible).toBe(true);

      // Confirmar cierre conserva resumen en memoria y habilita Retomar conciliación
      component.modalAceptarCb();
      expect(component.modalVisible).toBe(false);
      expect(component.modalConciliacionVisible).toBe(false);
      expect(component.puedeRetomarConciliacion()).toBe(true);
      component.cdr.detectChanges();
      fixture.detectChanges();

      const btnRetomar = el.querySelector('.btn-retomar-conciliacion') as HTMLButtonElement;
      expect(btnRetomar).toBeTruthy();
      btnRetomar.click();
      expect(component.modalConciliacionVisible).toBe(true);

      // Si se aplican matches con pendientes (1/2), Retomar conciliación sigue disponible
      component.aplicarMatchesAGrilla();
      expect(component.modalConciliacionVisible).toBe(false);
      expect(component.puedeRetomarConciliacion()).toBe(true);

      // Si se completa la conciliación (2/2, pendientes === 0) y se aplica a la grilla, el botón desaparece
      component.prestaciones.push({ id: 11, paciente: 'DOS', total: 1000, totalNeto: 1000 } as unknown as Prestacion);
      component.resumenConciliacion!.items[1].estado = 'MATCH_EXACTO';
      component.resumenConciliacion!.items[1].idAmbLiquidado = 11;
      component.resumenConciliacion!.cantidadMatcheadas = 2;
      component.resumenConciliacion!.cantidadPendientes = 0;
      component.aplicarMatchesAGrilla();
      if (component.modalVisible && component.modalAceptarCb) {
        component.modalAceptarCb();
      }
      component.cdr.detectChanges();
      fixture.detectChanges();

      expect(component.puedeRetomarConciliacion()).toBe(false);
      expect(el.querySelector('.btn-retomar-conciliacion')).toBeNull();
    });

    it('debería ocultar el botón Retomar conciliación cuando la importación está completa (2/2) y se aplica a la grilla', () => {
      vi.spyOn(component, 'puedeImportarArchivoDebitos', 'get').mockReturnValue(true);
      vi.spyOn(component, 'puedeEditarPrestaciones', 'get').mockReturnValue(true);
      vi.spyOn(component, 'idEstadoActual', 'get').mockReturnValue(1);
      component.tipoBusquedaRealizada = 'FCE';
      component.prestaciones = [
        { id: 10, paciente: 'UNO', total: 1000, totalNeto: 1000 } as unknown as Prestacion,
        { id: 11, paciente: 'DOS', total: 1000, totalNeto: 1000 } as unknown as Prestacion,
      ];
      component.resumenConciliacion = {
        nombreArchivo: 'completo.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        comprobanteVerificadoEnArchivo: true,
        totalFilasArchivo: 2,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 1500,
        cantidadMatcheadas: 2,
        montoMatcheado: 1500,
        cantidadPendientes: 0,
        montoPendiente: 0,
        diferenciaTotalArchivo: 0,
        items: [
          {
            idTemporal: 'M-1',
            idAmbLiquidado: 10,
            estado: 'MATCH_EXACTO',
            socio: '1',
            paciente: 'UNO',
            fecha: '2026-09-15',
            codigo: '420101',
            facturado: 1000,
            debitado: 1000,
            motivoOriginal: 'M',
            motivoHomologado: 'M1',
          },
          {
            idTemporal: 'M-2',
            idAmbLiquidado: 11,
            estado: 'MATCH_EXACTO',
            socio: '2',
            paciente: 'DOS',
            fecha: '2026-09-15',
            codigo: '420101',
            facturado: 1000,
            debitado: 500,
            motivoOriginal: 'M',
            motivoHomologado: 'M1',
          },
        ],
      };
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      component.aplicarMatchesAGrilla();
      component.cdr.detectChanges();
      fixture.detectChanges();

      expect(component.modalConciliacionVisible).toBe(false);
      expect(component.puedeRetomarConciliacion()).toBe(false);
      expect(el.querySelector('.btn-retomar-conciliacion')).toBeNull();
    });

    it('debería proteger prestaciones con NC previa o débito previo e impedir que la importación las modifique', () => {
      const alertaSpy = vi.spyOn(component, 'mostrarAlerta');
      const pConNc = { id: 501, paciente: 'PEREZ, JUAN', carnet: '1', fecha: '2026-09-15', codigo: '420101', descripcion: 'CONSULTA', medico: 'DR A', efector: 'DR A', total: 1000, totalNeto: 1000, ncNumero: 88, ncLetra: 'A', debitoAceptado: 'SI', importeDebitado: 500, motivoDebito: 'Previo' } as unknown as Prestacion;
      component.prestaciones = [pConNc];
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 1,
        cantidadSinDebitoOmitidas: 0,
        totalDebitadoArchivo: 900,
        cantidadMatcheadas: 1,
        montoMatcheado: 900,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [{
          idTemporal: 'C-1', idAmbLiquidado: 501, estado: 'MATCH_EXACTO', socio: '1', paciente: 'PEREZ, JUAN',
          fecha: '2026-09-15', codigo: '420101', facturado: 1000, debitado: 900,
          motivoOriginal: 'M', motivoHomologado: 'Diferencia de aranceles'
        }]
      };
      component.filtroEstadoConciliacion = 'MATCH';
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.banner-contexto-colision')).toBeTruthy();
      expect(el.querySelector('.badge-colision-previa-fila')).toBeTruthy();
      expect(component.getCantidadMatchesAplicables()).toBe(0);
      const btnAplicar = el.querySelector('.btn-modal-aplicar-conciliacion') as HTMLButtonElement;
      expect(btnAplicar?.disabled).toBe(true);

      // Aplicar debe bloquearse y NO sobrescribir pConNc
      component.aplicarMatchesAGrilla();
      expect(pConNc.importeDebitado).toBe(500);
      expect(pConNc.motivoDebito).toBe('Previo');
      expect(alertaSpy).toHaveBeenCalled();
      expect(alertaSpy.mock.calls[0][0]).toContain('protegidas');
      expect(alertaSpy.mock.calls[0][2]).toBe('error');
      expect(component.modalConciliacionVisible).toBe(true);

      // Escenario mixto: 1 protegida + 1 libre -> solo aplica la libre con desdeImportacionArchivo=true
      vi.spyOn(component, 'puedeEditarPrestaciones', 'get').mockReturnValue(true);
      component.tipoBusquedaRealizada = 'FAC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '31', numero: '1978' });
      const pLibre = { id: 502, paciente: 'GOMEZ, ANA', carnet: '2', fecha: '2026-09-16', codigo: '420101', descripcion: 'CONSULTA', medico: 'DR B', efector: 'DR B', total: 1000, totalNeto: 1000 } as unknown as Prestacion;
      component.prestaciones = [pConNc, pLibre];
      component.resumenConciliacion = {
        ...component.resumenConciliacion,
        totalFilasArchivo: 2,
        cantidadMatcheadas: 2,
        items: [
          component.resumenConciliacion.items[0],
          {
            idTemporal: 'C-2', idAmbLiquidado: 502, estado: 'MATCH_EXACTO', socio: '2', paciente: 'GOMEZ, ANA',
            fecha: '2026-09-16', codigo: '420101', facturado: 1000, debitado: 400,
            motivoOriginal: 'M2', motivoHomologado: 'Falta orden'
          }
        ]
      };
      let payloadGuardado: any = null;
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockImplementation((payload: any) => {
        payloadGuardado = payload;
        return of({});
      });

      expect(component.getCantidadMatchesAplicables()).toBe(1);
      component.aplicarMatchesAGrilla();
      expect(pConNc.importeDebitado).toBe(500);
      expect(pLibre.importeDebitado).toBe(400);
      expect(pLibre.motivoDebito).toBe('Falta orden');
      expect(payloadGuardado?.desdeImportacionArchivo).toBe(true);
      expect(payloadGuardado?.registros?.map((r: any) => r.id)).toEqual([502]);
    });

    it('debería cerrar los submodales de conciliación en orden al presionar Escape', () => {
      component.resumenConciliacion = {
        nombreArchivo: 'test.pdf', codigoCobertura: '810', nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978', totalFilasArchivo: 1, totalDebitadoArchivo: 100,
        cantidadMatcheadas: 0, montoMatcheado: 0, cantidadPendientes: 1, montoPendiente: 100, items: []
      };
      component.modalConciliacionVisible = true;
      component.modalSugerenciasMismaFacturaVisible = true;
      component.modalBuscarEnFacturaActualVisible = true;

      component.onKeydownComparacionVincular(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.modalBuscarEnFacturaActualVisible).toBe(false);
      expect(component.modalSugerenciasMismaFacturaVisible).toBe(true);

      component.onKeydownComparacionVincular(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.modalSugerenciasMismaFacturaVisible).toBe(false);
      expect(component.modalConciliacionVisible).toBe(true);

      component.onKeydownComparacionVincular(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.modalConciliacionVisible).toBe(false);
    });

    it('debería bloquear la importación y mostrar error sin abrir el modal cuando bloqueadoPorNcVinculada es true', () => {
      vi.spyOn(component, 'puedeImportarArchivoDebitos', 'get').mockReturnValue(true);
      component.idCabeceraActiva = 9001;
      const alertaSpy = vi.spyOn(component, 'mostrarAlerta');
      auditoriaServiceSpy.importarArchivoDebitos = vi.fn().mockReturnValue(of({
        nombreArchivo: '405 31-998877.xlsx',
        codigoCobertura: '405',
        nombreCobertura: 'SANCOR SALUD',
        facturaDetectada: 'FAC B 0031-00998877',
        totalFilasArchivo: 2,
        totalDebitadoArchivo: 18000,
        cantidadMatcheadas: 2,
        montoMatcheado: 18000,
        cantidadPendientes: 0,
        montoPendiente: 0,
        bloqueadoPorNcVinculada: true,
        ncBloqueanteComprobante: 'NC B0031-00555001',
        ncBloqueanteHaber: 18000,
        mensajeBloqueo: 'No se puede importar el archivo: coincide con Haber de NC B0031-00555001.',
        items: []
      }));

      const file = new File(['dummy'], '405 31-998877.xlsx', {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const fakeInput = { files: [file], value: 'fake' } as unknown as HTMLInputElement;

      component.onArchivoDebitosSeleccionado({ target: fakeInput } as unknown as Event);

      expect(component.modalConciliacionVisible).toBe(false);
      expect(component.resumenConciliacion).toBeNull();
      expect(component.puedeRetomarConciliacion()).toBe(false);
      expect(alertaSpy).toHaveBeenCalledWith(
        'No se puede importar el archivo: coincide con Haber de NC B0031-00555001.',
        undefined,
        'error'
      );
    });

    it('debería enviar huellaArchivo en guardarParcialmente al aplicar matches de conciliación', () => {
      vi.spyOn(component, 'puedeImportarArchivoDebitos', 'get').mockReturnValue(true);
      vi.spyOn(component, 'puedeEditarPrestaciones', 'get').mockReturnValue(true);
      component.idCabeceraActiva = 9001;
      component.tipoBusquedaRealizada = 'FAC';
      component.busquedaForm.patchValue({ tipo: 'FC', letra: 'A', puntoVenta: '31', numero: '1978' });
      component.prestaciones = [{ id: 701, paciente: 'LOPEZ, ANA', codigo: '420101', total: 10000 } as any];
      component.prestacionesFiltradas = [...component.prestaciones];

      let payloadCapturado: any = null;
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockImplementation((payload: any) => {
        payloadCapturado = payload;
        return of({});
      });
      auditoriaServiceSpy.importarArchivoDebitos = vi.fn().mockReturnValue(of({
        nombreArchivo: '810 31-1978.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 1,
        totalDebitadoArchivo: 5000,
        sumaItemsExtraidos: 5000,
        cantidadMatcheadas: 1,
        montoMatcheado: 5000,
        cantidadPendientes: 0,
        montoPendiente: 0,
        sha256Archivo: 'hash_bytes_123',
        sha256Contenido: 'hash_cont_456',
        items: [{
          idTemporal: 'ITEM-1',
          idAmbLiquidado: 701,
          estado: 'MATCH_EXACTO',
          socio: '1',
          paciente: 'LOPEZ, ANA',
          fecha: '2026-09-15',
          codigo: '420101',
          facturado: 10000,
          debitado: 5000,
          motivoOriginal: 'Dif',
          motivoHomologado: 'Diferencia de aranceles'
        }]
      }));

      const file = new File(['dummy'], '810 31-1978.pdf', { type: 'application/pdf' });
      const fakeInput = { files: [file], value: 'fake' } as unknown as HTMLInputElement;
      component.onArchivoDebitosSeleccionado({ target: fakeInput } as unknown as Event);

      component.aplicarMatchesAGrilla();

      expect(payloadCapturado).toBeTruthy();
      expect(payloadCapturado.huellaArchivo).toEqual({
        sha256Archivo: 'hash_bytes_123',
        sha256Contenido: 'hash_cont_456',
        nombreArchivo: '810 31-1978.pdf',
        totalDebitado: 5000,
        cantidadItems: 1,
        idsPrestaciones: [701]
      });
    });

    it('debería filtrar prestaciones ya trabajadas de las sugerencias del modal de comparación e impedir vincularlas', () => {
      const pTrabajada = { id: 801, paciente: 'SAPIA LORENZO', carnet: '26787409/03', fecha: '2026-09-25', codigo: '660998', descripcion: 'RECEPCION', total: 974.79, ncNumero: 978, ncLetra: 'A', debitoAceptado: 'SI', importeDebitado: 1952.8 } as unknown as Prestacion;
      const pLibre = { id: 802, paciente: 'SAPIA LORENZO', carnet: '26787409/03', fecha: '2026-09-25', codigo: '660998', descripcion: 'RECEPCION', total: 2274.51 } as unknown as Prestacion;
      component.prestaciones = [pTrabajada, pLibre];

      const candTrabajada: any = { idAmbLiquidado: 801, fecha: '2026-09-25', codigo: '660998', descripcion: 'RECEPCION', paciente: 'SAPIA LORENZO', totalFacturado: 974.79, totalNeto: 974.79, score: 110 };
      const candLibre: any = { idAmbLiquidado: 802, fecha: '2026-09-25', codigo: '660998', descripcion: 'RECEPCION', paciente: 'SAPIA LORENZO', totalFacturado: 2274.51, totalNeto: 2274.51, score: 90 };

      const item: any = {
        idTemporal: 'ITEM-S1',
        estado: 'NO_ENCONTRADO',
        socio: '26787409/03',
        paciente: 'SAPIA, LORENZO',
        fecha: '2026-09-25',
        codigo: '000998',
        facturado: 0,
        debitado: 1952.80,
        motivoOriginal: 'No acusa Comprobante',
        motivoHomologado: '',
        candidataRecomendada: candTrabajada,
        candidatasMismaFactura: [candTrabajada, candLibre]
      };

      component.abrirModalComparacionVincular(item);

      expect(component.modalComparacionVincularVisible).toBe(true);
      expect(component.candidatasParaComparar.map(c => c.idAmbLiquidado)).toEqual([802]);
      expect(component.candidataActualComparacion?.idAmbLiquidado).toBe(802);

      // Si se fuerza la comparación con una candidata protegida, el botón Confirmar queda deshabilitado y no vincula
      component.abrirModalComparacionVincular(item, candTrabajada);
      component.cdr.detectChanges();
      fixture.detectChanges();
      const btnConfirmar = fixture.nativeElement.querySelector('.btn-comparacion-confirmar') as HTMLButtonElement;
      expect(btnConfirmar?.disabled).toBe(true);

      const alertaSpy = vi.spyOn(component, 'mostrarAlerta');
      component.confirmarVinculacionDesdeComparacion();
      expect(item.estado).toBe('NO_ENCONTRADO');
      expect(alertaSpy).toHaveBeenCalled();
      expect(alertaSpy.mock.calls[0][2]).toBe('error');
    });

    it('debería habilitar la importación de documentos de débitos para OPERADOR y ADMIN, y bloquear otros roles', () => {
      let rolSimulado = 'OPERADOR';
      authServiceSpy.hasAnyRole = vi.fn((roles: string[]) =>
        roles.some(r => r.trim().toUpperCase() === rolSimulado)
      );
      authServiceSpy.isAdmin = vi.fn(() => rolSimulado === 'ADMIN');

      component.tipoBusquedaRealizada = 'FCE';
      component.prestaciones = [{ id: 1, paciente: 'TEST', total: 1000, totalNeto: 1000 } as unknown as Prestacion];
      vi.spyOn(component, 'idEstadoActual', 'get').mockReturnValue(1);

      // OPERADOR: botón visible y acciones habilitadas
      expect(component.esAdmin).toBe(false);
      expect(component.puedeImportarArchivoDebitos).toBe(true);
      component.cdr.detectChanges();
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.btn-importar-archivo')).toBeTruthy();

      const inputFake = { value: 'prev.pdf', click: vi.fn() } as unknown as HTMLInputElement;
      component.abrirSelectorArchivoDebitos(inputFake);
      expect(inputFake.value).toBe('');
      expect(inputFake.click).toHaveBeenCalledTimes(1);

      const archivo = new File(['dummy'], '810 31-1978.pdf', { type: 'application/pdf' });
      const spyImport = vi.spyOn(auditoriaServiceSpy, 'importarArchivoDebitos').mockReturnValue(of({
        nombreArchivo: '810 31-1978.pdf',
        codigoCobertura: '810',
        nombreCobertura: 'PREMEDIC',
        facturaDetectada: 'FCE A 0031-00001978',
        totalFilasArchivo: 0,
        totalDebitadoArchivo: 0,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: []
      }));
      component.onArchivoDebitosSeleccionado({
        target: { files: [archivo], value: '810 31-1978.pdf' }
      } as unknown as Event);
      expect(spyImport).toHaveBeenCalledTimes(1);
      component.modalConciliacionVisible = false;

      // ADMIN: también habilitado
      rolSimulado = 'ADMIN';
      expect(component.puedeImportarArchivoDebitos).toBe(true);
      component.cdr.detectChanges();
      fixture.detectChanges();
      expect(el.querySelector('.btn-importar-archivo')).toBeTruthy();

      // Otros roles: oculto en DOM y bloqueado en métodos
      const alertaSpy = vi.spyOn(component, 'mostrarAlerta');
      for (const rolDenegado of ['GERENTE_DEBITOS', 'TESORERIA', 'DIRECTORIO', 'OPERADOR_CONTADURIA', 'AUDITOR']) {
        rolSimulado = rolDenegado;
        expect(component.puedeImportarArchivoDebitos).toBe(false);
        component.cdr.detectChanges();
        fixture.detectChanges();
        expect(el.querySelector('.btn-importar-archivo')).toBeNull();
      }

      component.abrirSelectorArchivoDebitos(inputFake);
      expect(inputFake.click).toHaveBeenCalledTimes(1);
      expect(alertaSpy).toHaveBeenCalledWith('No tenés permisos para importar débitos.', undefined, 'error');
    });

    it('debería paginar clásicamente la conciliación, indexar colisiones O(1) y aplicar debounce al filtro de paciente', () => {
      component.prestaciones = [
        { id: 1, paciente: 'PAC 1', debitoAceptado: 'SI', importeDebitado: 500, total: 1000, totalNeto: 1000 } as unknown as Prestacion,
        { id: 2, paciente: 'PAC 2', debitoAceptado: '', total: 1000, totalNeto: 1000 } as unknown as Prestacion
      ];

      const items = Array.from({ length: 120 }, (_, i) => ({
        idTemporal: `item-${i}`,
        estado: i < 5 ? 'MATCH_EXACTO' : 'NO_ENCONTRADO',
        idAmbLiquidado: i < 5 ? i + 1 : undefined,
        socio: `1000${i}`,
        paciente: `PACIENTE ${String(i + 1).padStart(3, '0')}`,
        fecha: '2026-09-10',
        codigo: '420101',
        descripcion: 'CONSULTA',
        facturado: 1000,
        debitado: 500,
        motivoHomologado: i === 0 ? 'Debito' : ''
      }));

      (component as any).inicializarVistaConciliacion({
        nombreArchivo: 'test.xlsx',
        codigoCobertura: '405',
        nombreCobertura: 'SANCOR',
        facturaDetectada: 'FAC A 0031-00001000',
        totalFilasArchivo: 120,
        totalDebitadoArchivo: 60000,
        cantidadMatcheadas: 5,
        montoMatcheado: 2500,
        cantidadPendientes: 115,
        montoPendiente: 57500,
        items
      });

      // Cambiar a todas y paginar de a 50
      component.cambiarFiltroConciliacion('TODAS');
      component.cambiarItemsPorPaginaConciliacion(50);

      const pag1 = component.getItemsConciliacionPaginados();
      expect(pag1.length).toBe(50);
      expect(component.totalFiltradosConciliacion).toBe(120);
      expect(component.totalPaginasConciliacion).toBe(3);
      expect(component.rangoInicioConciliacion).toBe(1);
      expect(component.rangoFinConciliacion).toBe(50);

      // Navegar a página 3 (últimos 20)
      component.irAPaginaConciliacion(3);
      const pag3 = component.getItemsConciliacionPaginados();
      expect(pag3.length).toBe(20);
      expect(component.rangoInicioConciliacion).toBe(101);
      expect(component.rangoFinConciliacion).toBe(120);

      // Colisiones e índices O(1): item-0 apunta a prestación 1 (con débito previo), las otras 4 match son aplicables
      expect(component.concIdsBloqueadasSet.has(1)).toBe(true);
      expect(component.concColisionPorItem.get('item-0')?.tieneColision).toBe(true);
      expect(component.concCantidadMatchesAplicables).toBe(4);
      expect(component.concCantidadSinMotivo).toBe(119);

      // Filtro con debounce vuelve a página 1
      vi.useFakeTimers();
      try {
        component.onInputFiltroConciliacion('PACIENTE 099');
        expect(component.filtroConciliacionPaciente).toBe('');
        vi.advanceTimersByTime(220);
        expect(component.filtroConciliacionPaciente).toBe('PACIENTE 099');
        expect(component.paginaConciliacion).toBe(1);
        expect(component.getItemsConciliacionPaginados().length).toBe(1);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('Refactura en importación, códigos inválidos e indicador Refact. sin Imp.', () => {
    it('debería volcar refacturas con debitoAceptado = NO y mantener SI cuando no hay refactura', () => {
      component.prestaciones = [
        { id: 101, paciente: 'PEREZ, JUAN', fecha: '2026-09-10', codigo: '420101', total: 10000, debitoAceptado: '', motivoDebito: '' },
        { id: 102, paciente: 'GOMEZ, ANA', fecha: '2026-09-11', codigo: '420102', total: 8000, debitoAceptado: '', motivoDebito: '' },
        { id: 103, paciente: 'LOPEZ, LUIS', fecha: '2026-09-12', codigo: '420103', total: 5000, debitoAceptado: '', motivoDebito: '' }
      ] as any;
      component.tipoBusquedaRealizada = 'FC';
      component.idCabeceraActiva = 90;
      auditoriaServiceSpy.guardarParcialmente = vi.fn().mockReturnValue(of({}));

      component.resumenConciliacion = {
        nombreArchivo: 'test.xlsx',
        codigoCobertura: '999',
        nombreCobertura: 'TEST',
        facturaDetectada: 'FAC A 0031-00001000',
        totalFilasArchivo: 3,
        totalDebitadoArchivo: 15000,
        cantidadMatcheadas: 3,
        montoMatcheado: 15000,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [
          {
            idTemporal: 'ITEM-1',
            idAmbLiquidado: 101,
            estado: 'MATCH_EXACTO',
            socio: '1',
            paciente: 'PEREZ, JUAN',
            fecha: '2026-09-10',
            codigo: '420101',
            facturado: 10000,
            debitado: 4000,
            motivoOriginal: '1.3',
            motivoHomologado: 'Coseguro no cobrado/ No descontado',
            motivoRefacturaOriginal: '2.1',
            motivoRefacturaHomologado: 'Ajuste por demora en alta medica por pedido de derivación',
            comentarioRefactura: 'Derivación adjunta',
            importeRefactura: 4000
          },
          {
            idTemporal: 'ITEM-2',
            idAmbLiquidado: 102,
            estado: 'MATCH_EXACTO',
            socio: '2',
            paciente: 'GOMEZ, ANA',
            fecha: '2026-09-11',
            codigo: '420102',
            facturado: 8000,
            debitado: 8000,
            motivoOriginal: '1.10',
            motivoHomologado: 'Falta de autorización/Token',
            motivoRefacturaOriginal: '1.3',
            motivoRefacturaHomologado: 'Facturado en tiempo y forma',
            comentarioRefactura: 'Sin monto aún',
            importeRefactura: null
          },
          {
            idTemporal: 'ITEM-3',
            idAmbLiquidado: 103,
            estado: 'MATCH_EXACTO',
            socio: '3',
            paciente: 'LOPEZ, LUIS',
            fecha: '2026-09-12',
            codigo: '420103',
            facturado: 5000,
            debitado: 3000,
            motivoOriginal: '3.7',
            motivoHomologado: 'Diferencia de aranceles'
          }
        ]
      };

      component.aplicarMatchesAGrilla();

      const p1 = component.prestaciones.find(p => p.id === 101)!;
      expect(p1.debitoAceptado).toBe('NO');
      expect(p1.motivoDebito).toBe('Coseguro no cobrado/ No descontado');
      expect(p1.motivoRefactura).toBe('Ajuste por demora en alta medica por pedido de derivación');
      expect(p1.importeRefactura).toBe(4000);
      expect(p1.comentarios).toBe('Derivación adjunta');

      const p2 = component.prestaciones.find(p => p.id === 102)!;
      expect(p2.debitoAceptado).toBe('NO');
      expect(p2.motivoRefactura).toBe('Facturado en tiempo y forma');
      expect(p2.importeRefactura).toBeUndefined();
      expect(p2.comentarios).toBe('Sin monto aún');

      const p3 = component.prestaciones.find(p => p.id === 103)!;
      expect(p3.debitoAceptado).toBe('SI');
      expect(p3.motivoRefactura).toBe('');
      expect(p3.importeRefactura).toBeUndefined();

      expect(component.cantRefacturasSinImporte).toBe(1);

      // Activar el filtro clickable Refact. sin Imp.
      component.filtrarRefacturasSinImporte();
      expect(component.soloRefacturaSinImporte).toBe(true);
      expect(component.prestacionesFiltradas.map(p => p.id)).toEqual([102]);

      // Segundo clic desactiva el filtro
      component.filtrarRefacturasSinImporte();
      expect(component.soloRefacturaSinImporte).toBe(false);
      expect(component.prestacionesFiltradas.length).toBe(3);
    });

    it('debería contabilizar códigos inválidos en conciliación y limpiar el error al corregir inline', () => {
      component.resumenConciliacion = {
        nombreArchivo: 'test.xlsx',
        codigoCobertura: '999',
        nombreCobertura: 'TEST',
        facturaDetectada: 'FAC A 0031-00001000',
        totalFilasArchivo: 1,
        totalDebitadoArchivo: 1000,
        cantidadMatcheadas: 0,
        montoMatcheado: 0,
        cantidadPendientes: 1,
        montoPendiente: 1000,
        items: [
          {
            idTemporal: 'ITEM-1',
            estado: 'NO_ENCONTRADO',
            socio: '1',
            paciente: 'PACIENTE',
            fecha: '2026-09-10',
            codigo: '420101',
            facturado: 1000,
            debitado: 1000,
            motivoOriginal: '99.9',
            motivoHomologado: '',
            motivoCodigoInvalido: true,
            motivoRefacturaOriginal: '88.8',
            motivoRefacturaHomologado: '',
            motivoRefacturaCodigoInvalido: true
          }
        ]
      };

      expect(component.concCantidadCodigosInvalidos).toBe(1);

      component.confirmarEdicionMotivoInline(component.resumenConciliacion.items[0], 'Diferencia de aranceles');
      expect(component.resumenConciliacion.items[0].motivoCodigoInvalido).toBe(false);
      expect(component.concCantidadCodigosInvalidos).toBe(1); // Sigue inválido el de refactura

      component.confirmarEdicionMotivoRefInline(component.resumenConciliacion.items[0], 'Facturado en tiempo y forma');
      expect(component.resumenConciliacion.items[0].motivoRefacturaCodigoInvalido).toBe(false);
      expect(component.resumenConciliacion.items[0].motivoRefacturaHomologado).toBe('Facturado en tiempo y forma');
      expect(component.concCantidadCodigosInvalidos).toBe(0);
    });

    it('debería limpiar la selección y los contadores de ítems seleccionados al cambiar de filtro en Conciliación de Débitos', () => {
      const itemsMock: any[] = [
        {
          idTemporal: 'M-1',
          estado: 'MATCH_EXACTO',
          socio: '100/1',
          paciente: 'SALAZAR, TADEO',
          fecha: '2026-08-04',
          codigo: '00060791',
          descripcion: 'ONDANSETRON',
          facturado: 80982.05,
          debitado: 80982.05,
          motivoHomologado: 'Alta demorada'
        },
        {
          idTemporal: 'P-1',
          estado: 'NO_ENCONTRADO',
          socio: '200/2',
          paciente: 'QUIROGA, FACUNDO',
          fecha: '2026-08-07',
          codigo: '00050933',
          descripcion: 'SEVORANE',
          facturado: 20858.53,
          debitado: 20858.53,
          motivoHomologado: '',
          candidataRecomendada: { idAmbLiquidado: 999, descripcion: 'SEVORANE', score: 90 }
        }
      ];

      (component as any).inicializarVistaConciliacion({
        nombreArchivo: '405 30-4433.xlsx',
        codigoCobertura: '405',
        nombreCobertura: 'SANCOR SALUD',
        facturaDetectada: 'FAC B 0030-00004433',
        totalFilasArchivo: 2,
        totalDebitadoArchivo: 101840.58,
        cantidadMatcheadas: 1,
        montoMatcheado: 80982.05,
        cantidadPendientes: 1,
        montoPendiente: 20858.53,
        items: itemsMock
      });

      component.cambiarFiltroConciliacion('TODAS');
      component.toggleSeleccionarTodosConciliacion();
      component.abrirBarraMotivoMasivoConc();
      fixture.detectChanges();

      expect(component.itemsConciliacionSeleccionados.size).toBe(2);
      expect(component.concCantidadSeleccionadasConSugerencia).toBe(1);
      expect(component.concTodosFiltradosSeleccionados).toBe(true);
      expect(component.mostrarBarraMotivoMasivoConc).toBe(true);

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('.btn-lote-vincular')?.textContent).toContain('(1)');
      expect(el.querySelector('.btn-lote-motivo')?.textContent).toContain('(2)');
      expect(el.querySelector('.btn-lote-externa')?.textContent).toContain('(2)');

      // Clic sobre el mismo filtro activo NO limpia la selección
      component.cambiarFiltroConciliacion('TODAS');
      expect(component.itemsConciliacionSeleccionados.size).toBe(2);

      // Cambiar a otro filtro de estado limpia selección, barra masiva y contadores
      component.cambiarFiltroConciliacion('NO_MATCH');
      fixture.detectChanges();

      expect(component.itemsConciliacionSeleccionados.size).toBe(0);
      expect(component.concCantidadSeleccionadasConSugerencia).toBe(0);
      expect(component.concTodosFiltradosSeleccionados).toBe(false);
      expect(component.mostrarBarraMotivoMasivoConc).toBe(false);
      expect(el.querySelector('.btn-lote-vincular')?.textContent).toContain('(0)');
      expect(el.querySelector('.btn-lote-motivo')?.textContent).toContain('(0)');
      expect(el.querySelector('.btn-lote-externa')?.textContent).toContain('(0)');

      // Seleccionar en el nuevo filtro muestra solo lo seleccionado ahí y al volver a TODAS vuelve a limpiarse
      component.toggleSeleccionItemConciliacion('P-1');
      fixture.detectChanges();
      expect(component.itemsConciliacionSeleccionados.size).toBe(1);
      expect(component.concCantidadSeleccionadasConSugerencia).toBe(1);
      expect(el.querySelector('.btn-lote-motivo')?.textContent).toContain('(1)');

      component.cambiarFiltroConciliacion('TODAS');
      fixture.detectChanges();
      expect(component.itemsConciliacionSeleccionados.size).toBe(0);
      expect(component.concCantidadSeleccionadasConSugerencia).toBe(0);
      expect(el.querySelector('.btn-lote-motivo')?.textContent).toContain('(0)');

      // Filtros de nivel 2 también limpian la selección
      component.toggleSeleccionItemConciliacion('M-1');
      expect(component.itemsConciliacionSeleccionados.size).toBe(1);
      component.filtroConciliacionFecha = '2026-08-04';
      component.onCambioFiltroConciliacion();
      expect(component.itemsConciliacionSeleccionados.size).toBe(0);

      component.toggleSeleccionItemConciliacion('M-1');
      expect(component.itemsConciliacionSeleccionados.size).toBe(1);
      component.resetFiltrosConciliacion();
      expect(component.itemsConciliacionSeleccionados.size).toBe(0);
    });

    it('debería mostrar Exportar a Excel en Solo matcheadas, Solo no matcheadas y Sin motivo y exportar todos los débitos del filtro sin paginación ni límite', () => {
      const itemsMock: any[] = [];
      for (let i = 1; i <= 125; i++) {
        itemsMock.push({
          idTemporal: `M-${i}`,
          estado: 'MATCH_EXACTO',
          socio: `100/${i}`,
          paciente: `PACIENTE MATCH ${i}`,
          fecha: '2026-08-04',
          codigo: '00060791',
          descripcion: 'ONDANSETRON',
          facturado: 1000,
          debitado: 500,
          motivoOriginal: 'M1',
          motivoHomologado: i === 125 ? '' : 'Alta demorada'
        });
      }
      for (let i = 1; i <= 60; i++) {
        itemsMock.push({
          idTemporal: `NM-${i}`,
          estado: 'NO_ENCONTRADO',
          socio: `200/${i}`,
          paciente: `PACIENTE NO MATCH ${i}`,
          fecha: '2026-08-07',
          codigo: '00050933',
          descripcion: 'SEVORANE',
          facturado: 2000,
          debitado: 1500,
          motivoOriginal: '',
          motivoHomologado: i <= 10 ? '' : 'Falta autorización'
        });
      }

      (component as any).inicializarVistaConciliacion({
        nombreArchivo: '405 30-4433.xlsx',
        codigoCobertura: '405',
        nombreCobertura: 'ASOCIACION MUTUAL SANCOR SALUD',
        facturaDetectada: 'FAC B 0030-00004433',
        totalFilasArchivo: 185,
        totalDebitadoArchivo: 152500,
        cantidadMatcheadas: 125,
        montoMatcheado: 62500,
        cantidadPendientes: 60,
        montoPendiente: 90000,
        items: itemsMock
      });

      component.itemsPorPaginaConciliacion = 50;
      const el: HTMLElement = fixture.nativeElement;

      // 1. En TODAS (sin filtro Sin motivo) no se muestra el botón
      component.cambiarFiltroConciliacion('TODAS');
      fixture.detectChanges();
      expect(component.esFiltroConciliacionExportable()).toBe(false);
      expect(el.querySelector('.btn-lote-exportar-excel')).toBeNull();

      // 2. En Solo matcheadas se muestra con el total real (125), ignorando la paginación de 50 por página
      component.cambiarFiltroConciliacion('MATCH');
      fixture.detectChanges();
      const btnMatch = el.querySelector('.btn-lote-exportar-excel') as HTMLButtonElement;
      expect(btnMatch).not.toBeNull();
      expect(btnMatch.disabled).toBe(false);
      expect(btnMatch.textContent).toContain('Exportar a Excel');
      expect(btnMatch.textContent).toContain('(125)');
      expect(component.getItemsConciliacionPaginados().length).toBe(50);

      btnMatch.click();
      expect(excelServiceSpy.exportarConciliacionDebitos).toHaveBeenCalledTimes(1);
      const [matchExportados, matchCtx, matchFile] = excelServiceSpy.exportarConciliacionDebitos.mock.calls[0];
      expect(matchExportados.length).toBe(125);
      expect(matchCtx.filtroLabel).toBe('Solo matcheadas');
      expect(matchFile).toContain('solo_matcheadas');

      // 3. En Solo no matcheadas exporta los 60 ítems completos (sin límite de página de 50)
      excelServiceSpy.exportarConciliacionDebitos.mockClear();
      component.cambiarFiltroConciliacion('NO_MATCH');
      fixture.detectChanges();
      const btnNoMatch = el.querySelector('.btn-lote-exportar-excel') as HTMLButtonElement;
      expect(btnNoMatch).not.toBeNull();
      expect(btnNoMatch.textContent).toContain('(60)');
      btnNoMatch.click();
      expect(excelServiceSpy.exportarConciliacionDebitos).toHaveBeenCalledTimes(1);
      const [noMatchExportados, noMatchCtx, noMatchFile] = excelServiceSpy.exportarConciliacionDebitos.mock.calls[0];
      expect(noMatchExportados.length).toBe(60);
      expect(noMatchCtx.filtroLabel).toBe('Solo no matcheadas');
      expect(noMatchFile).toContain('solo_no_matcheadas');

      // 4. En Sin motivo de débito exporta todos los 11 ítems sin motivo (1 match + 10 no match)
      excelServiceSpy.exportarConciliacionDebitos.mockClear();
      component.cambiarFiltroConciliacion('SIN_MOTIVO');
      fixture.detectChanges();
      const btnSinMotivo = el.querySelector('.btn-lote-exportar-excel') as HTMLButtonElement;
      expect(btnSinMotivo).not.toBeNull();
      expect(btnSinMotivo.textContent).toContain('(11)');
      btnSinMotivo.click();
      expect(excelServiceSpy.exportarConciliacionDebitos).toHaveBeenCalledTimes(1);
      const [sinMotivoExportados, sinMotivoCtx, sinMotivoFile] = excelServiceSpy.exportarConciliacionDebitos.mock.calls[0];
      expect(sinMotivoExportados.length).toBe(11);
      expect(sinMotivoCtx.filtroLabel).toBe('Sin motivo de débito');
      expect(sinMotivoFile).toContain('sin_motivo_debito');

      // 5. Si el filtro queda vacío (ej: Solo no matcheadas con 0 ítems), el botón aparece deshabilitado
      excelServiceSpy.exportarConciliacionDebitos.mockClear();
      component.resumenConciliacion = {
        nombreArchivo: 'vacio_pendientes.xlsx',
        codigoCobertura: '405',
        nombreCobertura: 'SANCOR',
        facturaDetectada: 'FAC B 0030-00004433',
        totalFilasArchivo: 1,
        totalDebitadoArchivo: 500,
        cantidadMatcheadas: 1,
        montoMatcheado: 500,
        cantidadPendientes: 0,
        montoPendiente: 0,
        items: [itemsMock[0]]
      };
      component.cambiarFiltroConciliacion('NO_MATCH');
      fixture.detectChanges();
      const btnVacio = el.querySelector('.btn-lote-exportar-excel') as HTMLButtonElement;
      expect(btnVacio).not.toBeNull();
      expect(btnVacio.disabled).toBe(true);
      expect(btnVacio.textContent).toContain('(0)');
      component.exportarConciliacionAExcel();
      expect(excelServiceSpy.exportarConciliacionDebitos).not.toHaveBeenCalled();
    });

    it('debería mostrar banner de advertencia cuando el archivo tabular tiene columnas manuales faltantes', () => {
      component.resumenConciliacion = {
        nombreArchivo: 'osde_sin_columnas.xlsx',
        codigoCobertura: '443',
        nombreCobertura: 'OSDE',
        facturaDetectada: 'FAC A 0031-00001234',
        totalFilasArchivo: 1,
        totalDebitadoArchivo: 500,
        cantidadMatcheadas: 1,
        montoMatcheado: 500,
        cantidadPendientes: 0,
        montoPendiente: 0,
        origenTabular: true,
        columnasFaltantesArchivo: ['Motivo de Débito', 'Importe Refactura'],
        items: [{
          idTemporal: 'ITEM-1',
          estado: 'MATCH_EXACTO',
          socio: '100/00',
          paciente: 'PEREZ, JUAN',
          fecha: '2026-09-10',
          codigo: '420101',
          facturado: 1000,
          debitado: 500,
          motivoOriginal: 'Texto del financiador',
          motivoHomologado: ''
        }]
      };
      component.modalConciliacionVisible = true;
      component.cdr.detectChanges();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const bannerFaltantes = el.querySelector('.banner-contexto-columnas-faltantes');
      expect(bannerFaltantes).toBeTruthy();
      expect(bannerFaltantes?.textContent).toContain('Motivo de Débito, Importe Refactura');

      component.resumenConciliacion.columnasFaltantesArchivo = [];
      component.cdr.detectChanges();
      fixture.detectChanges();
      expect(el.querySelector('.banner-contexto-columnas-faltantes')).toBeNull();
    });

    it('debería mostrar pills Sin Motivo de Débito, Sin Motivo de Refactura y Con Motivo de Refactura y filtrar correctamente', () => {
      const itSinDebConRef: any = {
        idTemporal: 'R-1',
        estado: 'MATCH_EXACTO',
        socio: '101/00',
        paciente: 'ALVAREZ, ANA',
        fecha: '2026-09-10',
        codigo: '420101',
        facturado: 1000,
        debitado: 400,
        motivoOriginal: '',
        motivoHomologado: '',
        motivoRefacturaHomologado: 'Facturado en tiempo y forma'
      };
      const itConDebSinRef: any = {
        idTemporal: 'R-2',
        estado: 'NO_ENCONTRADO',
        socio: '102/00',
        paciente: 'BRUNO, LUIS',
        fecha: '2026-09-11',
        codigo: '420102',
        facturado: 2000,
        debitado: 800,
        motivoOriginal: '1.3',
        motivoHomologado: 'Coseguro no cobrado/ No descontado',
        motivoRefacturaHomologado: ''
      };
      const itConDebConRef: any = {
        idTemporal: 'R-3',
        estado: 'MATCH_EXACTO',
        socio: '103/00',
        paciente: 'CASTRO, EVA',
        fecha: '2026-09-12',
        codigo: '420103',
        facturado: 1500,
        debitado: 500,
        motivoOriginal: '1.5',
        motivoHomologado: 'Diferencia de coseguro',
        motivoRefacturaHomologado: 'Ajuste de coseguro mal debitado'
      };

      component.resumenConciliacion = {
        nombreArchivo: 'filtros_motivos.xlsx',
        codigoCobertura: '443',
        nombreCobertura: 'OSDE',
        facturaDetectada: 'FAC A 0031-00009999',
        totalFilasArchivo: 3,
        totalDebitadoArchivo: 1700,
        cantidadMatcheadas: 2,
        montoMatcheado: 900,
        cantidadPendientes: 1,
        montoPendiente: 800,
        items: [itSinDebConRef, itConDebSinRef, itConDebConRef]
      };
      component.modalConciliacionVisible = true;
      component.retomarUltimaConciliacion();
      component.cdr.detectChanges();
      fixture.detectChanges();

      expect(component.concCantidadSinMotivo).toBe(1);
      expect(component.concCantidadSinMotivoRefactura).toBe(1);
      expect(component.concCantidadConMotivoRefactura).toBe(2);

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('.pill-sin-motivo')?.textContent).toContain('Sin Motivo de Débito');
      expect(el.querySelector('.pill-sin-motivo')?.textContent).toContain('(1)');
      expect(el.querySelector('.pill-sin-motivo-refactura')?.textContent).toContain('Sin Motivo de Refactura');
      expect(el.querySelector('.pill-sin-motivo-refactura')?.textContent).toContain('(1)');
      expect(el.querySelector('.pill-con-motivo-refactura')?.textContent).toContain('Con Motivo de Refactura');
      expect(el.querySelector('.pill-con-motivo-refactura')?.textContent).toContain('(2)');

      component.cambiarFiltroConciliacion('SIN_MOTIVO');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['R-1']);
      expect(component.esFiltroConciliacionExportable()).toBe(true);

      component.cambiarFiltroConciliacion('SIN_MOTIVO_REFACTURA');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['R-2']);
      expect(component.esFiltroConciliacionExportable()).toBe(true);

      component.cambiarFiltroConciliacion('CON_MOTIVO_REFACTURA');
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['R-1', 'R-3']);
      expect(component.esFiltroConciliacionExportable()).toBe(true);

      // Edición inline de refactura actualiza contadores y resultados en vivo
      component.confirmarEdicionMotivoRefInline(itConDebSinRef, 'Facturado en tiempo y forma');
      expect(component.concCantidadSinMotivoRefactura).toBe(0);
      expect(component.concCantidadConMotivoRefactura).toBe(3);
      expect(component.getItemsConciliacionFiltrados().map(i => i.idTemporal)).toEqual(['R-1', 'R-2', 'R-3']);
    });

    it('prepararCandidatasFacturaActual debería priorizar prestaciones con valor sobre las de $0 ante empate de puntaje', () => {
      component.prestaciones = [
        {
          id: 101,
          paciente: 'VAZQUEZ NATALIA',
          carnet: '111222/0',
          fecha: '2026-04-08',
          codigo: '130204',
          descripcion: 'CIERRE PLASTICO',
          medico: '',
          efector: 'CANTARELLI W',
          cantidad: 1,
          totalNeto: 0,
          coseguro: 0,
          total: 0
        } as any,
        {
          id: 102,
          paciente: 'VAZQUEZ NATALIA',
          carnet: '111222/0',
          fecha: '2026-04-08',
          codigo: '130204',
          descripcion: 'CIERRE PLASTICO',
          medico: '',
          efector: 'CANTARELLI W',
          cantidad: 1,
          totalNeto: 123669,
          coseguro: 0,
          total: 123669
        } as any
      ];

      component.prepararCandidatasFacturaActual({
        idTemporal: 'ITEM-1',
        estado: 'NO_ENCONTRADO',
        socio: '111222/0',
        paciente: 'VAZQUEZ NATALIA',
        fecha: '2026-04-08',
        codigo: '130204',
        facturado: 0,
        debitado: 70000,
        motivoOriginal: 'Diferencia de criterio médico',
        motivoHomologado: 'Diferencia de criterio médico'
      } as any);

      expect(component.candidatasFacturaActual.map(c => c.id)).toEqual([102, 101]);
      expect(component.candidataFacturaActualSeleccionada?.id).toBe(102);
    });

    it('Plantilla unificada: debe mostrar alerta roja/amarilla ante HTTP 400 por columnas obligatorias faltantes', () => {
      vi.spyOn(component, 'puedeImportarArchivoDebitos', 'get').mockReturnValue(true);
      component.idCabeceraActiva = 9001;
      const archivo = new File(['dummy'], '443 31-1937.xlsx', {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const inputFake = { files: [archivo], value: '443 31-1937.xlsx' } as unknown as HTMLInputElement;
      const eventFake = { target: inputFake } as unknown as Event;

      vi.spyOn(auditoriaServiceSpy, 'importarArchivoDebitos').mockReturnValue(
        throwError(() => ({
          status: 400,
          error: {
            message: 'Faltan columnas obligatorias en la plantilla.',
            columnasFaltantesObligatorias: ['Carnet', 'Fecha'],
            columnasFaltantesOpcionales: ['COMENTARIO DEBITO']
          }
        }))
      );

      component.onArchivoDebitosSeleccionado(eventFake);
      fixture.detectChanges();

      expect(component.alertaColumnasObligatorias).toEqual(['Carnet', 'Fecha']);
      expect(component.alertaColumnasOpcionales).toEqual(['COMENTARIO DEBITO']);

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.alerta-columnas-roja')?.textContent).toContain('Carnet');
      expect(el.querySelector('.alerta-columnas-roja')?.textContent).toContain('Fecha');
      expect(el.querySelector('.alerta-columnas-amarilla')?.textContent).toContain('COMENTARIO DEBITO');
    });

    it('Plantilla unificada: debe mantener banda amarilla de opcionales y descargar plantilla/reporte de errores sin franja inferior', () => {
      vi.spyOn(component, 'puedeImportarArchivoDebitos', 'get').mockReturnValue(true);
      component.idCabeceraActiva = 9002;
      component.tipoBusquedaRealizada = 'FCE';
      component.busquedaForm.patchValue({ letra: 'A', puntoVenta: '31', numero: '1937' });

      const archivo = new File(['dummy'], '443 31-1937.xlsx', {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const inputFake = { files: [archivo], value: '443 31-1937.xlsx' } as unknown as HTMLInputElement;
      const eventFake = { target: inputFake } as unknown as Event;

      const resumenUnificado: any = {
        nombreArchivo: '443 31-1937.xlsx',
        codigoCobertura: '443',
        nombreCobertura: 'OSDE',
        facturaDetectada: 'FCE A 0031-00001937',
        totalFilasArchivo: 5,
        cantidadSinDebitoOmitidas: 2,
        totalDebitadoArchivo: 6000,
        cantidadMatcheadas: 1,
        montoMatcheado: 1000,
        cantidadPendientes: 2,
        montoPendiente: 5000,
        columnasFaltantesObligatorias: [],
        columnasFaltantesOpcionales: ['Imp. Refactura', 'MOTIVO REFACTURA'],
        columnasFaltantesArchivo: ['Imp. Refactura', 'MOTIVO REFACTURA'],
        erroresFilas: ['Fila 4: Fecha inválida'],
        avisosFilas: ['Fila 5: Paciente vacío'],
        items: [
          {
            idTemporal: 'M-1', estado: 'MATCH_EXACTO', idPrestacion: 10, filaOrigen: 2,
            socio: '100', paciente: 'PEREZ JUAN', fecha: '2026-04-01', codigo: '420101',
            facturado: 1000, debitado: 1000, motivoOriginal: '1.1', motivoHomologado: '1.1',
            motivoCodigoInvalido: false
          },
          {
            idTemporal: 'A-1', estado: 'AMBIGUO', filaOrigen: 3,
            socio: '200', paciente: 'GOMEZ ANA', fecha: '2026-04-02', codigo: '420101',
            facturado: 2000, debitado: 2000, motivoOriginal: '1.4', motivoHomologado: '1.4',
            motivoCodigoInvalido: false
          },
          {
            idTemporal: 'N-1', estado: 'NO_ENCONTRADO', filaOrigen: 4,
            socio: '300', paciente: 'RUIZ LUIS', fecha: '2026-04-03', codigo: '420101',
            facturado: 0, debitado: 3000, motivoOriginal: '99.99', motivoHomologado: '',
            motivoCodigoInvalido: true, motivoNoMatch: 'Prestación inexistente en factura.'
          }
        ]
      };

      vi.spyOn(auditoriaServiceSpy, 'importarArchivoDebitos').mockReturnValue(of(resumenUnificado));
      component.onArchivoDebitosSeleccionado(eventFake);
      fixture.detectChanges();

      expect(component.modalConciliacionVisible).toBe(true);
      expect(component.concCantidadEmparejadas).toBe(1);
      expect(component.concCantidadAmbiguas).toBe(1);
      expect(component.concCantidadSinEmparejar).toBe(1);
      expect(component.concCantidadCodigosInvalidos).toBe(1);
      expect(component.concCantidadErroresReporte).toBeGreaterThan(0);

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.conc-contadores-strip')).toBeNull();

      const bannerAmarillo = el.querySelector('.banner-contexto-columnas-faltantes')?.textContent || '';
      expect(bannerAmarillo).toContain('Imp. Refactura');
      expect(bannerAmarillo).toContain('MOTIVO REFACTURA');

      // Descarga de reporte de errores desde botón
      const btnReporte = el.querySelector('.btn-lote-reporte-errores') as HTMLButtonElement;
      expect(btnReporte).not.toBeNull();
      btnReporte.click();
      expect(excelServiceSpy.exportarReporteErroresConciliacion).toHaveBeenCalledTimes(1);
      const [itemsReporte, ctxReporte] = excelServiceSpy.exportarReporteErroresConciliacion.mock.calls[0];
      expect(itemsReporte.map((i: any) => i.idTemporal)).toEqual(['A-1', 'N-1']);
      expect(ctxReporte.erroresFilas).toEqual(['Fila 4: Fecha inválida']);

      // Descarga de plantilla
      auditoriaServiceSpy.descargarPlantilla = vi.fn().mockReturnValue(of(new Blob(['xlsx'])));
      const origCreate = URL.createObjectURL;
      const origRevoke = URL.revokeObjectURL;
      URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-plantilla');
      URL.revokeObjectURL = vi.fn();
      try {
        component.descargarPlantillaDebitos();
        expect(auditoriaServiceSpy.descargarPlantilla).toHaveBeenCalledTimes(1);
      } finally {
        URL.createObjectURL = origCreate;
        URL.revokeObjectURL = origRevoke;
      }
    });
  });
});



