// NUEVO ARCHIVO: pruebas de la conexión Compras ↔ Almacén ↔ Tesorería y de la venta por vendedor.
import { describe, expect, it } from "vitest";
import { authorizeInvoice, initialData, payPurchase, registerPurchase } from "./model";

describe("Compras conectadas con Almacén y Tesorería", () => {
  it("suma el stock comprado y crea una cuenta por pagar pendiente con IVA", () => {
    const result = registerPurchase(initialData, "Redes del Pacífico", [{ productId: "p1", quantity: 2, cost: 700 }]);
    expect(result.products.find((p) => p.id === "p1")?.stock).toBe(14);
    const purchase = result.purchases[0]!;
    expect(purchase.subtotal).toBe(1400);
    expect(purchase.total).toBe(1610);
    expect(purchase.status).toBe("Pendiente");
    expect(initialData.products.find((p) => p.id === "p1")?.stock).toBe(12);
  });

  it("rechaza compras sin proveedor, sin productos o con cantidades inválidas", () => {
    expect(() => registerPurchase(initialData, " ", [{ productId: "p1", quantity: 1, cost: 1 }])).toThrow("proveedor");
    expect(() => registerPurchase(initialData, "X", [])).toThrow("al menos un producto");
    expect(() => registerPurchase(initialData, "X", [{ productId: "p1", quantity: 0, cost: 1 }])).toThrow("entero positivo");
  });

  it("marcar como pagada saca la compra del saldo pendiente", () => {
    const bought = registerPurchase(initialData, "Papelería Central", [{ productId: "p2", quantity: 1, cost: 10 }]);
    const paid = payPurchase(bought, bought.purchases[0]!.id);
    expect(paid.purchases[0]?.status).toBe("Pagada");
  });
});

describe("Venta asociada al vendedor en sesión", () => {
  it("guarda el vendedor en la factura", () => {
    const result = authorizeInvoice(initialData, [{ productId: "p2", quantity: 1 }], "Consumidor final", "Luis Vera");
    expect(result.invoices[0]?.seller).toBe("Luis Vera");
  });
});
