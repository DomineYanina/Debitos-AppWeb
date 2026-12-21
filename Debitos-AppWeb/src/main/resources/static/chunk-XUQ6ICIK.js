import {
  BehaviorSubject,
  Injectable,
  setClassMetadata,
  ɵɵdefineInjectable
} from "./chunk-CJT2CWFS.js";

// src/app/core/services/theme.service.ts
var THEME_STORAGE_KEY = "debitos_theme";
var ThemeService = class _ThemeService {
  mediaQuery = null;
  mediaListener = null;
  themeSubject;
  theme$;
  resolvedThemeSubject;
  resolvedTheme$;
  constructor() {
    const saved = this.obtenerTemaGuardado();
    const initialTheme = saved || "auto";
    this.themeSubject = new BehaviorSubject(initialTheme);
    this.theme$ = this.themeSubject.asObservable();
    const initialResolved = this.resolverTema(initialTheme);
    this.resolvedThemeSubject = new BehaviorSubject(initialResolved);
    this.resolvedTheme$ = this.resolvedThemeSubject.asObservable();
    this.iniciarEscuchaSistema();
    this.aplicarAlDom(initialResolved);
  }
  ngOnDestroy() {
    if (this.mediaQuery && this.mediaListener) {
      if (typeof this.mediaQuery.removeEventListener === "function") {
        this.mediaQuery.removeEventListener("change", this.mediaListener);
      } else if (typeof this.mediaQuery.removeListener === "function") {
        this.mediaQuery.removeListener(this.mediaListener);
      }
    }
  }
  getTheme() {
    return this.themeSubject.value;
  }
  getResolvedTheme() {
    return this.resolvedThemeSubject.value;
  }
  setTheme(theme) {
    if (theme !== "light" && theme !== "dark" && theme !== "auto") {
      theme = "auto";
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (e) {
      console.warn("No se pudo persistir la preferencia de tema en localStorage:", e);
    }
    this.themeSubject.next(theme);
    const resolved = this.resolverTema(theme);
    this.resolvedThemeSubject.next(resolved);
    this.aplicarAlDom(resolved);
  }
  toggleTheme() {
    const actual = this.getTheme();
    let siguiente = "light";
    if (actual === "light") {
      siguiente = "dark";
    } else if (actual === "dark") {
      siguiente = "auto";
    } else {
      siguiente = "light";
    }
    this.setTheme(siguiente);
  }
  getLabel(theme) {
    const t = theme || this.getTheme();
    switch (t) {
      case "light":
        return "Claro";
      case "dark":
        return "Oscuro";
      case "auto":
        return "Autom\xE1tico (Sistema)";
      default:
        return "Autom\xE1tico";
    }
  }
  getIcon(theme) {
    const t = theme || this.getTheme();
    switch (t) {
      case "light":
        return "\u2600\uFE0F";
      case "dark":
        return "\u{1F319}";
      case "auto":
        return "\u{1F4BB}";
      default:
        return "\u{1F4BB}";
    }
  }
  obtenerTemaGuardado() {
    try {
      const valor = localStorage.getItem(THEME_STORAGE_KEY);
      if (valor === "light" || valor === "dark" || valor === "auto") {
        return valor;
      }
    } catch {
    }
    return null;
  }
  resolverTema(theme) {
    if (theme === "dark")
      return "dark";
    if (theme === "light")
      return "light";
    if (typeof window !== "undefined" && window.matchMedia) {
      try {
        const matchesDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        return matchesDark ? "dark" : "light";
      } catch {
        return "light";
      }
    }
    return "light";
  }
  iniciarEscuchaSistema() {
    if (typeof window !== "undefined" && window.matchMedia) {
      try {
        this.mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        this.mediaListener = (e) => {
          if (this.themeSubject.value === "auto") {
            const nuevoResolved = e.matches ? "dark" : "light";
            this.resolvedThemeSubject.next(nuevoResolved);
            this.aplicarAlDom(nuevoResolved);
          }
        };
        if (typeof this.mediaQuery.addEventListener === "function") {
          this.mediaQuery.addEventListener("change", this.mediaListener);
        } else if (typeof this.mediaQuery.addListener === "function") {
          this.mediaQuery.addListener(this.mediaListener);
        }
      } catch (e) {
        console.warn("No se pudo suscribir a cambios de prefers-color-scheme:", e);
      }
    }
  }
  aplicarAlDom(resolved) {
    if (typeof document === "undefined" || !document.documentElement)
      return;
    if (resolved === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }
  static \u0275fac = function ThemeService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _ThemeService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _ThemeService, factory: _ThemeService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(ThemeService, [{
    type: Injectable,
    args: [{
      providedIn: "root"
    }]
  }], () => [], null);
})();

export {
  ThemeService
};
//# sourceMappingURL=chunk-XUQ6ICIK.js.map
