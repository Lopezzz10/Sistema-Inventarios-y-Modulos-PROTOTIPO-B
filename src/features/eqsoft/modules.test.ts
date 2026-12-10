// NUEVO ARCHIVO: interruptor de módulos (RNF-06) y pruebas de regresión.
import { describe, expect, it } from "vitest";
import {
  MODULES,
  defaultModuleState,
  isMenuLabelEnabled,
  isModuleEnabled,
  isSlugEnabled,
  moduleForSlug,
  sanitizeModuleState,
  setModuleEnabled,
} from "./modules";
import {
  authorizeInvoice,
  initialData,
  openCashRegister,
  openCashSession,
  registerCashMovement,
  activeInvoices,
} from "./model";

const desactivables = MODULES.filter((m) => !m.core);
const nucleo = MODULES.filter((m) => m.core).map((m) => m.key);

describe("Estado de módulos", () => {
  it("por defecto todos los módulos están activos", () => {
    const state = defaultModuleState();
    expect(MODULES.every((m) => isModuleEnabled(state, m.key))).toBe(true);
  });

  it("el núcleo es Inicio, Productos, Ventas y Usuarios; los demás son desactivables", () => {
    expect(nucleo.sort()).toEqual(["inicio", "productos", "usuarios", "ventas"]);
    expect(desactivables.map((m) => m.name).sort()).toEqual(
      ["Contabilidad", "Extras", "Menú Digital", "Producción", "Recursos Humanos", "Reporte ATS", "Respaldo", "Restaurante", "Tesorería"].sort(),
    );
  });

  it("solo el administrador puede desactivar o activar", () => {
    const state = defaultModuleState();
    expect(() => setModuleEnabled(state, "restaurante", false, "vendedor")).toThrow("Solo el administrador");
    expect(() => setModuleEnabled(state, "restaurante", false)).toThrow("Solo el administrador");
    expect(setModuleEnabled(state, "restaurante", false, "administrador")["restaurante"]).toBe(false);
  });

  it("un módulo de núcleo no se puede desactivar", () => {
    const state = defaultModuleState();
    for (const key of nucleo) {
      expect(() => setModuleEnabled(state, key, false, "administrador")).toThrow("núcleo");
    }
  });

  it("datos guardados corruptos vuelven a valores válidos y el núcleo queda activo", () => {
    expect(sanitizeModuleState("basura")).toEqual(defaultModuleState());
    const limpio = sanitizeModuleState({ restaurante: false, ventas: false, extras: "no", productos: false });
    expect(limpio["restaurante"]).toBe(false);
    expect(limpio["ventas"]).toBe(true);
    expect(limpio["productos"]).toBe(true);
    expect(limpio["extras"]).toBe(true);
  });
});

describe("Menú y rutas según módulos activos", () => {
  it("desactivar Restaurante lo quita del menú y de sus rutas", () => {
    const state = setModuleEnabled(defaultModuleState(), "restaurante", false, "administrador");
    expect(isMenuLabelEnabled(state, "Restaurante")).toBe(false);
    expect(isSlugEnabled(state, "restaurante")).toBe(false);
    expect(isSlugEnabled(state, "restaurante-cobrar")).toBe(false);
    expect(isSlugEnabled(state, "restaurante-mesas")).toBe(false);
  });

  it("desactivar Restaurante no toca Facturar ni Cierre de caja", () => {
    const state = setModuleEnabled(defaultModuleState(), "restaurante", false, "administrador");
    expect(isSlugEnabled(state, "ventas-facturar")).toBe(true);
    expect(isSlugEnabled(state, "ventas-cierre")).toBe(true);
  });

  it("cada ruta de un módulo pertenece a ese módulo", () => {
    for (const m of desactivables) {
      for (const slug of m.routes) expect(moduleForSlug(slug)?.key).toBe(m.key);
    }
  });

  it("las rutas no asignadas a ningún módulo siguen disponibles", () => {
    const state = defaultModuleState();
    expect(isSlugEnabled(state, "configuracion-parametros")).toBe(true);
    expect(isSlugEnabled(state, "configuracion-modulos")).toBe(true);
  });
});

describe("Regresión: desactivar cada módulo no rompe Ventas, Productos ni Caja", () => {
  for (const m of desactivables) {
    it(`con ${m.name} desactivado, Facturar, Caja y Productos siguen funcionando`, () => {
      // Estado con el módulo apagado: las rutas núcleo deben seguir abiertas.
      const state = setModuleEnabled(defaultModuleState(), m.key, false, "administrador");
      expect(isSlugEnabled(state, "ventas-facturar")).toBe(true);
      expect(isSlugEnabled(state, "ventas-apertura")).toBe(true);
      expect(isSlugEnabled(state, "ventas-cierre")).toBe(true);
      expect(isSlugEnabled(state, "ventas-movimientos")).toBe(true);
      expect(isSlugEnabled(state, "productos")).toBe(true);

      // Flujo de negocio: abrir caja, movimiento, facturar en efectivo y cerrar.
      let data = openCashRegister(initialData, "Luis Vera", 50);
      const session = openCashSession(data)!;
      data = registerCashMovement(data, { tipo: "Retiro", monto: 20, motivo: "pago a mensajero", responsable: "Luis Vera" });
      const antes = activeInvoices(data).length;
      data = authorizeInvoice(data, [{ productId: "p1", quantity: 1 }], "Consumidor final", "Luis Vera", {
        paymentMethod: "Efectivo",
        cashSessionId: session.id,
      });
      expect(activeInvoices(data).length).toBe(antes + 1);
    });
  }
});
