package com.odontologia.repository;

import com.odontologia.domain.Reserva;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface ReservaRepository extends JpaRepository<Reserva, Long> {
    Optional<Reserva> findByDataAndHora(LocalDate data, LocalTime hora);
    Optional<Reserva> findByDono(String dono);
    List<Reserva> findByDataGreaterThanEqualOrderByDataAscHoraAsc(LocalDate data);
}
