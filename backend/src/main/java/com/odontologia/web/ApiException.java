package com.odontologia.web;

import org.springframework.http.HttpStatus;

/** Erro com status HTTP e mensagem que pode ser mostrada na tela. */
public class ApiException extends RuntimeException {
    private final HttpStatus status;

    public ApiException(HttpStatus status, String mensagem) {
        super(mensagem);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }

    public static ApiException invalido(String m) { return new ApiException(HttpStatus.BAD_REQUEST, m); }
    public static ApiException naoEncontrado(String m) { return new ApiException(HttpStatus.NOT_FOUND, m); }
    public static ApiException conflito(String m) { return new ApiException(HttpStatus.CONFLICT, m); }
}
