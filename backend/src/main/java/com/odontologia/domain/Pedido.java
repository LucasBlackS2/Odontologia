package com.odontologia.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

/** Pedido de agendamento feito pelo paciente na tela pública. */
@Entity
@Table(name = "pedido")
public class Pedido {
    @Id
    @Column(length = 40)
    private String id;

    /** Código secreto que o paciente guarda para acompanhar o pedido. */
    @Column(nullable = false, unique = true, length = 20)
    private String codigo;

    @Column(nullable = false, length = 120)
    private String nome;
    @Column(length = 3)
    private String idade;
    @Column(nullable = false, length = 30)
    private String telefone;
    @Column(length = 300)
    private String sintomas;
    @Column(length = 500)
    private String outro;
    @Column(length = 1000)
    private String queixa;
    @Column(length = 200)
    private String dentes;
    private boolean aparelho;

    @Column(name = "dia", nullable = false)
    private LocalDate data;
    @Column(name = "horario", nullable = false)
    private LocalTime hora;

    @Column(nullable = false, length = 20)
    private String status;
    @Column(length = 500)
    private String resposta;
    @Column(length = 40)
    private String pacienteId;

    private Instant criadoEm;
    private Instant atualizadoEm;

    protected Pedido() {}
    public Pedido(String id, String codigo) { this.id = id; this.codigo = codigo; }

    public String getId() { return id; }
    public String getCodigo() { return codigo; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getIdade() { return idade; }
    public void setIdade(String idade) { this.idade = idade; }
    public String getTelefone() { return telefone; }
    public void setTelefone(String telefone) { this.telefone = telefone; }
    public String getSintomas() { return sintomas; }
    public void setSintomas(String sintomas) { this.sintomas = sintomas; }
    public String getOutro() { return outro; }
    public void setOutro(String outro) { this.outro = outro; }
    public String getQueixa() { return queixa; }
    public void setQueixa(String queixa) { this.queixa = queixa; }
    public String getDentes() { return dentes; }
    public void setDentes(String dentes) { this.dentes = dentes; }
    public boolean isAparelho() { return aparelho; }
    public void setAparelho(boolean aparelho) { this.aparelho = aparelho; }
    public LocalDate getData() { return data; }
    public void setData(LocalDate data) { this.data = data; }
    public LocalTime getHora() { return hora; }
    public void setHora(LocalTime hora) { this.hora = hora; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getResposta() { return resposta; }
    public void setResposta(String resposta) { this.resposta = resposta; }
    public String getPacienteId() { return pacienteId; }
    public void setPacienteId(String pacienteId) { this.pacienteId = pacienteId; }
    public Instant getCriadoEm() { return criadoEm; }
    public void setCriadoEm(Instant criadoEm) { this.criadoEm = criadoEm; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
    public void setAtualizadoEm(Instant atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
