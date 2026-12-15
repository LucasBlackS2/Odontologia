package com.odontologia.service;

import com.odontologia.domain.Dentista;
import com.odontologia.repository.DentistaRepository;
import com.odontologia.web.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Conta do dentista: primeiro acesso, login com e-mail e senha e dados da clínica. */
@Service
public class AuthService {
    private static final int MAX_TENTATIVAS = 5;
    private static final Duration BLOQUEIO = Duration.ofMinutes(1);

    private final DentistaRepository dentistas;
    private final PasswordEncoder senhas;
    private final JwtEncoder jwt;
    private final long horas;
    private final Map<String, int[]> falhas = new ConcurrentHashMap<>();
    private final Map<String, Instant> bloqueados = new ConcurrentHashMap<>();

    public AuthService(DentistaRepository dentistas, PasswordEncoder senhas, JwtEncoder jwt,
                       @Value("${app.jwt.horas}") long horas) {
        this.dentistas = dentistas;
        this.senhas = senhas;
        this.jwt = jwt;
        this.horas = horas;
    }

    public boolean configurado() {
        return dentistas.count() > 0;
    }

    /** Cria a conta do dentista. Só funciona uma vez: o sistema é de um único dentista. */
    @Transactional
    public Map<String, String> primeiroAcesso(String nome, String email, String senha, String cro, String clinica) {
        if (configurado()) throw ApiException.conflito("O sistema já tem um dentista cadastrado. Faça login.");
        validarSenha(senha);
        Dentista d = new Dentista();
        d.setNome(nome.trim());
        d.setEmail(email.trim().toLowerCase());
        d.setSenhaHash(senhas.encode(senha));
        d.setCro(PacienteService.corta(cro, 40));
        d.setClinica(PacienteService.corta(clinica, 200));
        dentistas.save(d);
        return resposta(d);
    }

    public Map<String, String> login(String email, String senha) {
        String chave = email.trim().toLowerCase();
        Instant ate = bloqueados.get(chave);
        if (ate != null && Instant.now().isBefore(ate)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Aguarde um minuto.");
        }
        var d = dentistas.findByEmailIgnoreCase(chave)
                .filter(x -> senhas.matches(senha, x.getSenhaHash()));
        if (d.isEmpty()) {
            int n = falhas.computeIfAbsent(chave, k -> new int[1])[0] += 1;
            if (n >= MAX_TENTATIVAS) {
                bloqueados.put(chave, Instant.now().plus(BLOQUEIO));
                falhas.remove(chave);
            }
            throw new ApiException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos");
        }
        falhas.remove(chave);
        bloqueados.remove(chave);
        return resposta(d.get());
    }

    public Map<String, String> clinica() {
        return dentistas.findFirstByOrderByIdAsc()
                .map(d -> Map.of("nome", d.getNome(), "cro", nvl(d.getCro()), "clinica", nvl(d.getClinica())))
                .orElse(Map.of());
    }

    @Transactional
    public Map<String, String> salvarClinica(String nome, String cro, String clinica) {
        Dentista d = dentistas.findFirstByOrderByIdAsc().orElseThrow(() -> ApiException.naoEncontrado("Sem dentista"));
        d.setNome(PacienteService.corta(nome, 120));
        d.setCro(PacienteService.corta(cro, 40));
        d.setClinica(PacienteService.corta(clinica, 200));
        dentistas.save(d);
        return clinica();
    }

    private Map<String, String> resposta(Dentista d) {
        Instant agora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("odontologia")
                .subject(String.valueOf(d.getId()))
                .claim("nome", d.getNome())
                .issuedAt(agora)
                .expiresAt(agora.plus(Duration.ofHours(horas)))
                .build();
        String token = jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return Map.of("token", token, "nome", d.getNome());
    }

    private static void validarSenha(String senha) {
        if (senha == null || senha.length() < 8) throw ApiException.invalido("A senha precisa ter pelo menos 8 caracteres");
    }

    private static String nvl(String s) { return s == null ? "" : s; }
}
