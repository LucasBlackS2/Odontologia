package com.odontologia.domain;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Ficha do paciente. O odontograma, o histórico e os retornos ficam no campo "dados" (JSON),
 * no mesmo formato que a tela usa. Os retornos também são copiados para a tabela de consultas,
 * que é usada para reservar horários e mandar lembretes.
 */
@Entity
@Table(name = "paciente")
public class Paciente {
    @Id
    @Column(length = 40)
    private String id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(length = 30)
    private String telefone;

    @Lob
    @Column(nullable = false)
    private String dados;

    private Instant atualizadoEm;

    protected Paciente() {}
    public Paciente(String id) { this.id = id; }

    public String getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getTelefone() { return telefone; }
    public void setTelefone(String telefone) { this.telefone = telefone; }
    public String getDados() { return dados; }
    public void setDados(String dados) { this.dados = dados; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
    public void setAtualizadoEm(Instant atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
