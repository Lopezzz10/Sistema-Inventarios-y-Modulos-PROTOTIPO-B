// NUEVO ARCHIVO: interruptor de módulos (RNF-06).
// Un módulo desactivado sale del menú, no abre por URL y no se usa en el dashboard.
// Los módulos de núcleo nunca se desactivan. Las rutas se derivan de navigation.ts para no repetir la lista.
import { navigation, slugify } from "./navigation";
import type { Role } from "./auth";

export interface ModuleDef {
  key: string;
  name: string;
  menuLabel: string; // etiqueta del menú principal al que pertenece
  core: boolean;
  routes: string[]; // slugs de /modulo/<slug> que pertenecen al módulo
}

// Rutas de un grupo del menú: su propio slug y el de cada subopción (igual que layout.tsx).
function menuRoutes(label: string): string[] {
  const item = navigation.find((i) => i.label === label);
  const children = item && "children" in item && item.children ? item.children : [];
  return [slugify(label), ...children.map((c) => slugify(`${label} ${c}`))];
}

export const MODULES: ModuleDef[] = [
  { key: "inicio", name: "Inicio", menuLabel: "Inicio", core: true, routes: [] },
  { key: "productos", name: "Productos", menuLabel: "Productos", core: true, routes: [] },
  { key: "ventas", name: "Ventas", menuLabel: "Ventas", core: true, routes: menuRoutes("Ventas") },
  { key: "usuarios", name: "Usuarios", menuLabel: "Configuración", core: true, routes: ["configuracion-usuarios"] },
  { key: "restaurante", name: "Restaurante", menuLabel: "Restaurante", core: false, routes: menuRoutes("Restaurante") },
  { key: "menu-digital", name: "Menú Digital", menuLabel: "Menú Digital", core: false, routes: menuRoutes("Menú Digital") },
  { key: "recursos-humanos", name: "Recursos Humanos", menuLabel: "Recursos Humanos", core: false, routes: menuRoutes("Recursos Humanos") },
  { key: "produccion", name: "Producción", menuLabel: "Producción", core: false, routes: menuRoutes("Producción") },
  { key: "contabilidad", name: "Contabilidad", menuLabel: "Contabilidad", core: false, routes: menuRoutes("Contabilidad") },
  { key: "tesoreria", name: "Tesorería", menuLabel: "Tesorería", core: false, routes: menuRoutes("Tesorería") },
  { key: "extras", name: "Extras", menuLabel: "Extras", core: false, routes: menuRoutes("Extras") },
  { key: "respaldo", name: "Respaldo", menuLabel: "Respaldo", core: false, routes: menuRoutes("Respaldo") },
  { key: "reporte-ats", name: "Reporte ATS", menuLabel: "Reporte ATS", core: false, routes: menuRoutes("Reporte ATS") },
];

// true = activo. Si falta una clave, el módulo está activo.
export type ModuleState = Record<string, boolean>;

export const defaultModuleState = (): ModuleState => Object.fromEntries(MODULES.map((m) => [m.key, true]));

// Limpia lo guardado en localStorage: valores no booleanos se ignoran y el núcleo siempre queda activo.
export function sanitizeModuleState(raw: unknown): ModuleState {
  const state = defaultModuleState();
  if (raw && typeof raw === "object") {
    for (const m of MODULES) {
      const value = (raw as Record<string, unknown>)[m.key];
      if (typeof value === "boolean") state[m.key] = value;
    }
  }
  for (const m of MODULES) if (m.core) state[m.key] = true;
  return state;
}

export function isModuleEnabled(state: ModuleState, key: string): boolean {
  const m = MODULES.find((x) => x.key === key);
  if (!m) return true;
  return m.core || state[key] !== false;
}

// Solo el administrador cambia el estado. El núcleo no se puede desactivar.
export function setModuleEnabled(state: ModuleState, key: string, enabled: boolean, role?: Role): ModuleState {
  if (role !== "administrador") throw new Error("Solo el administrador puede activar o desactivar módulos.");
  const m = MODULES.find((x) => x.key === key);
  if (!m) throw new Error("Módulo desconocido.");
  if (m.core) throw new Error(`${m.name} es núcleo y no se puede desactivar.`);
  return { ...state, [key]: enabled };
}

export function moduleForSlug(slug: string): ModuleDef | undefined {
  return MODULES.find((m) => m.routes.includes(slug));
}

// Una ruta /modulo/<slug> está disponible si no pertenece a un módulo desactivado.
export function isSlugEnabled(state: ModuleState, slug: string): boolean {
  const m = moduleForSlug(slug);
  return !m || isModuleEnabled(state, m.key);
}

// Para los encabezados del menú principal, que se identifican por su etiqueta.
export function isMenuLabelEnabled(state: ModuleState, label: string): boolean {
  const m = MODULES.find((x) => x.menuLabel === label && !x.core);
  return !m || isModuleEnabled(state, m.key);
}
