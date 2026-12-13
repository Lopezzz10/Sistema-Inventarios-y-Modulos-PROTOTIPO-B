// NUEVO ARCHIVO: liberar una mesa cancelando su pedido sin facturar.
import { describe, it, expect } from "vitest";
import { initialData, openRestaurantOrder, openOrderOf, cancelRestaurantOrder, sendOrderToKitchen, addOrderItem, type AppData } from "./model";

const t1 = (d: AppData) => d.restaurantTables.find((t) => t.id === "t1")!;

describe("Liberar mesa", () => {
  it("cancelar un borrador libera la mesa y quita el pedido", () => {
    const d = openRestaurantOrder(initialData, "t1", "Pedro");
    const order = openOrderOf(d, "t1")!;
    const after = cancelRestaurantOrder(d, order.id);
    expect(t1(after).status).toBe("Libre");
    expect(after.restaurantOrders.some((o) => o.id === order.id)).toBe(false);
  });

  it("cancelar un pedido enviado a cocina lo deja como Cancelado y libera la mesa", () => {
    let d = openRestaurantOrder(initialData, "t1", "Pedro");
    const order = openOrderOf(d, "t1")!;
    d = addOrderItem(d, order.id, "p2", 1);
    d = sendOrderToKitchen(d, order.id);
    const after = cancelRestaurantOrder(d, order.id);
    expect(after.restaurantOrders.find((o) => o.id === order.id)?.status).toBe("Cancelado");
    expect(t1(after).status).toBe("Libre");
    expect(openOrderOf(after, "t1")).toBeUndefined();
  });

  it("cancelar no cambia el stock, porque el descuento ocurre al facturar", () => {
    let d = openRestaurantOrder(initialData, "t1", "Pedro");
    const order = openOrderOf(d, "t1")!;
    d = addOrderItem(d, order.id, "p2", 2);
    d = sendOrderToKitchen(d, order.id);
    const before = d.products.find((p) => p.id === "p2")!.stock;
    const after = cancelRestaurantOrder(d, order.id);
    expect(after.products.find((p) => p.id === "p2")!.stock).toBe(before);
  });

  it("un pedido cancelado no vuelve a contar como pedido abierto", () => {
    let d = openRestaurantOrder(initialData, "t1", "Pedro");
    const order = openOrderOf(d, "t1")!;
    d = addOrderItem(d, order.id, "p2", 1);
    d = sendOrderToKitchen(d, order.id);
    d = cancelRestaurantOrder(d, order.id);
    expect(() => cancelRestaurantOrder(d, order.id)).toThrow("ya no se puede cancelar");
  });
});
