package com.debitos.backend.service.importacion;

import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.io.File;
import java.io.FileInputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = "debitos.import.parsers-legacy-tabulares=true")
public class BatchDetallesDebitosTest {

    @Autowired
    private DebitoParserFactory parserFactory;

    private static final String DIR_PATH = "D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos";

    @Test
    void testProcesamientoArchivosRealesPorCobertura() throws Exception {
        File dir = new File(DIR_PATH);
        if (!dir.exists() || !dir.isDirectory()) {
            System.out.println("Directorio de pruebas reales no encontrado: " + DIR_PATH);
            return;
        }

        // Selección representativa de archivos reales para cada prepaga y formato
        String[] archivosMuestra = {
                "405 31-1937.xlsx",                                            // Sancor Excel
                "Nuevos\\405 30-4484.pdf",                                     // Sancor PDF
                "443 31-1937.csv",                                             // OSDE CSV
                "443 31-1937.pdf",                                             // OSDE PDF
                "461 31-1948.xlsx",                                            // Medicus Excel (multicelda)
                "461 32-1074.xlsx",                                            // Medicus Excel (punto y coma en celda 0)
                "461 30-2196.pdf",                                             // Medicus PDF (150 páginas CA372R)
                "461 32-1093.txt",                                             // Medicus Spool TXT
                "573 31-1965.pdf",                                             // Medifé PDF
                "679 31-1943.csv",                                             // Swiss Medical CSV
                "704 31-9541.pdf",                                             // Privamed PDF
                "750 30-2235.pdf",                                             // OMINT PDF
                "770 31-1945.xls",                                             // Galeno Excel
                "782 31-1947.xls",                                             // Hominis Excel
                "Nuevos\\782 31-1956.pdf",                                     // Hominis PDF (149 páginas)
                "810 30-5420.xlsx"                                             // Premedic Excel
        };

        int exitosos = 0;
        int totalVerificados = 0;
        List<String> resultados = new ArrayList<>();

        for (String nombre : archivosMuestra) {
            File f = new File(dir, nombre);
            if (!f.exists()) {
                // Si el nombre exacto difiere ligeramente, buscar por patrón de prefijo
                String prefix = nombre.substring(0, Math.min(8, nombre.lastIndexOf('.')));
                File[] matches = dir.listFiles((d, name) -> name.startsWith(prefix) && name.endsWith(nombre.substring(nombre.lastIndexOf('.'))));
                if (matches != null && matches.length > 0) {
                    f = matches[0];
                } else {
                    continue;
                }
            }

            totalVerificados++;
            byte[] bytes = Files.readAllBytes(f.toPath());
            DebitoFileParser parser = parserFactory.obtenerParser(f.getName(), bytes);
            assertNotNull(parser, "Debe resolverse un parser para " + f.getName());

            try (FileInputStream fis = new FileInputStream(f)) {
                DebitoDocumentoExtraidoDTO doc = parser.parsear(f.getName(), fis);
                assertNotNull(doc, "El documento extraído no debe ser nulo para " + f.getName());
                assertNotNull(doc.getFacturaNumeroDetectado(), "Debe detectarse número de factura en " + f.getName());

                String resStr = String.format("[%s] Parser: %-25s | Factura: %s %04d-%08d | Items: %-5d | Total: $%s",
                        f.getName(),
                        parser.getClass().getSimpleName(),
                        doc.getFacturaLetraDetectada() != null ? doc.getFacturaLetraDetectada() : "A",
                        doc.getFacturaPtoVtaDetectado() != null ? doc.getFacturaPtoVtaDetectado() : 0,
                        doc.getFacturaNumeroDetectado(),
                        doc.getItems().size(),
                        doc.getTotalDebitadoArchivo() != null ? doc.getTotalDebitadoArchivo().toPlainString() : "0.00"
                );
                resultados.add(resStr);
                System.out.println(resStr);
                exitosos++;
            }
        }

        System.out.println("==========================================================================");
        System.out.println("RESUMEN DE PRUEBAS INTEGRALES CON ARCHIVOS REALES:");
        System.out.println("Archivos verificados exitosamente: " + exitosos + " / " + totalVerificados);
        System.out.println("==========================================================================");

        assertTrue(exitosos >= 10, "Deben haberse procesado exitosamente al menos 10 formatos representativos");
    }
}
