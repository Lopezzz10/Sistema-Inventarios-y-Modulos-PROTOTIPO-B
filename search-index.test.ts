import { describe, expect, it } from "vitest";
import { entryPath, searchEntries } from "./search-index";

// El requisito debe aparecer entre los resultados (puede haber otros, como el módulo del menú).
const found = (q: string, label: string) => {
  const r = searchEntries(q).find((e) => e.label === label);
  return r && { label: r.label, path: entryPath(r) };
};

describe("búsqueda global", () => {
  it.each([
    ["autenticacion", "Autenticación y roles", "/modulo/configuracion-usuarios"],
    ["productos", "Gestión de productos", "/productos"],
    ["inventario", "Control de inventario", "/productos"],
    ["proveedores", "Gestión de clientes y proveedores", "/clientes"],
    ["gastos", "Registro de compras y gastos", "/modulo/compras-facturas"],
    ["ventas", "Registro de ventas", "/ventas"],
    [
      "facturacion electronica",
      "Facturación electrónica",
      "/modulo/documentos-sri-facturas-electronicas",
    ],
    ["caja", "Apertura y cierre de caja", "/modulo/ventas-apertura"],
    ["reportes", "Reportes", "/reportes"],
    ["pedidos mesa", "Pedidos de restaurante", "/modulo/restaurante-pedidos"],
  ])("'%s' encuentra %s", (q, label, path) => {
    expect(found(q, label)).toEqual({ label, path });
  });

  it("ignora tildes y mayúsculas, y busca en el menú", () => {
    expect(searchEntries("TESORERIA").some((e) => e.slug === "tesoreria")).toBe(true);
    expect(searchEntries("kardex").some((e) => e.slug === "almacen-kardex")).toBe(true);
  });

  it("respeta permisos y no devuelve nada vacío", () => {
    expect(searchEntries("   ")).toEqual([]);
    expect(searchEntries("ventas", 8, () => false)).toEqual([]);
  });
});
