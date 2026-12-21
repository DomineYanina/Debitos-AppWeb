package com.debitos.backend.repository;

import com.debitos.backend.model.HistorialAjustesContabilidad;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface HistorialAjustesContabilidadRepository extends JpaRepository<HistorialAjustesContabilidad, Long> {

    List<HistorialAjustesContabilidad> findTop50ByOrderByFechaHoraDesc();

    List<HistorialAjustesContabilidad> findByReferenciaOrderByFechaHoraDesc(String referencia);

    Page<HistorialAjustesContabilidad> findByReferenciaContainingIgnoreCase(String referencia, Pageable pageable);

    @Query("SELECT h FROM HistorialAjustesContabilidad h WHERE h.tipoOperacion.codigo IN :codigos ORDER BY h.fechaHora DESC, h.id DESC")
    List<HistorialAjustesContabilidad> findByTipoOperacionCodigoInOrderByFechaHoraDesc(@Param("codigos") Collection<String> codigos);
}
