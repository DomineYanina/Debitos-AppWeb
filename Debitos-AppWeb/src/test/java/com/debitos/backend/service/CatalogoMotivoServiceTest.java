package com.debitos.backend.service;

import com.debitos.backend.dto.motivo.CatalogoMotivoDTO;
import com.debitos.backend.dto.motivo.CatalogoMotivosResponseDTO;
import com.debitos.backend.dto.motivo.CrearMotivoRequest;
import com.debitos.backend.model.CatalogoMotivo;
import com.debitos.backend.repository.CatalogoMotivoRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class CatalogoMotivoServiceTest {

    @Autowired
    private CatalogoMotivoService catalogoMotivoService;

    @Autowired
    private CatalogoMotivoRepository catalogoMotivoRepository;

    @Test
    void semillaInicialContieneCodigosYCategoriasEsperadas() {
        Map<String, String> debito = catalogoMotivoService.obtenerMapaCodigosDebito();
        Map<String, String> refactura = catalogoMotivoService.obtenerMapaCodigosRefactura();

        // Ejemplo pedido explícitamente por el usuario: 1.3 -> Coseguro no cobrado/ No descontado
        assertEquals("Coseguro no cobrado/ No descontado", debito.get("1.3"));
        // Verificar 1.10 sin pérdida de cero final
        assertEquals("Falta de autorización/Token", debito.get("1.10"));
        assertNotEquals(debito.get("1.1"), debito.get("1.10"));
        // Especiales en Categoría 6
        assertEquals("Borrar", debito.get("6.1"));
        assertEquals("No aplica", debito.get("6.2"));

        assertEquals("Facturado en tiempo y forma", refactura.get("1.3"));
        assertEquals("Borrar", refactura.get("6.1"));
        assertEquals("Débito erróneamente aplicado", refactura.get("6.2"));
        assertEquals("No aplica", refactura.get("6.3"));

        CatalogoMotivosResponseDTO agrupados = catalogoMotivoService.obtenerCatalogosAgrupados();
        assertEquals(6, agrupados.getDebito().size());
        assertEquals(6, agrupados.getRefactura().size());
    }

    @Test
    void crearMotivoAsignaCodigoCorrelativoYRechazaDuplicados() {
        CrearMotivoRequest req = new CrearMotivoRequest();
        req.setTipo(CatalogoMotivo.TIPO_DEBITO);
        req.setCodigoCategoria(1);
        req.setDescripcion("Nuevo motivo de prueba administrativa");

        CatalogoMotivoDTO creado = catalogoMotivoService.crearMotivo(req, "Yanina");
        assertNotNull(creado.getId());
        assertEquals("1.18", creado.getCodigo());
        assertEquals(18, creado.getCodigoItem());
        assertEquals("1. ADMINISTRATIVOS", creado.getNombreCategoria());

        // Verificar que la caché se invalidó y el mapa ya resuelve 1.18
        assertEquals("Nuevo motivo de prueba administrativa",
                catalogoMotivoService.obtenerMapaCodigosDebito().get("1.18"));

        // Intentar duplicado (con distinta capitalización y espacios extra) debe lanzar error
        CrearMotivoRequest dup = new CrearMotivoRequest();
        dup.setTipo(CatalogoMotivo.TIPO_DEBITO);
        dup.setCodigoCategoria(2);
        dup.setDescripcion("  nuevo   motivo de prueba administrativa ");
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> catalogoMotivoService.crearMotivo(dup, "Yanina"));
        assertTrue(ex.getMessage().contains("1.18"));

        // Crear también uno en Refactura categoría 5 (3 existentes -> debe ser 5.4)
        CrearMotivoRequest reqRef = new CrearMotivoRequest();
        reqRef.setTipo(CatalogoMotivo.TIPO_REFACTURA);
        reqRef.setCodigoCategoria(5);
        reqRef.setDescripcion("Acuerdo comercial excepcional");
        CatalogoMotivoDTO creadoRef = catalogoMotivoService.crearMotivo(reqRef, "Yanina");
        assertEquals("5.4", creadoRef.getCodigo());
        assertEquals("Acuerdo comercial excepcional",
                catalogoMotivoService.obtenerMapaCodigosRefactura().get("5.4"));
    }

    @Test
    void normalizacionCodigoPreservaDiez() {
        assertEquals("1.10", CatalogoMotivoService.normalizarCodigoMotivo(" 1.10 "));
        assertEquals("1.3", CatalogoMotivoService.normalizarCodigoMotivo("01.03"));
        assertEquals("1.1", CatalogoMotivoService.normalizarCodigoMotivo("1.1"));
        assertEquals("", CatalogoMotivoService.normalizarCodigoMotivo("   "));
    }
}
