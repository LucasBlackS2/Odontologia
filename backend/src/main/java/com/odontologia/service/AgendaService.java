package com.odontologia.service;

import com.odontologia.web.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

/** Regras dos horários de atendimento (configuradas em application.yml, em app.agenda). */
@Service
public class AgendaService {
    public static final DateTimeFormatter DATA_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    public static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    private final ZoneId fuso;
    private final LocalTime inicio, fim, almocoInicio, almocoFim;
    private final int intervalo, antecedencia;

    public AgendaService(@Value("${app.fuso}") String fuso,
                         @Value("${app.agenda.inicio}") String inicio,
                         @Value("${app.agenda.fim}") String fim,
                         @Value("${app.agenda.intervalo-minutos}") int intervalo,
                         @Value("${app.agenda.almoco-inicio}") String almocoInicio,
                         @Value("${app.agenda.almoco-fim}") String almocoFim,
                         @Value("${app.agenda.antecedencia-minutos}") int antecedencia) {
        this.fuso = ZoneId.of(fuso);
        this.inicio = LocalTime.parse(inicio);
        this.fim = LocalTime.parse(fim);
        this.intervalo = intervalo;
        this.almocoInicio = LocalTime.parse(almocoInicio);
        this.almocoFim = LocalTime.parse(almocoFim);
        this.antecedencia = antecedencia;
    }

    public ZoneId fuso() { return fuso; }
    public LocalDateTime agora() { return LocalDateTime.now(fuso); }
    public LocalDate hoje() { return LocalDate.now(fuso); }

    /** Horários oferecidos ao paciente: de inicio a fim, pulando o almoço. */
    public List<LocalTime> horarios() {
        List<LocalTime> lista = new ArrayList<>();
        for (LocalTime t = inicio; !t.isAfter(fim); t = t.plusMinutes(intervalo)) {
            if (!t.isBefore(almocoInicio) && t.isBefore(almocoFim)) continue;
            lista.add(t);
            if (t.plusMinutes(intervalo).isBefore(t)) break; // passou da meia-noite
        }
        return lista;
    }

    /** Valida um horário pedido pelo paciente. */
    public void validarHorarioPaciente(LocalDate data, LocalTime hora) {
        if (data.getDayOfWeek() == DayOfWeek.SUNDAY) {
            throw ApiException.invalido("A clínica não atende aos domingos");
        }
        if (!horarios().contains(hora)) {
            throw ApiException.invalido("Horário fora do atendimento");
        }
        if (LocalDateTime.of(data, hora).isBefore(agora().plusMinutes(antecedencia))) {
            throw ApiException.invalido("Esse horário já passou. Escolha outro.");
        }
    }

    public static LocalDate data(String texto) {
        try {
            return LocalDate.parse(texto);
        } catch (DateTimeParseException | NullPointerException e) {
            return null;
        }
    }

    public static LocalTime hora(String texto) {
        try {
            return LocalTime.parse(texto);
        } catch (DateTimeParseException | NullPointerException e) {
            return null;
        }
    }
}
