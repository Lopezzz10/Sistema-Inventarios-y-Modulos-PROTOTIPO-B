// NUEVO ARCHIVO (auditoría): el mesero consulta la bitácora solo de sus propias acciones.
import { describe, it, expect } from "vitest";
import { visibleAuditEntries, type AuditEntry, type AuditViewer } from "./audit-log";

const entry = (seq: number, actorId: string, empresaId = "comercial-demo"): AuditEntry =>
  ({
    seq,
    at: "2026-12-09T10:00:00.000Z",
    empresaId,
    sucursal: "Matriz",
    actorId,
    actorName: actorId,
    area: "Restaurante",
    action: "editar",
    target: "Mesa 1",
    detail: "",
    prevHash: "0",
    hash: String(seq),
  }) as AuditEntry;

const log = [entry(1, "u-mesero"), entry(2, "u-admin"), entry(3, "u-mesero"), entry(4, "u-cajero")];

const mesero: AuditViewer = { role: "mesero", active: true, canAudit: true, id: "u-mesero", empresaIds: ["comercial-demo"] };
const auditor: AuditViewer = { role: "auditor", active: true, canAudit: true, id: "u-auditor", empresaIds: ["comercial-demo"] };
const admin: AuditViewer = { role: "administrador", active: true, canAudit: true, id: "u-admin" };

describe("Mesero: solo sus propias acciones en la auditoría", () => {
  it("el mesero ve únicamente las entradas que él generó", () => {
    expect(visibleAuditEntries(mesero, log).map((e) => e.seq)).toEqual([1, 3]);
  });

  it("el auditor sigue viendo todas las entradas de sus empresas", () => {
    expect(visibleAuditEntries(auditor, log)).toHaveLength(4);
  });

  it("el administrador sigue viendo todo", () => {
    expect(visibleAuditEntries(admin, log)).toHaveLength(4);
  });

  it("el mesero sin id no ve nada", () => {
    expect(visibleAuditEntries({ ...mesero, id: undefined }, log)).toEqual([]);
  });

  it("el mesero ve las auditorías manuales del restaurante de sus empresas", () => {
    const manual = { ...entry(6, "u-admin"), action: "auditoria" as const, ambito: "restaurante" };
    expect(visibleAuditEntries(mesero, [manual]).map((e) => e.seq)).toEqual([6]);
  });

  it("el mesero no ve auditorías generales de otros usuarios", () => {
    const general = { ...entry(7, "u-admin"), action: "auditoria" as const };
    expect(visibleAuditEntries(mesero, [general])).toEqual([]);
  });

  it("el mesero no ve cambios automáticos de restaurante hechos por otros", () => {
    const cambio = { ...entry(8, "u-admin"), ambito: "restaurante" };
    expect(visibleAuditEntries(mesero, [cambio])).toEqual([]);
  });

  it("el mesero tampoco ve entradas de empresas no asignadas", () => {
    const otra = [entry(5, "u-mesero", "ferreteria-demo")];
    expect(visibleAuditEntries(mesero, otra)).toEqual([]);
  });
});
