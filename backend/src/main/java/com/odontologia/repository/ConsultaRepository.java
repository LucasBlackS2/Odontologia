package com.odontologia.repository;

import com.odontologia.domain.Consulta;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface ConsultaRepository extends JpaRepository<Consulta, String> {
    List<Consulta> findByPacienteId(String pacienteId);
    List<Consulta> findByDataAndConcluidaFalseAndLembreteEnviadoFalse(LocalDate data);
}
