package com.odontologia.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.odontologia.service.AuthService;
import com.odontologia.service.LembreteService;
import com.odontologia.service.PacienteService;
import com.odontologia.service.PedidoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Rotas da área do dentista (exigem token). */
@RestController
@RequestMapping("/api")
public class DentistaController {
    private final AuthService auth;
    private final PacienteService pacientes;
    private final PedidoService pedidos;
    private final LembreteService lembretes;

    public DentistaController(AuthService auth, PacienteService pacientes, PedidoService pedidos, LembreteService lembretes) {
        this.auth = auth;
        this.pacientes = pacientes;
        this.pedidos = pedidos;
        this.lembretes = lembretes;
    }

    @GetMapping("/clinica")
    public Map<String, String> clinica() {
        return auth.clinica();
    }

    @PutMapping("/clinica")
    public Map<String, String> salvarClinica(@Valid @RequestBody Requests.Clinica r) {
        return auth.salvarClinica(r.nome(), r.cro(), r.clinica());
    }

    @GetMapping("/pacientes")
    public List<JsonNode> pacientes() {
        return pacientes.listar();
    }

    @PutMapping("/pacientes/{id}")
    public ObjectNode salvarPaciente(@PathVariable String id, @RequestBody JsonNode ficha) {
        return pacientes.salvar(id, ficha);
    }

    @DeleteMapping("/pacientes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirPaciente(@PathVariable String id) {
        pacientes.excluir(id);
    }

    @GetMapping("/pedidos")
    public List<ObjectNode> pedidos() {
        return pedidos.listar();
    }

    @PutMapping("/pedidos/{id}")
    public ObjectNode responder(@PathVariable String id, @RequestBody JsonNode corpo) {
        return pedidos.responder(id, corpo);
    }

    @PostMapping("/pedidos/{id}/confirmar")
    public ObjectNode confirmar(@PathVariable String id, @RequestBody Requests.Confirmacao r) {
        if (r.paciente() == null) throw ApiException.invalido("Envie a ficha do paciente");
        return pedidos.confirmar(id, r.paciente());
    }

    @DeleteMapping("/pedidos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirPedido(@PathVariable String id) {
        pedidos.excluir(id);
    }

    /** Para testar: manda agora os lembretes das consultas de amanhã. */
    @PostMapping("/lembretes/enviar-agora")
    public Map<String, Integer> enviarLembretes() {
        return Map.of("enviados", lembretes.enviarLembretesDeAmanha());
    }
}
