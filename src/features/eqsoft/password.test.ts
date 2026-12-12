// NUEVO ARCHIVO: contraseñas con hash (RNF-01) y migración de cuentas antiguas.
import { describe, expect, it } from "vitest";
import { SEED_USERS, findLogin, migratePlaintextUsers, type AppUser } from "./auth";
import { PBKDF2_ITERATIONS, hashPassword, verifyPassword } from "./password";

describe("Hash de contraseñas (PBKDF2-SHA256)", () => {
  it("verifica la contraseña correcta y rechaza la incorrecta", async () => {
    const record = await hashPassword("clave-segura-1");
    expect(await verifyPassword("clave-segura-1", record)).toBe(true);
    expect(await verifyPassword("clave-segura-2", record)).toBe(false);
  });

  it("usa al menos 100 000 iteraciones y una sal propia", async () => {
    const record = await hashPassword("abcd1234");
    expect(record.iterations).toBeGreaterThanOrEqual(100_000);
    expect(record.iterations).toBe(PBKDF2_ITERATIONS);
    expect(record.salt.length).toBeGreaterThan(0);
  });

  it("dos usuarios con la misma contraseña tienen hashes distintos", async () => {
    const a = await hashPassword("mismaClave");
    const b = await hashPassword("mismaClave");
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
  });

  it("el registro guardado no contiene la contraseña en claro", async () => {
    const record = await hashPassword("claveVisible");
    expect(JSON.stringify(record)).not.toContain("claveVisible");
  });
});

describe("Migración de cuentas en texto plano", () => {
  const cuentaAntigua: AppUser = {
    id: "u-old",
    username: "antiguo",
    password: "clave123",
    name: "Cuenta Antigua",
    role: "vendedor",
    areas: [],
    active: true,
  };

  it("convierte la contraseña en hash y elimina el campo en claro", async () => {
    const [migrada] = await migratePlaintextUsers([cuentaAntigua]);
    expect(migrada!.password).toBeUndefined();
    expect(migrada!.passwordHash).toBeDefined();
    expect(await verifyPassword("clave123", migrada!.passwordHash!)).toBe(true);
  });

  it("en el primer inicio de sesión exitoso guarda solo el hash", async () => {
    const result = await findLogin([cuentaAntigua], "antiguo", "clave123", "staff");
    if (!("user" in result)) throw new Error(result.error);
    expect(result.upgraded).toBeDefined();
    expect(result.user.password).toBeUndefined();
    expect(result.user.passwordHash).toBeDefined();

    // Después de la migración, la cuenta sigue entrando con la misma contraseña.
    const despues = await findLogin([result.user], "antiguo", "clave123", "staff");
    expect("user" in despues).toBe(true);
  });

  it("una contraseña incorrecta no migra ni deja entrar", async () => {
    const result = await findLogin([cuentaAntigua], "antiguo", "otra", "staff");
    expect(result).toEqual({ error: "Usuario o contraseña incorrectos." });
  });
});

describe("Cuentas demo", () => {
  it("las cuentas demo siguen funcionando", async () => {
    const cajero = await findLogin(SEED_USERS, "cajero", "cajero123", "staff");
    expect("user" in cajero && cajero.user.username).toBe("cajero");
    const admin = await findLogin(SEED_USERS, "admin", "admin123", "staff");
    expect("user" in admin && admin.user.role).toBe("administrador");
  });

  it("una contraseña demo incorrecta se rechaza", async () => {
    expect(await findLogin(SEED_USERS, "admin", "mal", "staff")).toEqual({ error: "Usuario o contraseña incorrectos." });
  });
});
