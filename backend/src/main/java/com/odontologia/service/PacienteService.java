package com.odontologia.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.odontologia.domain.Consulta;
import com.odontologia.domain.Paciente;
import com.odontologia.repository.ConsultaRepository;
import com.odontologia.repository.PacienteRepository;
import com.odontologia.web.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class PacienteService {
    public static final Pattern ID = Pattern.compile("[A-Za-z0-9_-]{1,40}");

    private final PacienteRepository pacientes;
    private final ConsultaRepository consultas;
    private final ReservaService reservas;
    private final ObjectMapper json;

    public PacienteService(PacienteRepository pacientes, ConsultaRepository consultas,
                           ReservaService reservas, ObjectMapper json) {
        this.pacientes = pacientes;
        this.consultas = consultas;
        this.reservas = reservas;
        this.json = json;
    }

    @Transactional(readOnly = true)
    public List<JsonNode> listar() {
        return pacientes.findAllByOrderByNomeAsc().stream().map(this::ler).toList();
    }

    /**
     * Salva a ficha inteira (formato da tela) e sincroniza os retornos ("ap") com a tabela
     * de consultas. Se algum retorno cair num horário ocupado, nada é salvo (409).
     */
    @Transactional
    public ObjectNode salvar(String id, JsonNode corpo) {
        if (id == null || !ID.matcher(id).matches()) throw ApiException.invalido("Id de paciente inválido");
        if (corpo == null || !corpo.isObject()) throw ApiException.invalido("Ficha inválida");
        ObjectNode ficha = ((ObjectNode) corpo).deepCopy();
        ficha.put("id", id);
        String nome = ficha.path("nome").asText("").trim();
        if (nome.isEmpty()) throw ApiException.invalido("O nome do paciente é obrigatório");
        if (nome.length() > 120) throw ApiException.invalido("Nome muito longo");

        Paciente p = pacientes.findById(id).orElseGet(() -> new Paciente(id));
        p.setNome(nome);
        p.setTelefone(corta(ficha.path("tel").asText(""), 30));
        try {
            p.setDados(json.writeValueAsString(ficha));
        } catch (JsonProcessingException e) {
            throw ApiException.invalido("Ficha inválida");
        }
        p.setAtualizadoEm(Instant.now());
        pacientes.save(p);
        sincronizarConsultas(id, ficha.path("ap"));
        return ficha;
    }

    @Transactional
    public void excluir(String id) {
        for (Consulta c : consultas.findByPacienteId(id)) {
            reservas.liberar("C:" + c.getId());
            consultas.delete(c);
        }
        pacientes.deleteById(id);
    }

    private void sincronizarConsultas(String pacienteId, JsonNode lista) {
        Map<String, Consulta> antigas = new LinkedHashMap<>();
        consultas.findByPacienteId(pacienteId).forEach(c -> antigas.put(c.getId(), c));

        if (lista.isArray()) {
            for (JsonNode a : lista) {
                String id = a.path("id").asText("");
                LocalDate data = AgendaService.data(a.path("d").asText(null));
                LocalTime hora = AgendaService.hora(a.path("h").asText(null));
                if (!ID.matcher(id).matches() || data == null || hora == null) continue;

                Consulta c = antigas.remove(id);
                if (c == null) {
                    c = consultas.findById(id).orElse(null);
                    if (c != null && !c.getPacienteId().equals(pacienteId)) {
                        throw ApiException.conflito("Consulta pertence a outro paciente");
                    }
                    if (c == null) c = new Consulta(id, pacienteId);
                }
                boolean mudouHorario = !data.equals(c.getData()) || !hora.equals(c.getHora());
                c.setData(data);
                c.setHora(hora);
                c.setDente(corta(a.path("n").asText(""), 4));
                c.setComentario(corta(a.path("c").asText(""), 1000));
                c.setConcluida(a.path("done").asBoolean(false));
                if (mudouHorario) c.setLembreteEnviado(false);
                consultas.save(c);

                if (c.isConcluida()) reservas.liberar("C:" + id);
                else reservas.reservar(data, hora, "C:" + id);
            }
        }
        // Retornos que sumiram da ficha foram apagados na tela.
        for (Consulta c : antigas.values()) {
            reservas.liberar("C:" + c.getId());
            consultas.delete(c);
        }
    }

    private JsonNode ler(Paciente p) {
        try {
            return json.readTree(p.getDados());
        } catch (JsonProcessingException e) {
            ObjectNode o = json.createObjectNode();
            o.put("id", p.getId());
            o.put("nome", p.getNome());
            return o;
        }
    }

    static String corta(String s, int max) {
        if (s == null) return "";
        s = s.trim();
        return s.length() > max ? s.substring(0, max) : s;
    }
}
