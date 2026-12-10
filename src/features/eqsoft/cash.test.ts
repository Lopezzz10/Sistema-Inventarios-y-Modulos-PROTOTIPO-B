// NUEVO ARCHIVO: pruebas de apertura y cierre de caja.
import { describe, expect, it } from "vitest";
import { authorizeInvoice, closeCashRegister, expectedCash, initialData, openCashRegister, openCashSession, salesByMethod } from "./model";

describe("Apertura y cierre de caja", () => {
  it("abre una caja con su monto inicial y responsable", () => {
    const data = openCashRegister(initialData, "Luis Vera", 50);
    const session = openCashSession(data);
    expect(session?.openingAmount).toBe(50);
    expect(session?.openedBy).toBe("Luis Vera");
    expect(session?.status).toBe("Abierta");
  });

  it("no permite abrir dos cajas a la vez", () => {
    const data = openCashRegister(initialData, "Luis Vera", 50);
    expect(() => openCashRegister(data, "Andrea Molina", 10)).toThrow("Ya hay una caja abierta");
  });

  it("separa las ventas por forma de pago dentro de la caja", () => {
    let data = openCashRegister(initialData, "Luis Vera", 50);
    const session = openCashSession(data)!;
    data = authorizeInvoice(data, [{ productId: "p2", quantity: 2 }], "Consumidor final", "Luis Vera", {
      paymentMethod: "Efectivo",
      cashSessionId: session.id,
    });
    data = authorizeInvoice(data, [{ productId: "p2", quantity: 1 }], "Consumidor final", "Luis Vera", {
      paymentMethod: "Tarjeta",
      cashSessionId: session.id,
    });
    const sums = salesByMethod(data, session.id);
    expect(sums.Efectivo).toBe(42.55);
    expect(sums.Tarjeta).toBe(21.28);
    expect(expectedCash(data, session)).toBe(92.55);
  });

  it("al cerrar calcula la diferencia entre lo contado y lo esperado", () => {
    let data = openCashRegister(initialData, "Luis Vera", 50);
    const session = openCashSession(data)!;
    data = authorizeInvoice(data, [{ productId: "p2", quantity: 2 }], "Consumidor final", "Luis Vera", {
      paymentMethod: "Efectivo",
      cashSessionId: session.id,
    });
    const closed = closeCashRegister(data, "Luis Vera", 90);
    const done = closed.cashSessions[0]!;
    expect(done.status).toBe("Cerrada");
    expect(done.expectedAmount).toBe(92.55); // 50 de apertura + 42.55 con IVA
    expect(done.difference).toBe(-2.55);
    expect(openCashSession(closed)).toBeUndefined();
  });

  it("no se puede cerrar lo que no está abierto", () => {
    expect(() => closeCashRegister(initialData, "Luis Vera", 10)).toThrow("No hay una caja abierta");
  });
});
