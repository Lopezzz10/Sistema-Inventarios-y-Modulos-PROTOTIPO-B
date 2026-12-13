// NUEVO ARCHIVO: el mesero genera QR de mesa y consulta clientes en solo lectura.
import { describe, it, expect } from "vitest";
import { SEED_USERS, canAccess, guardForLabel, guardForPath, isReadOnlyFor } from "./auth";

const mesero = SEED_USERS.find((u) => u.role === "mesero")!;
const admin = SEED_USERS.find((u) => u.role === "administrador")!;
const vendedor = SEED_USERS.find((u) => u.role === "vendedor")!;

describe("Mesero: Generar QR", () => {
  it("el mesero puede generar QR", () => {
    expect(canAccess(mesero, guardForPath("/modulo/menu-digital-generar-qr"))).toBe(true);
  });

  it("el mesero no puede configurar el menú digital", () => {
    expect(canAccess(mesero, guardForPath("/modulo/menu-digital-configuracion"))).toBe(false);
    expect(canAccess(admin, guardForPath("/modulo/menu-digital-configuracion"))).toBe(true);
  });

  it("el vendedor no tiene Menú Digital", () => {
    expect(canAccess(vendedor, guardForLabel("Menú Digital"))).toBe(false);
  });
});

describe("Mesero: Clientes en solo lectura", () => {
  it("el mesero puede abrir la lista de clientes", () => {
    expect(canAccess(mesero, guardForPath("/modulo/clientes-clientes"))).toBe(true);
  });

  it("el mesero solo consulta clientes, no los edita", () => {
    expect(isReadOnlyFor(mesero, "clientes")).toBe(true);
    expect(isReadOnlyFor(vendedor, "clientes")).toBe(false);
    expect(isReadOnlyFor(admin, "clientes")).toBe(false);
  });

  it("el mesero no ve los submenús avanzados de Clientes", () => {
    for (const slug of ["clientes-reportes", "clientes-configuracion", "clientes-control-cobros", "clientes-seguimiento-sri"]) {
      expect(canAccess(mesero, guardForPath(`/modulo/${slug}`))).toBe(false);
    }
  });

  it("el vendedor conserva todos los submenús de Clientes que ya veía", () => {
    expect(canAccess(vendedor, guardForPath("/modulo/clientes-reportes"))).toBe(true);
    expect(canAccess(vendedor, guardForPath("/modulo/clientes-configuracion"))).toBe(true);
  });

  it("CRM queda fuera del mesero", () => {
    expect(guardForLabel("CRM")).toBe("clientes-avanzado");
    expect(canAccess(mesero, guardForLabel("CRM"))).toBe(false);
    expect(canAccess(vendedor, guardForLabel("CRM"))).toBe(true);
  });
});
