package com.debitos.backend.repository;

import com.debitos.backend.dto.PrestacionAuditoriaDTO;
import com.debitos.backend.model.AmbLiquidado;
import com.debitos.backend.model.AmbLiquidadoManual;
import com.debitos.backend.model.Cabecera;
import com.debitos.backend.model.NotaDeCredito;
import com.debitos.backend.model.NotaDeDebito;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AmbLiquidadoRepositoryTest {

    @Autowired
    private AmbLiquidadoRepository ambLiquidadoRepository;

    @Autowired
    private EntityManager em;

    @Test
    @DisplayName("findPrestacionesPorFactura devuelve prestaciones propias y asociadas por NC destino o NC asociado sin duplicados")
    void testFindPrestacionesPorFacturaCteUnionAll() {
        // Factura buscada: FCE A 30-5421
        Cabecera fcTarget = new Cabecera();
        fcTarget.setTipo("FCE");
        fcTarget.setLetra("A");
        fcTarget.setPtovta(30);
        fcTarget.setNumero(5421);
        fcTarget.setCodigoCobertura("810");
        fcTarget.setFecha(LocalDate.of(2026, 11, 1));
        em.persist(fcTarget);

        // Otra factura origen: FCE A 30-1000
        Cabecera fcOtra = new Cabecera();
        fcOtra.setTipo("FCE");
        fcOtra.setLetra("A");
        fcOtra.setPtovta(30);
        fcOtra.setNumero(1000);
        fcOtra.setCodigoCobertura("810");
        fcOtra.setFecha(LocalDate.of(2026, 10, 1));
        em.persist(fcOtra);

        // Factura totalmente ajena: FCE A 30-9999
        Cabecera fcAjena = new Cabecera();
        fcAjena.setTipo("FCE");
        fcAjena.setLetra("A");
        fcAjena.setPtovta(30);
        fcAjena.setNumero(9999);
        fcAjena.setCodigoCobertura("810");
        fcAjena.setFecha(LocalDate.of(2026, 10, 1));
        em.persist(fcAjena);

        // NC1 asociada a fcTarget por c_nc.asociado
        Cabecera ncCabAsociada = new Cabecera();
        ncCabAsociada.setTipo("NCE");
        ncCabAsociada.setLetra("A");
        ncCabAsociada.setPtovta(30);
        ncCabAsociada.setNumero(7001);
        ncCabAsociada.setAsociado(fcTarget.getId());
        ncCabAsociada.setFecha(LocalDate.of(2026, 11, 10));
        em.persist(ncCabAsociada);

        // NC2 sin asociado a fcTarget, pero vinculada mediante nc.idcabecera_factura_destino = fcTarget
        Cabecera ncCabDestino = new Cabecera();
        ncCabDestino.setTipo("NCE");
        ncCabDestino.setLetra("A");
        ncCabDestino.setPtovta(30);
        ncCabDestino.setNumero(7002);
        ncCabDestino.setAsociado(fcOtra.getId());
        ncCabDestino.setFecha(LocalDate.of(2026, 11, 11));
        em.persist(ncCabDestino);

        // 1) Prestación propia sin NC (marcada como manual)
        AmbLiquidado pPropiaSinNc = crearPrestacion(fcTarget, "PAC_PROPIA_SIN_NC", "420101");
        em.persist(pPropiaSinNc);
        em.persist(new AmbLiquidadoManual(pPropiaSinNc.getId(), "operaria", ZonedDateTime.now(), "manual"));

        // 2) Prestación propia CON NC que además apunta a fcTarget por destino y asociado (NO debe duplicarse)
        AmbLiquidado pPropiaConNc = crearPrestacion(fcTarget, "PAC_PROPIA_CON_NC", "420102");
        em.persist(pPropiaConNc);
        NotaDeCredito ncPropia = new NotaDeCredito();
        ncPropia.setCabecera(ncCabAsociada);
        ncPropia.setPrestacion(pPropiaConNc);
        ncPropia.setCabeceraFacturaDestino(fcTarget);
        ncPropia.setDebitoaceptado(true);
        ncPropia.setImporteDebitado(new BigDecimal("1500.00"));
        em.persist(ncPropia);

        // 3) Prestación de fcOtra vinculada por idcabecera_factura_destino = fcTarget
        AmbLiquidado pOtraPorDestino = crearPrestacion(fcOtra, "PAC_OTRA_DESTINO", "420103");
        em.persist(pOtraPorDestino);
        NotaDeCredito ncDestino = new NotaDeCredito();
        ncDestino.setCabecera(ncCabDestino);
        ncDestino.setPrestacion(pOtraPorDestino);
        ncDestino.setCabeceraFacturaDestino(fcTarget);
        ncDestino.setDebitoaceptado(false);
        em.persist(ncDestino);

        // 4) Prestación de fcOtra vinculada por c_nc.asociado = fcTarget (y también destino = fcTarget, sin duplicar)
        AmbLiquidado pOtraPorAsociado = crearPrestacion(fcOtra, "PAC_OTRA_ASOCIADO", "420104");
        em.persist(pOtraPorAsociado);
        NotaDeCredito ncAsociada = new NotaDeCredito();
        ncAsociada.setCabecera(ncCabAsociada);
        ncAsociada.setPrestacion(pOtraPorAsociado);
        ncAsociada.setCabeceraFacturaDestino(fcTarget);
        em.persist(ncAsociada);

        // 5) Prestación de fcOtra con NC hija de ND (id_notadedebito != null) -> NO debe aparecer
        AmbLiquidado pConNd = crearPrestacion(fcOtra, "PAC_HIJA_ND", "420105");
        em.persist(pConNd);
        NotaDeDebito nd = new NotaDeDebito();
        nd.setCabecera(fcOtra);
        nd.setPrestacion(pConNd);
        em.persist(nd);
        NotaDeCredito ncHijaNd = new NotaDeCredito();
        ncHijaNd.setCabecera(ncCabAsociada);
        ncHijaNd.setPrestacion(pConNd);
        ncHijaNd.setCabeceraFacturaDestino(fcTarget);
        ncHijaNd.setNotaDeDebitoPadre(nd);
        em.persist(ncHijaNd);

        // 6) Prestación completamente ajena -> NO debe aparecer
        AmbLiquidado pAjena = crearPrestacion(fcAjena, "PAC_AJENA", "420106");
        em.persist(pAjena);

        em.flush();
        em.clear();

        List<PrestacionAuditoriaDTO> resultados = ambLiquidadoRepository.findPrestacionesPorFactura(
                List.of("FC", "FAC", "FCE", "FCA", "FCB"), "a", 30, 5421);

        assertEquals(4, resultados.size(), "Debe retornar exactamente las 4 prestaciones sin duplicados");

        Set<String> pacientes = resultados.stream()
                .map(PrestacionAuditoriaDTO::getPaciente)
                .collect(Collectors.toSet());

        assertEquals(Set.of(
                "PAC_PROPIA_SIN_NC",
                "PAC_PROPIA_CON_NC",
                "PAC_OTRA_DESTINO",
                "PAC_OTRA_ASOCIADO"
        ), pacientes);

        PrestacionAuditoriaDTO dtoManual = resultados.stream()
                .filter(r -> "PAC_PROPIA_SIN_NC".equals(r.getPaciente()))
                .findFirst().orElseThrow();
        assertTrue(Boolean.TRUE.equals(dtoManual.getEsManual()));
        assertEquals(5421, dtoManual.getFacturaOrigenNumero());

        PrestacionAuditoriaDTO dtoDestino = resultados.stream()
                .filter(r -> "PAC_OTRA_DESTINO".equals(r.getPaciente()))
                .findFirst().orElseThrow();
        assertEquals("NO", dtoDestino.getDebitoAceptado());
        assertEquals(1000, dtoDestino.getFacturaOrigenNumero());
        assertEquals(7002, dtoDestino.getNcNumero());
    }

    private AmbLiquidado crearPrestacion(Cabecera cab, String paciente, String codigo) {
        AmbLiquidado al = new AmbLiquidado();
        al.setCabecera(cab);
        al.setPaciente(paciente);
        al.setCodigo(codigo);
        al.setDescripcion("Consulta");
        al.setFecha(LocalDate.of(2026, 10, 15));
        al.setCantidad(1);
        al.setTotalNeto(new BigDecimal("2000.00"));
        al.setTotal(new BigDecimal("2000.00"));
        return al;
    }
}
