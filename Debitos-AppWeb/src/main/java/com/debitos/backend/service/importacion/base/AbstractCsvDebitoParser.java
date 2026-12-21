package com.debitos.backend.service.importacion.base;

import java.io.*;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Clase base para la lectura robusta y de alto rendimiento de archivos CSV de débitos.
 * Soporta celdas con comillas, múltiples delimitadores y fallback de encodings (UTF-8, ISO-8859-1, Windows-1252).
 */
public abstract class AbstractCsvDebitoParser extends AbstractDebitoParser {

    protected static final Charset[] SUPPORTED_CHARSETS = {
            StandardCharsets.UTF_8,
            StandardCharsets.ISO_8859_1,
            Charset.forName("Windows-1252")
    };

    /**
     * Abre un BufferedReader intentando detectar la codificación correcta sin romper en caracteres especiales.
     */
    protected BufferedReader createBufferedReader(byte[] bytes) {
        // Analizar primeros bytes para detectar UTF-8 válido o fallback a Latin-1
        Charset detectedCharset = detectCharset(bytes);
        return new BufferedReader(new InputStreamReader(new ByteArrayInputStream(bytes), detectedCharset));
    }

    protected Charset detectCharset(byte[] bytes) {
        // Verificar si contiene secuencias UTF-8 válidas sin errores
        try {
            StandardCharsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(bytes));
            return StandardCharsets.UTF_8;
        } catch (Exception ex) {
            return StandardCharsets.ISO_8859_1;
        }
    }

    /**
     * Detecta el delimitador predominante en la cabecera (coma, punto y coma, tabulación o pipe).
     */
    protected char detectDelimiter(String headerLine) {
        if (headerLine == null) return ',';
        int commas = countOccurrences(headerLine, ',');
        int semicolons = countOccurrences(headerLine, ';');
        int tabs = countOccurrences(headerLine, '\t');
        int pipes = countOccurrences(headerLine, '|');

        if (semicolons > commas && semicolons >= tabs && semicolons >= pipes) return ';';
        if (tabs > commas && tabs >= semicolons && tabs >= pipes) return '\t';
        if (pipes > commas && pipes >= semicolons && pipes >= tabs) return '|';
        return ',';
    }

    private int countOccurrences(String line, char c) {
        int count = 0;
        for (int i = 0; i < line.length(); i++) {
            if (line.charAt(i) == c) count++;
        }
        return count;
    }

    /**
     * Parsea una línea de CSV respetando comillas que contienen delimitadores y saltos.
     */
    protected List<String> parseCsvLine(String line, char delimiter) {
        List<String> tokens = new ArrayList<>();
        if (line == null) return tokens;

        StringBuilder sb = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '\"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '\"') {
                    // Escaped quote ("")
                    sb.append('\"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (c == delimiter && !inQuotes) {
                tokens.add(sb.toString().trim());
                sb.setLength(0);
            } else {
                sb.append(c);
            }
        }
        tokens.add(sb.toString().trim());
        return tokens;
    }

    /**
     * Mapea los nombres de las columnas a sus índices posicionales en minúsculas sin acentos ni espacios.
     */
    protected Map<String, Integer> createHeaderMap(List<String> headers) {
        Map<String, Integer> map = new HashMap<>();
        for (int i = 0; i < headers.size(); i++) {
            String h = headers.get(i);
            if (h != null && !h.isBlank()) {
                String clean = normalizeHeaderKey(h);
                map.put(clean, i);
            }
        }
        return map;
    }

    protected String normalizeHeaderKey(String header) {
        if (header == null) return "";
        return header.toLowerCase()
                .replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u")
                .replace("ñ", "n")
                .replaceAll("[^a-z0-9]", "");
    }

    protected String getColumnValue(List<String> row, Map<String, Integer> headerMap, String... possibleNames) {
        for (String name : possibleNames) {
            String clean = normalizeHeaderKey(name);
            Integer idx = headerMap.get(clean);
            if (idx != null && idx < row.size()) {
                String val = row.get(idx);
                if (val != null && !val.isBlank()) {
                    return val.trim();
                }
            }
        }
        return null;
    }
}
