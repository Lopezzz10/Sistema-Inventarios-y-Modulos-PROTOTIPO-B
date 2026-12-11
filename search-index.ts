// NUEVO ARCHIVO: índice de búsqueda global de la barra superior.
// Busca en los requisitos funcionales (tabla de requisitos) y en el menú (grupos y subopciones).
import { navigation, slugify } from "./navigation";

export interface SearchEntry {
  label: string;
  description?: string;
  to: string;
  params?: Record<string, string>;
}

// NUEVO: requisitos funcionales de la tabla y la pantalla donde se cumplen.
const REQUIREMENTS: SearchEntry[] = [
  {
    label: "Autenticación y roles", // NUEVO: fila que faltaba en la lista
    description: "Iniciar sesión con usuario y contraseña y mostrar solo las opciones autorizadas para el rol.",
    to: "/modulo/$slug",
    params: { slug: "configuracion-usuarios" },
  },
  {
    label: "Gestión de productos",
    description: "Crear, consultar, editar e inactivar productos con código, nombre, categoría, precio, impuesto y stock mínimo.",
    to: "/productos",
  },
  {
    label: "Control de inventario",
    description: "Actualiza el stock al confirmar o anular una venta o compra y alerta cuando llegue al stock mínimo.",
    to: "/productos",
  },
  {
    label: "Gestión de clientes y proveedores",
    description: "Registrar, buscar y editar clientes y proveedores, sin duplicar el número de identificación.",
    to: "/clientes",
  },
  {
    label: "Registro de compras y gastos",
    description: "Registrar compras con proveedor, productos, cantidades y costos, y gastos con concepto, fecha y valor.",
    to: "/modulo/$slug",
    params: { slug: "compras-facturas" },
  },
  {
    label: "Registro de ventas",
    description: "Registrar ventas y calcular automáticamente subtotal, descuentos, impuestos y total.",
    to: "/ventas",
  },
  {
    label: "Facturación electrónica",
    description: "Generar, firmar y enviar al SRI facturas, retenciones y liquidaciones de compra, y registrar su estado de autorización.",
    to: "/modulo/$slug",
    params: { slug: "documentos-sri-facturas-electronicas" },
  },
  {
    label: "Apertura y cierre de caja",
    description: "Registrar el monto inicial, los movimientos y el monto contado, y calcular la diferencia al cierre.",
    to: "/modulo/$slug",
    params: { slug: "ventas-apertura" },
  },
  {
    label: "Reportes",
    description: "Generar reportes de ventas, compras e inventario filtrados por fechas y exportables a PDF.",
    to: "/reportes",
  },
  {
    label: "Pedidos de restaurante",
    description: "Registrar pedidos por mesa, enviarlos a cocina y convertirlos en una venta.",
    to: "/modulo/$slug",
    params: { slug: "restaurante-pedidos" },
  },
];

// NUEVO: sin tildes y en minúsculas, para que "facturacion" encuentre "Facturación".
const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function menuEntries(): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const item of navigation) {
    if ("path" in item && item.path) out.push({ label: item.label, to: item.path });
    else if ("children" in item && item.children) {
      for (const child of item.children) {
        out.push({
          label: `${item.label} · ${child}`,
          to: "/modulo/$slug",
          params: { slug: slugify(`${item.label} ${child}`) },
        });
      }
    }
  }
  return out;
}

// NUEVO: cada palabra de la búsqueda debe aparecer (en cualquier orden) en el nombre o la descripción.
export function searchEntries(query: string, limit = 8): SearchEntry[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const all = [...REQUIREMENTS, ...menuEntries()];
  return all
    .filter((e) => {
      const text = normalize(`${e.label} ${e.description ?? ""}`);
      return tokens.every((t) => text.includes(t));
    })
    .slice(0, limit);
}
