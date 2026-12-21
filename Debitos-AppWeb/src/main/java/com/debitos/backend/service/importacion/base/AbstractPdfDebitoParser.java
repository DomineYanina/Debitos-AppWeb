package com.debitos.backend.service.importacion.base;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/**
 * Clase base para parsers de PDF basados en Apache PDFBox.
 * Facilita la extracción posicional por coordenadas visuales para reconstruir tablas y celdas multilínea.
 */
public abstract class AbstractPdfDebitoParser extends AbstractDebitoParser {

    public static class PdfTextChunk {
        public final float x;
        public final float y;
        public final String text;

        public PdfTextChunk(float x, float y, String text) {
            this.x = x;
            this.y = y;
            this.text = text != null ? text.trim() : "";
        }
    }

    protected List<PdfTextChunk> extractPageChunks(PDDocument pdDoc, int pageNumber) throws IOException {
        List<PdfTextChunk> chunks = new ArrayList<>();
        PDFTextStripper stripper = new PDFTextStripper() {
            @Override
            protected void writeString(String text, List<TextPosition> textPositions) throws IOException {
                if (!textPositions.isEmpty()) {
                    TextPosition first = textPositions.get(0);
                    chunks.add(new PdfTextChunk(first.getXDirAdj(), first.getYDirAdj(), text));
                }
                super.writeString(text, textPositions);
            }
        };
        stripper.setSortByPosition(true);
        stripper.setStartPage(pageNumber);
        stripper.setEndPage(pageNumber);
        stripper.getText(pdDoc);
        return chunks;
    }

    protected String extractPageText(PDDocument pdDoc, int pageNumber) throws IOException {
        PDFTextStripper stripper = new PDFTextStripper();
        stripper.setSortByPosition(true);
        stripper.setStartPage(pageNumber);
        stripper.setEndPage(pageNumber);
        return stripper.getText(pdDoc);
    }
}
