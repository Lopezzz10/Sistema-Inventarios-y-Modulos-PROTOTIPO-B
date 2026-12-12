// NUEVO ARCHIVO: pruebas de los requisitos RF-02, RF-03, RF-04 y RF-06 del documento de requisitos.
import { describe, expect, it } from "vitest";
import {
  activeInvoices,
  addSupplier,
  annulInvoice,
  annulPurchase,
  authorizeInvoice,
  closeCashRegister,
  initialData,
  minStockOf,
  openCashRegister,
  openCashSession,
  registerPurchase,
  saveProduct,
  setProductActive,
  totals,
  addOrderItem,
  openRestaurantOrder,
  openOrderOf,
  type ProductInput,
} from "./model";

const input = (over: Partial<ProductInput> = {}): ProductInput => ({
  code: "PRD-100",
  name: "Producto de prueba",
  category: "General",
  price: 10,
  taxRate: 15,
  minStock: 3,
  stock: 20,
  ...over,
});

describe("RF-06 Descuento en ventas", () => {
  it("aplica el descuento sobre el subtotal antes del IVA", () => {
    const t = totals(initialData.products, [{ productId: "p1", quantity: 1 }], 10);
    expect(t).toEqual({ subtotal: 850, discount: 85, tax: 114.75, total: 879.75 });
  });

  it("factura con descuento guarda el descuento y los totales correctos", () => {
    const data = authorizeInvoice(initialData, [{ productId: "p1", quantity: 1 }], "Consumidor final", "Luis Vera", { discountPct: 10 });
    const inv = data.invoices[0]!;
    expect(inv.discount).toBe(85);
    expect(inv.total).toBe(879.75);
    expect(inv.status).toBe("Emitida");
  });

  it("rechaza descuentos fuera de 0 a 100%", () => {
    expect(() => authorizeInvoice(initialData, [{ productId: "p1", quantity: 1 }], "X", "", { discountPct: 101 })).toThrow("entre 0 y 100");
  });

  it("el IVA se calcula por producto", () => {
    let data = saveProduct(initialData, input({ taxRate: 0, price: 100, stock: 5 }));
    const exento = data.products[data.products.length - 1]!;
    const t = totals(data.products, [{ productId: exento.id, quantity: 2 }]);
    expect(t.tax).toBe(0);
    expect(t.total).toBe(200);
  });
});

describe("RF-02 Productos completos", () => {
  it("crea un producto con IVA, stock mínimo y estado activo", () => {
    const data = saveProduct(initialData, input());
    const p = data.products[data.products.length - 1]!;
    expect(p.taxRate).toBe(15);
    expect(p.minStock).toBe(3);
    expect(p.active).toBe(true);
    expect(p.stock).toBe(20);
  });

  it("edita datos sin tocar el stock", () => {
    const created = saveProduct(initialData, input());
    const id = created.products[created.products.length - 1]!.id;
    const edited = saveProduct(created, input({ name: "Nuevo nombre", price: 12, taxRate: 5, minStock: 7, stock: 999 }), id);
    const p = edited.products.find((x) => x.id === id)!;
    expect(p.name).toBe("Nuevo nombre");
    expect(p.price).toBe(12);
    expect(p.taxRate).toBe(5);
    expect(p.stock).toBe(20);
  });

  it("inactivar impide vender y comprar el producto, sin borrar su historial", () => {
    const data = setProductActive(initialData, "p2", false);
    expect(() => authorizeInvoice(data, [{ productId: "p2", quantity: 1 }], "X")).toThrow("inactivo");
    expect(() => registerPurchase(data, "s1", [{ productId: "p2", quantity: 1, cost: 5 }])).toThrow("inactivo");
    expect(data.products.some((p) => p.id === "p2")).toBe(true);
  });

  it("no permite códigos repetidos ni IVA distinto de 0, 5 o 15", () => {
    expect(() => saveProduct(initialData, input({ code: "prd-001" }))).toThrow("código");
    expect(() => saveProduct(initialData, input({ taxRate: 7 }))).toThrow("IVA");
  });

  it("valida el stock inicial al crear", () => {
    expect(() => saveProduct(initialData, input({ stock: -1 }))).toThrow("stock inicial");
  });
});

