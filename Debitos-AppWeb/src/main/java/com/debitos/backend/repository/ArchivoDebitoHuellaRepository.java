package com.debitos.backend.repository;

import com.debitos.backend.model.ArchivoDebitoHuella;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ArchivoDebitoHuellaRepository extends JpaRepository<ArchivoDebitoHuella, Long> {

    @Query("""
        SELECT h FROM ArchivoDebitoHuella h
        WHERE h.idCabeceraFactura = :idCabeceraFactura
          AND (h.sha256Archivo = :sha256Archivo OR h.sha256Contenido = :sha256Contenido)
        ORDER BY h.id DESC
    """)
    List<ArchivoDebitoHuella> findCoincidenciasPorFactura(
            @Param("idCabeceraFactura") Long idCabeceraFactura,
            @Param("sha256Archivo") String sha256Archivo,
            @Param("sha256Contenido") String sha256Contenido);

    Optional<ArchivoDebitoHuella> findTopByIdCabeceraFacturaAndSha256ArchivoOrderByIdDesc(
            Long idCabeceraFactura, String sha256Archivo);

    List<ArchivoDebitoHuella> findByIdCabeceraFactura(Long idCabeceraFactura);
}
