-- =============================================================================
-- MIGRACIÓN: Tabla espejo local de equivalencias de códigos de prestaciones
-- (Opción B extensible: sincronizada desde gestion.nom_conv_relaciones + MANUAL)
-- =============================================================================

CREATE TABLE IF NOT EXISTS equivalencia_codigo_prestacion (
    id                      BIGSERIAL PRIMARY KEY,
    codigo_cobertura        VARCHAR(20)  NOT NULL,
    codigo_interno          VARCHAR(20)  NOT NULL,
    codigo_institucion      VARCHAR(20)  NOT NULL,
    idespe                  INTEGER      NOT NULL DEFAULT 0,
    especialidad            VARCHAR(120),
    descripcion_interna     VARCHAR(150),
    descripcion_institucion VARCHAR(150),
    origen                  VARCHAR(20)  NOT NULL DEFAULT 'GESTION',
    activo                  BOOLEAN      NOT NULL DEFAULT TRUE,
    usuario                 VARCHAR(100),
    fecha_actualizacion     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_equiv_cod_prest UNIQUE (codigo_cobertura, codigo_interno, codigo_institucion, idespe)
);

CREATE INDEX IF NOT EXISTS idx_equiv_cod_cob_inst
    ON equivalencia_codigo_prestacion (codigo_cobertura, codigo_institucion)
    WHERE activo = TRUE;

CREATE INDEX IF NOT EXISTS idx_equiv_cod_cob_int
    ON equivalencia_codigo_prestacion (codigo_cobertura, codigo_interno)
    WHERE activo = TRUE;

CREATE INDEX IF NOT EXISTS idx_equiv_cod_origen
    ON equivalencia_codigo_prestacion (origen, activo);

-- Seed idempotente de equivalencias OMINT (cobertura 750) verificadas en 750 31-1988.pdf
INSERT INTO equivalencia_codigo_prestacion (
    codigo_cobertura, codigo_interno, codigo_institucion, idespe,
    descripcion_interna, descripcion_institucion, origen, activo, usuario
) VALUES
    ('750', '1000',   '667001', 0, 'ACTO PROFESIONAL BIOQUIMICO (APB)',                'Acto Profesional Bioquimico APB',             'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '6171',   '661035', 0, 'COLESTEROL HDL(FRAC.ALFA)',                        'COLESTEROL HDL',                              'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '6172',   '661040', 0, 'COLESTEROL LDL(FRAC.BETA)',                        'COLESTEROL LDL',                              'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '4141',   '661070', 0, 'HEMOGLOBINA GLICOSILADA',                          'HEMOGLOBINA GLICOSILADA',                     'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1900',   '660938', 0, 'VITAMINA B12',                                     'VITAMINA B12',                                'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '3091',   '661155', 0, 'TEST RAPIDO DE EXUDADO DE FAUCES',                 'TEST RAPIDO DE FAUCES / ESTREPTOCOCO',        'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1575',   '661005', 0, 'DAP TEST',                                         'BETA-HCG GONADOTROFINA CORIONICA CUALITATIVA','MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1084',   '663620', 0, 'FERRITINA',                                        'FERRITINA SERICA',                            'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2007',   '663006', 0, 'ACIDO FOLICO',                                     'Acido Folico',                                'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2033',   '664185', 0, 'TROPONINA I',                                      'TROPONINA T SERICA',                          'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2011',   '663500', 0, 'CROSS LAPS',                                       'CROSS LAP',                                   'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2065',   '663259', 0, 'AC IGA ANTITRANSGLUTAMINASA',                      'Anti Transglutaminasa Iga - IgG',             'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1001',   '661010', 0, 'BETA SUBUNIDAD DE GONADOTROFINA CORIONICA',        'BETA-HCG GONADOTROFINA CORIONICA CUANTITATIVA','MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1444',   '661000', 0, 'AG.PROSTATICO ESPECIFICO TOTAL (PSA)',             'AG PROSTATICO',                               'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1021',   '661080', 0, 'HEPATITIS B, IGG ANTICORE (AC HBC IGG)',           'HEP.B ANTI CORE IgG',                         'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1096',   '663695', 0, 'HEPATITIS B, AC ANTI HBS (AUSAB)',                 'HEP.B ANTIG.SUPERFICIE',                      'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2115',   '663305', 0, 'APOLIPOPROTEINA A1',                               'APOLIPOPROTEINA A',                           'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2116',   '663310', 0, 'APOLIPOPROTEINA B',                                'APOLIPOPROTEINA B',                           'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1057',   '663915', 0, 'INVESTIGACION DE MYCOPLASMA HOMINIS',              'MYCOPLASMA CULTIVO',                          'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1058',   '664190', 0, 'INVEST. DE UREAPLASMA UREALYTICUM',                'UREAPLASMA CULTIVO',                          'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2084',   '664085', 0, 'IGF 1 (SOMATOMEDINA C)',                           'SOMATOMEDINA C',                              'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2005',   '663165', 0, 'AC ANTI GLIADINA, IGA',                            'ANTI GLIADINA IgA',                           'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '2006',   '663170', 0, 'AC.ANTI GLIADINA IGG',                             'ANTI GLIADINA IgG',                           'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1795',   '664030', 0, 'IGF BP3',                                          'PROTEINA LIGADORA 3 DE IGF1',                 'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1138',   '663120', 0, 'AC ANTI CELULA PARIETAL GASTRICA',                 'ANTI CELULA PARIETAL',                        'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1060',   '663140', 0, 'ANTI DNA NATIVO',                                  'ANTI DNA CUALITATIVO',                        'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1118',   '663130', 0, 'AC ANTI ANCA',                                     'ANTI CIT.NEUTROFILO ANCA',                    'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '1006',   '663100', 0, 'ANDROSTENODIONA (DELTA 4)',                        'ANDROSTENEDIONA',                             'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '348801', '903419', 0, 'MAMOGRAFIA CON TEC.DE MAGNIFICACION',              'Magnificacion o Alta Resolucion',             'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '298806', '902917', 0, 'EEG DEL SUEÑO PROLONGADO',                         'E. E. G. PROLONGADO',                         'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '188885', '902108', 0, 'TN PLUS - SCREENING DEL 1º TRIMESTRE',             'Test predictivo en el primer trimestre',      'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '260508', '260208', 0, 'CENTELLOGRAMA OSEO 1 AREA',                        'CENTELLOGRAMA OSEO (1 AREA)',                 'MANUAL', TRUE, 'SEED_OMINT'),
    ('750', '260509', '260209', 0, 'AREAS SUBSIGUIENTES',                              'AREAS SUBSIGUIENTES',                         'MANUAL', TRUE, 'SEED_OMINT')
ON CONFLICT (codigo_cobertura, codigo_interno, codigo_institucion, idespe) DO NOTHING;
