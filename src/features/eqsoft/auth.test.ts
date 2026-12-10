// NUEVO ARCHIVO: pruebas de permisos por rol. (checkUserChange es asíncrono desde RNF-01.)
import { describe, expect, it } from "vitest";
import { SEED_USERS, canAccess, checkUserChange, checkUserRemoval, guardForPath, type AppUser } from "./auth";

const [admin, cajero, inventario] = SEED_USERS as [AppUser, AppUser, AppUser];

describe("Permisos por rol EQSOFT", () => {
  it("el administrador tiene control total, incluida la configuración", () => {
    expect(canAccess(admin, "configuracion")).toBe(true);
    expect(canAccess(admin, "finanzas")).toBe(true);
    expect(canAccess(admin, guardForPath("/modulo/configuracion-usuarios"))).toBe(true);
  });

  it("el vendedor/cajero ve ventas y clientes, pero no el almacén ni la configuración", () => {
    expect(canAccess(cajero, "ventas")).toBe(true);
    expect(canAccess(cajero, "clientes")).toBe(true);
    expect(canAccess(cajero, "inventario")).toBe(false);
    expect(canAccess(cajero, "configuracion")).toBe(false);
  });

  it("el encargado de inventario gestiona compras y almacén, no ventas", () => {
    expect(canAccess(inventario, "compras")).toBe(true);
    expect(canAccess(inventario, "inventario")).toBe(true);
    expect(canAccess(inventario, "ventas")).toBe(false);
  });

  it("un usuario personalizado solo accede a las áreas que el administrador le concedió", () => {
    const custom: AppUser = { ...cajero, id: "u-x", role: "personalizado", areas: ["compras"] };
    expect(canAccess(custom, "compras")).toBe(true);
    expect(canAccess(custom, "ventas")).toBe(false);
    expect(canAccess(custom, "configuracion")).toBe(false);
  });

  it("una cuenta desactivada no tiene acceso a ningún módulo privado", () => {
    expect(canAccess({ ...admin, active: false }, "ventas")).toBe(false);
  });

  it("el inicio siempre es visible para una sesión iniciada", () => {
    expect(canAccess(null, guardForPath("/"))).toBe(true);
    expect(canAccess(null, guardForPath("/productos"))).toBe(false);
  });
});

describe("Gestión de usuarios", () => {
  it("impide quitar el último administrador activo", async () => {
    const error = await checkUserChange(SEED_USERS, { ...admin, role: "vendedor", username: "admin" }, admin.id);
    expect(error).toMatch(/administrador activo/);
    expect(checkUserRemoval(SEED_USERS, admin.id, cajero.id)).toMatch(/administrador activo/);
  });

  it("impide que un usuario elimine su propia cuenta", () => {
    expect(checkUserRemoval(SEED_USERS, cajero.id, cajero.id)).toMatch(/propia cuenta/);
  });

  it("rechaza usuarios repetidos y contraseñas cortas en cuentas nuevas", async () => {
    expect(
      await checkUserChange(SEED_USERS, { name: "Nuevo", username: "CAJERO", role: "vendedor", areas: [], active: true, password: "abcdef" }),
    ).toMatch(/ya existe/);
    expect(
      await checkUserChange(SEED_USERS, { name: "Nuevo", username: "nuevo", role: "vendedor", areas: [], active: true, password: "12" }),
    ).toMatch(/al menos 4/);
  });
});
