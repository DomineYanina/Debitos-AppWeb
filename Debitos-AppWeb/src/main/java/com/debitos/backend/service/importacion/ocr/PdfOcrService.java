package com.debitos.backend.service.importacion.ocr;

import jakarta.annotation.PreDestroy;
import net.sourceforge.tess4j.ITessAPI;
import net.sourceforge.tess4j.TessAPI;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;

/**
 * Servicio centralizado de OCR basado en Tess4J / Tesseract para PDFs escaneados.
 * Extrae automáticamente los modelos lingüísticos embebidos (spa / eng) a un directorio temporal
 * compatible con ejecución local, tests Maven y fat-JAR de Spring Boot, y reutiliza un pool
 * acotado de instancias nativas ya inicializadas para evitar recargar los modelos en cada celda.
 */
@Service
public class PdfOcrService {

    private static final Logger log = LoggerFactory.getLogger(PdfOcrService.class);

    private static final List<String> SYSTEM_TESSDATA_CANDIDATES = List.of(
            "/usr/share/tesseract-ocr/5/tessdata",
            "/usr/share/tesseract-ocr/4.00/tessdata",
            "/usr/share/tessdata",
            "C:\\Program Files\\Tesseract-OCR\\tessdata"
    );

    private static final int MAX_POOLED_ENGINES_PER_LANG =
            Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors()));

    private final String configuredTessdataPath;
    private volatile Path resolvedTessdataDir;
    private volatile boolean hasSpaModel;
    private volatile boolean hasEngModel;
    private final ConcurrentHashMap<String, ConcurrentLinkedQueue<ReusableTesseract>> enginePools =
            new ConcurrentHashMap<>();

    public PdfOcrService() {
        this("");
    }

    public PdfOcrService(@Value("${app.ocr.tessdata-path:}") String configuredTessdataPath) {
        this.configuredTessdataPath = configuredTessdataPath != null ? configuredTessdataPath.trim() : "";
    }

    /**
     * Subclase de {@link Tesseract} que mantiene inicializado el handle nativo {@code TessBaseAPI}
     * entre llamadas consecutivas, evitando recargar los diccionarios entrenados en cada celda.
     */
    private static final class ReusableTesseract extends Tesseract {
        private final String datapath;
        private final String language;

        ReusableTesseract(String datapath, String language) {
            this.datapath = datapath;
            this.language = language;
            setDatapath(datapath);
            setLanguage(language);
            init();
            setVariables();
        }

        String recognize(BufferedImage image, int pageSegMode, String charWhitelist, int dpi) throws IOException {
            TessAPI api = getAPI();
            ITessAPI.TessBaseAPI handle = getHandle();
            setPageSegMode(pageSegMode);
            api.TessBaseAPISetPageSegMode(handle, pageSegMode);
            api.TessBaseAPISetVariable(handle, "user_defined_dpi", String.valueOf(dpi));
            api.TessBaseAPISetVariable(handle, "tessedit_char_whitelist",
                    charWhitelist != null ? charWhitelist : "");
            setImage(image);
            String text = getOCRText("", 1);
            api.TessBaseAPIClear(handle);
            return text != null ? text : "";
        }

        void destroyEngine() {
            try {
                dispose();
            } catch (Throwable ignored) {
            }
        }
    }

    /**
     * Excepción dedicada cuando el motor OCR nativo (libtesseract) o sus modelos no están disponibles.
     */
    public static class OcrUnavailableException extends RuntimeException {
        public OcrUnavailableException(String message, Throwable cause) {
            super(message, cause);
        }

        public OcrUnavailableException(String message) {
            super(message);
        }
    }

    /**
     * Ejecuta OCR sobre un bloque de texto (1 o más líneas, ej. celda de Beneficiario, Práctica o Motivo) en español.
     */
    public String ocrTextBlock(BufferedImage image) {
        return runOcr(image, preferSpanish(), ITessAPI.TessPageSegMode.PSM_SINGLE_BLOCK, null, 300);
    }

    /**
     * Ejecuta OCR sobre una única línea de texto en español.
     */
    public String ocrSingleLineText(BufferedImage image) {
        return runOcr(image, preferSpanish(), ITessAPI.TessPageSegMode.PSM_SINGLE_LINE, null, 300);
    }

    /**
     * Ejecuta OCR optimizado para importes numéricos (una línea, lista blanca de dígitos y separadores decimales).
     */
    public String ocrNumericLine(BufferedImage image) {
        return runOcr(image, preferEnglish(), ITessAPI.TessPageSegMode.PSM_SINGLE_LINE, "0123456789.,", 300);
    }

    /**
     * Ejecuta OCR de página completa (segmentación automática) como fallback para documentos sin grilla tabular.
     */
    public String ocrAutoPage(BufferedImage image) {
        return runOcr(image, preferSpanish(), ITessAPI.TessPageSegMode.PSM_AUTO, null, 300);
    }

    @PreDestroy
    public void shutdownPools() {
        for (ConcurrentLinkedQueue<ReusableTesseract> queue : enginePools.values()) {
            ReusableTesseract engine;
            while ((engine = queue.poll()) != null) {
                engine.destroyEngine();
            }
        }
        enginePools.clear();
    }

    private String runOcr(BufferedImage image, String language, int pageSegMode, String charWhitelist, int dpi) {
        if (image == null) {
            return "";
        }
        Path tessDir = ensureTessdataDirectory();
        String datapath = tessDir.toAbsolutePath().toString();
        String poolKey = datapath + "|" + language;
        ConcurrentLinkedQueue<ReusableTesseract> pool =
                enginePools.computeIfAbsent(poolKey, k -> new ConcurrentLinkedQueue<>());

        ReusableTesseract engine = null;
        boolean healthy = false;
        try {
            engine = pool.poll();
            if (engine == null) {
                engine = new ReusableTesseract(datapath, language);
            }
            String result = engine.recognize(image, pageSegMode, charWhitelist, dpi);
            healthy = true;
            return result;
        } catch (UnsatisfiedLinkError | NoClassDefFoundError err) {
            throw new OcrUnavailableException(
                    "La librería nativa de Tesseract OCR no está disponible en este servidor (" + err.getMessage() + ").",
                    err
            );
        } catch (Exception ex) {
            log.warn("[PdfOcrService] Error ejecutando OCR sobre región de imagen ({}x{}): {}",
                    image.getWidth(), image.getHeight(), ex.getMessage());
            return "";
        } catch (Error err) {
            // Protección ante errores nativos JNA/Leptonica
            throw new OcrUnavailableException(
                    "Error nativo del motor OCR Tesseract (" + err.getClass().getSimpleName() + ": " + err.getMessage() + ").",
                    err
            );
        } finally {
            if (engine != null) {
                if (healthy && pool.size() < MAX_POOLED_ENGINES_PER_LANG) {
                    pool.offer(engine);
                } else {
                    engine.destroyEngine();
                }
            }
        }
    }

    private String preferSpanish() {
        ensureTessdataDirectory();
        if (hasSpaModel) return "spa";
        if (hasEngModel) return "eng";
        throw new OcrUnavailableException("No se encontraron modelos entrenados (spa/eng) de Tesseract OCR.");
    }

    private String preferEnglish() {
        ensureTessdataDirectory();
        if (hasEngModel) return "eng";
        if (hasSpaModel) return "spa";
        throw new OcrUnavailableException("No se encontraron modelos entrenados (eng/spa) de Tesseract OCR.");
    }

    private Path ensureTessdataDirectory() {
        Path existing = this.resolvedTessdataDir;
        if (existing != null && Files.isDirectory(existing) && (hasSpaModel || hasEngModel)) {
            return existing;
        }
        synchronized (this) {
            if (this.resolvedTessdataDir != null && Files.isDirectory(this.resolvedTessdataDir) && (hasSpaModel || hasEngModel)) {
                return this.resolvedTessdataDir;
            }

            // 1. Si hay una ruta configurada explícitamente con modelos, usarla directamente si ya tiene ambos
            if (!configuredTessdataPath.isBlank()) {
                Path configured = Path.of(configuredTessdataPath);
                if (Files.isDirectory(configured)) {
                    boolean cfgSpa = Files.isRegularFile(configured.resolve("spa.traineddata"));
                    boolean cfgEng = Files.isRegularFile(configured.resolve("eng.traineddata"));
                    if (cfgSpa && cfgEng) {
                        this.hasSpaModel = true;
                        this.hasEngModel = true;
                        this.resolvedTessdataDir = configured;
                        log.info("[PdfOcrService] Usando tessdata configurado en {}", configured);
                        return configured;
                    }
                }
            }

            // 2. Preparar directorio cacheado en java.io.tmpdir combinando recursos embebidos + fallback del sistema
            try {
                Path cacheDir = Path.of(System.getProperty("java.io.tmpdir"), "debitos-app-tessdata");
                Files.createDirectories(cacheDir);

                boolean spaReady = ensureModelFile(cacheDir, "spa.traineddata");
                boolean engReady = ensureModelFile(cacheDir, "eng.traineddata");

                if (!spaReady && !engReady) {
                    throw new OcrUnavailableException(
                            "No se pudieron localizar los modelos de Tesseract (spa.traineddata / eng.traineddata) ni en classpath ni en el sistema."
                    );
                }

                this.hasSpaModel = spaReady;
                this.hasEngModel = engReady;
                this.resolvedTessdataDir = cacheDir;
                log.info("[PdfOcrService] Directorio tessdata inicializado en {} (spa={}, eng={})", cacheDir, spaReady, engReady);
                return cacheDir;
            } catch (IOException ex) {
                throw new OcrUnavailableException("No se pudo preparar el directorio temporal de modelos OCR: " + ex.getMessage(), ex);
            }
        }
    }

    private boolean ensureModelFile(Path targetDir, String fileName) throws IOException {
        Path dest = targetDir.resolve(fileName);
        if (Files.isRegularFile(dest) && Files.size(dest) > 100_000L) {
            return true;
        }

        // a) Intentar extraer desde el classpath (funciona tanto en IDE/tests como dentro del fat-JAR de Spring Boot)
        String resourcePath = "tessdata/" + fileName;
        ClassLoader cl = Thread.currentThread().getContextClassLoader();
        if (cl == null) {
            cl = PdfOcrService.class.getClassLoader();
        }
        try (InputStream is = cl.getResourceAsStream(resourcePath)) {
            if (is != null) {
                Path tmp = Files.createTempFile(targetDir, fileName, ".part");
                try {
                    Files.copy(is, tmp, StandardCopyOption.REPLACE_EXISTING);
                    Files.move(tmp, dest, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
                } catch (IOException moveEx) {
                    Files.move(tmp, dest, StandardCopyOption.REPLACE_EXISTING);
                }
                return Files.isRegularFile(dest) && Files.size(dest) > 100_000L;
            }
        }

        // b) Intentar copiar desde ruta configurada
        if (!configuredTessdataPath.isBlank()) {
            Path src = Path.of(configuredTessdataPath, fileName);
            if (Files.isRegularFile(src) && Files.size(src) > 100_000L) {
                Files.copy(src, dest, StandardCopyOption.REPLACE_EXISTING);
                return true;
            }
        }

        // c) Intentar copiar desde instalaciones del sistema (Linux / Windows)
        for (String candidateDir : SYSTEM_TESSDATA_CANDIDATES) {
            Path src = Path.of(candidateDir, fileName);
            if (Files.isRegularFile(src) && Files.size(src) > 100_000L) {
                Files.copy(src, dest, StandardCopyOption.REPLACE_EXISTING);
                return true;
            }
        }

        return false;
    }
}
