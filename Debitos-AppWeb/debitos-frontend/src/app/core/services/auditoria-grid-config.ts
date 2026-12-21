import { Injectable } from '@angular/core';
import { ColDef } from 'ag-grid-community';

@Injectable({
  providedIn: 'root'
})
export class AuditoriaGridConfigService {

  getConfiguracionColumnas(
    tipo: string,
    mostrarEnglobante: boolean,
    tieneComentariosPrevios: boolean,
    motivosDebito: any[],
    motivosRefactura: any[],
    editorComponent: any, // Recibe el GroupedSelectEditor por parámetro
    tramiteFinalizado: boolean = false,
    tienePrestacionesImportadas: boolean = false,
    onQuitarPrestacion?: (prestacion: any) => void,
    tienePrestacionesManuales: boolean = false
  ): ColDef[] {
    const esSoloLectura = tipo === 'NC' || tipo === 'NCE' || tramiteFinalizado;

    let columnas: ColDef[] = [
      { headerName: '', field: 'seleccionada', checkboxSelection: true, headerCheckboxSelection: true, headerTooltip: 'Seleccionar o deseleccionar todas las filas cargadas', width: 50, pinned: 'left' }
    ];

    const esNc = tipo === 'NC' || tipo === 'NCE';
    if (esNc || tienePrestacionesImportadas || tienePrestacionesManuales) {
      columnas.push({
        headerName: 'Factura\nOrigen',
        field: 'facturaOrigenComprobante',
        headerTooltip: 'Factura original a la que pertenece esta prestación (ORI: Original, IMP: Importada de otra factura, EXT: Externa no clínica)',
        width: 175,
        minWidth: 165,
        cellClass: params => params.data?.esImportada ? 'bg-importada-tag' : (params.data?.esManual ? 'bg-externa-tag' : 'bg-celeste'),
        headerClass: 'bg-celeste',
        cellRenderer: (params: any) => {
          if (!params.value && !params.data?.esManual) return '';
          const esImp = !!params.data?.esImportada;
          const esMan = !!params.data?.esManual;
          let badgeStyle = 'background: #e0f2fe; color: #0369a1; border: 1px solid #7dd3fc;';
          let badgeTexto = 'ORI';
          let badgeTitle = 'Prestación de la factura original';
          if (esImp) {
            badgeStyle = 'background: #fae8ff; color: #86198f; border: 1px solid #f0abfc;';
            badgeTexto = 'IMP';
            badgeTitle = 'Prestación importada de otra factura';
          } else if (esMan) {
            badgeStyle = 'background: #fef3c7; color: #92400e; border: 1px solid #fcd34d;';
            badgeTexto = 'EXT';
            badgeTitle = 'Prestación externa (no realizada en la clínica)';
          }
          const valorComp = params.value || '(Externa)';
          return `<div class="factura-origen-celda" style="display:inline-flex; align-items:center; gap:8px; width:100%; height:100%;">` +
            `<span class="badge-origen-tag" style="display:inline-flex; align-items:center; justify-content:center; font-size:0.65rem; font-weight:800; line-height:1; padding:2px 5px; border-radius:3px; letter-spacing:0.5px; text-transform:uppercase; flex-shrink:0; margin-right:6px; ${badgeStyle}" title="${badgeTitle}">${badgeTexto}</span>` +
            `<span class="factura-origen-nro" style="font-size:0.81rem; font-weight:600; color:#1e293b; white-space:nowrap;">${valorComp}</span>` +
          `</div>`;
        }
      });
    }

    columnas.push(
      {
        headerName: 'Paciente',
        field: 'paciente',
        cellClass: params => params.data?.esManual ? 'bg-externa-tag' : 'bg-celeste',
        headerClass: 'bg-celeste'
      },
      { headerName: 'Plan', field: 'plan', cellClass: 'bg-celeste', headerClass: 'bg-celeste' },
      { headerName: 'Efector', field: 'efector', cellClass: 'bg-celeste', headerClass: 'bg-celeste' },
      { headerName: 'Médico', field: 'medico', cellClass: 'bg-celeste', headerClass: 'bg-celeste' },
      { headerName: 'Fecha', field: 'fecha', cellClass: 'bg-celeste', headerClass: 'bg-celeste', width: 105, minWidth: 105, suppressAutoSize: true, valueFormatter: params => { if (!params.value) return ''; const [anio, mes, dia] = params.value.split('-'); return `${dia}/${mes}/${anio}`; } },
      { headerName: 'Código', field: 'codigo', cellClass: 'bg-celeste', headerClass: 'bg-celeste', width: 84, minWidth: 84, suppressAutoSize: true },
      { headerName: 'Descripción', field: 'descripcion', cellClass: 'bg-celeste', headerClass: 'bg-celeste' },
      { headerName: 'Cant.', field: 'cantidad', cellClass: 'bg-celeste', headerClass: 'bg-celeste', width: 67, minWidth: 67, suppressAutoSize: true },
      { headerName: 'Total\nNeto', field: 'totalNeto', cellClass: 'bg-celeste', headerClass: 'bg-celeste', width: 103, minWidth: 103, suppressAutoSize: true, valueFormatter: params => params.value != null ? `$${Number(params.value).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '' },
      { headerName: 'Coseguro', field: 'coseguro', cellClass: 'bg-celeste', headerClass: 'bg-celeste', width: 103, minWidth: 103, suppressAutoSize: true, valueFormatter: params => params.value != null ? `$${Number(params.value).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '' },
      { headerName: 'Total', field: 'total', cellClass: 'bg-celeste', headerClass: 'bg-celeste', width: 99, minWidth: 99, suppressAutoSize: true, valueFormatter: params => params.value != null ? `$${Number(params.value).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '' }
    );

    const esNd = tipo === 'ND' || tipo === 'NDE';
    if (esNd || (esNc && tieneComentariosPrevios)) {
      columnas.push({
        headerName: 'Comentarios\nPrevios',
        field: 'comentarioPrevio',
        headerTooltip: 'Historial de comentarios y observaciones de auditorías anteriores',
        tooltipValueGetter: params => params.value || '',
        editable: false,
        cellClass: 'bg-azul-auditoria',
        headerClass: 'bg-azul-auditoria'
      });
    }

    const tieneDebitoDefinido = (data: any) => data?.debitoAceptado === 'SI' || data?.debitoAceptado === 'NO';

    columnas.push(
      { headerName: 'Débito\nAceptado', field: 'debitoAceptado', editable: !esSoloLectura, cellClass: 'bg-gris', headerClass: 'bg-gris', cellEditor: 'agSelectCellEditor', cellEditorParams: { values: ['', 'SI', 'NO'] }, width: 95, minWidth: 95, suppressAutoSize: true },
      {
        headerName: 'Motivo\nDébito',
        field: 'motivoDebito',
        editable: params => !esSoloLectura && tieneDebitoDefinido(params.data),
        headerClass: 'bg-gris',
        cellEditor: editorComponent,
        cellEditorParams: { grupos: motivosDebito },
        valueFormatter: params => {
          const val = params.value != null ? String(params.value).trim() : '';
          if (val !== '') return val;
          if (tieneDebitoDefinido(params.data) || (params.data?.importeDebitado != null && Number(params.data.importeDebitado) > 0)) {
            return '⚠️ Falta motivo';
          }
          return '';
        },
        tooltipValueGetter: params => {
          const val = params.value != null ? String(params.value).trim() : '';
          if (val !== '') return val;
          if (tieneDebitoDefinido(params.data) || (params.data?.importeDebitado != null && Number(params.data.importeDebitado) > 0)) {
            return 'Esta prestación tiene un débito cargado pero aún no tiene Motivo de Débito asignado. Hacé doble clic para seleccionarlo.';
          }
          return '';
        },
        cellClassRules: {
          'celda-motivo-faltante': params =>
            (tieneDebitoDefinido(params.data) || (params.data?.importeDebitado != null && Number(params.data.importeDebitado) > 0)) &&
            (!params.value || String(params.value).trim() === ''),
          'bg-gris': params => !esSoloLectura && tieneDebitoDefinido(params.data) && !!params.value && String(params.value).trim() !== '',
          'bg-naranja': params => esSoloLectura || !tieneDebitoDefinido(params.data)
        }
      },
      {
        headerName: 'Días\nFact.',
        field: 'diasFacturados',
        editable: params => !esSoloLectura && tieneDebitoDefinido(params.data),
        headerClass: 'bg-gris',
        width: 63,
        cellClassRules: {
          'bg-gris': params => !esSoloLectura && tieneDebitoDefinido(params.data),
          'bg-naranja': params => esSoloLectura || !tieneDebitoDefinido(params.data)
        }
      }
    );

    if (mostrarEnglobante) {
      columnas.push({
        headerName: 'Prestación\nEnglobante',
        field: 'prestacionEnglobante',
        editable: params => !esSoloLectura && tieneDebitoDefinido(params.data),
        headerClass: 'bg-gris',
        cellClassRules: {
          'bg-gris': params => !esSoloLectura && tieneDebitoDefinido(params.data),
          'bg-naranja': params => esSoloLectura || !tieneDebitoDefinido(params.data)
        }
      });
    }

    columnas.push({
      headerName: 'Imp.\nDebitado',
      field: 'importeDebitado',
      editable: params => !esSoloLectura && tieneDebitoDefinido(params.data),
      headerClass: 'bg-gris',
      width: 93,
      valueFormatter: params => params.value != null ? `$${Number(params.value).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '',
      cellClassRules: {
        'bg-gris': params => !esSoloLectura && tieneDebitoDefinido(params.data),
        'bg-naranja': params => esSoloLectura || !tieneDebitoDefinido(params.data)
      }
    });

    columnas.push({
      headerName: 'Comentarios\nDébito',
      field: 'comentariosDebito',
      headerClass: 'bg-naranja',
      headerTooltip: 'Observaciones específicas sobre el débito aplicado a esta prestación',
      tooltipValueGetter: params => params.value || '',
      editable: params => !esSoloLectura && tieneDebitoDefinido(params.data) && !!params.data?.motivoDebito && params.data.motivoDebito !== '',
      cellEditor: 'agLargeTextCellEditor',
      cellEditorPopup: true,
      cellEditorPopupPosition: 'under',
      cellEditorParams: {
        maxLength: 2000,
        rows: 4,
        cols: 30
      },
      cellClassRules: {
        'bg-gris': params => !esSoloLectura && tieneDebitoDefinido(params.data) && !!params.data?.motivoDebito && params.data.motivoDebito !== '',
        'bg-naranja': params => esSoloLectura || !tieneDebitoDefinido(params.data) || (!params.data?.motivoDebito || params.data.motivoDebito === '')
      }
    });

    columnas.push(
      {
        headerName: 'Motivo\nRefactura',
        field: 'motivoRefactura',
        editable: params => !esSoloLectura && tieneDebitoDefinido(params.data),
        headerClass: 'bg-gris',
        cellEditor: editorComponent,
        cellEditorParams: { grupos: motivosRefactura },
        cellClassRules: {
          'bg-gris': params => !esSoloLectura && tieneDebitoDefinido(params.data),
          'bg-naranja': params => esSoloLectura || !tieneDebitoDefinido(params.data)
        }
      },
      {
        headerName: 'Imp.\nRefactura',
        field: 'importeRefactura',
        editable: params => !esSoloLectura && tieneDebitoDefinido(params.data),
        headerClass: 'bg-gris',
        width: 94,
        valueFormatter: params => {
          if (params.value != null && String(params.value).trim() !== '') {
            return `$${Number(params.value).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
          }
          const motRef = params.data?.motivoRefactura != null ? String(params.data.motivoRefactura).trim() : '';
          if (tieneDebitoDefinido(params.data) && motRef !== '' && motRef !== 'Borrar' && motRef !== 'No aplica') {
            return '⚠️ Sin importe';
          }
          return '';
        },
        tooltipValueGetter: params => {
          if (params.value != null && String(params.value).trim() !== '') {
            return `$${Number(params.value).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
          }
          const motRef = params.data?.motivoRefactura != null ? String(params.data.motivoRefactura).trim() : '';
          if (tieneDebitoDefinido(params.data) && motRef !== '' && motRef !== 'Borrar' && motRef !== 'No aplica') {
            return 'Esta prestación tiene un Motivo de Refactura cargado pero aún no tiene Importe Refactura asignado. Hacé doble clic para completarlo.';
          }
          return '';
        },
        cellClassRules: {
          'celda-motivo-faltante': params => {
            const motRef = params.data?.motivoRefactura != null ? String(params.data.motivoRefactura).trim() : '';
            return tieneDebitoDefinido(params.data) &&
              motRef !== '' && motRef !== 'Borrar' && motRef !== 'No aplica' &&
              (params.value == null || String(params.value).trim() === '');
          },
          'bg-gris': params => !esSoloLectura && tieneDebitoDefinido(params.data),
          'bg-naranja': params => esSoloLectura || !tieneDebitoDefinido(params.data)
        }
      },
      {
        headerName: 'Comentarios\nRefactura',
        field: 'comentarios',
        headerClass: 'bg-naranja',
        headerTooltip: 'Notas y aclaraciones sobre el proceso de refacturación',
        tooltipValueGetter: params => params.value || '',
        editable: params => !esSoloLectura && tieneDebitoDefinido(params.data),
        cellEditor: 'agLargeTextCellEditor',
        cellEditorPopup: true,
        cellEditorPopupPosition: 'under',
        cellEditorParams: {
          maxLength: 2000,
          rows: 4,
          cols: 30
        },
        cellClassRules: {
          'bg-gris': params => !esSoloLectura && tieneDebitoDefinido(params.data),
          'bg-naranja': params => esSoloLectura || !tieneDebitoDefinido(params.data)
        }
      }
    );

    if ((tienePrestacionesImportadas || tienePrestacionesManuales) && onQuitarPrestacion) {
      columnas.push({
        headerName: 'Acción',
        field: 'id',
        width: 90,
        minWidth: 90,
        suppressAutoSize: true,
        cellRenderer: (params: any) => {
          if (params.data?.esImportada || params.data?.esManual) {
            const titulo = params.data?.esManual ? 'Quitar prestación externa de esta auditoría' : 'Quitar prestación importada de esta auditoría';
            return `<button type="button" class="btn-quitar-importada-grid" title="${titulo}">✕ Quitar</button>`;
          }
          return '';
        },
        onCellClicked: (params: any) => {
          if ((params.data?.esImportada || params.data?.esManual) && onQuitarPrestacion) {
            onQuitarPrestacion(params.data);
          }
        }
      });
    }

    return columnas;
  }
}
