// NUEVO ARCHIVO (auditoría): prueba de punta a punta de la bitácora conectada a los proveedores reales.
import { render, act } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import { AuthProvider, useAuth } from "./auth";
import { AuditProvider, useAudit } from "./audit-store";
import { verifyAuditChain, visibleAuditEntries, type AuditEntry } from "./audit-log";
import { DEMO_AUDIT_ENTRIES } from "./audit-demo";

let audit: ReturnType<typeof useAudit> | null = null;
let auth: ReturnType<typeof useAuth> | null = null;

function Probe() {
  audit = useAudit();
  auth = useAuth();
  return null;
}

const KEY = "eqsoft-audit-v1";
const pause = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? "[]") as AuditEntry[];

// Espera fuera de act(): las escrituras son asíncronas (hash) y React debe procesarlas.
async function until(n: number) {
  for (let i = 0; i < 150 && stored().length < n; i++) await pause();
}

function mount() {
  return render(
    <AuthProvider>
      <AuditProvider>
        <Probe />
      </AuditProvider>
    </AuthProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  audit = null;
  auth = null;
});

describe("Bitácora conectada a la app", () => {
  it("registra inicio, acciones y cierre de sesión con cadena íntegra", async () => {
    mount();
    await pause(80); // hidratación

    let error: string | null = "pendiente";
    await act(async () => {
      error = await auth!.login("admin", "admin123", "staff");
    });
    expect(error).toBeNull();
    await until(DEMO_AUDIT_ENTRIES.length + 1);

    act(() => {
      audit!.record({ area: "Productos", action: "crear", target: "Arroz" });
      audit!.record({ area: "Productos", action: "editar", target: "Arroz" });
    });
    await until(DEMO_AUDIT_ENTRIES.length + 3);

    act(() => auth!.logout());
    await until(DEMO_AUDIT_ENTRIES.length + 4);

    const log = stored();
    const nuevos = log.slice(DEMO_AUDIT_ENTRIES.length);
    expect(nuevos.map((e) => e.action)).toEqual(["iniciar_sesion", "crear", "editar", "cerrar_sesion"]);
    expect(nuevos[0]!.actorName).toBe("Andrea Molina");
    expect(nuevos[3]!.actorName).toBe("Andrea Molina");
    expect(await verifyAuditChain(log)).toEqual({ ok: true, length: DEMO_AUDIT_ENTRIES.length + 4 });
  });

  it("no registra un inicio de sesión al restaurar una sesión existente", async () => {
    localStorage.setItem("eqsoft-session-v1", JSON.stringify("u-admin"));
    mount();
    await pause(120);
    expect(stored().slice(DEMO_AUDIT_ENTRIES.length)).toEqual([]);
  });

  it("sin proveedor, record no hace nada y no falla", () => {
    function Lonely() {
      audit = useAudit();
      return null;
    }
    render(<Lonely />);
    expect(audit).not.toBeNull();
    expect(() => audit!.record({ area: "x", action: "crear", target: "y" })).not.toThrow();
    expect(audit!.ready).toBe(false);
  });

  it("un navegador antiguo recibe la cuenta de auditor y la de mesero una sola vez", async () => {
    localStorage.setItem(
      "eqsoft-users-v1",
      JSON.stringify([{ id: "u-admin", username: "admin", password: "admin123", name: "Andrea", role: "administrador", areas: [], active: true }]),
    );
    mount();
    // La migración calcula el hash de las contraseñas (PBKDF2), así que tarda más que una espera fija.
    for (let i = 0; i < 100 && localStorage.getItem("eqsoft-seed-auditor-v1") !== "true"; i++) await pause(100);
    const roles = (JSON.parse(localStorage.getItem("eqsoft-users-v1") ?? "[]") as { role: string }[]).map((u) => u.role);
    expect(roles).toContain("auditor");
    expect(roles).toContain("mesero");
    expect(localStorage.getItem("eqsoft-seed-auditor-v1")).toBe("true");
  });

  it("si el administrador eliminó el auditor, no vuelve a aparecer", async () => {
    localStorage.setItem("eqsoft-seed-auditor-v1", "true");
    localStorage.setItem(
      "eqsoft-users-v1",
      JSON.stringify([
        { id: "u-admin", username: "admin", password: "admin123", name: "Andrea", role: "administrador", areas: [], active: true },
        { id: "u-mesero", username: "mesero", password: "mesero123", name: "Pedro", role: "mesero", areas: [], active: true },
      ]),
    );
    mount();
    await pause(150);
    const roles = (JSON.parse(localStorage.getItem("eqsoft-users-v1") ?? "[]") as { role: string }[]).map((u) => u.role);
    expect(roles).not.toContain("auditor");
  });

  it("el mesero de un navegador antiguo recibe la empresa de cabecera, sin pisar una asignación del administrador", async () => {
    localStorage.setItem(
      "eqsoft-users-v1",
      JSON.stringify([
        { id: "u-admin", username: "admin", password: "admin123", name: "Andrea", role: "administrador", areas: [], active: true },
        { id: "u-mesero", username: "mesero", password: "mesero123", name: "Pedro", role: "mesero", areas: [], active: true },
        { id: "u-mesero2", username: "mesero2", password: "mesero456", name: "Ana", role: "mesero", areas: [], active: true, empresaIds: ["ferreteria-demo"] },
      ]),
    );
    mount();
    for (let i = 0; i < 100 && localStorage.getItem("eqsoft-seed-mesero-scope-v1") !== "true"; i++) await pause(100);
    const users = JSON.parse(localStorage.getItem("eqsoft-users-v1") ?? "[]") as { id: string; empresaIds?: string[] }[];
    expect(users.find((u) => u.id === "u-mesero")?.empresaIds).toEqual(["comercial-demo"]);
    expect(users.find((u) => u.id === "u-mesero2")?.empresaIds).toEqual(["ferreteria-demo"]);
  });

  it("una nota manual de auditoría se guarda con cadena válida y la ve el mesero asignado", async () => {
    mount();
    await pause(80);
    let error: string | null = "pendiente";
    await act(async () => {
      error = await auth!.login("admin", "admin123", "staff");
    });
    expect(error).toBeNull();
    // Espera el registro del inicio de sesión para que la nota quede al final de la bitácora.
    for (let i = 0; i < 150 && stored().length < DEMO_AUDIT_ENTRIES.length + 1; i++) await pause();
    act(() => {
      audit!.record({ area: "Caja", action: "auditoria", target: "Cierre del 10/12", detail: "Faltante de USD 2.00" });
    });
    for (let i = 0; i < 150 && stored().length < DEMO_AUDIT_ENTRIES.length + 2; i++) await pause();
    const log = stored();
    const nota = log[log.length - 1]!;
    expect(nota.action).toBe("auditoria");
    expect(nota.detail).toBe("Faltante de USD 2.00");
    expect(nota.actorName).toBe("Andrea Molina");
    expect(await verifyAuditChain(log)).toEqual({ ok: true, length: log.length });

    const mesero = { role: "mesero" as const, active: true, canAudit: true, empresaIds: ["comercial-demo"] };
    expect(visibleAuditEntries(mesero, log)).toContainEqual(nota);
  });
});
