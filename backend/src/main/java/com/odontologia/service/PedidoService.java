package com.odontologia.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.odontologia.domain.Pedido;
import com.odontologia.notificacao.NotificacaoService;
import com.odontologia.repository.PedidoRepository;
import com.odontologia.web.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/** Pedidos de agendamento: criados pelo paciente, respondidos pelo dentista. */
@Service
public class PedidoService {
    public static final Set<String> SINTOMAS = Set.of("frio", "doce", "buraco", "caiu", "mastigar", "quente",
            "lateja", "noite", "quebrou", "mole", "sangra", "inchaco", "febre", "outros");
    private static final Set<String> ABERTOS = Set.of("pendente", "remarcar");
    private static final DateTimeFormatter CARIMBO = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final String LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final PedidoRepository pedidos;
    private final ReservaService reservas;
    private final PacienteService pacientes;
    private final AgendaService agenda;
    private final NotificacaoService notificacao;
    private final ObjectMapper json;

    public PedidoService(PedidoRepository pedidos, ReservaService reservas, PacienteService pacientes,
                         AgendaService agenda, NotificacaoService notificacao, ObjectMapper json) {
        this.pedidos = pedidos;
        this.reservas = reservas;
        this.pacientes = pacientes;
        this.agenda = agenda;
        this.notificacao = notificacao;
        this.json = json;
    }

    // ---------- paciente (público) ----------

    @Transactional
    public ObjectNode criar(JsonNode corpo) {
        Pedido p = new Pedido(UUID.randomUUID().toString(), novoCodigo());
        aplicar(p, corpo);
        p.setStatus("pendente");
        p.setCriadoEm(Instant.now());
        p.setAtualizadoEm(p.getCriadoEm());
        pedidos.save(p);
        reservas.reservar(p.getData(), p.getHora(), dono(p));
        return paraJson(p);
    }

    @Transactional(readOnly = true)
    public ObjectNode buscarPorCodigo(String codigo) {
        return paraJson(porCodigo(codigo));
    }

    @Transactional
    public ObjectNode atualizarPeloPaciente(String codigo, JsonNode corpo) {
        Pedido p = porCodigo(codigo);
        if (!ABERTOS.contains(p.getStatus())) {
            throw ApiException.conflito("Este pedido já foi respondido pela clínica. Faça um novo pedido.");
        }
        aplicar(p, corpo);
        p.setStatus("pendente");
        p.setResposta("");
        p.setAtualizadoEm(Instant.now());
        reservas.reservar(p.getData(), p.getHora(), dono(p));
        return paraJson(pedidos.save(p));
    }

    @Transactional
    public void cancelarPeloPaciente(String codigo) {
        Pedido p = porCodigo(codigo);
        if ("confirmado".equals(p.getStatus())) {
            throw ApiException.conflito("A consulta já foi confirmada. Para desmarcar, fale com a clínica.");
        }
        reservas.liberar(dono(p));
        pedidos.delete(p);
    }

    // ---------- dentista ----------

    @Transactional(readOnly = true)
    public List<ObjectNode> listar() {
        return pedidos.findAllByOrderByCriadoEmAsc().stream().map(this::paraJson).toList();
    }

    /** Sugerir outro horário ("remarcar") ou recusar ("recusado"). */
    @Transactional
    public ObjectNode responder(String id, JsonNode corpo) {
        Pedido p = porId(id);
        String status = corpo.path("st").asText("");
        String resposta = PacienteService.corta(corpo.path("resp").asText(""), 500);
        switch (status) {
            case "remarcar" -> {
                LocalDate data = AgendaService.data(corpo.path("d").asText(null));
                LocalTime hora = AgendaService.hora(corpo.path("h").asText(null));
                if (data == null || hora == null) throw ApiException.invalido("Informe a nova data e o horário");
                if (data.atTime(hora).isBefore(agenda.agora())) throw ApiException.invalido("Esse horário já passou");
                reservas.reservar(data, hora, dono(p));
                p.setData(data);
                p.setHora(hora);
            }
            case "recusado" -> reservas.liberar(dono(p));
            default -> throw ApiException.invalido("Resposta inválida");
        }
        p.setStatus(status);
        p.setResposta(resposta);
        p.setAtualizadoEm(Instant.now());
        pedidos.save(p);
        notificacao.avisarPedido(p);
        return paraJson(p);
    }

