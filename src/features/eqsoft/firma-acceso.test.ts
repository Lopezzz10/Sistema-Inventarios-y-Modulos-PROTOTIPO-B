// NUEVO ARCHIVO: la firma electrónica solo la usa el administrador.
import { describe, it, expect } from "vitest";
import { SEED_USERS, canAccess, guardForLabel } from "./auth";

const byRole = (role: string) => SEED_USERS.find((u) => u.role === role)!;

describe("Obtén tu firma!", () => {
  it("la firma ya no es pública", () => {
    expect(guardForLabel("Obtén tu firma!")).toBe("firma");
  });

  it("solo el administrador ve la firma electrónica", () => {
    expect(canAccess(byRole("administrador"), guardForLabel("Obtén tu firma!"))).toBe(true);
    for (const role of ["vendedor", "inventario", "mesero", "auditor"]) {
      expect(canAccess(byRole(role), guardForLabel("Obtén tu firma!"))).toBe(false);
    }
  });

  it("Inicio sigue visible para todos", () => {
    expect(guardForLabel("Inicio")).toBe("public");
  });
});
