// NUEVO ARCHIVO: inicio de sesión, roles y permisos de EQSOFT (simulado en el navegador).
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { navigation, slugify } from "./navigation";

/* ------------------------------------------------------------------ */
/* Áreas de acceso (lo que el administrador puede conceder)            */
/* ------------------------------------------------------------------ */

export const AREAS = [
  { key: "ventas", label: "Ventas y facturación" },
  { key: "clientes", label: "Clientes y CRM" },
  { key: "productos", label: "Productos" },
  { key: "inventario", label: "Almacén e inventario" },
  { key: "compras", label: "Compras y proveedores" },
  { key: "reportes", label: "Reportes inteligentes" },
  { key: "finanzas", label: "Tesorería y contabilidad" },
  { key: "rrhh", label: "Recursos humanos" },
  { key: "restaurante", label: "Restaurante · mesas, pedidos y cocina" }, // NUEVO
  { key: "cobro-restaurante", label: "Restaurante · cobro de mesas" }, // NUEVO
] as const;

export type Area = (typeof AREAS)[number]["key"];
// "configuracion" es exclusiva del administrador; "public" es visible para cualquier sesión.
export type Guard = Area | "configuracion" | "public";

/* ------------------------------------------------------------------ */
/* Roles                                                               */
/* ------------------------------------------------------------------ */

export type Role = "administrador" | "vendedor" | "inventario" | "mesero" | "personalizado"; // NUEVO: mesero

export const ROLE_ORDER: Role[] = ["administrador", "vendedor", "inventario", "mesero", "personalizado"];

export const ROLE_INFO: Record<Role, { label: string; description: string; areas: Area[] | "all" }> = {
  administrador: {
    label: "Administrador",
    description: "Control total del sistema, incluidos los usuarios y la configuración.",
    areas: "all",
  },
  vendedor: {
    label: "Vendedor / Cajero",
    description: "Ventas, clientes, productos y cobro de mesas del restaurante.",
    areas: ["ventas", "clientes", "productos", "restaurante", "cobro-restaurante"], // NUEVO: restaurante
  },
  inventario: {
    label: "Encargado de inventario y compras",
    description: "Productos, almacén, inventario y compras.",
    areas: ["productos", "inventario", "compras"],
  },
  mesero: {
    label: "Mesero",
    description: "Mesas, pedidos y cocina. Ingresa por el acceso de Meseros.",
    areas: ["restaurante"],
  }, // NUEVO
  personalizado: {
    label: "Personalizado",
    description: "Permisos elegidos por el administrador para este usuario.",
    areas: [],
  },
};

export type AppUser = {
  id: string;
  username: string;
  password: string;
  name: string;
  role: Role;
  areas: Area[]; // solo se usa cuando el rol es "personalizado"
  active: boolean;
};

export type UserInput = {
  name: string;
  username: string;
  password?: string | undefined;
  role: Role;
  areas: Area[];
  active: boolean;
};

export const SEED_USERS: AppUser[] = [
  { id: "u-admin", username: "admin", password: "admin123", name: "Andrea Molina", role: "administrador", areas: [], active: true },
  { id: "u-cajero", username: "cajero", password: "cajero123", name: "Luis Vera", role: "vendedor", areas: [], active: true },
  { id: "u-inventario", username: "inventario", password: "inventario123", name: "Carlos Mendoza", role: "inventario", areas: [], active: true },
  { id: "u-mesero", username: "mesero", password: "mesero123", name: "Pedro Ortiz", role: "mesero", areas: [], active: true }, // NUEVO
];

/* ------------------------------------------------------------------ */
/* Reglas de permisos (funciones puras, probables con tests)           */
/* ------------------------------------------------------------------ */

export function permissionsOf(user: AppUser): Area[] {
  if (user.role === "personalizado") return user.areas;
  const preset = ROLE_INFO[user.role].areas;
  return preset === "all" ? AREAS.map((a) => a.key) : preset;
}

