// NUEVO ARCHIVO (auditoría): pruebas de la bitácora, reglas de acceso por empresa y exportación.
import { describe, it, expect } from "vitest";
import {
  appendAuditEntry,
  canReadAudit,
  filterAuditEntries,
  toAuditCsv,
  verifyAuditChain,
  visibleAuditEntries,
  GENESIS_HASH,
  type AuditEntry,
  type NewAuditEntry,
} from "./audit-log";

const T0 = new Date("2026-12-08T15:00:00Z");
const T1 = new Date("2026-12-09T16:30:00Z");

const base: NewAuditEntry = {
  empresaId: "comercial-demo",
  sucursal: "Matriz",
  actorId: "u-cajero",
  actorName: "Luis Vera",
  area: "Caja",
  action: "crear",
  target: "Cierre de caja 001",
  detail: "Sin diferencias",
};

async function buildLog(): Promise<AuditEntry[]> {
  let log: AuditEntry[] = [];
  log = await appendAuditEntry(log, base, T0);
  log = await appendAuditEntry(log, { ...base, empresaId: "otro-negocio", sucursal: null, area: "Bodega", target: "Ajuste de stock" }, T1);
  log = await appendAuditEntry(log, { ...base, action: "aprobar", area: "Auditorías", target: "Hallazgo 12", detail: "Cerrada" }, T1);
  return log;
}

describe("Bitácora encadenada", () => {
  it("la primera entrada apunta al hash génesis y las siguientes se enlazan", async () => {
    const log = await buildLog();
    expect(log[0]!.prevHash).toBe(GENESIS_HASH);
    expect(log[1]!.prevHash).toBe(log[0]!.hash);
    expect(log[2]!.seq).toBe(3);
  });

  it("no modifica el arreglo original al agregar", async () => {
    const first = await appendAuditEntry([], base, T0);
    const second = await appendAuditEntry(first, base, T1);
    expect(first).toHaveLength(1);
    expect(second).toHaveLength(2);
  });

  it("verifica una bitácora íntegra", async () => {
    const result = await verifyAuditChain(await buildLog());
    expect(result).toEqual({ ok: true, length: 3 });
  });

  it("detecta una entrada cuyo contenido fue alterado", async () => {
    const log = await buildLog();
    const tampered = log.map((e, i) => (i === 1 ? { ...e, detail: "Dato cambiado" } : e));
    const result = await verifyAuditChain(tampered);
    expect(result).toMatchObject({ ok: false, brokenAt: 1 });
    expect(result.ok === false && result.reason).toMatch(/modificado/);
  });

  it("detecta una entrada eliminada del medio", async () => {
    const log = await buildLog();
    const result = await verifyAuditChain([log[0]!, log[2]!]);
    expect(result.ok).toBe(false);
  });

  it("rechaza entradas sin objetivo", async () => {
    await expect(appendAuditEntry([], { ...base, target: "   " }, T0)).rejects.toThrow(/objetivo/);
  });

  it("una bitácora vacía es válida", async () => {
    expect(await verifyAuditChain([])).toEqual({ ok: true, length: 0 });
  });
});

describe("Acceso por empresa", () => {
  const admin = { role: "administrador" as const, active: true, canAudit: true };
  const auditorDemo = { role: "auditor" as const, active: true, canAudit: true, empresaIds: ["comercial-demo"] };
  const auditorSinEmpresas = { role: "auditor" as const, active: true, canAudit: true, empresaIds: [] };
  const vendedor = { role: "vendedor" as const, active: true, canAudit: false };
  const mesero = { role: "mesero" as const, active: true, canAudit: true, empresaIds: ["comercial-demo"] };
  const meseroSinArea = { role: "mesero" as const, active: true, canAudit: false, empresaIds: ["comercial-demo"] };

  it("el administrador consulta todas las empresas", () => {
    expect(canReadAudit(admin, "comercial-demo")).toBe(true);
    expect(canReadAudit(admin, "otro-negocio")).toBe(true);
  });

  it("el auditor solo consulta las empresas asignadas", () => {
    expect(canReadAudit(auditorDemo, "comercial-demo")).toBe(true);
    expect(canReadAudit(auditorDemo, "otro-negocio")).toBe(false);
  });

  it("un auditor sin empresas asignadas no ve nada", () => {
    expect(canReadAudit(auditorSinEmpresas, "comercial-demo")).toBe(false);
  });

  it("otros roles y cuentas desactivadas no consultan auditoría", () => {
    expect(canReadAudit(vendedor, "comercial-demo")).toBe(false);
    expect(canReadAudit({ ...auditorDemo, active: false }, "comercial-demo")).toBe(false);
    expect(canReadAudit({ ...admin, active: false }, "comercial-demo")).toBe(false);
    expect(canReadAudit(null, "comercial-demo")).toBe(false);
  });

  it("el mesero con área de auditoría consulta solo sus empresas; sin el área, nada", () => {
    expect(canReadAudit(mesero, "comercial-demo")).toBe(true);
    expect(canReadAudit(mesero, "otro-negocio")).toBe(false);
    expect(canReadAudit(meseroSinArea, "comercial-demo")).toBe(false);
  });

  it("visibleAuditEntries oculta los registros de otras empresas", async () => {
    const log = await buildLog();
    const visible = visibleAuditEntries(auditorDemo, log);
    expect(visible.every((e) => e.empresaId === "comercial-demo")).toBe(true);
    expect(visible).toHaveLength(2);
    expect(visibleAuditEntries(admin, log)).toHaveLength(3);
  });
});

describe("Filtros y exportación", () => {
  it("filtra por empresa, acción y rango de fechas", async () => {
    const log = await buildLog();
    expect(filterAuditEntries(log, { empresaId: "otro-negocio" })).toHaveLength(1);
    expect(filterAuditEntries(log, { action: "aprobar" })).toHaveLength(1);
    expect(filterAuditEntries(log, { from: "2026-12-09", to: "2026-12-09" })).toHaveLength(2);
    expect(filterAuditEntries(log, { from: "2026-12-10" })).toHaveLength(0);
  });

  it("el CSV tiene encabezado, BOM y escapa comas y comillas", async () => {
    const log = await appendAuditEntry([], { ...base, detail: 'Dijo "ok", revisar' }, T0);
    const csv = toAuditCsv(log);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Fecha,Empresa,Sucursal");
    expect(csv).toContain('"Dijo ""ok"", revisar"');
  });
});
