package com.odontologia.notificacao;

import com.odontologia.domain.Consulta;
import com.odontologia.domain.Pedido;
import com.odontologia.service.AgendaService;
import com.odontologia.service.AuthService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Avisos ao paciente. Com a WhatsApp Cloud API configurada, envia de verdade;
 * sem configuração, só escreve a mensagem no log (útil para testar).
 * Uma falha no envio nunca desfaz o agendamento.
 */
@Service
public class NotificacaoService {
    private static final Logger log = LoggerFactory.getLogger(NotificacaoService.class);

    private final WhatsAppCloudClient whatsapp;
    private final AuthService auth;
    private final String modeloLembrete;
    private final String modeloAviso;

    public NotificacaoService(WhatsAppCloudClient whatsapp, AuthService auth,
                              @Value("${app.whatsapp.template-lembrete}") String modeloLembrete,
                              @Value("${app.whatsapp.template-aviso}") String modeloAviso) {
        this.whatsapp = whatsapp;
        this.auth = auth;
        this.modeloLembrete = modeloLembrete;
        this.modeloAviso = modeloAviso;
    }

    /** Modelo "lembrete_consulta": Olá, {{1}}! Lembrete da sua consulta com {{2}} em {{3}} às {{4}}. */
    public boolean lembrete(Consulta c, String nome, String telefone) {
        List<String> p = List.of(primeiroNome(nome), dentista(), data(c.getData()), hora(c.getHora()));
        String texto = "Olá, " + p.get(0) + "! Lembrete da sua consulta com " + p.get(1) + " em " + p.get(2)
                + " às " + p.get(3) + ". Se precisar remarcar, responda esta mensagem.";
        return enviar(telefone, modeloLembrete, p, texto);
    }

    /** Modelo "aviso_agendamento": Olá, {{1}}! Seu pedido de consulta: {{2}}, em {{3}} às {{4}}. {{5}} */
    public boolean avisarPedido(Pedido pedido) {
        String situacao = switch (pedido.getStatus()) {
            case "confirmado" -> "confirmado";
            case "remarcar" -> "a clínica sugeriu um novo horário";
            case "recusado" -> "não foi possível atender";
            default -> "recebido";
        };
        String resposta = pedido.getResposta() == null || pedido.getResposta().isBlank() ? "-" : pedido.getResposta();
        List<String> p = List.of(primeiroNome(pedido.getNome()), situacao, data(pedido.getData()), hora(pedido.getHora()), resposta);
        String texto = "Olá, " + p.get(0) + "! Seu pedido de consulta: " + situacao + ", em " + p.get(2) + " às "
                + p.get(3) + ". " + ("-".equals(resposta) ? "" : resposta);
        return enviar(pedido.getTelefone(), modeloAviso, p, texto);
    }

    private boolean enviar(String telefone, String modelo, List<String> parametros, String texto) {
        String numero = normalizar(telefone);
        if (numero.isEmpty()) return false;
        if (!whatsapp.configurado()) {
            log.info("[WhatsApp não configurado] para {}: {}", numero, texto);
            return true;
        }
        try {
            whatsapp.enviarModelo(numero, modelo, parametros);
            log.info("WhatsApp enviado para {} (modelo {})", numero, modelo);
            return true;
        } catch (Exception e) {
            log.warn("Falha ao enviar WhatsApp para {}: {}", numero, e.getMessage());
            return false;
        }
    }

    /** Só dígitos, com 55 na frente se vier sem o código do país. */
    static String normalizar(String telefone) {
        String d = telefone == null ? "" : telefone.replaceAll("\\D", "");
        if (d.length() < 10) return "";
        return d.length() <= 11 ? "55" + d : d;
    }

    private String dentista() {
        String nome = auth.clinica().get("nome");
        return nome == null || nome.isBlank() ? "a clínica" : nome;
    }

    private static String primeiroNome(String nome) {
        return nome == null || nome.isBlank() ? "paciente" : nome.trim().split("\\s+")[0];
    }

    private static String data(LocalDate d) { return d.format(AgendaService.DATA_BR); }
    private static String hora(LocalTime h) { return h.format(AgendaService.HORA); }
}
