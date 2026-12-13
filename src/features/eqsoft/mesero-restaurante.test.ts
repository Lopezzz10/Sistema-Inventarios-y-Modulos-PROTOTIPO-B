// NUEVO ARCHIVO: el mesero consulta productos (solo lectura) y ve solo platos del restaurante.
import { describe, it, expect } from "vitest";
import { RESTAURANT_DISHES, initialData, isRestaurantDish, withRestaurantDishes, type Product } from "./model";
import { SEED_USERS, canAccess, guardForLabel, isReadOnlyFor } from "./auth";

const mesero = SEED_USERS.find((u) => u.role === "mesero")!;
const admin = SEED_USERS.find((u) => u.role === "administrador")!;
const vendedor = SEED_USERS.find((u) => u.role === "vendedor")!;

describe("Mesero: Productos en solo lectura", () => {
  it("el mesero puede abrir Productos", () => {
    expect(canAccess(mesero, guardForLabel("Productos"))).toBe(true);
  });

  it("el mesero solo puede consultar Productos, no editarlo", () => {
    expect(isReadOnlyFor(mesero, "productos")).toBe(true);
    expect(isReadOnlyFor(mesero, "restaurante")).toBe(false);
  });

  it("el administrador y el vendedor pueden editar Productos", () => {
    expect(isReadOnlyFor(admin, "productos")).toBe(false);
    expect(isReadOnlyFor(vendedor, "productos")).toBe(false);
  });
});

describe("Platos del restaurante", () => {
  it("los platos no aparecen en el inventario de demostración", () => {
    expect(initialData.products.some((p) => p.id.startsWith("r-"))).toBe(false);
  });

  it("solo las comidas, bebidas y postres son platos del restaurante", () => {
    const computadora = initialData.products.find((p) => p.category === "Computación")!;
    expect(isRestaurantDish(computadora)).toBe(false);
    for (const d of RESTAURANT_DISHES) expect(isRestaurantDish(d)).toBe(true);
  });

  it("withRestaurantDishes agrega los platos una sola vez", () => {
    const once = withRestaurantDishes(initialData.products);
    const twice = withRestaurantDishes(once);
    expect(twice).toHaveLength(once.length);
    expect(once.filter((p) => p.id.startsWith("r-"))).toHaveLength(RESTAURANT_DISHES.length);
  });

  it("los identificadores de platos no chocan con el inventario", () => {
    const ids = new Set(initialData.products.map((p: Product) => p.id));
    for (const d of RESTAURANT_DISHES) expect(ids.has(d.id)).toBe(false);
  });
});
