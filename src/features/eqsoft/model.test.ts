import { describe, expect, it } from "vitest";
import { initialData, totals, authorizeInvoice } from "./model";
describe("Reglas de facturación EQSOFT", () => {
  it("calcula exactamente el IVA del 15% y el total", () => {
    expect(totals(initialData.products, [{ productId: "p1", quantity: 1 }])).toEqual({
      subtotal: 850,
      discount: 0,
      tax: 127.5,
      total: 977.5,
    });
  });
  it("descuenta el stock al autorizar una factura simulada", () => {
    const result = authorizeInvoice(
      initialData,
      [{ productId: "p1", quantity: 2 }],
      "Consumidor final",
    );
    expect(result.products.find((p) => p.id === "p1")?.stock).toBe(10);
    expect(result.invoices[0]?.total).toBe(1955);
    expect(initialData.products.find((p) => p.id === "p1")?.stock).toBe(12);
  });
  it("impide facturar más unidades que el stock disponible", () => {
    expect(() =>
      authorizeInvoice(initialData, [{ productId: "p1", quantity: 13 }], "Consumidor final"),
    ).toThrow("Stock insuficiente");
  });
  it("impide evadir el stock con líneas duplicadas", () => {
    expect(() =>
      authorizeInvoice(
        initialData,
        [
          { productId: "p1", quantity: 7 },
          { productId: "p1", quantity: 6 },
        ],
        "Consumidor final",
      ),
    ).toThrow("Stock insuficiente");
  });
  it("exige cantidades enteras positivas", () => {
    expect(() =>
      authorizeInvoice(initialData, [{ productId: "p1", quantity: 1.5 }], "Consumidor final"),
    ).toThrow("entero positivo");
  });
  it("incluye doce productos y ocho clientes iniciales", () => {
    expect(initialData.products).toHaveLength(12);
    expect(initialData.customers).toHaveLength(8);
  });
});
