package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.motivo.CatalogoMotivoDTO;
import com.debitos.backend.dto.motivo.CatalogoMotivoGrupoDTO;
import com.debitos.backend.dto.motivo.CatalogoMotivosResponseDTO;
import com.debitos.backend.model.CatalogoMotivo;
import com.debitos.backend.service.CatalogoMotivoService;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataFormat;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;
import java.util.Map;

/**
 * Genera el libro Excel (.xlsx) descargable de la plantilla unificada de débitos,
 * incluyendo las 13 columnas en hoja 1 (obligatorias destacadas) y la guía con los códigos
 * oficiales de {@link CatalogoMotivo} en la hoja "Instrucciones".
 */
@Service
public class PlantillaDebitosExcelService {

    private static final Map<PlantillaUnificadaColumnas, String> DESCRIPCIONES_COLUMNAS = Map.ofEntries(
            Map.entry(PlantillaUnificadaColumnas.CARNET, "Número de afiliado / socio (se normaliza automáticamente). Valor requerido."),
            Map.entry(PlantillaUnificadaColumnas.PACIENTE, "Apellido y nombre del paciente (respaldo si cambia el carnet)."),
            Map.entry(PlantillaUnificadaColumnas.PLAN, "Plan de cobertura (informativo)."),
            Map.entry(PlantillaUnificadaColumnas.FECHA, "Fecha de la prestación (dd/mm/aaaa). Valor requerido."),
            Map.entry(PlantillaUnificadaColumnas.CODIGO, "Código de la prestación o práctica. Valor requerido."),
            Map.entry(PlantillaUnificadaColumnas.DESCRIPCION, "Descripción de la práctica o insumo (ayuda visual y desempate)."),
            Map.entry(PlantillaUnificadaColumnas.CANTIDAD, "Cantidad debitada (se usa para desempatar prestaciones iguales)."),
            Map.entry(PlantillaUnificadaColumnas.MOTIVO_DEBITO, "Código del catálogo de Motivos de Débito (ej. 1.4, 1.10)."),
            Map.entry(PlantillaUnificadaColumnas.COMENTARIO_DEBITO, "Observación o detalle libre del débito."),
            Map.entry(PlantillaUnificadaColumnas.IMP_DEBITADO, "Importe debitado en pesos (positivo). Filas en 0 se omiten. Valor requerido."),
            Map.entry(PlantillaUnificadaColumnas.IMP_REFACTURA, "Importe a refacturar en pesos (si corresponde)."),
            Map.entry(PlantillaUnificadaColumnas.MOTIVO_REFACTURA, "Código del catálogo de Motivos de Refactura (ej. 1.3)."),
            Map.entry(PlantillaUnificadaColumnas.COMENTARIOS_REFACTURA, "Observación o fundamento de la refacturación.")
    );

    @Autowired(required = false)
    private CatalogoMotivoService catalogoMotivoService;

    public PlantillaDebitosExcelService() {}

    public PlantillaDebitosExcelService(CatalogoMotivoService catalogoMotivoService) {
        this.catalogoMotivoService = catalogoMotivoService;
    }

