package com.debitos.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public class ApiErrorResponse {
    private int status;
    private String message;
    private String path;
    private LocalDateTime timestamp;
    private List<String> errors;
    private List<String> columnasFaltantesObligatorias;
    private List<String> columnasFaltantesOpcionales;

    public ApiErrorResponse() {
        this.timestamp = LocalDateTime.now();
    }

    public ApiErrorResponse(int status, String message, String path) {
        this.status = status;
        this.message = message;
        this.path = path;
        this.timestamp = LocalDateTime.now();
    }

    public ApiErrorResponse(int status, String message, String path, List<String> errors) {
        this.status = status;
        this.message = message;
        this.path = path;
        this.timestamp = LocalDateTime.now();
        this.errors = errors;
    }

    public int getStatus() {
        return status;
    }

    public void setStatus(int status) {
        this.status = status;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getPath() {
        return path;
    }

    public void setPath(String path) {
        this.path = path;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public List<String> getErrors() {
        return errors;
    }

    public void setErrors(List<String> errors) {
        this.errors = errors;
    }

    public List<String> getColumnasFaltantesObligatorias() {
        return columnasFaltantesObligatorias;
    }

    public void setColumnasFaltantesObligatorias(List<String> columnasFaltantesObligatorias) {
        this.columnasFaltantesObligatorias = columnasFaltantesObligatorias;
    }

    public List<String> getColumnasFaltantesOpcionales() {
        return columnasFaltantesOpcionales;
    }

    public void setColumnasFaltantesOpcionales(List<String> columnasFaltantesOpcionales) {
        this.columnasFaltantesOpcionales = columnasFaltantesOpcionales;
    }
}
