// NUEVO ARCHIVO (auditoría): los registros de ejemplo deben tener cadena válida y cubrir los dos negocios.
import { describe, it, expect } from "vitest";
import { DEMO_AUDIT_ENTRIES } from "./audit-demo";
import { verifyAuditChain } from "./audit-log";

describe("Registros de ejemplo de la bitácora", () => {
  it("tienen cadena de hash válida", async () => {
    expect(await verifyAuditChain(DEMO_AUDIT_ENTRIES)).toEqual({ ok: true, length: DEMO_AUDIT_ENTRIES.length });
  });

  it("cubren dos empresas y dos sucursales", () => {
    expect(new Set(DEMO_AUDIT_ENTRIES.map((e) => e.empresaId))).toEqual(new Set(["comercial-demo", "ferreteria-demo"]));
    expect(new Set(DEMO_AUDIT_ENTRIES.map((e) => e.sucursal))).toEqual(new Set(["Matriz", "Norte"]));
  });
});
