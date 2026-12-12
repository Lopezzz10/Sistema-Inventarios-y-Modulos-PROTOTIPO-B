// NUEVO ARCHIVO: movimientos manuales de caja (RF-08).
import { describe, expect, it } from "vitest";
import {
  cashMovementTotals,
  closeCashRegister,
  expectedCash,
  initialData,
  openCashRegister,
  openCashSession,
  registerCashMovement,
  removeCashMovement,
} from "./model";

const conCajaDe50 = () => openCashRegister(initialData, "Luis Vera", 50);

describe("Movimientos manuales de caja", () => {
  it("un retiro de 20 con motivo 'pago a mensajero' baja el esperado de 50 a 30", () => {
    let data = conCajaDe50();
    data = registerCashMovement(data, { tipo: "Retiro", monto: 20, motivo: "pago a mensajero", responsable: "Luis Vera" });
    expect(expectedCash(data, openCashSession(data)!)).toBe(30);
  });

  it("un ingreso suma al efectivo esperado", () => {
    let data = conCajaDe50();
    data = registerCashMovement(data, { tipo: "Ingreso", monto: 10, motivo: "cambio de billetes", responsable: "Luis Vera" });
    expect(expectedCash(data, openCashSession(data)!)).toBe(60);
    expect(cashMovementTotals(data, openCashSession(data)!.id)).toEqual({ ingresos: 10, retiros: 0 });
  });

  it("un retiro mayor al efectivo esperado se rechaza", () => {
    const data = conCajaDe50();
    expect(() =>
      registerCashMovement(data, { tipo: "Retiro", monto: 100, motivo: "pago grande", responsable: "Luis Vera" }),
    ).toThrow("supera el efectivo esperado");
  });

  it("un retiro igual al efectivo esperado sí se acepta", () => {
    const data = registerCashMovement(conCajaDe50(), { tipo: "Retiro", monto: 50, motivo: "retiro total", responsable: "Luis Vera" });
    expect(expectedCash(data, openCashSession(data)!)).toBe(0);
  });

  it("exige caja abierta", () => {
    expect(() =>
      registerCashMovement(initialData, { tipo: "Ingreso", monto: 5, motivo: "x", responsable: "Luis Vera" }),
    ).toThrow("Abre una caja");
  });

  it("valida motivo, responsable y monto", () => {
    const data = conCajaDe50();
    expect(() => registerCashMovement(data, { tipo: "Ingreso", monto: 5, motivo: "  ", responsable: "Luis" })).toThrow("motivo");
    expect(() => registerCashMovement(data, { tipo: "Ingreso", monto: 5, motivo: "x", responsable: " " })).toThrow("quién");
    expect(() => registerCashMovement(data, { tipo: "Ingreso", monto: 0, motivo: "x", responsable: "Luis" })).toThrow("mayor que cero");
    expect(() => registerCashMovement(data, { tipo: "Ingreso", monto: Number.NaN, motivo: "x", responsable: "Luis" })).toThrow("mayor que cero");
  });

  it("el cierre cuenta los movimientos: contado igual al esperado cuadra", () => {
    let data = conCajaDe50();
    const sessionId = openCashSession(data)!.id;
    data = registerCashMovement(data, { tipo: "Retiro", monto: 20, motivo: "pago a mensajero", responsable: "Luis Vera" });
    data = closeCashRegister(data, "Luis Vera", 30);
    const closed = data.cashSessions.find((s) => s.id === sessionId)!;
    expect(closed.expectedAmount).toBe(30);
    expect(closed.difference).toBe(0);
  });

  it("elimina un movimiento de la caja abierta", () => {
    let data = conCajaDe50();
    data = registerCashMovement(data, { tipo: "Ingreso", monto: 10, motivo: "x", responsable: "Luis" });
    const id = data.cashMovements[0]!.id;
    data = removeCashMovement(data, id);
    expect(data.cashMovements).toHaveLength(0);
  });

  it("no permite eliminar movimientos de una caja cerrada", () => {
    let data = conCajaDe50();
    data = registerCashMovement(data, { tipo: "Ingreso", monto: 10, motivo: "x", responsable: "Luis" });
    const id = data.cashMovements[0]!.id;
    data = closeCashRegister(data, "Luis Vera", 60);
    expect(() => removeCashMovement(data, id)).toThrow("caja cerrada");
  });
});
