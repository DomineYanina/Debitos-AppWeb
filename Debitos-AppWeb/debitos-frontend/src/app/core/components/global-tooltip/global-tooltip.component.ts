import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  ViewChild,
  inject
} from '@angular/core';
import { DOCUMENT } from '@angular/common';

/**
 * Intercepta atributos `[title]` nativos al pasar el cursor y los renderiza en un
 * tooltip flotante multilínea (`position: fixed`) ajustado al viewport para evitar
 * líneas interminables o texto recortado dentro de tablas con scroll.
 */
@Component({
  selector: 'app-global-tooltip',
  standalone: true,
  templateUrl: './global-tooltip.component.html',
  styleUrl: './global-tooltip.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GlobalTooltipComponent implements AfterViewInit {
  private readonly doc = inject(DOCUMENT);
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('tooltipBox', { static: true })
  private tooltipBoxRef!: ElementRef<HTMLDivElement>;

  private readonly savedTitles = new WeakMap<HTMLElement, string>();
  private activeTarget: HTMLElement | null = null;
  private showTimer: ReturnType<typeof setTimeout> | null = null;

  ngAfterViewInit(): void {
    const onMouseOver = (ev: MouseEvent) => this.handlePointerEnter(ev.target);
    const onMouseOut = (ev: MouseEvent) => this.handlePointerLeave(ev.target, ev.relatedTarget);
    const onDismiss = () => this.ocultar();
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        this.ocultar();
      }
    };

    this.ngZone.runOutsideAngular(() => {
      this.doc.addEventListener('mouseover', onMouseOver, true);
      this.doc.addEventListener('mouseout', onMouseOut, true);
      this.doc.addEventListener('mousedown', onDismiss, true);
      this.doc.addEventListener('scroll', onDismiss, true);
      this.doc.addEventListener('keydown', onKeyDown, true);
      this.doc.defaultView?.addEventListener('blur', onDismiss);
    });

    this.destroyRef.onDestroy(() => {
      this.ocultar();
      this.doc.removeEventListener('mouseover', onMouseOver, true);
      this.doc.removeEventListener('mouseout', onMouseOut, true);
      this.doc.removeEventListener('mousedown', onDismiss, true);
      this.doc.removeEventListener('scroll', onDismiss, true);
      this.doc.removeEventListener('keydown', onKeyDown, true);
      this.doc.defaultView?.removeEventListener('blur', onDismiss);
    });
  }

  private handlePointerEnter(rawTarget: EventTarget | null): void {
    if (!(rawTarget instanceof Element)) return;

    const candidate = rawTarget.closest('[title], [data-app-tooltip-active]');
    if (
      !(candidate instanceof HTMLElement) ||
      candidate.tagName === 'IFRAME' ||
      candidate.classList.contains('has-tooltip') ||
      candidate.closest('.ag-tooltip')
    ) {
      if (this.activeTarget) {
        this.ocultar();
      }
      return;
    }

    if (this.activeTarget === candidate) {
      return;
    }

    const titleAttr = candidate.getAttribute('title')?.trim() || '';
    const existingSaved = this.savedTitles.get(candidate) || '';
    const text = titleAttr || existingSaved;
    if (!text) {
      if (this.activeTarget) {
        this.ocultar();
      }
      return;
    }

    this.ocultar();

    this.activeTarget = candidate;
    this.savedTitles.set(candidate, text);
    candidate.setAttribute('data-app-tooltip-active', '1');
    if (candidate.hasAttribute('title')) {
      candidate.removeAttribute('title');
    }

    this.showTimer = setTimeout(() => {
      this.showTimer = null;
      if (!this.activeTarget || this.activeTarget !== candidate || !candidate.isConnected) {
        this.ocultar();
        return;
      }
      this.mostrarPara(candidate, text);
    }, 160);
  }

  private handlePointerLeave(rawTarget: EventTarget | null, relatedTarget: EventTarget | null): void {
    if (!this.activeTarget) return;
    if (relatedTarget instanceof Node && this.activeTarget.contains(relatedTarget)) {
      return;
    }
    if (rawTarget instanceof Node && (this.activeTarget === rawTarget || this.activeTarget.contains(rawTarget))) {
      this.ocultar();
    }
  }

  private mostrarPara(target: HTMLElement, text: string): void {
    const box = this.tooltipBoxRef?.nativeElement;
    const win = this.doc.defaultView;
    if (!box || !win) return;

    box.textContent = text;
    box.style.left = '-9999px';
    box.style.top = '-9999px';
    box.classList.add('visible');

    const targetRect = target.getBoundingClientRect();
    const tipRect = box.getBoundingClientRect();
    const vw = win.innerWidth || this.doc.documentElement.clientWidth || 1024;
    const vh = win.innerHeight || this.doc.documentElement.clientHeight || 768;
    const gap = 8;
    const margin = 12;

    let top = targetRect.top - tipRect.height - gap;
    if (top < margin) {
      top = targetRect.bottom + gap;
    }
    top = Math.max(margin, Math.min(top, vh - tipRect.height - margin));

    let left = targetRect.left + (targetRect.width - tipRect.width) / 2;
    left = Math.max(margin, Math.min(left, vw - tipRect.width - margin));

    box.style.top = `${Math.round(top)}px`;
    box.style.left = `${Math.round(left)}px`;
  }

  ocultar(): void {
    if (this.showTimer !== null) {
      clearTimeout(this.showTimer);
      this.showTimer = null;
    }

    const prev = this.activeTarget;
    this.activeTarget = null;

    if (prev) {
      prev.removeAttribute('data-app-tooltip-active');
      const saved = this.savedTitles.get(prev);
      if (saved && prev.isConnected && !prev.hasAttribute('title')) {
        prev.setAttribute('title', saved);
      }
    }

    const box = this.tooltipBoxRef?.nativeElement;
    if (box) {
      box.classList.remove('visible');
      box.style.top = '-9999px';
      box.style.left = '-9999px';
    }
  }
}
