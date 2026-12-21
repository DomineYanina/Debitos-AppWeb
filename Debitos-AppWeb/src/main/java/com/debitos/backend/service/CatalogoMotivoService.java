package com.debitos.backend.service;

import com.debitos.backend.dto.motivo.CatalogoMotivoDTO;
import com.debitos.backend.dto.motivo.CatalogoMotivoGrupoDTO;
import com.debitos.backend.dto.motivo.CatalogoMotivosResponseDTO;
import com.debitos.backend.dto.motivo.CrearMotivoRequest;
import com.debitos.backend.model.CatalogoMotivo;
import com.debitos.backend.repository.CatalogoMotivoRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class CatalogoMotivoService {

    private static final Logger log = LoggerFactory.getLogger(CatalogoMotivoService.class);
    private static final Pattern PATTERN_DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern PATTERN_MULTI_SPACE = Pattern.compile("\\s+");

    public static final Map<Integer, String> CATEGORIAS_OFICIALES = Map.of(
            1, "1. ADMINISTRATIVOS",
            2, "2. MÉDICOS / AUDITORÍA",
            3, "3. CONTRACTUALES / NOMENCLADOR",
            4, "4. OPERATIVOS Y DOCUMENTALES (administrativo)",
            5, "5. AJUSTES Y GESTIÓN COMERCIAL",
            6, "6. OTROS / SIN CLASIFICAR"
    );

    private static final List<CatalogoMotivo> SEED_INICIAL = construirSeedInicial();

    @Autowired
    private CatalogoMotivoRepository repository;

    private volatile Map<String, String> cacheMapaDebito;
    private volatile Map<String, String> cacheMapaRefactura;

    public CatalogoMotivoService() {}

    public CatalogoMotivoService(CatalogoMotivoRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void asegurarCatalogoInicial() {
        if (repository == null) return;
        List<CatalogoMotivo> existentes = repository.findAll();
        Set<String> clavesExistentes = new HashSet<>();
        for (CatalogoMotivo m : existentes) {
            if (m.getTipo() != null && m.getCodigo() != null) {
                clavesExistentes.add(m.getTipo().toUpperCase() + "|" + m.getCodigo().trim());
            }
        }
        List<CatalogoMotivo> faltantes = new ArrayList<>();
        for (CatalogoMotivo seed : SEED_INICIAL) {
            String clave = seed.getTipo() + "|" + seed.getCodigo();
            if (!clavesExistentes.contains(clave)) {
                faltantes.add(new CatalogoMotivo(
                        seed.getTipo(),
                        seed.getCodigoCategoria(),
                        seed.getNombreCategoria(),
                        seed.getCodigoItem(),
                        seed.getDescripcion(),
                        seed.getEsEspecial(),
                        seed.getUsuarioCreacion()
                ));
            }
        }
        if (!faltantes.isEmpty()) {
            repository.saveAll(faltantes);
            invalidarCache();
            log.info("Catálogo de motivos inicializado: {} motivo(s) insertado(s).", faltantes.size());
        }
    }

    public void invalidarCache() {
        this.cacheMapaDebito = null;
        this.cacheMapaRefactura = null;
    }

    @Transactional(readOnly = true)
    public CatalogoMotivosResponseDTO obtenerCatalogosAgrupados() {
        List<CatalogoMotivo> todos = obtenerTodosActivos();
        List<CatalogoMotivoGrupoDTO> debito = agruparPorCategoria(todos, CatalogoMotivo.TIPO_DEBITO);
        List<CatalogoMotivoGrupoDTO> refactura = agruparPorCategoria(todos, CatalogoMotivo.TIPO_REFACTURA);
        return new CatalogoMotivosResponseDTO(debito, refactura);
    }

    @Transactional(readOnly = true)
    public Map<String, String> obtenerMapaCodigosDebito() {
        Map<String, String> cached = cacheMapaDebito;
        if (cached != null) return cached;
        Map<String, String> mapa = construirMapaPorTipo(CatalogoMotivo.TIPO_DEBITO);
        this.cacheMapaDebito = mapa;
        return mapa;
    }

    @Transactional(readOnly = true)
    public Map<String, String> obtenerMapaCodigosRefactura() {
        Map<String, String> cached = cacheMapaRefactura;
        if (cached != null) return cached;
        Map<String, String> mapa = construirMapaPorTipo(CatalogoMotivo.TIPO_REFACTURA);
        this.cacheMapaRefactura = mapa;
        return mapa;
    }

    public static Map<String, String> obtenerMapaSeedPorTipo(String tipo) {
        Map<String, String> mapa = new LinkedHashMap<>();
        for (CatalogoMotivo m : SEED_INICIAL) {
            if (tipo.equalsIgnoreCase(m.getTipo())) {
                mapa.put(normalizarCodigoMotivo(m.getCodigo()), m.getDescripcion());
            }
        }
        return Collections.unmodifiableMap(mapa);
    }

    public static String normalizarCodigoMotivo(String raw) {
        if (raw == null) return "";
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) return "";
        String[] parts = trimmed.split("\\.");
        if (parts.length == 2 && parts[0].matches("\\d+") && parts[1].matches("\\d+")) {
            int cat = Integer.parseInt(parts[0]);
            // Solo normalizar ceros a la izquierda en la categoría; en el ítem solo si > 1 dígito empezando con 0 (ej. 03 -> 3),
            // pero manteniendo intacto 10, 20, etc. (Nota: "1.10" -> parseInt("10") = 10 -> "1.10")
            int item = Integer.parseInt(parts[1]);
            return cat + "." + item;
        }
        return trimmed.toUpperCase(Locale.ROOT);
    }

    @Transactional
    public CatalogoMotivoDTO crearMotivo(CrearMotivoRequest request, String usuario) {
        if (request == null) {
            throw new IllegalArgumentException("La solicitud no puede estar vacía.");
        }
        String tipo = request.getTipo() != null ? request.getTipo().trim().toUpperCase(Locale.ROOT) : "";
        if (!CatalogoMotivo.TIPO_DEBITO.equals(tipo) && !CatalogoMotivo.TIPO_REFACTURA.equals(tipo)) {
            throw new IllegalArgumentException("El tipo de motivo debe ser DEBITO o REFACTURA.");
        }

        Integer codCat = request.getCodigoCategoria();
        if (codCat == null || !CATEGORIAS_OFICIALES.containsKey(codCat)) {
            throw new IllegalArgumentException("La categoría seleccionada no es válida (debe ser entre 1 y 6).");
        }

        String descripcion = request.getDescripcion() != null
                ? PATTERN_MULTI_SPACE.matcher(request.getDescripcion().trim()).replaceAll(" ")
                : "";
        if (descripcion.isEmpty()) {
            throw new IllegalArgumentException("La descripción del motivo es obligatoria.");
        }
        if (descripcion.length() > 255) {
            throw new IllegalArgumentException("La descripción del motivo no puede superar los 255 caracteres.");
        }

        String descNorm = normalizarTextoComparacion(descripcion);
        List<CatalogoMotivo> existentes = repository.findByTipoAndActivoTrueOrderByCodigoCategoriaAscCodigoItemAsc(tipo);
        for (CatalogoMotivo ex : existentes) {
            if (normalizarTextoComparacion(ex.getDescripcion()).equals(descNorm)) {
                throw new IllegalArgumentException("Ya existe un motivo con esa descripción en " +
                        (CatalogoMotivo.TIPO_DEBITO.equals(tipo) ? "Motivos de Débito" : "Motivos de Refactura") +
                        " (código " + ex.getCodigo() + ").");
            }
        }

        Integer maxItem = repository.findMaxCodigoItemByTipoAndCategoria(tipo, codCat);
        int nextItem = (maxItem != null ? maxItem : 0) + 1;
        String nombreCategoria = CATEGORIAS_OFICIALES.get(codCat);

        CatalogoMotivo nuevo = new CatalogoMotivo(
                tipo,
                codCat,
                nombreCategoria,
                nextItem,
                descripcion,
                false,
                (usuario != null && !usuario.isBlank()) ? usuario : "ADMIN"
        );
        CatalogoMotivo guardado = repository.save(nuevo);
        invalidarCache();
        return toDTO(guardado);
    }

    private Map<String, String> construirMapaPorTipo(String tipo) {
        List<CatalogoMotivo> lista = obtenerTodosActivos();
        Map<String, String> mapa = new LinkedHashMap<>();
        for (CatalogoMotivo m : lista) {
            if (tipo.equalsIgnoreCase(m.getTipo()) && m.getCodigo() != null && m.getDescripcion() != null) {
                mapa.put(normalizarCodigoMotivo(m.getCodigo()), m.getDescripcion());
            }
        }
        return Collections.unmodifiableMap(mapa);
    }

    private List<CatalogoMotivo> obtenerTodosActivos() {
        if (repository == null) {
            return SEED_INICIAL;
        }
        List<CatalogoMotivo> enBd = repository.findByActivoTrueOrderByTipoAscCodigoCategoriaAscCodigoItemAsc();
        if (enBd == null || enBd.isEmpty()) {
            return SEED_INICIAL;
        }
        return enBd;
    }

    private List<CatalogoMotivoGrupoDTO> agruparPorCategoria(List<CatalogoMotivo> todos, String tipo) {
        Map<Integer, CatalogoMotivoGrupoDTO> grupos = new LinkedHashMap<>();
        for (Map.Entry<Integer, String> entry : CATEGORIAS_OFICIALES.entrySet().stream()
                .sorted(Map.Entry.comparingByKey()).toList()) {
            grupos.put(entry.getKey(), new CatalogoMotivoGrupoDTO(entry.getKey(), entry.getValue()));
        }

        todos.stream()
                .filter(m -> tipo.equalsIgnoreCase(m.getTipo()))
                .sorted(Comparator.comparing(CatalogoMotivo::getCodigoCategoria).thenComparing(CatalogoMotivo::getCodigoItem))
                .forEach(m -> {
                    CatalogoMotivoGrupoDTO g = grupos.computeIfAbsent(
                            m.getCodigoCategoria(),
                            k -> new CatalogoMotivoGrupoDTO(k, m.getNombreCategoria())
                    );
                    g.getMotivos().add(m.getDescripcion());
                    g.getItems().add(toDTO(m));
                });

        return grupos.values().stream()
                .filter(g -> !g.getItems().isEmpty())
                .toList();
    }

    private static CatalogoMotivoDTO toDTO(CatalogoMotivo m) {
        return new CatalogoMotivoDTO(
                m.getId(),
                m.getTipo(),
                m.getCodigo(),
                m.getCodigoCategoria(),
                m.getNombreCategoria(),
                m.getCodigoItem(),
                m.getDescripcion(),
                m.getEsEspecial()
        );
    }

    private static String normalizarTextoComparacion(String texto) {
        if (texto == null) return "";
        String norm = Normalizer.normalize(texto.trim(), Normalizer.Form.NFD);
        return PATTERN_DIACRITICS.matcher(norm).replaceAll("")
                .toLowerCase(Locale.ROOT)
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static List<CatalogoMotivo> construirSeedInicial() {
        List<CatalogoMotivo> lista = new ArrayList<>();

        // =========================================================================
        // MOTIVOS DE DÉBITO (mismo orden y textos exactos de motivos.ts)
        // =========================================================================
        agregarGrupo(lista, CatalogoMotivo.TIPO_DEBITO, 1, "1. ADMINISTRATIVOS", List.of(
                "Afiliado dado de baja",
                "Afiliado capitado",
                "Coseguro no cobrado/ No descontado",
                "Débito sin motivo",
                "Diferencia de coseguro",
                "Error de carga (códigos-inclusiones)",
                "Error en el cálculo de porcentaje de códigos múltiples",
                "Facturación duplicada",
                "Facturado a financiador incorrecto",
                "Falta de autorización/Token",
                "Honorarios profesionales pagados en forma directa",
                "Iva mal facturado",
                "Prestación ambulatoria debitada por supuesta internación",
                "Prestación fuera de término",
                "Prestación incluida en otra liquidación",
                "Prestación no realizada",
                "Supera tope"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_DEBITO, 2, "2. MÉDICOS / AUDITORÍA", List.of(
                "Alta demorada",
                "Demora en Inter Consulta",
                "Demora en resolución quirúrgica",
                "Diagnóstico ilegible",
                "Diagnóstico no reconocido",
                "Diferencia de criterio médico",
                "Falta de sello médico",
                "Prestación no prescrita",
                "Prestación no reconocida(Prestacional/ Medicamento/ Material Descartable)",
                "Prestación no justificada",
                "Refactura con HC firmada",
                "Tratamiento Medico justificado en Auditoria"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_DEBITO, 3, "3. CONTRACTUALES / NOMENCLADOR", List.of(
                "Débito por normas operativas",
                "Débito 20% urgencia módulos",
                "Débito 20% urgencia prestaciones",
                "Débito por diferencia en la inclusiones modulares",
                "Débito por normas contractuales (ejemplo veda+vcc)",
                "Débito según normas del nomenclador",
                "Diferencia de aranceles",
                "Prestaciones incluidas en otra",
                "Incluido en APB",
                "Diferencia de valor en medicamentos/descartables",
                "Prestación no homologada",
                "Prestación sin convenio",
                "Prestación brindada previa a la Internación",
                "Prestación facturada según módulos vigentes",
                "Prestación facturada según presupuesto acordado",
                "Prestación homologada",
                "Prestación no incluida según norma del Nomenclador Nacional",
                "Recargo por urgencia según norma del Nomenclador Nacional",
                "Se adjunta norma del Nomenclador Nacional"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_DEBITO, 4, "4. OPERATIVOS Y DOCUMENTALES (administrativo)", List.of(
                "Conteo de medicación erróneo hojas de enfermería no identificadas con fecha",
                "Débito por falta de historia clínica",
                "Débito por historias clínicas de distintos pacientes en la misma internación",
                "Documentación adulterada",
                "Exceso de facturación en medicamentos y descartables",
                "Falta de documentación avalatoria",
                "Falta de troqueles-stickers de medicación o materiales",
                "Falta firma paciente",
                "Falta firma profesional",
                "Falta informe",
                "Historia clínica incompleta",
                "Material/ Medicamentos provistos por O.S.",
                "Material no utilizado",
                "Medicación no suministrada",
                "Orden sin diagnóstico"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_DEBITO, 5, "5. AJUSTES Y GESTIÓN COMERCIAL", List.of(
                "Débitos varios, informados fuera de término por Tesorería, emisión de NC a efectos del cobro de la factura",
                "El costo de los impuestos en el proceso de la refactura superan el importe posible de cobro de la misma",
                "Prestación/Presupuesto facturado con nota rechazados",
                "Rechazo de refactura por mantener motivos de débitos originales"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_DEBITO, 6, "6. OTROS / SIN CLASIFICAR", List.of(
                "Borrar",
                "No aplica"
        ), Set.of("Borrar", "No aplica"));

        // =========================================================================
        // MOTIVOS DE REFACTURA (mismo orden y textos exactos de motivos.ts)
        // =========================================================================
        agregarGrupo(lista, CatalogoMotivo.TIPO_REFACTURA, 1, "1. ADMINISTRATIVOS", List.of(
                "Afiliado activo",
                "Ajuste de coseguro mal debitado",
                "Facturado en tiempo y forma",
                "Información filiatoria completa y vigente",
                "Refacturación con Iva correspondiente a la afiliación"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_REFACTURA, 2, "2. MÉDICOS / AUDITORÍA", List.of(
                "Ajuste por demora en alta medica por pedido de derivación",
                "Aclaración de diagnóstico ilegible (adjunto HC)",
                "Descripción aclaratoria de procedimiento realizado",
                "Justificación Médica",
                "Medico externo sin HC en Sanatorio",
                "Normas Medico Sanatoriales",
                "Norma para tratamiento de infecciones",
                "Normas post operatorias/antibioticoterapia",
                "Prestación de urgencia sin consentimiento",
                "Procedimiento quirúrgico ampliado",
                "Refactura con HC firmada",
                "Tratamiento Medico justificado en Auditoria"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_REFACTURA, 3, "3. CONTRACTUALES / NOMENCLADOR", List.of(
                "APB aranceles vigentes -Colegio Bioquímico-",
                "Ajuste de valores por acuerdo de presupuesto  post facturación",
                "Aplicación de normas acordadas según convenio vigentes",
                "Aranceles facturados según convenio vigente",
                "Contraste facturado a valores vigentes.",
                "Discrepancia en alcance de la cobertura de pensiones",
                "Exclusiones no detalladas explícitamente",
                "Materiales Radioactivos facturados según valores CEDIM",
                "Medicación, descartable, materiales facturados según convenio vigente",
                "No corresponde ajuste de valores medicación /materiales",
                "No corresponde aplicación de Normas unilateralmente",
                "Obligación de cobertura avalada por Ley",
                "Prestación brindada previa a la Internación",
                "Prestación facturada según módulos vigentes",
                "Prestación facturada según presupuesto acordado",
                "Prestación homologada",
                "Prestación no incluida según norma del Nomenclador Nacional",
                "Recargo por urgencia según norma del Nomenclador Nacional",
                "Se adjunta norma del Nomenclador Nacional"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_REFACTURA, 4, "4. OPERATIVOS Y DOCUMENTALES (administrativo)", List.of(
                "Autorización no respondida por el financiador",
                "Autorización recibida post cierre de facturación",
                "Autorización vigente al momento de la facturación",
                "Corrección de error en S. Operativo",
                "Documentación completa enviada al Financiador",
                "Incompatibilidad de normas aplicadas para la aplicación del débito",
                "Orden con diagnóstico, se adjunta HC como ampliación diag.",
                "Prestación justificada en HC",
                "Se adjunta troquel/stiker",
                "Refacturación de medicación según consumo correcto",
                "Refacturación en ámbito de realización correcto",
                "Refacturación por corrección de los módulos liquidados",
                "Se adjunta documentación omitida en facturación original"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_REFACTURA, 5, "5. AJUSTES Y GESTIÓN COMERCIAL", List.of(
                "Acuerdo de bonificación de medicación administrada",
                "Acuerdo de bonificación en prestación brindada",
                "Excepciones refacturas acordadas"
        ), Set.of());

        agregarGrupo(lista, CatalogoMotivo.TIPO_REFACTURA, 6, "6. OTROS / SIN CLASIFICAR", List.of(
                "Borrar",
                "Débito erróneamente aplicado",
                "No aplica"
        ), Set.of("Borrar", "Débito erróneamente aplicado", "No aplica"));

        return Collections.unmodifiableList(lista);
    }

    private static void agregarGrupo(List<CatalogoMotivo> destino, String tipo, int codCat,
                                     String nombreCat, List<String> textos, Set<String> especiales) {
        int itemIdx = 1;
        for (String texto : textos) {
            boolean esEsp = especiales.contains(texto);
            destino.add(new CatalogoMotivo(tipo, codCat, nombreCat, itemIdx++, texto, esEsp, "SISTEMA"));
        }
    }
}