describe("RF-03 Alerta por stock mínimo", () => {
  it("usa el stock mínimo de cada producto y 5 cuando no tiene uno", () => {
    const data = saveProduct(initialData, input({ minStock: 3, stock: 3 }));
    const p = data.products[data.products.length - 1]!;
    expect(minStockOf(p)).toBe(3);
    expect(p.stock <= minStockOf(p)).toBe(true);
    expect(minStockOf(initialData.products[0]!)).toBe(5);
  });

  it("el restaurante no ofrece platos inactivos al pedido", () => {
    const data = setProductActive(
      openRestaurantOrder(initialData, "t1", "Pedro Ortiz"),
      "p2",
      false,
    );
    const order = openOrderOf(data, "t1")!;
    expect(() => addOrderItem(data, order.id, "p2", 1)).toThrow("inactivo");
  });
});

describe("RF-03 Anular venta y compra", () => {
  it("anular una venta devuelve el stock y la marca como anulada", () => {
    const sold = authorizeInvoice(initialData, [{ productId: "p1", quantity: 3 }], "X", "");
    expect(sold.products.find((p) => p.id === "p1")?.stock).toBe(9);
    const annulled = annulInvoice(sold, sold.invoices[0]!.id);
    expect(annulled.products.find((p) => p.id === "p1")?.stock).toBe(12);
    expect(annulled.invoices[0]?.status).toBe("Anulada");
    expect(activeInvoices(annulled)).toHaveLength(initialData.invoices.length);
  });

  it("no anula dos veces ni una factura de caja cerrada", () => {
    const sold = authorizeInvoice(initialData, [{ productId: "p1", quantity: 1 }], "X", "");
    const once = annulInvoice(sold, sold.invoices[0]!.id);
    expect(() => annulInvoice(once, sold.invoices[0]!.id)).toThrow("ya está anulada");

    let data = openCashRegister(initialData, "Luis Vera", 10);
    const session = openCashSession(data)!;
    data = authorizeInvoice(data, [{ productId: "p2", quantity: 1 }], "X", "", { cashSessionId: session.id, paymentMethod: "Efectivo" });
    data = closeCashRegister(data, "Luis Vera", 28.5);
    expect(() => annulInvoice(data, data.invoices[0]!.id)).toThrow("caja cerrada");
  });

  it("anular una compra retira el stock que ingresó", () => {
    const bought = registerPurchase(initialData, "s1", [{ productId: "p1", quantity: 2, cost: 700 }]);
    const annulled = annulPurchase(bought, bought.purchases[0]!.id);
    expect(annulled.products.find((p) => p.id === "p1")?.stock).toBe(12);
    expect(annulled.purchases[0]?.status).toBe("Anulada");
  });

  it("no anula una compra si ya se vendieron sus unidades", () => {
    let data = registerPurchase(initialData, "s1", [{ productId: "p1", quantity: 2, cost: 700 }]);
    data = authorizeInvoice(data, [{ productId: "p1", quantity: 13 }], "X", "");
    expect(() => annulPurchase(data, data.purchases[0]!.id)).toThrow("stock suficiente");
  });
});

describe("RF-04 Proveedores sin RUC repetido", () => {
  it("rechaza un RUC que ya existe y uno vacío", () => {
    expect(() => addSupplier(initialData, { name: "Otro", ruc: "0991122334001", phone: "", email: "", city: "" })).toThrow("RUC");
    expect(() => addSupplier(initialData, { name: "Otro", ruc: "  ", phone: "", email: "", city: "" })).toThrow("RUC");
  });
});
