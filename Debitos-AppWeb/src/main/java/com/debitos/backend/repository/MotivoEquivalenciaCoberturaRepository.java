package com.debitos.backend.repository;

import com.debitos.backend.model.MotivoEquivalenciaCobertura;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MotivoEquivalenciaCoberturaRepository extends JpaRepository<MotivoEquivalenciaCobertura, Integer> {

    Optional<MotivoEquivalenciaCobertura> findByCodigoCoberturaAndTextoOriginalCobertura(String codigoCobertura, String textoOriginalCobertura);

    List<MotivoEquivalenciaCobertura> findByCodigoCobertura(String codigoCobertura);
}
