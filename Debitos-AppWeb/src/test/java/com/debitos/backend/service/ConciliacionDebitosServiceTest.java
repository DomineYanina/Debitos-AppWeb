package com.debitos.backend.service;

import com.debitos.backend.dto.DatosNotaDTO;
import com.debitos.backend.dto.GuardarParcialRequest;
import com.debitos.backend.dto.NuevaNotaCreditoRequest;
import com.debitos.backend.dto.RegistroAuditoriaDTO;
import com.debitos.backend.dto.importacion.DebitoConciliadoItemDTO;
import com.debitos.backend.dto.importacion.DebitoDocumentoExtraidoDTO;
import com.debitos.backend.dto.importacion.DebitoItemExtraidoDTO;
import com.debitos.backend.dto.importacion.HuellaArchivoDTO;
import com.debitos.backend.dto.importacion.ResumenConciliacionDebitosDTO;
import com.debitos.backend.model.AmbLiquidado;
import com.debitos.backend.model.Cabecera;
import com.debitos.backend.model.EquivalenciaCodigoPrestacion;
import com.debitos.backend.model.MotivoEquivalenciaCobertura;
import com.debitos.backend.model.NotaDeCredito;
import com.debitos.backend.model.NotaDeDebito;
import com.debitos.backend.repository.AmbLiquidadoRepository;
import com.debitos.backend.repository.CabeceraRepository;
import com.debitos.backend.repository.EquivalenciaCodigoPrestacionRepository;
import com.debitos.backend.repository.MotivoEquivalenciaCoberturaRepository;
import com.debitos.backend.repository.NotaDeCreditoRepository;
import com.debitos.backend.repository.NotaDeDebitoRepository;
import com.debitos.backend.service.EquivalenciaCodigoPrestacionService;
import com.debitos.backend.service.importacion.ConciliacionDebitosService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Row;
import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = "debitos.import.parsers-legacy-tabulares=true")
public class ConciliacionDebitosServiceTest {

    @Autowired
    private ConciliacionDebitosService conciliacionService;

    @Autowired
    private com.debitos.backend.service.importacion.DebitoParserFactory parserFactory;

    @Autowired
    private com.debitos.backend.service.importacion.OspiaExcelParser ospiaExcelParser;

    @Autowired
    private com.debitos.backend.service.importacion.OsdeExcelParser osdeExcelParser;

    @Autowired
    private com.debitos.backend.service.importacion.OsdePdfParser osdePdfParser;

    @Autowired
    private CabeceraRepository cabeceraRepository;

    @Autowired
    private AmbLiquidadoRepository ambLiquidadoRepository;

    @Autowired
    private NotaDeDebitoRepository notaDeDebitoRepository;

    @Autowired
    private NotaDeCreditoRepository notaDeCreditoRepository;

    @Autowired
    private AuditoriaService auditoriaService;

    @Autowired
    private MotivoEquivalenciaCoberturaRepository motivoEquivalenciaCoberturaRepository;

    @Autowired
    private EquivalenciaCodigoPrestacionRepository equivalenciaCodigoPrestacionRepository;

    @Autowired
    private EquivalenciaCodigoPrestacionService equivalenciaCodigoPrestacionService;

    @Test
    public void testSancorExcel() throws Exception {
        File file = new File("D:/yanina.domine/Escritorio/detalles de debitos/405 31-3799.xlsx");
        if (!file.exists()) {
            System.out.println("Archivo de prueba no encontrado, salteando...");
            return;
        }

        // Crear una cabecera y una prestación de prueba en H2 para verificar el matching automático
        Cabecera cab = new Cabecera();
        cab.setLetra("B");
        cab.setPtovta(31);
        cab.setNumero(3799);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("405");
        cab = cabeceraRepository.save(cab);

        try (FileInputStream fis = new FileInputStream(file)) {
            MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fis);
            ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

            assertNotNull(res);
            assertEquals("405", res.getCodigoCobertura());
            assertTrue(res.getTotalFilasArchivo() > 1000, "Debe tener más de 1000 filas");
            assertTrue(res.getTotalDebitadoArchivo().compareTo(BigDecimal.valueOf(7000000)) > 0, "Monto debitado debe superar 7 millones");

            System.out.println("=== TEST SANCOR EXITOSO ===");
            System.out.println("Total filas: " + res.getTotalFilasArchivo());
            System.out.println("Matcheadas (sin prestacion en H2): " + res.getCantidadMatcheadas());
            System.out.println("Pendientes: " + res.getCantidadPendientes());
            System.out.println("Monto total debitado: $" + res.getTotalDebitadoArchivo());

            if (!res.getItems().isEmpty()) {
                DebitoConciliadoItemDTO primerItem = res.getItems().get(0);
                System.out.println("Primer item del archivo: Socio=" + primerItem.getSocio() + 
                                   ", Fecha=" + primerItem.getFecha() + 
                                   ", Codigo=" + primerItem.getCodigo() + 
                                   ", Importe=" + primerItem.getDebitado());
                
                // Ahora insertamos en H2 una prestacion que coincida exactamente con este primer item
                AmbLiquidado prest = new AmbLiquidado();
                prest.setCabecera(cab);
                prest.setCarnet(primerItem.getSocio());
                prest.setFecha(primerItem.getFecha());
                prest.setCodigo(primerItem.getCodigo());
                prest.setTotal(primerItem.getDebitado() != null ? primerItem.getDebitado() : BigDecimal.valueOf(1000));
                prest.setCantidad(1);
                ambLiquidadoRepository.save(prest);

                // Insertamos también el caso de DINES NAHIARA SOL con carnet distinto (162304001 vs 2033923/1 en Excel)
                AmbLiquidado dines = new AmbLiquidado();
                dines.setCabecera(cab);
                dines.setCarnet("162304001"); // Carnet diferente al del Excel (2033923/1)
                dines.setPaciente("DINES NAHIARA SOL");
                dines.setFecha(LocalDate.of(2026, 10, 13));
                dines.setCodigo("420101");
                dines.setTotal(BigDecimal.valueOf(23219.69));
                dines.setCantidad(1);
                ambLiquidadoRepository.save(dines);

                // Insertamos prestaciones de ANDRADE SABRINA SOLEDAD en la misma factura con fecha distinta
                AmbLiquidado andradeMerletti = new AmbLiquidado();
                andradeMerletti.setCabecera(cab);
                andradeMerletti.setCarnet("2052617/0");
                andradeMerletti.setPaciente("ANDRADE SABRINA SOLEDAD");
                andradeMerletti.setFecha(LocalDate.of(2026, 9, 23)); // Fecha en factura: 23/09 vs 29/09 en débito
                andradeMerletti.setCodigo("420101");
                andradeMerletti.setMedico("MERLETTI DANIEL");
                andradeMerletti.setTotal(BigDecimal.valueOf(22831.55));
                andradeMerletti.setCantidad(1);
                ambLiquidadoRepository.save(andradeMerletti);

                AmbLiquidado andradeMeza = new AmbLiquidado();
                andradeMeza.setCabecera(cab);
                andradeMeza.setCarnet("2052617/0");
                andradeMeza.setPaciente("ANDRADE SABRINA SOLEDAD");
                andradeMeza.setFecha(LocalDate.of(2026, 10, 16));
                andradeMeza.setCodigo("420101");
                andradeMeza.setMedico("MEZA MAGALI SOL");
                andradeMeza.setTotal(BigDecimal.valueOf(21013.29));
                andradeMeza.setCantidad(1);
                ambLiquidadoRepository.save(andradeMeza);

                // Insertamos las 5 líneas quirúrgicas de Walter Villanueva (130104)
                for (int v = 1; v <= 5; v++) {
                    AmbLiquidado villanueva = new AmbLiquidado();
                    villanueva.setCabecera(cab);
                    villanueva.setCarnet("226311300");
                    villanueva.setPaciente("VILLANUEVA WALTER");
                    villanueva.setFecha(LocalDate.of(2026, 10, 19));
                    villanueva.setCodigo("130104");
                    villanueva.setMedico("ALESSIANI IRIS LAURA");
                    villanueva.setTotal(v == 1 ? BigDecimal.valueOf(120929.93) : BigDecimal.valueOf(67184.98));
                    villanueva.setCantidad(1);
                    ambLiquidadoRepository.save(villanueva);
                }

                // Insertamos prestaciones de CASERES ROMINA LETICIA (Insumos y Medicamentos 04/10/2026)
                AmbLiquidado caseresCurinflam = new AmbLiquidado();
                caseresCurinflam.setCabecera(cab);
                caseresCurinflam.setCarnet("248958201");
                caseresCurinflam.setPaciente("CASERES ROMINA LETICIA");
                caseresCurinflam.setFecha(LocalDate.of(2026, 10, 4));
                caseresCurinflam.setCodigo("M021107");
                caseresCurinflam.setDescripcion("CURINFLAM");
                caseresCurinflam.setTotalNeto(BigDecimal.valueOf(1816.77));
                caseresCurinflam.setIva(BigDecimal.valueOf(190.76));
                caseresCurinflam.setTotal(BigDecimal.valueOf(2007.53));
                caseresCurinflam.setCantidad(1);
                ambLiquidadoRepository.save(caseresCurinflam);

                AmbLiquidado caseresDexa = new AmbLiquidado();
                caseresDexa.setCabecera(cab);
                caseresDexa.setCarnet("248958201");
                caseresDexa.setPaciente("CASERES ROMINA LETICIA");
                caseresDexa.setFecha(LocalDate.of(2026, 10, 4));
                caseresDexa.setCodigo("MMDXMTA DC");
                caseresDexa.setDescripcion("DEXAMETASONA 8MG/ML AMP X 2ML DUNCAN");
                caseresDexa.setTotalNeto(BigDecimal.valueOf(681.24));
                caseresDexa.setIva(BigDecimal.valueOf(71.53));
                caseresDexa.setTotal(BigDecimal.valueOf(752.77));
                caseresDexa.setCantidad(1);
                ambLiquidadoRepository.save(caseresDexa);

                AmbLiquidado caseresJeringa = new AmbLiquidado();
                caseresJeringa.setCabecera(cab);
                caseresJeringa.setCarnet("248958201");
                caseresJeringa.setPaciente("CASERES ROMINA LETICIA");
                caseresJeringa.setFecha(LocalDate.of(2026, 10, 4));
                caseresJeringa.setCodigo("MAJR10 CRT");
                caseresJeringa.setDescripcion("JERINGA 10 CC CORONET");
                caseresJeringa.setTotalNeto(BigDecimal.valueOf(143.61));
                caseresJeringa.setIva(BigDecimal.valueOf(15.08));
                caseresJeringa.setTotal(BigDecimal.valueOf(158.69));
                caseresJeringa.setCantidad(1);
                ambLiquidadoRepository.save(caseresJeringa);

                AmbLiquidado caseresAguja1 = new AmbLiquidado();
                caseresAguja1.setCabecera(cab);
                caseresAguja1.setCarnet("248958201");
                caseresAguja1.setPaciente("CASERES ROMINA LETICIA");
                caseresAguja1.setFecha(LocalDate.of(2026, 10, 4));
                caseresAguja1.setCodigo("MAAGJC CRN");
                caseresAguja1.setDescripcion("AGUJA DESCARTABLE 25X8 (21G X 1´´) CORONET");
                caseresAguja1.setTotalNeto(BigDecimal.valueOf(29.98));
                caseresAguja1.setIva(BigDecimal.valueOf(3.15));
                caseresAguja1.setTotal(BigDecimal.valueOf(33.13));
                caseresAguja1.setCantidad(1);
                ambLiquidadoRepository.save(caseresAguja1);

                AmbLiquidado caseresAguja2 = new AmbLiquidado();
                caseresAguja2.setCabecera(cab);
                caseresAguja2.setCarnet("248958201");
                caseresAguja2.setPaciente("CASERES ROMINA LETICIA");
                caseresAguja2.setFecha(LocalDate.of(2026, 10, 4));
                caseresAguja2.setCodigo("MAAGJL ERM");
                caseresAguja2.setDescripcion("AGUJA DESCARTABLE 40X8 (21G X 1 1/2´´) EUROMIX");
                caseresAguja2.setTotalNeto(BigDecimal.valueOf(26.99));
                caseresAguja2.setIva(BigDecimal.valueOf(2.83));
                caseresAguja2.setTotal(BigDecimal.valueOf(29.82));
                caseresAguja2.setCantidad(1);
                ambLiquidadoRepository.save(caseresAguja2);

                // Reprocesamos y ahora debe matchear al menos 2 (el primer item + DINES por nombre)
                try (FileInputStream fis2 = new FileInputStream(file)) {
                    MockMultipartFile mf2 = new MockMultipartFile("archivo", file.getName(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fis2);
                    ResumenConciliacionDebitosDTO res2 = conciliacionService.procesarArchivo(mf2, null);
                    
                    assertTrue(res2.getCantidadMatcheadas() >= 2, "Debe haber matcheado tanto el item exacto como el de Dines por nombre");
                    
                    boolean dinesEncontrada = res2.getItems().stream()
                            .anyMatch(i -> i.getPaciente() != null && i.getPaciente().toUpperCase().contains("DINES") && "MATCH_EXACTO".equals(i.getEstado()));
                    assertTrue(dinesEncontrada, "Dines Nahiara Sol debe haber sido matcheada con éxito");
                    System.out.println("Matching verificado con éxito: Matcheadas con H2 = " + res2.getCantidadMatcheadas() + ", Dines matcheada = " + dinesEncontrada);

                    // Verificar caso ANDRADE SABRINA SOLEDAD
                    DebitoConciliadoItemDTO andradeItem = res2.getItems().stream()
                            .filter(i -> i.getPaciente() != null && i.getPaciente().toUpperCase().contains("ANDRADE")
                                    && LocalDate.of(2026, 9, 29).equals(i.getFecha())
                                    && i.getCodigo() != null && i.getCodigo().contains("420101"))
                            .findFirst()
                            .orElse(null);

                    assertNotNull(andradeItem, "El item de Andrade Sabrina del 29/09 debe existir en los débitos");
                    assertEquals("NO_ENCONTRADO", andradeItem.getEstado(), "Debe permanecer como NO_ENCONTRADO (Pendiente en UI) por discrepancia de fecha");
                    assertNull(andradeItem.getComprobanteSugerido(), "No debe sugerir falsos positivos de otra factura");
                    assertNotNull(andradeItem.getCandidatasMismaFactura(), "Debe contener la lista de candidatas de la misma factura");
                    assertTrue(andradeItem.getCandidatasMismaFactura().size() >= 1, "Debe tener al menos 1 prestación candidata (la otra de Meza ya matcheó con el débito del 16/10)");
                    assertNotNull(andradeItem.getCandidataRecomendada(), "Debe haber una candidata recomendada");
                    assertEquals(LocalDate.of(2026, 9, 23), andradeItem.getCandidataRecomendada().getFecha(), "La recomendada debe ser la del Dr. Merletti del 23/09");
                    assertTrue(andradeItem.getCandidataRecomendada().getMedico().toUpperCase().contains("MERLETTI"), "El médico recomendado debe ser Merletti");
                    assertTrue(andradeItem.getCandidataRecomendada().getScore() >= 110, "El puntaje debe ser >= 110 (código 40 + importe 40 + médico 30)");
                    System.out.println("Candidata recomendada para Andrade: " + andradeItem.getCandidataRecomendada().getMedico() +
                            " fecha=" + andradeItem.getCandidataRecomendada().getFecha() +
                            " puntaje=" + andradeItem.getCandidataRecomendada().getScore() +
                            " total candidatas=" + andradeItem.getCandidatasMismaFactura().size());

                    // Verificar caso VILLANUEVA WALTER (Módulo 130104 en 5 líneas)
                    DebitoConciliadoItemDTO villanuevaItem = res2.getItems().stream()
                            .filter(i -> i.getPaciente() != null && i.getPaciente().toUpperCase().contains("VILLANUEVA")
                                    && i.getCodigo() != null && i.getCodigo().contains("130104"))
                            .findFirst()
                            .orElse(null);

                    assertNotNull(villanuevaItem, "El item de Villanueva del módulo 130104 debe existir");
                    assertEquals("MATCH_PRORRATEO", villanuevaItem.getEstado(), "Debe ser reconocido como MATCH_PRORRATEO por sumar exactamente el débito");
                    assertNotNull(villanuevaItem.getProrrateoItems(), "Debe tener items de prorrateo");
                    assertEquals(5, villanuevaItem.getProrrateoItems().size(), "Debe haberse prorrateado entre las 5 líneas");
                    BigDecimal sumaProrrateo = villanuevaItem.getProrrateoItems().stream()
                            .map(DebitoConciliadoItemDTO.ProrrateoItemDTO::getImporteDebitado)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    assertEquals(villanuevaItem.getDebitado(), sumaProrrateo, "La suma del prorrateo debe ser exactamente igual al total debitado");
                    System.out.println("Villanueva prorrateado con éxito en 5 líneas. Total debitado=" + villanuevaItem.getDebitado() + ", suma prorrateo=" + sumaProrrateo);

                    // Verificar caso GARCIA MORENA LUDMILA (médico Cigliuti extraído del Excel)
                    DebitoConciliadoItemDTO garciaItem = res2.getItems().stream()
                            .filter(i -> i.getPaciente() != null && i.getPaciente().toUpperCase().contains("GARCIA, MORENA"))
                            .findFirst()
                            .orElse(null);
                    assertNotNull(garciaItem, "El item de Garcia Morena debe existir");
                    assertNotNull(garciaItem.getMedico(), "Debe haber extraído el médico del Excel");
                    assertTrue(garciaItem.getMedico().toUpperCase().contains("CIGLIUTI"), "El médico debe ser Cigliuti");
                    assertEquals("NO_ENCONTRADO", garciaItem.getEstado(), "Debe figurar pendiente para vincular manualmente");
                    System.out.println("Garcia Morena verificado: médico=" + garciaItem.getMedico() + ", estado=" + garciaItem.getEstado());

                    // Verificar caso CASERES ROMINA LETICIA (Curinflam 1 a 1 y Descartables agrupados)
                    DebitoConciliadoItemDTO caseresCurinflamItem = res2.getItems().stream()
                            .filter(i -> i.getPaciente() != null && i.getPaciente().toUpperCase().contains("CASERES, ROMINA")
                                    && i.getFacturado() != null && i.getFacturado().compareTo(BigDecimal.valueOf(2007.53)) == 0)
                            .findFirst()
                            .orElse(null);
                    assertNotNull(caseresCurinflamItem, "El débito de Curinflam de Caseres debe existir");
                    assertEquals("MATCH_EXACTO", caseresCurinflamItem.getEstado(), "Curinflam debe matchear 1 a 1 como MATCH_EXACTO");
                    assertNull(caseresCurinflamItem.getMotivoHomologado(), "En Excel sin columna 'Motivo de Débito' no debe autocompletar el motivo");
                    assertFalse(Boolean.TRUE.equals(caseresCurinflamItem.getMotivoCodigoInvalido()), "Si falta la columna 'Motivo de Débito' no debe marcar el texto del financiador como código inválido");
                    assertTrue(res2.getColumnasFaltantesArchivo().contains("Motivo de Débito"));
                    assertEquals(caseresCurinflam.getId(), caseresCurinflamItem.getIdAmbLiquidado(), "Debe asociar al ID de Curinflam");

                    DebitoConciliadoItemDTO caseresDescartablesItem = res2.getItems().stream()
                            .filter(i -> i.getPaciente() != null && i.getPaciente().toUpperCase().contains("CASERES, ROMINA")
                                    && i.getFacturado() != null && i.getFacturado().compareTo(BigDecimal.valueOf(974.41)) == 0)
                            .findFirst()
                            .orElse(null);
                    assertNotNull(caseresDescartablesItem, "El débito de Descartables de Caseres debe existir");
                    assertEquals("MATCH_PRORRATEO", caseresDescartablesItem.getEstado(), "Descartables debe ser MATCH_PRORRATEO por combinación exacta");
                    assertNull(caseresDescartablesItem.getMotivoHomologado(), "En Excel sin columna 'Motivo de Débito' no debe autocompletar el motivo");
                    assertFalse(Boolean.TRUE.equals(caseresDescartablesItem.getMotivoCodigoInvalido()));
                    assertNotNull(caseresDescartablesItem.getProrrateoItems(), "Debe tener 4 items prorrateados");
                    assertEquals(4, caseresDescartablesItem.getProrrateoItems().size(), "Debe incluir exactamente Dexametasona, Jeringa y las 2 Agujas");
                    
                    // Verificar que a cada uno le correspondió exactamente su IVA
                    boolean dexaOk = caseresDescartablesItem.getProrrateoItems().stream()
                            .anyMatch(pi -> pi.getCodigo().contains("MMDXMTA") && pi.getImporteDebitado().compareTo(BigDecimal.valueOf(71.53)) == 0);
                    assertTrue(dexaOk, "Dexametasona debe recibir exactamente $71.53 de débito de IVA");

                    System.out.println("Caseres verificado con éxito: Curinflam 1 a 1=" + caseresCurinflamItem.getEstado() +
                            ", Descartables=" + caseresDescartablesItem.getEstado() + 
                            ", items=" + caseresDescartablesItem.getProrrateoItems().size());
                }
            }
        }
    }

