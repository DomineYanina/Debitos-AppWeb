package com.debitos.backend.repository;

import com.debitos.backend.model.ArchivoDebitoHuellaPrestacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface ArchivoDebitoHuellaPrestacionRepository extends JpaRepository<ArchivoDebitoHuellaPrestacion, Long> {

    @Query("SELECT p.idPrestacion FROM ArchivoDebitoHuellaPrestacion p WHERE p.huella.id = :huellaId")
    List<Integer> findIdsPrestacionByHuellaId(@Param("huellaId") Long huellaId);

    @Query("SELECT DISTINCT p.huella.id FROM ArchivoDebitoHuellaPrestacion p WHERE p.idPrestacion IN :idsPrestacion")
    List<Long> findHuellaIdsByIdPrestacionIn(@Param("idsPrestacion") Collection<Integer> idsPrestacion);

    @Modifying
    @Query("DELETE FROM ArchivoDebitoHuellaPrestacion p WHERE p.idPrestacion IN :idsPrestacion")
    void deleteByIdPrestacionIn(@Param("idsPrestacion") Collection<Integer> idsPrestacion);
}
