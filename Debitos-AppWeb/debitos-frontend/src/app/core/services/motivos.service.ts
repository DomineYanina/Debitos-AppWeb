import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, tap, map, catchError, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  LISTA_MOTIVOS_DEBITO,
  LISTA_MOTIVOS_REFACTURA,
  normalizarTextoMotivo,
  obtenerCategoriaDeMotivo
} from '../constants/motivos';

export interface CatalogoMotivoItem {
  id?: number;
  tipo: 'DEBITO' | 'REFACTURA';
  codigo: string;
  codigoCategoria: number;
  nombreCategoria: string;
  codigoItem: number;
  descripcion: string;
  esEspecial?: boolean;
}

export interface CatalogoMotivoGrupo {
  codigoCategoria?: number;
  categoria: string;
  motivos: string[];
  items?: CatalogoMotivoItem[];
}

export interface CatalogoMotivosResponse {
  debito: CatalogoMotivoGrupo[];
  refactura: CatalogoMotivoGrupo[];
}

export interface CrearMotivoPayload {
  tipo: 'DEBITO' | 'REFACTURA';
  codigoCategoria: number;
  descripcion: string;
}

export const CATEGORIAS_MOTIVOS = [
  { codigo: 1, nombre: '1. ADMINISTRATIVOS' },
  { codigo: 2, nombre: '2. MÉDICOS / AUDITORÍA' },
  { codigo: 3, nombre: '3. CONTRACTUALES / NOMENCLADOR' },
  { codigo: 4, nombre: '4. OPERATIVOS Y DOCUMENTALES (administrativo)' },
  { codigo: 5, nombre: '5. AJUSTES Y GESTIÓN COMERCIAL' },
  { codigo: 6, nombre: '6. OTROS / SIN CLASIFICAR' }
];

@Injectable({
  providedIn: 'root'
})
export class MotivosService {
  private http = inject(HttpClient, { optional: true });
  private apiUrl = `${environment.apiUrl}/api/motivos`;

  private readonly debitoSubject = new BehaviorSubject<CatalogoMotivoGrupo[]>(
    this.construirFallback('DEBITO', LISTA_MOTIVOS_DEBITO)
  );
  private readonly refacturaSubject = new BehaviorSubject<CatalogoMotivoGrupo[]>(
    this.construirFallback('REFACTURA', LISTA_MOTIVOS_REFACTURA)
  );

  readonly motivosDebito$ = this.debitoSubject.asObservable();
  readonly motivosRefactura$ = this.refacturaSubject.asObservable();

  private cargadoDesdeServidor = false;
  private peticionEnCurso$: Observable<CatalogoMotivosResponse> | null = null;

  obtenerCatalogo(forzarRecarga: boolean = false): Observable<CatalogoMotivosResponse> {
    if (this.cargadoDesdeServidor && !forzarRecarga) {
      return of({
        debito: this.debitoSubject.value,
        refactura: this.refacturaSubject.value
      });
    }
    if (this.peticionEnCurso$ && !forzarRecarga) {
      return this.peticionEnCurso$;
    }

    if (!this.http) {
      return of({
        debito: this.debitoSubject.value,
        refactura: this.refacturaSubject.value
      });
    }
    this.peticionEnCurso$ = this.http.get<CatalogoMotivosResponse>(this.apiUrl).pipe(
      tap(res => {
        if (res?.debito?.length) {
          this.debitoSubject.next(res.debito);
        }
        if (res?.refactura?.length) {
          this.refacturaSubject.next(res.refactura);
        }
        this.cargadoDesdeServidor = true;
        this.peticionEnCurso$ = null;
      }),
      catchError(() => {
        this.peticionEnCurso$ = null;
        return of({
          debito: this.debitoSubject.value,
          refactura: this.refacturaSubject.value
        });
      }),
      shareReplay(1)
    );

    return this.peticionEnCurso$;
  }

  crearMotivo(payload: CrearMotivoPayload): Observable<CatalogoMotivoItem> {
    if (!this.http) {
      throw new Error('HttpClient no disponible');
    }
    return this.http.post<CatalogoMotivoItem>(this.apiUrl, payload).pipe(
      tap(() => {
        this.cargadoDesdeServidor = false;
        this.obtenerCatalogo(true).subscribe();
      })
    );
  }

  getDebitoActual(): CatalogoMotivoGrupo[] {
    return this.debitoSubject.value;
  }

  getRefacturaActual(): CatalogoMotivoGrupo[] {
    return this.refacturaSubject.value;
  }

  predecirProximoCodigo(tipo: 'DEBITO' | 'REFACTURA', codigoCategoria: number): string {
    const grupos = tipo === 'DEBITO' ? this.debitoSubject.value : this.refacturaSubject.value;
    const grupo = grupos.find(g => {
      if (g.codigoCategoria != null) return g.codigoCategoria === codigoCategoria;
      return g.categoria.startsWith(`${codigoCategoria}.`);
    });
    const maxItem = (grupo?.items || []).reduce((max, it) => Math.max(max, it.codigoItem || 0), 0);
    const cantMotivos = maxItem > 0 ? maxItem : (grupo?.motivos?.length || 0);
    return `${codigoCategoria}.${cantMotivos + 1}`;
  }

  obtenerCategoriaDeMotivoDinamico(motivo: string): string {
    if (!motivo) return '6. OTROS / SIN CLASIFICAR';
    const norm = normalizarTextoMotivo(motivo);
    for (const grupo of this.debitoSubject.value) {
      for (const m of grupo.motivos) {
        if (norm === normalizarTextoMotivo(m)) {
          return grupo.categoria;
        }
      }
    }
    return obtenerCategoriaDeMotivo(motivo);
  }

  private construirFallback(
    tipo: 'DEBITO' | 'REFACTURA',
    lista: { categoria: string; motivos: string[] }[]
  ): CatalogoMotivoGrupo[] {
    return lista.map((g, idx) => {
      const codCat = idx + 1;
      const items: CatalogoMotivoItem[] = g.motivos.map((desc, itemIdx) => ({
        tipo,
        codigo: `${codCat}.${itemIdx + 1}`,
        codigoCategoria: codCat,
        nombreCategoria: g.categoria,
        codigoItem: itemIdx + 1,
        descripcion: desc,
        esEspecial: desc === 'Borrar' || desc === 'No aplica' || desc === 'Débito erróneamente aplicado'
      }));
      return {
        codigoCategoria: codCat,
        categoria: g.categoria,
        motivos: [...g.motivos],
        items
      };
    });
  }
}
