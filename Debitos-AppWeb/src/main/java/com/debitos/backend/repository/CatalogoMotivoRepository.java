package com.debitos.backend.repository;

import com.debitos.backend.model.CatalogoMotivo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CatalogoMotivoRepository extends JpaRepository<CatalogoMotivo, Integer> {

    List<CatalogoMotivo> findByTipoAndActivoTrueOrderByCodigoCategoriaAscCodigoItemAsc(String tipo);

    List<CatalogoMotivo> findByActivoTrueOrderByTipoAscCodigoCategoriaAscCodigoItemAsc();

    Optional<CatalogoMotivo> findByTipoAndCodigo(String tipo, String codigo);

    boolean existsByTipoAndCodigo(String tipo, String codigo);

    @Query("SELECT COALESCE(MAX(m.codigoItem), 0) FROM CatalogoMotivo m WHERE m.tipo = :tipo AND m.codigoCategoria = :codigoCategoria")
    Integer findMaxCodigoItemByTipoAndCategoria(@Param("tipo") String tipo, @Param("codigoCategoria") Integer codigoCategoria);
}
