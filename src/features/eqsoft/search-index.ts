// Índice de la búsqueda global de la barra superior.
// Busca en los requisitos funcionales y en todo el menú (módulos y subopciones),
// usando las mismas rutas que el menú lateral.
import { navigation, slugify } from "./navigation";

export interface SearchEntry {
  label: string;
  description?: string;
  keywords?: string;
  to: "/" | "/clientes" | "/ventas" | "/productos" | "/reportes" | "/documentos" | "/modulo/$slug";
  slug?: string;
}

/** Ruta real de la entrada (para comprobar permisos y módulos activos). */
export const entryPath = (e: SearchEntry) => (e.slug ? `/modulo/${e.slug}` : e.to);

const REQUIREMENTS: SearchEntry[] = [
  {
    label: "Autenticación y roles",
    description:
      "Iniciar sesión con usuario y contraseña y mostrar solo las opciones autorizadas para el rol.",
    keywords: "login sesion usuario contrasena clave rol roles permisos acceso usuarios",
    to: "/modulo/$slug",
    slug: "configuracion-usuarios",
  },
  {
    label: "Gestión de productos",
    description:
      "Crear, consultar, editar e inactivar productos con código, nombre, categoría, precio, impuesto y stock mínimo.",
    keywords:
      "producto productos articulo item codigo precio iva impuesto categoria stock minimo inactivar",
    to: "/productos",
  },
  {
    label: "Control de inventario",
    description:
      "Actualiza el stock al confirmar o anular una venta o compra y alerta cuando llegue al stock mínimo.",
    keywords: "inventario stock existencia existencias kardex alerta minimo bodega",
    to: "/productos",
  },
  {
    label: "Gestión de clientes y proveedores",
    description:
      "Registrar, buscar y editar clientes y proveedores, sin duplicar el número de identificación.",
    keywords: "cliente clientes proveedor proveedores cedula ruc identificacion",
    to: "/clientes",
  },
  {
    label: "Registro de compras y gastos",
    description:
      "Registrar compras con proveedor, productos, cantidades y costos, y gastos con concepto, fecha y valor.",
    keywords: "compra compras gasto gastos costo costos factura proveedor",
    to: "/modulo/$slug",
    slug: "compras-facturas",
  },
  {
    label: "Registro de ventas",
    description:
      "Registrar ventas y calcular automáticamente subtotal, descuentos, impuestos y total.",
    keywords: "venta ventas facturar factura subtotal descuento descuentos iva total",
    to: "/ventas",
  },
  {
    label: "Facturación electrónica",
    description:
      "Generar, firmar y enviar al SRI facturas, retenciones y liquidaciones de compra, y registrar su estado de autorización.",
    keywords:
      "sri facturacion electronica factura firma firmar retencion retenciones liquidacion autorizacion autorizada xml",
    to: "/modulo/$slug",
    slug: "documentos-sri-facturas-electronicas",
  },
  {
    label: "Apertura y cierre de caja",
    description:
      "Registrar el monto inicial, los movimientos y el monto contado, y calcular la diferencia al cierre.",
    keywords: "caja apertura cierre arqueo monto inicial contado diferencia efectivo",
    to: "/modulo/$slug",
    slug: "ventas-apertura",
  },
  {
    label: "Reportes",
    description:
      "Generar reportes de ventas, compras e inventario filtrados por fechas y exportables a PDF.",
    keywords: "reporte reportes informe pdf exportar fechas ventas compras inventario",
    to: "/reportes",
  },
  {
    label: "Pedidos de restaurante",
    description: "Registrar pedidos por mesa, enviarlos a cocina y convertirlos en una venta.",
    keywords: "restaurante pedido pedidos mesa mesas cocina comanda mesero",
    to: "/modulo/$slug",
    slug: "restaurante-pedidos",
  },
];

// Casos especiales que el menú lateral abre en pantallas propias (ver layout.tsx → target()).
function routeFor(parent: string, child: string): Pick<SearchEntry, "to" | "slug"> {
  if (parent === "Clientes" && child === "Clientes") return { to: "/clientes" };
  if (parent === "Ventas" && child === "Facturar") return { to: "/ventas" };
  if (parent === "Almacén" && child === "Existencia") return { to: "/productos" };
  if (
    (parent === "Ventas" || parent === "Reportes Inteligentes") &&
    (child === "Reportes" || child === "Inventario Valorado")
  )
    return { to: "/reportes" };
  return { to: "/modulo/$slug", slug: slugify(`${parent} ${child}`) };
}

function menuEntries(): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const item of navigation) {
    if ("path" in item && item.path) {
      out.push({ label: item.label, to: item.path as SearchEntry["to"] });
      continue;
    }
    // Módulo principal (también los que no tienen subopciones, como "AUDITORIAS").
    if (item.label !== "Obtén tu firma!")
      out.push({ label: item.label, to: "/modulo/$slug", slug: slugify(item.label) });
    if ("children" in item && item.children) {
      for (const child of item.children) {
        out.push({ label: `${item.label} · ${child}`, ...routeFor(item.label, child) });
      }
    }
  }
  return out;
}

/** Minúsculas y sin tildes: "facturacion" encuentra "Facturación". */
export const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const ALL: SearchEntry[] = [...REQUIREMENTS, ...menuEntries()];
const HAYSTACK = new Map(
  ALL.map((e) => [e, normalize(`${e.label} ${e.description ?? ""} ${e.keywords ?? ""}`)]),
);

/**
 * Cada palabra escrita debe aparecer (en cualquier orden) en el nombre, la descripción
 * o las palabras clave. Los que coinciden con el nombre salen primero.
 * `allow` permite descartar pantallas sin permiso o con el módulo desactivado.
 */
export function searchEntries(
  query: string,
  limit = 8,
  allow: (e: SearchEntry) => boolean = () => true,
): SearchEntry[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const seen = new Set<string>();
  const scored: { e: SearchEntry; score: number }[] = [];
  for (const e of ALL) {
    const text = HAYSTACK.get(e)!;
    if (!tokens.every((t) => text.includes(t))) continue;
    if (!allow(e)) continue;
    const key = `${e.label}|${entryPath(e)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const label = normalize(e.label);
    const bonus = REQUIREMENTS.includes(e) ? 4 : 0; // los requisitos de la tabla salen primero
    const score =
      bonus + tokens.reduce((s, t) => s + (label.startsWith(t) ? 3 : label.includes(t) ? 2 : 0), 0);
    scored.push({ e, score });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.e);
}
