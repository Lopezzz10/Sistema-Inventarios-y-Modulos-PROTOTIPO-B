// NUEVO ARCHIVO: filtros de fecha de facturas electrónicas (RF-09).
import { describe, expect, it } from "vitest";
import type { Invoice } from "./model";
import { dateRangeError, filterInvoicesByDate, invoiceTotals, monthRange } from "./model";

const factura = (id: string, date: Date, subtotal: number, tax: number, status?: "Emitida" | "Anulada"): Invoice => ({
  id,
  number: `001-001-${id}`,
  date: date.toISOString(),
  customer: "Cliente",
  items: [],
  subtotal,
  tax,
  total: subtotal + tax,
  ...(status ? { status } : {}),
});

describe("Rango de fechas de facturas", () => {
  it("el mes en curso va del día 1 al último día del mes", () => {
    expect(monthRange(new Date(2026, 11, 10))).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(monthRange(new Date(2026, 1, 15))).toEqual({ from: "2026-02-01", to: "2026-02-28" });
  });

  it("rechaza fechas inválidas y un Desde posterior a Hasta", () => {
    expect(dateRangeError("2026-12-31", "2026-12-01")).toContain("no puede ser posterior");
    expect(dateRangeError("", "2026-12-01")).toContain("válida");
    expect(dateRangeError("2026-12-01", "2026-13-01")).toContain("válida");
    expect(dateRangeError("2026-12-01", "2026-12-01")).toBeNull();
  });

  it("incluye los extremos del rango en día local", () => {
    const facturas = [
      factura("a", new Date(2026, 10, 30, 23, 0), 10, 1.5), // antes
      factura("b", new Date(2026, 11, 1, 0, 5), 20, 3), // primer día
      factura("c", new Date(2026, 11, 31, 22, 30), 30, 4.5), // último día
      factura("d", new Date(2027, 0, 1, 0, 1), 40, 6), // después
    ];
    const ids = filterInvoicesByDate(facturas, "2026-12-01", "2026-12-31").map((f) => f.id);
    expect(ids).toEqual(["b", "c"]);
  });

  it("un rango sin facturas devuelve lista vacía", () => {
    const facturas = [factura("a", new Date(2026, 11, 5), 10, 1.5)];
    expect(filterInvoicesByDate(facturas, "2026-01-01", "2026-01-31")).toEqual([]);
  });

  it("filtrar con un rango inválido lanza error", () => {
    expect(() => filterInvoicesByDate([], "2026-12-31", "2026-12-01")).toThrow("posterior");
  });

  it("las anuladas aparecen en la lista pero no suman en los totales", () => {
    const facturas = [
      factura("a", new Date(2026, 11, 2), 100, 15),
      factura("b", new Date(2026, 11, 3), 50, 7.5, "Anulada"),
    ];
    const enRango = filterInvoicesByDate(facturas, "2026-12-01", "2026-12-31");
    expect(enRango).toHaveLength(2);
    expect(invoiceTotals(enRango)).toEqual({ count: 1, subtotal: 100, tax: 15, total: 115 });
  });

  it("los totales cambian según el rango elegido", () => {
    const facturas = [
      factura("a", new Date(2026, 10, 15), 100, 15),
      factura("b", new Date(2026, 11, 2), 200, 30),
    ];
    expect(invoiceTotals(filterInvoicesByDate(facturas, "2026-11-01", "2026-11-30")).total).toBe(115);
    expect(invoiceTotals(filterInvoicesByDate(facturas, "2026-12-01", "2026-12-31")).total).toBe(230);
    expect(invoiceTotals(filterInvoicesByDate(facturas, "2026-01-01", "2026-01-31")).total).toBe(0);
  });
});