export function canAccess(user: AppUser | null, guard: Guard): boolean {
  if (guard === "public") return true;
  if (!user || !user.active) return false;
  if (user.role === "administrador") return true;
  if (guard === "configuracion") return false;
  return permissionsOf(user).includes(guard);
}

export function describePermissions(user: AppUser): string {
  if (user.role === "administrador") return "Control total del sistema";
  const labels = permissionsOf(user).map((key) => AREAS.find((a) => a.key === key)?.label ?? key);
  return labels.length ? labels.join(", ") : "Sin módulos asignados";
}

// Cada entrada del menú principal pertenece a un área. Lo no listado queda solo para administradores.
const LABEL_GUARD: Record<string, Guard> = {
  Inicio: "public",
  "Obtén tu firma!": "public",
  Ventas: "ventas",
  "Documentos SRI": "ventas",
  "Órdenes de trabajo": "ventas",
  "Servicio Técnicos": "ventas",
  Clientes: "clientes",
  CRM: "clientes",
  Productos: "productos",
  Almacén: "inventario",
  Producción: "inventario",
  Compras: "compras",
  "Reportes Inteligentes": "reportes",
  Tesorería: "finanzas",
  Contabilidad: "finanzas",
  "Recursos Humanos": "rrhh",
  Restaurante: "restaurante", // NUEVO
};

const PATH_LABEL: Record<string, string> = {
  "/": "Inicio",
  "/productos": "Productos",
  "/clientes": "Clientes",
  "/ventas": "Ventas",
  "/documentos": "Documentos SRI",
  "/reportes": "Reportes Inteligentes",
};

export function guardForLabel(label: string): Guard {
  return LABEL_GUARD[label] ?? "configuracion";
}

function topLabelForSlug(slug: string): string | null {
  for (const item of navigation) {
    if (slugify(item.label) === slug) return item.label;
    if ("children" in item && item.children) {
      for (const child of item.children) {
        if (slugify(`${item.label} ${child}`) === slug) return item.label;
      }
    }
  }
  return null;
}

// NUEVO: submenús que requieren un permiso propio dentro de su módulo.
const CHILD_GUARD: Record<string, Guard> = { "restaurante-cobrar": "cobro-restaurante" };

export function guardForPath(pathname: string): Guard {
  if (pathname.startsWith("/modulo/")) {
    const slug = pathname.slice("/modulo/".length);
    if (CHILD_GUARD[slug]) return CHILD_GUARD[slug];
    const label = topLabelForSlug(slug);
    return label ? guardForLabel(label) : "configuracion";
  }
  const label = PATH_LABEL[pathname];
  return label ? guardForLabel(label) : "public";
}

export type LoginMode = "staff" | "mesero";

// NUEVO: valida credenciales. Las cuentas de mesero sólo entran por el acceso de Meseros, y viceversa.
export function findLogin(
  users: AppUser[],
  username: string,
  password: string,
  mode: LoginMode,
): { user: AppUser } | { error: string } {
  const found = users.find((u) => u.username === username.trim().toLowerCase());
  if (!found || found.password !== password) return { error: "Usuario o contraseña incorrectos." };
  if (!found.active) return { error: "Esta cuenta está desactivada. Consulta al administrador." };
  if (mode === "mesero" && found.role !== "mesero") return { error: "Esta cuenta no es de mesero. Usa el acceso administrativo." };
  if (mode === "staff" && found.role === "mesero") return { error: "Las cuentas de mesero ingresan por el acceso de Meseros." };
  return { user: found };
}

