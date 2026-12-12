// NUEVO ARCHIVO: pruebas del módulo de restaurante y de los accesos por rol.
import { describe, expect, it } from "vitest";
import {
  addOrderItem,
  billRestaurantOrder,
  initialData,
  markOrderReady,
  openCashRegister,
  openRestaurantOrder,
  restaurantTotals,
  sendOrderToKitchen,
  setRestaurantTableStatus,
  cancelRestaurantOrder,
  openOrderOf,
  type AppData,
} from "./model";
import { SEED_USERS, canAccess, findLogin, guardForPath, permissionsOf } from "./auth";

const mesero = SEED_USERS.find((u) => u.role === "mesero")!;
const cajero = SEED_USERS.find((u) => u.role === "vendedor")!;
const admin = SEED_USERS.find((u) => u.role === "administrador")!;

// Mesa 1, pedido con 2 Mouse (18.50) y 1 Laptop (850), enviado a cocina.
function sentOrder(base: AppData = openCashRegister(initialData, "Luis Vera", 20)) {
  let data = openRestaurantOrder(base, "t1", "Pedro Ortiz");
  const order = openOrderOf(data, "t1")!;
  data = addOrderItem(data, order.id, "p2", 2);
  data = addOrderItem(data, order.id, "p1", 1);
  data = sendOrderToKitchen(data, order.id);
  return { data, orderId: order.id };
}

describe("Mesas y pedidos", () => {
  it("abrir un pedido ocupa la mesa y solo puede haber un pedido abierto por mesa", () => {
    const data = openRestaurantOrder(initialData, "t1", "Pedro Ortiz");
    expect(data.restaurantTables.find((t) => t.id === "t1")?.status).toBe("Ocupada");
    expect(() => openRestaurantOrder(data, "t1", "Pedro Ortiz")).toThrow("ya tiene un pedido abierto");
  });

  it("no permite liberar una mesa con pedido abierto", () => {
    const { data } = sentOrder();
    expect(() => setRestaurantTableStatus(data, "t1", "Libre")).toThrow("pedido abierto");
  });

  it("solo se pueden añadir platos mientras el pedido está en borrador", () => {
    const { data, orderId } = sentOrder();
    expect(() => addOrderItem(data, orderId, "p2", 1)).toThrow("en borrador");
  });

  it("valida el stock al añadir platos", () => {
    let data = openRestaurantOrder(initialData, "t1", "Pedro Ortiz");
    const orderId = openOrderOf(data, "t1")!.id;
    expect(() => addOrderItem(data, orderId, "p12", 1)).toThrow("Solo hay 0");
  });

  it("cancelar un borrador libera la mesa", () => {
    let data = openRestaurantOrder(initialData, "t2", "Pedro Ortiz");
    data = cancelRestaurantOrder(data, openOrderOf(data, "t2")!.id);
    expect(data.restaurantTables.find((t) => t.id === "t2")?.status).toBe("Libre");
  });

  it("el pedido sigue el flujo: borrador → en preparación → listo", () => {
    const { data, orderId } = sentOrder();
    expect(data.restaurantOrders.find((o) => o.id === orderId)?.status).toBe("En preparación");
    const ready = markOrderReady(data, orderId);
    expect(ready.restaurantOrders.find((o) => o.id === orderId)?.status).toBe("Listo");
  });
});

describe("Cobro del pedido", () => {
  it("calcula descuento, IVA y total sobre el neto", () => {
    const t = restaurantTotals([{ price: 100, quantity: 2 }], 10);
    expect(t).toEqual({ subtotal: 200, discount: 20, base: 180, tax: 27, total: 207 });
  });

  it("convierte el pedido en factura, descuenta stock y libera la mesa", () => {
    const { data, orderId } = sentOrder();
    const next = billRestaurantOrder(data, orderId, { discountPct: 0, paymentMethod: "Tarjeta", customer: "", seller: cajero.name });
    const invoice = next.invoices[0]!;
    // 2 × 18.50 + 1 × 850 = 887; IVA 15% = 133.05; total 1020.05
    expect(invoice.subtotal).toBe(887);
    expect(invoice.total).toBe(1020.05);
    expect(next.products.find((p) => p.id === "p2")?.stock).toBe(46);
    expect(next.products.find((p) => p.id === "p1")?.stock).toBe(11);
    expect(next.restaurantTables.find((t) => t.id === "t1")?.status).toBe("Libre");
    expect(next.restaurantOrders.find((o) => o.id === orderId)?.status).toBe("Facturado");
    expect(invoice.cashSessionId).toBeDefined();
  });

  it("no cobra sin caja abierta ni pedidos en borrador", () => {
    const { data, orderId } = sentOrder(initialData);
    expect(() => billRestaurantOrder(data, orderId, { discountPct: 0, paymentMethod: "Efectivo", customer: "", seller: "" })).toThrow("Abre una caja");
    const draft = openRestaurantOrder(openCashRegister(initialData, "Luis Vera", 5), "t3", "Pedro Ortiz");
    expect(() => billRestaurantOrder(draft, openOrderOf(draft, "t3")!.id, { discountPct: 0, paymentMethod: "Efectivo", customer: "", seller: "" })).toThrow("Envía");
  });
});

describe("Acceso independiente y permisos por rol", () => {
  it("el mesero entra solo por el acceso de meseros", async () => { // NUEVO: findLogin es asíncrono (RNF-01)
    expect("error" in (await findLogin(SEED_USERS, "mesero", "mesero123", "staff"))).toBe(true);
    expect("user" in (await findLogin(SEED_USERS, "mesero", "mesero123", "mesero"))).toBe(true);
    expect("error" in (await findLogin(SEED_USERS, "cajero", "cajero123", "mesero"))).toBe(true);
  });

  it("el mesero ve el restaurante y la auditoría; el cajero también cobra; el admin lo ve todo", () => {
    expect(permissionsOf(mesero)).toEqual(["restaurante", "auditoria"]);
    expect(canAccess(mesero, "restaurante")).toBe(true);
    expect(canAccess(mesero, "ventas")).toBe(false);
    expect(canAccess(mesero, guardForPath("/modulo/restaurante-cobrar"))).toBe(false);
    expect(canAccess(cajero, guardForPath("/modulo/restaurante-cobrar"))).toBe(true);
    expect(canAccess(admin, guardForPath("/modulo/restaurante-cobrar"))).toBe(true);
  });
});
