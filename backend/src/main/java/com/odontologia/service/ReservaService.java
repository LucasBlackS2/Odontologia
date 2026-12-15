package com.odontologia.service;

import com.odontologia.domain.Reserva;
import com.odontologia.repository.ReservaRepository;
import com.odontologia.web.ApiException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** Garante que cada horário tenha no máximo um dono (pedido ou consulta). */
@Service
public class ReservaService {
    private final ReservaRepository repo;
    private final AgendaService agenda;

    public ReservaService(ReservaRepository repo, AgendaService agenda) {
        this.repo = repo;
        this.agenda = agenda;
    }

    /** Ocupa o horário para o dono. Se o dono já tinha outro horário, ele é liberado. */
    @Transactional
    public void reservar(LocalDate data, LocalTime hora, String dono) {
        var atual = repo.findByDataAndHora(data, hora);
        if (atual.isPresent()) {
            if (atual.get().getDono().equals(dono)) return;
            throw ocupado(data, hora);
        }
        repo.findByDono(dono).ifPresent(r -> {
            repo.delete(r);
            repo.flush();
        });
        try {
            repo.saveAndFlush(new Reserva(data, hora, dono));
        } catch (DataIntegrityViolationException e) {
            throw ocupado(data, hora);
        }
    }

    @Transactional
    public void liberar(String dono) {
        repo.findByDono(dono).ifPresent(r -> {
            repo.delete(r);
            repo.flush();
        });
    }

    /** Horários ocupados de hoje em diante, no formato "yyyy-MM-dd HH:mm" (sem nomes). */
    @Transactional(readOnly = true)
    public List<String> ocupados() {
        return repo.findByDataGreaterThanEqualOrderByDataAscHoraAsc(agenda.hoje()).stream()
                .map(r -> r.getData() + " " + r.getHora().format(AgendaService.HORA))
                .toList();
    }

    private ApiException ocupado(LocalDate data, LocalTime hora) {
        return ApiException.conflito("Esse horário já está ocupado (" + data.format(AgendaService.DATA_BR)
                + " às " + hora.format(AgendaService.HORA) + "). Escolha outro.");
    }
}
