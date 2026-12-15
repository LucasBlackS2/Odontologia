package com.odontologia.web;

import com.odontologia.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) { this.auth = auth; }

    @GetMapping("/status")
    public Map<String, Boolean> status() {
        return Map.of("configurado", auth.configurado());
    }

    @PostMapping("/primeiro-acesso")
    public Map<String, String> primeiroAcesso(@Valid @RequestBody Requests.PrimeiroAcesso r) {
        return auth.primeiroAcesso(r.nome(), r.email(), r.senha(), r.cro(), r.clinica());
    }

    @PostMapping("/login")
    public Map<String, String> login(@Valid @RequestBody Requests.Login r) {
        return auth.login(r.email(), r.senha());
    }
}
