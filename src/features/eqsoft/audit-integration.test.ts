// NUEVO ARCHIVO (auditoría): comprueba que la bitácora está enlazada con rutas, menú y permisos.
import { describe, it, expect } from "vitest";
import { customScreens, tableScreens } from "./screens";
import { guardForPath, canAccess, SEED_USERS } from "./auth";
import { connectedScreens } from "./connected-screens";

describe("Integración de Auditorías", () => {
  it("/modulo/auditorias abre la pantalla real, no la tabla fija", () => {
    expect(customScreens["auditorias"]).toBeDefined();
    expect(tableScreens["auditorias"]).toBeUndefined();
    expect(connectedScreens["auditorias"]).toBeUndefined();
  });

  it("la ruta exige el permiso de auditoría", () => {
    expect(guardForPath("/modulo/auditorias")).toBe("auditoria");
    const auditor = SEED_USERS.find((u) => u.role === "auditor")!;
    const cajero = SEED_USERS.find((u) => u.role === "vendedor")!;
    expect(canAccess(auditor, guardForPath("/modulo/auditorias"))).toBe(true);
    expect(canAccess(cajero, guardForPath("/modulo/auditorias"))).toBe(false);
  });
});
