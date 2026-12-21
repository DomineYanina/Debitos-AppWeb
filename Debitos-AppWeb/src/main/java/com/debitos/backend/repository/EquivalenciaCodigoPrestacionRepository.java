package com.debitos.backend.repository;

import com.debitos.backend.model.EquivalenciaCodigoPrestacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface EquivalenciaCodigoPrestacionRepository extends JpaRepository<EquivalenciaCodigoPrestacion, Long> {

    List<EquivalenciaCodigoPrestacion> findByCodigoCoberturaAndActivoTrue(String codigoCobertura);

    Optional<EquivalenciaCodigoPrestacion> findByCodigoCoberturaAndCodigoInternoAndCodigoInstitucionAndIdespe(
            String codigoCobertura,
            String codigoInterno,
            String codigoInstitucion,
            Integer idespe
    );

    long countByActivoTrue();

    long countByOrigenAndActivoTrue(String origen);

    @Query("SELECT COUNT(DISTINCT e.codigoCobertura) FROM EquivalenciaCodigoPrestacion e WHERE e.activo = true")
    long countDistinctCoberturasActivas();

    @Query("SELECT MAX(e.fechaActualizacion) FROM EquivalenciaCodigoPrestacion e WHERE e.origen = :origen AND e.activo = true")
    LocalDateTime findUltimaActualizacionPorOrigen(@Param("origen") String origen);
}
