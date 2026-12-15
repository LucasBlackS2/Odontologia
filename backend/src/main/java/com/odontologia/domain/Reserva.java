package com.odontologia.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Um horário ocupado. A restrição única em (dia, horario) faz o banco recusar
 * dois agendamentos no mesmo horário, mesmo que cheguem ao mesmo tempo.
 * "dono" diz quem ocupa: "P:<id do pedido>" ou "C:<id da consulta>".
 */
@Entity
@Table(name = "reserva", uniqueConstraints = {
        @UniqueConstraint(name = "uk_reserva_horario", columnNames = {"dia", "horario"}),
        @UniqueConstraint(name = "uk_reserva_dono", columnNames = {"dono"})
})
public class Reserva {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "dia", nullable = false)
    private LocalDate data;

    @Column(name = "horario", nullable = false)
    private LocalTime hora;

    @Column(nullable = false, length = 50)
    private String dono;

    protected Reserva() {}
    public Reserva(LocalDate data, LocalTime hora, String dono) { this.data = data; this.hora = hora; this.dono = dono; }

    public Long getId() { return id; }
    public LocalDate getData() { return data; }
    public LocalTime getHora() { return hora; }
    public String getDono() { return dono; }
}
