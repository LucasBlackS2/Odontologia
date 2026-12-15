package com.odontologia.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

/** Retorno ou consulta marcada para um paciente. */
@Entity
@Table(name = "consulta", indexes = @Index(name = "idx_consulta_dia", columnList = "dia"))
public class Consulta {
    @Id
    @Column(length = 40)
    private String id;

    @Column(nullable = false, length = 40)
    private String pacienteId;

    @Column(name = "dia", nullable = false)
    private LocalDate data;

    @Column(name = "horario", nullable = false)
    private LocalTime hora;

    @Column(length = 4)
    private String dente;

    @Column(length = 1000)
    private String comentario;

    private boolean concluida;
    private boolean lembreteEnviado;

    protected Consulta() {}
    public Consulta(String id, String pacienteId) { this.id = id; this.pacienteId = pacienteId; }

    public String getId() { return id; }
    public String getPacienteId() { return pacienteId; }
    public LocalDate getData() { return data; }
    public void setData(LocalDate data) { this.data = data; }
    public LocalTime getHora() { return hora; }
    public void setHora(LocalTime hora) { this.hora = hora; }
    public String getDente() { return dente; }
    public void setDente(String dente) { this.dente = dente; }
    public String getComentario() { return comentario; }
    public void setComentario(String comentario) { this.comentario = comentario; }
    public boolean isConcluida() { return concluida; }
    public void setConcluida(boolean concluida) { this.concluida = concluida; }
    public boolean isLembreteEnviado() { return lembreteEnviado; }
    public void setLembreteEnviado(boolean lembreteEnviado) { this.lembreteEnviado = lembreteEnviado; }
}
