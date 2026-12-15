package com.odontologia.repository;

import com.odontologia.domain.Pedido;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PedidoRepository extends JpaRepository<Pedido, String> {
    Optional<Pedido> findByCodigo(String codigo);
    List<Pedido> findAllByOrderByCriadoEmAsc();
}
