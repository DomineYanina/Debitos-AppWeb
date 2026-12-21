package com.debitos.backend.service.importacion.base;

import org.apache.poi.ss.usermodel.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;

/**
 * Clase base para la lectura robusta de archivos de débito en Excel (.xlsx y .xls) mediante Apache POI.
 */
public abstract class AbstractExcelDebitoParser extends AbstractDebitoParser {

    protected String getCellString(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.STRING) {
            String s = cell.getStringCellValue().trim();
            return s.isEmpty() ? null : s;
        } else if (cell.getCellType() == CellType.NUMERIC) {
            if (DateUtil.isCellDateFormatted(cell)) {
                LocalDate ld = getCellDate(cell);
                return ld != null ? ld.format(DATE_FMT_ARG) : null;
            }
            double d = cell.getNumericCellValue();
            if (d == (long) d) return String.valueOf((long) d);
            return String.valueOf(d);
        } else if (cell.getCellType() == CellType.BOOLEAN) {
            return String.valueOf(cell.getBooleanCellValue());
        } else if (cell.getCellType() == CellType.FORMULA) {
            try {
                return cell.getStringCellValue().trim();
            } catch (Exception ex) {
                try {
                    double d = cell.getNumericCellValue();
                    if (d == (long) d) return String.valueOf((long) d);
                    return String.valueOf(d);
                } catch (Exception ignored) {}
            }
        }
        return null;
    }

    protected BigDecimal getCellBigDecimal(Cell cell) {
        if (cell == null) return BigDecimal.ZERO;
        if (cell.getCellType() == CellType.NUMERIC) {
            return BigDecimal.valueOf(cell.getNumericCellValue());
        } else if (cell.getCellType() == CellType.STRING) {
            return parseBigDecimal(cell.getStringCellValue());
        } else if (cell.getCellType() == CellType.FORMULA) {
            try {
                return BigDecimal.valueOf(cell.getNumericCellValue());
            } catch (Exception ex) {
                return parseBigDecimal(cell.getStringCellValue());
            }
        }
        return BigDecimal.ZERO;
    }

    protected LocalDate getCellDate(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.NUMERIC) {
            if (DateUtil.isCellDateFormatted(cell)) {
                try {
                    Date d = cell.getDateCellValue();
                    if (d != null) {
                        return d.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                    }
                } catch (Exception ignored) {}
            } else {
                long l = (long) cell.getNumericCellValue();
                String s = String.valueOf(l);
                if (s.length() == 8) {
                    try {
                        return LocalDate.parse(s, java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd"));
                    } catch (Exception ignored) {}
                }
            }
        } else if (cell.getCellType() == CellType.STRING) {
            return parseLocalDate(cell.getStringCellValue());
        }
        return null;
    }

    protected int findHeaderRow(Sheet sheet, List<String> requiredKeywords, int maxRowToScan) {
        int lastRow = Math.min(maxRowToScan, sheet.getLastRowNum());
        for (int r = 0; r <= lastRow; r++) {
            Row row = sheet.getRow(r);
            if (row == null) continue;
            int matches = 0;
            for (int c = 0; c < row.getLastCellNum(); c++) {
                String val = getCellString(row.getCell(c));
                if (val == null) continue;
                String up = val.toUpperCase();
                for (String kw : requiredKeywords) {
                    if (up.contains(kw.toUpperCase())) {
                        matches++;
                        break;
                    }
                }
            }
            if (matches >= Math.min(2, requiredKeywords.size())) {
                return r;
            }
        }
        return -1;
    }

    protected int findColumnIndex(Row row, String... keywords) {
        if (row == null) return -1;
        for (int c = 0; c < row.getLastCellNum(); c++) {
            String val = getCellString(row.getCell(c));
            if (val == null) continue;
            String up = val.toUpperCase();
            for (String kw : keywords) {
                if (up.contains(kw.toUpperCase())) {
                    return c;
                }
            }
        }
        return -1;
    }
}
