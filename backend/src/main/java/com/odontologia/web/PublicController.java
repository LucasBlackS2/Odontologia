package com.odontologia.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.odontologia.service.AgendaService;
import com.odontologia.service.AuthService;
import com.odontologia.service.PedidoService;
import com.odontologia.service.ReservaService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Rotas abertas, usadas pela tela de agendamento do paciente. */
@RestController
@RequestMapping("/api/public")
public class PublicController {
    private final AuthService auth;
    private final ReservaService reservas;
    private final PedidoService pedidos;
    private final AgendaService agenda;

    public PublicController(AuthService auth, ReservaService reservas, PedidoService pedidos, AgendaService agenda) {
        this.auth = auth;
        this.reservas = reservas;
        this.pedidos = pedidos;
        this.agenda = agenda;
    }

    @GetMapping("/clinica")
    public Map<String, String> clinica() {
        return auth.clinica();
    }

    /** Horários de atendimento e horários já ocupados (sem nomes de pacientes). */
    @GetMapping("/agenda")
    public Map<String, Object> agenda() {
        return Map.of(
                "horarios", agenda.horarios().stream().map(h -> h.format(AgendaService.HORA)).toList(),
                "ocupados", reservas.ocupados());
    }

    @PostMapping("/pedidos")
    @ResponseStatus(HttpStatus.CREATED)
    public ObjectNode criar(@RequestBody JsonNode corpo) {
        return pedidos.criar(corpo);
    }

    @GetMapping("/pedidos/{codigo}")
    public ObjectNode buscar(@PathVariable String codigo) {
        return pedidos.buscarPorCodigo(codigo);
    }

    /** Vários códigos de uma vez (os pedidos que o paciente fez neste aparelho). */
    @PostMapping("/pedidos/consulta")
    public List<ObjectNode> buscarVarios(@RequestBody List<String> codigos) {
        return codigos.stream().limit(20).map(c -> {
            try {
                return pedidos.buscarPorCodigo(c);
            } catch (ApiException e) {
                return null;
            }
        }).filter(o -> o != null).toList();
    }

    @PutMapping("/pedidos/{codigo}")
    public ObjectNode atualizar(@PathVariable String codigo, @RequestBody JsonNode corpo) {
        return pedidos.atualizarPeloPaciente(codigo, corpo);
    }

    @DeleteMapping("/pedidos/{codigo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelar(@PathVariable String codigo) {
        pedidos.cancelarPeloPaciente(codigo);
    }
}
