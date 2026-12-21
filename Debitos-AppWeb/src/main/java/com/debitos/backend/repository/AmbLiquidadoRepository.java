package com.debitos.backend.repository;

import com.debitos.backend.dto.PrestacionAuditoriaDTO;
import com.debitos.backend.model.AmbLiquidado;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AmbLiquidadoRepository extends JpaRepository<AmbLiquidado, Integer> {

    @Query("SELECT DISTINCT c.tiporegistro FROM AmbLiquidado a JOIN a.cabecera c WHERE c.letra = :letra AND c.ptovta = :ptovta AND c.numero = :numero")
    String findDistinctTipoRegistro(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    List<AmbLiquidado> findByCabecera_LetraAndCabecera_PtovtaAndCabecera_Numero(String letra, Integer ptovta, Integer numero);

    @Query(value = "SELECT * FROM amb_liquidado WHERE idcabecera = :idCabecera", nativeQuery = true)
    List<AmbLiquidado> findByCabecera_Id(@Param("idCabecera") Long idCabecera);

    @Query(value = "SELECT CASE WHEN EXISTS (SELECT 1 FROM amb_liquidado WHERE idcabecera = :idCabecera) THEN true ELSE false END", nativeQuery = true)
    boolean existsByCabeceraId(@Param("idCabecera") Long idCabecera);

    @Query("SELECT a FROM AmbLiquidado a WHERE a.cabecera.id = :idCabecera "
            + "AND EXISTS (SELECT 1 FROM AmbLiquidadoManual m WHERE m.idAmbLiquidado = a.id)")
    List<AmbLiquidado> findManualesByCabeceraId(@Param("idCabecera") Long idCabecera);

    @Query(value = "SELECT * FROM amb_liquidado WHERE idcabecera IN (:idsCabecera)", nativeQuery = true)
    List<AmbLiquidado> findByCabecera_IdIn(@Param("idsCabecera") java.util.Collection<Long> idsCabecera);

    @Query("SELECT DISTINCT al.cabecera.id FROM AmbLiquidado al WHERE al.cabecera.id IN :idsCabecera")
    java.util.Set<Long> findCabeceraIdsConPrestaciones(@Param("idsCabecera") java.util.Collection<Long> idsCabecera);

    @Query("""
        SELECT new com.debitos.backend.dto.PrestacionLigeraDTO(
            al.cabecera.id,
            CASE WHEN al.medico IS NOT NULL AND TRIM(al.medico) <> '' THEN TRIM(al.medico) ELSE TRIM(al.efector) END,
            al.descripcion,
            al.operador
        )
        FROM AmbLiquidado al
        WHERE al.cabecera.id IN :idsCabecera
    """)
    List<com.debitos.backend.dto.PrestacionLigeraDTO> findPrestacionesLigerasPorCabeceraIds(@Param("idsCabecera") java.util.Collection<Long> idsCabecera);

    @Query(value = """
        WITH target_fc AS (
            SELECT id
            FROM cabecera
            WHERE UPPER(TRIM(tipo)) IN :tipos
              AND UPPER(TRIM(letra)) = UPPER(TRIM(:letra))
              AND ptovta = :ptovta
              AND numero = :numero
        ),
        nc_extra AS (
            SELECT nc.id
            FROM notadecredito nc
            INNER JOIN target_fc tf ON nc.idcabecera_factura_destino = tf.id
            WHERE nc.id_notadedebito IS NULL
            UNION
            SELECT nc.id
            FROM target_fc tf
            INNER JOIN cabecera c_nc ON c_nc.asociado = tf.id
            INNER JOIN notadecredito nc ON nc.idcabecera = c_nc.id
            WHERE nc.id_notadedebito IS NULL
        )
        SELECT al.id AS id, al.carnet AS carnet, c.codigo_cobertura AS cobertura, al.paciente AS paciente,
               al.plan AS plan, al.efector AS efector, al.medico AS medico, al.fecha AS fecha, al.codigo AS codigo,
               al.descripcion AS descripcion, al.modulo AS modulo, al.grupomodulo AS grupomodulo, al.cantidad AS cantidad,
               al.total_neto AS "totalNeto", al.coseguro AS coseguro, al.total AS total,
               CASE WHEN nc.debitoaceptado = true THEN 'SI' WHEN nc.debitoaceptado = false THEN 'NO' ELSE NULL END AS "debitoAceptado",
               nc.motivodedebito AS "motivoDebito", nc.diasfacturados AS "diasFacturados",
               nc.importedebitado AS "importeDebitado", nc.comentarios_debito AS "comentariosDebito",
               nc.prestacionenglobante AS "prestacionEnglobante",
               nc.motivoderefactura AS "motivoRefactura", nc.importederefactura AS "importeRefactura",
               CAST(NULL AS VARCHAR) AS "comentarioPrevio", nc.comentarios AS comentarios,
               CAST(NULL AS INTEGER) AS "idNotaDeDebito",
               c_nc.numero AS "ncNumero", c_nc.tipo AS "ncTipo", c_nc.letra AS "ncLetra", c_nc.ptovta AS "ncPtoVenta", c_nc.fecha AS "ncFecha",
               c.tipo AS "facturaOrigenTipo", c.letra AS "facturaOrigenLetra", c.ptovta AS "facturaOrigenPtovta", c.numero AS "facturaOrigenNumero",
               CASE WHEN alm.id_amb_liquidado IS NOT NULL THEN true ELSE false END AS "esManual"
        FROM target_fc tf
        INNER JOIN cabecera c ON c.id = tf.id
        INNER JOIN amb_liquidado al ON al.idcabecera = c.id
        LEFT JOIN notadecredito nc ON al.id = nc.id_prestacion AND nc.id_notadedebito IS NULL
        LEFT JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
        LEFT JOIN amb_liquidado_manual alm ON al.id = alm.id_amb_liquidado
        UNION ALL
        SELECT al.id AS id, al.carnet AS carnet, c.codigo_cobertura AS cobertura, al.paciente AS paciente,
               al.plan AS plan, al.efector AS efector, al.medico AS medico, al.fecha AS fecha, al.codigo AS codigo,
               al.descripcion AS descripcion, al.modulo AS modulo, al.grupomodulo AS grupomodulo, al.cantidad AS cantidad,
               al.total_neto AS "totalNeto", al.coseguro AS coseguro, al.total AS total,
               CASE WHEN nc.debitoaceptado = true THEN 'SI' WHEN nc.debitoaceptado = false THEN 'NO' ELSE NULL END AS "debitoAceptado",
               nc.motivodedebito AS "motivoDebito", nc.diasfacturados AS "diasFacturados",
               nc.importedebitado AS "importeDebitado", nc.comentarios_debito AS "comentariosDebito",
               nc.prestacionenglobante AS "prestacionEnglobante",
               nc.motivoderefactura AS "motivoRefactura", nc.importederefactura AS "importeRefactura",
               CAST(NULL AS VARCHAR) AS "comentarioPrevio", nc.comentarios AS comentarios,
               CAST(NULL AS INTEGER) AS "idNotaDeDebito",
               c_nc.numero AS "ncNumero", c_nc.tipo AS "ncTipo", c_nc.letra AS "ncLetra", c_nc.ptovta AS "ncPtoVenta", c_nc.fecha AS "ncFecha",
               c.tipo AS "facturaOrigenTipo", c.letra AS "facturaOrigenLetra", c.ptovta AS "facturaOrigenPtovta", c.numero AS "facturaOrigenNumero",
               CASE WHEN alm.id_amb_liquidado IS NOT NULL THEN true ELSE false END AS "esManual"
        FROM nc_extra ne
        INNER JOIN notadecredito nc ON nc.id = ne.id
        INNER JOIN amb_liquidado al ON al.id = nc.id_prestacion
        INNER JOIN cabecera c ON al.idcabecera = c.id
        LEFT JOIN cabecera c_nc ON nc.idcabecera = c_nc.id
        LEFT JOIN amb_liquidado_manual alm ON al.id = alm.id_amb_liquidado
        WHERE NOT EXISTS (SELECT 1 FROM target_fc tf WHERE tf.id = al.idcabecera)
        """, nativeQuery = true)
    List<PrestacionAuditoriaDTO> findPrestacionesPorFactura(@Param("tipos") java.util.Collection<String> tipos, @Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    default List<PrestacionAuditoriaDTO> findPrestacionesPorFactura(String letra, Integer ptovta, Integer numero) {
        return findPrestacionesPorFactura(java.util.List.of("FC", "FAC", "FCE"), letra, ptovta, numero);
    }

    @Query(value = """
        SELECT c.periodo AS periodo,
               SUM(COALESCE(al.total_neto, 0)) AS montoNeto,
               SUM(COALESCE(al.iva, 0)) AS montoIva
        FROM amb_liquidado al
        INNER JOIN cabecera c ON al.idcabecera = c.id
        WHERE UPPER(c.letra) = UPPER(:letra) 
          AND c.ptovta = :ptovta 
          AND c.numero = :numero
        GROUP BY c.periodo
        """, nativeQuery = true)
    Object[] findTotalesFacturaMadre(@Param("letra") String letra, @Param("ptovta") Integer ptovta, @Param("numero") Integer numero);

    @Query(value = """
        SELECT a.id, a.idcabecera, c.tipo, c.letra, c.ptovta, c.numero, a.codigo, a.total, a.fecha, a.paciente
        FROM amb_liquidado a
        JOIN cabecera c ON a.idcabecera = c.id
        WHERE c.codigo_cobertura = :codigoCobertura
          AND (
            (:carnetBase IS NOT NULL AND :carnetBase <> '' AND a.carnet LIKE CONCAT('%', :carnetBase, '%'))
            OR (:pacienteNorm IS NOT NULL AND :pacienteNorm <> '' AND LOWER(REPLACE(REPLACE(REPLACE(a.paciente, ' ', ''), ',', ''), '.', '')) = LOWER(:pacienteNorm))
            OR (
              :token1 IS NOT NULL AND :token1 <> ''
              AND :token2 IS NOT NULL AND :token2 <> ''
              AND UPPER(a.paciente) LIKE CONCAT('%', UPPER(:token1), '%')
              AND UPPER(a.paciente) LIKE CONCAT('%', UPPER(:token2), '%')
            )
          )
          AND (CAST(:codigo AS VARCHAR) IS NULL OR a.codigo = :codigo OR a.total = :totalFacturado)
          AND a.fecha = :fecha
          AND (CAST(:idCabeceraExcluir AS BIGINT) IS NULL OR a.idcabecera != CAST(:idCabeceraExcluir AS BIGINT))
        LIMIT 5
        """, nativeQuery = true)
    List<Object[]> buscarEnOtrasFacturas(@Param("codigoCobertura") String codigoCobertura,
                                        @Param("carnetBase") String carnetBase, 
                                        @Param("pacienteNorm") String pacienteNorm, 
                                        @Param("token1") String token1,
                                        @Param("token2") String token2,
                                        @Param("codigo") String codigo,
                                        @Param("totalFacturado") java.math.BigDecimal totalFacturado,
                                        @Param("fecha") java.time.LocalDate fecha, 
                                        @Param("idCabeceraExcluir") Long idCabeceraExcluir);

    @Query(value = """
        SELECT a.id, a.idcabecera, c.tipo, c.letra, c.ptovta, c.numero, a.codigo, a.total, a.fecha, a.paciente, a.carnet, a.total_neto
        FROM amb_liquidado a
        JOIN cabecera c ON a.idcabecera = c.id
        WHERE c.codigo_cobertura = :codigoCobertura
          AND a.fecha IN (:fechas)
          AND (CAST(:idCabeceraExcluir AS BIGINT) IS NULL OR a.idcabecera <> CAST(:idCabeceraExcluir AS BIGINT))
        """, nativeQuery = true)
    List<Object[]> buscarCandidatasOtrasFacturasBatch(@Param("codigoCobertura") String codigoCobertura,
                                                      @Param("fechas") java.util.Collection<java.time.LocalDate> fechas,
                                                      @Param("idCabeceraExcluir") Long idCabeceraExcluir);
}