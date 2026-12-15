package com.odontologia.web;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Corpos das requisições com validação. */
public final class Requests {
    private Requests() {}

    public record PrimeiroAcesso(@NotBlank @Size(max = 120) String nome,
                                 @NotBlank @Email @Size(max = 160) String email,
                                 @NotBlank @Size(min = 8, max = 100) String senha,
                                 String cro, String clinica) {}

    public record Login(@NotBlank String email, @NotBlank String senha) {}

    public record Clinica(@NotBlank @Size(max = 120) String nome, String cro, String clinica) {}

    public record Confirmacao(JsonNode paciente) {}
}
