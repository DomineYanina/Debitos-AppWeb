import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { GlobalTooltipComponent } from './global-tooltip.component';

describe('GlobalTooltipComponent', () => {
  let fixture: ComponentFixture<GlobalTooltipComponent>;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [GlobalTooltipComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(GlobalTooltipComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    fixture.destroy();
  });

  it('debería suprimir el title nativo al hacer hover, mostrar el tooltip multilínea y restaurar title al salir', () => {
    const target = document.createElement('span');
    const longMsg =
      'Este débito no tiene un motivo homologado asignado; deberás completarlo en la grilla. Motivo original en archivo: No acusa Comprobante';
    target.setAttribute('title', longMsg);
    target.getBoundingClientRect = () =>
      ({ top: 180, bottom: 204, left: 400, right: 480, width: 80, height: 24, x: 400, y: 180, toJSON: () => ({}) }) as DOMRect;
    document.body.appendChild(target);

    try {
      target.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      expect(target.getAttribute('title')).toBeNull();
      expect(target.getAttribute('data-app-tooltip-active')).toBe('1');

      vi.advanceTimersByTime(200);

      const box = (fixture.nativeElement as HTMLElement).querySelector('.app-global-tooltip') as HTMLElement;
      expect(box.classList.contains('visible')).toBe(true);
      expect(box.textContent).toBe(longMsg);

      target.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
      expect(box.classList.contains('visible')).toBe(false);
      expect(target.getAttribute('title')).toBe(longMsg);
      expect(target.getAttribute('data-app-tooltip-active')).toBeNull();
    } finally {
      target.remove();
    }
  });

  it('debería voltear hacia abajo cuando el elemento está cerca del borde superior y ocultar al presionar Escape', () => {
    const target = document.createElement('span');
    target.setAttribute('title', 'Mensaje de prueba en borde superior');
    target.getBoundingClientRect = () =>
      ({ top: 4, bottom: 24, left: 100, right: 180, width: 80, height: 20, x: 100, y: 4, toJSON: () => ({}) }) as DOMRect;
    document.body.appendChild(target);

    const box = (fixture.nativeElement as HTMLElement).querySelector('.app-global-tooltip') as HTMLElement;
    box.getBoundingClientRect = () =>
      ({ top: 0, bottom: 44, left: 0, right: 240, width: 240, height: 44, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

    try {
      target.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      vi.advanceTimersByTime(200);

      expect(box.classList.contains('visible')).toBe(true);
      expect(parseInt(box.style.top, 10)).toBeGreaterThanOrEqual(24);

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(box.classList.contains('visible')).toBe(false);
      expect(target.getAttribute('title')).toBe('Mensaje de prueba en borde superior');
    } finally {
      target.remove();
    }
  });
});
