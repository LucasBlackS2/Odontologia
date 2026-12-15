package com.odontologia.repository;

import com.odontologia.domain.Paciente;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PacienteRepository extends JpaRepository<Paciente, String> {
    List<Paciente> findAllByOrderByNomeAsc();
}
