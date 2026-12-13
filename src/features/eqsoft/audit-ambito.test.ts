// NUEVO ARCHIVO (auditoría): ámbito de las auditorías y compatibilidad de la cadena de hash.
import { describe, it, expect } from "vitest";
import {
  appendAuditEntry,
  etiquetaEmpresaAuditoria,
  filterAuditEntries,
  scopeLabel,
  toAuditCsv,
  verifyAuditChain,
  type AuditEntry,
} from "./audit-log";

const base = { empresaId: "comercial-demo", sucursal: "Matriz", actorId: "u-admin", actorName: "Andrea", area: "Caja", action: "auditoria" as const, target: "Cierre", detail: "ok" };

describe("Ámbito de auditoría", () => {
  it("las entradas sin ámbito se muestran como General", () => {
    expect(scopeLabel(undefined)).toBe("General");
    expect(scopeLabel("restaurante")).toBe("Restaurante");
  });

  it("la cadena con y sin ámbito se verifica", async () => {
    let log: AuditEntry[] = [];
    log = await appendAuditEntry(log, base, new Date("2026-12-09T10:00:00Z"));
    log = await appendAuditEntry(log, { ...base, ambito: "restaurante" }, new Date("2026-12-09T11:00:00Z"));
    expect(await verifyAuditChain(log)).toEqual({ ok: true, length: 2 });
  });

  it("cambiar el ámbito de una entrada rompe la cadena", async () => {
    let log: AuditEntry[] = [];
    log = await appendAuditEntry(log, { ...base, ambito: "restaurante" }, new Date("2026-12-09T10:00:00Z"));
    const tampered: AuditEntry[] = [{ ...log[0]!, ambito: "general" }];
    expect((await verifyAuditChain(tampered)).ok).toBe(false);
  });

  it("el filtro separa generales y restaurante", async () => {
    let log: AuditEntry[] = [];
    log = await appendAuditEntry(log, base, new Date("2026-12-09T10:00:00Z"));
    log = await appendAuditEntry(log, { ...base, ambito: "restaurante" }, new Date("2026-12-09T11:00:00Z"));
    expect(filterAuditEntries(log, { ambito: "general" })).toHaveLength(1);
    expect(filterAuditEntries(log, { ambito: "restaurante" })).toHaveLength(1);
    expect(filterAuditEntries(log, {})).toHaveLength(2);
  });

  it("el CSV incluye la columna Ámbito", async () => {
    const log = await appendAuditEntry([], { ...base, ambito: "restaurante" }, new Date("2026-12-09T10:00:00Z"));
    const csv = toAuditCsv(log);
    expect(csv.split("\n")[0]).toContain("Área,Ámbito,Acción");
    expect(csv).toContain(",Restaurante,");
  });
});

import { diffDataChanges } from "./audit-log";

describe("Cambios automáticos del restaurante", () => {
  it("las mesas y pedidos quedan con ámbito Restaurante", () => {
    const prev = { restaurantOrders: [] as Record<string, unknown>[], restaurantTables: [] as Record<string, unknown>[] };
    const next = { restaurantOrders: [{ id: "o1", number: "P-1", status: "Abierto" }], restaurantTables: [] };
    expect(diffDataChanges(prev, next)).toEqual([
      { area: "Restaurante · Pedidos", action: "crear", target: "P-1", detail: "Registro añadido", ambito: "restaurante" },
    ]);
  });

  it("los cambios de productos no llevan ámbito", () => {
    const prev = { products: [] as Record<string, unknown>[] };
    const next = { products: [{ id: "p1", code: "PRD-9" }] };
    const [change] = diffDataChanges(prev, next);
    expect(change).not.toHaveProperty("ambito");
  });
});

describe("Nombre del negocio en auditorías del restaurante", () => {
  it("el restaurante de COMERCIAL DEMO se muestra como El buen comer", () => {
    expect(etiquetaEmpresaAuditoria("comercial-demo", "restaurante", "COMERCIAL DEMO")).toBe("El buen comer");
  });

  it("una auditoría de restaurante en otra empresa conserva el nombre de la empresa", () => {
    expect(etiquetaEmpresaAuditoria("ferreteria-demo", "restaurante", "FERRETERÍA DEMO")).toBe("FERRETERÍA DEMO · Restaurante");
  });

  it("sin ámbito se muestra el nombre de la empresa", () => {
    expect(etiquetaEmpresaAuditoria("comercial-demo", undefined, "COMERCIAL DEMO")).toBe("COMERCIAL DEMO");
  });
});
