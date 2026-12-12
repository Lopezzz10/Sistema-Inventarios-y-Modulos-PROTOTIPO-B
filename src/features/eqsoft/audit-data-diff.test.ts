// NUEVO ARCHIVO (auditoría): pruebas del registro centralizado de cambios de datos.
import { describe, it, expect } from "vitest";
import { AUDIT_ACTIONS, diffDataChanges } from "./audit-log";

const base = {
  products: [{ id: "p1", code: "PRD-001", name: "Laptop", price: 850, status: "Activo" }],
  customers: [],
  invoices: [{ id: "f1", number: "001-001-000000125", status: "Emitida", total: 100 }],
  expenseCategories: ["Servicios"],
};

describe("diffDataChanges", () => {
  it("sin cambios no genera registros", () => {
    expect(diffDataChanges(base, structuredClone(base))).toEqual([]);
  });

  it("detecta alta de cliente como crear", () => {
    const next = { ...base, customers: [{ id: "c1", name: "Ana Pérez", document: "1712345678" }] };
    expect(diffDataChanges(base, next)).toEqual([
      { area: "Clientes", action: "crear", target: "Ana Pérez", detail: "Registro añadido" },
    ]);
  });

  it("detecta edición de precio y muestra solo nombres de campos", () => {
    const next = { ...base, products: [{ ...base.products[0]!, price: 900 }] };
    const [change] = diffDataChanges(base, next);
    expect(change).toMatchObject({ area: "Productos", action: "editar", target: "PRD-001", detail: "Campos: price" });
    expect(change!.detail).not.toContain("900");
  });

  it("registra transiciones de estado de facturas, por ejemplo anulación", () => {
    const next = { ...base, invoices: [{ ...base.invoices[0]!, status: "Anulada" }] };
    const [change] = diffDataChanges(base, next);
    expect(change).toMatchObject({ area: "Ventas · Facturas", action: "editar", target: "001-001-000000125" });
    expect(change!.detail).toContain("Estado: Emitida → Anulada");
  });

  it("detecta eliminaciones", () => {
    const next = { ...base, products: [] };
    expect(diffDataChanges(base, next)).toEqual([
      { area: "Productos", action: "eliminar", target: "PRD-001", detail: "Registro eliminado" },
    ]);
  });

  it("detecta categorías de gastos añadidas y eliminadas", () => {
    const next = { ...base, expenseCategories: ["Arriendo"] };
    const changes = diffDataChanges(base, next);
    expect(changes.map((c) => c.action).sort()).toEqual(["crear", "eliminar"]);
  });

  it("el intento fallido de inicio de sesión es una acción válida", () => {
    expect(AUDIT_ACTIONS).toContain("intento_fallido");
  });
});
