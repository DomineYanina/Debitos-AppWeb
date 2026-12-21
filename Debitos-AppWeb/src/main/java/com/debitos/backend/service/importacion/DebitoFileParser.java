package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import java.io.InputStream;
import java.util.function.Supplier;

public interface DebitoFileParser {

    /**
     * Determina si este parser es capaz de procesar el archivo dado su nombre y los primeros bytes.
     */
    boolean soporta(String nombreArchivo, byte[] contenido);

    /**
     * Variante contextual que incluye el hint de cobertura (si se conoce de la UI o cabecera).
     */
    default boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint) {
        return soporta(nombreArchivo, contenido);
    }

    /**
     * Variante optimizada que recibe un proveedor memoizado del texto de la página 1 en PDFs
     * para evitar múltiples llamadas a {@code Loader.loadPDF(...)} al evaluar distintos parsers.
     */
    default boolean soporta(String nombreArchivo, byte[] contenido, String codigoCoberturaHint,
                            Supplier<String> pdfPage1TextProvider) {
        return soporta(nombreArchivo, contenido, codigoCoberturaHint);
    }

    /**
     * Prioridad de evaluación del parser en la fábrica (menor número = mayor prioridad).
     * Parsers especializados tienen prioridad 10..50, parsers configurables 100, genéricos 1000.
     */
    default int getPrioridad() {
        return 100;
    }

    /**
     * Parsea el flujo del archivo y extrae el documento con todos los débitos normalizados.
     */
    DebitoDocumentoExtraidoDTO parsear(String nombreArchivo, InputStream inputStream) throws Exception;
}