    @Test
    public void testMedicusExcel() throws Exception {
        File file = new File("D:/yanina.domine/Escritorio/detalles de debitos/461 32-1093 (2).xlsx");
        if (!file.exists()) return;

        // Cabecera para factura A 32-1093 de Medicus
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(32);
        cab.setNumero(1093);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("461");
        cab.setCobertura("MEDICUS");
        cab = cabeceraRepository.save(cab);

        // Prestación en amb_liquidado de Echevarria Roberto
        AmbLiquidado echevarria = new AmbLiquidado();
        echevarria.setCabecera(cab);
        echevarria.setCarnet("08055538008");
        echevarria.setPaciente("ECHEVARRIA ROBERTO EDUARDO");
        echevarria.setFecha(LocalDate.of(2026, 4, 27));
        echevarria.setCodigo("MLLP30");
        echevarria.setDescripcion("PRESTACION NO TRANSFORMADA MEDICUS");
        echevarria.setTotal(BigDecimal.valueOf(340616.00));
        echevarria.setTotalNeto(BigDecimal.valueOf(340616.00));
        echevarria.setCantidad(1);
        ambLiquidadoRepository.save(echevarria);

        try (FileInputStream fis = new FileInputStream(file)) {
            MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fis);
            ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

            assertNotNull(res);
            assertEquals("461", res.getCodigoCobertura());
            assertEquals("MEDICUS", res.getNombreCobertura());
            assertEquals(1, res.getTotalFilasArchivo());
            assertNotNull(res.getFacturaDetectada());
            assertTrue(res.getFacturaDetectada().contains("1093"));

            assertEquals(0, BigDecimal.valueOf(171254.15).compareTo(res.getTotalDebitadoArchivo()));
            assertFalse(res.getItems().isEmpty());

            DebitoConciliadoItemDTO item0 = res.getItems().get(0);
            assertEquals("8055538008", item0.getSocio());
            assertEquals(LocalDate.of(2026, 4, 27), item0.getFecha());
            assertEquals("MLLP30 JN", item0.getCodigo());
            assertEquals(0, BigDecimal.valueOf(340616.00).compareTo(item0.getFacturado()));
            assertEquals(0, BigDecimal.valueOf(171254.15).compareTo(item0.getDebitado()));
            assertNull(item0.getMotivoHomologado(), "Excel sin columna 'Motivo de Débito' no debe autocompletar");
            assertFalse(Boolean.TRUE.equals(item0.getMotivoCodigoInvalido()));
            assertTrue(res.getColumnasFaltantesArchivo().contains("Motivo de Débito"));
            assertEquals("MATCH_EXACTO", item0.getEstado());
            assertEquals(echevarria.getId(), item0.getIdAmbLiquidado());
            assertEquals("ECHEVARRIA ROBERTO EDUARDO", item0.getPaciente());

            System.out.println("=== TEST MEDICUS EXITOSO ===");
            System.out.println("Total items Medicus: " + res.getTotalFilasArchivo());
            System.out.println("Paciente matcheado: " + item0.getPaciente() + " - Estado: " + item0.getEstado());
        }
    }

    @Test
    public void testCodigoConCeroInicial() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(32);
        cab.setNumero(2000);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("461");
        cab.setCobertura("MEDICUS");
        cab = cabeceraRepository.save(cab);

        // Prestación 1: Fisioterapia con código 02250101
        AmbLiquidado fisio = new AmbLiquidado();
        fisio.setCabecera(cab);
        fisio.setCarnet("11951003002");
        fisio.setPaciente("RODRIGUEZ SERGIO PABLO");
        fisio.setFecha(LocalDate.of(2026, 7, 30));
        fisio.setCodigo("02250101");
        fisio.setDescripcion("Agentes Físicos Fisioterapia");
        fisio.setTotal(BigDecimal.valueOf(7792.73));
        fisio.setTotalNeto(BigDecimal.valueOf(7792.73));
        fisio.setCantidad(1);
        fisio = ambLiquidadoRepository.save(fisio);

        // Prestación 2: Kinesiterapia el mismo día con código 02250102 y mismo importe
        AmbLiquidado kinesio = new AmbLiquidado();
        kinesio.setCabecera(cab);
        kinesio.setCarnet("11951003002");
        kinesio.setPaciente("RODRIGUEZ SERGIO PABLO");
        kinesio.setFecha(LocalDate.of(2026, 7, 30));
        kinesio.setCodigo("02250102");
        kinesio.setDescripcion("Terapia Física Kinesiterapia");
        kinesio.setTotal(BigDecimal.valueOf(7792.73));
        kinesio.setTotalNeto(BigDecimal.valueOf(7792.73));
        kinesio.setCantidad(1);
        kinesio = ambLiquidadoRepository.save(kinesio);

        // Simulamos un archivo Medicus con código 2250101 (sin cero inicial)
        XSSFWorkbook wb = new XSSFWorkbook();
        Sheet sheet = wb.createSheet("Medicus");
        Row r0 = sheet.createRow(0);
        r0.createCell(0).setCellValue("REPORTE DE LIQUIDACION");
        Row r3 = sheet.createRow(3);
        r3.createCell(0).setCellValue("FACTURA:");
        r3.createCell(1).setCellValue("A-0032-00002000");

        Row rHeader = sheet.createRow(6);
        rHeader.createCell(5).setCellValue("FECHA PRESTAC.");
        rHeader.createCell(7).setCellValue("AFILIADO");
        rHeader.createCell(8).setCellValue("APELLIDO Y NOMBRE");
        rHeader.createCell(9).setCellValue("NOMENCLADOR PRESTADOR");
        rHeader.createCell(20).setCellValue("IMP.PRESENTADO");
        rHeader.createCell(22).setCellValue("DIFERENCIA");
        rHeader.createCell(24).setCellValue("OBSERVACIONES");

        Row rData = sheet.createRow(7);
        rData.createCell(5).setCellValue(20260730);
        rData.createCell(7).setCellValue("11951003002");
        rData.createCell(8).setCellValue("RODRIGUEZ, SERGIO PABLO");
        rData.createCell(9).setCellValue("2250101"); // Sin cero a la izquierda
        rData.createCell(20).setCellValue(7792.73);
        rData.createCell(22).setCellValue(0.03);
        rData.createCell(24).setCellValue("Diferencia de aranceles");

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        wb.write(baos);
        wb.close();

        MockMultipartFile mf = new MockMultipartFile("archivo", "461 32-2000.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", baos.toByteArray());
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(1, res.getCantidadMatcheadas(), "Debe hacer match exacto a pesar de la diferencia de cero inicial");
        assertEquals("MATCH_EXACTO", res.getItems().get(0).getEstado());
        assertEquals(fisio.getId(), res.getItems().get(0).getIdAmbLiquidado(), "Debe asociar a Fisioterapia (02250101) y no a Kinesiología");
    }

    @Test
    public void testGalenoExcel() throws Exception {
        File file = new File("D:/yanina.domine/Escritorio/detalles de debitos/770 31-1945 6510816.xls");
        if (!file.exists()) return;

        // Crear Cabecera para factura FCE A 31-1945
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(1945);
        cab.setTipo("FCE");
        cab.setCodigoCobertura("770");
        cab.setCobertura("GALENO ARGENTINA S.A.");
        cab = cabeceraRepository.save(cab);

        // Crear prestación en amb_liquidado para probar MATCH_EXACTO
        AmbLiquidado cachaza = new AmbLiquidado();
        cachaza.setCabecera(cab);
        cachaza.setCarnet("017001470215");
        cachaza.setPaciente("CACHAZA ACOSTA FACUNDO GABRIEL");
        cachaza.setFecha(LocalDate.of(2026, 8, 11));
        cachaza.setCodigo("130107");
        cachaza.setDescripcion("DESTRUC.LES.PIEL.VERRUGA.QUERATOSIS SENI");
        cachaza.setTotal(BigDecimal.valueOf(88363.08));
        cachaza.setTotalNeto(BigDecimal.valueOf(88363.08));
        cachaza.setCantidad(1);
        ambLiquidadoRepository.save(cachaza);

        // Crear prestación de descarte de Espindola Lorena (LLAVE DE 3 VIAS $748.83 con código 700208 en débito)
        AmbLiquidado espindola = new AmbLiquidado();
        espindola.setCabecera(cab);
        espindola.setCarnet("1960033/0");
        espindola.setPaciente("ESPINDOLA LORENA NATALIA");
        espindola.setFecha(LocalDate.of(2026, 8, 25));
        espindola.setCodigo("LL3VCRTERM");
        espindola.setDescripcion("LLAVE DE 3 VIAS CON PROLONGADOR 15CM POLYMED");
        espindola.setTotal(BigDecimal.valueOf(748.83));
        espindola.setTotalNeto(BigDecimal.valueOf(748.83));
        espindola.setCantidad(1);
        ambLiquidadoRepository.save(espindola);

        // Caso 1: Pasando el idCabecera del documento activo en el buscador
        try (FileInputStream fis = new FileInputStream(file)) {
            MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/vnd.ms-excel", fis);
            ResumenConciliacionDebitosDTO resConId = conciliacionService.procesarArchivo(mf, cab.getId());

            assertNotNull(resConId);
            assertEquals("770", resConId.getCodigoCobertura());
            assertTrue(resConId.getNombreCobertura().toUpperCase().contains("GALENO"));
            assertEquals(49, resConId.getTotalFilasArchivo(), "Galeno debe tener exactamente 49 líneas de débitos");
            assertEquals(0, BigDecimal.valueOf(49250.99).compareTo(resConId.getTotalDebitadoArchivo()), "Total debitado debe ser $49.250,99");
            assertNotNull(resConId.getFacturaDetectada());
            assertTrue(resConId.getFacturaDetectada().contains("1945"));

            assertFalse(resConId.getItems().isEmpty());
            DebitoConciliadoItemDTO item0 = resConId.getItems().get(0);
            assertEquals("1700147/2", item0.getSocio());
            assertEquals("CACHAZA, ACOSTA FACUNDO", item0.getPaciente());
            assertEquals("130107", item0.getCodigo());
            assertEquals("DESTRUC.LES.PIEL.VERRUGA.QUERATOSIS SENI", item0.getDescripcion());
            assertEquals(LocalDate.of(2026, 8, 11), item0.getFecha());
            assertEquals(0, BigDecimal.valueOf(5.13).compareTo(item0.getDebitado()), "Monto debitado del primer item debe ser $5,13");
            assertEquals(0, BigDecimal.valueOf(88363.08).compareTo(item0.getFacturado()), "Monto facturado debe tomarse de amb_liquidado ($88.363,08)");
            assertNull(item0.getMotivoHomologado(), "Excel sin columna 'Motivo de Débito' no debe autocompletar");
            assertFalse(Boolean.TRUE.equals(item0.getMotivoCodigoInvalido()));
            assertTrue(resConId.getColumnasFaltantesArchivo().contains("Motivo de Débito"));
            assertEquals("MATCH_EXACTO", item0.getEstado());

            // Buscar el débito de Espindola Lorena de $748.83
            DebitoConciliadoItemDTO itemEspindola = resConId.getItems().stream()
                    .filter(it -> it.getPaciente() != null && it.getPaciente().contains("ESPINDOLA") && 
                                  it.getDebitado() != null && BigDecimal.valueOf(748.83).compareTo(it.getDebitado()) == 0)
                    .findFirst()
                    .orElse(null);
            assertNotNull(itemEspindola, "Debe existir el débito de Espindola por $748.83");
            assertEquals("MATCH_EXACTO", itemEspindola.getEstado(), "Espindola ($748.83) debe tener MATCH_EXACTO automático");
            assertEquals(espindola.getId(), itemEspindola.getIdAmbLiquidado(), "Debe vincularse a la prestación de Llave de 3 vías");
            assertEquals(0, BigDecimal.valueOf(748.83).compareTo(itemEspindola.getFacturado()), "El facturado debe ser $748.83");
        }

        // Caso 2: Fallback autónomo (sin idCabecera) - debe resolver Galeno y FCE, no NC
        try (FileInputStream fis = new FileInputStream(file)) {
            MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/vnd.ms-excel", fis);
            ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

            assertNotNull(res);
            assertEquals("770", res.getCodigoCobertura());
            assertTrue(res.getNombreCobertura().toUpperCase().contains("GALENO"));
            assertEquals(49, res.getTotalFilasArchivo(), "Galeno debe tener exactamente 49 líneas de débitos");
            assertEquals(0, BigDecimal.valueOf(49250.99).compareTo(res.getTotalDebitadoArchivo()), "Total debitado debe ser $49.250,99");
            assertNotNull(res.getFacturaDetectada());
            assertTrue(res.getFacturaDetectada().contains("1945"));

            assertFalse(res.getItems().isEmpty());
            DebitoConciliadoItemDTO item0 = res.getItems().get(0);
            assertEquals("MATCH_EXACTO", item0.getEstado());

            System.out.println("=== TEST GALENO EXITOSO (CON ID Y FALLBACK) ===");
            System.out.println("Total items Galeno: " + res.getTotalFilasArchivo());
            System.out.println("Monto total debitado: $" + res.getTotalDebitadoArchivo());
            System.out.println("Primer item matcheado: " + item0.getPaciente() + " - $" + item0.getDebitado() + " [" + item0.getEstado() + "]");
        }
    }

    @Test
    public void testConciliacionConNotaDeDebito() throws Exception {
        File file = new File("D:/yanina.domine/Escritorio/detalles de debitos/770 31-1945 6510816.xls");
        if (!file.exists()) return;

        // Crear una Cabecera de tipo ND (Nota de Débito)
        Cabecera ndCab = new Cabecera();
        ndCab.setTipo("ND");
        ndCab.setLetra("A");
        ndCab.setPtovta(31);
        ndCab.setNumero(500);
        ndCab.setCodigoCobertura("770");
        ndCab.setCobertura("GALENO ARGENTINA S.A.");
        ndCab = cabeceraRepository.save(ndCab);

        // Crear una prestación base en amb_liquidado
        AmbLiquidado cachaza = new AmbLiquidado();
        cachaza.setCarnet("017001470215");
        cachaza.setPaciente("CACHAZA ACOSTA FACUNDO GABRIEL");
        cachaza.setFecha(LocalDate.of(2026, 8, 11));
        cachaza.setCodigo("130107");
        cachaza.setDescripcion("DESTRUC.LES.PIEL.VERRUGA.QUERATOSIS SENI");
        cachaza.setTotal(BigDecimal.valueOf(88363.08));
        cachaza.setTotalNeto(BigDecimal.valueOf(88363.08));
        cachaza.setCantidad(1);
        cachaza = ambLiquidadoRepository.save(cachaza);

        // Imputar la prestación a la Nota de Débito
        NotaDeDebito nd = new NotaDeDebito();
        nd.setCabecera(ndCab);
        nd.setPrestacion(cachaza);
        nd.setTipoNd("Refacturacion");
        nd.setImporterefactura(BigDecimal.valueOf(88363.08));
        notaDeDebitoRepository.save(nd);

        try (FileInputStream fis = new FileInputStream(file)) {
            MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/vnd.ms-excel", fis);
            // Conciliar contra la Nota de Débito activa
            ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, ndCab.getId());

            assertNotNull(res);
            assertEquals("770", res.getCodigoCobertura());
            assertEquals("ND A 0031-00000500", res.getFacturaDetectada());

            assertFalse(res.getItems().isEmpty());
            DebitoConciliadoItemDTO item0 = res.getItems().get(0);
            assertEquals("MATCH_EXACTO", item0.getEstado());
            assertEquals(cachaza.getId(), item0.getIdAmbLiquidado());

            System.out.println("=== TEST CONCILIACION NOTA DE DEBITO EXITOSO ===");
            System.out.println("Documento destino: " + res.getFacturaDetectada());
            System.out.println("Prestación vinculada desde ND: " + item0.getDescripcion() + " [" + item0.getEstado() + "]");
        }
    }

    @Test
    public void testSwissMedicalPdf() throws Exception {
        File file = new File("D:/yanina.domine/Escritorio/detalles de debitos/750 30-2235.pdf");
        if (!file.exists()) return;

        try (FileInputStream fis = new FileInputStream(file)) {
            MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/pdf", fis);
            ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

            assertNotNull(res);
            assertEquals("750", res.getCodigoCobertura());
            assertFalse(res.getItems().isEmpty());
            System.out.println("=== TEST SWISS MEDICAL EXITOSO ===");
            System.out.println("Total items Swiss Medical: " + res.getTotalFilasArchivo());
        }
    }

    @Test
    public void testHominisExcel() throws Exception {
        File file = new File("D:/yanina.domine/Escritorio/detalles de debitos/782 31-9487.xls");
        if (!file.exists()) {
            System.out.println("Archivo Hominis no encontrado, salteando...");
            return;
        }

        // Crear Cabecera para factura 31-9487
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9487);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("782");
        cab.setCobertura("MEDICINA PREPAGA HOMINIS S.A.");
        cab = cabeceraRepository.save(cab);

        // Crear prestación en amb_liquidado
        AmbLiquidado prestacion = new AmbLiquidado();
        prestacion.setCabecera(cab);
        prestacion.setCarnet("214444200");
        prestacion.setPaciente("OLIVERA FERNANDA SOLEDAD");
        prestacion.setFecha(LocalDate.of(2026, 9, 3));
        prestacion.setCodigo("080206");
        prestacion.setDescripcion("EVENTRACION HERNIA RECIDIVADA");
        prestacion.setTotal(BigDecimal.valueOf(735944.18));
        prestacion.setTotalNeto(BigDecimal.valueOf(735944.18));
        prestacion.setCantidad(1);
        prestacion.setMedico("SOLARI IGNACIO GERMAN");
        ambLiquidadoRepository.save(prestacion);

        try (FileInputStream fis = new FileInputStream(file)) {
            MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/vnd.ms-excel", fis);
            ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

            assertNotNull(res);
            assertEquals("782", res.getCodigoCobertura());
            assertTrue(res.getNombreCobertura().toUpperCase().contains("HOMINIS"));
            assertEquals(1, res.getTotalFilasArchivo());
            assertEquals(0, BigDecimal.valueOf(62805.65).compareTo(res.getTotalDebitadoArchivo()));
            assertNotNull(res.getFacturaDetectada());
            assertTrue(res.getFacturaDetectada().contains("9487"));

            assertFalse(res.getItems().isEmpty());
            DebitoConciliadoItemDTO item = res.getItems().get(0);
            assertEquals("OLIVERA, FERNANDA SOLEDAD", item.getPaciente());
            assertEquals("214444200", item.getSocio());
            assertEquals("080206", item.getCodigo());
            assertEquals("EVENTRACION HERNIA RECIDIVADA", item.getDescripcion());
            assertEquals(LocalDate.of(2026, 9, 3), item.getFecha());
            assertEquals(0, BigDecimal.valueOf(735944.18).compareTo(item.getFacturado()));
            assertEquals(0, BigDecimal.valueOf(62805.65).compareTo(item.getDebitado()));
            assertNull(item.getMotivoHomologado(), "Excel sin columna 'Motivo de Débito' no debe autocompletar");
            assertFalse(Boolean.TRUE.equals(item.getMotivoCodigoInvalido()));
            assertTrue(res.getColumnasFaltantesArchivo().contains("Motivo de Débito"));
            assertEquals("MATCH_EXACTO", item.getEstado());

            System.out.println("=== TEST HOMINIS EXITOSO ===");
            System.out.println("Paciente: " + item.getPaciente());
            System.out.println("Práctica: " + item.getCodigo() + " - " + item.getDescripcion());
            System.out.println("Estado: " + item.getEstado());
        }
    }

    @Test
    public void testOspiaExcel() throws Exception {
        // 1. Crear Cabecera para factura B 0031-00003782 (OSPIA Código 477)
        Cabecera cab = new Cabecera();
        cab.setLetra("B");
        cab.setPtovta(31);
        cab.setNumero(3782);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("477");
        cab.setCobertura("OSPIA PROVINCIA DE BUENOS AIRES");
        cab = cabeceraRepository.save(cab);

        // 2. Crear prestaciones en amb_liquidado para verificar matching de DNI, Nombre, Fecha y Monto
        AmbLiquidado prestMarinero = new AmbLiquidado();
        prestMarinero.setCabecera(cab);
        prestMarinero.setCarnet("57523494");
        prestMarinero.setPaciente("MARINERO JOAQUIN");
        prestMarinero.setFecha(LocalDate.of(2026, 8, 27));
        prestMarinero.setDescripcion("CONSULTA MEDICA");
        prestMarinero.setTotal(BigDecimal.valueOf(26673.27));
        prestMarinero.setCantidad(1);
        ambLiquidadoRepository.save(prestMarinero);

        AmbLiquidado prestSera = new AmbLiquidado();
        prestSera.setCabecera(cab);
        prestSera.setCarnet("23937659");
        prestSera.setPaciente("SERA CARLOS EDUARDO");
        prestSera.setFecha(LocalDate.of(2026, 8, 29));
        prestSera.setDescripcion("LABORATORIO");
        prestSera.setTotal(BigDecimal.valueOf(4260.00));
        prestSera.setCantidad(1);
        ambLiquidadoRepository.save(prestSera);

        // 3. Generar en memoria la planilla Excel con los 14 débitos de OSPIA 477 31-3782
        byte[] excelBytes;
        try (XSSFWorkbook wb = new XSSFWorkbook()) {
            Sheet sheet = wb.createSheet("Ajuste Facturación");

            // Fila 0: Metadatos con número de factura
            Row r0 = sheet.createRow(0);
            r0.createCell(0).setCellValue("Prestador: CLINICA MODELO DE MORON");
            r0.createCell(1).setCellValue("Factura N°: B-0031-00003782");
            r0.createCell(2).setCellValue("Período facturado: Septiembre 2026");

            // Fila 1: Encabezados de grilla
            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("Práctica");
            r1.createCell(1).setCellValue("Beneficiario");
            r1.createCell(2).setCellValue("Motivo del débito");
            r1.createCell(3).setCellValue("Importe Facturado");
            r1.createCell(4).setCellValue("Importe Debitado");
            r1.createCell(5).setCellValue("Importe Acreditado");

            // Datos basados exactamente en el documento 477 31-3782
            Object[][] itemsData = new Object[][]{
                {"Marinero Joaquin 27/8(Dni 57523494) Pertenece a Deleg. Capital Federal", "", "No pertenece a la delegación", 26218181.49, 26673.27, 0.0},
                {"electrocardiograma en consultorio", "BRUNO, NATALIA YANINA\nD.N.I. 26148793", "Deben descontar coseguro", 26218181.49, 10000.00, 0.0},
                {"Marinero Joaquin 29/8(Dni 57523494) Pertenece a Deleg. Capital Federal", "", "No pertenece a la delegación", 26218181.49, 26673.27, 0.0},
                {"consulta en guardia", "RIOS, LUCAS SANTIAGO\nD.N.I. 59507366", "Deben descontar coseguro", 26218181.49, 12000.00, 0.0},
                {"laboratorio 29/8 debitar coseguro completo", "SERA, CARLOS EDUARDO\nD.N.I. 23937659", "Deben descontar coseguro", 26218181.49, 4260.00, 0.0},
                {"laboratorio 5/9 debitar coseguro completo", "LEGUIZADA, MARIA DE LOS ANGELES\nD.N.I. 24437798", "Deben descontar coseguro", 26218181.49, 17500.00, 0.0},
                {"citologia exfoliativa oncologica", "CHAPARRO, MILENA ILEANA\nD.N.I. 47038740", "Falta informe del estudio", 26218181.49, 34963.75, 0.0},
                {"citologia exfoliativa oncologica", "ARENALES, YARA ANTONELLA\nD.N.I. 48629320", "Falta informe del estudio", 26218181.49, 34963.75, 0.0},
                {"espirometria computarizada", "FORNARI, NORMA BEATRIZ\nD.N.I. 22129687", "Deben descontar coseguro", 26218181.49, 42925.61, 0.0},
                {"tomografia falta planilla de alta complejidad", "RAMIREZ, JORGE AGUSTIN\nD.N.I. 46011863", "Falta documentación", 26218181.49, 80934.83, 0.0},
                {"resonancia falta planilla de alta complejidad", "ALBORNOZ, ROCIO CELESTE\nD.N.I. 36262519", "Falta documentación", 26218181.49, 346265.75, 0.0},
                {"TRANSPORTE", "", "", 0.0, 637160.23, 0.0}, // Fila de transporte a ignorar
                {"tomografia falta planilla de alta complejidad", "SERVI ORTEGA, MARIO JAVIER\nD.N.I. 26923304", "Falta documentación", 26218181.49, 102746.72, 0.0},
                {"resonancia falta planilla de alta complejidad", "VILLAMAYOR, HERNAN JAVIER\nD.N.I. 34463437", "Falta documentación", 26218181.49, 118085.00, 0.0},
                {"gadovist (resonancia)", "ALBORNOZ, ROCIO CELESTE\nD.N.I. 36262519", "Falta documentación", 26218181.49, 515823.00, 0.0},
                {"TOTAL", "", "", 26218181.49, 1373814.95, 0.0} // Fila de total a ignorar
            };

            int rowIdx = 2;
            for (Object[] item : itemsData) {
                Row r = sheet.createRow(rowIdx++);
                r.createCell(0).setCellValue((String) item[0]);
                r.createCell(1).setCellValue((String) item[1]);
                r.createCell(2).setCellValue((String) item[2]);
                r.createCell(3).setCellValue((Double) item[3]);
                r.createCell(4).setCellValue((Double) item[4]);
                r.createCell(5).setCellValue((Double) item[5]);
            }

            try (ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
                wb.write(bos);
                excelBytes = bos.toByteArray();
            }
        }

        // 4. Procesar archivo mediante ConciliacionDebitosService
        MockMultipartFile mf = new MockMultipartFile("archivo", "477 31-3782.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excelBytes);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

        // 5. Validaciones
        assertNotNull(res);
        assertEquals("477", res.getCodigoCobertura(), "El código de cobertura detectado debe ser 477");
        assertTrue(res.getNombreCobertura().toUpperCase().contains("OSPIA"), "El nombre debe corresponder a OSPIA");
        assertEquals(14, res.getTotalFilasArchivo(), "Deben haberse extraído exactamente 14 ítems (excluyendo TRANSPORTE y TOTAL)");
        assertEquals(0, BigDecimal.valueOf(1373814.95).compareTo(res.getTotalDebitadoArchivo()), "El total debitado debe ser exactamente $1.373.814,95");
        assertNotNull(res.getFacturaDetectada());
        assertTrue(res.getFacturaDetectada().contains("3782"), "Debe asociarse a la factura 3782");

        // Validar extracción del primer ítem con DNI fallback desde la práctica (Marinero Joaquín)
        DebitoConciliadoItemDTO item0 = res.getItems().get(0);
        assertEquals("57523494", item0.getSocio(), "DNI de Marinero Joaquin debe extraerse desde la descripción");
        assertTrue(item0.getPaciente().toUpperCase().contains("MARINERO"), "Nombre de Marinero Joaquin debe extraerse");

        // Validar extracción de ítem con DNI y Nombre en celda de beneficiario (Bruno Natalia)
        DebitoConciliadoItemDTO item1 = res.getItems().get(1);
        assertEquals("26148793", item1.getSocio(), "DNI de Bruno Natalia debe ser 26148793");
        assertTrue(item1.getPaciente().toUpperCase().contains("BRUNO"), "Nombre de Bruno Natalia debe limpiarse correctamente");

        // Validar que al menos las 2 prestaciones creadas en H2 hayan matcheado
        assertTrue(res.getCantidadMatcheadas() >= 2, "Debe haber al menos 2 prestaciones matcheadas con éxito");

        System.out.println("=== TEST OSPIA EXITOSO ===");
        System.out.println("Cobertura: " + res.getCodigoCobertura() + " - " + res.getNombreCobertura());
        System.out.println("Factura detectada: " + res.getFacturaDetectada());
        System.out.println("Total ítems válidos: " + res.getTotalFilasArchivo());
        System.out.println("Total debitado: $" + res.getTotalDebitadoArchivo());
        System.out.println("Matcheadas con éxito: " + res.getCantidadMatcheadas());
    }

    @Test
    public void testOspiaPdfEscaneadoReal() throws Exception {
        File file = new File("D:\\yanina.domine\\Escritorio\\Debitos\\detalles de debitos\\477 31-3782.pdf");
        if (!file.exists()) {
            return; // En CI/entorno sin el PDF físico real se omite
        }

        Cabecera cab = new Cabecera();
        cab.setLetra("B");
        cab.setPtovta(31);
        cab.setNumero(3782);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("477");
        cab.setCobertura("OSPIA PROVINCIA DE BUENOS AIRES");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado prestMarinero = new AmbLiquidado();
        prestMarinero.setCabecera(cab);
        prestMarinero.setCarnet("57523494");
        prestMarinero.setPaciente("MARINERO JOAQUIN");
        prestMarinero.setFecha(LocalDate.of(2026, 8, 27));
        prestMarinero.setDescripcion("CONSULTA MEDICA");
        prestMarinero.setTotal(new BigDecimal("26673.27"));
        prestMarinero.setCantidad(1);
        ambLiquidadoRepository.save(prestMarinero);

        AmbLiquidado prestSeira = new AmbLiquidado();
        prestSeira.setCabecera(cab);
        prestSeira.setCarnet("23937659");
        prestSeira.setPaciente("SEIRA CARLOS EDUARDO");
        prestSeira.setFecha(LocalDate.of(2026, 8, 29));
        prestSeira.setDescripcion("LABORATORIO");
        prestSeira.setTotal(new BigDecimal("4260.00"));
        prestSeira.setCantidad(1);
        ambLiquidadoRepository.save(prestSeira);

        byte[] pdfBytes = java.nio.file.Files.readAllBytes(file.toPath());
        MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/pdf", pdfBytes);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals("477", res.getCodigoCobertura());
        assertTrue(res.getNombreCobertura().toUpperCase().contains("OSPIA"));
        assertTrue(res.getFacturaDetectada().contains("0031-00003782"));
        assertEquals(14, res.getTotalFilasArchivo(), "Deben conciliarse los 14 ítems debitados del PDF escaneado");
        assertEquals(14, res.getItems().size());
        assertEquals(0, new BigDecimal("1373814.95").compareTo(res.getTotalDebitadoArchivo()));
        assertTrue(res.getCantidadMatcheadas() >= 2, "Marinero y Seira deben matchear contra amb_liquidado");
    }

    @Test
    public void testMedicusObservacionesRespetadas() throws Exception {
        // 1. Crear cabecera y prestaciones de prueba
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(1948);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("461");
        cab.setCobertura("MEDICUS");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado p1 = new AmbLiquidado();
        p1.setCabecera(cab);
        p1.setCarnet("16725332000");
        p1.setPaciente("IMPERIAL ARUNA VALENTINA");
        p1.setFecha(LocalDate.of(2026, 8, 22));
        p1.setCodigo("5370");
        p1.setDescripcion("Consulta Médica");
        p1.setTotal(BigDecimal.valueOf(10000.00));
        p1.setTotalNeto(BigDecimal.valueOf(10000.00));
        p1.setCantidad(1);
        ambLiquidadoRepository.save(p1);

        AmbLiquidado p2 = new AmbLiquidado();
        p2.setCabecera(cab);
        p2.setCarnet("15493162001");
        p2.setPaciente("DELGADO MARIA MERCEDES");
        p2.setFecha(LocalDate.of(2026, 7, 30));
        p2.setCodigo("12343030");
        p2.setDescripcion("Angiotomografia");
        p2.setTotal(BigDecimal.valueOf(393044.54));
        p2.setTotalNeto(BigDecimal.valueOf(393044.54));
        p2.setCantidad(1);
        ambLiquidadoRepository.save(p2);

        // 2. Generar Excel Medicus simulado
        byte[] excelBytes;
        try (XSSFWorkbook wb = new XSSFWorkbook()) {
            Sheet sheet = wb.createSheet("LIQ_MEDICUS");

            Row r0 = sheet.createRow(0);
            r0.createCell(0).setCellValue("REPORTE DE LIQUIDACION DE UN COMPROBANTE");

            Row rHeader = sheet.createRow(4);
            rHeader.createCell(5).setCellValue("FECHA PRESTAC.");
            rHeader.createCell(7).setCellValue("AFILIADO");
            rHeader.createCell(8).setCellValue("APELLIDO Y NOMBRE");
            rHeader.createCell(9).setCellValue("NOMENCLADOR PRESTADOR");
            rHeader.createCell(10).setCellValue("NOMBRE PRESTACION");
            rHeader.createCell(20).setCellValue("IMP.PRESENTADO");
            rHeader.createCell(22).setCellValue("DIFERENCIA");
            rHeader.createCell(24).setCellValue("OBSERVACIONES");

            // Fila 1: Sin observaciones (celda vacía)
            Row r1 = sheet.createRow(6);
            r1.createCell(2).setCellValue("A-0031-00001948");
            r1.createCell(5).setCellValue(20260822);
            r1.createCell(7).setCellValue("16725332000");
            r1.createCell(8).setCellValue("IMPERIAL, ARUNA VALENTINA");
            r1.createCell(9).setCellValue("5370");
            r1.createCell(10).setCellValue("Consulta Médica");
            r1.createCell(20).setCellValue(10000.00);
            r1.createCell(22).setCellValue(500.00);
            // r1.createCell(24) queda vacía / null

            // Fila 2: Con observación específica "vasos intra y extra craneales"
            Row r2 = sheet.createRow(7);
            r2.createCell(2).setCellValue("A-0031-00001948");
            r2.createCell(5).setCellValue(20260730);
            r2.createCell(7).setCellValue("15493162001");
            r2.createCell(8).setCellValue("DELGADO, MARIA MERCEDES");
            r2.createCell(9).setCellValue("12343030");
            r2.createCell(10).setCellValue("ANGIOTOMOGRAFIA (ANGIOTAC)");
            r2.createCell(20).setCellValue(393044.54);
            r2.createCell(22).setCellValue(4888.02);
            r2.createCell(24).setCellValue("vasos intra y extra craneales");

            // Fila 3: Prestación liquidada/aprobada al 100% sin débito (DIFERENCIA = 0.00) -> Debe ser excluida
            Row r3 = sheet.createRow(8);
            r3.createCell(2).setCellValue("A-0031-00001948");
            r3.createCell(5).setCellValue(20260730);
            r3.createCell(7).setCellValue("12504102005");
            r3.createCell(8).setCellValue("VILLAVICENCIO A., VIVIANA E.");
            r3.createCell(9).setCellValue("420104");
            r3.createCell(10).setCellValue("CONSULTA DE GUARDIA");
            r3.createCell(20).setCellValue(15000.00);
            r3.createCell(22).setCellValue(0.00); // Sin débito

            try (ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
                wb.write(bos);
                excelBytes = bos.toByteArray();
            }
        }

        // 3. Procesar archivo
        MockMultipartFile mf = new MockMultipartFile("archivo", "461 31-1948.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excelBytes);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

        // 4. Verificaciones
        assertNotNull(res);
        assertEquals(2, res.getItems().size());

        DebitoConciliadoItemDTO itemVacio = res.getItems().get(0);
        assertNull(itemVacio.getComentarios(), "La fila sin observaciones no debe tener comentarios seteados (no debe autocompletar con 'Débito Medicus')");
        assertNull(itemVacio.getMotivoHomologado(), "No debe inventar motivo si no hay motivo en el archivo");

        DebitoConciliadoItemDTO itemConObs = res.getItems().get(1);
        assertEquals("vasos intra y extra craneales", itemConObs.getComentarios(), "La fila con observación debe mantener exactamente 'vasos intra y extra craneales'");
        assertNull(itemConObs.getMotivoHomologado(), "No debe inventar motivo a partir de una nota clínica/anatómica");

        System.out.println("=== TEST MEDICUS OBSERVACIONES RESPETADAS EXITOSO ===");
        System.out.println("Item 1 Comentarios: " + itemVacio.getComentarios());
        System.out.println("Item 2 Comentarios: " + itemConObs.getComentarios());
    }

    @Test
    public void testOsdeCsv() throws Exception {
        // 1. Crear Cabecera para Factura A 0031-00008856 (OSDE Código 443)
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(8856);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("443");
        cab.setCobertura("OSDE");
        cab = cabeceraRepository.save(cab);

        // 2. Crear las 3 prestaciones médicas correspondientes en amb_liquidado
        AmbLiquidado p1 = new AmbLiquidado();
        p1.setCabecera(cab);
        p1.setCarnet("62283148702");
        p1.setPaciente("MIGUEL ANGEL TRICARICO");
        p1.setFecha(LocalDate.of(2025, 7, 8));
        p1.setCodigo("341063");
        p1.setDescripcion("RMN COLUMNA LUMBO-SACRA.");
        p1.setTotal(BigDecimal.valueOf(134436.24));
        p1.setCantidad(1);
        ambLiquidadoRepository.save(p1);

        AmbLiquidado p2 = new AmbLiquidado();
        p2.setCabecera(cab);
        p2.setCarnet("61275537001");
        p2.setPaciente("ALICIA PADUNOBURR");
        p2.setFecha(LocalDate.of(2025, 8, 18));
        p2.setCodigo("341010");
        p2.setDescripcion("TOMOGRAFIA TORACICA");
        p2.setTotal(BigDecimal.valueOf(145385.71));
        p2.setCantidad(1);
        ambLiquidadoRepository.save(p2);

        AmbLiquidado p3 = new AmbLiquidado();
        p3.setCabecera(cab);
        p3.setCarnet("62177180401");
        p3.setPaciente("CATALINA LILIANA MARCON");
        p3.setFecha(LocalDate.of(2025, 8, 1));
        p3.setCodigo("341001");
        p3.setDescripcion("TOMOGRAFIA CEREBRAL");
        p3.setTotal(BigDecimal.valueOf(124182.35));
        p3.setCantidad(1);
        ambLiquidadoRepository.save(p3);

        // 3. Obtener el archivo CSV real o contenido idéntico
        byte[] csvBytes;
        File fileReal = new File("D:/yanina.domine/Escritorio/detalles de debitos/443 31-8856.csv");
        if (fileReal.exists()) {
            try (FileInputStream fis = new FileInputStream(fileReal)) {
                csvBytes = fis.readAllBytes();
            }
        } else {
            String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
                "4412897313,404004.30,404004.30,404004.32,03/12/2025,09/12/2025,1398317040,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62283148702,MIGUEL ANGEL TRICARICO,2 310,GRAVADO,NO,08/07/2025,1341063,1341063,RMN COLUMNA LUMBO-SACRA.,,,1,A,,,77645,APROBADO,,,134436.24,134436.25,-.01,.00,,,,,341063,000000,376742051,\n" +
                "4412897313,404004.30,404004.30,404004.32,03/12/2025,09/12/2025,1398317044,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,61275537001,ALICIA PADUNOBURR,2 210,GRAVADO,NO,18/08/2025,1341010,1341010,TOMOGRAFIA TORACICA,,,1,A,,,781698,APROBADO,,,145385.71,145385.71,.00,.00,,,,,341010,000000,376742055,\n" +
                "4412897313,404004.30,404004.30,404004.32,03/12/2025,09/12/2025,1398317042,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62177180401,CATALINA LILIANA MARCON,2 210,GRAVADO,NO,01/08/2025,1341001,1341001,TOMOGRAFIA CEREBRAL,,,1,A,,,535317,APROBADO,,,124182.35,124182.36,-.01,.00,,,,,341001,000000,376742053,\n";
            csvBytes = csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        }

        // 4. Test directo del parser para validar extracción de ambos códigos (Nacional y PAH de OSDE)
        DebitoDocumentoExtraidoDTO docExtraido = osdeExcelParser.parsear("443 31-8856.csv", new ByteArrayInputStream(csvBytes));
        assertNotNull(docExtraido);
        assertEquals("443", docExtraido.getCodigoCoberturaDetectada());
        assertEquals("OSDE", docExtraido.getNombreCoberturaDetectada());
        assertEquals(3, docExtraido.getItems().size());
        DebitoItemExtraidoDTO itemExtraido0 = docExtraido.getItems().get(0);
        assertEquals("341063", itemExtraido0.getCodigo(), "Código debe ser el nomenclador nacional 341063");
        assertEquals("1341063", itemExtraido0.getCodigoPrestador(), "Código prestador debe ser el PAH de OSDE 1341063");

        // 5. Procesar con ConciliacionDebitosService
        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-8856.csv", "text/csv", csvBytes);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

        // 6. Validaciones del resultado (ninguna de las 3 filas tiene débito > 0, por lo que no se envían al modal)
        assertNotNull(res);
        assertEquals("443", res.getCodigoCobertura(), "Debe detectar código de cobertura 443");
        assertTrue(res.getNombreCobertura().toUpperCase().contains("OSDE"), "El nombre debe ser OSDE");
        assertEquals(0, res.getTotalFilasArchivo(), "No debe incluir filas aprobadas sin débito (DIFERENCIA <= 0)");
        assertNotNull(res.getFacturaDetectada());
        assertTrue(res.getFacturaDetectada().contains("8856"), "Debe asociar a la factura 8856");
        assertEquals(0, res.getCantidadMatcheadas(), "Las filas no debitadas no se deben matchear");

        System.out.println("=== TEST OSDE CSV EXITOSO ===");
        System.out.println("Cobertura: " + res.getCodigoCobertura() + " - " + res.getNombreCobertura());
        System.out.println("Factura detectada: " + res.getFacturaDetectada());
        System.out.println("Filas debitadas: " + res.getTotalFilasArchivo() + ", Matcheadas: " + res.getCantidadMatcheadas());
    }

    @Test
    public void testOsdeExcel() throws Exception {
        // 1. Generar planilla Excel (.xlsx) con datos de OSDE 443 incluyendo un débito
        byte[] excelBytes;
        try (XSSFWorkbook wb = new XSSFWorkbook()) {
            Sheet sheet = wb.createSheet("Liquidacion OSDE");

            // Fila 0: Encabezados estándar de OSDE
            Row r0 = sheet.createRow(0);
            r0.createCell(0).setCellValue("TRAMITE");
            r0.createCell(11).setCellValue("AFILIADO");
            r0.createCell(12).setCellValue("NOMBRE AFILIADO");
            r0.createCell(16).setCellValue("FECHA CONSUMO");
            r0.createCell(17).setCellValue("PRESTACION MEDICAMENTO PAH");
            r0.createCell(19).setCellValue("NOMBRE");
            r0.createCell(27).setCellValue("ESTADO ITEM");
            r0.createCell(28).setCellValue("MOTIVO");
            r0.createCell(30).setCellValue("IMPORTE FACTURADO");
            r0.createCell(31).setCellValue("IMPORTE LIQUIDADO");
            r0.createCell(32).setCellValue("DIFERENCIA");
            r0.createCell(38).setCellValue("COD.CIRUGIA/ANESTESIA");

            // Fila 1: Ítem con débito por documentación faltante
            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("4412897399");
            r1.createCell(11).setCellValue("65432109801");
            r1.createCell(12).setCellValue("GONZALEZ MARIA LAURA");
            r1.createCell(16).setCellValue("15/09/2025");
            r1.createCell(17).setCellValue("1341010");
            r1.createCell(19).setCellValue("TOMOGRAFIA TORACICA");
            r1.createCell(27).setCellValue("DEBITADO");
            r1.createCell(28).setCellValue("Falta orden médica autorizada");
            r1.createCell(30).setCellValue(145000.00);
            r1.createCell(31).setCellValue(0.00);
            r1.createCell(32).setCellValue(145000.00); // Débito de $145.000
            r1.createCell(38).setCellValue("341010");

            // Fila 2: Ítem aprobado sin débito
            Row r2 = sheet.createRow(2);
            r2.createCell(0).setCellValue("4412897399");
            r2.createCell(11).setCellValue("65432109802");
            r2.createCell(12).setCellValue("GONZALEZ PEDRO");
            r2.createCell(16).setCellValue("16/09/2025");
            r2.createCell(17).setCellValue("1341063");
            r2.createCell(19).setCellValue("RMN COLUMNA LUMBO-SACRA");
            r2.createCell(27).setCellValue("APROBADO");
            r2.createCell(28).setCellValue("");
            r2.createCell(30).setCellValue(134000.00);
            r2.createCell(31).setCellValue(134000.00);
            r2.createCell(32).setCellValue(0.00);
            r2.createCell(38).setCellValue("341063");

            try (ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
                wb.write(bos);
                excelBytes = bos.toByteArray();
            }
        }

        // 2. Test directo del parser sobre el Excel generado
        DebitoDocumentoExtraidoDTO docExcel = osdeExcelParser.parsear("443 31-9999.xlsx", new ByteArrayInputStream(excelBytes));
        assertNotNull(docExcel);
        assertEquals("443", docExcel.getCodigoCoberturaDetectada());
        assertEquals(2, docExcel.getItems().size());
        DebitoItemExtraidoDTO itemEx0 = docExcel.getItems().get(0);
        assertEquals("65432109801", itemEx0.getSocio());
        assertEquals("341010", itemEx0.getCodigo());
        assertEquals("1341010", itemEx0.getCodigoPrestador());
        assertEquals(0, BigDecimal.valueOf(145000.00).compareTo(itemEx0.getDebitado()));
        assertEquals("Falta orden médica autorizada", itemEx0.getMotivoTexto());

        // 3. Procesar archivo Excel con conciliacionService
        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9999.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excelBytes);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

        // 4. Validaciones (solo la fila con débito > 0 debe incluirse en el resumen de conciliación)
        assertNotNull(res);
        assertEquals("443", res.getCodigoCobertura());
        assertEquals(1, res.getTotalFilasArchivo(), "Solo debe incluir la prestación efectivamente debitada");
        assertEquals(0, BigDecimal.valueOf(145000.00).compareTo(res.getTotalDebitadoArchivo()), "El total debitado debe ser $145.000");

        DebitoConciliadoItemDTO itemDebitado = res.getItems().get(0);
        assertEquals("65432109801", itemDebitado.getSocio());
        assertEquals("341010", itemDebitado.getCodigo());
        assertEquals(0, BigDecimal.valueOf(145000.00).compareTo(itemDebitado.getDebitado()));
        assertTrue(itemDebitado.getMotivoOriginal() != null && itemDebitado.getMotivoOriginal().contains("Falta orden"));
        assertNull(itemDebitado.getComentarios(), "No debe completar Comentario Débito con metadatos si el archivo no tiene columna de comentarios");

        System.out.println("=== TEST OSDE EXCEL EXITOSO ===");
        System.out.println("Filas totales: " + res.getTotalFilasArchivo() + ", Débito total: $" + res.getTotalDebitadoArchivo());
    }

    @Test
    public void testOsdePdf() throws Exception {
        // 1. Validar que la factoría resuelva OsdePdfParser para nombres con 443 y extensión .pdf
        com.debitos.backend.service.importacion.DebitoFileParser parser = parserFactory.obtenerParser("443 31-1937.pdf", new byte[0]);
        assertNotNull(parser);
        assertTrue(parser instanceof com.debitos.backend.service.importacion.OsdePdfParser);

        // 2. Si el archivo real 443 31-1937.pdf existe, extraer y validar estructura
        File realPdf = new File("D:/yanina.domine/Escritorio/detalles de debitos/443 31-1937.pdf");
        if (realPdf.exists()) {
            // Extraer las primeras 5 páginas para una verificación rápida y completa
            try (org.apache.pdfbox.pdmodel.PDDocument docOriginal = org.apache.pdfbox.Loader.loadPDF(realPdf);
                 org.apache.pdfbox.pdmodel.PDDocument docSample = new org.apache.pdfbox.pdmodel.PDDocument()) {

                int paginasMuestra = Math.min(5, docOriginal.getNumberOfPages());
                for (int i = 0; i < paginasMuestra; i++) {
                    docSample.addPage(docOriginal.getPage(i));
                }

                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                docSample.save(bos);
                byte[] samplePdfBytes = bos.toByteArray();

                DebitoDocumentoExtraidoDTO docExtraido = osdePdfParser.parsear("443 31-1937.pdf", new ByteArrayInputStream(samplePdfBytes));
                assertNotNull(docExtraido);
                assertEquals("443", docExtraido.getCodigoCoberturaDetectada());
                assertEquals("OSDE", docExtraido.getNombreCoberturaDetectada());
                assertEquals(31, docExtraido.getFacturaPtoVtaDetectado());
                assertEquals(1937, docExtraido.getFacturaNumeroDetectado());
                assertTrue(docExtraido.getItems().size() > 20, "Deben haberse extraído más de 20 ítems en 5 páginas");

                DebitoItemExtraidoDTO item0 = docExtraido.getItems().get(0);
                assertEquals("19218512101", item0.getSocio());
                assertEquals("CLAUDIO MIGUEL DEGIOVANNI", item0.getPaciente());
                assertEquals(LocalDate.of(2026, 8, 14), item0.getFecha());
                assertEquals("000171", item0.getCodigo());
                assertEquals("1000171", item0.getCodigoPrestador());
                assertEquals(0, BigDecimal.valueOf(2936.36).compareTo(item0.getFacturado()));
                assertEquals(0, BigDecimal.valueOf(2936.36).compareTo(item0.getAbonado()));

                System.out.println("=== TEST OSDE PDF EXITOSO ===");
                System.out.println("Páginas analizadas: " + paginasMuestra);
                System.out.println("Ítems extraídos: " + docExtraido.getItems().size());
                System.out.println("Factura detectada: " + docExtraido.getFacturaTipoDetectada() + " " + docExtraido.getFacturaLetraDetectada() + " " + docExtraido.getFacturaPtoVtaDetectado() + "-" + docExtraido.getFacturaNumeroDetectado());
            }
        }
    }

    @Test
    public void testOsdeCsvCarlosSoliaItemFacturado() throws Exception {
        // Validar que el parser de OSDE mapee IMPORTE FACTURADO individual de cada línea
        // y NO el total del comprobante (74040432.34)
        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4413201883,74040432.34,74040432.34,71439958.33,01/09/2026,04/09/2026,1572373038,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,61577663802,CARLOS SOLIA,2 310,GRAVADO,NO,07/08/2026,MMINYPE CK,1930000,MATERIAL DESCARTABLE,,,1,A,,,,RECHAZADO,Prestacion/Concepto y Cantidad incluida en Modulo,,59453.00,.00,59453.00,.00,,,,,MMINYPE CK,000000,424028260,\n" +
            "4413201883,74040432.34,74040432.34,71439958.33,01/09/2026,04/09/2026,1572373039,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,61577663802,CARLOS SOLIA,2 310,GRAVADO,NO,07/08/2026,MMANSP CK,1930000,MATERIAL DESCARTABLE,,,1,A,,,,RECHAZADO,Prestacion/Concepto y Cantidad incluida en Modulo,,29955.00,.00,29955.00,.00,,,,,MMANSP CK,000000,424028261,\n";

        byte[] csvBytes = csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        DebitoDocumentoExtraidoDTO docExtraido = osdeExcelParser.parsear("443 31-1938.csv", new ByteArrayInputStream(csvBytes));

        assertNotNull(docExtraido);
        assertEquals(2, docExtraido.getItems().size());

        DebitoItemExtraidoDTO item0 = docExtraido.getItems().get(0);
        assertEquals("CARLOS SOLIA", item0.getPaciente());
        assertEquals("MMINYPE CK", item0.getCodigo());
        assertEquals(0, BigDecimal.valueOf(59453.00).compareTo(item0.getFacturado()), "El facturado debe ser 59453.00 y NO el lote de 74040432.34");
        assertEquals(0, BigDecimal.valueOf(59453.00).compareTo(item0.getDebitado()), "El debitado debe ser 59453.00");

        DebitoItemExtraidoDTO item1 = docExtraido.getItems().get(1);
        assertEquals("CARLOS SOLIA", item1.getPaciente());
        assertEquals("MMANSP CK", item1.getCodigo());
        assertEquals(0, BigDecimal.valueOf(29955.00).compareTo(item1.getFacturado()), "El facturado debe ser 29955.00 y NO el lote de 74040432.34");
        assertEquals(0, BigDecimal.valueOf(29955.00).compareTo(item1.getDebitado()), "El debitado debe ser 29955.00");

        // Si el archivo completo existe en disco, validar además que ningún ítem quede con 74040432.34 como facturado
        File realCsv = new File("D:/yanina.domine/Escritorio/detalles de debitos/443 31-1938.csv");
        if (realCsv.exists()) {
            try (FileInputStream fis = new FileInputStream(realCsv)) {
                DebitoDocumentoExtraidoDTO docReal = osdeExcelParser.parsear("443 31-1938.csv", fis);
                assertNotNull(docReal);
                assertTrue(docReal.getItems().size() > 50);
                for (DebitoItemExtraidoDTO it : docReal.getItems()) {
                    assertNotEquals(0, BigDecimal.valueOf(74040432.34).compareTo(it.getFacturado()),
                        "Ningún ítem individual debe tener el total de lote 74040432.34 como facturado");
                }
            }
        }
    }

    @Test
    public void testSancorMedicamentosNoProrrateanIndebidamente() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("B");
        cab.setPtovta(30);
        cab.setNumero(4433);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("405");
        cab = cabeceraRepository.save(cab);

        // Crear Sevorane ($70396.78 facturado en BD)
        AmbLiquidado sevorane = new AmbLiquidado();
        sevorane.setCabecera(cab);
        sevorane.setCarnet("243005600");
        sevorane.setPaciente("QUIROGA FACUNDO JOSE");
        sevorane.setFecha(LocalDate.of(2026, 8, 7));
        sevorane.setCodigo("M046349");
        sevorane.setDescripcion("SEVORANE");
        sevorane.setGrupo("MEDICAMENTOS - KAIROS");
        sevorane.setTotal(BigDecimal.valueOf(70396.78));
        sevorane.setTotalNeto(BigDecimal.valueOf(63707.49));
        sevorane.setCantidad(33);
        sevorane = ambLiquidadoRepository.save(sevorane);

        // Crear Ketorolac ($10162.02 facturado en BD)
        AmbLiquidado ketorolac = new AmbLiquidado();
        ketorolac.setCabecera(cab);
        ketorolac.setCarnet("243005600");
        ketorolac.setPaciente("QUIROGA FACUNDO JOSE");
        ketorolac.setFecha(LocalDate.of(2026, 8, 7));
        ketorolac.setCodigo("M0130114");
        ketorolac.setDescripcion("KETOROLAC CELTYC");
        ketorolac.setGrupo("MEDICAMENTOS - KAIROS");
        ketorolac.setTotal(BigDecimal.valueOf(10162.02));
        ketorolac.setTotalNeto(BigDecimal.valueOf(9196.40));
        ketorolac.setCantidad(2);
        ketorolac = ambLiquidadoRepository.save(ketorolac);

        // Crear Ondansetron ($80982.05 facturado en BD)
        AmbLiquidado ondansetron = new AmbLiquidado();
        ondansetron.setCabecera(cab);
        ondansetron.setCarnet("243005600");
        ondansetron.setPaciente("QUIROGA FACUNDO JOSE");
        ondansetron.setFecha(LocalDate.of(2026, 8, 7));
        ondansetron.setCodigo("ODNSTN CLT");
        ondansetron.setDescripcion("ONDANSETRON 8MG CELTYC");
        ondansetron.setGrupo("MEDICAMENTOS NO KAIROS");
        ondansetron.setTotal(BigDecimal.valueOf(80982.05));
        ondansetron.setTotalNeto(BigDecimal.valueOf(73286.92));
        ondansetron.setCantidad(1);
        ondansetron = ambLiquidadoRepository.save(ondansetron);

        // Crear Derecho quirúrgico ($251167.59 en BD)
        AmbLiquidado derQuirurgico = new AmbLiquidado();
        derQuirurgico.setCabecera(cab);
        derQuirurgico.setCarnet("243005600");
        derQuirurgico.setPaciente("QUIROGA FACUNDO JOSE");
        derQuirurgico.setFecha(LocalDate.of(2026, 8, 7));
        derQuirurgico.setCodigo("518804");
        derQuirurgico.setDescripcion("DERECHO QUIRURGICO HASTA 1 HORA");
        derQuirurgico.setTotal(BigDecimal.valueOf(251167.59));
        derQuirurgico.setCantidad(1);
        derQuirurgico = ambLiquidadoRepository.save(derQuirurgico);

        // Simular importación de débito
        File sancorFile = new File("D:/yanina.domine/Escritorio/Debitos/detalles de debitos/405 30-4433.xlsx");
        if (sancorFile.exists()) {
            try (FileInputStream fis = new FileInputStream(sancorFile)) {
                MockMultipartFile mf = new MockMultipartFile("archivo", sancorFile.getName(),
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fis);
                ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

                assertNotNull(res);

                // 1. Ketorolac DEBE matchear 1 a 1 como MATCH_EXACTO con su ID real y NO con 518804
                DebitoConciliadoItemDTO itemKetorolac = res.getItems().stream()
                        .filter(i -> i.getCodigo() != null && i.getCodigo().contains("00061306"))
                        .findFirst()
                        .orElse(null);
                assertNotNull(itemKetorolac, "El débito de Ketorolac debe existir en el resumen");
                assertEquals("MATCH_EXACTO", itemKetorolac.getEstado(), "Ketorolac debe ser MATCH_EXACTO");
                assertEquals(ketorolac.getId(), itemKetorolac.getIdAmbLiquidado(), "Ketorolac debe asociarse al ID de Ketorolac en BD");
                assertNotEquals(derQuirurgico.getId(), itemKetorolac.getIdAmbLiquidado(), "Ketorolac NO debe asociarse al derecho quirúrgico 518804");

                // 2. Ondansetron DEBE matchear 1 a 1 como MATCH_EXACTO
                DebitoConciliadoItemDTO itemOndansetron = res.getItems().stream()
                        .filter(i -> i.getPaciente() != null && i.getPaciente().toUpperCase().contains("QUIROGA") &&
                                     i.getCodigo() != null && i.getCodigo().contains("00060791"))
                        .findFirst()
                        .orElse(null);
                assertNotNull(itemOndansetron, "El débito de Ondansetron de Quiroga debe existir");
                assertEquals("MATCH_EXACTO", itemOndansetron.getEstado(), "Ondansetron debe ser MATCH_EXACTO");
                assertEquals(ondansetron.getId(), itemOndansetron.getIdAmbLiquidado(), "Ondansetron debe asociarse al ID de Ondansetron en BD");

                // 3. Sevorane (débito parcial por exceso) no debe prorrotear sobre todos los medicamentos
                DebitoConciliadoItemDTO itemSevorane = res.getItems().stream()
                        .filter(i -> i.getCodigo() != null && i.getCodigo().contains("00050933"))
                        .findFirst()
                        .orElse(null);
                assertNotNull(itemSevorane, "El débito de Sevorane debe existir");
                assertNotEquals("MATCH_PRORRATEO", itemSevorane.getEstado(), "Sevorane NO debe activar prorrateo global sobre otros medicamentos");
                if (itemSevorane.getCandidataRecomendada() != null) {
                    assertEquals(sevorane.getId(), itemSevorane.getCandidataRecomendada().getIdAmbLiquidado(),
                            "La candidata recomendada de Sevorane debe ser la prestación de Sevorane");
                }
            }
        }
    }

    @Test
    public void testMatchPacienteNombreInvertido() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9937);
        cab.setTipo("FCE");
        cab.setCodigoCobertura("443");
        cab = cabeceraRepository.save(cab);

        // 1. Caso real 443 31-1937: GIMENEZ MARIA CECILIA con carnet interno diferente al de OSDE
        AmbLiquidado prestGimenez = new AmbLiquidado();
        prestGimenez.setCabecera(cab);
        prestGimenez.setCarnet("226-23139");
        prestGimenez.setPaciente("GIMENEZ MARIA CECILIA");
        prestGimenez.setFecha(LocalDate.of(2026, 8, 12));
        prestGimenez.setCodigo("420266");
        prestGimenez.setDescripcion("CONSULTA GUARDIA");
        prestGimenez.setTotal(BigDecimal.valueOf(23519.42));
        prestGimenez.setTotalNeto(BigDecimal.valueOf(23519.42));
        prestGimenez.setCantidad(1);
        prestGimenez = ambLiquidadoRepository.save(prestGimenez);

        // Homónimo de apellido en la misma fecha con mismo código e importe (no debe confundirse)
        AmbLiquidado prestOtroGimenez = new AmbLiquidado();
        prestOtroGimenez.setCabecera(cab);
        prestOtroGimenez.setCarnet("60404295602");
        prestOtroGimenez.setPaciente("GIMENEZ LUIS ALBERTO");
        prestOtroGimenez.setFecha(LocalDate.of(2026, 8, 12));
        prestOtroGimenez.setCodigo("420266");
        prestOtroGimenez.setDescripcion("CONSULTA GUARDIA");
        prestOtroGimenez.setTotal(BigDecimal.valueOf(23519.42));
        prestOtroGimenez.setTotalNeto(BigDecimal.valueOf(23519.42));
        prestOtroGimenez.setCantidad(1);
        prestOtroGimenez = ambLiquidadoRepository.save(prestOtroGimenez);

        // 2. Caso con partículas (DE LA)
        AmbLiquidado prestParticulas = new AmbLiquidado();
        prestParticulas.setCabecera(cab);
        prestParticulas.setCarnet("111-22222");
        prestParticulas.setPaciente("DE LA TORRE, JUAN PABLO");
        prestParticulas.setFecha(LocalDate.of(2026, 8, 12));
        prestParticulas.setCodigo("420101");
        prestParticulas.setDescripcion("CONSULTA EN CONSULTORIO");
        prestParticulas.setTotal(BigDecimal.valueOf(21949.79));
        prestParticulas.setTotalNeto(BigDecimal.valueOf(21949.79));
        prestParticulas.setCantidad(1);
        prestParticulas = ambLiquidadoRepository.save(prestParticulas);

        // 3. Caso con apellidos compuestos
        AmbLiquidado prestCompuesto = new AmbLiquidado();
        prestCompuesto.setCabecera(cab);
        prestCompuesto.setCarnet("333-44444");
        prestCompuesto.setPaciente("CASTRO GIMENEZ PIA HELENA");
        prestCompuesto.setFecha(LocalDate.of(2026, 8, 12));
        prestCompuesto.setCodigo("340201");
        prestCompuesto.setDescripcion("RX CRANEO");
        prestCompuesto.setTotal(BigDecimal.valueOf(8370.67));
        prestCompuesto.setTotalNeto(BigDecimal.valueOf(8370.67));
        prestCompuesto.setCantidad(1);
        prestCompuesto = ambLiquidadoRepository.save(prestCompuesto);

        // 4. Caso con segundo nombre omitido en el archivo
        AmbLiquidado prestSegundoNombre = new AmbLiquidado();
        prestSegundoNombre.setCabecera(cab);
        prestSegundoNombre.setCarnet("555-66666");
        prestSegundoNombre.setPaciente("FERNANDEZ SOFIA VALENTINA");
        prestSegundoNombre.setFecha(LocalDate.of(2026, 8, 12));
        prestSegundoNombre.setCodigo("180106");
        prestSegundoNombre.setDescripcion("ECOGRAFIA MAMARIA");
        prestSegundoNombre.setTotal(BigDecimal.valueOf(23395.30));
        prestSegundoNombre.setTotalNeto(BigDecimal.valueOf(23395.30));
        prestSegundoNombre.setCantidad(1);
        prestSegundoNombre = ambLiquidadoRepository.save(prestSegundoNombre);

        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572357694,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,60918270502,MARIA CECILIA GIMENEZ,2 210,EXENTO,NO,12/08/2026,420266,1420266,CONSULTA DE GUARDIA,,,1,A,,,879993,RECHAZADO,Debito de prueba,,23519.42,.00,23519.42,.00,,,,,420266,000000,424410298,\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572357695,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,99999999901,JUAN PABLO DE LA TORRE,2 210,EXENTO,NO,12/08/2026,420101,1420101,CONSULTA EN CONSULTORIO,,,1,A,,,879994,RECHAZADO,Debito de prueba,,21949.79,.00,21949.79,.00,,,,,420101,000000,424410299,\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572357696,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,88888888801,PIA HELENA CASTRO GIMENEZ,2 210,EXENTO,NO,12/08/2026,340201,1340201,RX CRANEO,,,1,A,,,879995,RECHAZADO,Debito de prueba,,8370.67,.00,8370.67,.00,,,,,340201,000000,424410300,\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572357697,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,77777777701,VALENTINA FERNANDEZ,2 210,EXENTO,NO,12/08/2026,180106,1180106,ECOGRAFIA MAMARIA,,,1,A,,,879996,RECHAZADO,Debito de prueba,,23395.30,.00,23395.30,.00,,,,,180106,000000,424410301,\n";

        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9937.csv", "text/csv",
                csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(4, res.getItems().size());
        assertEquals(4, res.getCantidadMatcheadas(), "Los 4 casos de nombres invertidos/variantes deben matchear exactamente");
        assertEquals(0, res.getCantidadPendientes());

        DebitoConciliadoItemDTO itemGimenez = res.getItems().get(0);
        assertEquals("MATCH_EXACTO", itemGimenez.getEstado());
        assertEquals(prestGimenez.getId(), itemGimenez.getIdAmbLiquidado(), "Debe matchear a GIMENEZ MARIA CECILIA y no al homónimo de apellido");
        assertNotEquals(prestOtroGimenez.getId(), itemGimenez.getIdAmbLiquidado());

        DebitoConciliadoItemDTO itemParticulas = res.getItems().get(1);
        assertEquals("MATCH_EXACTO", itemParticulas.getEstado());
        assertEquals(prestParticulas.getId(), itemParticulas.getIdAmbLiquidado());

        DebitoConciliadoItemDTO itemCompuesto = res.getItems().get(2);
        assertEquals("MATCH_EXACTO", itemCompuesto.getEstado());
        assertEquals(prestCompuesto.getId(), itemCompuesto.getIdAmbLiquidado());

        DebitoConciliadoItemDTO itemSegundoNombre = res.getItems().get(3);
        assertEquals("MATCH_EXACTO", itemSegundoNombre.getEstado());
        assertEquals(prestSegundoNombre.getId(), itemSegundoNombre.getIdAmbLiquidado());
    }

    @Test
    public void testSugerenciasMismaFacturaConNombreInvertidoYFechaDiscrepante() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9938);
        cab.setTipo("FCE");
        cab.setCodigoCobertura("443");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado prest = new AmbLiquidado();
        prest.setCabecera(cab);
        prest.setCarnet("226-23139");
        prest.setPaciente("GIMENEZ MARIA CECILIA");
        prest.setFecha(LocalDate.of(2026, 8, 12));
        prest.setCodigo("420266");
        prest.setDescripcion("CONSULTA GUARDIA");
        prest.setTotal(BigDecimal.valueOf(23519.42));
        prest.setTotalNeto(BigDecimal.valueOf(23519.42));
        prest.setCantidad(1);
        prest = ambLiquidadoRepository.save(prest);

        // Fecha del débito desfasada 3 días (15/08/2026 vs 12/08/2026) con nombre invertido y carnet distinto
        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572357694,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,60918270502,MARIA CECILIA GIMENEZ,2 210,EXENTO,NO,15/08/2026,420266,1420266,CONSULTA DE GUARDIA,,,1,A,,,879993,RECHAZADO,Debito de prueba,,23519.42,.00,23519.42,.00,,,,,420266,000000,424410298,\n";

        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9938.csv", "text/csv",
                csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("NO_ENCONTRADO", item.getEstado());
        assertNotNull(item.getCandidatasMismaFactura());
        assertEquals(1, item.getCandidatasMismaFactura().size(), "Debe sugerir la prestación del paciente aunque su nombre esté invertido");
        assertNotNull(item.getCandidataRecomendada());
        assertEquals(prest.getId(), item.getCandidataRecomendada().getIdAmbLiquidado());
        assertTrue(item.getCandidataRecomendada().getCoincideCodigo());
        assertTrue(item.getCandidataRecomendada().getCoincideImporte());
        assertTrue(item.getCandidataRecomendada().getScore() >= 80);
    }

    @Test
    public void testSugerenciaEnOtraFacturaConNombreInvertido() throws Exception {
        Cabecera cabActual = new Cabecera();
        cabActual.setLetra("A");
        cabActual.setPtovta(31);
        cabActual.setNumero(9939);
        cabActual.setTipo("FCE");
        cabActual.setCodigoCobertura("443");
        cabActual = cabeceraRepository.save(cabActual);

        Cabecera cabOtra = new Cabecera();
        cabOtra.setLetra("A");
        cabOtra.setPtovta(31);
        cabOtra.setNumero(9940);
        cabOtra.setTipo("FCE");
        cabOtra.setCodigoCobertura("443");
        cabOtra = cabeceraRepository.save(cabOtra);

        AmbLiquidado prestOtra = new AmbLiquidado();
        prestOtra.setCabecera(cabOtra);
        prestOtra.setCarnet("226-23139");
        prestOtra.setPaciente("GIMENEZ MARIA CECILIA");
        prestOtra.setFecha(LocalDate.of(2026, 8, 12));
        prestOtra.setCodigo("420266");
        prestOtra.setDescripcion("CONSULTA GUARDIA");
        prestOtra.setTotal(BigDecimal.valueOf(23519.42));
        prestOtra.setTotalNeto(BigDecimal.valueOf(23519.42));
        prestOtra.setCantidad(1);
        prestOtra = ambLiquidadoRepository.save(prestOtra);

        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572357694,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,60918270502,MARIA CECILIA GIMENEZ,2 210,EXENTO,NO,12/08/2026,420266,1420266,CONSULTA DE GUARDIA,,,1,A,,,879993,RECHAZADO,Debito de prueba,,23519.42,.00,23519.42,.00,,,,,420266,000000,424410298,\n";

        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9939.csv", "text/csv",
                csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabActual.getId());

        assertNotNull(res);
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("NO_ENCONTRADO", item.getEstado());
        assertEquals(prestOtra.getId(), item.getIdPrestacionSugerida(), "Debe detectar la prestación en la otra factura aunque el nombre esté invertido");
        assertEquals(cabOtra.getId(), item.getIdCabeceraSugerida());
        assertEquals("FCE A 0031-00009940", item.getComprobanteSugerido());
    }

    @Test
    public void testConciliacionExcluyePrestacionesNoDebitadas() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9941);
        cab.setTipo("FCE");
        cab.setCodigoCobertura("443");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado prestAprobada = new AmbLiquidado();
        prestAprobada.setCabecera(cab);
        prestAprobada.setCarnet("226-23139");
        prestAprobada.setPaciente("GIMENEZ MARIA CECILIA");
        prestAprobada.setFecha(LocalDate.of(2026, 8, 12));
        prestAprobada.setCodigo("420266");
        prestAprobada.setDescripcion("CONSULTA GUARDIA");
        prestAprobada.setTotal(BigDecimal.valueOf(23519.42));
        prestAprobada.setCantidad(1);
        ambLiquidadoRepository.save(prestAprobada);

        AmbLiquidado prestDebitada = new AmbLiquidado();
        prestDebitada.setCabecera(cab);
        prestDebitada.setCarnet("226-23139");
        prestDebitada.setPaciente("GIMENEZ MARIA CECILIA");
        prestDebitada.setFecha(LocalDate.of(2026, 8, 12));
        prestDebitada.setCodigo("M021107");
        prestDebitada.setDescripcion("CURINFLAM");
        prestDebitada.setTotal(BigDecimal.valueOf(1614.90));
        prestDebitada.setCantidad(1);
        prestDebitada = ambLiquidadoRepository.save(prestDebitada);

        // CSV OSDE con 3 filas: 1 con DIFERENCIA .00, 1 con DIFERENCIA -.01 (favor), 1 con DIFERENCIA > 0 (débito real)
        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572357694,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,60918270502,MARIA CECILIA GIMENEZ,2 210,EXENTO,NO,12/08/2026,420266,1420266,CONSULTA DE GUARDIA,,,1,A,,,879993,APROBADO,,,23519.42,23519.42,.00,.00,,,,,420266,000000,424410298,\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572364246,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,60918270502,MARIA CECILIA GIMENEZ,2 210,EXENTO,NO,12/08/2026,341008,1341008,TOMOGRAFIA ABDOMEN,,,1,A,,,906636,APROBADO,,,262670.53,262670.54,-.01,.00,,,,,341008,000000,424414903,\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,60918270502,GIMENEZ MARIA CECILIA,2 210,,,12/08/2026,M021107,,,,,1,A,,,,NO VERIFICADO,Prestación no Homologada,,1614.90,.00,1614.90,.00,,,,,M021107,000000,424410300,\n";

        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9941.csv", "text/csv",
                csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(1, res.getTotalFilasArchivo(), "Solo debe contabilizar la única prestación con debitado > 0");
        assertEquals(2, res.getCantidadSinDebitoOmitidas(), "Debe informar las 2 prestaciones aprobadas sin débito omitidas");
        assertEquals(1, res.getItems().size(), "El modal solo debe recibir prestaciones debitadas");
        assertEquals(1, res.getCantidadMatcheadas());
        assertEquals(0, res.getCantidadPendientes());
        assertEquals(prestDebitada.getId(), res.getItems().get(0).getIdAmbLiquidado());
        assertEquals(0, BigDecimal.valueOf(1614.90).compareTo(res.getItems().get(0).getDebitado()));
    }

    @Test
    public void testOrinaCompletaNoRobaInsumoYNoRecomiendaScoreCero() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9942);
        cab.setTipo("FCE");
        cab.setCodigoCobertura("443");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado prestOrina = new AmbLiquidado();
        prestOrina.setCabecera(cab);
        prestOrina.setCarnet("62634733401");
        prestOrina.setPaciente("SALAS NATALIA ANDREA");
        prestOrina.setFecha(LocalDate.of(2026, 8, 5));
        prestOrina.setCodigo("7112");
        prestOrina.setDescripcion("SEDIMENTO URINARIO");
        prestOrina.setGrupo("LABORATORIO");
        prestOrina.setTotal(BigDecimal.valueOf(1965.31));
        prestOrina.setCantidad(1);
        prestOrina = ambLiquidadoRepository.save(prestOrina);

        AmbLiquidado prestCateter = new AmbLiquidado();
        prestCateter.setCabecera(cab);
        prestCateter.setCarnet("62634733401");
        prestCateter.setPaciente("SALAS NATALIA ANDREA");
        prestCateter.setFecha(LocalDate.of(2026, 8, 5));
        prestCateter.setCodigo("MAAB20 NPR");
        prestCateter.setDescripcion("CATETER INTRAVENOSO 20G NIPRO");
        prestCateter.setGrupo("DESCART.FARMACIA");
        prestCateter.setTotal(BigDecimal.valueOf(1299.20));
        prestCateter.setCantidad(1);
        ambLiquidadoRepository.save(prestCateter);

        AmbLiquidado prestMetro = new AmbLiquidado();
        prestMetro.setCabecera(cab);
        prestMetro.setCarnet("62634733401");
        prestMetro.setPaciente("SALAS NATALIA ANDREA");
        prestMetro.setFecha(LocalDate.of(2026, 8, 5));
        prestMetro.setCodigo("MRLVRNA DC");
        prestMetro.setDescripcion("METOCLOPRAMIDA 10MG AMP DUNCAN");
        prestMetro.setGrupo("MEDICAMENTOS NO KAIROS");
        prestMetro.setTotal(BigDecimal.valueOf(638.72));
        prestMetro.setCantidad(1);
        ambLiquidadoRepository.save(prestMetro);

        AmbLiquidado prestAguja = new AmbLiquidado();
        prestAguja.setCabecera(cab);
        prestAguja.setCarnet("62634733401");
        prestAguja.setPaciente("SALAS NATALIA ANDREA");
        prestAguja.setFecha(LocalDate.of(2026, 8, 5));
        prestAguja.setCodigo("MAAGJL SMD");
        prestAguja.setDescripcion("AGUJA DESCARTABLE 40X8 (21G X 1 1/2\") SENSIMEDICAL");
        prestAguja.setGrupo("DESCART.FARMACIA");
        prestAguja.setTotal(BigDecimal.valueOf(27.29));
        prestAguja.setCantidad(1);
        prestAguja = ambLiquidadoRepository.save(prestAguja);

        AmbLiquidado prestGuardia = new AmbLiquidado();
        prestGuardia.setCabecera(cab);
        prestGuardia.setCarnet("62634733401");
        prestGuardia.setPaciente("SALAS NATALIA ANDREA");
        prestGuardia.setFecha(LocalDate.of(2026, 8, 5));
        prestGuardia.setCodigo("420266");
        prestGuardia.setDescripcion("CONSULTA GUARDIA");
        prestGuardia.setGrupo("CONSULTAS");
        prestGuardia.setTotal(BigDecimal.valueOf(23519.42));
        prestGuardia.setCantidad(1);
        ambLiquidadoRepository.save(prestGuardia);

        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,1572363628,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62634733401,NATALIA ANDREA SALAS,2 210,EXENTO,NO,05/08/2026,7112,1000711,MODULO DE ORINA COMPLETA,,,1,A,,,721587,APROBADO,,,1965.31,1964.34,.97,.00,,,,,7112,000000,424414301,\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62634733401,SALAS NATALIA ANDREA,2 210,,,05/08/2026,MAAGJL SMD,,,,,1,A,,,,NO VERIFICADO,Prestación no Homologada,,27.29,.00,27.29,.00,,,,,MAAGJL SMD,000000,424420009,\n" +
            "4413203103,185173765.48,185173765.48,179692055.57,02/09/2026,04/09/2026,,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62634733401,SALAS NATALIA ANDREA,2 210,,,05/08/2026,999999,,,,,1,A,,,,RECHAZADO,Prestación no Homologada,,555.00,.00,555.00,.00,,,,,999999,000000,424420099,\n";

        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9942.csv", "text/csv",
                csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(3, res.getItems().size());

        // 1. 7112 MODULO DE ORINA COMPLETA debe matchear 1 a 1 con 7112 y NO prorratear sobre los 3 insumos
        DebitoConciliadoItemDTO itemOrina = res.getItems().get(0);
        assertEquals("MATCH_EXACTO", itemOrina.getEstado(), "7112 debe hacer MATCH_EXACTO, no MATCH_PRORRATEO");
        assertEquals(prestOrina.getId(), itemOrina.getIdAmbLiquidado());

        // 2. MAAGJL SMD ($27,29) debe permanecer libre y hacer MATCH_EXACTO con su aguja
        DebitoConciliadoItemDTO itemAguja = res.getItems().get(1);
        assertEquals("MATCH_EXACTO", itemAguja.getEstado(), "MAAGJL SMD debe matchear automáticamente");
        assertEquals(prestAguja.getId(), itemAguja.getIdAmbLiquidado());

        // 3. Ítem sin coincidencia real (score 0) no debe sugerir candidataRecomendada arbitraria ($23.519,42)
        DebitoConciliadoItemDTO itemInexistente = res.getItems().get(2);
        assertEquals("NO_ENCONTRADO", itemInexistente.getEstado());
        assertFalse(itemInexistente.getCandidatasMismaFactura().isEmpty(), "Debe mantener la lista manual de Sugerencias");
        assertNull(itemInexistente.getCandidataRecomendada(), "No debe recomendar una candidata con score 0 en el botón Vincular");
    }

    @Test
    public void testOsdePdfPaginasComplejasYSpillover() throws Exception {
        File realPdf = new File("D:/yanina.domine/Escritorio/detalles de debitos/443 31-1937.pdf");
        if (!realPdf.exists()) {
            return;
        }

        try (org.apache.pdfbox.pdmodel.PDDocument docOriginal = org.apache.pdfbox.Loader.loadPDF(realPdf);
             org.apache.pdfbox.pdmodel.PDDocument docSample = new org.apache.pdfbox.pdmodel.PDDocument()) {

            // Páginas 1-indexed: 3 (diferencia negativa "- 0.01"), 8-9 (alfanuméricos + NO VERIFICAD + spillover),
            // 1339-1340 (nombre pegado a descripción + spillover a página final)
            int[] targetPages = {3, 8, 9, 1339, 1340};
            for (int p : targetPages) {
                if (p <= docOriginal.getNumberOfPages()) {
                    docSample.addPage(docOriginal.getPage(p - 1));
                }
            }

            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            docSample.save(bos);

            DebitoDocumentoExtraidoDTO doc = osdePdfParser.parsear("443 31-1937.PDF", new ByteArrayInputStream(bos.toByteArray()));
            assertNotNull(doc);
            assertEquals(31, doc.getItems().size(), "Debe extraer exactamente los 31 ítems de las páginas 3, 8, 9 y 1339");

            // Verificar ítem NO VERIFICAD con código alfanumérico MMAPRF1DSP (pág 8)
            DebitoItemExtraidoDTO noVerif = doc.getItems().stream()
                    .filter(it -> "MMAPRF1DSP".equals(it.getCodigo()))
                    .findFirst()
                    .orElse(null);
            assertNotNull(noVerif, "Debe extraer el ítem con código alfanumérico MMAPRF1DSP");
            assertEquals("60419065301", noVerif.getSocio());
            assertEquals("CALANDRINO MARCELA SILVIA", noVerif.getPaciente());
            assertEquals(0, new BigDecimal("460.56").compareTo(noVerif.getDebitado()));
            assertTrue(noVerif.getMotivoCompleto() != null && noVerif.getMotivoCompleto().contains("Homologada"),
                    "Debe conservar el motivo 'Prestación no Homologada'");

            // Verificar separación limpia por coordenada X (nombre largo truncado vs descripción en pág 1339)
            DebitoItemExtraidoDTO goncalves = doc.getItems().stream()
                    .filter(it -> "63360850401".equals(it.getSocio()) && "M0118305".equals(it.getCodigo()))
                    .findFirst()
                    .orElse(null);
            assertNotNull(goncalves);
            assertEquals("JOAQUIN AGUSTIN GONCALVES NE", goncalves.getPaciente());
            assertEquals("MEDICAMENTOS EN INSTITUCION", goncalves.getDescripcion());

            // Verificar spillover de página 1339 -> 1340 en el último ítem
            DebitoItemExtraidoDTO ultimo = doc.getItems().get(doc.getItems().size() - 1);
            assertEquals("MAAGJL ERM", ultimo.getCodigo());
            assertEquals("ALBANYS GABRIELA DEL VALLE MA", ultimo.getPaciente());
            assertEquals("MATERIAL DESCARTABLE", ultimo.getDescripcion());
        }
    }

    @Test
    public void testSugerenciaOtrasFacturasBatch() throws Exception {
        // Factura A (destino del archivo) sin la prestación
        Cabecera cabDestino = new Cabecera();
        cabDestino.setLetra("A");
        cabDestino.setPtovta(31);
        cabDestino.setNumero(9951);
        cabDestino.setTipo("FCE");
        cabDestino.setCodigoCobertura("443");
        cabDestino.setCobertura("OSDE");
        cabDestino = cabeceraRepository.save(cabDestino);

        // Factura B (otra factura de la misma cobertura) que SÍ tiene la prestación
        Cabecera cabOtra = new Cabecera();
        cabOtra.setLetra("A");
        cabOtra.setPtovta(31);
        cabOtra.setNumero(9952);
        cabOtra.setTipo("FCE");
        cabOtra.setCodigoCobertura("443");
        cabOtra.setCobertura("OSDE");
        cabOtra = cabeceraRepository.save(cabOtra);

        AmbLiquidado prestOtra = new AmbLiquidado();
        prestOtra.setCabecera(cabOtra);
        prestOtra.setCarnet("61999888701");
        prestOtra.setPaciente("PEREZ JUAN CARLOS");
        prestOtra.setFecha(LocalDate.of(2026, 8, 15));
        prestOtra.setCodigo("420101");
        prestOtra.setDescripcion("CONSULTA EN CONSULTORIO");
        prestOtra.setTotal(new BigDecimal("21949.79"));
        prestOtra.setCantidad(1);
        prestOtra = ambLiquidadoRepository.save(prestOtra);

        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4413203199,21949.79,21949.79,0.00,02/09/2026,04/09/2026,1572399999,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,61999888701,JUAN CARLOS PEREZ,2 210,EXENTO,NO,15/08/2026,420101,1420101,CONSULTA EN CONSULTORIO,,,1,A,,,,RECHAZADO,200 - Requiere autorizacion previa,,21949.79,.00,21949.79,.00,,,,,420101,000000,424499999,\n";

        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9951.csv", "text/csv",
                csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabDestino.getId());

        assertNotNull(res);
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("NO_ENCONTRADO", item.getEstado());
        assertEquals(prestOtra.getId(), item.getIdPrestacionSugerida(), "Debe sugerir la prestación de la otra factura vía búsqueda batch");
        assertEquals(cabOtra.getId(), item.getIdCabeceraSugerida());
        assertEquals("FCE A 0031-00009952", item.getComprobanteSugerido());
    }

    @Test
    public void testOsdeCsvPrestacionesDuplicadasGravadasConNombreDistinto() throws Exception {
        // Caso real CINTHIA JANINA NIZ vs NIZ CYNTHIA YANINA: 2 prestaciones idénticas código 180
        // en la misma fecha con IVA (totalNeto=5037.08, total=5565.97) mientras OSDE informa facturado neto (5037.08)
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9953);
        cab.setTipo("FCE");
        cab.setCodigoCobertura("443");
        cab.setCobertura("OSDE");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado p1 = new AmbLiquidado();
        p1.setCabecera(cab);
        p1.setCarnet("62852407101");
        p1.setPaciente("NIZ CYNTHIA YANINA");
        p1.setFecha(LocalDate.of(2026, 8, 12));
        p1.setCodigo("180");
        p1.setDescripcion("COMPLEMENTO VALORACION INMUNOQUIMICA C1Q");
        p1.setTotalNeto(new BigDecimal("5037.08"));
        p1.setIva(new BigDecimal("528.89"));
        p1.setTotal(new BigDecimal("5565.97"));
        p1.setCantidad(1);
        p1 = ambLiquidadoRepository.save(p1);

        AmbLiquidado p2 = new AmbLiquidado();
        p2.setCabecera(cab);
        p2.setCarnet("62852407101");
        p2.setPaciente("NIZ CYNTHIA YANINA");
        p2.setFecha(LocalDate.of(2026, 8, 12));
        p2.setCodigo("180");
        p2.setDescripcion("COMPLEMENTO VALORACION INMUNOQUIMICA C1Q");
        p2.setTotalNeto(new BigDecimal("5037.08"));
        p2.setIva(new BigDecimal("528.89"));
        p2.setTotal(new BigDecimal("5565.97"));
        p2.setCantidad(1);
        p2 = ambLiquidadoRepository.save(p2);

        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4413201883,74040432.34,74040432.34,71439958.33,01/09/2026,04/09/2026,1572376370,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62852407101,CINTHIA JANINA NIZ,2 210,GRAVADO,NO,12/08/2026,000180,1000180,COMP.VALORAC.INMUNOQUIMICA,,,1,A,,,881301,APROBADO,,,5037.08,5035.55,1.53,.00,,,,,180,000000,424031626,\n" +
            "4413201883,74040432.34,74040432.34,71439958.33,01/09/2026,04/09/2026,1572376371,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62852407101,CINTHIA JANINA NIZ,2 210,GRAVADO,NO,12/08/2026,000180,1000180,COMP.VALORAC.INMUNOQUIMICA,,,1,A,,,881301,APROBADO,,,5037.08,5035.55,1.53,.00,,,,,180,000000,424031627,\n";

        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9953.csv", "text/csv",
                csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(2, res.getItems().size());
        assertEquals(2, res.getCantidadMatcheadas(), "Ambas prestaciones código 180 deben matchear automáticamente");
        assertEquals(0, res.getCantidadPendientes(), "No debe quedar ninguna prestación 180 pendiente");

        DebitoConciliadoItemDTO item0 = res.getItems().get(0);
        DebitoConciliadoItemDTO item1 = res.getItems().get(1);
        assertEquals("MATCH_EXACTO", item0.getEstado());
        assertEquals("MATCH_EXACTO", item1.getEstado());
        assertNotNull(item0.getIdAmbLiquidado());
        assertNotNull(item1.getIdAmbLiquidado());
        assertNotEquals(item0.getIdAmbLiquidado(), item1.getIdAmbLiquidado(),
                "Cada débito código 180 debe asignarse a una prestación distinta");
        assertEquals(java.util.Set.of(p1.getId(), p2.getId()),
                java.util.Set.of(item0.getIdAmbLiquidado(), item1.getIdAmbLiquidado()));
    }

    @Test
    public void testConciliacionArchivoSoloPrestacionesAprobadasSinDebito() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9954);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("443");
        cab.setCobertura("OSDE");
        cab = cabeceraRepository.save(cab);

        String csvContent = "TRAMITE,TOTAL COMPROBANTE,TOTA FACTURADO,TOTAL LIQUIDADO,FECHA DE RECEPCION,FECHA DE CIERRE,ID OSDE,PRESTADOR EFECTOR,NOMBRE PRESTADOR,CUIT,CONDICION IMPOSITIVA,AFILIADO,NOMBRE AFILIADO,PLAN SOCIO,CONDICION IVA AFILIADO,APE/SUR,FECHA CONSUMO,PRESTACION MEDICAMENTO PAH,PRESTACION MEDICAMENTO PDH,NOMBRE,PIEZA,CARAS,CANTIDAD,CONTEXTO,ORDEN,NRO DE INTERNACION,TRANSACCION,ESTADO ITEM,MOTIVO,ID PRESTACION/MED REEMPLAZANTE,IMPORTE FACTURADO,IMPORTE LIQUIDADO,DIFERENCIA,BONIFICACION,MARCA GENERICO,NRO FACTURA,TRAMITE ORIGINAL,NRO. HISTORIA CLINICA,COD.CIRUGIA/ANESTESIA,LINK A HC,ID CARGA,IMPORTE A CARGO DEL SOCIO\n" +
            "4412897313,404004.30,404004.30,404004.32,03/12/2025,09/12/2025,1398317040,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62283148702,MIGUEL ANGEL TRICARICO,2 310,GRAVADO,NO,08/07/2025,1341063,1341063,RMN COLUMNA LUMBO-SACRA.,,,1,A,,,77645,APROBADO,,,134436.24,134436.25,-.01,.00,,,,,341063,000000,376742051,\n" +
            "4412897313,404004.30,404004.30,404004.32,03/12/2025,09/12/2025,1398317044,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,61275537001,ALICIA PADUNOBURR,2 210,GRAVADO,NO,18/08/2025,1341010,1341010,TOMOGRAFIA TORACICA,,,1,A,,,781698,APROBADO,,,145385.71,145385.71,.00,.00,,,,,341010,000000,376742055,\n" +
            "4412897313,404004.30,404004.30,404004.32,03/12/2025,09/12/2025,1398317042,6001001012 (DIRECTO),CLINICA MODELO DE MORON,30-54584921-2,IVA RESPONSABLE INSCRIPTO,62177180401,CATALINA LILIANA MARCON,2 210,GRAVADO,NO,01/08/2025,1341001,1341001,TOMOGRAFIA CEREBRAL,,,1,A,,,535317,APROBADO,,,124182.35,124182.36,-.01,.00,,,,,341001,000000,376742053,\n";

        MockMultipartFile mf = new MockMultipartFile("archivo", "443 31-9954.csv", "text/csv",
                csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(0, res.getTotalFilasArchivo(), "No debe haber filas debitadas");
        assertEquals(3, res.getCantidadSinDebitoOmitidas(), "Debe informar las 3 prestaciones aprobadas sin débito");
        assertTrue(res.getItems().isEmpty(), "La lista de ítems a conciliar debe estar vacía");
        assertEquals(0, BigDecimal.ZERO.compareTo(res.getTotalDebitadoArchivo()));
    }

    @Test
    public void testMedicusExcelCodigoTruncadoMismoDiaMismoImporteGema() throws Exception {
        // Caso real GEMA, CARLOS ALBERTO (461 31-1948.xlsx):
        // En el mismo día (11/08/2026) tiene 2 RMN de igual importe ($137.720,52):
        //   1) Cerebro: en BD código 1234200100, en Excel Medicus NOMENCLADOR=123420010 (truncado) y GRUPO=1234200100
        //   2) Columna: en BD código 12342002, en Excel Medicus NOMENCLADOR=12342002 y GRUPO=12342002
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9955);
        cab.setTipo("FCE");
        cab.setCodigoCobertura("461");
        cab.setCobertura("MEDICUS");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado cerebro = new AmbLiquidado();
        cerebro.setCabecera(cab);
        cerebro.setCarnet("08807216007");
        cerebro.setPaciente("GEMA CARLOS ALBERTO");
        cerebro.setFecha(LocalDate.of(2026, 8, 11));
        cerebro.setCodigo("1234200100");
        cerebro.setDescripcion("Resonancia Magnética Nuclear De Cerebro");
        cerebro.setTotalNeto(new BigDecimal("137720.52"));
        cerebro.setTotal(new BigDecimal("137720.52"));
        cerebro.setCantidad(1);
        cerebro = ambLiquidadoRepository.save(cerebro);

        AmbLiquidado gadovist = new AmbLiquidado();
        gadovist.setCabecera(cab);
        gadovist.setCarnet("08807216007");
        gadovist.setPaciente("GEMA CARLOS ALBERTO");
        gadovist.setFecha(LocalDate.of(2026, 8, 11));
        gadovist.setCodigo("M0124389");
        gadovist.setDescripcion("GADOVIST");
        gadovist.setTotalNeto(new BigDecimal("464240.70"));
        gadovist.setTotal(new BigDecimal("464240.70"));
        gadovist.setCantidad(1);
        ambLiquidadoRepository.save(gadovist);

        AmbLiquidado columna = new AmbLiquidado();
        columna.setCabecera(cab);
        columna.setCarnet("08807216007");
        columna.setPaciente("GEMA CARLOS ALBERTO");
        columna.setFecha(LocalDate.of(2026, 8, 11));
        columna.setCodigo("12342002");
        columna.setDescripcion("Resonancia Magnética Nuclear De Columna");
        columna.setTotalNeto(new BigDecimal("137720.52"));
        columna.setTotal(new BigDecimal("137720.52"));
        columna.setCantidad(1);
        columna = ambLiquidadoRepository.save(columna);

        byte[] xlsxBytes = generarExcelMedicusPrueba(new Object[][]{
            {"LIQUIDADA ", "S00108", "A-0031-00009955", 3106943, 289096918, 20260811, " ", 8807216007L,
                "GEMA, CARLOS ALBERTO                              ", 123420010, "Resonancia Magnetica Nuclear D", 1234200100,
                "RESONANCIA MAGNETICA NUCLEAR DE CEREBRO, CRANEO,CA", "A", 1, " ", " ", "1 / P", " ", "X", "137720.52", "137720.38", 0.14, "", ""},
            {"LIQUIDADA ", "S00108", "A-0031-00009955", 3106943, 289096923, 20260811, " ", 8807216007L,
                "GEMA, CARLOS ALBERTO                              ", 12342002, "Resonancia Magnetica Nuclear D", 12342002,
                "RESONANCIA MAGNETICA NUCLEAR DE COLUMNA CERVICAL.", "A", 1, " ", " ", "1 / P", " ", "X", "137720.52", "137720.38", 0.14, "", ""}
        });

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "461 31-9955.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxBytes);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(2, res.getItems().size());
        assertEquals(2, res.getCantidadMatcheadas(), "Ambas resonancias de GEMA deben matchear automáticamente");
        assertEquals(0, res.getCantidadPendientes(), "No debe quedar ninguna prestación pendiente");
        assertEquals(0, new BigDecimal("0.28").compareTo(res.getMontoMatcheado()));

        DebitoConciliadoItemDTO itemCerebro = res.getItems().get(0);
        DebitoConciliadoItemDTO itemColumna = res.getItems().get(1);
        assertEquals("MATCH_EXACTO", itemCerebro.getEstado());
        assertEquals(cerebro.getId(), itemCerebro.getIdAmbLiquidado(), "La fila 123420010/1234200100 debe asignarse a RMN de Cerebro");
        assertEquals("MATCH_EXACTO", itemColumna.getEstado());
        assertEquals(columna.getId(), itemColumna.getIdAmbLiquidado(), "La fila 12342002 debe asignarse a RMN de Columna");
    }

    @Test
    public void testSegundaPasadaResuelveEmpateImporteSinDependenciaDeOrden() throws Exception {
        // Verifica la segunda pasada independientemente del parser:
        // Si la primera fila del archivo no coincide por código ni por código secundario (ej. ambos truncados a 123420010)
        // y empata en importe ($137.720,52) con otra prestación del mismo día cuya fila exacta (12342002) aparece después,
        // la segunda pasada debe resolverla una vez ocupada 12342002.
        Cabecera cab = new Cabecera();
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(9956);
        cab.setTipo("FCE");
        cab.setCodigoCobertura("461");
        cab.setCobertura("MEDICUS");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado cerebro = new AmbLiquidado();
        cerebro.setCabecera(cab);
        cerebro.setCarnet("08807216007");
        cerebro.setPaciente("GEMA CARLOS ALBERTO");
        cerebro.setFecha(LocalDate.of(2026, 8, 11));
        cerebro.setCodigo("1234200100");
        cerebro.setDescripcion("Resonancia Magnética Nuclear De Cerebro");
        cerebro.setTotalNeto(new BigDecimal("137720.52"));
        cerebro.setTotal(new BigDecimal("137720.52"));
        cerebro.setCantidad(1);
        cerebro = ambLiquidadoRepository.save(cerebro);

        AmbLiquidado columna = new AmbLiquidado();
        columna.setCabecera(cab);
        columna.setCarnet("08807216007");
        columna.setPaciente("GEMA CARLOS ALBERTO");
        columna.setFecha(LocalDate.of(2026, 8, 11));
        columna.setCodigo("12342002");
        columna.setDescripcion("Resonancia Magnética Nuclear De Columna");
        columna.setTotalNeto(new BigDecimal("137720.52"));
        columna.setTotal(new BigDecimal("137720.52"));
        columna.setCantidad(1);
        columna = ambLiquidadoRepository.save(columna);

        // 1) Con ambas filas (primero la sin código coincidente, luego 12342002 exacta): ambas deben resolver
        byte[] xlsxAmbas = generarExcelMedicusPrueba(new Object[][]{
            {"LIQUIDADA ", "S00108", "A-0031-00009956", 3106943, 289096918, 20260811, " ", 8807216007L,
                "GEMA, CARLOS ALBERTO                              ", 123420010, "Resonancia Magnetica Nuclear D", 123420010,
                "RESONANCIA MAGNETICA NUCLEAR DE CEREBRO", "A", 1, " ", " ", "1 / P", " ", "X", "137720.52", "137720.38", 0.14, "", ""},
            {"LIQUIDADA ", "S00108", "A-0031-00009956", 3106943, 289096923, 20260811, " ", 8807216007L,
                "GEMA, CARLOS ALBERTO                              ", 12342002, "Resonancia Magnetica Nuclear D", 12342002,
                "RESONANCIA MAGNETICA NUCLEAR DE COLUMNA", "A", 1, " ", " ", "1 / P", " ", "X", "137720.52", "137720.38", 0.14, "", ""}
        });
        MockMultipartFile mfAmbas = new MockMultipartFile(
                "archivo", "461 31-9956.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxAmbas);
        ResumenConciliacionDebitosDTO resAmbas = conciliacionService.procesarArchivo(mfAmbas, cab.getId());

        assertEquals(2, resAmbas.getCantidadMatcheadas(), "La segunda pasada debe resolver la fila pendiente tras asignarse 12342002");
        assertEquals(0, resAmbas.getCantidadPendientes());
        assertEquals("MATCH_EXACTO", resAmbas.getItems().get(0).getEstado());
        assertEquals(cerebro.getId(), resAmbas.getItems().get(0).getIdAmbLiquidado());
        assertEquals("MATCH_EXACTO", resAmbas.getItems().get(1).getEstado());
        assertEquals(columna.getId(), resAmbas.getItems().get(1).getIdAmbLiquidado());

        // 2) Solo la fila sin código coincidente (empate real entre 2 prestaciones libres del mismo importe): NO debe adivinar
        byte[] xlsxSola = generarExcelMedicusPrueba(new Object[][]{
            {"LIQUIDADA ", "S00108", "A-0031-00009956", 3106943, 289096918, 20260811, " ", 8807216007L,
                "GEMA, CARLOS ALBERTO                              ", 123420010, "Resonancia Magnetica Nuclear D", 123420010,
                "RESONANCIA MAGNETICA NUCLEAR DE CEREBRO", "A", 1, " ", " ", "1 / P", " ", "X", "137720.52", "137720.38", 0.14, "", ""}
        });
        MockMultipartFile mfSola = new MockMultipartFile(
                "archivo", "461 31-9956.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxSola);
        ResumenConciliacionDebitosDTO resSola = conciliacionService.procesarArchivo(mfSola, cab.getId());

        assertEquals(0, resSola.getCantidadMatcheadas(), "Con empate real entre 2 prestaciones libres no debe asignar al azar");
        assertEquals(1, resSola.getCantidadPendientes());
        assertEquals("NO_ENCONTRADO", resSola.getItems().get(0).getEstado());
    }

    private byte[] generarExcelMedicusPrueba(Object[][] filas) throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("LIQ_2717357_S00108-1");
            sheet.createRow(0).createCell(0).setCellValue("REPORTE DE LIQUIDACION DE UN COMPROBANTE");
            String[] headers = {
                "ESTADO", "COD. PRESTADOR", "NRO FACTURA", "COMPROB.INT.", "PRESTACION",
                "FECHA PRESTAC.", "ORDEN", "AFILIADO", "APELLIDO Y NOMBRE", "NOMENCLADOR PRESTADOR",
                "NOMBRE PRESTACION PRESTADOR", "GRUPO O PRESTAC", "NOMBRE PRESTACION", "AMB/INT",
                "CANTIDAD", "CONCEPTO", "MODIFICADORES", "MATRICULA PRESCRIP", "CODIGOS AUDITORIA",
                "IVA", "IMP.PRESENTADO", "IMP.SISTEMA", "DIFERENCIA", "REF. LINEA DE FACTURA", "OBSERVACIONES"
            };
            Row headerRow = sheet.createRow(4);
            for (int c = 0; c < headers.length; c++) {
                headerRow.createCell(c).setCellValue(headers[c]);
            }
            int rowNum = 6;
            for (Object[] fila : filas) {
                Row r = sheet.createRow(rowNum++);
                for (int c = 0; c < fila.length; c++) {
                    Object val = fila[c];
                    if (val instanceof Number n) {
                        r.createCell(c).setCellValue(n.doubleValue());
                    } else if (val != null) {
                        r.createCell(c).setCellValue(val.toString());
                    }
                }
            }
            wb.write(baos);
            return baos.toByteArray();
        }
    }

    @Test
    public void testMedifePdfIdemDebitoAnteriorHeredaIvaMalFacturado() throws Exception {
        // Caso real 573 31-1965.pdf: fila 1 "Obligatorio -Refacturar SIN IVA" en pág. 1 y fila 2 "Idem débito anterior" en pág. 2
        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(91965);
        cab.setCodigoCobertura("573");
        cab.setCobertura("MEDIFE");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado p1 = new AmbLiquidado();
        p1.setCabecera(cab);
        p1.setPaciente("ITURRE,ARIA ALAI");
        p1.setFecha(LocalDate.of(2026, 8, 28));
        p1.setCodigo("420101");
        p1.setDescripcion("CONSULTA EN CONSULTORIO");
        p1.setTotalNeto(new BigDecimal("22360.51"));
        p1.setTotal(new BigDecimal("24708.36"));
        p1.setCantidad(1);
        p1 = ambLiquidadoRepository.save(p1);

        AmbLiquidado p2 = new AmbLiquidado();
        p2.setCabecera(cab);
        p2.setPaciente("ROMERO,CANDELA");
        p2.setFecha(LocalDate.of(2026, 9, 18));
        p2.setCodigo("427201");
        p2.setDescripcion("CONSULTA GUARDIA");
        p2.setTotalNeto(new BigDecimal("25800.59"));
        p2.setTotal(new BigDecimal("28509.65"));
        p2.setCantidad(1);
        p2 = ambLiquidadoRepository.save(p2);

        // Insertar una equivalencia fija errónea en BD para confirmar que NO pisa la herencia contextual
        MotivoEquivalenciaCobertura eqContaminada = motivoEquivalenciaCoberturaRepository
                .findByCodigoCoberturaAndTextoOriginalCobertura("573", "Idem débito anterior")
                .orElseGet(() -> new MotivoEquivalenciaCobertura("573", "Idem débito anterior", "Diferencia de aranceles", "TEST"));
        eqContaminada.setMotivoHomologado("Diferencia de aranceles");
        eqContaminada = motivoEquivalenciaCoberturaRepository.save(eqContaminada);

        try {
            byte[] pdfBytes = generarPdfMedifePrueba(
                new String[]{
                    "MEDIFE - Detalle de Debitos/Creditos",
                    "Comprobante A 0031-00091965",
                    "55  28/08/2026  ITURRE,ARIA ALAI  3- BRO250  420101  1,00  Obligatorio -Refacturar SIN IVA  22360,51  0,00"
                },
                new String[]{
                    "93  18/09/2026  ROMERO,CANDELA  3- BRO090  427201  1,00  Idem débito anterior  25800,59  0,00"
                }
            );

            MockMultipartFile mf = new MockMultipartFile("archivo", "573 31-91965.pdf", "application/pdf", pdfBytes);
            ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

            assertNotNull(res);
            assertEquals(2, res.getItems().size());
            assertEquals(2, res.getCantidadMatcheadas());

            DebitoConciliadoItemDTO item1 = res.getItems().get(0);
            assertEquals("MATCH_EXACTO", item1.getEstado());
            assertEquals(p1.getId(), item1.getIdAmbLiquidado());
            assertEquals("Iva mal facturado", item1.getMotivoHomologado());
            assertEquals("Obligatorio -Refacturar SIN IVA", item1.getMotivoOriginal());

            DebitoConciliadoItemDTO item2 = res.getItems().get(1);
            assertEquals("MATCH_EXACTO", item2.getEstado());
            assertEquals(p2.getId(), item2.getIdAmbLiquidado());
            assertEquals("Iva mal facturado", item2.getMotivoHomologado(),
                    "El segundo débito con 'Idem débito anterior' debe heredar 'Iva mal facturado' del primero");
            assertEquals("Idem débito anterior (heredado de: Obligatorio -Refacturar SIN IVA)", item2.getMotivoOriginal(),
                    "Debe conservar trazabilidad del texto original y del motivo del cual heredó");
            assertNull(item2.getComentarios(), "No debe ensuciar comentarios con texto del motivo");
        } finally {
            motivoEquivalenciaCoberturaRepository.deleteById(eqContaminada.getId());
        }
    }

    @Test
    public void testHerenciaIdemCadenaMultipleReseteoYPrimeraFila() throws Exception {
        byte[] pdfBytes = generarPdfMedifePrueba(
            new String[]{
                "MEDIFE - Detalle de Debitos/Creditos",
                "Comprobante A 0031-00091966",
                "10  01/08/2026  UNO,PACIENTE     3- BRO250  420101  1,00  Idem débito anterior              1000,00  0,00",
                "11  02/08/2026  DOS,PACIENTE     3- BRO250  420101  1,00  Obligatorio -Refacturar SIN IVA   2000,00  0,00",
                "12  03/08/2026  TRES,PACIENTE    3- BRO250  420101  1,00  Idem débito anterior              3000,00  0,00",
                "13  04/08/2026  CUATRO,PACIENTE  3- BRO250  420101  1,00  Ídem anterior                     4000,00  0,00",
                "14  05/08/2026  CINCO,PACIENTE   3- BRO250  420101  1,00  Falta protocolo especial XYZ      5000,00  0,00",
                "15  06/08/2026  SEIS,PACIENTE    3- BRO250  420101  1,00  Idem débito anterior              6000,00  0,00",
                "16  07/08/2026  SIETE,PACIENTE   3- BRO250  420101  1,00  Diferencia de arancel             7000,00  0,00",
                "17  08/08/2026  OCHO,PACIENTE    3- BRO250  420101  1,00  Idem débito anterior - Cupón 16   8000,00  0,00"
            }
        );

        MockMultipartFile mf = new MockMultipartFile("archivo", "573 31-91966.pdf", "application/pdf", pdfBytes);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

        assertNotNull(res);
        assertEquals(8, res.getItems().size());

        // 1. Primera fila "Idem..." sin débito previo -> null
        assertNull(res.getItems().get(0).getMotivoHomologado());
        assertEquals("Idem débito anterior", res.getItems().get(0).getMotivoOriginal());

        // 2. Motivo concreto IVA
        assertEquals("Iva mal facturado", res.getItems().get(1).getMotivoHomologado());

        // 3 y 4. Encadenamiento múltiple de Idem -> heredan IVA
        assertEquals("Iva mal facturado", res.getItems().get(2).getMotivoHomologado());
        assertEquals("Idem débito anterior (heredado de: Obligatorio -Refacturar SIN IVA)", res.getItems().get(2).getMotivoOriginal());
        assertEquals("Iva mal facturado", res.getItems().get(3).getMotivoHomologado());
        assertEquals("Ídem anterior (heredado de: Obligatorio -Refacturar SIN IVA)", res.getItems().get(3).getMotivoOriginal());

        // 5. Motivo concreto no homologable -> null y resetea el contexto
        assertNull(res.getItems().get(4).getMotivoHomologado());

        // 6. Idem tras motivo no homologable -> debe quedar null (NO saltar al IVA de la fila 2)
        assertNull(res.getItems().get(5).getMotivoHomologado(),
                "No debe heredar un motivo más antiguo saltando una fila concreta sin homologar");
        assertEquals("Idem débito anterior (heredado de: Falta protocolo especial XYZ)", res.getItems().get(5).getMotivoOriginal());

        // 7. Nuevo motivo concreto (Diferencia de aranceles)
        assertEquals("Diferencia de aranceles", res.getItems().get(6).getMotivoHomologado());

        // 8. Referencia con detalle aclaratorio -> hereda Diferencia de aranceles
        assertEquals("Diferencia de aranceles", res.getItems().get(7).getMotivoHomologado());
        assertEquals("Idem débito anterior - Cupón 16 (heredado de: Diferencia de arancel)", res.getItems().get(7).getMotivoOriginal());
    }

    @Test
    public void testEsReferenciaMotivoAnteriorVariantesYNoFalsosPositivos() {
        // Variantes puras válidas
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("Idem débito anterior"));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("ÍDEM DÉBITO ANTERIOR."));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("Idem"));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("Id."));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("\""));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("Igual al anterior"));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("Mismo motivo que el anterior"));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("Ver débito anterior"));

        // Variantes con detalle adicional (no pura, sí referencial)
        assertFalse(ConciliacionDebitosService.esReferenciaMotivoAnteriorPura("Idem débito anterior - Cupón 55"));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnterior("Idem débito anterior - Cupón 55"));
        assertTrue(ConciliacionDebitosService.esReferenciaMotivoAnterior("Idem débito anterior (heredado de: Obligatorio -Refacturar SIN IVA)"));

        // Casos negativos (NO deben detectarse como referencia)
        assertFalse(ConciliacionDebitosService.esReferenciaMotivoAnterior("Obligatorio -Refacturar SIN IVA"));
        assertFalse(ConciliacionDebitosService.esReferenciaMotivoAnterior("ID Prestación 12345"));
        assertFalse(ConciliacionDebitosService.esReferenciaMotivoAnterior("Identificación del afiliado incompleta"));
        assertFalse(ConciliacionDebitosService.esReferenciaMotivoAnterior("Diferencia de aranceles"));
        assertFalse(ConciliacionDebitosService.esReferenciaMotivoAnterior("Débito sin motivo"));
        assertFalse(ConciliacionDebitosService.esReferenciaMotivoAnterior(""));
        assertFalse(ConciliacionDebitosService.esReferenciaMotivoAnterior(null));
    }

    @Test
    public void testSwissMedicalCsvFechaRealizSinAnioResuelveAnioYMatchea() throws Exception {
        // Escenario 1: Factura de año anterior (2025) importada hoy -> debe resolver año 2025 desde amb_liquidado/cabecera y matchear exacto
        Cabecera cab2025 = new Cabecera();
        cab2025.setTipo("FCE");
        cab2025.setLetra("A");
        cab2025.setPtovta(31);
        cab2025.setNumero(991943);
        cab2025.setFecha(LocalDate.of(2025, 9, 2));
        cab2025.setPeriodo(LocalDate.of(2025, 8, 1));
        cab2025.setCodigoCobertura("679");
        cab2025.setCobertura("SWISS MEDICAL GROUP");
        cab2025 = cabeceraRepository.save(cab2025);

        AmbLiquidado agapito = new AmbLiquidado();
        agapito.setCabecera(cab2025);
        agapito.setCarnet("3591437/3");
        agapito.setPaciente("AGAPITO, LUCAS");
        agapito.setFecha(LocalDate.of(2025, 8, 11));
        agapito.setCodigo("42040100");
        agapito.setDescripcion("Consulta Guardia");
        agapito.setTotal(new BigDecimal("22130.68"));
        agapito.setTotalNeto(new BigDecimal("22130.68"));
        agapito.setCantidad(1);
        agapito = ambLiquidadoRepository.save(agapito);

        String csv2025 = String.join("\n",
                "Tipo Prestación,Lugar de Atención,Efector,Item / Orden,Contrato,Afiliado,Plan,Cond. Iva,Fecha Realiz,Fecha Orden,Insu.,Urgen.,Auto.,Categ. Efector,Prestación,% Espec.,% Gastos.,Cant. Ayud.,Cant. Prest.,Copago,Total Ingresado,Total a Liquidar,Total Débito,Total a Pagar",
                "Consultas y Prácticas,REP ORIENTAL DEL URUGUAY 224,,2803/1,3591437/3,\"AGAPITO, LUCAS\",CL,Grav.,11/08,11/08,0,No,,-,42040100 - Consulta Guardia,,,,1,\"0,00\",\"22.130,68\",\"22.130,68\",\"150,84\",\"21.979,84\"",
                ",,,,,,,,,,,,,,,,,,,,\"22.130,68\",\"22.130,68\",\"150,84\",\"21.979,84\""
        );

        MockMultipartFile mf2025 = new MockMultipartFile(
                "archivo", "679 31-991943.csv", "text/csv", csv2025.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO res2025 = conciliacionService.procesarArchivo(mf2025, cab2025.getId());

        assertEquals(1, res2025.getTotalFilasArchivo());
        assertEquals(1, res2025.getCantidadMatcheadas());
        assertEquals(0, res2025.getCantidadPendientes());
        DebitoConciliadoItemDTO itemAgapito = res2025.getItems().get(0);
        assertEquals(LocalDate.of(2025, 8, 11), itemAgapito.getFecha(),
                "Debe resolver 11/08 al año 2025 correspondiente a la factura y prestación");
        assertEquals("MATCH_EXACTO", itemAgapito.getEstado());
        assertEquals(agapito.getId(), itemAgapito.getIdAmbLiquidado());

        // Escenario 2: Factura de enero 2026 con prestaciones de diciembre 2025 y enero 2026 (cruce de año)
        Cabecera cabCruce = new Cabecera();
        cabCruce.setTipo("FCE");
        cabCruce.setLetra("A");
        cabCruce.setPtovta(31);
        cabCruce.setNumero(991944);
        cabCruce.setFecha(LocalDate.of(2026, 1, 5));
        cabCruce.setPeriodo(LocalDate.of(2025, 12, 1));
        cabCruce.setCodigoCobertura("679");
        cabCruce.setCobertura("SWISS MEDICAL GROUP");
        cabCruce = cabeceraRepository.save(cabCruce);

        AmbLiquidado dic = new AmbLiquidado();
        dic.setCabecera(cabCruce);
        dic.setCarnet("2306212/1");
        dic.setPaciente("ALANIS, ROSARIO");
        dic.setFecha(LocalDate.of(2025, 12, 28));
        dic.setCodigo("42040100");
        dic.setDescripcion("Consulta Guardia");
        dic.setTotal(new BigDecimal("22130.68"));
        dic.setCantidad(1);
        dic = ambLiquidadoRepository.save(dic);

        AmbLiquidado ene = new AmbLiquidado();
        ene.setCabecera(cabCruce);
        ene.setCarnet("2010939/1");
        ene.setPaciente("ALBORNOZ, LAURA ROMINA");
        ene.setFecha(LocalDate.of(2026, 1, 2));
        ene.setCodigo("42040100");
        ene.setDescripcion("Consulta Guardia");
        ene.setTotal(new BigDecimal("22130.68"));
        ene.setCantidad(1);
        ene = ambLiquidadoRepository.save(ene);

        String csvCruce = String.join("\n",
                "Tipo Prestación,Lugar de Atención,Efector,Item / Orden,Contrato,Afiliado,Plan,Cond. Iva,Fecha Realiz,Fecha Orden,Insu.,Urgen.,Auto.,Categ. Efector,Prestación,% Espec.,% Gastos.,Cant. Ayud.,Cant. Prest.,Copago,Total Ingresado,Total a Liquidar,Total Débito,Total a Pagar",
                "Consultas y Prácticas,REP ORIENTAL DEL URUGUAY 224,,1/1,2306212/1,\"ALANIS, ROSARIO\",SMG20,Grav.,28/12,28/12,0,No,,-,42040100 - Consulta Guardia,,,,1,\"0,00\",\"22.130,68\",\"22.130,68\",\"150,84\",\"21.979,84\"",
                "Consultas y Prácticas,REP ORIENTAL DEL URUGUAY 224,,2/1,2010939/1,\"ALBORNOZ, LAURA ROMINA\",ADD30,Grav.,02/01,02/01,0,No,,-,42040100 - Consulta Guardia,,,,1,\"0,00\",\"22.130,68\",\"22.130,68\",\"150,84\",\"21.979,84\"",
                "Consultas y Prácticas,REP ORIENTAL DEL URUGUAY 224,,3/1,9999999/1,\"PEREZ, JUAN\",SMG20,Grav.,15/11,15/11,0,No,,-,42040100 - Consulta Guardia,,,,1,\"0,00\",\"22.130,68\",\"22.130,68\",\"150,84\",\"21.979,84\""
        );

        MockMultipartFile mfCruce = new MockMultipartFile(
                "archivo", "679 31-991944.csv", "text/csv", csvCruce.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        ResumenConciliacionDebitosDTO resCruce = conciliacionService.procesarArchivo(mfCruce, cabCruce.getId());

        assertEquals(3, resCruce.getTotalFilasArchivo());
        assertEquals(2, resCruce.getCantidadMatcheadas());
        assertEquals(LocalDate.of(2025, 12, 28), resCruce.getItems().get(0).getFecha());
        assertEquals("MATCH_EXACTO", resCruce.getItems().get(0).getEstado());
        assertEquals(dic.getId(), resCruce.getItems().get(0).getIdAmbLiquidado());

        assertEquals(LocalDate.of(2026, 1, 2), resCruce.getItems().get(1).getFecha());
        assertEquals("MATCH_EXACTO", resCruce.getItems().get(1).getEstado());
        assertEquals(ene.getId(), resCruce.getItems().get(1).getIdAmbLiquidado());

        assertEquals(LocalDate.of(2025, 11, 15), resCruce.getItems().get(2).getFecha(),
                "Una prestación de noviembre en factura de enero 2026 debe resolverse a noviembre 2025");
    }

    @Test
    public void testSwissMedicalMejorasConciliacionCompleta() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(991945);
        cab.setFecha(LocalDate.of(2026, 9, 2));
        cab.setPeriodo(LocalDate.of(2026, 8, 1));
        cab.setCodigoCobertura("679");
        cab.setCobertura("SWISS MEDICAL GROUP");
        cab = cabeceraRepository.save(cab);

        // 1. Carnet SMG 19 dígitos (800006 + contrato 7d + miembro 2d + 4d) + apellido casada vs soltera + typo 1 letra + múltiples consultas el mismo día
        AmbLiquidado arganaraz = new AmbLiquidado();
        arganaraz.setCabecera(cab);
        arganaraz.setCarnet("8000060795987021049");
        arganaraz.setPaciente("ARGAÑARAZ FABIANA VERONICA");
        arganaraz.setFecha(LocalDate.of(2026, 8, 12));
        arganaraz.setCodigo("42040100");
        arganaraz.setDescripcion("CONSULTA DE GUARDIA");
        arganaraz.setTotalNeto(new BigDecimal("22130.68"));
        arganaraz.setTotal(new BigDecimal("24454.40"));
        arganaraz.setCantidad(1);
        arganaraz = ambLiquidadoRepository.save(arganaraz);

        // Otra guardia el mismo día y mismo importe para validar que no depende de unicidad trivial por fecha+código+importe
        AmbLiquidado otraGuardia = new AmbLiquidado();
        otraGuardia.setCabecera(cab);
        otraGuardia.setCarnet("8000061111111010001");
        otraGuardia.setPaciente("GOMEZ CARLOS ALBERTO");
        otraGuardia.setFecha(LocalDate.of(2026, 8, 12));
        otraGuardia.setCodigo("42040100");
        otraGuardia.setDescripcion("CONSULTA DE GUARDIA");
        otraGuardia.setTotalNeto(new BigDecimal("22130.68"));
        otraGuardia.setTotal(new BigDecimal("24454.40"));
        otraGuardia.setCantidad(1);
        ambLiquidadoRepository.save(otraGuardia);

        // Apellido de casada (PDF: PESCE, HILDA SUSANA) vs soltera (BD: SINESTRO HILDA SUSANA) con carnet SMG 19 dígitos
        AmbLiquidado sinestro = new AmbLiquidado();
        sinestro.setCabecera(cab);
        sinestro.setCarnet("8000060244818021068");
        sinestro.setPaciente("SINESTRO HILDA SUSANA");
        sinestro.setFecha(LocalDate.of(2026, 8, 13));
        sinestro.setCodigo("42040100");
        sinestro.setDescripcion("CONSULTA DE GUARDIA");
        sinestro.setTotalNeto(new BigDecimal("22130.68"));
        sinestro.setTotal(new BigDecimal("24454.40"));
        sinestro.setCantidad(1);
        sinestro = ambLiquidadoRepository.save(sinestro);

        // Sin carnet coincidente pero con 1 letra de diferencia y 2 guardias libres ese día (prueba fallback byDateCodeAmt + Levenshtein)
        AmbLiquidado cardozo = new AmbLiquidado();
        cardozo.setCabecera(cab);
        cardozo.setCarnet("999999999");
        cardozo.setPaciente("CARDOZO VALERIA GISELE");
        cardozo.setFecha(LocalDate.of(2026, 8, 9));
        cardozo.setCodigo("42040100");
        cardozo.setDescripcion("CONSULTA EN CONSULTORIO");
        cardozo.setTotalNeto(new BigDecimal("22130.68"));
        cardozo.setTotal(new BigDecimal("24454.40"));
        cardozo.setCantidad(1);
        cardozo = ambLiquidadoRepository.save(cardozo);

        AmbLiquidado otraGuardia09 = new AmbLiquidado();
        otraGuardia09.setCabecera(cab);
        otraGuardia09.setCarnet("8000062222222010002");
        otraGuardia09.setPaciente("PEREZ LAURA");
        otraGuardia09.setFecha(LocalDate.of(2026, 8, 9));
        otraGuardia09.setCodigo("42040100");
        otraGuardia09.setDescripcion("CONSULTA DE GUARDIA");
        otraGuardia09.setTotalNeto(new BigDecimal("22130.68"));
        otraGuardia09.setTotal(new BigDecimal("24454.40"));
        otraGuardia09.setCantidad(1);
        ambLiquidadoRepository.save(otraGuardia09);

        // 2. Dos prestaciones código 677 (no deben prorratearse como capítulo agrupado)
        AmbLiquidado mat677a = new AmbLiquidado();
        mat677a.setCabecera(cab);
        mat677a.setCarnet("8000061215506030008");
        mat677a.setPaciente("LOPEZ LUCRECIA VERONICA");
        mat677a.setFecha(LocalDate.of(2026, 5, 16));
        mat677a.setCodigo("677");
        mat677a.setDescripcion("MAT. DESCARTABLE P EXTRACCION DE SANGRE");
        mat677a.setTotalNeto(new BigDecimal("1320.79"));
        mat677a.setTotal(new BigDecimal("1459.47"));
        mat677a.setCantidad(1);
        mat677a = ambLiquidadoRepository.save(mat677a);

        AmbLiquidado mat677b = new AmbLiquidado();
        mat677b.setCabecera(cab);
        mat677b.setCarnet("8000061215506030008");
        mat677b.setPaciente("LOPEZ LUCRECIA VERONICA");
        mat677b.setFecha(LocalDate.of(2026, 5, 16));
        mat677b.setCodigo("677");
        mat677b.setDescripcion("MAT. DESCARTABLE P EXTRACCION DE SANGRE");
        mat677b.setTotalNeto(new BigDecimal("1320.79"));
        mat677b.setTotal(new BigDecimal("1459.47"));
        mat677b.setCantidad(1);
        mat677b = ambLiquidadoRepository.save(mat677b);

        // 3. Códigos distintos con empate de importe: Gliadina IgA (3006) vs IgG (3005)
        AmbLiquidado gliadinaIgg = new AmbLiquidado();
        gliadinaIgg.setCabecera(cab);
        gliadinaIgg.setCarnet("8000062144304030011");
        gliadinaIgg.setPaciente("PRECE ESPINOSA EMMA CATERINA");
        gliadinaIgg.setFecha(LocalDate.of(2026, 7, 30));
        gliadinaIgg.setCodigo("3005");
        gliadinaIgg.setDescripcion("AC. IGG ANTIPEPTIDOS DEAMINADOS DE GLIADINA");
        gliadinaIgg.setTotalNeto(new BigDecimal("16889.64"));
        gliadinaIgg.setTotal(new BigDecimal("18663.05"));
        gliadinaIgg.setCantidad(1);
        gliadinaIgg = ambLiquidadoRepository.save(gliadinaIgg);

        AmbLiquidado gliadinaIga = new AmbLiquidado();
        gliadinaIga.setCabecera(cab);
        gliadinaIga.setCarnet("8000062144304030011");
        gliadinaIga.setPaciente("PRECE ESPINOSA EMMA CATERINA");
        gliadinaIga.setFecha(LocalDate.of(2026, 7, 30));
        gliadinaIga.setCodigo("3006");
        gliadinaIga.setDescripcion("AC. IGA ANTIPEPTIDOS DEAMINADOS DE GLIADINA");
        gliadinaIga.setTotalNeto(new BigDecimal("16889.64"));
        gliadinaIga.setTotal(new BigDecimal("18663.05"));
        gliadinaIga.setCantidad(1);
        gliadinaIga = ambLiquidadoRepository.save(gliadinaIga);

        // 4. Medicamentos ambulatorios con débito parcial 2/3 identificado en Observación (ITEMS OBSERVADOS)
        AmbLiquidado salbuden = new AmbLiquidado();
        salbuden.setCabecera(cab);
        salbuden.setCarnet("8000061921347010006");
        salbuden.setPaciente("BASUALDO FLORENCIA MARIA");
        salbuden.setFecha(LocalDate.of(2026, 8, 21));
        salbuden.setCodigo("M0121308");
        salbuden.setDescripcion("SALBUDEN");
        salbuden.setTotalNeto(new BigDecimal("20449.92"));
        salbuden.setTotal(new BigDecimal("22597.16"));
        salbuden.setCantidad(1);
        salbuden = ambLiquidadoRepository.save(salbuden);

        AmbLiquidado aerovent = new AmbLiquidado();
        aerovent.setCabecera(cab);
        aerovent.setCarnet("8000061921347010006");
        aerovent.setPaciente("BASUALDO FLORENCIA MARIA");
        aerovent.setFecha(LocalDate.of(2026, 8, 21));
        aerovent.setCodigo("M0224401");
        aerovent.setDescripcion("AEROVENT");
        aerovent.setTotalNeto(new BigDecimal("13300.00"));
        aerovent.setTotal(new BigDecimal("14696.50"));
        aerovent.setCantidad(1);
        aerovent = ambLiquidadoRepository.save(aerovent);

        // Negativo de seguridad: nombres cortos de género distinto NO deben cruzarse sin carnet
        AmbLiquidado lopezMario = new AmbLiquidado();
        lopezMario.setCabecera(cab);
        lopezMario.setCarnet("8000065555555010005");
        lopezMario.setPaciente("LOPEZ MARIO");
        lopezMario.setFecha(LocalDate.of(2026, 8, 15));
        lopezMario.setCodigo("42040100");
        lopezMario.setDescripcion("CONSULTA DE GUARDIA");
        lopezMario.setTotalNeto(new BigDecimal("22130.68"));
        lopezMario.setTotal(new BigDecimal("24454.40"));
        lopezMario.setCantidad(1);
        ambLiquidadoRepository.save(lopezMario);

        AmbLiquidado otraGuardia15 = new AmbLiquidado();
        otraGuardia15.setCabecera(cab);
        otraGuardia15.setCarnet("8000066666666010006");
        otraGuardia15.setPaciente("RUIZ PEDRO");
        otraGuardia15.setFecha(LocalDate.of(2026, 8, 15));
        otraGuardia15.setCodigo("42040100");
        otraGuardia15.setDescripcion("CONSULTA DE GUARDIA");
        otraGuardia15.setTotalNeto(new BigDecimal("22130.68"));
        otraGuardia15.setTotal(new BigDecimal("24454.40"));
        otraGuardia15.setCantidad(1);
        ambLiquidadoRepository.save(otraGuardia15);

        byte[] pdfBytes = generarPdfSwissItemsObservadosPrueba(new String[][]{
                {"1/1", "795987/2", "ARAGANARAZ, FABIANA VERONICA", "SMG20", "42040100 - Consulta Guardia", "No coincide lo facturado con convenio", "Valor fact.=22130.68/ convenido=21979.84", "12/08", "1", "150,84", "150,84"},
                {"2/1", "244818/2", "PESCE, HILDA SUSANA", "SMG20", "42040100 - Consulta Guardia", "No coincide lo facturado con convenio", "Valor fact.=22130.68/ convenido=21979.84", "13/08", "1", "150,84", "150,84"},
                {"3/1", "1623036/1", "CARDOZO, VALERIA GISELLE", "SMG20", "42040100 - Consulta Guardia", "No coincide lo facturado con convenio", "Valor fact.=22130.68/ convenido=21979.84", "09/08", "1", "150,84", "150,84"},
                {"4/1", "1215506/3", "LOPEZ, LUCRECIA VERONICA", "SMG30", "677 - Material descartable para la extraccion de sangre.", "Comprobante vencido", "Comprobante vencido", "16/05", "1", "1.320,79", "1.320,79"},
                {"5/1", "1215506/3", "LOPEZ, LUCRECIA VERONICA", "SMG30", "677 - Material descartable para la extraccion de sangre.", "Comprobante vencido", "Comprobante vencido", "16/05", "1", "1.320,79", "1.320,79"},
                {"6/1", "2144304/3", "PRECE ESPINOSA, EMMA CATERINA", "SMG02", "15294 - Peptidos deaminados de gliadina IgA", "No coincide lo facturado con convenio", "Valor fact.=16889.64/ convenido=16877.10", "30/07", "1", "12,54", "12,54"},
                {"7/1", "2144304/3", "PRECE ESPINOSA, EMMA CATERINA", "SMG02", "15293 - Peptidos deaminados de gliadina IgG", "No coincide lo facturado con convenio", "Valor fact.=16889.64/ convenido=16877.10", "30/07", "1", "12,54", "12,54"},
                {"8/2", "1921347/1", "BASUALDO, FLORENCIA MARIA", "SMG30", "43120100 - Medicamentos en ambulatorio", "Conven<>fact.(visual)", "Se reconoce 1/3 Salbuden. Se debita el resto por exceso", "21/08", "1", "13.633,28", "13.633,28"},
                {"9/2", "1921347/1", "BASUALDO, FLORENCIA MARIA", "SMG30", "43120100 - Medicamentos en ambulatorio", "Conven<>fact.(visual)", "Se reconoce 1/3 Aerovent. Se debita el resto por exceso", "21/08", "1", "8.866,66", "8.866,66"},
                {"10/1", "7777777/1", "LOPEZ, MARIA", "SMG20", "42040100 - Consulta Guardia", "No coincide lo facturado con convenio", "Valor fact.=22130.68/ convenido=21979.84", "15/08", "1", "150,84", "150,84"}
        });

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "679 31-991945 motivo débito.pdf", "application/pdf", pdfBytes);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(10, res.getTotalFilasArchivo());
        // Deben matchear los 9 casos válidos y NO matchear LOPEZ MARIA vs LOPEZ MARIO
        assertEquals(9, res.getCantidadMatcheadas());
        assertEquals(1, res.getCantidadPendientes());

        assertEquals("MATCH_EXACTO", res.getItems().get(0).getEstado());
        assertEquals(arganaraz.getId(), res.getItems().get(0).getIdAmbLiquidado());

        assertEquals("MATCH_EXACTO", res.getItems().get(1).getEstado());
        assertEquals(sinestro.getId(), res.getItems().get(1).getIdAmbLiquidado());

        assertEquals("MATCH_EXACTO", res.getItems().get(2).getEstado());
        assertEquals(cardozo.getId(), res.getItems().get(2).getIdAmbLiquidado());

        // Ambos 677 deben ser MATCH_EXACTO a registros distintos (sin prorrateo)
        assertEquals("MATCH_EXACTO", res.getItems().get(3).getEstado());
        assertEquals("MATCH_EXACTO", res.getItems().get(4).getEstado());
        assertNotEquals(res.getItems().get(3).getIdAmbLiquidado(), res.getItems().get(4).getIdAmbLiquidado());
        assertTrue(java.util.Set.of(mat677a.getId(), mat677b.getId()).containsAll(
                java.util.List.of(res.getItems().get(3).getIdAmbLiquidado(), res.getItems().get(4).getIdAmbLiquidado())));

        // IgA -> 3006 e IgG -> 3005 exactos
        assertEquals("MATCH_EXACTO", res.getItems().get(5).getEstado());
        assertEquals(gliadinaIga.getId(), res.getItems().get(5).getIdAmbLiquidado());
        assertEquals("MATCH_EXACTO", res.getItems().get(6).getEstado());
        assertEquals(gliadinaIgg.getId(), res.getItems().get(6).getIdAmbLiquidado());

        // Medicamentos parciales por observación -> Salbuden y Aerovent exactos
        assertEquals("MATCH_EXACTO", res.getItems().get(7).getEstado());
        assertEquals(salbuden.getId(), res.getItems().get(7).getIdAmbLiquidado());
        assertEquals("MATCH_EXACTO", res.getItems().get(8).getEstado());
        assertEquals(aerovent.getId(), res.getItems().get(8).getIdAmbLiquidado());

        // Seguridad: LOPEZ MARIA NO debe matchear a LOPEZ MARIO
        assertEquals("NO_ENCONTRADO", res.getItems().get(9).getEstado());
    }

    private byte[] generarPdfSwissItemsObservadosPrueba(String[][] filas) throws Exception {
        try (org.apache.pdfbox.pdmodel.PDDocument pdDoc = new org.apache.pdfbox.pdmodel.PDDocument();
             ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            org.apache.pdfbox.pdmodel.PDPage page = new org.apache.pdfbox.pdmodel.PDPage(
                    new org.apache.pdfbox.pdmodel.common.PDRectangle(841.89f, 595.28f));
            pdDoc.addPage(page);
            org.apache.pdfbox.pdmodel.font.PDType1Font font = new org.apache.pdfbox.pdmodel.font.PDType1Font(
                    org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA);

            float[][] cols = {
                    {7, 43}, {43, 93}, {93, 203}, {203, 247}, {247, 447},
                    {447, 531}, {531, 641}, {641, 689}, {689, 727}, {727, 783}, {783, 835}
            };
            String[] headers1 = {"Item /", "Contrato", "Afiliado", "Plan", "Prestacion", "Error", "Observacion", "Fecha", "Cant.", "Valor Unit.", "Total Ord."};

            try (org.apache.pdfbox.pdmodel.PDPageContentStream cs = new org.apache.pdfbox.pdmodel.PDPageContentStream(pdDoc, page)) {
                drawPdfText(cs, font, 9, 374, 560, "ITEMS OBSERVADOS");
                drawPdfText(cs, font, 8, 7, 540, "Prestador: Clinica Modelo de Moron (Cod: 1173)");
                drawPdfText(cs, font, 8, 7, 528, "Periodo: 08/2026");
                drawPdfText(cs, font, 8, 7, 514, "Comprobante presentado por Prestador");
                drawPdfText(cs, font, 8, 7, 502, "Tipo Comprobante: FE");
                drawPdfText(cs, font, 8, 7, 490, "N° Comprobante: A0003100991945");
                drawPdfText(cs, font, 8, 7, 476, "Comprobantes emitidos por SMG");

                float headerY = 450;
                for (int c = 0; c < headers1.length; c++) {
                    float w = font.getStringWidth(headers1[c]) / 1000.0f * 5.5f;
                    drawPdfText(cs, font, 5.5f, (cols[c][0] + cols[c][1] - w) / 2.0f, headerY, headers1[c]);
                }
                float wOrd = font.getStringWidth("Orden") / 1000.0f * 5.5f;
                drawPdfText(cs, font, 5.5f, (cols[0][0] + cols[0][1] - wOrd) / 2.0f, headerY - 8, "Orden");
                float wReal = font.getStringWidth("Realizac.") / 1000.0f * 5.5f;
                drawPdfText(cs, font, 5.5f, (cols[7][0] + cols[7][1] - wReal) / 2.0f, headerY - 8, "Realizac.");

                float y = 428;
                for (String[] row : filas) {
                    for (int c = 0; c < row.length; c++) {
                        drawPdfText(cs, font, 3.5f, cols[c][0] + 2.0f, y, row[c]);
                    }
                    y -= 18;
                }
            }
            pdDoc.save(baos);
            return baos.toByteArray();
        }
    }

    private void drawPdfText(org.apache.pdfbox.pdmodel.PDPageContentStream cs,
                             org.apache.pdfbox.pdmodel.font.PDType1Font font,
                             float size, float x, float y, String text) throws Exception {
        cs.beginText();
        cs.setFont(font, size);
        cs.newLineAtOffset(x, y);
        cs.showText(text);
        cs.endText();
    }

    private byte[] generarPdfMedifePrueba(String[]... paginasLineas) throws Exception {
        try (org.apache.pdfbox.pdmodel.PDDocument pdDoc = new org.apache.pdfbox.pdmodel.PDDocument();
             ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            org.apache.pdfbox.pdmodel.font.PDType1Font font = new org.apache.pdfbox.pdmodel.font.PDType1Font(
                    org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA
            );
            for (String[] lineas : paginasLineas) {
                org.apache.pdfbox.pdmodel.PDPage page = new org.apache.pdfbox.pdmodel.PDPage();
                pdDoc.addPage(page);
                try (org.apache.pdfbox.pdmodel.PDPageContentStream cs = new org.apache.pdfbox.pdmodel.PDPageContentStream(pdDoc, page)) {
                    cs.beginText();
                    cs.setFont(font, 9);
                    cs.newLineAtOffset(30, 750);
                    for (String linea : lineas) {
                        cs.showText(linea);
                        cs.newLineAtOffset(0, -18);
                    }
                    cs.endText();
                }
            }
            pdDoc.save(baos);
            return baos.toByteArray();
        }
    }

    private byte[] generarExcelGenericoPrueba(Object[][] filas) throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Debitos");
            String[] headers = {"SOCIO", "PACIENTE", "FECHA", "CODIGO", "FACTURADO", "DEBITADO", "Motivo de Débito"};
            Row headerRow = sheet.createRow(0);
            for (int c = 0; c < headers.length; c++) {
                headerRow.createCell(c).setCellValue(headers[c]);
            }
            int rowNum = 1;
            for (Object[] fila : filas) {
                Row r = sheet.createRow(rowNum++);
                for (int c = 0; c < fila.length; c++) {
                    Object v = fila[c];
                    if (v instanceof Number n) {
                        r.createCell(c).setCellValue(n.doubleValue());
                    } else if (v != null) {
                        r.createCell(c).setCellValue(v.toString());
                    }
                }
            }
            wb.write(baos);
            return baos.toByteArray();
        }
    }

    @Test
    public void testEquivalenciaCodigoOpcionB_GrupoFamiliar_YDuplicadosIdenticos() throws Exception {
        // Sembrar equivalencias manuales para cobertura de prueba 750T
        String cobTest = "750T";
        for (String[] par : new String[][]{
                {"6171", "661035", "0", null},
                {"6172", "661040", "0", null},
                {"1000", "667001", "0", null},
                {"438801", "2430101", "3", "CLINICA MEDICA"},
                {"438802", "2430101", "5", "CIRUGIA GENERAL"}
        }) {
            if (equivalenciaCodigoPrestacionRepository
                    .findByCodigoCoberturaAndCodigoInternoAndCodigoInstitucionAndIdespe(cobTest, par[0], par[1], Integer.parseInt(par[2]))
                    .isEmpty()) {
                EquivalenciaCodigoPrestacion eq = new EquivalenciaCodigoPrestacion();
                eq.setCodigoCobertura(cobTest);
                eq.setCodigoInterno(par[0]);
                eq.setCodigoInstitucion(par[1]);
                eq.setIdespe(Integer.parseInt(par[2]));
                eq.setEspecialidad(par[3]);
                eq.setOrigen("MANUAL");
                eq.setActivo(true);
                equivalenciaCodigoPrestacionRepository.save(eq);
            }
        }
        equivalenciaCodigoPrestacionService.evictTodaCache();

        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(998811);
        cab.setCodigoCobertura(cobTest);
        cab.setCobertura("OMINT TEST");
        cab.setTiporegistro("Ambulatorios");
        cab.setFecha(LocalDate.of(2026, 10, 31));
        cab = cabeceraRepository.save(cab);

        // Grupo familiar mismo carnet base 49541147 con sub-miembros /01 y /03 el mismo día y mismo importe ($6530.05)
        AmbLiquidado normaHdl = new AmbLiquidado();
        normaHdl.setCabecera(cab);
        normaHdl.setCarnet("4-9541147-01-01-2");
        normaHdl.setPaciente("RAMALLO LUNARIO NORMA KARINA");
        normaHdl.setFecha(LocalDate.of(2026, 9, 29));
        normaHdl.setCodigo("6171");
        normaHdl.setDescripcion("COLESTEROL HDL");
        normaHdl.setTotalNeto(new BigDecimal("6530.05"));
        normaHdl.setTotal(new BigDecimal("6530.05"));
        normaHdl.setCantidad(1);
        normaHdl = ambLiquidadoRepository.save(normaHdl);

        AmbLiquidado normaLdl = new AmbLiquidado();
        normaLdl.setCabecera(cab);
        normaLdl.setCarnet("4-9541147-01-01-2");
        normaLdl.setPaciente("RAMALLO LUNARIO NORMA KARINA");
        normaLdl.setFecha(LocalDate.of(2026, 9, 29));
        normaLdl.setCodigo("6172");
        normaLdl.setDescripcion("COLESTEROL LDL");
        normaLdl.setTotalNeto(new BigDecimal("6530.05"));
        normaLdl.setTotal(new BigDecimal("6530.05"));
        normaLdl.setCantidad(1);
        normaLdl = ambLiquidadoRepository.save(normaLdl);

        AmbLiquidado alejHdl = new AmbLiquidado();
        alejHdl.setCabecera(cab);
        alejHdl.setCarnet("4-9541147-03-01-6");
        alejHdl.setPaciente("DAZA RAMALLO ALEJANDRA NOEMI");
        alejHdl.setFecha(LocalDate.of(2026, 9, 29));
        alejHdl.setCodigo("6171");
        alejHdl.setDescripcion("COLESTEROL HDL");
        alejHdl.setTotalNeto(new BigDecimal("6530.05"));
        alejHdl.setTotal(new BigDecimal("6530.05"));
        alejHdl.setCantidad(1);
        alejHdl = ambLiquidadoRepository.save(alejHdl);

        // Duplicados idénticos K-a-K: dos 1000 APB del mismo paciente en el mismo día
        AmbLiquidado vegaApb1 = new AmbLiquidado();
        vegaApb1.setCabecera(cab);
        vegaApb1.setCarnet("4-1112223-00-01-1");
        vegaApb1.setPaciente("VEGA JULIAN");
        vegaApb1.setFecha(LocalDate.of(2026, 10, 5));
        vegaApb1.setCodigo("1000");
        vegaApb1.setDescripcion("ACTO PROFESIONAL BIOQUIMICO (APB)");
        vegaApb1.setTotalNeto(new BigDecimal("25400.00"));
        vegaApb1.setTotal(new BigDecimal("25400.00"));
        vegaApb1.setCantidad(1);
        vegaApb1 = ambLiquidadoRepository.save(vegaApb1);

        AmbLiquidado vegaApb2 = new AmbLiquidado();
        vegaApb2.setCabecera(cab);
        vegaApb2.setCarnet("4-1112223-00-01-1");
        vegaApb2.setPaciente("VEGA JULIAN");
        vegaApb2.setFecha(LocalDate.of(2026, 10, 5));
        vegaApb2.setCodigo("1000");
        vegaApb2.setDescripcion("ACTO PROFESIONAL BIOQUIMICO (APB)");
        vegaApb2.setTotalNeto(new BigDecimal("25400.00"));
        vegaApb2.setTotal(new BigDecimal("25400.00"));
        vegaApb2.setCantidad(1);
        vegaApb2 = ambLiquidadoRepository.save(vegaApb2);

        // Equivalencia 1:N desempatada por especialidad (CLINICA MEDICA vs CIRUGIA GENERAL)
        AmbLiquidado espeClinica = new AmbLiquidado();
        espeClinica.setCabecera(cab);
        espeClinica.setCarnet("4-2223334-00-01-1");
        espeClinica.setPaciente("PEREZ LAURA");
        espeClinica.setFecha(LocalDate.of(2026, 10, 10));
        espeClinica.setCodigo("438801");
        espeClinica.setDescripcion("HABITACION INDIVIDUAL");
        espeClinica.setEspecialidad("CLINICA MEDICA");
        espeClinica.setTotalNeto(new BigDecimal("50000.00"));
        espeClinica.setTotal(new BigDecimal("50000.00"));
        espeClinica.setCantidad(1);
        espeClinica = ambLiquidadoRepository.save(espeClinica);

        AmbLiquidado espeCirugia = new AmbLiquidado();
        espeCirugia.setCabecera(cab);
        espeCirugia.setCarnet("4-2223334-00-01-1");
        espeCirugia.setPaciente("PEREZ LAURA");
        espeCirugia.setFecha(LocalDate.of(2026, 10, 10));
        espeCirugia.setCodigo("438802");
        espeCirugia.setDescripcion("HABITACION INDIVIDUAL");
        espeCirugia.setEspecialidad("OTRA");
        espeCirugia.setTotalNeto(new BigDecimal("50000.00"));
        espeCirugia.setTotal(new BigDecimal("50000.00"));
        espeCirugia.setCantidad(1);
        espeCirugia = ambLiquidadoRepository.save(espeCirugia);

        byte[] xlsx = generarExcelGenericoPrueba(new Object[][]{
                {"49541147/01", "RAMALLO LUNARIO,NORMA K.", "29/09/2026", "66.10.35", 6530.05, 12.76, "Diferencia de arancel"},
                {"49541147/01", "RAMALLO LUNARIO,NORMA K.", "29/09/2026", "66.10.40", 6530.05, 12.76, "Diferencia de arancel"},
                {"49541147/03", "DAZA RAMALLO,ALEJANDRA N.", "29/09/2026", "66.10.35", 6530.05, 12.76, "Diferencia de arancel"},
                {"41112223/00", "VEGA,JULIAN", "05/10/2026", "66.70.01", 25400.00, 400.00, "Diferencia de arancel"},
                {"41112223/00", "VEGA,JULIAN", "05/10/2026", "66.70.01", 25400.00, 400.00, "Diferencia de arancel"},
                {"42223334/00", "PEREZ,LAURA", "10/10/2026", "02430101", 50000.00, 1000.00, "Diferencia de arancel"}
        });

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "generico_equiv_test.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(6, res.getCantidadMatcheadas(), "Los 6 ítems (equivalencias, grupo familiar, doble APB y 1:N especialidad) deben matchear");
        assertEquals(0, res.getCantidadPendientes());
        assertEquals(normaHdl.getId(), res.getItems().get(0).getIdAmbLiquidado());
        assertEquals(normaLdl.getId(), res.getItems().get(1).getIdAmbLiquidado());
        assertEquals(alejHdl.getId(), res.getItems().get(2).getIdAmbLiquidado());
        assertEquals(vegaApb1.getId(), res.getItems().get(3).getIdAmbLiquidado());
        assertEquals(vegaApb2.getId(), res.getItems().get(4).getIdAmbLiquidado());
        assertEquals(espeClinica.getId(), res.getItems().get(5).getIdAmbLiquidado());
    }

    @Test
    public void testInternadosToleranciaFechaYSugerenciaOtraFacturaPorTotalNeto() throws Exception {
        // 1) Factura de Internados: ingreso 08/10, práctica 09/10 con importe único $76197.00
        Cabecera cabInt = new Cabecera();
        cabInt.setTipo("FCE");
        cabInt.setLetra("A");
        cabInt.setPtovta(30);
        cabInt.setNumero(992235);
        cabInt.setCodigoCobertura("750I");
        cabInt.setCobertura("OMINT INTERNADOS");
        cabInt.setTiporegistro("Internados");
        cabInt.setFecha(LocalDate.of(2026, 10, 30));
        cabInt = cabeceraRepository.save(cabInt);

        AmbLiquidado cabreraPcr = new AmbLiquidado();
        cabreraPcr.setCabecera(cabInt);
        cabreraPcr.setCarnet("2-0383774-01-01-1");
        cabreraPcr.setPaciente("CABRERA JULIETA");
        cabreraPcr.setFecha(LocalDate.of(2026, 10, 9));
        cabreraPcr.setFechaIngreso(LocalDate.of(2026, 10, 8));
        cabreraPcr.setFechaEgreso(LocalDate.of(2026, 10, 11));
        cabreraPcr.setCodigo("2198");
        cabreraPcr.setDescripcion("ADENOVIRUS PCR");
        cabreraPcr.setTiporegistro("Internados");
        cabreraPcr.setTotalNeto(new BigDecimal("76197.00"));
        cabreraPcr.setTotal(new BigDecimal("76197.00"));
        cabreraPcr.setCantidad(1);
        cabreraPcr = ambLiquidadoRepository.save(cabreraPcr);

        byte[] xlsxInt = generarExcelGenericoPrueba(new Object[][]{
                {"20383774/01", "CABRERA,JULIETA", "08/10/2026", "60.01.05", 76197.00, 76197.00, "Gravado - No corresponde"}
        });
        MockMultipartFile mfInt = new MockMultipartFile(
                "archivo", "generico_int_test.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxInt);
        ResumenConciliacionDebitosDTO resInt = conciliacionService.procesarArchivo(mfInt, cabInt.getId());

        assertEquals(1, resInt.getCantidadMatcheadas(), "Internado con fecha de ingreso distinta a fecha de práctica debe matchear por importe unívoco en rango");
        assertEquals(cabreraPcr.getId(), resInt.getItems().get(0).getIdAmbLiquidado());

        // 2) Sugerencia en otra factura por total_neto cuando el paciente tiene una fila vieja score=0 en la factura actual
        Cabecera cabActual = new Cabecera();
        cabActual.setTipo("FCE");
        cabActual.setLetra("A");
        cabActual.setPtovta(31);
        cabActual.setNumero(991988);
        cabActual.setCodigoCobertura("750O");
        cabActual.setCobertura("OMINT OTRAS");
        cabActual.setTiporegistro("Ambulatorios");
        cabActual.setFecha(LocalDate.of(2026, 10, 31));
        cabActual = cabeceraRepository.save(cabActual);

        AmbLiquidado filaOctubre = new AmbLiquidado();
        filaOctubre.setCabecera(cabActual);
        filaOctubre.setCodigoCobertura("750O");
        filaOctubre.setCarnet("4-8887776-00-01-1");
        filaOctubre.setPaciente("GOMEZ RICARDO");
        filaOctubre.setFecha(LocalDate.of(2026, 10, 15));
        filaOctubre.setCodigo("420101");
        filaOctubre.setDescripcion("CONSULTA EN CONSULTORIO");
        filaOctubre.setTotalNeto(new BigDecimal("12000.00"));
        filaOctubre.setTotal(new BigDecimal("12000.00"));
        filaOctubre.setCantidad(1);
        ambLiquidadoRepository.save(filaOctubre);

        Cabecera cabAnterior = new Cabecera();
        cabAnterior.setTipo("FCE");
        cabAnterior.setLetra("A");
        cabAnterior.setPtovta(31);
        cabAnterior.setNumero(991885);
        cabAnterior.setCodigoCobertura("750O");
        cabAnterior.setCobertura("OMINT OTRAS");
        cabAnterior.setTiporegistro("Ambulatorios");
        cabAnterior.setFecha(LocalDate.of(2026, 7, 31));
        cabAnterior = cabeceraRepository.save(cabAnterior);

        AmbLiquidado filaJulio = new AmbLiquidado();
        filaJulio.setCabecera(cabAnterior);
        filaJulio.setCodigoCobertura("750O");
        filaJulio.setCarnet("4-8887776-00-01-1");
        filaJulio.setPaciente("GOMEZ RICARDO");
        filaJulio.setFecha(LocalDate.of(2026, 7, 2));
        filaJulio.setCodigo("180112");
        filaJulio.setDescripcion("ECOGRAFIA ABDOMINAL");
        filaJulio.setTotalNeto(new BigDecimal("35000.00"));
        filaJulio.setIva(new BigDecimal("3675.00"));
        filaJulio.setTotal(new BigDecimal("38675.00"));
        filaJulio.setCantidad(1);
        filaJulio = ambLiquidadoRepository.save(filaJulio);

        // Débito de julio debitando el NETO ($35000.00) con facturado=0.00
        byte[] xlsxOtras = generarExcelGenericoPrueba(new Object[][]{
                {"48887776/00", "GOMEZ,RICARDO", "02/07/2026", "99.99.99", 0.00, 35000.00, "Gravado - No corresponde"}
        });
        MockMultipartFile mfOtras = new MockMultipartFile(
                "archivo", "generico_otras_test.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxOtras);
        ResumenConciliacionDebitosDTO resOtras = conciliacionService.procesarArchivo(mfOtras, cabActual.getId());

        assertEquals(0, resOtras.getCantidadMatcheadas());
        assertEquals(1, resOtras.getCantidadPendientes());
        assertEquals("FCE A 0031-00991885", resOtras.getItems().get(0).getComprobanteSugerido(),
                "Debe sugerir la factura anterior matcheando por total_neto aunque el paciente tenga una fila lejana en la factura actual");
        assertEquals(filaJulio.getId(), resOtras.getItems().get(0).getIdPrestacionSugerida());
    }

    @Test
    public void testOmintPdf750_30_2235_ComentariosYHomologacionSinFalsoPositivoIva() throws Exception {
        File file = new File("D:/yanina.domine/Escritorio/Debitos/detalles de debitos/750 30-2235.pdf");
        if (!file.exists()) {
            file = new File("D:/yanina.domine/Escritorio/detalles de debitos/750 30-2235.pdf");
        }
        if (file.exists()) {
            try (FileInputStream fis = new FileInputStream(file)) {
                MockMultipartFile mf = new MockMultipartFile("archivo", file.getName(), "application/pdf", fis);
                ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, null);

                assertNotNull(res);
                assertEquals("750", res.getCodigoCobertura());
                assertEquals(3, res.getItems().size());

                // Item 1: CABRERA, JULIETA -> Falta documentación respaldatoria
                DebitoConciliadoItemDTO it1 = res.getItems().get(0);
                assertEquals("Falta documentación respaldatoria. falta de presupuesto autorizado", it1.getComentarios());
                assertEquals("Falta de documentación avalatoria", it1.getMotivoHomologado());

                // Item 2: CANCELLERI, DELIA FRANCISCA -> Según criterio de Auditoría Médica
                DebitoConciliadoItemDTO it2 = res.getItems().get(1);
                assertEquals(
                        "Según criterio de Auditoría Médica. Pte.cursando pop alejado de reemplazo total de cadera izq. que acude a control ambulatorio por traumat.quienes por mal manejo de dolor indican internación. El día 22/09 se encuentra recibiendo medic.VOcon buen cont",
                        it2.getComentarios());
                assertEquals("Diferencia de criterio médico", it2.getMotivoHomologado());

                // Item 3: PAGAN, RICARDO ANIBAL -> Contiene "sin conducta activa" (NO debe dar falso positivo de IVA)
                DebitoConciliadoItemDTO it3 = res.getItems().get(2);
                assertEquals(
                        "Según criterio de Auditoría Médica. Pte, que consulta por TEC sin pérdida de conocimiento con TAC encéfalo sp. Es evaluado por cardiol.sin conducta activa por especialidad. Se acepta intern,breve en lugar de mod día cama adulto (se ajusta diferencia)",
                        it3.getComentarios());
                assertEquals("Diferencia de criterio médico", it3.getMotivoHomologado());
            }
        }

        // Prueba sintética en Excel con códigos explícitos vs texto libre inválido
        byte[] xlsxHeur = generarExcelGenericoPrueba(new Object[][]{
                {"11111111/00", "PACIENTE UNO", "07/10/2026", "439002", 552108.37, 462643.24, "2.6"},
                {"22222222/00", "PACIENTE DOS", "08/10/2026", "600105", 76197.00, 76197.00, "4.6"},
                {"33333333/00", "PACIENTE TRES", "09/10/2026", "420101", 10000.00, 1050.00, "1.12"},
                {"44444444/00", "PACIENTE CUATRO", "10/10/2026", "420101", 10000.00, 10000.00, "Texto libre sin codigo"}
        });
        MockMultipartFile mfHeur = new MockMultipartFile(
                "archivo", "generico_heur_iva_test.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxHeur);
        ResumenConciliacionDebitosDTO resHeur = conciliacionService.procesarArchivo(mfHeur, null);

        assertEquals(4, resHeur.getItems().size());
        assertEquals("Diferencia de criterio médico", resHeur.getItems().get(0).getMotivoHomologado());
        assertEquals("Falta de documentación avalatoria", resHeur.getItems().get(1).getMotivoHomologado());
        assertEquals("Iva mal facturado", resHeur.getItems().get(2).getMotivoHomologado());
        assertNull(resHeur.getItems().get(3).getMotivoHomologado(),
                "En Excel, un texto libre o código inválido debe quedar vacío y marcar error");
        assertTrue(Boolean.TRUE.equals(resHeur.getItems().get(3).getMotivoCodigoInvalido()));
    }

    @Test
    public void testPremedicExcel810_IngreValorYExtenDenoConciliacion() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FAC");
        cab.setLetra("A");
        cab.setPtovta(30);
        cab.setNumero(995420);
        cab.setCodigoCobertura("810");
        cab.setCobertura("GRUPO DDM S.A. ( PREMEDIC )");
        cab.setTiporegistro("Internados");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado modClinico = new AmbLiquidado();
        modClinico.setCabecera(cab);
        modClinico.setCarnet("38428605/00");
        modClinico.setPaciente("MARTIN, EVELYN DAIANA");
        modClinico.setFecha(LocalDate.of(2026, 6, 4));
        modClinico.setCodigo("43010007");
        modClinico.setDescripcion("Modulo Dia Clinico Habitacion Compartida");
        modClinico.setTotal(new BigDecimal("3946476.00"));
        modClinico.setCantidad(8);
        modClinico.setTiporegistro("Internados");
        modClinico = ambLiquidadoRepository.save(modClinico);

        AmbLiquidado desc1 = new AmbLiquidado();
        desc1.setCabecera(cab);
        desc1.setCarnet("24625393/00");
        desc1.setPaciente("BARRIENTOS, LIDIA ROSANA");
        desc1.setFecha(LocalDate.of(2026, 6, 17));
        desc1.setCodigo("M001");
        desc1.setGrupo("DESCARTABLES");
        desc1.setDescripcion("MALLA QUIRURGICA DESCARTABLE");
        desc1.setTotal(new BigDecimal("470150.00"));
        desc1.setCantidad(1);
        desc1.setTiporegistro("Internados");
        desc1 = ambLiquidadoRepository.save(desc1);

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("moron fc 995420");
            Row hdr = sheet.createRow(0);
            String[] cols = {"item", "contra", "inte", "afi", "fecha", "total", "prestac", "exten_deno", "ingre_valor"};
            for (int i = 0; i < cols.length; i++) {
                hdr.createCell(i).setCellValue(cols[i]);
            }

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue(13);
            r1.createCell(1).setCellValue("38428605");
            r1.createCell(2).setCellValue("00");
            r1.createCell(3).setCellValue("MARTIN, EVELYN DAIANA");
            r1.createCell(4).setCellValue("04/06/2026");
            r1.createCell(5).setCellValue(5903515.57);
            r1.createCell(6).setCellValue("43010007  -Modulo Dia Clinico Habitacion Compartida");
            r1.createCell(7).setCellValue("SE DEBE FACTURAR CON NOTA NO DEBE ESTAR INCLUIDA EN FACTURACION MENSUAL");
            r1.createCell(8).setCellValue(1973238.00);

            Row r2 = sheet.createRow(2);
            r2.createCell(0).setCellValue(2);
            r2.createCell(1).setCellValue("24625393");
            r2.createCell(2).setCellValue("00");
            r2.createCell(3).setCellValue("BARRIENTOS, LIDIA ROSANA");
            r2.createCell(4).setCellValue("17/06/2026");
            r2.createCell(5).setCellValue(8970632.98);
            r2.createCell(6).setCellValue("Mat.descartable");
            r2.createCell(7).setCellValue("NO ENVIAN AUTORIZACION");
            r2.createCell(8).setCellValue(470150.00);

            wb.write(baos);
            xlsx = baos.toByteArray();
        }

        // Subir sin "810" en el nombre de archivo para verificar además la resolución por hint de cabecera
        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "moron fc 995420.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals("810", res.getCodigoCobertura());
        assertEquals(2, res.getItems().size());
        assertEquals(2, res.getCantidadMatcheadas());
        assertEquals(0, res.getCantidadPendientes());
        assertEquals(0, new BigDecimal("2443388.00").compareTo(res.getTotalDebitadoArchivo()));

        DebitoConciliadoItemDTO itMod = res.getItems().get(0);
        assertEquals("MATCH_EXACTO", itMod.getEstado());
        assertEquals(modClinico.getId(), itMod.getIdAmbLiquidado());
        assertEquals(0, new BigDecimal("1973238.00").compareTo(itMod.getDebitado()));
        assertEquals("SE DEBE FACTURAR CON NOTA NO DEBE ESTAR INCLUIDA EN FACTURACION MENSUAL", itMod.getComentarios());
        assertEquals("SE DEBE FACTURAR CON NOTA NO DEBE ESTAR INCLUIDA EN FACTURACION MENSUAL", itMod.getMotivoOriginal());
        assertNull(itMod.getMotivoHomologado(),
                "'NO DEBE ESTAR INCLUIDA EN FACTURACION MENSUAL' no debe disparar falso positivo de 'Prestaciones incluidas en otra'");

        DebitoConciliadoItemDTO itDesc = res.getItems().get(1);
        assertTrue("MATCH_EXACTO".equals(itDesc.getEstado()) || "MATCH_PRORRATEO".equals(itDesc.getEstado()));
        assertEquals(desc1.getId(), itDesc.getIdAmbLiquidado());
        assertEquals(0, new BigDecimal("470150.00").compareTo(itDesc.getDebitado()));
        assertEquals("NO ENVIAN AUTORIZACION", itDesc.getComentarios());
        assertEquals("NO ENVIAN AUTORIZACION", itDesc.getMotivoOriginal());
        assertNull(itDesc.getMotivoHomologado(), "En Excel sin columna 'Motivo de Débito' no debe autocompletarse el motivo");
        assertFalse(Boolean.TRUE.equals(itDesc.getMotivoCodigoInvalido()));
        assertTrue(res.getColumnasFaltantesArchivo().contains("Motivo de Débito"));
    }

    @Test
    public void testPremedicExcel810_InternadosSubsetSumPorTotalNetoYDiscrepanciaDeFecha() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FAC");
        cab.setLetra("A");
        cab.setPtovta(30);
        cab.setNumero(995421);
        cab.setCodigoCobertura("810");
        cab.setCobertura("GRUPO DDM S.A. ( PREMEDIC )");
        cab.setTiporegistro("Internados");
        cab = cabeceraRepository.save(cab);

        // Descartable menor del día de ingreso (16/04/2026) que NO debe absorber el débito de $493.552,56
        AmbLiquidado descIngreso = new AmbLiquidado();
        descIngreso.setCabecera(cab);
        descIngreso.setCarnet("12785368/01");
        descIngreso.setPaciente("PURITA JORGE EDUARDO");
        descIngreso.setFecha(LocalDate.of(2026, 4, 16));
        descIngreso.setFechaIngreso(LocalDate.of(2026, 4, 16));
        descIngreso.setFechaEgreso(LocalDate.of(2026, 4, 22));
        descIngreso.setCodigo("M999");
        descIngreso.setGrupo("DESCARTABLES");
        descIngreso.setDescripcion("JERINGA DESCARTABLE 10ML");
        descIngreso.setTotalNeto(new BigDecimal("500.00"));
        descIngreso.setTotal(new BigDecimal("552.50"));
        descIngreso.setCantidad(1);
        descIngreso.setTiporegistro("Internados");
        descIngreso = ambLiquidadoRepository.save(descIngreso);

        // 4 materiales del 21/04/2026 cuya suma de Total Neto es exactamente $493.552,56 (Total con IVA = $545.375,58)
        AmbLiquidado m1 = new AmbLiquidado();
        m1.setCabecera(cab);
        m1.setCarnet("12785368/01");
        m1.setPaciente("PURITA JORGE EDUARDO");
        m1.setFecha(LocalDate.of(2026, 4, 21));
        m1.setFechaIngreso(LocalDate.of(2026, 4, 16));
        m1.setFechaEgreso(LocalDate.of(2026, 4, 22));
        m1.setCodigo("MMAC01");
        m1.setGrupo("PROTESIS");
        m1.setDescripcion("1/3 ANSA DE CORTE BIPOLAR 24 FR WOLF");
        m1.setTotalNeto(new BigDecimal("240660.00"));
        m1.setTotal(new BigDecimal("265929.30"));
        m1.setCantidad(1);
        m1.setTiporegistro("Internados");
        m1 = ambLiquidadoRepository.save(m1);

        AmbLiquidado m2 = new AmbLiquidado();
        m2.setCabecera(cab);
        m2.setCarnet("12785368/01");
        m2.setPaciente("PURITA JORGE EDUARDO");
        m2.setFecha(LocalDate.of(2026, 4, 21));
        m2.setFechaIngreso(LocalDate.of(2026, 4, 16));
        m2.setFechaEgreso(LocalDate.of(2026, 4, 22));
        m2.setCodigo("MMAC02");
        m2.setGrupo("PROTESIS");
        m2.setDescripcion("CATETER URETERAL DOBLE J 6FRX26CM COOK");
        m2.setTotalNeto(new BigDecimal("163687.52"));
        m2.setTotal(new BigDecimal("180874.71"));
        m2.setCantidad(1);
        m2.setTiporegistro("Internados");
        m2 = ambLiquidadoRepository.save(m2);

        AmbLiquidado m3 = new AmbLiquidado();
        m3.setCabecera(cab);
        m3.setCarnet("12785368/01");
        m3.setPaciente("PURITA JORGE EDUARDO");
        m3.setFecha(LocalDate.of(2026, 4, 21));
        m3.setFechaIngreso(LocalDate.of(2026, 4, 16));
        m3.setFechaEgreso(LocalDate.of(2026, 4, 22));
        m3.setCodigo("ALMG01");
        m3.setGrupo("PROTESIS");
        m3.setDescripcion("ALAMBRE GUIA HIDROF ANG. 0.035MMX145CM COOK");
        m3.setTotalNeto(new BigDecimal("71868.00"));
        m3.setTotal(new BigDecimal("79414.14"));
        m3.setCantidad(1);
        m3.setTiporegistro("Internados");
        m3 = ambLiquidadoRepository.save(m3);

        AmbLiquidado m4 = new AmbLiquidado();
        m4.setCabecera(cab);
        m4.setCarnet("12785368/01");
        m4.setPaciente("PURITA JORGE EDUARDO");
        m4.setFecha(LocalDate.of(2026, 4, 21));
        m4.setFechaIngreso(LocalDate.of(2026, 4, 16));
        m4.setFechaEgreso(LocalDate.of(2026, 4, 22));
        m4.setCodigo("MMCT01");
        m4.setGrupo("PROTESIS");
        m4.setDescripcion("1/3 CATETER URETERAL OPEN END 6FRX70CM COOK");
        m4.setTotalNeto(new BigDecimal("17337.04"));
        m4.setTotal(new BigDecimal("19157.43"));
        m4.setCantidad(1);
        m4.setTiporegistro("Internados");
        m4 = ambLiquidadoRepository.save(m4);

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("moron fc 995421");
            Row hdr = sheet.createRow(0);
            String[] cols = {"item", "contra", "inte", "afi", "fecha", "total", "prestac", "exten_deno", "ingre_valor"};
            for (int i = 0; i < cols.length; i++) {
                hdr.createCell(i).setCellValue(cols[i]);
            }

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue(16);
            r1.createCell(1).setCellValue("12785368");
            r1.createCell(2).setCellValue("01");
            r1.createCell(3).setCellValue("PURITA, JORGE EDUARDO");
            r1.createCell(4).setCellValue("16/04/2026");
            r1.createCell(5).setCellValue(493552.56);
            r1.createCell(6).setCellValue("Mat.descartable");
            r1.createCell(7).setCellValue("SE DEBE FACTURAR CON NOTA NO DEBE ESTAR INCLUIDA EN FACTURACION MENSUAL CORRESPONDE A FACTURA DE HACE 4 MESES");
            r1.createCell(8).setCellValue(493552.56);

            wb.write(baos);
            xlsx = baos.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "810 30-995421.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals(1, res.getItems().size());
        assertEquals(1, res.getCantidadMatcheadas());
        assertEquals(0, res.getCantidadPendientes());

        DebitoConciliadoItemDTO it = res.getItems().get(0);
        assertEquals("MATCH_PRORRATEO", it.getEstado());
        assertEquals(4, it.getProrrateoItems().size(), "Debe matchear exactamente los 4 materiales del 21/04/2026 por Total Neto");
        assertEquals(0, new BigDecimal("493552.56").compareTo(it.getFacturado()));
        assertEquals(0, new BigDecimal("493552.56").compareTo(it.getDebitado()));
        assertEquals(
                "SE DEBE FACTURAR CON NOTA NO DEBE ESTAR INCLUIDA EN FACTURACION MENSUAL CORRESPONDE A FACTURA DE HACE 4 MESES",
                it.getComentarios());

        final Integer idIngreso = descIngreso.getId();
        assertTrue(it.getProrrateoItems().stream().noneMatch(pi -> idIngreso.equals(pi.getIdAmbLiquidado())),
                "No debe incluir el descartable menor del 16/04/2026");

        BigDecimal sumaProrrateada = it.getProrrateoItems().stream()
                .map(DebitoConciliadoItemDTO.ProrrateoItemDTO::getImporteDebitado)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, new BigDecimal("493552.56").compareTo(sumaProrrateada));

        // Verificar que cada prestación reciba exactamente su Total Neto como importe debitado
        assertEquals(0, new BigDecimal("240660.00").compareTo(it.getProrrateoItems().get(0).getImporteDebitado()));
        assertEquals(0, new BigDecimal("163687.52").compareTo(it.getProrrateoItems().get(1).getImporteDebitado()));
        assertEquals(0, new BigDecimal("71868.00").compareTo(it.getProrrateoItems().get(2).getImporteDebitado()));
        assertEquals(0, new BigDecimal("17337.04").compareTo(it.getProrrateoItems().get(3).getImporteDebitado()));
    }

    @Test
    public void testPremedicExcel810_FormatoResumenPdfAExcelConciliacionYMotivos() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FAC");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(999166);
        cab.setFecha(LocalDate.of(2026, 4, 30));
        cab.setPeriodo(LocalDate.of(2026, 4, 1));
        cab.setCodigoCobertura("810");
        cab.setCobertura("GRUPO DDM S.A. ( PREMEDIC )");
        cab.setTiporegistro("Amb");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado pCopago = crearAmbPremedic(cab, "31966343/00", "FROY GOMEZ, LAURA ELIZABETH",
                LocalDate.of(2026, 4, 16), "42010117", "Consulta Traumatologia", "21287.63");
        AmbLiquidado pDifCopago = crearAmbPremedic(cab, "32771068/00", "VERA, MATIAS DEMIAN",
                LocalDate.of(2026, 3, 27), "180112", "Ecografia completa de abdomen", "28049.94");
        AmbLiquidado pIvaIncluida = crearAmbPremedic(cab, "26891009/01", "JUAREZ, HORACIO JAVIER",
                LocalDate.of(2026, 4, 5), "180111", "Ecografia de testiculos", "7125.11");
        AmbLiquidado pIvaCopago = crearAmbPremedic(cab, "20158373/00", "BENOIT, IVAN",
                LocalDate.of(2026, 4, 15), "42010107", "Consulta Cardiologia", "21287.63");
        AmbLiquidado pDuplicada = crearAmbPremedic(cab, "41076864/00", "DEVITA, JUAN IGNACIO",
                LocalDate.of(2026, 4, 6), "677", "Material Descartable Extraccion", "471.22");
        AmbLiquidado pVencida = crearAmbPremedic(cab, "24124595/00", "MORENO, CARLOS ALBERTO",
                LocalDate.of(2025, 12, 16), "420101", "Consulta Guardia", "20910.00");
        AmbLiquidado pTope = crearAmbPremedic(cab, "33301781/01", "FERRARO MARTINEZ, NOAH VALENTINO",
                LocalDate.of(2026, 3, 15), "130109", "Escision de uña", "60515.76");
        AmbLiquidado pSinConvenio = crearAmbPremedic(cab, "36157278/03", "MUÑOZ, DANTE SALVADOR",
                LocalDate.of(2026, 4, 9), "340202", "Por exposicion subsiguiente", "4980.27");

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("page 1");
            sheet.createRow(1).createCell(0).setCellValue("Pag 1 de 2\nResumen de débitos para el prestador   24/06/2026");
            Row rComp = sheet.createRow(3);
            rComp.createCell(16).setCellValue("Habiendo ingresado el día 05/05/2026 el comprobante FC A0003100999166");
            rComp.createCell(56).setCellValue("Período 04/2026");
            Row rHdr = sheet.createRow(7);
            rHdr.createCell(0).setCellValue("Ambulatorio\nItem");
            rHdr.createCell(10).setCellValue("Contrato                 Afiliado");
            rHdr.createCell(68).setCellValue("Se debita");

            int r = 10;
            // 1. Copago no descontado
            r = agregarBloqueResumenPremedic(sheet, r, 101, "31966343 /  00", "FROY GOMEZ, LAURA ELIZABETH",
                    "16/04/202", "21,287.63", "42010117", "Consulta Traumatología",
                    "No coincide lo facturado con convenio , COPAGO NO DESCONTADO", "7,500.00");
            // 2. Dif por copago + código con puntos 18.01.12
            r = agregarBloqueResumenPremedic(sheet, r, 102, "32771068 /  00", "VERA, MATIAS DEMIAN",
                    "27/03/202", "28,049.94", "18.01.12", "Ecografia completa de abdomen",
                    "No coincide lo facturado con convenio , DIF POR COPAGO", "4,961.70");
            // 3. Mención secundaria de IVA + práctica incluida en Doppler (NO debe ser Iva mal facturado)
            r = agregarBloqueResumenPremedic(sheet, r, 103, "26891009 /  01", "JUAREZ, HORACIO JAVIER",
                    "05/04/202", "7,125.11", "180111", "Ecografia de testiculos.",
                    "Corresponde facturar el IVA. , NO CORRESPONDE FACTURAR\nPRACTICA INCLUIDA EN DOPPLER TESTICULAR", "7,125.11 *");
            // 4. Mención secundaria de IVA + copago no descontado (NO debe ser Iva mal facturado)
            r = agregarBloqueResumenPremedic(sheet, r, 104, "20158373 /  00", "BENOIT, IVAN",
                    "15/04/202", "21,287.63", "42010107", "Consulta Cardiología",
                    "No coincide lo facturado con convenio , Corresponde facturar el IVA. , COPAGO NO DESCONTADO", "1,000.00 *");
            // 5. Duplicada + código con ceros 000677
            r = agregarBloqueResumenPremedic(sheet, r, 105, "41076864 /  00", "DEVITA, JUAN IGNACIO",
                    "06/04/202", "942.42", "000677", "Material Descartable para la Extracción de Sangre",
                    "No coincide lo facturado con convenio , NO CORRESPONDE FACTURAR PRESTACION DUPLICADA", "471.22");
            // 6. Comprobante vencido de diciembre 2025 (16/12/202)
            r = agregarBloqueResumenPremedic(sheet, r, 106, "24124595 /  00", "MORENO, CARLOS ALBERTO",
                    "16/12/202", "20,910.00", "420101", "Consulta Guardia",
                    "Comprobante vencido", "20,910.00");
            // 7. Supera tope + nombre truncado (NOAH VAL vs NOAH VALENTINO)
            r = agregarBloqueResumenPremedic(sheet, r, 107, "33301781 /  01", "FERRARO MARTINEZ, NOAH VAL",
                    "15/03/202", "60,515.76", "130109", "Escision de uña",
                    "El afiliado alcanzo el tope , No coincide lo facturado con convenio", "16,152.60");
            // 8. Prestación sin convenio
            r = agregarBloqueResumenPremedic(sheet, r, 108, "36157278 /  03", "MUÑOZ, DANTE SALVADOR",
                    "09/04/202", "4,980.27", "340202", "Por exposición subsiguiente",
                    "Requiere autorizacion , Prestacion sin convenio para este plan", "4,980.27");

            // Resumen y sección Copagos (debe ignorarse)
            Row rRes = sheet.createRow(r + 1);
            rRes.createCell(0).setCellValue("Débitos en revisión ambulatorio\nTotal Débito");
            rRes.createCell(65).setCellValue("63,100.90\n63,100.90");
            Row rCop = sheet.createRow(r + 3);
            rCop.createCell(18).setCellValue("Copagos descontados al prestador");
            Row rCopData = sheet.createRow(r + 4);
            rCopData.createCell(0).setCellValue(3);
            rCopData.createCell(6).setCellValue(22974401);
            rCopData.createCell(14).setCellValue("LACAZE, GIANNA AGOSTINA");
            rCopData.createCell(70).setCellValue("185.79");

            wb.write(baos);
            xlsx = baos.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile(
                "archivo", "premedic_resumen.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertNotNull(res);
        assertEquals("810", res.getCodigoCobertura());
        assertEquals(8, res.getItems().size());
        assertEquals(8, res.getCantidadMatcheadas());
        assertEquals(0, res.getCantidadPendientes());
        assertEquals(0, new BigDecimal("63100.90").compareTo(res.getTotalDebitadoArchivo()));

        assertEquals(pCopago.getId(), res.getItems().get(0).getIdAmbLiquidado());
        assertEquals("Coseguro no cobrado/ No descontado", res.getItems().get(0).getMotivoHomologado());

        assertEquals(pDifCopago.getId(), res.getItems().get(1).getIdAmbLiquidado());
        assertEquals("Diferencia de coseguro", res.getItems().get(1).getMotivoHomologado());

        assertEquals(pIvaIncluida.getId(), res.getItems().get(2).getIdAmbLiquidado());
        assertEquals("Prestaciones incluidas en otra", res.getItems().get(2).getMotivoHomologado(),
                "'Corresponde facturar el IVA.' junto a práctica incluida no debe clasificarse como 'Iva mal facturado'");

        assertEquals(pIvaCopago.getId(), res.getItems().get(3).getIdAmbLiquidado());
        assertEquals("Coseguro no cobrado/ No descontado", res.getItems().get(3).getMotivoHomologado(),
                "'Corresponde facturar el IVA.' junto a COPAGO NO DESCONTADO no debe clasificarse como 'Iva mal facturado'");

        assertEquals(pDuplicada.getId(), res.getItems().get(4).getIdAmbLiquidado());
        assertEquals("Facturación duplicada", res.getItems().get(4).getMotivoHomologado());

        assertEquals(pVencida.getId(), res.getItems().get(5).getIdAmbLiquidado());
        assertEquals(LocalDate.of(2025, 12, 16), res.getItems().get(5).getFecha());
        assertEquals("Prestación fuera de término", res.getItems().get(5).getMotivoHomologado());

        assertEquals(pTope.getId(), res.getItems().get(6).getIdAmbLiquidado());
        assertEquals("Supera tope", res.getItems().get(6).getMotivoHomologado());

        assertEquals(pSinConvenio.getId(), res.getItems().get(7).getIdAmbLiquidado());
        assertEquals("Prestación sin convenio", res.getItems().get(7).getMotivoHomologado());
    }

    private AmbLiquidado crearAmbPremedic(Cabecera cab, String carnet, String paciente, LocalDate fecha,
                                          String codigo, String desc, String total) {
        AmbLiquidado amb = new AmbLiquidado();
        amb.setCabecera(cab);
        amb.setCarnet(carnet);
        amb.setPaciente(paciente);
        amb.setFecha(fecha);
        amb.setCodigo(codigo);
        amb.setDescripcion(desc);
        amb.setTotal(new BigDecimal(total));
        amb.setTotalNeto(new BigDecimal(total));
        amb.setCantidad(1);
        amb.setTiporegistro("Amb");
        return ambLiquidadoRepository.save(amb);
    }

    private int agregarBloqueResumenPremedic(Sheet sheet, int startRow, int item, String contraInte, String paciente,
                                             String fechaTrunc, String totReceta, String codigo, String desc,
                                             String motivo, String montoDeb) {
        Row rHdr = sheet.createRow(startRow);
        rHdr.createCell(0).setCellValue(item + "   " + contraInte + " " + paciente);
        rHdr.createCell(30).setCellValue("DESREGUL PMO");
        rHdr.createCell(44).setCellValue(fechaTrunc + "   " + totReceta);

        Row rBody = sheet.createRow(startRow + 2);
        rBody.createCell(0).setCellValue(codigo + "   " + desc + "\n\nDem: -FUNDACION DR. DANIE " + motivo);
        String montoLimpio = montoDeb.replace("*", "").trim();
        rBody.createCell(61).setCellValue("1   " + montoDeb + "\n\n\n" + montoLimpio);
        return startRow + 4;
    }

    @Test
    public void testPasada2MatchGrupoFamiliarConMedicoRecienNacido() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("B");
        cab.setPtovta(31);
        cab.setNumero(9901);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("405");
        cab = cabeceraRepository.save(cab);

        // Otro paciente el mismo día con la misma médica (debe matchear en Pasada 1)
        AmbLiquidado acevedo = crearAmbSancor(cab, "249424901", "ACEVEDO SOFIA", LocalDate.of(2026, 9, 28),
                "420101", "CONSULTA EN CONSULTORIO", "22831.55", "GONZALEZ ANA KARINA");
        // Bebé recién nacida con mismo grupo familiar (2318879) y sub-miembro 01, distinto apellido/nombre
        AmbLiquidado bebe28 = crearAmbSancor(cab, "231887901", "GOMEZ VALENTINA ALELI", LocalDate.of(2026, 9, 28),
                "420101", "CONSULTA EN CONSULTORIO", "22831.55", "GONZALEZ ANA KARINA");
        AmbLiquidado bebe05 = crearAmbSancor(cab, "231887901", "GOMEZ VALENTINA ALELI", LocalDate.of(2026, 10, 5),
                "420101", "CONSULTA EN CONSULTORIO", "23219.69", "GONZALEZ ANA KARINA");
        // Prestación no debitada de la madre en otra fecha (no debe confundir)
        crearAmbSancor(cab, "2318879-00", "BARRIONUEVO CAMILA ELISA", LocalDate.of(2026, 10, 21),
                "188804", "ECOGRAFIA TRANSVAGINAL", "30401.56", "RINCON PEREZ WILSON LEONARDO");

        byte[] xlsx = crearPlanillaSancorXlsx("B00031-00009901", new Object[][]{
                {"GONZALEZ, ANA KARINA", "2494249/1", "ACEVEDO, SOFIA AILIN", "28/09/2026", "420101 - NM", "CONSULTA EN CONSULTORIO", 22831.55, 381.62},
                {"GONZALEZ, ANA KARINA", "2318879/0", "BARRIONUEVO, CAMILA ELISA", "28/09/2026", "420101 - NM", "CONSULTA EN CONSULTORIO", 22831.55, 381.62},
                {"GONZALEZ, ANA KARINA", "2318879/0", "BARRIONUEVO, CAMILA ELISA", "05/10/2026", "420101 - NM", "CONSULTA EN CONSULTORIO", 23219.69, 769.76}
        });

        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-9901.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(3, res.getItems().size());
        assertEquals(3, res.getCantidadMatcheadas());
        assertEquals(0, res.getCantidadPendientes());
        assertEquals(acevedo.getId(), res.getItems().get(0).getIdAmbLiquidado());
        assertEquals("MATCH_EXACTO", res.getItems().get(1).getEstado());
        assertEquals(bebe28.getId(), res.getItems().get(1).getIdAmbLiquidado());
        assertEquals("MATCH_EXACTO", res.getItems().get(2).getEstado());
        assertEquals(bebe05.getId(), res.getItems().get(2).getIdAmbLiquidado());
    }

    @Test
    public void testPasada2GrupoFamiliarNoMatcheaSiDifiereMedicoOEsInstitucional() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("B");
        cab.setPtovta(31);
        cab.setNumero(9902);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("405");
        cab = cabeceraRepository.save(cab);

        crearAmbSancor(cab, "231887901", "GOMEZ VALENTINA ALELI", LocalDate.of(2026, 9, 28),
                "420101", "CONSULTA EN CONSULTORIO", "22831.55", "GONZALEZ ANA KARINA");
        crearAmbSancor(cab, "250011101", "PEREZ LUCAS", LocalDate.of(2026, 9, 29),
                "420101", "CONSULTA EN CONSULTORIO", "22831.55", "CL. MODELO DE MORON");

        byte[] xlsx = crearPlanillaSancorXlsx("B00031-00009902", new Object[][]{
                // Mismo grupo familiar pero distinto médico
                {"PEREZ, JUAN CARLOS", "2318879/0", "BARRIONUEVO, CAMILA ELISA", "28/09/2026", "420101 - NM", "CONSULTA EN CONSULTORIO", 22831.55, 381.62},
                // Mismo grupo familiar pero efector institucional (no individual)
                {"CL. MODELO DE MORON", "2500111/0", "MARTINEZ, MARIA LAURA", "29/09/2026", "420101 - NM", "CONSULTA EN CONSULTORIO", 22831.55, 381.62}
        });

        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-9902.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(0, res.getCantidadMatcheadas());
        assertEquals(2, res.getCantidadPendientes());
        assertEquals("NO_ENCONTRADO", res.getItems().get(0).getEstado());
        assertNull(res.getItems().get(0).getIdAmbLiquidado());
        assertEquals("NO_ENCONTRADO", res.getItems().get(1).getEstado());
        assertNull(res.getItems().get(1).getIdAmbLiquidado());
    }

    @Test
    public void testSugerenciaUnicaPorFechaCodigoImporteMedicoOtroPacienteNoAutoMatchea() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("B");
        cab.setPtovta(31);
        cab.setNumero(9903);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("405");
        cab = cabeceraRepository.save(cab);

        // Bebé con carnet de otro grupo familiar (padre) atendida por la misma pediatra el mismo día
        AmbLiquidado certo = crearAmbSancor(cab, "242381902", "CERTO ALMA CONSTANZA", LocalDate.of(2026, 9, 29),
                "420101", "CONSULTA EN CONSULTORIO", "22831.55", "CIGLIUTI JORGELINA");

        byte[] xlsx = crearPlanillaSancorXlsx("B00031-00009903", new Object[][]{
                {"CIGLIUTI, JORGELINA ANDREA", "2078022/3", "GARCIA, MORENA LUDMILA", "29/09/2026", "420101 - NM", "CONSULTA EN CONSULTORIO", 22831.55, 381.62}
        });

        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-9903.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(0, res.getCantidadMatcheadas(), "NO debe auto-matchear cuando difieren paciente y grupo familiar");
        assertEquals(1, res.getCantidadPendientes());

        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("NO_ENCONTRADO", item.getEstado());
        assertNull(item.getIdAmbLiquidado());
        assertEquals(1, item.getCandidatasMismaFactura().size());
        assertNotNull(item.getCandidataRecomendada());

        DebitoConciliadoItemDTO.CandidataMismaFacturaDTO cand = item.getCandidataRecomendada();
        assertEquals(certo.getId(), cand.getIdAmbLiquidado());
        assertEquals("CERTO ALMA CONSTANZA", cand.getPaciente());
        assertEquals("242381902", cand.getCarnet());
        assertTrue(Boolean.TRUE.equals(cand.getPacienteDistinto()));
        assertTrue(Boolean.TRUE.equals(cand.getCoincideCodigo()));
        assertTrue(Boolean.TRUE.equals(cand.getCoincideImporte()));
        assertTrue(Boolean.TRUE.equals(cand.getCoincideMedico()));
    }

    @Test
    public void testSugerenciaPorMedicoNoSeGeneraSiHayMultiplesLibresMismoMedico() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setLetra("B");
        cab.setPtovta(31);
        cab.setNumero(9904);
        cab.setTipo("FAC");
        cab.setCodigoCobertura("405");
        cab = cabeceraRepository.save(cab);

        // Dos consultas libres del mismo médico el mismo día por el mismo importe -> ambiguo, no debe sugerir
        crearAmbSancor(cab, "242381902", "CERTO ALMA CONSTANZA", LocalDate.of(2026, 9, 29),
                "420101", "CONSULTA EN CONSULTORIO", "22831.55", "CIGLIUTI JORGELINA");
        crearAmbSancor(cab, "299988801", "LOPEZ TOMAS", LocalDate.of(2026, 9, 29),
                "420101", "CONSULTA EN CONSULTORIO", "22831.55", "CIGLIUTI JORGELINA");

        byte[] xlsx = crearPlanillaSancorXlsx("B00031-00009904", new Object[][]{
                {"CIGLIUTI, JORGELINA ANDREA", "2078022/3", "GARCIA, MORENA LUDMILA", "29/09/2026", "420101 - NM", "CONSULTA EN CONSULTORIO", 22831.55, 381.62}
        });

        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-9904.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(0, res.getCantidadMatcheadas());
        assertEquals(1, res.getCantidadPendientes());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertTrue(item.getCandidatasMismaFactura().isEmpty(), "No debe sugerir arbitrariamente si hay múltiples prestaciones libres del mismo médico");
        assertNull(item.getCandidataRecomendada());
    }

    @Test
    public void testPremedic810_MedicacionGuardiaDosificadosCarnet13EquivalenciasYDesfaseUnDia() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(999178);
        cab.setFecha(LocalDate.of(2026, 10, 8));
        cab.setPeriodo(LocalDate.of(2026, 9, 1));
        cab.setCodigoCobertura("810");
        cab.setCobertura("GRUPO DDM S.A. ( PREMEDIC )");
        cab.setTiporegistro("Ambulatorios");
        cab = cabeceraRepository.save(cab);

        // 1. 7050 "Medicacion de guardia" + grupo DOSIFICADOS GUARDIA + carnet 13 dígitos (0 + 8 + 2 + 2)
        AmbLiquidado medDosif1 = crearAmbPremedic(cab, "0399604380001", "CUBILLA AGUSTINA DANIELA",
                LocalDate.of(2026, 9, 24), "BDSNDG ASM", "BUDESONIDA GOTAS DOSIF ASM", "2381.85");
        medDosif1.setGrupo("DOSIFICADOS GUARDIA");
        medDosif1 = ambLiquidadoRepository.save(medDosif1);

        AmbLiquidado medKairos = crearAmbPremedic(cab, "0399604380001", "CUBILLA AGUSTINA DANIELA",
                LocalDate.of(2026, 9, 24), "M059350", "HIDROCORTISONA DRAWER", "53239.20");
        medKairos.setGrupo("MEDICAMENTOS - KAIROS");
        medKairos = ambLiquidadoRepository.save(medKairos);

        // Descartable en el mismo día que NO debe absorberse en 7050 Medicacion de guardia
        AmbLiquidado descCubilla = crearAmbPremedic(cab, "0399604380001", "CUBILLA AGUSTINA DANIELA",
                LocalDate.of(2026, 9, 24), "MAAB18 JLC", "CATETER INTRAVENOSO 18G JELCO", "2150.40");
        descCubilla.setGrupo("DESCART.FARMACIA");
        final Integer idDescCubilla = ambLiquidadoRepository.save(descCubilla).getId();

        // 2. Equivalencia manual seedeada para Premedic: 009999 <-> 660999 (con débito parcial)
        AmbLiquidado urgencia = crearAmbPremedic(cab, "0353433570001", "PAZ NOELIA VANESSA",
                LocalDate.of(2026, 9, 24), "660999", "URGENCIA GUARDIA", "8263.68");

        // 3. Desfase de ±1 día (cruce de medianoche: PDF 03/09 vs factura 04/09) con carnet 13 dígitos y nombre abreviado
        AmbLiquidado navarro = crearAmbPremedic(cab, "0385271850001", "NAVARRO CARLOS FERNANDO",
                LocalDate.of(2026, 9, 4), "42010100", "CONSULTA DE GUARDIA", "25532.44");

        // 4. 7050 "Medicacion de guardia" con diferencia de redondeo de $2.18 sobre suma de medicamentos puros ($204,208.48 vs $204,210.66)
        AmbLiquidado sMed1 = crearAmbPremedic(cab, "0267874090301", "SAPIA LORENZO",
                LocalDate.of(2026, 9, 25), "M0728583", "SOLUCION FISIOLOGICA", "92454.94");
        sMed1.setGrupo("MEDICAMENTOS - KAIROS");
        sMed1 = ambLiquidadoRepository.save(sMed1);

        AmbLiquidado sMed2 = crearAmbPremedic(cab, "0267874090301", "SAPIA LORENZO",
                LocalDate.of(2026, 9, 25), "M0928582", "SOLUCION DEXTROSA 5%", "111753.54");
        sMed2.setGrupo("MEDICAMENTOS - KAIROS");
        sMed2 = ambLiquidadoRepository.save(sMed2);

        AmbLiquidado sDesc = crearAmbPremedic(cab, "0267874090301", "SAPIA LORENZO",
                LocalDate.of(2026, 9, 25), "MSTBMB HSP", "SET DE BOMBA XL P/SOLUCIONES", "14777.28");
        sDesc.setGrupo("DESCART.FARMACIA");
        final Integer idSDesc = ambLiquidadoRepository.save(sDesc).getId();

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("page 1");
            sheet.createRow(1).createCell(0).setCellValue("Pag 1 de 1\nResumen de débitos para el prestador   24/09/2026");
            Row rComp = sheet.createRow(3);
            rComp.createCell(16).setCellValue("Habiendo ingresado el día 08/10/2026 el comprobante FC A0003100999178");
            rComp.createCell(56).setCellValue("Período 09/2026");
            Row rHdr = sheet.createRow(7);
            rHdr.createCell(0).setCellValue("Ambulatorio\nItem");
            rHdr.createCell(10).setCellValue("Contrato                 Afiliado");
            rHdr.createCell(68).setCellValue("Se debita");

            int r = 10;
            r = agregarBloqueResumenPremedic(sheet, r, 101, "39960438 /  00", "CUBILLA, AGUSTINA DANIELA",
                    "24/09/202", "55,621.05", "7050", "Medicacion de guardia",
                    "Prestacion sin convenio para este plan", "55,621.05");
            r = agregarBloqueResumenPremedic(sheet, r, 102, "35343357 /  00", "PAZ, NOELIA VANESSA",
                    "24/09/202", "8,263.68", "009999", "Urgencia, Recargo por cada Determinación",
                    "NO CORRESPONDE FACTURAR", "688.68");
            r = agregarBloqueResumenPremedic(sheet, r, 103, "38527185 /  00", "NAVARRO, CARLOS F.",
                    "03/09/202", "25,532.44", "42010100", "Consulta Guardia",
                    "NO POSEE AUTORIZACION", "25,532.44");
            r = agregarBloqueResumenPremedic(sheet, r, 104, "26787409 /  03", "SAPIA, LORENZO",
                    "25/09/202", "204,210.66", "7050", "Medicacion de guardia",
                    "Prestacion sin convenio para este plan", "204,210.66");

            wb.write(baos);
            xlsx = baos.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile("archivo", "810 31-999178.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(4, res.getItems().size());
        String detalleEstados = res.getItems().stream()
                .map(i -> i.getCodigo() + "(" + i.getFecha() + "," + i.getEstado() + ")")
                .collect(java.util.stream.Collectors.joining(", "));
        assertEquals(4, res.getCantidadMatcheadas(), "Los 4 casos Premedic deben matchear automáticamente. Estados: " + detalleEstados);
        assertEquals(0, res.getCantidadPendientes());

        DebitoConciliadoItemDTO itCubilla = res.getItems().get(0);
        assertEquals("MATCH_PRORRATEO", itCubilla.getEstado());
        assertEquals(2, itCubilla.getProrrateoItems().size(), "Debe incluir DOSIFICADOS GUARDIA + MEDICAMENTOS sin absorber el descartable");
        assertTrue(itCubilla.getProrrateoItems().stream().noneMatch(p -> idDescCubilla.equals(p.getIdAmbLiquidado())));

        DebitoConciliadoItemDTO itPaz = res.getItems().get(1);
        assertEquals("MATCH_EXACTO", itPaz.getEstado());
        assertEquals(urgencia.getId(), itPaz.getIdAmbLiquidado());
        assertEquals("URGENCIA GUARDIA", itPaz.getDescripcion());
        assertEquals("Urgencia, Recargo por cada Determinación", itPaz.getDescripcionArchivo());
        assertEquals(0, BigDecimal.ZERO.compareTo(itPaz.getFacturadoArchivo()));
        assertEquals(0, new BigDecimal("8263.68").compareTo(itPaz.getFacturado()));

        DebitoConciliadoItemDTO itNavarro = res.getItems().get(2);
        assertEquals("MATCH_EXACTO", itNavarro.getEstado());
        assertEquals(navarro.getId(), itNavarro.getIdAmbLiquidado());

        DebitoConciliadoItemDTO itSapia = res.getItems().get(3);
        assertEquals("MATCH_PRORRATEO", itSapia.getEstado());
        assertEquals(2, itSapia.getProrrateoItems().size(), "Debe matchear solo medicamentos puros dentro de tolerancia de redondeo");
        assertTrue(itSapia.getProrrateoItems().stream().noneMatch(p -> idSDesc.equals(p.getIdAmbLiquidado())));
    }

    @Test
    public void testPremedic810_ModuloMultiLineaEnOtraFecha_Denus139901() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(999179);
        cab.setFecha(LocalDate.of(2026, 10, 8));
        cab.setPeriodo(LocalDate.of(2026, 9, 1));
        cab.setCodigoCobertura("810");
        cab.setCobertura("GRUPO DDM S.A. ( PREMEDIC )");
        cab.setTiporegistro("Ambulatorios");
        cab = cabeceraRepository.save(cab);

        AmbLiquidado mod1 = crearAmbPremedic(cab, "0367301050201", "DENUS MATEO FRANCISCO",
                LocalDate.of(2026, 9, 14), "139901", "MOD.CIRUGIA PLASTICA I URGENCIA", "148756.31");
        AmbLiquidado mod2 = crearAmbPremedic(cab, "0367301050201", "DENUS MATEO FRANCISCO",
                LocalDate.of(2026, 9, 14), "139901", "MOD.CIRUGIA PLASTICA I URGENCIA", "297512.61");

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("page 1");
            sheet.createRow(1).createCell(0).setCellValue("Pag 1 de 1\nResumen de débitos para el prestador   24/09/2026");
            Row rComp = sheet.createRow(3);
            rComp.createCell(16).setCellValue("Habiendo ingresado el día 08/10/2026 el comprobante FC A0003100999179");
            rComp.createCell(56).setCellValue("Período 09/2026");
            Row rHdr = sheet.createRow(7);
            rHdr.createCell(0).setCellValue("Ambulatorio\nItem");
            rHdr.createCell(10).setCellValue("Contrato                 Afiliado");
            rHdr.createCell(68).setCellValue("Se debita");

            agregarBloqueResumenPremedic(sheet, 10, 38, "36730105 /  02", "DENUS, MATEO FRANCISCO",
                    "04/09/202", "0.00", "139901", "Modulo Cirugia Plastica I",
                    "SIN MOTIVO", "446,268.92");

            wb.write(baos);
            xlsx = baos.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile("archivo", "810 31-999179.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(1, res.getItems().size());
        assertEquals(1, res.getCantidadMatcheadas());
        assertEquals(0, res.getCantidadPendientes());

        DebitoConciliadoItemDTO it = res.getItems().get(0);
        assertEquals("MATCH_PRORRATEO", it.getEstado());
        assertNotNull(it.getProrrateoItems());
        assertEquals(2, it.getProrrateoItems().size());
        assertTrue(it.getProrrateoItems().stream().anyMatch(pi -> mod1.getId().equals(pi.getIdAmbLiquidado())));
        assertTrue(it.getProrrateoItems().stream().anyMatch(pi -> mod2.getId().equals(pi.getIdAmbLiquidado())));

        BigDecimal sumaProrrateada = it.getProrrateoItems().stream()
                .map(DebitoConciliadoItemDTO.ProrrateoItemDTO::getImporteDebitado)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, new BigDecimal("446268.92").compareTo(sumaProrrateada));
    }

    @Test
    public void testPremedic810_ModuloMultiLineaEnOtraFecha_AmbiguedadEntreFechasNoMatchea() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(999180);
        cab.setFecha(LocalDate.of(2026, 10, 8));
        cab.setPeriodo(LocalDate.of(2026, 9, 1));
        cab.setCodigoCobertura("810");
        cab.setCobertura("GRUPO DDM S.A. ( PREMEDIC )");
        cab.setTiporegistro("Ambulatorios");
        cab = cabeceraRepository.save(cab);

        // Fecha alternativa 1: 14/09
        crearAmbPremedic(cab, "0367301050201", "DENUS MATEO FRANCISCO",
                LocalDate.of(2026, 9, 14), "139901", "MOD.CIRUGIA PLASTICA I URGENCIA", "148756.31");
        crearAmbPremedic(cab, "0367301050201", "DENUS MATEO FRANCISCO",
                LocalDate.of(2026, 9, 14), "139901", "MOD.CIRUGIA PLASTICA I URGENCIA", "297512.61");
        // Fecha alternativa 2: 18/09 con la misma suma -> ambiguo, no debe asumir
        crearAmbPremedic(cab, "0367301050201", "DENUS MATEO FRANCISCO",
                LocalDate.of(2026, 9, 18), "139901", "MOD.CIRUGIA PLASTICA I URGENCIA", "148756.31");
        crearAmbPremedic(cab, "0367301050201", "DENUS MATEO FRANCISCO",
                LocalDate.of(2026, 9, 18), "139901", "MOD.CIRUGIA PLASTICA I URGENCIA", "297512.61");

        byte[] xlsx;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("page 1");
            sheet.createRow(1).createCell(0).setCellValue("Pag 1 de 1\nResumen de débitos para el prestador   24/09/2026");
            Row rComp = sheet.createRow(3);
            rComp.createCell(16).setCellValue("Habiendo ingresado el día 08/10/2026 el comprobante FC A0003100999180");
            rComp.createCell(56).setCellValue("Período 09/2026");
            Row rHdr = sheet.createRow(7);
            rHdr.createCell(0).setCellValue("Ambulatorio\nItem");
            rHdr.createCell(10).setCellValue("Contrato                 Afiliado");
            rHdr.createCell(68).setCellValue("Se debita");

            agregarBloqueResumenPremedic(sheet, 10, 38, "36730105 /  02", "DENUS, MATEO FRANCISCO",
                    "04/09/202", "0.00", "139901", "Modulo Cirugia Plastica I",
                    "SIN MOTIVO", "446,268.92");

            wb.write(baos);
            xlsx = baos.toByteArray();
        }

        MockMultipartFile mf = new MockMultipartFile("archivo", "810 31-999180.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);
        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cab.getId());

        assertEquals(1, res.getItems().size());
        assertEquals(0, res.getCantidadMatcheadas());
        assertEquals(1, res.getCantidadPendientes());
        assertEquals("NO_ENCONTRADO", res.getItems().get(0).getEstado());
    }

    private AmbLiquidado crearAmbSancor(Cabecera cab, String carnet, String paciente, LocalDate fecha,
                                        String codigo, String desc, String total, String medico) {
        AmbLiquidado amb = new AmbLiquidado();
        amb.setCabecera(cab);
        amb.setCarnet(carnet);
        amb.setPaciente(paciente);
        amb.setFecha(fecha);
        amb.setCodigo(codigo);
        amb.setDescripcion(desc);
        amb.setTotal(new BigDecimal(total));
        amb.setTotalNeto(new BigDecimal(total));
        amb.setMedico(medico);
        amb.setEfector(medico);
        amb.setCantidad(1);
        amb.setTiporegistro("Ambulatorios");
        return ambLiquidadoRepository.save(amb);
    }

    private byte[] crearPlanillaSancorXlsx(String nroFactura, Object[][] filas) throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("planillaDebito");
            Row rFac = sheet.createRow(2);
            rFac.createCell(0).setCellValue("FACTURA NRO.");
            rFac.createCell(2).setCellValue(nroFactura);

            Row rHdr = sheet.createRow(10);
            rHdr.createCell(2).setCellValue("Nombre Medico Efector");
            rHdr.createCell(8).setCellValue("Socio");
            rHdr.createCell(13).setCellValue("Nombre");
            rHdr.createCell(14).setCellValue("Fecha");
            rHdr.createCell(16).setCellValue("Prestación Sancor");
            rHdr.createCell(19).setCellValue("Descripción");
            rHdr.createCell(23).setCellValue("Facturado");
            rHdr.createCell(24).setCellValue("Debitado");

            int rowIdx = 11;
            for (Object[] f : filas) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(2).setCellValue((String) f[0]);
                row.createCell(8).setCellValue((String) f[1]);
                row.createCell(13).setCellValue((String) f[2]);
                row.createCell(14).setCellValue((String) f[3]);
                row.createCell(16).setCellValue((String) f[4]);
                row.createCell(19).setCellValue((String) f[5]);
                row.createCell(23).setCellValue(((Number) f[6]).doubleValue());
                row.createCell(24).setCellValue(((Number) f[7]).doubleValue());
                row.createCell(26).setCellValue("80315");
                row.createCell(27).setCellValue("DEBITAMOS- DIFERENCIA CON EL FACTURADO");
            }
            wb.write(baos);
            return baos.toByteArray();
        }
    }

    @Test
    public void testValidacionDiscrepanciaComprobanteYCoberturaYMotivoNoMatch() throws Exception {
        Cabecera cab = new Cabecera();
        cab.setTipo("FCE");
        cab.setLetra("A");
        cab.setPtovta(31);
        cab.setNumero(1978);
        cab.setFecha(LocalDate.of(2026, 10, 8));
        cab.setPeriodo(LocalDate.of(2026, 9, 1));
        cab.setCodigoCobertura("810");
        cab.setCobertura("GRUPO DDM S.A. ( PREMEDIC )");
        cab.setTiporegistro("Ambulatorios");
        cab = cabeceraRepository.save(cab);

        crearAmbPremedic(cab, "0204117180001", "ROBLEDO OSCAR ALEJANDRO",
                LocalDate.of(2026, 9, 15), "341010", "T.A.C TORACICA", "104981.98");

        // Caso A: Archivo Premedic 810 cuyo contenido indica otra factura (31-9999) y un paciente inexistente
        byte[] xlsxOtraFactura;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("page 1");
            sheet.createRow(1).createCell(0).setCellValue("Pag 1 de 1\nResumen de débitos para el prestador   24/09/2026");
            Row rComp = sheet.createRow(3);
            rComp.createCell(16).setCellValue("Habiendo ingresado el día 08/10/2026 el comprobante FC A0003100009999");
            rComp.createCell(56).setCellValue("Período 09/2026");
            Row rHdr = sheet.createRow(7);
            rHdr.createCell(0).setCellValue("Ambulatorio\nItem");
            rHdr.createCell(10).setCellValue("Contrato                 Afiliado");
            rHdr.createCell(68).setCellValue("Se debita");

            agregarBloqueResumenPremedic(sheet, 10, 38, "99999999 /  00", "PACIENTE INEXISTENTE TEST",
                    "15/09/2026", "0.00", "341010", "T.a.c. toracica.",
                    "SIN MOTIVO", "50,000.00");

            wb.write(baos);
            xlsxOtraFactura = baos.toByteArray();
        }

        MockMultipartFile mfOtra = new MockMultipartFile("archivo", "810 31-9999.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxOtraFactura);
        ResumenConciliacionDebitosDTO resComp = conciliacionService.procesarArchivo(mfOtra, cab.getId());

        assertTrue(Boolean.TRUE.equals(resComp.getComprobanteVerificadoEnArchivo()));
        assertTrue(Boolean.TRUE.equals(resComp.getDiscrepanciaComprobante()));
        assertFalse(Boolean.TRUE.equals(resComp.getDiscrepanciaCobertura()));
        assertEquals(Integer.valueOf(31), resComp.getFacturaPtoVtaArchivo());
        assertEquals(Integer.valueOf(9999), resComp.getFacturaNumeroArchivo());
        assertNotNull(resComp.getFacturaArchivoDetectada());
        assertNotNull(resComp.getMensajeDiscrepancia());
        assertEquals(1, resComp.getItems().size());
        assertEquals("NO_ENCONTRADO", resComp.getItems().get(0).getEstado());
        assertNotNull(resComp.getItems().get(0).getMotivoNoMatch());
        assertTrue(resComp.getItems().get(0).getMotivoNoMatch().contains("no encontrado en esta factura"));

        // Caso B: Archivo Sancor (cobertura 800) sin comprobante detectable dentro del Excel
        byte[] xlsxSancorSinNro = crearPlanillaSancorXlsx("", new Object[][]{
                {"DR TEST", "123456", "ROBLEDO, OSCAR ALEJANDRO", "15/09/2026", "341010", "TAC", 104981.98, 10000.00}
        });
        MockMultipartFile mfSancor = new MockMultipartFile("archivo", "405 planilla sin nro.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxSancorSinNro);
        ResumenConciliacionDebitosDTO resCob = conciliacionService.procesarArchivo(mfSancor, cab.getId());

        assertFalse(Boolean.TRUE.equals(resCob.getComprobanteVerificadoEnArchivo()));
        assertFalse(Boolean.TRUE.equals(resCob.getDiscrepanciaComprobante()));
        assertTrue(Boolean.TRUE.equals(resCob.getDiscrepanciaCobertura()));
        assertEquals("405", resCob.getCodigoCoberturaArchivo());
        assertNotNull(resCob.getMensajeDiscrepancia());
    }

    @Test
    public void testBloqueoPorNotaCreditoVinculadaSegunHaber() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998877);
        cabFc.setFecha(LocalDate.of(2026, 10, 1));
        cabFc.setPeriodo(LocalDate.of(2026, 9, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        AmbLiquidado p1 = crearAmbSancor(cabFc, "111222/0", "LOPEZ, ANA",
                LocalDate.of(2026, 9, 15), "420101", "CONSULTA", "15000.00", "DR UNO");
        AmbLiquidado p2 = crearAmbSancor(cabFc, "333444/0", "GOMEZ, LUIS",
                LocalDate.of(2026, 9, 16), "180101", "ECOGRAFIA", "25000.00", "DR DOS");
        AmbLiquidado p3SinNc = crearAmbSancor(cabFc, "555666/0", "DIAZ, MARA",
                LocalDate.of(2026, 9, 17), "420101", "CONSULTA", "12000.00", "DR TRES");

        Cabecera cabNc = new Cabecera();
        cabNc.setTipo("NC");
        cabNc.setLetra("B");
        cabNc.setPtovta(31);
        cabNc.setNumero(555001);
        cabNc.setFecha(LocalDate.of(2026, 10, 15));
        cabNc.setCodigoCobertura("405");
        cabNc.setIdEstado(1); // No depende de idEstado == 2
        cabNc.setHaber(new BigDecimal("18000.00"));
        cabNc.setAsociado(cabFc.getId());
        cabNc = cabeceraRepository.save(cabNc);

        NotaDeCredito nc1 = new NotaDeCredito();
        nc1.setCabecera(cabNc);
        nc1.setPrestacion(p1);
        nc1.setCabeceraFacturaDestino(cabFc);
        nc1.setImporteDebitado(new BigDecimal("5000.00"));
        notaDeCreditoRepository.save(nc1);

        NotaDeCredito nc2 = new NotaDeCredito();
        nc2.setCabecera(cabNc);
        nc2.setPrestacion(p2);
        nc2.setCabeceraFacturaDestino(cabFc);
        nc2.setImporteDebitado(new BigDecimal("13000.00"));
        notaDeCreditoRepository.save(nc2);

        // 1. Todos los débitos trabajados y suma (5000 + 13000 = 18000) coincide con Haber de NC -> BLOQUEAR
        byte[] xlsxBloqueado = crearPlanillaSancorXlsx("0031-00998877", new Object[][]{
                {"DR UNO", "111222/0", "LOPEZ, ANA", "15/09/2026", "420101", "CONSULTA", 15000.00, 5000.00},
                {"DR DOS", "333444/0", "GOMEZ, LUIS", "16/09/2026", "180101", "ECOGRAFIA", 25000.00, 13000.00}
        });
        MockMultipartFile mfBloq = new MockMultipartFile("archivo", "405 31-998877.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxBloqueado);
        ResumenConciliacionDebitosDTO resBloq = conciliacionService.procesarArchivo(mfBloq, cabFc.getId());

        assertTrue(Boolean.TRUE.equals(resBloq.getBloqueadoPorNcVinculada()));
        assertEquals(cabNc.getComprobante(), resBloq.getNcBloqueanteComprobante());
        assertEquals(0, new BigDecimal("18000.00").compareTo(resBloq.getNcBloqueanteHaber()));
        assertNotNull(resBloq.getMensajeBloqueo());
        assertTrue(resBloq.getMensajeBloqueo().contains(cabNc.getComprobante()));
        assertTrue(resBloq.getMensajeBloqueo().contains("$ 18.000,00"));

        // 1b. Opción B: Haber difiere en centavos (ej. $0,32 como en NCE A 31 978), pero SUM(importeDebitado) coincide -> BLOQUEAR
        cabNc.setHaber(new BigDecimal("17999.68"));
        cabeceraRepository.save(cabNc);

        MockMultipartFile mfOpcionB = new MockMultipartFile("archivo", "405 31-998877.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxBloqueado);
        ResumenConciliacionDebitosDTO resOpcionB = conciliacionService.procesarArchivo(mfOpcionB, cabFc.getId());

        assertTrue(Boolean.TRUE.equals(resOpcionB.getBloqueadoPorNcVinculada()));
        assertEquals(cabNc.getComprobante(), resOpcionB.getNcBloqueanteComprobante());
        assertEquals(0, new BigDecimal("18000.00").compareTo(resOpcionB.getNcBloqueanteHaber()));

        // 2. Todos trabajados pero ni el Haber ni SUM(importeDebitado) de la NC coinciden -> NO BLOQUEAR
        cabNc.setHaber(new BigDecimal("22000.00"));
        cabeceraRepository.save(cabNc);
        nc2.setImporteDebitado(new BigDecimal("17000.00"));
        notaDeCreditoRepository.save(nc2);

        MockMultipartFile mfDistintoHaber = new MockMultipartFile("archivo", "405 31-998877.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxBloqueado);
        ResumenConciliacionDebitosDTO resDistinto = conciliacionService.procesarArchivo(mfDistintoHaber, cabFc.getId());

        assertFalse(Boolean.TRUE.equals(resDistinto.getBloqueadoPorNcVinculada()));

        // 3. Documento con una prestación ya en NC y otra sin NC, aunque el total coincida con el Haber -> NO BLOQUEAR
        cabNc.setHaber(new BigDecimal("18000.00"));
        cabeceraRepository.save(cabNc);
        nc2.setImporteDebitado(new BigDecimal("13000.00"));
        notaDeCreditoRepository.save(nc2);

        byte[] xlsxMixto = crearPlanillaSancorXlsx("0031-00998877", new Object[][]{
                {"DR UNO", "111222/0", "LOPEZ, ANA", "15/09/2026", "420101", "CONSULTA", 15000.00, 5000.00},
                {"DR TRES", "555666/0", "DIAZ, MARA", "17/09/2026", "420101", "CONSULTA", 12000.00, 13000.00}
        });
        MockMultipartFile mfMixto = new MockMultipartFile("archivo", "405 31-998877 mixto.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxMixto);
        ResumenConciliacionDebitosDTO resMixto = conciliacionService.procesarArchivo(mfMixto, cabFc.getId());

        assertFalse(Boolean.TRUE.equals(resMixto.getBloqueadoPorNcVinculada()));
        assertNotNull(p3SinNc.getId());
        // Escenario 1: en un archivo mixto, la prestación ya vinculada/trabajada queda marcada como protegida y la libre no
        assertEquals(2, resMixto.getItems().size());
        DebitoConciliadoItemDTO itTrabajada = resMixto.getItems().get(0);
        DebitoConciliadoItemDTO itLibre = resMixto.getItems().get(1);
        assertTrue(Boolean.TRUE.equals(itTrabajada.getBloqueadaYaTrabajada()));
        assertTrue(itTrabajada.getMotivoBloqueoPrestacion().contains(cabNc.getComprobante()));
        assertFalse(Boolean.TRUE.equals(itLibre.getBloqueadaYaTrabajada()));

        // Candado en backend: si se intenta guardar desde importación de archivo sobre una prestación ya trabajada, debe rechazarlo
        RegistroAuditoriaDTO regTrabajada = new RegistroAuditoriaDTO();
        regTrabajada.setId(p1.getId());
        regTrabajada.setDebitoAceptado("SI");
        regTrabajada.setMotivoDebito("Otro motivo");
        regTrabajada.setImporteDebitado("9999.00");

        GuardarParcialRequest reqImportacion = new GuardarParcialRequest();
        reqImportacion.setDocumentoOrigen("FAC");
        reqImportacion.setLetra("B");
        reqImportacion.setPtovta(31);
        reqImportacion.setNumero(998877);
        reqImportacion.setUsuario("tester");
        reqImportacion.setDesdeImportacionArchivo(true);
        reqImportacion.setRegistros(java.util.List.of(regTrabajada));

        assertThrows(IllegalArgumentException.class, () -> auditoriaService.procesarGuardadoParcial(reqImportacion));

        // Guardado manual normal (desdeImportacionArchivo = false) sí sigue permitido si la factura no está finalizada
        reqImportacion.setDesdeImportacionArchivo(false);
        assertDoesNotThrow(() -> auditoriaService.procesarGuardadoParcial(reqImportacion));
    }

    @Test
    public void testBloqueoPorHuellaArchivoImportadoCicloCompleto() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998888);
        cabFc.setFecha(LocalDate.of(2026, 10, 1));
        cabFc.setPeriodo(LocalDate.of(2026, 9, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        AmbLiquidado p1 = crearAmbSancor(cabFc, "777111/0", "PEREZ, SOL",
                LocalDate.of(2026, 9, 18), "420101", "CONSULTA", "10000.00", "DR A");

        byte[] xlsx = crearPlanillaSancorXlsx("0031-00998888", new Object[][]{
                {"DR A", "777111/0", "PEREZ, SOL", "18/09/2026", "420101", "CONSULTA", 10000.00, 4000.00}
        });
        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-998888.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res1 = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertFalse(Boolean.TRUE.equals(res1.getBloqueadoPorNcVinculada()));
        assertNotNull(res1.getSha256Archivo());
        assertFalse(res1.getSha256Archivo().isBlank());
        assertNotNull(res1.getSha256Contenido());
        assertFalse(res1.getSha256Contenido().isBlank());

        // Guardado parcial con huella (todavía sin NC emitida) -> NO debe bloquear
        HuellaArchivoDTO huella = new HuellaArchivoDTO();
        huella.setSha256Archivo(res1.getSha256Archivo());
        huella.setSha256Contenido(res1.getSha256Contenido());
        huella.setNombreArchivo("405 31-998888.xlsx");
        huella.setTotalDebitado(new BigDecimal("4000.00"));
        huella.setCantidadItems(1);
        huella.setIdsPrestaciones(java.util.List.of(p1.getId()));

        RegistroAuditoriaDTO reg = new RegistroAuditoriaDTO();
        reg.setId(p1.getId());
        reg.setDebitoAceptado("SI");
        reg.setMotivoDebito("Diferencia de aranceles");
        reg.setImporteDebitado("4000.00");

        GuardarParcialRequest guardarReq = new GuardarParcialRequest();
        guardarReq.setDocumentoOrigen("FAC");
        guardarReq.setLetra("B");
        guardarReq.setPtovta(31);
        guardarReq.setNumero(998888);
        guardarReq.setUsuario("tester");
        guardarReq.setRegistros(java.util.List.of(reg));
        guardarReq.setHuellaArchivo(huella);
        auditoriaService.procesarGuardadoParcial(guardarReq);

        ResumenConciliacionDebitosDTO resSinNc = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertFalse(Boolean.TRUE.equals(resSinNc.getBloqueadoPorNcVinculada()),
                "Sin NC vinculada aún, la huella por sí sola no debe bloquear");

        // Emitir NC vinculando la prestación -> ahora el mismo archivo DEBE bloquearse por huella
        DatosNotaDTO datosNc = new DatosNotaDTO();
        datosNc.setTipo("NC");
        datosNc.setLetra("B");
        datosNc.setPuntoVenta(31);
        datosNc.setNumero(555002);
        datosNc.setFecha("2026-10-20");
        datosNc.setTipoNc("Refactura");

        NuevaNotaCreditoRequest ncReq = new NuevaNotaCreditoRequest();
        ncReq.setOrigen("FAC");
        ncReq.setLetraOriginal("B");
        ncReq.setPtovtaOriginal(31);
        ncReq.setNumeroOriginal(998888);
        ncReq.setUsuario("tester");
        ncReq.setDatosNota(datosNc);
        ncReq.setRegistros(java.util.List.of(reg));
        auditoriaService.procesarNuevaNotaCredito(ncReq);

        ResumenConciliacionDebitosDTO resBloqHuella = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertTrue(Boolean.TRUE.equals(resBloqHuella.getBloqueadoPorNcVinculada()));
        assertTrue(resBloqHuella.getMensajeBloqueo().contains("importado previamente"));
        assertTrue(resBloqHuella.getMensajeBloqueo().contains("555002"));
        assertTrue(resBloqHuella.getMensajeBloqueo().contains("$ 4.000,00"));

        // Mismo contenido en otro archivo con bytes distintos (renombrado / regenerado) -> también bloquea por sha256Contenido
        byte[] xlsxRegenerado = crearPlanillaSancorXlsx("0031-00998888", new Object[][]{
                {"DR A", "777111/0", "PEREZ, SOL", "18/09/2026", "420101", "CONSULTA", 10000.00, 4000.00}
        });
        MockMultipartFile mfRegenerado = new MockMultipartFile("archivo", "405 31-998888 copia.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsxRegenerado);
        ResumenConciliacionDebitosDTO resBloqContenido = conciliacionService.procesarArchivo(mfRegenerado, cabFc.getId());
        assertTrue(Boolean.TRUE.equals(resBloqContenido.getBloqueadoPorNcVinculada()));
        assertTrue(resBloqContenido.getMensajeBloqueo().contains("importado previamente"));
    }

    @Test
    public void testNoSugerirPrestacionesYaTrabajadasEnPendientes() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998899);
        cabFc.setFecha(LocalDate.of(2026, 10, 1));
        cabFc.setPeriodo(LocalDate.of(2026, 9, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        // pTrabajada tiene mayor coincidencia de importe/código en la fecha 15/09, pero ya está trabajada en notadecredito
        AmbLiquidado pTrabajada = crearAmbSancor(cabFc, "888111/0", "RUIZ, MARIO",
                LocalDate.of(2026, 9, 15), "420101", "CONSULTA", "15000.00", "DR X");
        // pLibre está disponible en otra fecha/importe
        AmbLiquidado pLibre = crearAmbSancor(cabFc, "888111/0", "RUIZ, MARIO",
                LocalDate.of(2026, 9, 20), "180101", "ECOGRAFIA", "22000.00", "DR Y");

        NotaDeCredito nc = new NotaDeCredito();
        nc.setPrestacion(pTrabajada);
        nc.setCabeceraFacturaDestino(cabFc);
        nc.setImporteDebitado(new BigDecimal("5000.00"));
        nc.setMotivoDebito("Diferencia de aranceles");
        notaDeCreditoRepository.save(nc);

        // El archivo informa fecha 28/09 y código 420101 (no coincide fecha con ninguna -> queda NO_ENCONTRADO con sugerencias)
        byte[] xlsx = crearPlanillaSancorXlsx("0031-00998899", new Object[][]{
                {"DR X", "888111/0", "RUIZ, MARIO", "28/09/2026", "420101", "CONSULTA", 15000.00, 5000.00}
        });
        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-998899.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("NO_ENCONTRADO", item.getEstado());

        // pTrabajada NO debe aparecer ni en candidatasMismaFactura ni como candidataRecomendada
        assertTrue(item.getCandidatasMismaFactura().stream()
                .noneMatch(c -> pTrabajada.getId().equals(c.getIdAmbLiquidado())));
        if (item.getCandidataRecomendada() != null) {
            assertNotEquals(pTrabajada.getId(), item.getCandidataRecomendada().getIdAmbLiquidado());
        }
        assertTrue(item.getCandidatasMismaFactura().stream()
                .anyMatch(c -> pLibre.getId().equals(c.getIdAmbLiquidado())));
    }

    @Test
    public void testProrrateoMeetInTheMiddleMasDe10Candidatas() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998901);
        cabFc.setFecha(LocalDate.of(2026, 10, 1));
        cabFc.setPeriodo(LocalDate.of(2026, 9, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        // 14 descartables del mismo paciente/fecha: el subconjunto {0, 5, 11} suma exactamente 7770.00 (n = 14 -> Meet-in-the-Middle)
        BigDecimal[] importes = {
                new BigDecimal("1110.00"), new BigDecimal("125.00"), new BigDecimal("250.00"),
                new BigDecimal("375.00"), new BigDecimal("490.00"), new BigDecimal("2220.00"),
                new BigDecimal("610.00"), new BigDecimal("730.00"), new BigDecimal("850.00"),
                new BigDecimal("970.00"), new BigDecimal("1090.00"), new BigDecimal("4440.00"),
                new BigDecimal("1310.00"), new BigDecimal("1430.00")
        };
        java.util.List<AmbLiquidado> creadas = new java.util.ArrayList<>();
        for (int i = 0; i < importes.length; i++) {
            creadas.add(crearAmbSancor(
                    cabFc,
                    "999000/0",
                    "MITM, PACIENTE",
                    LocalDate.of(2026, 9, 18),
                    String.format("MM%02d", i + 1),
                    "DESCARTABLE " + (i + 1),
                    importes[i].toPlainString(),
                    "DR MITM"
            ));
        }

        // Capítulo agrupado de descartables (600000) cuyo debitado (7770.00) exige elegir 3 dentro de 14 (> 10 -> MITM)
        byte[] xlsx = crearPlanillaSancorXlsx("0031-00998901", new Object[][]{
                {"DR MITM", "999000/0", "MITM, PACIENTE", "18/09/2026", "600000", "MAT. DESCARTABLES", 7770.00, 7770.00}
        });
        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-998901.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("MATCH_PRORRATEO", item.getEstado());
        assertNotNull(item.getProrrateoItems());
        assertEquals(3, item.getProrrateoItems().size());

        BigDecimal sumaProrrateada = item.getProrrateoItems().stream()
                .map(DebitoConciliadoItemDTO.ProrrateoItemDTO::getImporteDebitado)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, new BigDecimal("7770.00").compareTo(sumaProrrateada));
    }

    @Test
    public void testTope30CandidatasSugeridasPorItem() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998902);
        cabFc.setFecha(LocalDate.of(2026, 10, 1));
        cabFc.setPeriodo(LocalDate.of(2026, 9, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        // Creamos 40 prestaciones libres del paciente en fechas distintas a la del archivo para que quede pendiente con sugerencias
        for (int i = 0; i < 40; i++) {
            crearAmbSancor(
                    cabFc,
                    "777888/0",
                    "TOPE, PACIENTE",
                    LocalDate.of(2026, 9, 1).plusDays(i % 20),
                    String.format("4202%02d", i + 1),
                    "CONSULTA " + (i + 1),
                    String.valueOf(1000 + (i * 100)),
                    "DR TOPE"
            );
        }

        byte[] xlsx = crearPlanillaSancorXlsx("0031-00998902", new Object[][]{
                {"DR TOPE", "777888/0", "TOPE, PACIENTE", "29/09/2026", "420201", "CONSULTA 1", 99999.00, 5000.00}
        });
        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-998902.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("NO_ENCONTRADO", item.getEstado());
        assertNotNull(item.getCandidatasMismaFactura());
        assertEquals(30, item.getCandidatasMismaFactura().size(),
                "Debe limitar candidatasMismaFactura al tope de 30 con mejor puntaje");
    }

    @Test
    public void testPriorizaPrestacionConValorCuandoHayDuplicadaEnCero() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998910);
        cabFc.setFecha(LocalDate.of(2026, 4, 30));
        cabFc.setPeriodo(LocalDate.of(2026, 4, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        // Caso 1: primero aparece la prestación en $0,00 y luego la que tiene valor
        AmbLiquidado pSinValor = crearAmbSancor(cabFc, "111222/0", "VAZQUEZ NATALIA",
                LocalDate.of(2026, 4, 8), "130204", "CIERRE PLASTICO", "0.00", "CANTARELLI W");
        AmbLiquidado pConValor = crearAmbSancor(cabFc, "111222/0", "VAZQUEZ NATALIA",
                LocalDate.of(2026, 4, 8), "130204", "CIERRE PLASTICO", "123669.00", "CANTARELLI W");

        // Caso 2: distinto carnet (fuerza fallback por paciente+fecha+código en Paso 3) con $0,00 primero
        AmbLiquidado pFallbackCero = crearAmbSancor(cabFc, "333444/0", "PEREZ LUCIA",
                LocalDate.of(2026, 4, 8), "130204", "CIERRE PLASTICO", "0.00", "CANTARELLI W");
        AmbLiquidado pFallbackValor = crearAmbSancor(cabFc, "333444/0", "PEREZ LUCIA",
                LocalDate.of(2026, 4, 8), "130204", "CIERRE PLASTICO", "95000.00", "CANTARELLI W");

        // Débito parcial ($70.000) sin importe facturado coincidente
        byte[] xlsx = crearPlanillaSancorXlsx("0031-00998910", new Object[][]{
                {"CANTARELLI W", "111222/0", "VAZQUEZ NATALIA", "08/04/2026", "130204", "CIERRE PLASTICO", 0.0, 70000.00},
                {"CANTARELLI W", "999999/9", "PEREZ LUCIA", "08/04/2026", "130204", "CIERRE PLASTICO", 0.0, 45000.00}
        });
        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-998910.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertEquals(2, res.getItems().size());

        DebitoConciliadoItemDTO itemVazquez = res.getItems().get(0);
        assertEquals("MATCH_EXACTO", itemVazquez.getEstado());
        assertEquals(pConValor.getId(), itemVazquez.getIdAmbLiquidado(),
                "Debe aplicar el débito a la prestación con valor y no a la de $0,00");
        assertNotEquals(pSinValor.getId(), itemVazquez.getIdAmbLiquidado());

        DebitoConciliadoItemDTO itemPerez = res.getItems().get(1);
        assertEquals("MATCH_EXACTO", itemPerez.getEstado());
        assertEquals(pFallbackValor.getId(), itemPerez.getIdAmbLiquidado(),
                "En fallback por nombre+fecha+código debe priorizar la prestación con valor");
        assertNotEquals(pFallbackCero.getId(), itemPerez.getIdAmbLiquidado());
    }

    @Test
    public void testPriorizaPrestacionConValorConEquivalenciaDeCodigo() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998911);
        cabFc.setFecha(LocalDate.of(2026, 4, 30));
        cabFc.setPeriodo(LocalDate.of(2026, 4, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        EquivalenciaCodigoPrestacion eq = new EquivalenciaCodigoPrestacion();
        eq.setCodigoCobertura("405");
        eq.setCodigoInstitucion("130204");
        eq.setCodigoInterno("130299");
        eq.setIdespe(0);
        eq.setOrigen("MANUAL");
        eq.setActivo(true);
        equivalenciaCodigoPrestacionRepository.save(eq);
        equivalenciaCodigoPrestacionService.evictTodaCache();

        AmbLiquidado pSinValor = crearAmbSancor(cabFc, "444555/0", "GOMEZ ANA",
                LocalDate.of(2026, 4, 9), "130299", "CIERRE EQUIV", "0.00", "CANTARELLI W");
        AmbLiquidado pConValor = crearAmbSancor(cabFc, "444555/0", "GOMEZ ANA",
                LocalDate.of(2026, 4, 9), "130299", "CIERRE EQUIV", "80000.00", "CANTARELLI W");

        byte[] xlsx = crearPlanillaSancorXlsx("0031-00998911", new Object[][]{
                {"CANTARELLI W", "444555/0", "GOMEZ ANA", "09/04/2026", "130204", "CIERRE EQUIV", 0.0, 30000.00}
        });
        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-998911.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("MATCH_EXACTO", item.getEstado());
        assertEquals(pConValor.getId(), item.getIdAmbLiquidado());
        assertNotEquals(pSinValor.getId(), item.getIdAmbLiquidado());
    }

    @Test
    public void testRespaldoCuandoAmbasPrestacionesTienenValorCero() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998912);
        cabFc.setFecha(LocalDate.of(2026, 4, 30));
        cabFc.setPeriodo(LocalDate.of(2026, 4, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        AmbLiquidado pCero1 = crearAmbSancor(cabFc, "555666/0", "VAZQUEZ NATALIA",
                LocalDate.of(2026, 4, 8), "130102", "ESC.AMPLIA DE L", "0.00", "CANTARELLI W");
        AmbLiquidado pCero2 = crearAmbSancor(cabFc, "555666/0", "VAZQUEZ NATALIA",
                LocalDate.of(2026, 4, 8), "130102", "ESC.AMPLIA DE L", "0.00", "CANTARELLI W");

        byte[] xlsx = crearPlanillaSancorXlsx("0031-00998912", new Object[][]{
                {"CANTARELLI W", "555666/0", "VAZQUEZ NATALIA", "08/04/2026", "130102", "ESC.AMPLIA DE L", 0.0, 1500.00}
        });
        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-998912.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("MATCH_EXACTO", item.getEstado());
        assertTrue(pCero1.getId().equals(item.getIdAmbLiquidado()) || pCero2.getId().equals(item.getIdAmbLiquidado()));
    }

    @Test
    public void testSugerenciasMismaFacturaPriorizanPrestacionConValor() throws Exception {
        Cabecera cabFc = new Cabecera();
        cabFc.setTipo("FAC");
        cabFc.setLetra("B");
        cabFc.setPtovta(31);
        cabFc.setNumero(998913);
        cabFc.setFecha(LocalDate.of(2026, 4, 30));
        cabFc.setPeriodo(LocalDate.of(2026, 4, 1));
        cabFc.setCodigoCobertura("405");
        cabFc.setCobertura("SANCOR SALUD");
        cabFc.setTiporegistro("Ambulatorios");
        cabFc = cabeceraRepository.save(cabFc);

        AmbLiquidado pSinValor = crearAmbSancor(cabFc, "666777/0", "VAZQUEZ NATALIA",
                LocalDate.of(2026, 4, 8), "130204", "CIERRE PLASTICO", "0.00", "CANTARELLI W");
        AmbLiquidado pConValor = crearAmbSancor(cabFc, "666777/0", "VAZQUEZ NATALIA",
                LocalDate.of(2026, 4, 8), "130204", "CIERRE PLASTICO", "123669.00", "CANTARELLI W");

        // Fecha distinta para que quede pendiente con candidatas sugeridas
        byte[] xlsx = crearPlanillaSancorXlsx("0031-00998913", new Object[][]{
                {"CANTARELLI W", "666777/0", "VAZQUEZ NATALIA", "20/04/2026", "130204", "CIERRE PLASTICO", 0.0, 70000.00}
        });
        MockMultipartFile mf = new MockMultipartFile("archivo", "405 31-998913.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx);

        ResumenConciliacionDebitosDTO res = conciliacionService.procesarArchivo(mf, cabFc.getId());
        assertEquals(1, res.getItems().size());
        DebitoConciliadoItemDTO item = res.getItems().get(0);
        assertEquals("NO_ENCONTRADO", item.getEstado());
        assertNotNull(item.getCandidataRecomendada());
        assertEquals(pConValor.getId(), item.getCandidataRecomendada().getIdAmbLiquidado());
        assertEquals(pConValor.getId(), item.getCandidatasMismaFactura().get(0).getIdAmbLiquidado());
        assertNotEquals(pSinValor.getId(), item.getCandidataRecomendada().getIdAmbLiquidado());
    }
}
