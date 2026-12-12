// NUEVO ARCHIVO (auditoría): pruebas del rol auditor de solo lectura y de las empresas asignadas.
import { describe, it, expect } from "vitest";
import { SEED_USERS, canAccess, grantsAuditArea, guardForLabel, isReadOnlyUser, nombresDeEmpresas, permissionsOf } from "./auth";

const auditor = SEED_USERS.find((u) => u.role === "auditor")!;
const admin = SEED_USERS.find((u) => u.role === "administrador")!;
const cajero = SEED_USERS.find((u) => u.role === "vendedor")!;

describe("Auditor de solo lectura", () => {
  it("solo la cuenta de auditor es de solo lectura", () => {
    expect(isReadOnlyUser(auditor)).toBe(true);
    expect(isReadOnlyUser(admin)).toBe(false);
    expect(isReadOnlyUser(cajero)).toBe(false);
    expect(isReadOnlyUser(null)).toBe(false);
  });

  it("el auditor solo tiene acceso al área de auditoría", () => {
    expect(permissionsOf(auditor)).toEqual(["auditoria"]);
    expect(canAccess(auditor, guardForLabel("AUDITORIAS"))).toBe(true);
    expect(canAccess(auditor, guardForLabel("Ventas"))).toBe(false);
    expect(canAccess(auditor, guardForLabel("Productos"))).toBe(false);
    expect(canAccess(auditor, "configuracion")).toBe(false);
  });

  it("AUDITORIAS ya no depende del valor por defecto de administrador", () => {
    expect(guardForLabel("AUDITORIAS")).toBe("auditoria");
    expect(canAccess(cajero, guardForLabel("AUDITORIAS"))).toBe(false);
  });

  it("la cuenta de auditor de prueba está ligada a la empresa demo", () => {
    expect(auditor.empresaIds).toEqual(["comercial-demo"]);
  });
});

describe("Nombres de empresas", () => {
  it("sin empresas muestra Ninguna", () => {
    expect(nombresDeEmpresas([])).toBe("Ninguna");
    expect(nombresDeEmpresas(undefined)).toBe("Ninguna");
  });

  it("traduce el id a nombre y conserva ids desconocidos", () => {
    expect(nombresDeEmpresas(["comercial-demo"])).toBe("COMERCIAL DEMO");
    expect(nombresDeEmpresas(["negocio-nuevo"])).toBe("negocio-nuevo");
  });
});

describe("Área de auditoría para otros roles", () => {
  const mesero = SEED_USERS.find((u) => u.role === "mesero")!;

  it("el mesero y el auditor reciben auditoría; el vendedor no", () => {
    expect(grantsAuditArea("mesero", [])).toBe(true);
    expect(grantsAuditArea("auditor", [])).toBe(true);
    expect(grantsAuditArea("vendedor", [])).toBe(false);
  });

  it("un personalizado la tiene solo si se le asigna el área", () => {
    expect(grantsAuditArea("personalizado", ["auditoria"])).toBe(true);
    expect(grantsAuditArea("personalizado", ["ventas"])).toBe(false);
  });

  it("el mesero puede abrir Auditorías y conserva el restaurante", () => {
    expect(canAccess(mesero, guardForLabel("AUDITORIAS"))).toBe(true);
    expect(canAccess(mesero, "restaurante")).toBe(true);
    expect(canAccess(mesero, guardForLabel("Ventas"))).toBe(false);
  });
});
