package com.debitos.backend.repository;

import com.debitos.backend.dto.DocumentoAsociadoDTO;
import com.debitos.backend.dto.PrestacionAuditoriaDTO;
import com.debitos.backend.model.NotaDeCredito;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotaDeCreditoRepository extends JpaRepository<NotaDeCredito, Integer> {

    @Query("SELECT DISTINCT c.tiporegistro FROM NotaDeCredito n JOIN n.cabecera c WHERE c.letra = :letra AND c.ptovta = :ptovta AND c.numero = :numero")
    String findDistinctTipoRegistro(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Query("SELECT COUNT(n) > 0 FROM NotaDeCredito n JOIN n.cabecera c WHERE c.tipo = :tipo AND c.letra = :letra AND c.ptovta = :ptovta AND c.numero = :numero")
    boolean existsByTipoAndLetraAndPtovtaAndNumero(@Param("tipo") String tipo, @Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Query("""
        SELECT COUNT(n) > 0 
        FROM NotaDeCredito n 
        JOIN n.prestacion p 
        JOIN p.cabecera c 
        JOIN n.cabecera c_nc 
        WHERE UPPER(c.letra) = UPPER(:letra) 
          AND c.ptovta = :ptovta 
          AND c.numero = :numero 
          AND LOWER(TRIM(n.motivoDebito)) = 'iva mal facturado' 
          AND n.cargadocompletamente = true 
          AND c_nc.id > 0
    """)
    boolean existsByFacturaAndIvaMalFacturado(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    List<NotaDeCredito> findByCabecera_LetraAndCabecera_PtovtaAndCabecera_Numero(String letra, Integer ptovta, Integer numero);

    List<NotaDeCredito> findByCabecera_Id(Long idCabecera);

    @Query(value = "SELECT CASE WHEN EXISTS (SELECT 1 FROM notadecredito WHERE idcabecera = :idCabecera) THEN true ELSE false END", nativeQuery = true)
    boolean existsByCabeceraId(@Param("idCabecera") Long idCabecera);

    List<NotaDeCredito> findByCabecera_IdIn(java.util.Collection<Long> idCabeceras);

    @Query("SELECT DISTINCT nc.cabecera.id FROM NotaDeCredito nc WHERE nc.cabecera.id IN :idCabeceras")
    java.util.Set<Long> findCabeceraIdsConPrestaciones(@Param("idCabeceras") java.util.Collection<Long> idCabeceras);

    @Query("""
        SELECT new com.debitos.backend.dto.NotaCreditoLigeraDTO(
            nc.cabecera.id, nc.usuario, nc.motivoDebito
        )
        FROM NotaDeCredito nc
        WHERE nc.cabecera.id IN :idCabeceras
    """)
    List<com.debitos.backend.dto.NotaCreditoLigeraDTO> findNotasCreditoLigerasPorCabeceraIds(@Param("idCabeceras") java.util.Collection<Long> idCabeceras);

    @Query(value = """
        SELECT nc.idcabecera, 
               COALESCE(NULLIF(TRIM(c_fc.tiporegistro), ''), NULLIF(TRIM(c_nc.tiporegistro), '')) AS tiporegistro
        FROM notadecredito nc
        JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
        LEFT JOIN amb_liquidado al ON nc.id_prestacion = al.id
        LEFT JOIN cabecera c_fc ON al.idcabecera = c_fc.id
        WHERE nc.idcabecera IN :ncIds
        """, nativeQuery = true)
    List<Object[]> findTiposRegistroPorCabeceraIds(@Param("ncIds") java.util.Collection<Long> ncIds);

    Optional<NotaDeCredito> findByCabecera_LetraAndCabecera_PtovtaAndCabecera_NumeroAndPrestacionId(String letra, Integer ptovta, Integer numero, Integer idPrestacion);

    Optional<NotaDeCredito> findByCabecera_LetraAndCabecera_PtovtaAndCabecera_NumeroAndPrestacionIdAndDebitoaceptadoFalse(String letra, Integer ptovta, Integer numero, Integer idPrestacion);

    @Query(value = "SELECT * FROM notadecredito WHERE id_prestacion = :idPrestacion AND (id_notadedebito IS NULL OR id_notadedebito = 0) LIMIT 1", nativeQuery = true)
    Optional<NotaDeCredito> findByPrestacionIdAndNotaDeDebitoPadreIsNull(@Param("idPrestacion") Integer idPrestacion);

    @Query(value = "SELECT * FROM notadecredito WHERE id_prestacion IN :idsPrestaciones AND (id_notadedebito IS NULL OR id_notadedebito = 0)", nativeQuery = true)
    List<NotaDeCredito> findByPrestacionIdInAndNotaDeDebitoPadreIsNull(@Param("idsPrestaciones") java.util.Collection<Integer> idsPrestaciones);

    @Query(value = """
        SELECT nc.id_prestacion,
               nc.idcabecera,
               nc.importedebitado,
               nc.motivodedebito,
               nc.debitoaceptado,
               nc.motivoderefactura,
               nc.importederefactura,
               c.comprobante,
               c.tipo,
               c.letra,
               c.ptovta,
               c.numero
        FROM notadecredito nc
        LEFT JOIN cabecera c ON nc.idcabecera = c.id
        WHERE nc.id_prestacion IN :idsPrestaciones
          AND (nc.id_notadedebito IS NULL OR nc.id_notadedebito = 0)
        """, nativeQuery = true)
    List<Object[]> findResumenBloqueoPorPrestacionIds(@Param("idsPrestaciones") java.util.Collection<Integer> idsPrestaciones);

    Optional<NotaDeCredito> findByNotaDeDebitoPadreId(Integer idNotaDeDebito);

    @Query(value = """
        SELECT nc.* FROM notadecredito nc
        INNER JOIN notadedebito nd ON nc.id_notadedebito = nd.id
        INNER JOIN cabecera c ON nd.idcabecera = c.id
        WHERE UPPER(c.letra) = UPPER(:letra)
          AND c.ptovta = :ptovta
          AND c.numero = :numero
          AND nc.id_prestacion IN :idsPrestacion
        """, nativeQuery = true)
    List<NotaDeCredito> findByNdPadreCabeceraAndPrestacionIds(
            @Param("letra") String letra,
            @Param("ptovta") Integer ptovta,
            @Param("numero") Integer numero,
            @Param("idsPrestacion") java.util.Collection<Integer> idsPrestacion);

    @Query(value = """
        SELECT CASE
            WHEN COUNT(al.id) > 0
                 AND COUNT(nc.id) = COUNT(al.id)
                 AND COUNT(c_nc.tipo) = COUNT(al.id)
                 AND COUNT(c_nc.fecha) = COUNT(al.id)
                 AND COUNT(c_nc.letra) = COUNT(al.id)
                 AND COUNT(c_nc.numero) = COUNT(al.id)
                 AND COUNT(c_nc.ptovta) = COUNT(al.id)
            THEN true
            ELSE false
        END
        FROM amb_liquidado al
        INNER JOIN cabecera c_fc ON al.idcabecera = c_fc.id
        LEFT JOIN notadecredito nc
            ON al.id = nc.id_prestacion
           AND nc.id_notadedebito IS NULL
        LEFT JOIN cabecera c_nc
            ON nc.idcabecera = c_nc.id
           AND c_nc.tipo IS NOT NULL
           AND c_nc.fecha IS NOT NULL
           AND c_nc.letra IS NOT NULL
           AND c_nc.numero IS NOT NULL
           AND c_nc.ptovta IS NOT NULL
        WHERE c_fc.letra = :letra
          AND c_fc.ptovta = :ptovta
          AND c_fc.numero = :numero
        """, nativeQuery = true)
    boolean existeNcCompletaParaFactura(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Query("""
        SELECT DISTINCT new com.debitos.backend.dto.DocumentoAsociadoDTO(cNc.tipo, cNc.letra, cNc.ptovta, cNc.numero, cNc.fecha)
        FROM NotaDeCredito nc
        JOIN nc.cabecera cNc
        JOIN nc.prestacion al
        JOIN al.cabecera cFc
        WHERE cFc.letra = :letra
          AND cFc.ptovta = :ptovta
          AND cFc.numero = :numero
          AND nc.notaDeDebitoPadre IS NULL
          AND cNc.tipo IS NOT NULL
          AND cNc.fecha IS NOT NULL
          AND cNc.letra IS NOT NULL
          AND cNc.numero IS NOT NULL
          AND cNc.ptovta IS NOT NULL
    """)
    List<DocumentoAsociadoDTO> findNcCompletaParaFactura(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Query(value = """
        SELECT CASE
            WHEN COUNT(nd.id) > 0
                 AND COUNT(nc.id) = COUNT(nd.id)
                 AND COUNT(c_nc.tipo) = COUNT(nd.id)
                 AND COUNT(c_nc.fecha) = COUNT(nd.id)
                 AND COUNT(c_nc.letra) = COUNT(nd.id)
                 AND COUNT(c_nc.numero) = COUNT(nd.id)
                 AND COUNT(c_nc.ptovta) = COUNT(nd.id)
            THEN true
            ELSE false
        END
        FROM notadedebito nd
        INNER JOIN cabecera c_nd ON nd.idcabecera = c_nd.id
        LEFT JOIN notadecredito nc
            ON nc.id_notadedebito = nd.id
        LEFT JOIN cabecera c_nc
            ON nc.idcabecera = c_nc.id
           AND c_nc.tipo IS NOT NULL
           AND c_nc.fecha IS NOT NULL
           AND c_nc.letra IS NOT NULL
           AND c_nc.numero IS NOT NULL
           AND c_nc.ptovta IS NOT NULL
        WHERE c_nd.letra = :letra
          AND c_nd.ptovta = :ptovta
          AND c_nd.numero = :numero
        """, nativeQuery = true)
    boolean existeNcCompletaParaNotaDebito(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Query("""
        SELECT DISTINCT new com.debitos.backend.dto.DocumentoAsociadoDTO(cNc.tipo, cNc.letra, cNc.ptovta, cNc.numero, cNc.fecha)
        FROM NotaDeCredito nc
        JOIN nc.cabecera cNc
        JOIN nc.notaDeDebitoPadre nd
        JOIN nd.cabecera cNd
        WHERE cNd.letra = :letra
          AND cNd.ptovta = :ptovta
          AND cNd.numero = :numero
          AND cNc.tipo IS NOT NULL
          AND cNc.fecha IS NOT NULL
          AND cNc.letra IS NOT NULL
          AND cNc.numero IS NOT NULL
          AND cNc.ptovta IS NOT NULL
    """)
    List<DocumentoAsociadoDTO> findNcCompletaParaNotaDebito(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Query(value = """
        SELECT al.id AS id, al.carnet AS carnet, c_fc.codigo_cobertura AS cobertura, al.paciente AS paciente, 
               al.plan AS plan, al.efector AS efector, al.medico AS medico, al.fecha AS fecha, al.codigo AS codigo, 
               al.descripcion AS descripcion, al.modulo AS modulo, al.grupomodulo AS grupomodulo, al.cantidad AS cantidad, 
               al.total_neto AS "totalNeto", al.coseguro AS coseguro, al.total AS total, 
               CAST(CASE WHEN nc.debitoaceptado = true THEN 'SI' WHEN nc.debitoaceptado = false THEN 'NO' ELSE NULL END AS VARCHAR) AS "debitoAceptado",
               nc.motivodedebito AS "motivoDebito", nc.diasfacturados AS "diasFacturados", 
               nc.importedebitado AS "importeDebitado", nc.comentarios_debito AS "comentariosDebito", 
               nc.prestacionenglobante AS "prestacionEnglobante",
               nc.motivoderefactura AS "motivoRefactura", nc.importederefactura AS "importeRefactura", 
               ndPadre.comentarios AS "comentarioPrevio", nc.comentarios AS comentarios,
               nc.id_notadedebito AS "idNotaDeDebito",
               c_fc.tipo AS "facturaOrigenTipo", c_fc.letra AS "facturaOrigenLetra", c_fc.ptovta AS "facturaOrigenPtovta", c_fc.numero AS "facturaOrigenNumero",
               CASE WHEN alm.id_amb_liquidado IS NOT NULL THEN true ELSE false END AS "esManual"
        FROM notadecredito nc
        INNER JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
        LEFT JOIN notadedebito ndPadre ON nc.id_notadedebito = ndPadre.id
        JOIN amb_liquidado al ON nc.id_prestacion = al.id
        LEFT JOIN amb_liquidado_manual alm ON al.id = alm.id_amb_liquidado
        INNER JOIN cabecera c_fc ON al.idcabecera = c_fc.id
        WHERE c_nc.tipo IN :tipos AND UPPER(c_nc.letra) = UPPER(:letra) AND c_nc.ptovta = :ptovta AND c_nc.numero = :numero
        """, nativeQuery = true)
    List<PrestacionAuditoriaDTO> findPrestacionesPorNotaCredito(@Param("tipos") java.util.Collection<String> tipos, @Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    default List<PrestacionAuditoriaDTO> findPrestacionesPorNotaCredito(String letra, Integer ptovta, Integer numero) {
        return findPrestacionesPorNotaCredito(java.util.List.of("NC", "NCE"), letra, ptovta, numero);
    }

    @Query("""
        SELECT DISTINCT new com.debitos.backend.dto.DocumentoAsociadoDTO(cFc.tipo, cFc.letra, cFc.ptovta, cFc.numero, cFc.fecha)
        FROM NotaDeCredito nc
        JOIN nc.cabecera cNc
        JOIN nc.prestacion al
        JOIN al.cabecera cFc
        WHERE cNc.tipo IN :tipos
          AND UPPER(cNc.letra) = UPPER(:letra)
          AND cNc.ptovta = :ptovta
          AND cNc.numero = :numero
          AND cFc.tipo IS NOT NULL
          AND cFc.letra IS NOT NULL
          AND cFc.numero IS NOT NULL
          AND cFc.ptovta IS NOT NULL
    """)
    List<DocumentoAsociadoDTO> findFacturasAsociadasANc(@Param("tipos") java.util.Collection<String> tipos, @Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    default List<DocumentoAsociadoDTO> findFacturasAsociadasANc(String letra, Integer ptovta, Integer numero) {
        return findFacturasAsociadasANc(java.util.List.of("NC", "NCE"), letra, ptovta, numero);
    }

    @Query(value = """
        SELECT DISTINCT nc.idcabecera, al.idcabecera
        FROM notadecredito nc
        JOIN amb_liquidado al ON nc.id_prestacion = al.id
        WHERE al.idcabecera IN :facturaIds
        """, nativeQuery = true)
    List<Object[]> findNcCabeceraIdsPorFacturaIds(@Param("facturaIds") java.util.Collection<Long> facturaIds);

    @Query(value = """
        SELECT DISTINCT 
               CAST(CASE WHEN nc.id_notadedebito IS NOT NULL THEN c_nd.tipo ELSE 'FC' END AS VARCHAR) AS tipo,
               CAST(CASE WHEN nc.id_notadedebito IS NOT NULL THEN c_nd.letra ELSE c_fc.letra END AS VARCHAR) AS letra,
               CAST(CASE WHEN nc.id_notadedebito IS NOT NULL THEN c_nd.ptovta ELSE c_fc.ptovta END AS INTEGER) AS ptovta,
               CAST(CASE WHEN nc.id_notadedebito IS NOT NULL THEN c_nd.numero ELSE c_fc.numero END AS INTEGER) AS numero,
               CAST(CASE WHEN nc.id_notadedebito IS NOT NULL THEN c_nd.fecha ELSE al.fecha END AS DATE) AS fecha
        FROM notadecredito nc
        INNER JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
        JOIN amb_liquidado al ON nc.id_prestacion = al.id
        INNER JOIN cabecera c_fc ON al.idcabecera = c_fc.id
        LEFT JOIN notadedebito ndPadre ON nc.id_notadedebito = ndPadre.id
        LEFT JOIN cabecera c_nd ON ndPadre.idcabecera = c_nd.id
        WHERE c_nc.letra = :letra AND c_nc.ptovta = :ptovta AND c_nc.numero = :numero
        """, nativeQuery = true)
    List<Object[]> findDocumentoAsociadoPadreRaw(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Deprecated
    @Query(value = """
        SELECT DISTINCT c_fc.letra, c_fc.ptovta, c_fc.numero
        FROM notadecredito nc
        INNER JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
        JOIN amb_liquidado al ON nc.id_prestacion = al.id
        INNER JOIN cabecera c_fc ON al.idcabecera = c_fc.id
        WHERE c_nc.letra = :letra AND c_nc.ptovta = :ptovta AND c_nc.numero = :numero
        """, nativeQuery = true)
    List<Object[]> findFacturaMadreDeNc(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Deprecated
    @Query(value = """
        SELECT c_nc.tipo AS tipo, c_nc.letra AS letra, c_nc.ptovta AS ptovta, c_nc.numero AS numero, 
               CAST(MIN(c_nc.fecha) AS VARCHAR) AS fecha, SUM(COALESCE(nc.importedebitado, 0)) AS montoNeto,
               SUM(COALESCE(al.iva, 0)) AS montoIva
        FROM notadecredito nc
        INNER JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
        JOIN amb_liquidado al ON nc.id_prestacion = al.id
        INNER JOIN cabecera c_fc ON al.idcabecera = c_fc.id
        WHERE UPPER(c_fc.letra) = UPPER(:letra) 
          AND c_fc.ptovta = :ptovta 
          AND c_fc.numero = :numero
          AND nc.id_notadedebito IS NULL
          AND c_nc.tipo IS NOT NULL AND c_nc.letra IS NOT NULL AND c_nc.numero IS NOT NULL AND c_nc.ptovta IS NOT NULL
        GROUP BY c_nc.tipo, c_nc.letra, c_nc.ptovta, c_nc.numero
        ORDER BY MIN(c_nc.fecha) ASC, c_nc.numero ASC
        """, nativeQuery = true)
    List<Object[]> findNcsResumenParaFacturaMadre(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Deprecated
    @Query(value = """
        SELECT c_nc.tipo AS tipo, c_nc.letra AS letra, c_nc.ptovta AS ptovta, c_nc.numero AS numero, 
               CAST(MIN(c_nc.fecha) AS VARCHAR) AS fecha, SUM(COALESCE(nc.importedebitado, 0)) AS montoNeto,
               SUM(COALESCE(al.iva, 0)) AS montoIva
        FROM notadecredito nc
        INNER JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
        JOIN notadedebito nd ON nc.id_notadedebito = nd.id
        INNER JOIN cabecera c_nd ON nd.idcabecera = c_nd.id
        JOIN amb_liquidado al ON nc.id_prestacion = al.id
        WHERE UPPER(c_nd.letra) = UPPER(:letraNd) 
          AND c_nd.ptovta = :ptovtaNd 
          AND c_nd.numero = :numeroNd
          AND c_nc.tipo IS NOT NULL AND c_nc.letra IS NOT NULL AND c_nc.numero IS NOT NULL AND c_nc.ptovta IS NOT NULL
        GROUP BY c_nc.tipo, c_nc.letra, c_nc.ptovta, c_nc.numero
        ORDER BY MIN(c_nc.fecha) ASC, c_nc.numero ASC
        """, nativeQuery = true)
    List<Object[]> findNcsResumenParaNdPadre(@Param("letraNd") String letraNd, @Param("ptovtaNd") Integer ptovtaNd, @Param("numeroNd") Integer numeroNd);

    /**
     * Pareto de motivos de débito (glosas): top 10 por monto refacturado y pérdida asumida.
     * Retorna Object[3]:
     *   [0] = motivo   (String)
     *   [1] = refacturado (BigDecimal) — sum de importerefactura
     *   [2] = perdida     (BigDecimal) — sum de importedebitado donde debitoaceptado = true
     */
    @Query(value = """
        SELECT
          COALESCE(NULLIF(TRIM(nc.motivodedebito), ''), 'Sin motivo especificado') AS motivo,
          SUM(COALESCE(nc.importederefactura, 0)) AS refacturado,
          SUM(
            CASE 
              WHEN nc.debitoaceptado = true THEN
                GREATEST(0, COALESCE(nc.importedebitado, 0) - COALESCE(nc.importederefactura, 0))
              ELSE 0 
            END
          ) AS perdida
        FROM notadecredito nc
        GROUP BY 1
        ORDER BY 2 DESC, 3 DESC
        LIMIT 10
        """, nativeQuery = true)
    List<Object[]> obtenerParetoMotivos();
}