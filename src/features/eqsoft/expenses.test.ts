// NUEVO ARCHIVO: pruebas de proveedores, gastos y su efecto en caja y tesorería.
import { describe, expect, it } from "vitest";
import {
  addSupplier,
  authorizeInvoice,
  bankExpensesTotal,
  closeCashRegister,
  expectedCash,
  expenseDay, // NUEVO
  initialData,
  isValidDayKey, // NUEVO
  localDayKey, // NUEVO

  openCashRegister,
  openCashSession,
  registerExpense,
  removeExpense,
  removeSupplier,
  updateSupplier,
} from "./model";

describe("Gastos conectados con caja y tesorería", () => {
  it("un gasto en efectivo exige caja abierta", () => {
    expect(() =>
      registerExpense(initialData, { description: "Café", category: "Suministros", paymentMethod: "Efectivo", amount: 3 }),
    ).toThrow("Abre una caja");
  });

  it("un gasto en efectivo descuenta del efectivo esperado al cerrar caja", () => {
    let data = openCashRegister(initialData, "Luis Vera", 50);
    const session = openCashSession(data)!;
    data = registerExpense(data, { description: "Resmas", category: "Suministros", paymentMethod: "Efectivo", amount: 10 });
    expect(expectedCash(data, openCashSession(data)!)).toBe(40);
    const closed = closeCashRegister(data, "Luis Vera", 40);
    expect(closed.cashSessions.find((c) => c.id === session.id)?.difference).toBe(0);
  });

  it("un gasto con tarjeta o transferencia no toca la caja y sí suma a los egresos bancarios", () => {
    const data = registerExpense(initialData, { description: "Internet", category: "Servicios básicos", paymentMethod: "Transferencia", amount: 35 });
    // Incluye los gastos de demostración con banco (35 y 22.50) más el nuevo (35).
    expect(bankExpensesTotal(data)).toBe(35 + 22.5 + 35);
    expect(data.expenses[0]?.cashSessionId).toBeUndefined();
  });

  it("no permite eliminar un gasto de una caja ya cerrada", () => {
    let data = openCashRegister(initialData, "Luis Vera", 50);
    data = registerExpense(data, { description: "Resmas", category: "Suministros", paymentMethod: "Efectivo", amount: 5 });
    const gasto = data.expenses[0]!;
    data = closeCashRegister(data, "Luis Vera", 45);
    expect(() => removeExpense(data, gasto.id)).toThrow("caja cerrada");
  });

  it("valida descripción, categoría y monto", () => {
    expect(() => registerExpense(initialData, { description: " ", category: "Transporte", paymentMethod: "Tarjeta", amount: 1 })).toThrow("descripción");
    expect(() => registerExpense(initialData, { description: "X", category: "Inventada", paymentMethod: "Tarjeta", amount: 1 })).toThrow("categoría");
    expect(() => registerExpense(initialData, { description: "X", category: "Transporte", paymentMethod: "Tarjeta", amount: 0 })).toThrow("mayor que cero");
  });
});

describe("Proveedores compartidos", () => {
  it("añade proveedores y rechaza nombres repetidos", () => {
    const data = addSupplier(initialData, { name: "Nuevo Proveedor", ruc: "1700000000001", phone: "", email: "", city: "Cuenca" });
    expect(data.suppliers).toHaveLength(4);
    expect(() => addSupplier(data, { name: "nuevo proveedor", ruc: "1700000000002", phone: "", email: "", city: "" })).toThrow("Ya existe");
  });

  it("renombrar un proveedor actualiza sus compras registradas", () => {
    const data = updateSupplier(initialData, "s1", { name: "Redes Pacífico SA", ruc: "0991122334001", phone: "", email: "", city: "Guayaquil" });
    expect(data.suppliers.find((s) => s.id === "s1")?.name).toBe("Redes Pacífico SA");
  });

  it("no elimina un proveedor que tiene gastos o compras", () => {
    expect(() => removeSupplier(initialData, "s3")).toThrow("no se puede eliminar");
    const withoutLinks = removeSupplier(initialData, "s2");
    expect(withoutLinks.suppliers.some((s) => s.id === "s2")).toBe(false);
  });

  it("las ventas en caja siguen cuadrando con gastos y ventas mezclados", () => {
    let data = openCashRegister(initialData, "Luis Vera", 20);
    const session = openCashSession(data)!;
    data = authorizeInvoice(data, [{ productId: "p2", quantity: 2 }], "Consumidor final", "Luis Vera", {
      paymentMethod: "Efectivo",
      cashSessionId: session.id,
    });
    data = registerExpense(data, { description: "Resmas", category: "Suministros", paymentMethod: "Efectivo", amount: 5 });
    expect(expectedCash(data, session)).toBe(20 + 42.55 - 5);
  });
});

// NUEVO: fecha elegida en los gastos (RF-05).
describe("Fecha de los gastos", () => {
  const gasto = { description: "Papel", category: "Suministros", paymentMethod: "Tarjeta" as const, amount: 4 };

  it("registra el gasto con la fecha elegida y la muestra con ese día", () => {
    const data = registerExpense(initialData, { ...gasto, date: "2026-12-01" });
    expect(expenseDay(data.expenses[0]!.date)).toBe("2026-12-01");
  });

  it("usa hoy cuando no se elige fecha", () => {
    const data = registerExpense(initialData, gasto);
    expect(expenseDay(data.expenses[0]!.date)).toBe(localDayKey());
  });

  it("rechaza una fecha futura", () => {
    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    expect(() => registerExpense(initialData, { ...gasto, date: localDayKey(manana) })).toThrow("posterior a hoy");
  });

  it("rechaza fechas vacías o inválidas", () => {
    expect(() => registerExpense(initialData, { ...gasto, date: "" })).toThrow("Escribe la fecha");
    expect(() => registerExpense(initialData, { ...gasto, date: "2026-02-30" })).toThrow("no es válida");
    expect(() => registerExpense(initialData, { ...gasto, date: "01/12/2026" })).toThrow("no es válida");
    expect(isValidDayKey("2026-12-01")).toBe(true);
  });

  it("un gasto en efectivo con fecha pasada sigue exigiendo caja abierta", () => {
    expect(() =>
      registerExpense(initialData, { ...gasto, paymentMethod: "Efectivo", date: "2026-12-01" }),
    ).toThrow("Abre una caja");
  });

  it("los gastos existentes conservan su fecha", () => {
    const antes = initialData.expenses.find((e) => e.id === "e1")!.date;
    const data = registerExpense(initialData, { ...gasto, date: "2026-12-01" });
    expect(data.expenses.find((e) => e.id === "e1")!.date).toBe(antes);
  });
});
