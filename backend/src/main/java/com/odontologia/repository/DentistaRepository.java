package com.odontologia.repository;

import com.odontologia.domain.Dentista;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DentistaRepository extends JpaRepository<Dentista, Long> {
    Optional<Dentista> findByEmailIgnoreCase(String email);
    Optional<Dentista> findFirstByOrderByIdAsc();
}