export function initialsOf(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

const MIN_PASSWORD = 4;

const isActiveAdmin = (u: AppUser) => u.role === "administrador" && u.active;
const countActiveAdmins = (users: AppUser[]) => users.filter(isActiveAdmin).length;

export function checkUserChange(users: AppUser[], input: UserInput, editingId?: string): string | null {
  const name = input.name.trim();
  const username = input.username.trim().toLowerCase();
  const password = input.password ?? "";
  if (!name) return "Escribe el nombre del usuario.";
  if (!username) return "Escribe un nombre de usuario.";
  if (/\s/.test(username)) return "El nombre de usuario no puede tener espacios.";
  if (users.some((u) => u.username === username && u.id !== editingId)) {
    return "Ese nombre de usuario ya existe.";
  }
  if ((!editingId || password) && password.length < MIN_PASSWORD) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`;
  }
  const current = users.find((u) => u.id === editingId);
  const keepsAdmin = input.role === "administrador" && input.active;
  if (current && isActiveAdmin(current) && !keepsAdmin && countActiveAdmins(users) <= 1) {
    return "Debe quedar al menos un administrador activo.";
  }
  return null;
}

export function checkUserRemoval(users: AppUser[], id: string, currentId: string): string | null {
  if (id === currentId) return "No puedes eliminar tu propia cuenta.";
  const target = users.find((u) => u.id === id);
  if (target && isActiveAdmin(target) && countActiveAdmins(users) <= 1) {
    return "Debe quedar al menos un administrador activo.";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Estado: usuarios y sesión guardados en este navegador               */
/* ------------------------------------------------------------------ */

type AuthValue = {
  ready: boolean;
  users: AppUser[];
  user: AppUser | null;
  login: (username: string, password: string, mode?: LoginMode) => string | null;
  logout: () => void;
  saveUser: (input: UserInput, id?: string) => string | null;
  removeUser: (id: string) => string | null;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const usersStore = useLocalStorage<AppUser[]>("eqsoft-users-v1", SEED_USERS);
  // NUEVO: navegadores con usuarios guardados antes del módulo de restaurante reciben la cuenta de mesero.
  const savedUsers = usersStore.value;
  const hasMesero = savedUsers.some((u) => u.role === "mesero");
  const seedMesero = SEED_USERS.find((u) => u.role === "mesero")!;
  const sessionStore = useLocalStorage<string | null>("eqsoft-session-v1", null);
  const users = savedUsers;
  const sessionId = sessionStore.value;
  const setUsers = usersStore.update;
  useEffect(() => {
    if (usersStore.ready && !hasMesero)
      setUsers((prev) => (prev.some((u) => u.role === "mesero") ? prev : [...prev, seedMesero]));
  }, [usersStore.ready, hasMesero, setUsers, seedMesero]);
  const setSession = sessionStore.update;
  const ready = usersStore.ready && sessionStore.ready;

  const user = useMemo(
    () => (ready && sessionId ? (users.find((u) => u.id === sessionId && u.active) ?? null) : null),
    [ready, sessionId, users],
  );

  const login = useCallback(
    (username: string, password: string, mode: LoginMode = "staff") => {
      const result = findLogin(users, username, password, mode);
      if ("error" in result) return result.error;
      setSession(result.user.id);
      return null;
    },
    [users, setSession],
  );

  const logout = useCallback(() => setSession(null), [setSession]);

  const saveUser = useCallback(
    (input: UserInput, id?: string) => {
      const error = checkUserChange(users, input, id);
      if (error) return error;
      const previous = users.find((u) => u.id === id);
      const record: AppUser = {
        id: id ?? crypto.randomUUID(),
        username: input.username.trim().toLowerCase(),
        password: input.password || previous?.password || "",
        name: input.name.trim(),
        role: input.role,
        areas: input.role === "personalizado" ? input.areas : [],
        active: input.active,
      };
      setUsers((prev) => (id ? prev.map((u) => (u.id === id ? record : u)) : [...prev, record]));
      return null;
    },
    [users, setUsers],
  );

  const removeUser = useCallback(
    (id: string) => {
      const error = checkUserRemoval(users, id, sessionId ?? "");
      if (error) return error;
      setUsers((prev) => prev.filter((u) => u.id !== id));
      return null;
    },
    [users, sessionId, setUsers],
  );

  const value = useMemo(
    () => ({ ready, users, user, login, logout, saveUser, removeUser }),
    [ready, users, user, login, logout, saveUser, removeUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("EQSOFT requiere su proveedor de autenticación.");
  return ctx;
}
