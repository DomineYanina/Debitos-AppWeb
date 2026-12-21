import { TestBed } from '@angular/core/testing';
import { MotivosService } from './motivos.service';

describe('MotivosService', () => {
  let service: MotivosService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MotivosService);
  });

  it('debería inicializar catálogos de débito y refactura con códigos por categoría', () => {
    const deb = service.getDebitoActual();
    const ref = service.getRefacturaActual();

    expect(deb.length).toBe(6);
    expect(ref.length).toBe(6);
    expect(deb[0].items?.find(i => i.codigo === '1.3')?.descripcion).toBe('Coseguro no cobrado/ No descontado');
    expect(deb[5].items?.find(i => i.codigo === '6.2')?.descripcion).toBe('No aplica');
    expect(ref[5].items?.find(i => i.codigo === '6.2')?.descripcion).toBe('Débito erróneamente aplicado');
  });

  it('predecirProximoCodigo debería calcular el correlativo dentro de la categoría', () => {
    expect(service.predecirProximoCodigo('DEBITO', 1)).toBe('1.18');
    expect(service.predecirProximoCodigo('REFACTURA', 1)).toBe('1.6');
    expect(service.predecirProximoCodigo('REFACTURA', 5)).toBe('5.4');
  });
});
