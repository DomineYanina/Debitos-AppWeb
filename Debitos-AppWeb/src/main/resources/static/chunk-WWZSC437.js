import {
  AuthService
} from "./chunk-VYKFHHN7.js";
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  CommonModule,
  Component,
  Input,
  NgIf,
  Output,
  __spreadProps,
  __spreadValues,
  inject,
  input,
  output,
  setClassMetadata,
  signal,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵattribute,
  ɵɵclassProp,
  ɵɵdefineComponent,
  ɵɵelement,
  ɵɵelementContainerEnd,
  ɵɵelementContainerStart,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵgetCurrentView,
  ɵɵlistener,
  ɵɵnamespaceHTML,
  ɵɵnamespaceSVG,
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵresetView,
  ɵɵrestoreView,
  ɵɵtemplate,
  ɵɵtext
} from "./chunk-CJT2CWFS.js";

// src/app/core/components/help-drawer/help-drawer.component.ts
function HelpDrawerComponent_ng_container_431_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementContainerStart(0);
    \u0275\u0275elementStart(1, "div", 80)(2, "span", 81);
    \u0275\u0275text(3, "ADMINISTRADOR");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 82);
    \u0275\u0275text(5, "Preguntas y operaciones exclusivas de supervisi\xF3n");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "section", 83)(7, "button", 84);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_7_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleGroup("adminSimulacion"));
    });
    \u0275\u0275elementStart(8, "span", 8);
    \u0275\u0275text(9, "Simulaci\xF3n de Roles y Permisos");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "span", 9);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(11, "svg", 10);
    \u0275\u0275element(12, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(13, "div", 85)(14, "div", 13)(15, "article", 14)(16, "button", 86);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_16_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q1"));
    });
    \u0275\u0275elementStart(17, "span", 16);
    \u0275\u0275text(18, '\xBFC\xF3mo funciona el selector "Ver como" en la barra de navegaci\xF3n?');
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(20, "svg", 18);
    \u0275\u0275element(21, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(22, "div", 87)(23, "div", 20)(24, "p");
    \u0275\u0275text(25, "El selector ");
    \u0275\u0275elementStart(26, "strong");
    \u0275\u0275text(27, '"Ver como"');
    \u0275\u0275elementEnd();
    \u0275\u0275text(28, " te permite experimentar la interfaz exactamente como la ve otro perfil (por ejemplo, ");
    \u0275\u0275elementStart(29, "em");
    \u0275\u0275text(30, "Operador");
    \u0275\u0275elementEnd();
    \u0275\u0275text(31, " o ");
    \u0275\u0275elementStart(32, "em");
    \u0275\u0275text(33, "Directorio");
    \u0275\u0275elementEnd();
    \u0275\u0275text(34, "), ocultando o mostrando botones y secciones seg\xFAn los permisos asignados a ese rol. Pod\xE9s volver a tu vista completa en cualquier momento seleccionando la opci\xF3n ");
    \u0275\u0275elementStart(35, "strong");
    \u0275\u0275text(36, '"Administrador (Actual)"');
    \u0275\u0275elementEnd();
    \u0275\u0275text(37, ".");
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(38, "article", 14)(39, "button", 88);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_39_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q2"));
    });
    \u0275\u0275elementStart(40, "span", 16);
    \u0275\u0275text(41, "\xBFAl simular otro rol se modifican mis permisos en el servidor o se altera la base de datos?");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(42, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(43, "svg", 18);
    \u0275\u0275element(44, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(45, "div", 89)(46, "div", 20)(47, "p");
    \u0275\u0275text(48, "No. La simulaci\xF3n de rol es puramente visual en el navegador del administrador. Tu token de seguridad real de Administrador se mantiene intacto y no afecta la seguridad del sistema ni altera las sesiones de otros usuarios conectados.");
    \u0275\u0275elementEnd()()()()()()();
    \u0275\u0275elementStart(49, "section", 83)(50, "button", 90);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_50_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleGroup("adminNotificaciones"));
    });
    \u0275\u0275elementStart(51, "span", 8);
    \u0275\u0275text(52, "Centro de Notificaciones y Comprobantes Ausentes");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(53, "span", 9);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(54, "svg", 10);
    \u0275\u0275element(55, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(56, "div", 91)(57, "div", 13)(58, "article", 14)(59, "button", 92);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_59_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q3"));
    });
    \u0275\u0275elementStart(60, "span", 16);
    \u0275\u0275text(61, "\xBFQu\xE9 tipo de notificaciones recibe el Administrador en la campana?");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(62, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(63, "svg", 18);
    \u0275\u0275element(64, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(65, "div", 93)(66, "div", 20)(67, "p");
    \u0275\u0275text(68, "La campana de notificaciones alerta sobre eventos del circuito que requieren atenci\xF3n de supervisi\xF3n:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(69, "ul")(70, "li")(71, "strong");
    \u0275\u0275text(72, "AUSENTE / DOC_NO_ENCONTRADO:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(73, " Notificaciones enviadas por operadores cuando buscan una factura, nota o recibo que no existe en el sistema.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(74, "li")(75, "strong");
    \u0275\u0275text(76, "NC / ND:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(77, " Avisos autom\xE1ticos de generaci\xF3n o ingreso de nuevos comprobantes de ajuste.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(78, "p");
    \u0275\u0275text(79, "Pod\xE9s marcarlas como vistas individualmente o presionar ");
    \u0275\u0275elementStart(80, "strong");
    \u0275\u0275text(81, '"\u2713 Ver todas"');
    \u0275\u0275elementEnd();
    \u0275\u0275text(82, " para vaciar los avisos pendientes.");
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(83, "article", 14)(84, "button", 94);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_84_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q4"));
    });
    \u0275\u0275elementStart(85, "span", 16);
    \u0275\u0275text(86, '\xBFC\xF3mo debo gestionar una alerta de "Documento No Encontrado"?');
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(87, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(88, "svg", 18);
    \u0275\u0275element(89, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(90, "div", 95)(91, "div", 20)(92, "p");
    \u0275\u0275text(93, "Al hacer clic en una notificaci\xF3n con la etiqueta roja ");
    \u0275\u0275elementStart(94, "strong");
    \u0275\u0275text(95, "AUSENTE");
    \u0275\u0275elementEnd();
    \u0275\u0275text(96, ", se abrir\xE1 la ventana de ");
    \u0275\u0275elementStart(97, "strong");
    \u0275\u0275text(98, "Reporte de Documento Ausente");
    \u0275\u0275elementEnd();
    \u0275\u0275text(99, ", detallando el comprobante solicitado, la fecha y el operador que lo report\xF3. Desde all\xED pod\xE9s presionar ");
    \u0275\u0275elementStart(100, "strong");
    \u0275\u0275text(101, '"\u{1F4CB} Copiar datos"');
    \u0275\u0275elementEnd();
    \u0275\u0275text(102, " para trasladar la informaci\xF3n al equipo de sistemas o al proceso de carga de comprobantes en la base de datos.");
    \u0275\u0275elementEnd()()()()()()();
    \u0275\u0275elementStart(103, "section", 83)(104, "button", 96);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_104_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleGroup("adminConciliacion"));
    });
    \u0275\u0275elementStart(105, "span", 8);
    \u0275\u0275text(106, "Control y Conciliaci\xF3n de Tr\xE1mites");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(107, "span", 9);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(108, "svg", 10);
    \u0275\u0275element(109, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(110, "div", 97)(111, "div", 13)(112, "article", 14)(113, "button", 98);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_113_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q5"));
    });
    \u0275\u0275elementStart(114, "span", 16);
    \u0275\u0275text(115, '\xBFQu\xE9 impacto tiene la acci\xF3n "Finalizar Tr\xE1mite" sobre un documento?');
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(116, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(117, "svg", 18);
    \u0275\u0275element(118, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(119, "div", 99)(120, "div", 20)(121, "p");
    \u0275\u0275text(122, "El bot\xF3n ");
    \u0275\u0275elementStart(123, "strong");
    \u0275\u0275text(124, '"Finalizar Tr\xE1mite"');
    \u0275\u0275elementEnd();
    \u0275\u0275text(125, " (disponible exclusivamente para Administradores en la cabecera de auditor\xEDa) marca el grupo del documento como conciliado (Estado 2). Al finalizarlo:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(126, "ul")(127, "li");
    \u0275\u0275text(128, "Las prestaciones de la grilla pasan autom\xE1ticamente a ");
    \u0275\u0275elementStart(129, "strong");
    \u0275\u0275text(130, "solo lectura");
    \u0275\u0275elementEnd();
    \u0275\u0275text(131, " para todos los usuarios.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(132, "li");
    \u0275\u0275text(133, "En el Historial de Comprobantes, el documento ra\xEDz mostrar\xE1 la insignia verde ");
    \u0275\u0275elementStart(134, "strong");
    \u0275\u0275text(135, '"Finalizado"');
    \u0275\u0275elementEnd();
    \u0275\u0275text(136, ".");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(137, "li");
    \u0275\u0275text(138, "Se bloquea cualquier edici\xF3n masiva o individual accidental sobre los d\xE9bitos y refacturaciones. ");
    \u0275\u0275elementEnd()()()()();
    \u0275\u0275elementStart(139, "article", 14)(140, "button", 100);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_140_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q6"));
    });
    \u0275\u0275elementStart(141, "span", 16);
    \u0275\u0275text(142, "\xBFC\xF3mo puedo reabrir un tr\xE1mite finalizado si se requiere una correcci\xF3n posterior?");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(143, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(144, "svg", 18);
    \u0275\u0275element(145, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(146, "div", 101)(147, "div", 20)(148, "p");
    \u0275\u0275text(149, "Al buscar nuevamente un documento finalizado, el bot\xF3n de acci\xF3n cambiar\xE1 autom\xE1ticamente a ");
    \u0275\u0275elementStart(150, "strong");
    \u0275\u0275text(151, '"Reabrir Tr\xE1mite"');
    \u0275\u0275elementEnd();
    \u0275\u0275text(152, ". Al hacer clic sobre \xE9l, el estado volver\xE1 a ");
    \u0275\u0275elementStart(153, "em");
    \u0275\u0275text(154, "Pendiente de conciliaci\xF3n");
    \u0275\u0275elementEnd();
    \u0275\u0275text(155, " (Estado 1), restituyendo los permisos de edici\xF3n sobre la grilla para que los operadores puedan aplicar los ajustes necesarios.");
    \u0275\u0275elementEnd()()()()()()();
    \u0275\u0275elementStart(156, "section", 83)(157, "button", 102);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_157_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleGroup("adminTablero"));
    });
    \u0275\u0275elementStart(158, "span", 8);
    \u0275\u0275text(159, "Tablero de Control y M\xE9tricas Ejecutivas");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(160, "span", 9);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(161, "svg", 10);
    \u0275\u0275element(162, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(163, "div", 103)(164, "div", 13)(165, "article", 14)(166, "button", 104);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_166_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q7"));
    });
    \u0275\u0275elementStart(167, "span", 16);
    \u0275\u0275text(168, "\xBFQu\xE9 informaci\xF3n estrat\xE9gica proporciona el Tablero de Control (/directorio)?");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(169, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(170, "svg", 18);
    \u0275\u0275element(171, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(172, "div", 105)(173, "div", 20)(174, "p");
    \u0275\u0275text(175, "El Tablero de Control consolida los indicadores clave de rendimiento (KPIs) del circuito de facturaci\xF3n y d\xE9bitos:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(176, "ul")(177, "li")(178, "strong");
    \u0275\u0275text(179, "Tasa de Recupero Global:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(180, " Porcentaje y monto efectivamente recuperado mediante refacturaciones.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(181, "li")(182, "strong");
    \u0275\u0275text(183, "Volumen Debitado vs. Refacturado:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(184, " Comparativas temporales de importes.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(185, "li")(186, "strong");
    \u0275\u0275text(187, "Ranking de Motivos de D\xE9bito:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(188, " Identificaci\xF3n de las principales causas de p\xE9rdida (m\xE9dicas, administrativas o contractuales).");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(189, "li")(190, "strong");
    \u0275\u0275text(191, "Desempe\xF1o de Analistas:");
    \u0275\u0275elementEnd();
    \u0275\u0275text(192, " M\xE9tricas operativas por operador y tiempos medios de procesamiento.");
    \u0275\u0275elementEnd()()()()();
    \u0275\u0275elementStart(193, "article", 14)(194, "button", 106);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_194_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q8"));
    });
    \u0275\u0275elementStart(195, "span", 16);
    \u0275\u0275text(196, "\xBFC\xF3mo exportar o filtrar los datos en el Tablero de Control?");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(197, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(198, "svg", 18);
    \u0275\u0275element(199, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(200, "div", 107)(201, "div", 20)(202, "p");
    \u0275\u0275text(203, "Pod\xE9s segmentar las m\xE9tricas ejecutivas utilizando la barra superior de filtros por ");
    \u0275\u0275elementStart(204, "strong");
    \u0275\u0275text(205, "Rango de Fechas");
    \u0275\u0275elementEnd();
    \u0275\u0275text(206, ", ");
    \u0275\u0275elementStart(207, "strong");
    \u0275\u0275text(208, "Instituci\xF3n/Financiador");
    \u0275\u0275elementEnd();
    \u0275\u0275text(209, ", ");
    \u0275\u0275elementStart(210, "strong");
    \u0275\u0275text(211, "Profesional M\xE9dico");
    \u0275\u0275elementEnd();
    \u0275\u0275text(212, " o ");
    \u0275\u0275elementStart(213, "strong");
    \u0275\u0275text(214, "Analista");
    \u0275\u0275elementEnd();
    \u0275\u0275text(215, ". Adem\xE1s, cada gr\xE1fico y tabla de desglose permite profundizar haciendo clic en un motivo espec\xEDfico para ver el detalle de prestaciones afectadas.");
    \u0275\u0275elementEnd()()()()()()();
    \u0275\u0275elementStart(216, "section", 83)(217, "button", 108);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_217_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleGroup("adminTelemetria"));
    });
    \u0275\u0275elementStart(218, "span", 8);
    \u0275\u0275text(219, "Monitoreo Operativo y Telemetr\xEDa");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(220, "span", 9);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(221, "svg", 10);
    \u0275\u0275element(222, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(223, "div", 109)(224, "div", 13)(225, "article", 14)(226, "button", 110);
    \u0275\u0275listener("click", function HelpDrawerComponent_ng_container_431_Template_button_click_226_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleQuestion("admin-q9"));
    });
    \u0275\u0275elementStart(227, "span", 16);
    \u0275\u0275text(228, "\xBFC\xF3mo monitorea el sistema la actividad y posibles p\xE9rdidas de datos de los operadores?");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(229, "span", 17);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(230, "svg", 18);
    \u0275\u0275element(231, "polyline", 11);
    \u0275\u0275elementEnd()()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(232, "div", 111)(233, "div", 20)(234, "p");
    \u0275\u0275text(235, "El sistema cuenta con un motor de telemetr\xEDa autom\xE1tica y tolerancia a fallos (");
    \u0275\u0275elementStart(236, "em");
    \u0275\u0275text(237, "Store and Forward");
    \u0275\u0275elementEnd();
    \u0275\u0275text(238, "):");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(239, "ul")(240, "li");
    \u0275\u0275text(241, "Registra eventos cada vez que un operador intenta cerrar la pesta\xF1a con registros modificados sin guardar (");
    \u0275\u0275elementStart(242, "code");
    \u0275\u0275text(243, "INTENTO_CERRAR_PESTANA_SIN_GUARDAR");
    \u0275\u0275elementEnd();
    \u0275\u0275text(244, ").");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(245, "li");
    \u0275\u0275text(246, "Realiza un autoguardado silencioso cada 10 segundos sobre los cambios pendientes.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(247, "li");
    \u0275\u0275text(248, "Si el servidor se desconecta moment\xE1neamente, almacena los eventos localmente y los sincroniza en lote apenas se restablece la comunicaci\xF3n.");
    \u0275\u0275elementEnd()()()()()()()();
    \u0275\u0275elementContainerEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275attribute("aria-expanded", ctx_r1.isGroupOpen("adminSimulacion"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isGroupOpen("adminSimulacion"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isGroupOpen("adminSimulacion"));
    \u0275\u0275advance(2);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q1"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q1"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q1"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q1"));
    \u0275\u0275advance(16);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q2"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q2"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q2"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q2"));
    \u0275\u0275advance(5);
    \u0275\u0275attribute("aria-expanded", ctx_r1.isGroupOpen("adminNotificaciones"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isGroupOpen("adminNotificaciones"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isGroupOpen("adminNotificaciones"));
    \u0275\u0275advance(2);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q3"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q3"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q3"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q3"));
    \u0275\u0275advance(18);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q4"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q4"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q4"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q4"));
    \u0275\u0275advance(14);
    \u0275\u0275attribute("aria-expanded", ctx_r1.isGroupOpen("adminConciliacion"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isGroupOpen("adminConciliacion"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isGroupOpen("adminConciliacion"));
    \u0275\u0275advance(2);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q5"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q5"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q5"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q5"));
    \u0275\u0275advance(20);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q6"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q6"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q6"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q6"));
    \u0275\u0275advance(11);
    \u0275\u0275attribute("aria-expanded", ctx_r1.isGroupOpen("adminTablero"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isGroupOpen("adminTablero"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isGroupOpen("adminTablero"));
    \u0275\u0275advance(2);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q7"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q7"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q7"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q7"));
    \u0275\u0275advance(21);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q8"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q8"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q8"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q8"));
    \u0275\u0275advance(17);
    \u0275\u0275attribute("aria-expanded", ctx_r1.isGroupOpen("adminTelemetria"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isGroupOpen("adminTelemetria"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isGroupOpen("adminTelemetria"));
    \u0275\u0275advance(2);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q9"));
    \u0275\u0275advance();
    \u0275\u0275attribute("aria-expanded", ctx_r1.isQuestionOpen("admin-q9"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("rotated", ctx_r1.isQuestionOpen("admin-q9"));
    \u0275\u0275advance(3);
    \u0275\u0275classProp("open", ctx_r1.isQuestionOpen("admin-q9"));
  }
}
var HelpDrawerComponent = class _HelpDrawerComponent {
  authService = inject(AuthService);
  cdr = inject(ChangeDetectorRef);
  /**
   * Estado visual del panel lateral (abierto/cerrado).
   * Angular 21 Signal input con valor por defecto false.
   */
  isOpen = input(false, ...ngDevMode ? [{ debugName: "isOpen" }] : (
    /* istanbul ignore next */
    []
  ));
  /**
   * Evento emitido cuando el usuario solicita cerrar el panel.
   */
  closeDrawer = output();
  /**
   * Evento opcional para reiniciar el tour guiado interactivo.
   */
  startTourRequested = output();
  /**
   * Indica si el usuario actual cuenta con rol activo de ADMIN (y no está simulando otro perfil).
   */
  esAdmin() {
    return this.authService.hasRole("ADMIN");
  }
  /**
   * Estado desplegable de cada grupo de preguntas frecuentes (por defecto todos colapsados/ocultos).
   */
  openGroups = signal({
    busqueda: false,
    edicion: false,
    motivos: false,
    grilla: false,
    calculos: false,
    documentos: false,
    historial: false,
    exportacion: false,
    adminSimulacion: false,
    adminNotificaciones: false,
    adminConciliacion: false,
    adminTablero: false,
    adminTelemetria: false
  }, ...ngDevMode ? [{ debugName: "openGroups" }] : (
    /* istanbul ignore next */
    []
  ));
  /**
   * Alterna la visibilidad de un grupo de preguntas (abierto / cerrado).
   */
  toggleGroup(groupId) {
    this.openGroups.update((state) => __spreadProps(__spreadValues({}, state), {
      [groupId]: !state[groupId]
    }));
  }
  /**
   * Indica si un grupo en específico está desplegado.
   */
  isGroupOpen(groupId) {
    return !!this.openGroups()[groupId];
  }
  /**
   * Estado desplegable de cada pregunta individual (por defecto todas colapsadas/ocultas).
   */
  openQuestions = signal({}, ...ngDevMode ? [{ debugName: "openQuestions" }] : (
    /* istanbul ignore next */
    []
  ));
  /**
   * Alterna la visibilidad de la respuesta a una pregunta individual.
   */
  toggleQuestion(questionId) {
    this.openQuestions.update((state) => __spreadProps(__spreadValues({}, state), {
      [questionId]: !state[questionId]
    }));
  }
  /**
   * Indica si la respuesta a una pregunta individual está desplegada.
   */
  isQuestionOpen(questionId) {
    return !!this.openQuestions()[questionId];
  }
  /**
   * Notifica al componente padre el cierre del panel.
   */
  onClose() {
    this.closeDrawer.emit();
  }
  /**
   * Manejador del botón inferior para volver a ver el recorrido guiado.
   */
  onRestartTour() {
    this.startTourRequested.emit();
  }
  static \u0275fac = function HelpDrawerComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HelpDrawerComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _HelpDrawerComponent, selectors: [["app-help-drawer"]], inputs: { isOpen: [1, "isOpen"] }, outputs: { closeDrawer: "closeDrawer", startTourRequested: "startTourRequested" }, decls: 435, vars: 199, consts: [[1, "drawer-backdrop", 3, "click"], [1, "drawer-container"], [1, "drawer-header"], [1, "drawer-header-title"], ["type", "button", "aria-label", "Cerrar panel de ayuda", 1, "btn-close", 3, "click"], [1, "drawer-body"], [1, "faq-group"], ["type", "button", "aria-controls", "faq-group-busqueda", 1, "faq-group-header", 3, "click"], [1, "faq-group-title"], [1, "faq-chevron"], ["width", "16", "height", "16", "viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2.5", "stroke-linecap", "round", "stroke-linejoin", "round"], ["points", "6 9 12 15 18 9"], ["id", "faq-group-busqueda", 1, "faq-group-content"], [1, "faq-group-inner"], [1, "faq-item"], ["type", "button", "aria-controls", "faq-ans-busqueda-q1", 1, "faq-question-button", 3, "click"], [1, "faq-question-text"], [1, "faq-question-chevron"], ["width", "14", "height", "14", "viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2.5", "stroke-linecap", "round", "stroke-linejoin", "round"], ["id", "faq-ans-busqueda-q1", 1, "faq-answer-wrapper"], [1, "faq-answer-inner"], ["type", "button", "aria-controls", "faq-ans-busqueda-q2", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-busqueda-q2", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-busqueda-q3", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-busqueda-q3", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-busqueda-q4", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-busqueda-q4", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-edicion", 1, "faq-group-header", 3, "click"], ["id", "faq-group-edicion", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-edicion-q1", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-edicion-q1", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-edicion-q2", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-edicion-q2", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-edicion-q3", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-edicion-q3", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-edicion-q4", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-edicion-q4", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-motivos", 1, "faq-group-header", 3, "click"], ["id", "faq-group-motivos", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-motivos-q1", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-motivos-q1", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-motivos-q2", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-motivos-q2", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-grilla", 1, "faq-group-header", 3, "click"], ["id", "faq-group-grilla", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-grilla-q1", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-grilla-q1", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-grilla-q2", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-grilla-q2", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-grilla-q3", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-grilla-q3", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-calculos", 1, "faq-group-header", 3, "click"], ["id", "faq-group-calculos", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-calculos-q1", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-calculos-q1", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-calculos-q2", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-calculos-q2", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-documentos", 1, "faq-group-header", 3, "click"], ["id", "faq-group-documentos", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-documentos-q1", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-documentos-q1", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-documentos-q2", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-documentos-q2", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-documentos-q3", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-documentos-q3", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-documentos-q4", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-documentos-q4", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-historial", 1, "faq-group-header", 3, "click"], ["id", "faq-group-historial", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-historial-q1", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-historial-q1", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-exportacion", 1, "faq-group-header", 3, "click"], ["id", "faq-group-exportacion", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-exportacion-q1", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-exportacion-q1", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-exportacion-q2", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-exportacion-q2", 1, "faq-answer-wrapper"], [4, "ngIf"], [1, "drawer-footer"], ["type", "button", 1, "btn-restart-tour", 3, "click"], [1, "admin-faq-divider"], [1, "admin-badge-tag"], [1, "admin-section-subtitle"], [1, "faq-group", "faq-group-admin"], ["type", "button", "aria-controls", "faq-group-admin-simulacion", 1, "faq-group-header", 3, "click"], ["id", "faq-group-admin-simulacion", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-admin-q1", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q1", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-admin-q2", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q2", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-admin-notificaciones", 1, "faq-group-header", 3, "click"], ["id", "faq-group-admin-notificaciones", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-admin-q3", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q3", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-admin-q4", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q4", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-admin-conciliacion", 1, "faq-group-header", 3, "click"], ["id", "faq-group-admin-conciliacion", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-admin-q5", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q5", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-admin-q6", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q6", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-admin-tablero", 1, "faq-group-header", 3, "click"], ["id", "faq-group-admin-tablero", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-admin-q7", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q7", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-ans-admin-q8", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q8", 1, "faq-answer-wrapper"], ["type", "button", "aria-controls", "faq-group-admin-telemetria", 1, "faq-group-header", 3, "click"], ["id", "faq-group-admin-telemetria", 1, "faq-group-content"], ["type", "button", "aria-controls", "faq-ans-admin-q9", 1, "faq-question-button", 3, "click"], ["id", "faq-ans-admin-q9", 1, "faq-answer-wrapper"]], template: function HelpDrawerComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "div", 0);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_div_click_0_listener() {
        return ctx.onClose();
      });
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(1, "div", 1)(2, "header", 2)(3, "div", 3)(4, "h2");
      \u0275\u0275text(5, "Preguntas Frecuentes");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(6, "button", 4);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_6_listener() {
        return ctx.onClose();
      });
      \u0275\u0275text(7, "\xD7");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(8, "main", 5)(9, "section", 6)(10, "button", 7);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_10_listener() {
        return ctx.toggleGroup("busqueda");
      });
      \u0275\u0275elementStart(11, "span", 8);
      \u0275\u0275text(12, "B\xFAsqueda y Filtros");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(13, "span", 9);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(14, "svg", 10);
      \u0275\u0275element(15, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(16, "div", 12)(17, "div", 13)(18, "article", 14)(19, "button", 15);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_19_listener() {
        return ctx.toggleQuestion("busqueda-q1");
      });
      \u0275\u0275elementStart(20, "span", 16);
      \u0275\u0275text(21, "\xBFC\xF3mo busco un documento espec\xEDfico?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(22, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(23, "svg", 18);
      \u0275\u0275element(24, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(25, "div", 19)(26, "div", 20)(27, "p");
      \u0275\u0275text(28, "Seleccion\xE1 el Tipo de documento (ej. Factura o Nota de D\xE9bito) en el panel superior, complet\xE1 los campos de Letra, Punto de Venta y N\xFAmero, y presion\xE1 el bot\xF3n azul ");
      \u0275\u0275elementStart(29, "strong");
      \u0275\u0275text(30, "Buscar");
      \u0275\u0275elementEnd();
      \u0275\u0275text(31, ".");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(32, "article", 14)(33, "button", 21);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_33_listener() {
        return ctx.toggleQuestion("busqueda-q2");
      });
      \u0275\u0275elementStart(34, "span", 16);
      \u0275\u0275text(35, "\xBFC\xF3mo borro los filtros aplicados?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(36, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(37, "svg", 18);
      \u0275\u0275element(38, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(39, "div", 22)(40, "div", 20)(41, "p");
      \u0275\u0275text(42, "Para restablecer los men\xFAs desplegables a su estado original sin perder la b\xFAsqueda, presion\xE1 el bot\xF3n ");
      \u0275\u0275elementStart(43, "strong");
      \u0275\u0275text(44, "Limpiar Filtros");
      \u0275\u0275elementEnd();
      \u0275\u0275text(45, ".");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(46, "article", 14)(47, "button", 23);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_47_listener() {
        return ctx.toggleQuestion("busqueda-q3");
      });
      \u0275\u0275elementStart(48, "span", 16);
      \u0275\u0275text(49, "\xBFQu\xE9 debo hacer si busco un comprobante y el sistema indica que no existe?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(50, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(51, "svg", 18);
      \u0275\u0275element(52, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(53, "div", 24)(54, "div", 20)(55, "p");
      \u0275\u0275text(56, "Si al buscar un comprobante el sistema muestra que no fue encontrado, aparecer\xE1 en pantalla el bot\xF3n ");
      \u0275\u0275elementStart(57, "strong");
      \u0275\u0275text(58, "Notificar a Administradores");
      \u0275\u0275elementEnd();
      \u0275\u0275text(59, ". Al presionarlo, se enviar\xE1 una alerta autom\xE1tica al panel de los supervisores y administradores informando los datos exactos del comprobante (tipo, letra, punto de venta y n\xFAmero) para que gestionen su carga en la base de datos.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(60, "article", 14)(61, "button", 25);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_61_listener() {
        return ctx.toggleQuestion("busqueda-q4");
      });
      \u0275\u0275elementStart(62, "span", 16);
      \u0275\u0275text(63, "\xBFPor qu\xE9 al buscar un Recibo (RC) no aparecen prestaciones en la grilla?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(64, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(65, "svg", 18);
      \u0275\u0275element(66, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(67, "div", 26)(68, "div", 20)(69, "p");
      \u0275\u0275text(70, "Los Recibos (RC) representan \xF3rdenes de cobranza y no contienen detalle de prestaciones m\xE9dicas directas. Al consultar un RC, la pantalla te indicar\xE1 que el comprobante fue cargado y habilitar\xE1 el bot\xF3n ");
      \u0275\u0275elementStart(71, "strong");
      \u0275\u0275text(72, "Ver historial de comprobantes asociados");
      \u0275\u0275elementEnd();
      \u0275\u0275text(73, ", desde donde podr\xE1s explorar las facturas y notas vinculadas a esa cobranza y acceder a sus prestaciones correspondientes. ");
      \u0275\u0275elementEnd()()()()()()();
      \u0275\u0275elementStart(74, "section", 6)(75, "button", 27);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_75_listener() {
        return ctx.toggleGroup("edicion");
      });
      \u0275\u0275elementStart(76, "span", 8);
      \u0275\u0275text(77, "Edici\xF3n y Aplicaci\xF3n Masiva");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(78, "span", 9);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(79, "svg", 10);
      \u0275\u0275element(80, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(81, "div", 28)(82, "div", 13)(83, "article", 14)(84, "button", 29);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_84_listener() {
        return ctx.toggleQuestion("edicion-q1");
      });
      \u0275\u0275elementStart(85, "span", 16);
      \u0275\u0275text(86, "\xBFC\xF3mo aplico cambios a m\xFAltiples registros al mismo tiempo?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(87, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(88, "svg", 18);
      \u0275\u0275element(89, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(90, "div", 30)(91, "div", 20)(92, "p");
      \u0275\u0275text(93, "Seleccion\xE1 las prestaciones deseadas utilizando las casillas de verificaci\xF3n de la primera columna de la grilla. Luego, utiliz\xE1 la barra de acciones masivas sobre la tabla para definir el estado (D\xE9bito Aceptado, Motivo, Importe o Comentario) y presion\xE1 el bot\xF3n azul ");
      \u0275\u0275elementStart(94, "strong");
      \u0275\u0275text(95, "Aplicar masivo");
      \u0275\u0275elementEnd();
      \u0275\u0275text(96, ". ");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(97, "article", 14)(98, "button", 31);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_98_listener() {
        return ctx.toggleQuestion("edicion-q2");
      });
      \u0275\u0275elementStart(99, "span", 16);
      \u0275\u0275text(100, "\xBFQu\xE9 sucede si modifico datos y no los guardo de inmediato?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(101, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(102, "svg", 18);
      \u0275\u0275element(103, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(104, "div", 32)(105, "div", 20)(106, "p");
      \u0275\u0275text(107, "Los registros modificados se destacan visualmente en la grilla y el sistema activa una protecci\xF3n. Si intent\xE1s cerrar la pesta\xF1a del navegador o salir de la p\xE1gina antes de guardar, se mostrar\xE1 un cartel de advertencia para evitar la p\xE9rdida accidental de datos.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(108, "article", 14)(109, "button", 33);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_109_listener() {
        return ctx.toggleQuestion("edicion-q3");
      });
      \u0275\u0275elementStart(110, "span", 16);
      \u0275\u0275text(111, '\xBFQu\xE9 diferencia hay entre marcar D\xE9bito Aceptado en "SI" o en "NO"?');
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(112, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(113, "svg", 18);
      \u0275\u0275element(114, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(115, "div", 34)(116, "div", 20)(117, "p");
      \u0275\u0275text(118, "Define si el d\xE9bito aplicado por la obra social o financiador es aceptado o si ser\xE1 defendido:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(119, "ul")(120, "li")(121, "strong");
      \u0275\u0275text(122, "D\xE9bito Aceptado = SI:");
      \u0275\u0275elementEnd();
      \u0275\u0275text(123, ' Significa que el d\xE9bito es correcto y queda en firme (asumido por la instituci\xF3n/profesional). Al marcar "SI", el sistema inhabilita y limpia autom\xE1ticamente los campos de Refacturaci\xF3n, ya que la prestaci\xF3n no se volver\xE1 a cobrar.');
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(124, "li")(125, "strong");
      \u0275\u0275text(126, "D\xE9bito Aceptado = NO:");
      \u0275\u0275elementEnd();
      \u0275\u0275text(127, " Significa que el d\xE9bito es rechazado por auditor\xEDa y se defender\xE1 ante la entidad. El sistema habilitar\xE1 la carga de Motivo e Importe de Refacturaci\xF3n y sumar\xE1 el valor a la tarjeta de ");
      \u0275\u0275elementStart(128, "strong");
      \u0275\u0275text(129, "Total a Refacturar");
      \u0275\u0275elementEnd();
      \u0275\u0275text(130, ".");
      \u0275\u0275elementEnd()()()()();
      \u0275\u0275elementStart(131, "article", 14)(132, "button", 35);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_132_listener() {
        return ctx.toggleQuestion("edicion-q4");
      });
      \u0275\u0275elementStart(133, "span", 16);
      \u0275\u0275text(134, "\xBFPor qu\xE9 aparece un cartel de confirmaci\xF3n al cambiar un motivo o importe?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(135, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(136, "svg", 18);
      \u0275\u0275element(137, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(138, "div", 36)(139, "div", 20)(140, "p");
      \u0275\u0275text(141, "Si una prestaci\xF3n ya ten\xEDa un importe debitado o un motivo asignado y seleccion\xE1s uno nuevo, el sistema te consultar\xE1 si dese\xE1s ");
      \u0275\u0275elementStart(142, "strong");
      \u0275\u0275text(143, "reemplazar");
      \u0275\u0275elementEnd();
      \u0275\u0275text(144, " el valor anterior por el nuevo c\xE1lculo autom\xE1tico o ");
      \u0275\u0275elementStart(145, "strong");
      \u0275\u0275text(146, "mantener");
      \u0275\u0275elementEnd();
      \u0275\u0275text(147, " el importe que ya hab\xEDas cargado manualmente. Esto previene p\xE9rdidas accidentales de datos cargados previamente.");
      \u0275\u0275elementEnd()()()()()()();
      \u0275\u0275elementStart(148, "section", 6)(149, "button", 37);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_149_listener() {
        return ctx.toggleGroup("motivos");
      });
      \u0275\u0275elementStart(150, "span", 8);
      \u0275\u0275text(151, "Clasificaci\xF3n de Motivos y Criterios");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(152, "span", 9);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(153, "svg", 10);
      \u0275\u0275element(154, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(155, "div", 38)(156, "div", 13)(157, "article", 14)(158, "button", 39);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_158_listener() {
        return ctx.toggleQuestion("motivos-q1");
      });
      \u0275\u0275elementStart(159, "span", 16);
      \u0275\u0275text(160, "\xBFC\xF3mo est\xE1n organizados los motivos de d\xE9bito y refacturaci\xF3n?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(161, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(162, "svg", 18);
      \u0275\u0275element(163, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(164, "div", 40)(165, "div", 20)(166, "p");
      \u0275\u0275text(167, "Los motivos se agrupan en 6 categor\xEDas normalizadas (Administrativos, M\xE9dicos/Auditor\xEDa, Contractuales/Nomenclador, Operativos/Documentales, Ajustes Comerciales, y Otros). Esto te permite encontrar r\xE1pidamente la justificaci\xF3n exacta seleccionando la categor\xEDa correspondiente.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(168, "article", 14)(169, "button", 41);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_169_listener() {
        return ctx.toggleQuestion("motivos-q2");
      });
      \u0275\u0275elementStart(170, "span", 16);
      \u0275\u0275text(171, "\xBFC\xF3mo puedo quitar un motivo que asign\xE9 por error a una prestaci\xF3n?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(172, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(173, "svg", 18);
      \u0275\u0275element(174, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(175, "div", 42)(176, "div", 20)(177, "p");
      \u0275\u0275text(178, "Pod\xE9s seleccionar la opci\xF3n ");
      \u0275\u0275elementStart(179, "strong");
      \u0275\u0275text(180, "Borrar");
      \u0275\u0275elementEnd();
      \u0275\u0275text(181, " en el desplegable de motivos (tanto en edici\xF3n individual como masiva). Al hacerlo, el campo volver\xE1 a quedar vac\xEDo.");
      \u0275\u0275elementEnd()()()()()()();
      \u0275\u0275elementStart(182, "section", 6)(183, "button", 43);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_183_listener() {
        return ctx.toggleGroup("grilla");
      });
      \u0275\u0275elementStart(184, "span", 8);
      \u0275\u0275text(185, "Interacci\xF3n con la Grilla");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(186, "span", 9);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(187, "svg", 10);
      \u0275\u0275element(188, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(189, "div", 44)(190, "div", 13)(191, "article", 14)(192, "button", 45);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_192_listener() {
        return ctx.toggleQuestion("grilla-q1");
      });
      \u0275\u0275elementStart(193, "span", 16);
      \u0275\u0275text(194, "\xBFC\xF3mo selecciono los registros a procesar?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(195, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(196, "svg", 18);
      \u0275\u0275element(197, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(198, "div", 46)(199, "div", 20)(200, "p");
      \u0275\u0275text(201, "Utiliz\xE1 las casillas de verificaci\xF3n de la primera columna. Para seleccionar todo, us\xE1 la casilla vac\xEDa del encabezado superior izquierdo.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(202, "article", 14)(203, "button", 47);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_203_listener() {
        return ctx.toggleQuestion("grilla-q2");
      });
      \u0275\u0275elementStart(204, "span", 16);
      \u0275\u0275text(205, "\xBFQu\xE9 indican los totales inferiores?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(206, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(207, "svg", 18);
      \u0275\u0275element(208, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(209, "div", 48)(210, "div", 20)(211, "p");
      \u0275\u0275text(212, "Resumen los valores de los registros visualizados actualmente (Cantidad, Total Neto, Coseguro), reflejando inmediatamente los filtros aplicados.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(213, "article", 14)(214, "button", 49);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_214_listener() {
        return ctx.toggleQuestion("grilla-q3");
      });
      \u0275\u0275elementStart(215, "span", 16);
      \u0275\u0275text(216, "\xBFPor qu\xE9 algunas celdas aparecen en color naranja y no me permiten escribir?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(217, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(218, "svg", 18);
      \u0275\u0275element(219, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(220, "div", 50)(221, "div", 20)(222, "p");
      \u0275\u0275text(223, "El color naranja indica que la celda est\xE1 bloqueada seg\xFAn las reglas de consistencia de la auditor\xEDa: ");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(224, "ul")(225, "li")(226, "strong");
      \u0275\u0275text(227, "Comentarios de D\xE9bito:");
      \u0275\u0275elementEnd();
      \u0275\u0275text(228, " Solo se habilitan si previamente seleccionaste un ");
      \u0275\u0275elementStart(229, "em");
      \u0275\u0275text(230, "Motivo de D\xE9bito");
      \u0275\u0275elementEnd();
      \u0275\u0275text(231, ".");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(232, "li")(233, "strong");
      \u0275\u0275text(234, "Motivo, Importe y Comentarios de Refactura:");
      \u0275\u0275elementEnd();
      \u0275\u0275text(235, " Solo se habilitan si la columna ");
      \u0275\u0275elementStart(236, "em");
      \u0275\u0275text(237, "D\xE9bito Aceptado");
      \u0275\u0275elementEnd();
      \u0275\u0275text(238, " est\xE1 definida en ");
      \u0275\u0275elementStart(239, "strong");
      \u0275\u0275text(240, "NO");
      \u0275\u0275elementEnd();
      \u0275\u0275text(241, '. Si est\xE1 vac\xEDa o en "SI", estas celdas permanecer\xE1n bloqueadas.');
      \u0275\u0275elementEnd()()()()()()()();
      \u0275\u0275elementStart(242, "section", 6)(243, "button", 51);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_243_listener() {
        return ctx.toggleGroup("calculos");
      });
      \u0275\u0275elementStart(244, "span", 8);
      \u0275\u0275text(245, "C\xE1lculos y Totales Autom\xE1ticos");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(246, "span", 9);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(247, "svg", 10);
      \u0275\u0275element(248, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(249, "div", 52)(250, "div", 13)(251, "article", 14)(252, "button", 53);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_252_listener() {
        return ctx.toggleQuestion("calculos-q1");
      });
      \u0275\u0275elementStart(253, "span", 16);
      \u0275\u0275text(254, '\xBFC\xF3mo se calcula el importe de "Total Refacturado"?');
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(255, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(256, "svg", 18);
      \u0275\u0275element(257, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(258, "div", 54)(259, "div", 20)(260, "p");
      \u0275\u0275text(261, "El indicador suma autom\xE1ticamente los importes de refacturaci\xF3n de aquellas prestaciones donde marcaste que el d\xE9bito NO fue aceptado (D\xE9bito Aceptado = NO).");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(262, "article", 14)(263, "button", 55);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_263_listener() {
        return ctx.toggleQuestion("calculos-q2");
      });
      \u0275\u0275elementStart(264, "span", 16);
      \u0275\u0275text(265, "\xBFLos totales inferiores cambian si aplico un filtro en la tabla?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(266, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(267, "svg", 18);
      \u0275\u0275element(268, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(269, "div", 56)(270, "div", 20)(271, "p");
      \u0275\u0275text(272, "S\xED. Todos los contadores del pie de p\xE1gina son din\xE1micos y resumen \xFAnicamente las prestaciones que ten\xE9s visibles en pantalla en ese momento, reflejando inmediatamente cualquier filtro o b\xFAsqueda aplicada.");
      \u0275\u0275elementEnd()()()()()()();
      \u0275\u0275elementStart(273, "section", 6)(274, "button", 57);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_274_listener() {
        return ctx.toggleGroup("documentos");
      });
      \u0275\u0275elementStart(275, "span", 8);
      \u0275\u0275text(276, "Gesti\xF3n de Documentos y Guardado");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(277, "span", 9);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(278, "svg", 10);
      \u0275\u0275element(279, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(280, "div", 58)(281, "div", 13)(282, "article", 14)(283, "button", 59);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_283_listener() {
        return ctx.toggleQuestion("documentos-q1");
      });
      \u0275\u0275elementStart(284, "span", 16);
      \u0275\u0275text(285, "\xBFPuedo retomar una auditor\xEDa guardada parcialmente?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(286, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(287, "svg", 18);
      \u0275\u0275element(288, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(289, "div", 60)(290, "div", 20)(291, "p");
      \u0275\u0275text(292, "S\xED. Al seleccionar ");
      \u0275\u0275elementStart(293, "strong");
      \u0275\u0275text(294, "Guardar parcialmente");
      \u0275\u0275elementEnd();
      \u0275\u0275text(295, ", tu progreso queda registrado en la base de datos sin emitir un comprobante definitivo. Pod\xE9s buscar el documento nuevamente en cualquier momento y continuar desde donde lo dejaste.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(296, "article", 14)(297, "button", 61);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_297_listener() {
        return ctx.toggleQuestion("documentos-q2");
      });
      \u0275\u0275elementStart(298, "span", 16);
      \u0275\u0275text(299, "\xBFQu\xE9 diferencia hay entre guardar parcialmente y generar un nuevo documento?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(300, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(301, "svg", 18);
      \u0275\u0275element(302, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(303, "div", 62)(304, "div", 20)(305, "p")(306, "strong");
      \u0275\u0275text(307, "Guardar parcialmente");
      \u0275\u0275elementEnd();
      \u0275\u0275text(308, " almacena tu avance en estado borrador para seguir edit\xE1ndolo m\xE1s tarde sin emitir ning\xFAn comprobante. En cambio, ");
      \u0275\u0275elementStart(309, "strong");
      \u0275\u0275text(310, "generar un nuevo documento");
      \u0275\u0275elementEnd();
      \u0275\u0275text(311, " (ya sea Nota de Cr\xE9dito o Nota de D\xE9bito) finaliza el proceso de auditor\xEDa y emite el comprobante oficial definitivo.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(312, "article", 14)(313, "button", 63);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_313_listener() {
        return ctx.toggleQuestion("documentos-q3");
      });
      \u0275\u0275elementStart(314, "span", 16);
      \u0275\u0275text(315, '\xBFCu\xE1ndo utilizar una Nota de Cr\xE9dito "Por Prestaciones" vs. "Por ajuste de IVA"?');
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(316, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(317, "svg", 18);
      \u0275\u0275element(318, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(319, "div", 64)(320, "div", 20)(321, "p");
      \u0275\u0275text(322, "La modalidad depende del origen del ajuste sobre la factura:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(323, "ul")(324, "li")(325, "strong");
      \u0275\u0275text(326, "Por Prestaciones:");
      \u0275\u0275elementEnd();
      \u0275\u0275text(327, " Se utiliza en la auditor\xEDa tradicional de d\xE9bitos m\xE9dicos para acreditar prestaciones no liquidadas o corregidas.");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(328, "li")(329, "strong");
      \u0275\u0275text(330, "Por ajuste de IVA:");
      \u0275\u0275elementEnd();
      \u0275\u0275text(331, " Se utiliza cuando la factura original tuvo una al\xEDcuota incorrecta o exenci\xF3n de IVA. Puede generarse ");
      \u0275\u0275elementStart(332, "em");
      \u0275\u0275text(333, "Con detalle");
      \u0275\u0275elementEnd();
      \u0275\u0275text(334, ' (seleccionando prestaciones con motivo "Iva mal facturado") o por ');
      \u0275\u0275elementStart(335, "em");
      \u0275\u0275text(336, "Concepto");
      \u0275\u0275elementEnd();
      \u0275\u0275text(337, " (ingresando el neto manualmente y la al\xEDcuota 0%, 10.5% o 21%). Permite adem\xE1s emitir en simult\xE1neo la Nota de D\xE9bito espejo desde el panel derecho.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(338, "p")(339, "em");
      \u0275\u0275text(340, "Nota: Solo se permite registrar una \xFAnica Nota de Cr\xE9dito por ajuste de IVA por factura.");
      \u0275\u0275elementEnd()()()()();
      \u0275\u0275elementStart(341, "article", 14)(342, "button", 65);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_342_listener() {
        return ctx.toggleQuestion("documentos-q4");
      });
      \u0275\u0275elementStart(343, "span", 16);
      \u0275\u0275text(344, "\xBFQu\xE9 hago si al emitir una NC o ND el comprobante no aparece en la lista desplegable?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(345, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(346, "svg", 18);
      \u0275\u0275element(347, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(348, "div", 66)(349, "div", 20)(350, "p");
      \u0275\u0275text(351, "En el men\xFA desplegable solo se listan comprobantes sugeridos que a\xFAn no han sido imputados. Si el comprobante que necesit\xE1s vincular no figura (o la lista indica que todos ya fueron asociados), hac\xE9 clic en el enlace ");
      \u0275\u0275elementStart(352, "strong");
      \u0275\u0275text(353, '"\xBFNo figura? Ingresar manualmente \u2192"');
      \u0275\u0275elementEnd();
      \u0275\u0275text(354, " para cargar los datos oficiales (Tipo, Letra, Punto de Venta, N\xFAmero y Fecha).");
      \u0275\u0275elementEnd()()()()()()();
      \u0275\u0275elementStart(355, "section", 6)(356, "button", 67);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_356_listener() {
        return ctx.toggleGroup("historial");
      });
      \u0275\u0275elementStart(357, "span", 8);
      \u0275\u0275text(358, "Historial y Trazabilidad");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(359, "span", 9);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(360, "svg", 10);
      \u0275\u0275element(361, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(362, "div", 68)(363, "div", 13)(364, "article", 14)(365, "button", 69);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_365_listener() {
        return ctx.toggleQuestion("historial-q1");
      });
      \u0275\u0275elementStart(366, "span", 16);
      \u0275\u0275text(367, "\xBFQu\xE9 significan las siglas DEB, COB, REF e IVA en el Historial de Comprobantes?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(368, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(369, "svg", 18);
      \u0275\u0275element(370, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(371, "div", 70)(372, "div", 20)(373, "p");
      \u0275\u0275text(374, "En el modal de Historial, estas etiquetas indican el rol de cada documento dentro del circuito:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(375, "ul")(376, "li")(377, "strong");
      \u0275\u0275text(378, "DEB");
      \u0275\u0275elementEnd();
      \u0275\u0275text(379, " (D\xE9bito): Comprobante generado a partir de d\xE9bitos aplicados.");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(380, "li")(381, "strong");
      \u0275\u0275text(382, "COB");
      \u0275\u0275elementEnd();
      \u0275\u0275text(383, " (Cobranza): Recibos o comprobantes de cobro asociados.");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(384, "li")(385, "strong");
      \u0275\u0275text(386, "REF");
      \u0275\u0275elementEnd();
      \u0275\u0275text(387, " (Refacturaci\xF3n): Comprobante originado por prestaciones no aceptadas y refacturadas.");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(388, "li")(389, "strong");
      \u0275\u0275text(390, "IVA");
      \u0275\u0275elementEnd();
      \u0275\u0275text(391, " (Ajuste de IVA): Comprobante emitido exclusivamente por rectificaci\xF3n de al\xEDcuotas impositivas.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(392, "p");
      \u0275\u0275text(393, "Adem\xE1s, pod\xE9s hacer clic en ");
      \u0275\u0275elementStart(394, "strong");
      \u0275\u0275text(395, "Ver prestaciones");
      \u0275\u0275elementEnd();
      \u0275\u0275text(396, " en cualquier comprobante del \xE1rbol para auditarlo directamente sin tener que reescribir su numeraci\xF3n en el buscador principal.");
      \u0275\u0275elementEnd()()()()()()();
      \u0275\u0275elementStart(397, "section", 6)(398, "button", 71);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_398_listener() {
        return ctx.toggleGroup("exportacion");
      });
      \u0275\u0275elementStart(399, "span", 8);
      \u0275\u0275text(400, "Herramientas y Exportaci\xF3n");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(401, "span", 9);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(402, "svg", 10);
      \u0275\u0275element(403, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(404, "div", 72)(405, "div", 13)(406, "article", 14)(407, "button", 73);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_407_listener() {
        return ctx.toggleQuestion("exportacion-q1");
      });
      \u0275\u0275elementStart(408, "span", 16);
      \u0275\u0275text(409, '\xBFQu\xE9 informaci\xF3n se descarga al presionar "Exportar Excel"?');
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(410, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(411, "svg", 18);
      \u0275\u0275element(412, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(413, "div", 74)(414, "div", 20)(415, "p");
      \u0275\u0275text(416, "Descarga una planilla de c\xE1lculo (.xlsx) con las filas y columnas exactas que est\xE1s viendo en pantalla, respetando los filtros actuales y los importes calculados.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(417, "article", 14)(418, "button", 75);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_418_listener() {
        return ctx.toggleQuestion("exportacion-q2");
      });
      \u0275\u0275elementStart(419, "span", 16);
      \u0275\u0275text(420, "\xBFC\xF3mo puedo volver a ver el recorrido guiado por la pantalla?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(421, "span", 17);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(422, "svg", 18);
      \u0275\u0275element(423, "polyline", 11);
      \u0275\u0275elementEnd()()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(424, "div", 76)(425, "div", 20)(426, "p");
      \u0275\u0275text(427, "Pod\xE9s reiniciar el tutorial interactivo en cualquier momento haciendo clic en el bot\xF3n azul ");
      \u0275\u0275elementStart(428, "strong");
      \u0275\u0275text(429, "Volver a ver el recorrido guiado");
      \u0275\u0275elementEnd();
      \u0275\u0275text(430, " ubicado en el pie de este panel o desde el \xEDcono correspondiente en la barra superior. ");
      \u0275\u0275elementEnd()()()()()()();
      \u0275\u0275template(431, HelpDrawerComponent_ng_container_431_Template, 249, 88, "ng-container", 77);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(432, "footer", 78)(433, "button", 79);
      \u0275\u0275listener("click", function HelpDrawerComponent_Template_button_click_433_listener() {
        return ctx.onRestartTour();
      });
      \u0275\u0275text(434, " Volver a ver el recorrido guiado ");
      \u0275\u0275elementEnd()()();
    }
    if (rf & 2) {
      \u0275\u0275classProp("open", ctx.isOpen());
      \u0275\u0275advance();
      \u0275\u0275classProp("open", ctx.isOpen());
      \u0275\u0275advance(9);
      \u0275\u0275attribute("aria-expanded", ctx.isGroupOpen("busqueda"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isGroupOpen("busqueda"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isGroupOpen("busqueda"));
      \u0275\u0275advance(2);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("busqueda-q1"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("busqueda-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("busqueda-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("busqueda-q1"));
      \u0275\u0275advance(7);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("busqueda-q2"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("busqueda-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("busqueda-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("busqueda-q2"));
      \u0275\u0275advance(7);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("busqueda-q3"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("busqueda-q3"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("busqueda-q3"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("busqueda-q3"));
      \u0275\u0275advance(7);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("busqueda-q4"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("busqueda-q4"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("busqueda-q4"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("busqueda-q4"));
      \u0275\u0275advance(8);
      \u0275\u0275attribute("aria-expanded", ctx.isGroupOpen("edicion"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isGroupOpen("edicion"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isGroupOpen("edicion"));
      \u0275\u0275advance(2);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("edicion-q1"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("edicion-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("edicion-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("edicion-q1"));
      \u0275\u0275advance(7);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("edicion-q2"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("edicion-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("edicion-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("edicion-q2"));
      \u0275\u0275advance(4);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("edicion-q3"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("edicion-q3"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("edicion-q3"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("edicion-q3"));
      \u0275\u0275advance(16);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("edicion-q4"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("edicion-q4"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("edicion-q4"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("edicion-q4"));
      \u0275\u0275advance(11);
      \u0275\u0275attribute("aria-expanded", ctx.isGroupOpen("motivos"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isGroupOpen("motivos"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isGroupOpen("motivos"));
      \u0275\u0275advance(2);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("motivos-q1"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("motivos-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("motivos-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("motivos-q1"));
      \u0275\u0275advance(4);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("motivos-q2"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("motivos-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("motivos-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("motivos-q2"));
      \u0275\u0275advance(8);
      \u0275\u0275attribute("aria-expanded", ctx.isGroupOpen("grilla"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isGroupOpen("grilla"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isGroupOpen("grilla"));
      \u0275\u0275advance(2);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("grilla-q1"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("grilla-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("grilla-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("grilla-q1"));
      \u0275\u0275advance(4);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("grilla-q2"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("grilla-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("grilla-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("grilla-q2"));
      \u0275\u0275advance(4);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("grilla-q3"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("grilla-q3"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("grilla-q3"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("grilla-q3"));
      \u0275\u0275advance(23);
      \u0275\u0275attribute("aria-expanded", ctx.isGroupOpen("calculos"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isGroupOpen("calculos"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isGroupOpen("calculos"));
      \u0275\u0275advance(2);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("calculos-q1"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("calculos-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("calculos-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("calculos-q1"));
      \u0275\u0275advance(4);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("calculos-q2"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("calculos-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("calculos-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("calculos-q2"));
      \u0275\u0275advance(5);
      \u0275\u0275attribute("aria-expanded", ctx.isGroupOpen("documentos"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isGroupOpen("documentos"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isGroupOpen("documentos"));
      \u0275\u0275advance(2);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("documentos-q1"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("documentos-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("documentos-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("documentos-q1"));
      \u0275\u0275advance(7);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("documentos-q2"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("documentos-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("documentos-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("documentos-q2"));
      \u0275\u0275advance(9);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("documentos-q3"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("documentos-q3"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("documentos-q3"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("documentos-q3"));
      \u0275\u0275advance(22);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("documentos-q4"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("documentos-q4"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("documentos-q4"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("documentos-q4"));
      \u0275\u0275advance(8);
      \u0275\u0275attribute("aria-expanded", ctx.isGroupOpen("historial"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isGroupOpen("historial"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isGroupOpen("historial"));
      \u0275\u0275advance(2);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("historial-q1"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("historial-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("historial-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("historial-q1"));
      \u0275\u0275advance(27);
      \u0275\u0275attribute("aria-expanded", ctx.isGroupOpen("exportacion"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isGroupOpen("exportacion"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isGroupOpen("exportacion"));
      \u0275\u0275advance(2);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("exportacion-q1"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("exportacion-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("exportacion-q1"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("exportacion-q1"));
      \u0275\u0275advance(4);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("exportacion-q2"));
      \u0275\u0275advance();
      \u0275\u0275attribute("aria-expanded", ctx.isQuestionOpen("exportacion-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("rotated", ctx.isQuestionOpen("exportacion-q2"));
      \u0275\u0275advance(3);
      \u0275\u0275classProp("open", ctx.isQuestionOpen("exportacion-q2"));
      \u0275\u0275advance(7);
      \u0275\u0275property("ngIf", ctx.esAdmin());
    }
  }, dependencies: [CommonModule, NgIf], styles: ["\n.drawer-backdrop[_ngcontent-%COMP%] {\n  position: fixed;\n  top: 0;\n  left: 0;\n  width: 100vw;\n  height: 100vh;\n  background-color: rgba(15, 23, 42, 0.45);\n  -webkit-backdrop-filter: blur(2px);\n  backdrop-filter: blur(2px);\n  z-index: 1049;\n  opacity: 0;\n  visibility: hidden;\n  transition: opacity 0.3s ease, visibility 0.3s ease;\n}\n.drawer-backdrop.open[_ngcontent-%COMP%] {\n  opacity: 1;\n  visibility: visible;\n}\n.drawer-container[_ngcontent-%COMP%] {\n  position: fixed;\n  top: 0;\n  right: 0;\n  height: 100vh;\n  width: 380px;\n  max-width: 92vw;\n  background-color: #ffffff;\n  z-index: 1050;\n  display: flex;\n  flex-direction: column;\n  box-shadow: -6px 0 25px rgba(0, 0, 0, 0.18);\n  transform: translateX(100%);\n  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);\n  box-sizing: border-box;\n}\n.drawer-container.open[_ngcontent-%COMP%] {\n  transform: translateX(0);\n}\n.drawer-header[_ngcontent-%COMP%] {\n  padding: 1.25rem 1.5rem;\n  background:\n    linear-gradient(\n      135deg,\n      #1e3a8a 0%,\n      #2563eb 100%);\n  color: #ffffff;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);\n  flex-shrink: 0;\n}\n.drawer-header-title[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 0.6rem;\n}\n.drawer-header-title[_ngcontent-%COMP%]   .faq-icon[_ngcontent-%COMP%] {\n  font-size: 1.3rem;\n}\n.drawer-header[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.2rem;\n  font-weight: 700;\n  letter-spacing: 0.3px;\n  color: #ffffff;\n}\n.btn-close[_ngcontent-%COMP%] {\n  background: rgba(255, 255, 255, 0.15);\n  border: none;\n  color: #ffffff;\n  font-size: 1.6rem;\n  width: 34px;\n  height: 34px;\n  border-radius: 50%;\n  cursor: pointer;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  line-height: 1;\n  transition: background-color 0.2s ease, transform 0.2s ease;\n}\n.btn-close[_ngcontent-%COMP%]:hover {\n  background: rgba(255, 255, 255, 0.3);\n  transform: scale(1.08);\n}\n.drawer-body[_ngcontent-%COMP%] {\n  flex: 1;\n  padding: 1.5rem;\n  overflow-y: auto;\n  scroll-behavior: smooth;\n}\n.drawer-body[_ngcontent-%COMP%]::-webkit-scrollbar {\n  width: 6px;\n}\n.drawer-body[_ngcontent-%COMP%]::-webkit-scrollbar-track {\n  background: #f1f5f9;\n}\n.drawer-body[_ngcontent-%COMP%]::-webkit-scrollbar-thumb {\n  background: #cbd5e1;\n  border-radius: 3px;\n}\n.drawer-body[_ngcontent-%COMP%]::-webkit-scrollbar-thumb:hover {\n  background: #94a3b8;\n}\n.faq-group[_ngcontent-%COMP%] {\n  margin-bottom: 1.25rem;\n}\n.faq-group[_ngcontent-%COMP%]:last-child {\n  margin-bottom: 0.5rem;\n}\n.faq-group-header[_ngcontent-%COMP%] {\n  width: 100%;\n  background: none;\n  border: none;\n  border-bottom: 2px solid #e2e8f0;\n  padding: 0.4rem 0.25rem 0.5rem 0.25rem;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  cursor: pointer;\n  text-align: left;\n  transition: border-color 0.2s ease, background-color 0.2s ease;\n  border-radius: 4px 4px 0 0;\n}\n.faq-group-header[_ngcontent-%COMP%]:hover {\n  border-bottom-color: #2563eb;\n}\n.faq-group-header[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: 2px;\n}\n.faq-group-title[_ngcontent-%COMP%] {\n  font-size: 1.05rem;\n  font-weight: 700;\n  color: #1e293b;\n  transition: color 0.2s ease;\n}\n.faq-group-header[_ngcontent-%COMP%]:hover   .faq-group-title[_ngcontent-%COMP%] {\n  color: #2563eb;\n}\n.faq-chevron[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: #64748b;\n  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), color 0.2s ease;\n}\n.faq-group-header[_ngcontent-%COMP%]:hover   .faq-chevron[_ngcontent-%COMP%] {\n  color: #2563eb;\n}\n.faq-chevron.rotated[_ngcontent-%COMP%] {\n  transform: rotate(180deg);\n}\n.faq-group-content[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-rows: 0fr;\n  transition: grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease;\n  opacity: 0;\n}\n.faq-group-content.open[_ngcontent-%COMP%] {\n  grid-template-rows: 1fr;\n  opacity: 1;\n}\n.faq-group-inner[_ngcontent-%COMP%] {\n  overflow: hidden;\n  padding-top: 0.75rem;\n}\n.faq-item[_ngcontent-%COMP%] {\n  background-color: #f8fafc;\n  border-left: 4px solid #3b82f6;\n  border-radius: 0 8px 8px 0;\n  margin-bottom: 0.65rem;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);\n  transition:\n    transform 0.2s ease,\n    box-shadow 0.2s ease,\n    background-color 0.2s ease;\n  overflow: hidden;\n}\n.faq-item[_ngcontent-%COMP%]:hover, \n.faq-item.open[_ngcontent-%COMP%] {\n  background-color: #ffffff;\n  box-shadow: 0 3px 10px rgba(59, 130, 246, 0.12);\n}\n.faq-question-button[_ngcontent-%COMP%] {\n  width: 100%;\n  background: none;\n  border: none;\n  padding: 0.75rem 0.85rem;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 0.5rem;\n  cursor: pointer;\n  text-align: left;\n  transition: background-color 0.2s ease;\n}\n.faq-question-button[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: -2px;\n}\n.faq-question-text[_ngcontent-%COMP%] {\n  font-size: 0.92rem;\n  font-weight: 600;\n  color: #1e3a8a;\n  line-height: 1.35;\n  transition: color 0.2s ease;\n}\n.faq-question-button[_ngcontent-%COMP%]:hover   .faq-question-text[_ngcontent-%COMP%] {\n  color: #2563eb;\n}\n.faq-question-chevron[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: #3b82f6;\n  flex-shrink: 0;\n  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), color 0.2s ease;\n}\n.faq-question-chevron.rotated[_ngcontent-%COMP%] {\n  transform: rotate(180deg);\n}\n.faq-answer-wrapper[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-rows: 0fr;\n  transition: grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease;\n  opacity: 0;\n}\n.faq-answer-wrapper.open[_ngcontent-%COMP%] {\n  grid-template-rows: 1fr;\n  opacity: 1;\n}\n.faq-answer-inner[_ngcontent-%COMP%] {\n  overflow: hidden;\n  padding: 0 0.85rem 0.75rem 0.85rem;\n}\n.faq-answer-inner[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 0.85rem;\n  line-height: 1.5;\n  color: #475569;\n  border-top: 1px dashed #e2e8f0;\n  padding-top: 0.6rem;\n}\n.faq-answer-inner[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]    + p[_ngcontent-%COMP%] {\n  border-top: none;\n  margin-top: 0.5rem;\n  padding-top: 0;\n}\n.faq-answer-inner[_ngcontent-%COMP%]   ul[_ngcontent-%COMP%] {\n  margin: 0.5rem 0 0.25rem 0;\n  padding-left: 1.25rem;\n  font-size: 0.85rem;\n  line-height: 1.5;\n  color: #475569;\n}\n.faq-answer-inner[_ngcontent-%COMP%]   ul[_ngcontent-%COMP%]   li[_ngcontent-%COMP%] {\n  margin-bottom: 0.35rem;\n}\n.faq-answer-inner[_ngcontent-%COMP%]   code[_ngcontent-%COMP%] {\n  background: #f1f5f9;\n  color: #0f172a;\n  padding: 0.15rem 0.35rem;\n  border-radius: 4px;\n  font-family: monospace;\n  font-size: 0.82rem;\n  border: 1px solid #e2e8f0;\n}\n.admin-faq-divider[_ngcontent-%COMP%] {\n  margin: 1.75rem 0 1.25rem 0;\n  padding: 0.75rem 0.9rem;\n  background:\n    linear-gradient(\n      135deg,\n      rgba(79, 70, 229, 0.08) 0%,\n      rgba(147, 51, 234, 0.08) 100%);\n  border: 1px solid rgba(147, 51, 234, 0.25);\n  border-radius: 8px;\n  display: flex;\n  align-items: center;\n  gap: 0.65rem;\n}\n.admin-badge-tag[_ngcontent-%COMP%] {\n  font-size: 0.7rem;\n  font-weight: 700;\n  letter-spacing: 0.05em;\n  text-transform: uppercase;\n  padding: 0.25rem 0.6rem;\n  border-radius: 9999px;\n  background:\n    linear-gradient(\n      135deg,\n      #4f46e5 0%,\n      #7c3aed 100%);\n  color: #ffffff;\n  box-shadow: 0 1px 3px rgba(124, 58, 237, 0.3);\n  flex-shrink: 0;\n}\n.admin-section-subtitle[_ngcontent-%COMP%] {\n  font-size: 0.8rem;\n  font-weight: 600;\n  color: #6b21a8;\n  line-height: 1.3;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-group-header[_ngcontent-%COMP%] {\n  border-bottom-color: rgba(147, 51, 234, 0.25);\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-group-header[_ngcontent-%COMP%]:hover {\n  border-bottom-color: #7c3aed;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-group-title[_ngcontent-%COMP%] {\n  color: #4c1d95;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-group-header[_ngcontent-%COMP%]:hover   .faq-group-title[_ngcontent-%COMP%] {\n  color: #7c3aed;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-chevron[_ngcontent-%COMP%] {\n  color: #7c3aed;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-group-header[_ngcontent-%COMP%]:hover   .faq-chevron[_ngcontent-%COMP%] {\n  color: #6d28d9;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-item[_ngcontent-%COMP%] {\n  border-left-color: #7c3aed;\n  background-color: #faf5ff;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-item[_ngcontent-%COMP%]:hover, \n.faq-group-admin[_ngcontent-%COMP%]   .faq-item.open[_ngcontent-%COMP%] {\n  background-color: #ffffff;\n  box-shadow: 0 3px 10px rgba(124, 58, 237, 0.12);\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-question-text[_ngcontent-%COMP%] {\n  color: #581c87;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-question-button[_ngcontent-%COMP%]:hover   .faq-question-text[_ngcontent-%COMP%] {\n  color: #7c3aed;\n}\n.faq-group-admin[_ngcontent-%COMP%]   .faq-question-chevron[_ngcontent-%COMP%] {\n  color: #7c3aed;\n}\n.drawer-footer[_ngcontent-%COMP%] {\n  padding: 1rem 1.5rem;\n  background-color: #f8fafc;\n  border-top: 1px solid #e2e8f0;\n  flex-shrink: 0;\n}\n.btn-restart-tour[_ngcontent-%COMP%] {\n  width: 100%;\n  padding: 0.75rem 1rem;\n  background:\n    linear-gradient(\n      135deg,\n      #2563eb 0%,\n      #1d4ed8 100%);\n  color: #ffffff;\n  border: none;\n  border-radius: 8px;\n  font-size: 0.9rem;\n  font-weight: 600;\n  cursor: pointer;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.5rem;\n  box-shadow: 0 3px 8px rgba(37, 99, 235, 0.25);\n  transition:\n    background 0.2s ease,\n    transform 0.15s ease,\n    box-shadow 0.2s ease;\n}\n.btn-restart-tour[_ngcontent-%COMP%]:hover {\n  background:\n    linear-gradient(\n      135deg,\n      #1d4ed8 0%,\n      #1e40af 100%);\n  box-shadow: 0 5px 14px rgba(37, 99, 235, 0.35);\n  transform: translateY(-1px);\n}\n.btn-restart-tour[_ngcontent-%COMP%]:active {\n  transform: translateY(0);\n  box-shadow: 0 2px 4px rgba(37, 99, 235, 0.2);\n}\n/*# sourceMappingURL=help-drawer.component.css.map */"], changeDetection: 0 });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HelpDrawerComponent, [{
    type: Component,
    args: [{ selector: "app-help-drawer", standalone: true, imports: [CommonModule], changeDetection: ChangeDetectionStrategy.OnPush, template: `<!-- Backdrop transl\xFAcido para oscurecer la pantalla al abrir -->
<div class="drawer-backdrop" [class.open]="isOpen()" (click)="onClose()"></div>

<!-- Contenedor Principal del Panel Offcanvas/Drawer -->
<div class="drawer-container" [class.open]="isOpen()">
  <!-- Encabezado del Panel -->
  <header class="drawer-header">
    <div class="drawer-header-title">
      <h2>Preguntas Frecuentes</h2>
    </div>
    <button type="button" class="btn-close" (click)="onClose()" aria-label="Cerrar panel de ayuda">&times;</button>
  </header>

  <!-- Contenido Principal con FAQ agrupado -->
  <main class="drawer-body">
    <!-- Categor\xEDa 1: B\xFAsqueda y Filtros -->
    <section class="faq-group">
      <button type="button" class="faq-group-header" (click)="toggleGroup('busqueda')"
        [attr.aria-expanded]="isGroupOpen('busqueda')" aria-controls="faq-group-busqueda">
        <span class="faq-group-title">B\xFAsqueda y Filtros</span>
        <span class="faq-chevron" [class.rotated]="isGroupOpen('busqueda')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>

      <div id="faq-group-busqueda" class="faq-group-content" [class.open]="isGroupOpen('busqueda')">
        <div class="faq-group-inner">
          <article class="faq-item" [class.open]="isQuestionOpen('busqueda-q1')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('busqueda-q1')"
              [attr.aria-expanded]="isQuestionOpen('busqueda-q1')" aria-controls="faq-ans-busqueda-q1">
              <span class="faq-question-text">\xBFC\xF3mo busco un documento espec\xEDfico?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('busqueda-q1')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-busqueda-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('busqueda-q1')">
              <div class="faq-answer-inner">
                <p>Seleccion\xE1 el Tipo de documento (ej. Factura o Nota de D\xE9bito) en el panel superior, complet\xE1 los
                  campos de Letra, Punto de Venta y N\xFAmero, y presion\xE1 el bot\xF3n azul <strong>Buscar</strong>.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('busqueda-q2')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('busqueda-q2')"
              [attr.aria-expanded]="isQuestionOpen('busqueda-q2')" aria-controls="faq-ans-busqueda-q2">
              <span class="faq-question-text">\xBFC\xF3mo borro los filtros aplicados?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('busqueda-q2')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-busqueda-q2" class="faq-answer-wrapper" [class.open]="isQuestionOpen('busqueda-q2')">
              <div class="faq-answer-inner">
                <p>Para restablecer los men\xFAs desplegables a su estado original sin perder la b\xFAsqueda, presion\xE1 el
                  bot\xF3n <strong>Limpiar Filtros</strong>.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('busqueda-q3')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('busqueda-q3')"
              [attr.aria-expanded]="isQuestionOpen('busqueda-q3')" aria-controls="faq-ans-busqueda-q3">
              <span class="faq-question-text">\xBFQu\xE9 debo hacer si busco un comprobante y el sistema indica que no
                existe?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('busqueda-q3')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-busqueda-q3" class="faq-answer-wrapper" [class.open]="isQuestionOpen('busqueda-q3')">
              <div class="faq-answer-inner">
                <p>Si al buscar un comprobante el sistema muestra que no fue encontrado, aparecer\xE1 en pantalla el
                  bot\xF3n <strong>Notificar a Administradores</strong>. Al presionarlo, se enviar\xE1 una alerta autom\xE1tica
                  al panel de los supervisores y administradores informando los datos exactos del comprobante (tipo,
                  letra,
                  punto de venta y n\xFAmero) para que gestionen su carga en la base de datos.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('busqueda-q4')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('busqueda-q4')"
              [attr.aria-expanded]="isQuestionOpen('busqueda-q4')" aria-controls="faq-ans-busqueda-q4">
              <span class="faq-question-text">\xBFPor qu\xE9 al buscar un Recibo (RC) no aparecen prestaciones en la
                grilla?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('busqueda-q4')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-busqueda-q4" class="faq-answer-wrapper" [class.open]="isQuestionOpen('busqueda-q4')">
              <div class="faq-answer-inner">
                <p>Los Recibos (RC) representan \xF3rdenes de cobranza y no contienen detalle de prestaciones m\xE9dicas
                  directas.
                  Al consultar un RC, la pantalla te indicar\xE1 que el comprobante fue cargado y habilitar\xE1 el bot\xF3n
                  <strong>Ver historial de comprobantes asociados</strong>, desde donde podr\xE1s explorar las facturas
                  y notas vinculadas a esa cobranza y acceder a sus prestaciones correspondientes.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Categor\xEDa 2: Edici\xF3n y Aplicaci\xF3n Masiva -->
    <section class="faq-group">
      <button type="button" class="faq-group-header" (click)="toggleGroup('edicion')"
        [attr.aria-expanded]="isGroupOpen('edicion')" aria-controls="faq-group-edicion">
        <span class="faq-group-title">Edici\xF3n y Aplicaci\xF3n Masiva</span>
        <span class="faq-chevron" [class.rotated]="isGroupOpen('edicion')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>

      <div id="faq-group-edicion" class="faq-group-content" [class.open]="isGroupOpen('edicion')">
        <div class="faq-group-inner">
          <article class="faq-item" [class.open]="isQuestionOpen('edicion-q1')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('edicion-q1')"
              [attr.aria-expanded]="isQuestionOpen('edicion-q1')" aria-controls="faq-ans-edicion-q1">
              <span class="faq-question-text">\xBFC\xF3mo aplico cambios a m\xFAltiples registros al mismo tiempo?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('edicion-q1')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-edicion-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('edicion-q1')">
              <div class="faq-answer-inner">
                <p>Seleccion\xE1 las prestaciones deseadas utilizando las casillas de verificaci\xF3n de la primera columna de
                  la grilla. Luego, utiliz\xE1 la barra de acciones masivas sobre la tabla para definir el estado (D\xE9bito
                  Aceptado, Motivo, Importe o Comentario) y presion\xE1 el bot\xF3n azul <strong>Aplicar masivo</strong>.
                </p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('edicion-q2')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('edicion-q2')"
              [attr.aria-expanded]="isQuestionOpen('edicion-q2')" aria-controls="faq-ans-edicion-q2">
              <span class="faq-question-text">\xBFQu\xE9 sucede si modifico datos y no los guardo de inmediato?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('edicion-q2')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-edicion-q2" class="faq-answer-wrapper" [class.open]="isQuestionOpen('edicion-q2')">
              <div class="faq-answer-inner">
                <p>Los registros modificados se destacan visualmente en la grilla y el sistema activa una protecci\xF3n. Si
                  intent\xE1s cerrar la pesta\xF1a del navegador o salir de la p\xE1gina antes de guardar, se mostrar\xE1 un cartel
                  de advertencia para evitar la p\xE9rdida accidental de datos.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('edicion-q3')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('edicion-q3')"
              [attr.aria-expanded]="isQuestionOpen('edicion-q3')" aria-controls="faq-ans-edicion-q3">
              <span class="faq-question-text">\xBFQu\xE9 diferencia hay entre marcar D\xE9bito Aceptado en "SI" o en "NO"?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('edicion-q3')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-edicion-q3" class="faq-answer-wrapper" [class.open]="isQuestionOpen('edicion-q3')">
              <div class="faq-answer-inner">
                <p>Define si el d\xE9bito aplicado por la obra social o financiador es aceptado o si ser\xE1 defendido:</p>
                <ul>
                  <li><strong>D\xE9bito Aceptado = SI:</strong> Significa que el d\xE9bito es correcto y queda en firme
                    (asumido por la instituci\xF3n/profesional). Al marcar "SI", el sistema inhabilita y limpia
                    autom\xE1ticamente los campos de Refacturaci\xF3n, ya que la prestaci\xF3n no se volver\xE1 a cobrar.</li>
                  <li><strong>D\xE9bito Aceptado = NO:</strong> Significa que el d\xE9bito es rechazado por auditor\xEDa y se
                    defender\xE1 ante la entidad. El sistema habilitar\xE1 la carga de Motivo e Importe de Refacturaci\xF3n y
                    sumar\xE1 el valor a la tarjeta de <strong>Total a Refacturar</strong>.</li>
                </ul>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('edicion-q4')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('edicion-q4')"
              [attr.aria-expanded]="isQuestionOpen('edicion-q4')" aria-controls="faq-ans-edicion-q4">
              <span class="faq-question-text">\xBFPor qu\xE9 aparece un cartel de confirmaci\xF3n al cambiar un motivo o
                importe?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('edicion-q4')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-edicion-q4" class="faq-answer-wrapper" [class.open]="isQuestionOpen('edicion-q4')">
              <div class="faq-answer-inner">
                <p>Si una prestaci\xF3n ya ten\xEDa un importe debitado o un motivo asignado y seleccion\xE1s uno nuevo, el
                  sistema te consultar\xE1 si dese\xE1s <strong>reemplazar</strong> el valor anterior por el nuevo c\xE1lculo
                  autom\xE1tico o <strong>mantener</strong> el importe que ya hab\xEDas cargado manualmente. Esto previene
                  p\xE9rdidas accidentales de datos cargados previamente.</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Categor\xEDa 3: Clasificaci\xF3n de Motivos y Criterios -->
    <section class="faq-group">
      <button type="button" class="faq-group-header" (click)="toggleGroup('motivos')"
        [attr.aria-expanded]="isGroupOpen('motivos')" aria-controls="faq-group-motivos">
        <span class="faq-group-title">Clasificaci\xF3n de Motivos y Criterios</span>
        <span class="faq-chevron" [class.rotated]="isGroupOpen('motivos')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>

      <div id="faq-group-motivos" class="faq-group-content" [class.open]="isGroupOpen('motivos')">
        <div class="faq-group-inner">
          <article class="faq-item" [class.open]="isQuestionOpen('motivos-q1')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('motivos-q1')"
              [attr.aria-expanded]="isQuestionOpen('motivos-q1')" aria-controls="faq-ans-motivos-q1">
              <span class="faq-question-text">\xBFC\xF3mo est\xE1n organizados los motivos de d\xE9bito y refacturaci\xF3n?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('motivos-q1')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-motivos-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('motivos-q1')">
              <div class="faq-answer-inner">
                <p>Los motivos se agrupan en 6 categor\xEDas normalizadas (Administrativos, M\xE9dicos/Auditor\xEDa,
                  Contractuales/Nomenclador, Operativos/Documentales, Ajustes Comerciales, y Otros). Esto te permite
                  encontrar r\xE1pidamente la justificaci\xF3n exacta seleccionando la categor\xEDa correspondiente.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('motivos-q2')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('motivos-q2')"
              [attr.aria-expanded]="isQuestionOpen('motivos-q2')" aria-controls="faq-ans-motivos-q2">
              <span class="faq-question-text">\xBFC\xF3mo puedo quitar un motivo que asign\xE9 por error a una prestaci\xF3n?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('motivos-q2')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-motivos-q2" class="faq-answer-wrapper" [class.open]="isQuestionOpen('motivos-q2')">
              <div class="faq-answer-inner">
                <p>Pod\xE9s seleccionar la opci\xF3n <strong>Borrar</strong> en el desplegable de motivos (tanto en edici\xF3n
                  individual como masiva). Al hacerlo, el campo volver\xE1 a quedar vac\xEDo.</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Categor\xEDa 4: Interacci\xF3n con la Grilla -->
    <section class="faq-group">
      <button type="button" class="faq-group-header" (click)="toggleGroup('grilla')"
        [attr.aria-expanded]="isGroupOpen('grilla')" aria-controls="faq-group-grilla">
        <span class="faq-group-title">Interacci\xF3n con la Grilla</span>
        <span class="faq-chevron" [class.rotated]="isGroupOpen('grilla')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>

      <div id="faq-group-grilla" class="faq-group-content" [class.open]="isGroupOpen('grilla')">
        <div class="faq-group-inner">
          <article class="faq-item" [class.open]="isQuestionOpen('grilla-q1')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('grilla-q1')"
              [attr.aria-expanded]="isQuestionOpen('grilla-q1')" aria-controls="faq-ans-grilla-q1">
              <span class="faq-question-text">\xBFC\xF3mo selecciono los registros a procesar?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('grilla-q1')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-grilla-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('grilla-q1')">
              <div class="faq-answer-inner">
                <p>Utiliz\xE1 las casillas de verificaci\xF3n de la primera columna. Para seleccionar todo, us\xE1 la casilla
                  vac\xEDa del encabezado superior izquierdo.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('grilla-q2')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('grilla-q2')"
              [attr.aria-expanded]="isQuestionOpen('grilla-q2')" aria-controls="faq-ans-grilla-q2">
              <span class="faq-question-text">\xBFQu\xE9 indican los totales inferiores?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('grilla-q2')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-grilla-q2" class="faq-answer-wrapper" [class.open]="isQuestionOpen('grilla-q2')">
              <div class="faq-answer-inner">
                <p>Resumen los valores de los registros visualizados actualmente (Cantidad, Total Neto, Coseguro),
                  reflejando inmediatamente los filtros aplicados.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('grilla-q3')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('grilla-q3')"
              [attr.aria-expanded]="isQuestionOpen('grilla-q3')" aria-controls="faq-ans-grilla-q3">
              <span class="faq-question-text">\xBFPor qu\xE9 algunas celdas aparecen en color naranja y no me permiten
                escribir?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('grilla-q3')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-grilla-q3" class="faq-answer-wrapper" [class.open]="isQuestionOpen('grilla-q3')">
              <div class="faq-answer-inner">
                <p>El color naranja indica que la celda est\xE1 bloqueada seg\xFAn las reglas de consistencia de la auditor\xEDa:
                </p>
                <ul>
                  <li><strong>Comentarios de D\xE9bito:</strong> Solo se habilitan si previamente seleccionaste un
                    <em>Motivo de D\xE9bito</em>.</li>
                  <li><strong>Motivo, Importe y Comentarios de Refactura:</strong> Solo se habilitan si la columna
                    <em>D\xE9bito Aceptado</em> est\xE1 definida en <strong>NO</strong>. Si est\xE1 vac\xEDa o en "SI", estas celdas
                    permanecer\xE1n bloqueadas.</li>
                </ul>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Categor\xEDa 5: C\xE1lculos y Totales Autom\xE1ticos -->
    <section class="faq-group">
      <button type="button" class="faq-group-header" (click)="toggleGroup('calculos')"
        [attr.aria-expanded]="isGroupOpen('calculos')" aria-controls="faq-group-calculos">
        <span class="faq-group-title">C\xE1lculos y Totales Autom\xE1ticos</span>
        <span class="faq-chevron" [class.rotated]="isGroupOpen('calculos')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>

      <div id="faq-group-calculos" class="faq-group-content" [class.open]="isGroupOpen('calculos')">
        <div class="faq-group-inner">
          <article class="faq-item" [class.open]="isQuestionOpen('calculos-q1')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('calculos-q1')"
              [attr.aria-expanded]="isQuestionOpen('calculos-q1')" aria-controls="faq-ans-calculos-q1">
              <span class="faq-question-text">\xBFC\xF3mo se calcula el importe de "Total Refacturado"?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('calculos-q1')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-calculos-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('calculos-q1')">
              <div class="faq-answer-inner">
                <p>El indicador suma autom\xE1ticamente los importes de refacturaci\xF3n de aquellas prestaciones donde
                  marcaste que el d\xE9bito NO fue aceptado (D\xE9bito Aceptado = NO).</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('calculos-q2')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('calculos-q2')"
              [attr.aria-expanded]="isQuestionOpen('calculos-q2')" aria-controls="faq-ans-calculos-q2">
              <span class="faq-question-text">\xBFLos totales inferiores cambian si aplico un filtro en la tabla?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('calculos-q2')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-calculos-q2" class="faq-answer-wrapper" [class.open]="isQuestionOpen('calculos-q2')">
              <div class="faq-answer-inner">
                <p>S\xED. Todos los contadores del pie de p\xE1gina son din\xE1micos y resumen \xFAnicamente las prestaciones que
                  ten\xE9s visibles en pantalla en ese momento, reflejando inmediatamente cualquier filtro o b\xFAsqueda
                  aplicada.</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Categor\xEDa 6: Gesti\xF3n de Documentos y Guardado -->
    <section class="faq-group">
      <button type="button" class="faq-group-header" (click)="toggleGroup('documentos')"
        [attr.aria-expanded]="isGroupOpen('documentos')" aria-controls="faq-group-documentos">
        <span class="faq-group-title">Gesti\xF3n de Documentos y Guardado</span>
        <span class="faq-chevron" [class.rotated]="isGroupOpen('documentos')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>

      <div id="faq-group-documentos" class="faq-group-content" [class.open]="isGroupOpen('documentos')">
        <div class="faq-group-inner">
          <article class="faq-item" [class.open]="isQuestionOpen('documentos-q1')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('documentos-q1')"
              [attr.aria-expanded]="isQuestionOpen('documentos-q1')" aria-controls="faq-ans-documentos-q1">
              <span class="faq-question-text">\xBFPuedo retomar una auditor\xEDa guardada parcialmente?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('documentos-q1')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-documentos-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('documentos-q1')">
              <div class="faq-answer-inner">
                <p>S\xED. Al seleccionar <strong>Guardar parcialmente</strong>, tu progreso queda registrado en la base
                  de datos sin emitir un comprobante definitivo. Pod\xE9s buscar el documento nuevamente en cualquier
                  momento y continuar desde donde lo dejaste.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('documentos-q2')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('documentos-q2')"
              [attr.aria-expanded]="isQuestionOpen('documentos-q2')" aria-controls="faq-ans-documentos-q2">
              <span class="faq-question-text">\xBFQu\xE9 diferencia hay entre guardar parcialmente y generar un nuevo
                documento?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('documentos-q2')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-documentos-q2" class="faq-answer-wrapper" [class.open]="isQuestionOpen('documentos-q2')">
              <div class="faq-answer-inner">
                <p><strong>Guardar parcialmente</strong> almacena tu avance en estado borrador para seguir edit\xE1ndolo
                  m\xE1s tarde sin emitir ning\xFAn comprobante. En cambio, <strong>generar un nuevo documento</strong> (ya
                  sea Nota de Cr\xE9dito o Nota de D\xE9bito) finaliza el proceso de auditor\xEDa y emite el comprobante oficial
                  definitivo.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('documentos-q3')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('documentos-q3')"
              [attr.aria-expanded]="isQuestionOpen('documentos-q3')" aria-controls="faq-ans-documentos-q3">
              <span class="faq-question-text">\xBFCu\xE1ndo utilizar una Nota de Cr\xE9dito "Por Prestaciones" vs. "Por ajuste de
                IVA"?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('documentos-q3')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-documentos-q3" class="faq-answer-wrapper" [class.open]="isQuestionOpen('documentos-q3')">
              <div class="faq-answer-inner">
                <p>La modalidad depende del origen del ajuste sobre la factura:</p>
                <ul>
                  <li><strong>Por Prestaciones:</strong> Se utiliza en la auditor\xEDa tradicional de d\xE9bitos m\xE9dicos para
                    acreditar prestaciones no liquidadas o corregidas.</li>
                  <li><strong>Por ajuste de IVA:</strong> Se utiliza cuando la factura original tuvo una al\xEDcuota
                    incorrecta o exenci\xF3n de IVA. Puede generarse <em>Con detalle</em> (seleccionando prestaciones con
                    motivo "Iva mal facturado") o por <em>Concepto</em> (ingresando el neto manualmente y la al\xEDcuota
                    0%, 10.5% o 21%). Permite adem\xE1s emitir en simult\xE1neo la Nota de D\xE9bito espejo desde el panel
                    derecho.</li>
                </ul>
                <p><em>Nota: Solo se permite registrar una \xFAnica Nota de Cr\xE9dito por ajuste de IVA por factura.</em></p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('documentos-q4')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('documentos-q4')"
              [attr.aria-expanded]="isQuestionOpen('documentos-q4')" aria-controls="faq-ans-documentos-q4">
              <span class="faq-question-text">\xBFQu\xE9 hago si al emitir una NC o ND el comprobante no aparece en la lista
                desplegable?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('documentos-q4')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-documentos-q4" class="faq-answer-wrapper" [class.open]="isQuestionOpen('documentos-q4')">
              <div class="faq-answer-inner">
                <p>En el men\xFA desplegable solo se listan comprobantes sugeridos que a\xFAn no han sido imputados. Si el
                  comprobante que necesit\xE1s vincular no figura (o la lista indica que todos ya fueron asociados), hac\xE9
                  clic
                  en el enlace <strong>"\xBFNo figura? Ingresar manualmente \u2192"</strong> para cargar los datos oficiales
                  (Tipo, Letra, Punto de Venta, N\xFAmero y Fecha).</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Categor\xEDa 7: Historial y Trazabilidad -->
    <section class="faq-group">
      <button type="button" class="faq-group-header" (click)="toggleGroup('historial')"
        [attr.aria-expanded]="isGroupOpen('historial')" aria-controls="faq-group-historial">
        <span class="faq-group-title">Historial y Trazabilidad</span>
        <span class="faq-chevron" [class.rotated]="isGroupOpen('historial')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>

      <div id="faq-group-historial" class="faq-group-content" [class.open]="isGroupOpen('historial')">
        <div class="faq-group-inner">
          <article class="faq-item" [class.open]="isQuestionOpen('historial-q1')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('historial-q1')"
              [attr.aria-expanded]="isQuestionOpen('historial-q1')" aria-controls="faq-ans-historial-q1">
              <span class="faq-question-text">\xBFQu\xE9 significan las siglas DEB, COB, REF e IVA en el Historial de
                Comprobantes?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('historial-q1')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-historial-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('historial-q1')">
              <div class="faq-answer-inner">
                <p>En el modal de Historial, estas etiquetas indican el rol de cada documento dentro del circuito:</p>
                <ul>
                  <li><strong>DEB</strong> (D\xE9bito): Comprobante generado a partir de d\xE9bitos aplicados.</li>
                  <li><strong>COB</strong> (Cobranza): Recibos o comprobantes de cobro asociados.</li>
                  <li><strong>REF</strong> (Refacturaci\xF3n): Comprobante originado por prestaciones no aceptadas y
                    refacturadas.</li>
                  <li><strong>IVA</strong> (Ajuste de IVA): Comprobante emitido exclusivamente por rectificaci\xF3n de
                    al\xEDcuotas impositivas.</li>
                </ul>
                <p>Adem\xE1s, pod\xE9s hacer clic en <strong>Ver prestaciones</strong> en cualquier comprobante del \xE1rbol para
                  auditarlo directamente sin tener que reescribir su numeraci\xF3n en el buscador principal.</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Categor\xEDa 8: Herramientas y Exportaci\xF3n -->
    <section class="faq-group">
      <button type="button" class="faq-group-header" (click)="toggleGroup('exportacion')"
        [attr.aria-expanded]="isGroupOpen('exportacion')" aria-controls="faq-group-exportacion">
        <span class="faq-group-title">Herramientas y Exportaci\xF3n</span>
        <span class="faq-chevron" [class.rotated]="isGroupOpen('exportacion')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>

      <div id="faq-group-exportacion" class="faq-group-content" [class.open]="isGroupOpen('exportacion')">
        <div class="faq-group-inner">
          <article class="faq-item" [class.open]="isQuestionOpen('exportacion-q1')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('exportacion-q1')"
              [attr.aria-expanded]="isQuestionOpen('exportacion-q1')" aria-controls="faq-ans-exportacion-q1">
              <span class="faq-question-text">\xBFQu\xE9 informaci\xF3n se descarga al presionar "Exportar Excel"?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('exportacion-q1')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-exportacion-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('exportacion-q1')">
              <div class="faq-answer-inner">
                <p>Descarga una planilla de c\xE1lculo (.xlsx) con las filas y columnas exactas que est\xE1s viendo en
                  pantalla, respetando los filtros actuales y los importes calculados.</p>
              </div>
            </div>
          </article>

          <article class="faq-item" [class.open]="isQuestionOpen('exportacion-q2')">
            <button type="button" class="faq-question-button" (click)="toggleQuestion('exportacion-q2')"
              [attr.aria-expanded]="isQuestionOpen('exportacion-q2')" aria-controls="faq-ans-exportacion-q2">
              <span class="faq-question-text">\xBFC\xF3mo puedo volver a ver el recorrido guiado por la pantalla?</span>
              <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('exportacion-q2')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </span>
            </button>
            <div id="faq-ans-exportacion-q2" class="faq-answer-wrapper" [class.open]="isQuestionOpen('exportacion-q2')">
              <div class="faq-answer-inner">
                <p>Pod\xE9s reiniciar el tutorial interactivo en cualquier momento haciendo clic en el bot\xF3n azul
                  <strong>Volver a ver el recorrido guiado</strong> ubicado en el pie de este panel o desde el \xEDcono
                  correspondiente en la barra superior.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ====================================================================
         BLOQUE EXCLUSIVO PARA ADMINISTRADORES
         ==================================================================== -->
    <ng-container *ngIf="esAdmin()">
      <div class="admin-faq-divider">
        <span class="admin-badge-tag">ADMINISTRADOR</span>
        <span class="admin-section-subtitle">Preguntas y operaciones exclusivas de supervisi\xF3n</span>
      </div>

      <!-- Admin Categor\xEDa 1: Simulaci\xF3n de Roles y Permisos -->
      <section class="faq-group faq-group-admin">
        <button type="button" class="faq-group-header" (click)="toggleGroup('adminSimulacion')"
          [attr.aria-expanded]="isGroupOpen('adminSimulacion')" aria-controls="faq-group-admin-simulacion">
          <span class="faq-group-title">Simulaci\xF3n de Roles y Permisos</span>
          <span class="faq-chevron" [class.rotated]="isGroupOpen('adminSimulacion')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
              stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </span>
        </button>

        <div id="faq-group-admin-simulacion" class="faq-group-content" [class.open]="isGroupOpen('adminSimulacion')">
          <div class="faq-group-inner">
            <article class="faq-item" [class.open]="isQuestionOpen('admin-q1')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q1')"
                [attr.aria-expanded]="isQuestionOpen('admin-q1')" aria-controls="faq-ans-admin-q1">
                <span class="faq-question-text">\xBFC\xF3mo funciona el selector "Ver como" en la barra de navegaci\xF3n?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q1')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q1" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q1')">
                <div class="faq-answer-inner">
                  <p>El selector <strong>"Ver como"</strong> te permite experimentar la interfaz exactamente como la ve
                    otro perfil (por ejemplo, <em>Operador</em> o <em>Directorio</em>), ocultando o mostrando botones y
                    secciones seg\xFAn los permisos asignados a ese rol. Pod\xE9s volver a tu vista completa en cualquier
                    momento seleccionando la opci\xF3n <strong>"Administrador (Actual)"</strong>.</p>
                </div>
              </div>
            </article>

            <article class="faq-item" [class.open]="isQuestionOpen('admin-q2')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q2')"
                [attr.aria-expanded]="isQuestionOpen('admin-q2')" aria-controls="faq-ans-admin-q2">
                <span class="faq-question-text">\xBFAl simular otro rol se modifican mis permisos en el servidor o se
                  altera la base de datos?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q2')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q2" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q2')">
                <div class="faq-answer-inner">
                  <p>No. La simulaci\xF3n de rol es puramente visual en el navegador del administrador. Tu token de
                    seguridad real de Administrador se mantiene intacto y no afecta la seguridad del sistema ni altera
                    las sesiones de otros usuarios conectados.</p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- Admin Categor\xEDa 2: Centro de Notificaciones y Comprobantes Ausentes -->
      <section class="faq-group faq-group-admin">
        <button type="button" class="faq-group-header" (click)="toggleGroup('adminNotificaciones')"
          [attr.aria-expanded]="isGroupOpen('adminNotificaciones')" aria-controls="faq-group-admin-notificaciones">
          <span class="faq-group-title">Centro de Notificaciones y Comprobantes Ausentes</span>
          <span class="faq-chevron" [class.rotated]="isGroupOpen('adminNotificaciones')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
              stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </span>
        </button>

        <div id="faq-group-admin-notificaciones" class="faq-group-content"
          [class.open]="isGroupOpen('adminNotificaciones')">
          <div class="faq-group-inner">
            <article class="faq-item" [class.open]="isQuestionOpen('admin-q3')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q3')"
                [attr.aria-expanded]="isQuestionOpen('admin-q3')" aria-controls="faq-ans-admin-q3">
                <span class="faq-question-text">\xBFQu\xE9 tipo de notificaciones recibe el Administrador en la
                  campana?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q3')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q3" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q3')">
                <div class="faq-answer-inner">
                  <p>La campana de notificaciones alerta sobre eventos del circuito que requieren atenci\xF3n de
                    supervisi\xF3n:</p>
                  <ul>
                    <li><strong>AUSENTE / DOC_NO_ENCONTRADO:</strong> Notificaciones enviadas por operadores cuando
                      buscan una factura, nota o recibo que no existe en el sistema.</li>
                    <li><strong>NC / ND:</strong> Avisos autom\xE1ticos de generaci\xF3n o ingreso de nuevos comprobantes de
                      ajuste.</li>
                  </ul>
                  <p>Pod\xE9s marcarlas como vistas individualmente o presionar <strong>"\u2713 Ver todas"</strong> para vaciar
                    los avisos pendientes.</p>
                </div>
              </div>
            </article>

            <article class="faq-item" [class.open]="isQuestionOpen('admin-q4')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q4')"
                [attr.aria-expanded]="isQuestionOpen('admin-q4')" aria-controls="faq-ans-admin-q4">
                <span class="faq-question-text">\xBFC\xF3mo debo gestionar una alerta de "Documento No Encontrado"?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q4')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q4" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q4')">
                <div class="faq-answer-inner">
                  <p>Al hacer clic en una notificaci\xF3n con la etiqueta roja <strong>AUSENTE</strong>, se abrir\xE1 la
                    ventana de <strong>Reporte de Documento Ausente</strong>, detallando el comprobante solicitado, la
                    fecha y el operador que lo report\xF3. Desde all\xED pod\xE9s presionar <strong>"\u{1F4CB} Copiar datos"</strong>
                    para trasladar la informaci\xF3n al equipo de sistemas o al proceso de carga de comprobantes en la base
                    de datos.</p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- Admin Categor\xEDa 3: Control y Conciliaci\xF3n de Tr\xE1mites -->
      <section class="faq-group faq-group-admin">
        <button type="button" class="faq-group-header" (click)="toggleGroup('adminConciliacion')"
          [attr.aria-expanded]="isGroupOpen('adminConciliacion')" aria-controls="faq-group-admin-conciliacion">
          <span class="faq-group-title">Control y Conciliaci\xF3n de Tr\xE1mites</span>
          <span class="faq-chevron" [class.rotated]="isGroupOpen('adminConciliacion')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
              stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </span>
        </button>

        <div id="faq-group-admin-conciliacion" class="faq-group-content"
          [class.open]="isGroupOpen('adminConciliacion')">
          <div class="faq-group-inner">
            <article class="faq-item" [class.open]="isQuestionOpen('admin-q5')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q5')"
                [attr.aria-expanded]="isQuestionOpen('admin-q5')" aria-controls="faq-ans-admin-q5">
                <span class="faq-question-text">\xBFQu\xE9 impacto tiene la acci\xF3n "Finalizar Tr\xE1mite" sobre un
                  documento?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q5')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q5" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q5')">
                <div class="faq-answer-inner">
                  <p>El bot\xF3n <strong>"Finalizar Tr\xE1mite"</strong> (disponible exclusivamente para Administradores en la
                    cabecera de auditor\xEDa) marca el grupo del documento como conciliado (Estado 2). Al finalizarlo:</p>
                  <ul>
                    <li>Las prestaciones de la grilla pasan autom\xE1ticamente a <strong>solo lectura</strong> para todos
                      los usuarios.</li>
                    <li>En el Historial de Comprobantes, el documento ra\xEDz mostrar\xE1 la insignia verde
                      <strong>"Finalizado"</strong>.</li>
                    <li>Se bloquea cualquier edici\xF3n masiva o individual accidental sobre los d\xE9bitos y refacturaciones.
                    </li>
                  </ul>
                </div>
              </div>
            </article>

            <article class="faq-item" [class.open]="isQuestionOpen('admin-q6')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q6')"
                [attr.aria-expanded]="isQuestionOpen('admin-q6')" aria-controls="faq-ans-admin-q6">
                <span class="faq-question-text">\xBFC\xF3mo puedo reabrir un tr\xE1mite finalizado si se requiere una correcci\xF3n
                  posterior?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q6')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q6" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q6')">
                <div class="faq-answer-inner">
                  <p>Al buscar nuevamente un documento finalizado, el bot\xF3n de acci\xF3n cambiar\xE1 autom\xE1ticamente a
                    <strong>"Reabrir Tr\xE1mite"</strong>. Al hacer clic sobre \xE9l, el estado volver\xE1 a <em>Pendiente de
                      conciliaci\xF3n</em> (Estado 1), restituyendo los permisos de edici\xF3n sobre la grilla para que los
                    operadores puedan aplicar los ajustes necesarios.</p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- Admin Categor\xEDa 4: Tablero de Control y M\xE9tricas Ejecutivas -->
      <section class="faq-group faq-group-admin">
        <button type="button" class="faq-group-header" (click)="toggleGroup('adminTablero')"
          [attr.aria-expanded]="isGroupOpen('adminTablero')" aria-controls="faq-group-admin-tablero">
          <span class="faq-group-title">Tablero de Control y M\xE9tricas Ejecutivas</span>
          <span class="faq-chevron" [class.rotated]="isGroupOpen('adminTablero')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
              stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </span>
        </button>

        <div id="faq-group-admin-tablero" class="faq-group-content" [class.open]="isGroupOpen('adminTablero')">
          <div class="faq-group-inner">
            <article class="faq-item" [class.open]="isQuestionOpen('admin-q7')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q7')"
                [attr.aria-expanded]="isQuestionOpen('admin-q7')" aria-controls="faq-ans-admin-q7">
                <span class="faq-question-text">\xBFQu\xE9 informaci\xF3n estrat\xE9gica proporciona el Tablero de Control
                  (/directorio)?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q7')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q7" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q7')">
                <div class="faq-answer-inner">
                  <p>El Tablero de Control consolida los indicadores clave de rendimiento (KPIs) del circuito de
                    facturaci\xF3n y d\xE9bitos:</p>
                  <ul>
                    <li><strong>Tasa de Recupero Global:</strong> Porcentaje y monto efectivamente recuperado mediante
                      refacturaciones.</li>
                    <li><strong>Volumen Debitado vs. Refacturado:</strong> Comparativas temporales de importes.</li>
                    <li><strong>Ranking de Motivos de D\xE9bito:</strong> Identificaci\xF3n de las principales causas de
                      p\xE9rdida (m\xE9dicas, administrativas o contractuales).</li>
                    <li><strong>Desempe\xF1o de Analistas:</strong> M\xE9tricas operativas por operador y tiempos medios de
                      procesamiento.</li>
                  </ul>
                </div>
              </div>
            </article>

            <article class="faq-item" [class.open]="isQuestionOpen('admin-q8')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q8')"
                [attr.aria-expanded]="isQuestionOpen('admin-q8')" aria-controls="faq-ans-admin-q8">
                <span class="faq-question-text">\xBFC\xF3mo exportar o filtrar los datos en el Tablero de Control?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q8')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q8" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q8')">
                <div class="faq-answer-inner">
                  <p>Pod\xE9s segmentar las m\xE9tricas ejecutivas utilizando la barra superior de filtros por <strong>Rango
                      de Fechas</strong>, <strong>Instituci\xF3n/Financiador</strong>, <strong>Profesional M\xE9dico</strong>
                    o <strong>Analista</strong>. Adem\xE1s, cada gr\xE1fico y tabla de desglose permite profundizar haciendo
                    clic en un motivo espec\xEDfico para ver el detalle de prestaciones afectadas.</p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- Admin Categor\xEDa 5: Telemetr\xEDa y Monitoreo Operativo -->
      <section class="faq-group faq-group-admin">
        <button type="button" class="faq-group-header" (click)="toggleGroup('adminTelemetria')"
          [attr.aria-expanded]="isGroupOpen('adminTelemetria')" aria-controls="faq-group-admin-telemetria">
          <span class="faq-group-title">Monitoreo Operativo y Telemetr\xEDa</span>
          <span class="faq-chevron" [class.rotated]="isGroupOpen('adminTelemetria')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
              stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </span>
        </button>

        <div id="faq-group-admin-telemetria" class="faq-group-content" [class.open]="isGroupOpen('adminTelemetria')">
          <div class="faq-group-inner">
            <article class="faq-item" [class.open]="isQuestionOpen('admin-q9')">
              <button type="button" class="faq-question-button" (click)="toggleQuestion('admin-q9')"
                [attr.aria-expanded]="isQuestionOpen('admin-q9')" aria-controls="faq-ans-admin-q9">
                <span class="faq-question-text">\xBFC\xF3mo monitorea el sistema la actividad y posibles p\xE9rdidas de datos de
                  los operadores?</span>
                <span class="faq-question-chevron" [class.rotated]="isQuestionOpen('admin-q9')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </button>
              <div id="faq-ans-admin-q9" class="faq-answer-wrapper" [class.open]="isQuestionOpen('admin-q9')">
                <div class="faq-answer-inner">
                  <p>El sistema cuenta con un motor de telemetr\xEDa autom\xE1tica y tolerancia a fallos (<em>Store and
                      Forward</em>):</p>
                  <ul>
                    <li>Registra eventos cada vez que un operador intenta cerrar la pesta\xF1a con registros modificados
                      sin guardar (<code>INTENTO_CERRAR_PESTANA_SIN_GUARDAR</code>).</li>
                    <li>Realiza un autoguardado silencioso cada 10 segundos sobre los cambios pendientes.</li>
                    <li>Si el servidor se desconecta moment\xE1neamente, almacena los eventos localmente y los sincroniza
                      en lote apenas se restablece la comunicaci\xF3n.</li>
                  </ul>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </ng-container>
  </main>

  <!-- Pie del Panel con Acci\xF3n Guiada -->
  <footer class="drawer-footer">
    <button type="button" class="btn-restart-tour" (click)="onRestartTour()">
      Volver a ver el recorrido guiado
    </button>
  </footer>
</div>`, styles: ["/* src/app/core/components/help-drawer/help-drawer.component.css */\n.drawer-backdrop {\n  position: fixed;\n  top: 0;\n  left: 0;\n  width: 100vw;\n  height: 100vh;\n  background-color: rgba(15, 23, 42, 0.45);\n  -webkit-backdrop-filter: blur(2px);\n  backdrop-filter: blur(2px);\n  z-index: 1049;\n  opacity: 0;\n  visibility: hidden;\n  transition: opacity 0.3s ease, visibility 0.3s ease;\n}\n.drawer-backdrop.open {\n  opacity: 1;\n  visibility: visible;\n}\n.drawer-container {\n  position: fixed;\n  top: 0;\n  right: 0;\n  height: 100vh;\n  width: 380px;\n  max-width: 92vw;\n  background-color: #ffffff;\n  z-index: 1050;\n  display: flex;\n  flex-direction: column;\n  box-shadow: -6px 0 25px rgba(0, 0, 0, 0.18);\n  transform: translateX(100%);\n  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);\n  box-sizing: border-box;\n}\n.drawer-container.open {\n  transform: translateX(0);\n}\n.drawer-header {\n  padding: 1.25rem 1.5rem;\n  background:\n    linear-gradient(\n      135deg,\n      #1e3a8a 0%,\n      #2563eb 100%);\n  color: #ffffff;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);\n  flex-shrink: 0;\n}\n.drawer-header-title {\n  display: flex;\n  align-items: center;\n  gap: 0.6rem;\n}\n.drawer-header-title .faq-icon {\n  font-size: 1.3rem;\n}\n.drawer-header h2 {\n  margin: 0;\n  font-size: 1.2rem;\n  font-weight: 700;\n  letter-spacing: 0.3px;\n  color: #ffffff;\n}\n.btn-close {\n  background: rgba(255, 255, 255, 0.15);\n  border: none;\n  color: #ffffff;\n  font-size: 1.6rem;\n  width: 34px;\n  height: 34px;\n  border-radius: 50%;\n  cursor: pointer;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  line-height: 1;\n  transition: background-color 0.2s ease, transform 0.2s ease;\n}\n.btn-close:hover {\n  background: rgba(255, 255, 255, 0.3);\n  transform: scale(1.08);\n}\n.drawer-body {\n  flex: 1;\n  padding: 1.5rem;\n  overflow-y: auto;\n  scroll-behavior: smooth;\n}\n.drawer-body::-webkit-scrollbar {\n  width: 6px;\n}\n.drawer-body::-webkit-scrollbar-track {\n  background: #f1f5f9;\n}\n.drawer-body::-webkit-scrollbar-thumb {\n  background: #cbd5e1;\n  border-radius: 3px;\n}\n.drawer-body::-webkit-scrollbar-thumb:hover {\n  background: #94a3b8;\n}\n.faq-group {\n  margin-bottom: 1.25rem;\n}\n.faq-group:last-child {\n  margin-bottom: 0.5rem;\n}\n.faq-group-header {\n  width: 100%;\n  background: none;\n  border: none;\n  border-bottom: 2px solid #e2e8f0;\n  padding: 0.4rem 0.25rem 0.5rem 0.25rem;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  cursor: pointer;\n  text-align: left;\n  transition: border-color 0.2s ease, background-color 0.2s ease;\n  border-radius: 4px 4px 0 0;\n}\n.faq-group-header:hover {\n  border-bottom-color: #2563eb;\n}\n.faq-group-header:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: 2px;\n}\n.faq-group-title {\n  font-size: 1.05rem;\n  font-weight: 700;\n  color: #1e293b;\n  transition: color 0.2s ease;\n}\n.faq-group-header:hover .faq-group-title {\n  color: #2563eb;\n}\n.faq-chevron {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: #64748b;\n  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), color 0.2s ease;\n}\n.faq-group-header:hover .faq-chevron {\n  color: #2563eb;\n}\n.faq-chevron.rotated {\n  transform: rotate(180deg);\n}\n.faq-group-content {\n  display: grid;\n  grid-template-rows: 0fr;\n  transition: grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease;\n  opacity: 0;\n}\n.faq-group-content.open {\n  grid-template-rows: 1fr;\n  opacity: 1;\n}\n.faq-group-inner {\n  overflow: hidden;\n  padding-top: 0.75rem;\n}\n.faq-item {\n  background-color: #f8fafc;\n  border-left: 4px solid #3b82f6;\n  border-radius: 0 8px 8px 0;\n  margin-bottom: 0.65rem;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);\n  transition:\n    transform 0.2s ease,\n    box-shadow 0.2s ease,\n    background-color 0.2s ease;\n  overflow: hidden;\n}\n.faq-item:hover,\n.faq-item.open {\n  background-color: #ffffff;\n  box-shadow: 0 3px 10px rgba(59, 130, 246, 0.12);\n}\n.faq-question-button {\n  width: 100%;\n  background: none;\n  border: none;\n  padding: 0.75rem 0.85rem;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 0.5rem;\n  cursor: pointer;\n  text-align: left;\n  transition: background-color 0.2s ease;\n}\n.faq-question-button:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: -2px;\n}\n.faq-question-text {\n  font-size: 0.92rem;\n  font-weight: 600;\n  color: #1e3a8a;\n  line-height: 1.35;\n  transition: color 0.2s ease;\n}\n.faq-question-button:hover .faq-question-text {\n  color: #2563eb;\n}\n.faq-question-chevron {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: #3b82f6;\n  flex-shrink: 0;\n  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), color 0.2s ease;\n}\n.faq-question-chevron.rotated {\n  transform: rotate(180deg);\n}\n.faq-answer-wrapper {\n  display: grid;\n  grid-template-rows: 0fr;\n  transition: grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.25s ease;\n  opacity: 0;\n}\n.faq-answer-wrapper.open {\n  grid-template-rows: 1fr;\n  opacity: 1;\n}\n.faq-answer-inner {\n  overflow: hidden;\n  padding: 0 0.85rem 0.75rem 0.85rem;\n}\n.faq-answer-inner p {\n  margin: 0;\n  font-size: 0.85rem;\n  line-height: 1.5;\n  color: #475569;\n  border-top: 1px dashed #e2e8f0;\n  padding-top: 0.6rem;\n}\n.faq-answer-inner p + p {\n  border-top: none;\n  margin-top: 0.5rem;\n  padding-top: 0;\n}\n.faq-answer-inner ul {\n  margin: 0.5rem 0 0.25rem 0;\n  padding-left: 1.25rem;\n  font-size: 0.85rem;\n  line-height: 1.5;\n  color: #475569;\n}\n.faq-answer-inner ul li {\n  margin-bottom: 0.35rem;\n}\n.faq-answer-inner code {\n  background: #f1f5f9;\n  color: #0f172a;\n  padding: 0.15rem 0.35rem;\n  border-radius: 4px;\n  font-family: monospace;\n  font-size: 0.82rem;\n  border: 1px solid #e2e8f0;\n}\n.admin-faq-divider {\n  margin: 1.75rem 0 1.25rem 0;\n  padding: 0.75rem 0.9rem;\n  background:\n    linear-gradient(\n      135deg,\n      rgba(79, 70, 229, 0.08) 0%,\n      rgba(147, 51, 234, 0.08) 100%);\n  border: 1px solid rgba(147, 51, 234, 0.25);\n  border-radius: 8px;\n  display: flex;\n  align-items: center;\n  gap: 0.65rem;\n}\n.admin-badge-tag {\n  font-size: 0.7rem;\n  font-weight: 700;\n  letter-spacing: 0.05em;\n  text-transform: uppercase;\n  padding: 0.25rem 0.6rem;\n  border-radius: 9999px;\n  background:\n    linear-gradient(\n      135deg,\n      #4f46e5 0%,\n      #7c3aed 100%);\n  color: #ffffff;\n  box-shadow: 0 1px 3px rgba(124, 58, 237, 0.3);\n  flex-shrink: 0;\n}\n.admin-section-subtitle {\n  font-size: 0.8rem;\n  font-weight: 600;\n  color: #6b21a8;\n  line-height: 1.3;\n}\n.faq-group-admin .faq-group-header {\n  border-bottom-color: rgba(147, 51, 234, 0.25);\n}\n.faq-group-admin .faq-group-header:hover {\n  border-bottom-color: #7c3aed;\n}\n.faq-group-admin .faq-group-title {\n  color: #4c1d95;\n}\n.faq-group-admin .faq-group-header:hover .faq-group-title {\n  color: #7c3aed;\n}\n.faq-group-admin .faq-chevron {\n  color: #7c3aed;\n}\n.faq-group-admin .faq-group-header:hover .faq-chevron {\n  color: #6d28d9;\n}\n.faq-group-admin .faq-item {\n  border-left-color: #7c3aed;\n  background-color: #faf5ff;\n}\n.faq-group-admin .faq-item:hover,\n.faq-group-admin .faq-item.open {\n  background-color: #ffffff;\n  box-shadow: 0 3px 10px rgba(124, 58, 237, 0.12);\n}\n.faq-group-admin .faq-question-text {\n  color: #581c87;\n}\n.faq-group-admin .faq-question-button:hover .faq-question-text {\n  color: #7c3aed;\n}\n.faq-group-admin .faq-question-chevron {\n  color: #7c3aed;\n}\n.drawer-footer {\n  padding: 1rem 1.5rem;\n  background-color: #f8fafc;\n  border-top: 1px solid #e2e8f0;\n  flex-shrink: 0;\n}\n.btn-restart-tour {\n  width: 100%;\n  padding: 0.75rem 1rem;\n  background:\n    linear-gradient(\n      135deg,\n      #2563eb 0%,\n      #1d4ed8 100%);\n  color: #ffffff;\n  border: none;\n  border-radius: 8px;\n  font-size: 0.9rem;\n  font-weight: 600;\n  cursor: pointer;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0.5rem;\n  box-shadow: 0 3px 8px rgba(37, 99, 235, 0.25);\n  transition:\n    background 0.2s ease,\n    transform 0.15s ease,\n    box-shadow 0.2s ease;\n}\n.btn-restart-tour:hover {\n  background:\n    linear-gradient(\n      135deg,\n      #1d4ed8 0%,\n      #1e40af 100%);\n  box-shadow: 0 5px 14px rgba(37, 99, 235, 0.35);\n  transform: translateY(-1px);\n}\n.btn-restart-tour:active {\n  transform: translateY(0);\n  box-shadow: 0 2px 4px rgba(37, 99, 235, 0.2);\n}\n/*# sourceMappingURL=help-drawer.component.css.map */\n"] }]
  }], null, { isOpen: [{ type: Input, args: [{ isSignal: true, alias: "isOpen", required: false }] }], closeDrawer: [{ type: Output, args: ["closeDrawer"] }], startTourRequested: [{ type: Output, args: ["startTourRequested"] }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(HelpDrawerComponent, { className: "HelpDrawerComponent", filePath: "src/app/core/components/help-drawer/help-drawer.component.ts", lineNumber: 13 });
})();
export {
  HelpDrawerComponent
};
//# sourceMappingURL=chunk-WWZSC437.js.map