    public byte[] generarPlantillaXlsx() throws IOException {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            crearHojaDatos(wb);
            crearHojaInstrucciones(wb);
            wb.write(bos);
            return bos.toByteArray();
        }
    }

    private void crearHojaDatos(XSSFWorkbook wb) {
        Sheet sheet = wb.createSheet("Débitos");
        sheet.createFreezePane(0, 1);

        DataFormat fmt = wb.createDataFormat();
        CellStyle styleTexto = wb.createCellStyle();
        styleTexto.setDataFormat(fmt.getFormat("@"));

        CellStyle styleFecha = wb.createCellStyle();
        styleFecha.setDataFormat(fmt.getFormat("dd/mm/yyyy"));

        CellStyle styleMoneda = wb.createCellStyle();
        styleMoneda.setDataFormat(fmt.getFormat("#,##0.00"));

        CellStyle styleCant = wb.createCellStyle();
        styleCant.setDataFormat(fmt.getFormat("0.##"));

        XSSFCellStyle headerOblig = crearEstiloHeader(wb, new byte[]{30, 58, (byte) 138});
        XSSFCellStyle headerOpc = crearEstiloHeader(wb, new byte[]{100, 116, (byte) 139});

        Row headerRow = sheet.createRow(0);
        headerRow.setHeightInPoints(26);

        PlantillaUnificadaColumnas[] cols = PlantillaUnificadaColumnas.values();
        int[] widths = {16, 28, 16, 14, 15, 34, 10, 18, 28, 16, 16, 19, 28};

        for (int i = 0; i < cols.length; i++) {
            PlantillaUnificadaColumnas col = cols[i];
            Cell cell = headerRow.createCell(i);
            cell.setCellValue(col.getTitulo());
            cell.setCellStyle(col.isObligatoria() ? headerOblig : headerOpc);
            sheet.setColumnWidth(i, widths[i] * 256);

            switch (col) {
                case CARNET, CODIGO, MOTIVO_DEBITO, MOTIVO_REFACTURA -> sheet.setDefaultColumnStyle(i, styleTexto);
                case FECHA -> sheet.setDefaultColumnStyle(i, styleFecha);
                case IMP_DEBITADO, IMP_REFACTURA -> sheet.setDefaultColumnStyle(i, styleMoneda);
                case CANTIDAD -> sheet.setDefaultColumnStyle(i, styleCant);
                default -> {}
            }
        }
    }

    private void crearHojaInstrucciones(XSSFWorkbook wb) {
        Sheet sheet = wb.createSheet("Instrucciones");
        sheet.setColumnWidth(0, 14 * 256);
        sheet.setColumnWidth(1, 24 * 256);
        sheet.setColumnWidth(2, 16 * 256);
        sheet.setColumnWidth(3, 72 * 256);

        XSSFCellStyle tituloStyle = crearEstiloHeader(wb, new byte[]{15, 23, 42});
        XSSFCellStyle subHeaderOblig = crearEstiloHeader(wb, new byte[]{30, 58, (byte) 138});
        XSSFCellStyle subHeaderOpc = crearEstiloHeader(wb, new byte[]{100, 116, (byte) 139});
        XSSFCellStyle seccionStyle = crearEstiloHeader(wb, new byte[]{51, 65, 85});

        CellStyle bodyStyle = wb.createCellStyle();
        bodyStyle.setVerticalAlignment(VerticalAlignment.CENTER);
        bodyStyle.setWrapText(true);
        aplicarBordeFino(bodyStyle);

        CellStyle badgeOblig = wb.createCellStyle();
        badgeOblig.cloneStyleFrom(bodyStyle);
        Font fOblig = wb.createFont();
        fOblig.setBold(true);
        fOblig.setColor(IndexedColors.DARK_BLUE.getIndex());
        badgeOblig.setFont(fOblig);
        badgeOblig.setAlignment(HorizontalAlignment.CENTER);

        CellStyle badgeOpc = wb.createCellStyle();
        badgeOpc.cloneStyleFrom(bodyStyle);
        badgeOpc.setAlignment(HorizontalAlignment.CENTER);

        int r = 0;
        Row rTitulo = sheet.createRow(r++);
        rTitulo.setHeightInPoints(26);
        Cell cTit = rTitulo.createCell(0);
        cTit.setCellValue("PLANTILLA UNIFICADA DE DÉBITOS — INSTRUCCIONES Y CÓDIGOS OFICIALES");
        cTit.setCellStyle(tituloStyle);
        sheet.addMergedRegion(new CellRangeAddress(0, 0, 0, 3));

        Row rNombre = sheet.createRow(r++);
        rNombre.setHeightInPoints(24);
        Cell cNomLbl = rNombre.createCell(0);
        cNomLbl.setCellValue("Nombre del archivo");
        cNomLbl.setCellStyle(bodyStyle);
        Cell cNomVal = rNombre.createCell(1);
        cNomVal.setCellValue("Patrón esperado: <código de cobertura> <punto de venta>-<número>.xlsx (ej. 443 31-1937.xlsx). La factura se toma de la buscada en pantalla.");
        cNomVal.setCellStyle(bodyStyle);
        sheet.addMergedRegion(new CellRangeAddress(r - 1, r - 1, 1, 3));

        r++; // fila en blanco

        // Tabla de columnas
        Row rColHdr = sheet.createRow(r++);
        rColHdr.setHeightInPoints(22);
        String[] hdrCols = {"Columna", "Nombre", "Requisito", "Uso y formato"};
        for (int i = 0; i < hdrCols.length; i++) {
            Cell c = rColHdr.createCell(i);
            c.setCellValue(hdrCols[i]);
            c.setCellStyle(seccionStyle);
        }

        PlantillaUnificadaColumnas[] cols = PlantillaUnificadaColumnas.values();
        for (int i = 0; i < cols.length; i++) {
            PlantillaUnificadaColumnas col = cols[i];
            Row row = sheet.createRow(r++);
            row.setHeightInPoints(20);
            Cell c0 = row.createCell(0);
            c0.setCellValue(String.valueOf((char) ('A' + i)));
            c0.setCellStyle(badgeOpc);

            Cell c1 = row.createCell(1);
            c1.setCellValue(col.getTitulo());
            c1.setCellStyle(col.isObligatoria() ? subHeaderOblig : subHeaderOpc);

            Cell c2 = row.createCell(2);
            c2.setCellValue(col.isObligatoria() ? "Obligatoria" : "Opcional");
            c2.setCellStyle(col.isObligatoria() ? badgeOblig : badgeOpc);

            Cell c3 = row.createCell(3);
            c3.setCellValue(DESCRIPCIONES_COLUMNAS.getOrDefault(col, ""));
            c3.setCellStyle(bodyStyle);
        }

        r++; // fila en blanco

        // Catálogo oficial de motivos
        CatalogoMotivosResponseDTO catalogos = obtenerCatalogos();
        r = escribirTablaMotivos(sheet, r, "CÓDIGOS DE MOTIVO DE DÉBITO (Columna H)",
                catalogos.getDebito(), CatalogoMotivo.TIPO_DEBITO, seccionStyle, bodyStyle, badgeOblig);
        r++;
        escribirTablaMotivos(sheet, r, "CÓDIGOS DE MOTIVO DE REFACTURA (Columna L)",
                catalogos.getRefactura(), CatalogoMotivo.TIPO_REFACTURA, seccionStyle, bodyStyle, badgeOblig);
    }

    private int escribirTablaMotivos(Sheet sheet, int startRow, String titulo,
                                     List<CatalogoMotivoGrupoDTO> grupos, String tipoFallback,
                                     XSSFCellStyle seccionStyle, CellStyle bodyStyle, CellStyle codigoStyle) {
        int r = startRow;
        Row rTit = sheet.createRow(r++);
        rTit.setHeightInPoints(22);
        Cell cTit = rTit.createCell(0);
        cTit.setCellValue(titulo);
        cTit.setCellStyle(seccionStyle);
        sheet.addMergedRegion(new CellRangeAddress(r - 1, r - 1, 0, 3));

        Row rHdr = sheet.createRow(r++);
        rHdr.setHeightInPoints(20);
        String[] hdr = {"Código", "Categoría", "Descripción oficial", ""};
        for (int i = 0; i < 4; i++) {
            Cell c = rHdr.createCell(i);
            c.setCellValue(hdr[i]);
            c.setCellStyle(seccionStyle);
        }
        sheet.addMergedRegion(new CellRangeAddress(r - 1, r - 1, 2, 3));

        if (grupos != null && !grupos.isEmpty()) {
            for (CatalogoMotivoGrupoDTO g : grupos) {
                for (CatalogoMotivoDTO item : g.getItems()) {
                    Row row = sheet.createRow(r++);
                    Cell cCod = row.createCell(0);
                    cCod.setCellValue(item.getCodigo() != null ? item.getCodigo() : "");
                    cCod.setCellStyle(codigoStyle);

                    Cell cCat = row.createCell(1);
                    cCat.setCellValue(g.getCategoria() != null ? g.getCategoria() : "");
                    cCat.setCellStyle(bodyStyle);

                    Cell cDesc = row.createCell(2);
                    cDesc.setCellValue(item.getDescripcion() != null ? item.getDescripcion() : "");
                    cDesc.setCellStyle(bodyStyle);
                    row.createCell(3).setCellStyle(bodyStyle);
                    sheet.addMergedRegion(new CellRangeAddress(r - 1, r - 1, 2, 3));
                }
            }
        } else {
            Map<String, String> seed = CatalogoMotivoService.obtenerMapaSeedPorTipo(tipoFallback);
            for (Map.Entry<String, String> e : seed.entrySet()) {
                Row row = sheet.createRow(r++);
                Cell cCod = row.createCell(0);
                cCod.setCellValue(e.getKey());
                cCod.setCellStyle(codigoStyle);

                Cell cCat = row.createCell(1);
                cCat.setCellValue("-");
                cCat.setCellStyle(bodyStyle);

                Cell cDesc = row.createCell(2);
                cDesc.setCellValue(e.getValue());
                cDesc.setCellStyle(bodyStyle);
                row.createCell(3).setCellStyle(bodyStyle);
                sheet.addMergedRegion(new CellRangeAddress(r - 1, r - 1, 2, 3));
            }
        }
        return r;
    }

    private CatalogoMotivosResponseDTO obtenerCatalogos() {
        if (catalogoMotivoService != null) {
            try {
                CatalogoMotivosResponseDTO dto = catalogoMotivoService.obtenerCatalogosAgrupados();
                if (dto != null) return dto;
            } catch (Exception ignored) {}
        }
        return new CatalogoMotivosResponseDTO();
    }

    private static XSSFCellStyle crearEstiloHeader(XSSFWorkbook wb, byte[] rgb) {
        XSSFCellStyle st = wb.createCellStyle();
        st.setFillForegroundColor(new XSSFColor(rgb, null));
        st.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        st.setAlignment(HorizontalAlignment.CENTER);
        st.setVerticalAlignment(VerticalAlignment.CENTER);
        Font font = wb.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        st.setFont(font);
        aplicarBordeFino(st);
        return st;
    }

    private static void aplicarBordeFino(CellStyle st) {
        st.setBorderTop(BorderStyle.THIN);
        st.setBorderBottom(BorderStyle.THIN);
        st.setBorderLeft(BorderStyle.THIN);
        st.setBorderRight(BorderStyle.THIN);
    }
}
