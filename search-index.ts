// NUEVO ARCHIVO: índice de búsqueda global de la barra superior.
// Busca en el menú (grupos y subopciones) y en los requisitos funcionales de la tabla de requisitos.
import { navigation, slugify } from "./navigation";

export interface SearchEntry {
  label: string;
  description?: string;
  to: string;
  params?: Record<string, string>;
}

// Requisitos funcionales (imagen de la tabla de requisitos) y su pantalla destino.
const REQUIREMENTS: SearchEntry[] = [
  { label: "Gestión de productos", description: "Crear, consultar, editar e inactivar productos con código, nombre, categoría, precio, impuesto y stock mínimo.", to: "/productos" },
  { label: "Control de inventario", description: "Actualiza el stock al confirmar o anular una venta o compra y alerta cuando llegue al stock mínimo.", to: "/productos" },
  { label: "Gestión de clientes y proveedores", description: "Registrar, buscar y editar clientes y proveedores, sin duplicar el número de identificación.", to: "/clientes" },
  { label: "Registro de compras y gastos", description: "Registrar compras con proveedor, productos, cantidades y costos, gastos con concepto, fecha y valor.", to: "/modulo/$slug", params: { slug: "compras-facturas" } },
  { label: "Registro de ventas", description: "Registrar ventas y calcular automáticamente subtotal, descuentos, impuestos y total.", to: "/ventas" },
  { label: "Facturación electrónica", description: "Generar, firmar y enviar al SRI facturas, retenciones y liquidaciones de compra.", to: "/modulo/$slug", params: { slug: "documentos-sri-facturas-electronicas" } },
  { label: "Apertura y cierre de caja", description: "Registrar el monto inicial, los movimientos y el monto contado, y calcular la diferencia al cierre.", to: "/modulo/$slug", params: { slug: "ventas-apertura" } },
  { label: "Reportes", description: "Generar reportes de ventas, compras e inventario filtrados por fechas y exportables a PDF.", to: "/reportes" },
  { label: "Pedidos de restaurante", description: "Registrar pedidos por mesa, enviarlos a cocina y convertirlos en una venta.", to: "/modulo/$slug", params: { slug: "restaurante-pedidos" } },
];

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function menuEntries(): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const item of navigation) {
    if ("path" in item && item.path) out.push({ label: item.label, to: item.path });
    else if ("children" in item && item.children) {
      for (const child of item.children) {
        out.push({ label: `${item.label} · ${child}`, to: "/modulo/$slug", params: { slug: slugify(`${item.label} ${child}`) } });
      }
    }
  }
  return out;
}

export function searchEntries(query: string, limit = 8): SearchEntry[] {
  const q = normalize(query);
  if (!q) return [];
  const all = [...REQUIREMENTS, ...menuEntries()];
  return all
    .filter((e) => normalize(`${e.label} ${e.description ?? ""}`).includes(q))
    .slice(0, limit);
}