    /**
     * Confirma o pedido: libera a reserva do pedido e salva a ficha (que traz a consulta nova
     * no mesmo horário). Tudo numa transação: se o horário estiver ocupado, nada muda.
     */
    @Transactional
    public ObjectNode confirmar(String id, JsonNode corpo) {
        Pedido p = porId(id);
        if ("confirmado".equals(p.getStatus())) throw ApiException.conflito("Pedido já confirmado");
        JsonNode ficha = corpo.path("paciente");
        String pacienteId = ficha.path("id").asText("");
        reservas.liberar(dono(p));
        ObjectNode salva = pacientes.salvar(pacienteId, ficha);
        p.setStatus("confirmado");
        p.setPacienteId(pacienteId);
        p.setAtualizadoEm(Instant.now());
        pedidos.save(p);
        notificacao.avisarPedido(p);
        ObjectNode resposta = json.createObjectNode();
        resposta.set("pedido", paraJson(p));
        resposta.set("paciente", salva);
        return resposta;
    }

    @Transactional
    public void excluir(String id) {
        Pedido p = porId(id);
        reservas.liberar(dono(p));
        pedidos.delete(p);
    }

    // ---------- auxiliares ----------

    private void aplicar(Pedido p, JsonNode c) {
        String nome = PacienteService.corta(c.path("nome").asText(""), 120);
        String tel = PacienteService.corta(c.path("tel").asText(""), 30);
        if (nome.isEmpty()) throw ApiException.invalido("Informe o nome");
        if (tel.replaceAll("\\D", "").length() < 10) throw ApiException.invalido("Informe o telefone com DDD");
        String idade = c.path("idade").asText("").trim();
        if (!idade.isEmpty() && !idade.matches("\\d{1,3}")) throw ApiException.invalido("Idade inválida");

        List<String> sint = new ArrayList<>();
        c.path("sint").forEach(s -> { if (SINTOMAS.contains(s.asText())) sint.add(s.asText()); });
        if (sint.isEmpty()) throw ApiException.invalido("Marque pelo menos um sintoma");

        List<String> dentes = new ArrayList<>();
        c.path("dentes").forEach(d -> {
            int n = d.asInt();
            int q = n / 10, k = n % 10;
            if (q >= 1 && q <= 4 && k >= 1 && k <= 8 && !dentes.contains(String.valueOf(n))) dentes.add(String.valueOf(n));
        });

        LocalDate data = AgendaService.data(c.path("d").asText(null));
        LocalTime hora = AgendaService.hora(c.path("h").asText(null));
        if (data == null || hora == null) throw ApiException.invalido("Escolha a data e o horário");
        agenda.validarHorarioPaciente(data, hora);

        p.setNome(nome);
        p.setTelefone(tel);
        p.setIdade(idade);
        p.setSintomas(String.join(",", sint));
        p.setOutro(sint.contains("outros") ? PacienteService.corta(c.path("outro").asText(""), 500) : "");
        p.setQueixa(PacienteService.corta(c.path("queixa").asText(""), 1000));
        p.setDentes(String.join(",", dentes));
        p.setAparelho(c.path("aparelho").asBoolean(false));
        p.setData(data);
        p.setHora(hora);
    }

    private ObjectNode paraJson(Pedido p) {
        ObjectNode o = json.createObjectNode();
        o.put("id", p.getId());
        o.put("codigo", p.getCodigo());
        o.put("nome", p.getNome());
        o.put("idade", nvl(p.getIdade()));
        o.put("tel", p.getTelefone());
        ArrayNode sint = o.putArray("sint");
        for (String s : nvl(p.getSintomas()).split(",")) if (!s.isBlank()) sint.add(s);
        o.put("outro", nvl(p.getOutro()));
        o.put("queixa", nvl(p.getQueixa()));
        ArrayNode dentes = o.putArray("dentes");
        for (String d : nvl(p.getDentes()).split(",")) if (!d.isBlank()) dentes.add(Integer.parseInt(d));
        o.put("aparelho", p.isAparelho());
        o.put("d", p.getData().toString());
        o.put("h", p.getHora().format(AgendaService.HORA));
        o.put("st", p.getStatus());
        o.put("resp", nvl(p.getResposta()));
        o.put("pid", nvl(p.getPacienteId()));
        o.put("criado", carimbo(p.getCriadoEm()));
        o.put("atual", carimbo(p.getAtualizadoEm()));
        return o;
    }

    private String carimbo(Instant i) {
        return i == null ? "" : CARIMBO.format(i.atZone(agenda.fuso()));
    }

    private Pedido porCodigo(String codigo) {
        return pedidos.findByCodigo(codigo == null ? "" : codigo.toUpperCase())
                .orElseThrow(() -> ApiException.naoEncontrado("Pedido não encontrado"));
    }

    private Pedido porId(String id) {
        return pedidos.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Pedido não encontrado"));
    }

    private static String dono(Pedido p) { return "P:" + p.getId(); }

    private static String nvl(String s) { return s == null ? "" : s; }

    private static String novoCodigo() {
        StringBuilder sb = new StringBuilder(10);
        for (int i = 0; i < 10; i++) sb.append(LETRAS.charAt(RANDOM.nextInt(LETRAS.length())));
        return sb.toString();
    }
}
