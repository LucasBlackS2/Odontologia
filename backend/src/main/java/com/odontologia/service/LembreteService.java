package com.odontologia.service;

import com.odontologia.domain.Consulta;
import com.odontologia.notificacao.NotificacaoService;
import com.odontologia.repository.ConsultaRepository;
import com.odontologia.repository.PacienteRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Todo dia (app.lembrete.cron) manda lembrete das consultas de amanhã. */
@Service
public class LembreteService {
    private static final Logger log = LoggerFactory.getLogger(LembreteService.class);

    private final ConsultaRepository consultas;
    private final PacienteRepository pacientes;
    private final NotificacaoService notificacao;
    private final AgendaService agenda;

    public LembreteService(ConsultaRepository consultas, PacienteRepository pacientes,
                           NotificacaoService notificacao, AgendaService agenda) {
        this.consultas = consultas;
        this.pacientes = pacientes;
        this.notificacao = notificacao;
        this.agenda = agenda;
    }

    @Scheduled(cron = "${app.lembrete.cron}", zone = "${app.fuso}")
    @Transactional
    public void agendado() {
        int n = enviarLembretesDeAmanha();
        log.info("Lembretes enviados: {}", n);
    }

    @Transactional
    public int enviarLembretesDeAmanha() {
        int enviados = 0;
        for (Consulta c : consultas.findByDataAndConcluidaFalseAndLembreteEnviadoFalse(agenda.hoje().plusDays(1))) {
            var paciente = pacientes.findById(c.getPacienteId());
            if (paciente.isEmpty()) continue;
            if (notificacao.lembrete(c, paciente.get().getNome(), paciente.get().getTelefone())) {
                c.setLembreteEnviado(true);
                consultas.save(c);
                enviados++;
            }
        }
        return enviados;
    }
}
