// NUEVO ARCHIVO: inicio de sesión, roles y permisos de EQSOFT (simulado en el navegador).
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { hashPassword, newId, verifyPassword, type PasswordRecord } from "./password"; // NUEVO (CAMBIO: newId)
import { useLocalStorage } from "@/hooks/use-local-storage";
import { navigation, slugify } from "./navigation";

/* ------------------------------------------------------------------ */
/* Áreas de acceso (lo que el administrador puede conceder)            */
/* ------------------------------------------------------------------ */

export const AREAS = [
  { key: "ventas", label: "Ventas y facturación" },
  { key: "clientes", label: "Clientes y CRM" },
  { key: "productos", label: "Productos" },
  { key: "menu-digital", label: "Menú digital · generar QR" }, // NUEVO (mesero)
  { key: "firma", label: "Firma electrónica" }, // NUEVO: solo administrador
  { key: "clientes-avanzado", label: "Clientes · CRM, cobros, reportes y configuración" }, // NUEVO
  { key: "inventario", label: "Almacén e inventario" },
  { key: "compras", label: "Compras y proveedores" },
  { key: "reportes", label: "Reportes inteligentes" },
  { key: "finanzas", label: "Tesorería y contabilidad" },
  { key: "rrhh", label: "Recursos humanos" },
  { key: "restaurante", label: "Restaurante · mesas, pedidos y cocina" }, // NUEVO
  { key: "cobro-restaurante", label: "Restaurante · cobro de mesas" }, // NUEVO
  { key: "auditoria", label: "Auditoría entre empresas" }, // NUEVO (auditoría)
] as const;

// NUEVO (auditoría): empresas registradas. Para agregar un negocio, añade una entrada aquí.
export const EMPRESAS: { id: string; nombre: string }[] = [
  { id: "comercial-demo", nombre: "COMERCIAL DEMO" },
  { id: "ferreteria-demo", nombre: "FERRETERÍA DEMO" }, // NUEVO: segundo negocio de ejemplo
];

export function nombresDeEmpresas(ids: readonly string[] = []): string {
  if (!ids.length) return "Ninguna";
  return ids.map((id) => EMPRESAS.find((e) => e.id === id)?.nombre ?? id).join(", ");
}

export type Area = (typeof AREAS)[number]["key"];
// "configuracion" es exclusiva del administrador; "public" es visible para cualquier sesión.
export type Guard = Area | "configuracion" | "public";

/* ------------------------------------------------------------------ */
/* Roles                                                               */
/* ------------------------------------------------------------------ */

// NUEVO (auditoría): "auditor" es de solo lectura y solo ve las empresas asignadas.
export type Role = "administrador" | "vendedor" | "inventario" | "mesero" | "auditor" | "personalizado";

export const ROLE_ORDER: Role[] = ["administrador", "vendedor", "inventario", "mesero", "auditor", "personalizado"]; // MODIFICADO (auditoría)

export const ROLE_INFO: Record<Role, { label: string; description: string; areas: Area[] | "all" }> = {
  administrador: {
    label: "Administrador",
    description: "Control total del sistema, incluidos los usuarios y la configuración.",
    areas: "all",
  },
  vendedor: {
    label: "Vendedor / Cajero",
    description: "Ventas, clientes, productos y cobro de mesas del restaurante.",
    areas: ["ventas", "clientes", "clientes-avanzado", "productos", "restaurante", "cobro-restaurante"], // NUEVO: restaurante; clientes-avanzado conserva lo que ya veía
  },
  inventario: {
    label: "Encargado de inventario y compras",
    description: "Productos, almacén, inventario y compras.",
    areas: ["productos", "inventario", "compras"],
  },
  mesero: {
    label: "Mesero",
    description: "Mesas, pedidos y cocina. Consulta productos y clientes (solo lectura), genera códigos QR de mesa y revisa en la auditoría sus propias acciones y las del restaurante. Ingresa por el acceso de Meseros.",
    areas: ["restaurante", "auditoria", "productos", "clientes", "menu-digital"], // NUEVO: productos y clientes en solo lectura; generar QR
  }, // NUEVO
  auditor: {
    // NUEVO (auditoría)
    label: "Auditor (solo lectura)",
    description: "Consulta la auditoría de las empresas asignadas. No puede modificar datos.",
    areas: ["auditoria"],
  },
  personalizado: {
    label: "Personalizado",
    description: "Permisos elegidos por el administrador para este usuario.",
    areas: [],
  },
};

export type AppUser = {
  id: string;
  username: string;
  name: string;
  role: Role;
  areas: Area[]; // solo se usa cuando el rol es "personalizado"
  active: boolean;
  empresaIds?: string[]; // NUEVO (auditoría): negocios que puede consultar un auditor
  passwordHash?: PasswordRecord; // NUEVO: lo que se guarda; nunca la contraseña
  password?: string; // NUEVO: formato anterior en texto plano; solo para migrar y para las cuentas demo del código
};

// NUEVO: convierte a hash las cuentas que aún tienen contraseña en texto plano.
export async function migratePlaintextUsers(users: AppUser[]): Promise<AppUser[]> {
  return Promise.all(
    users.map(async (u) => {
      if (u.password === undefined) return u;
      const { password, ...rest } = u;
      return { ...rest, passwordHash: await hashPassword(password) };
    }),
  );
}

export type UserInput = {
  name: string;
  username: string;
  password?: string | undefined;
  role: Role;
  areas: Area[];
  empresaIds?: string[]; // NUEVO (auditoría)
  active: boolean;
};

export const SEED_USERS: AppUser[] = [
  { id: "u-admin", username: "admin", password: "admin123", name: "Andrea Molina", role: "administrador", areas: [], active: true },
  { id: "u-cajero", username: "cajero", password: "cajero123", name: "Luis Vera", role: "vendedor", areas: [], active: true },
  { id: "u-inventario", username: "inventario", password: "inventario123", name: "Carlos Mendoza", role: "inventario", areas: [], active: true },
  { id: "u-mesero", username: "mesero", password: "mesero123", name: "Pedro Ortiz", role: "mesero", areas: [], active: true, empresaIds: ["comercial-demo"] }, // NUEVO
  // NUEVO (auditoría): cuenta de auditor externo, ligada a la empresa demo.
  { id: "u-auditor", username: "auditor", password: "auditor123", name: "Auditor externo", role: "auditor", areas: [], active: true, empresaIds: ["comercial-demo"] },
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

// NUEVO (auditoría): el auditor solo consulta; las pantallas genéricas ocultan las acciones de escritura.
export function isReadOnlyUser(user: AppUser | null): boolean {
  return user?.role === "auditor";
}

// NUEVO: indica si el usuario solo puede consultar un área concreta (sin crear, editar ni activar).
export function isReadOnlyFor(user: AppUser | null, area: Area): boolean {
  if (!user) return false;
  if (user.role === "auditor") return true;
  return user.role === "mesero" && (area === "productos" || area === "clientes");
}

export function describePermissions(user: AppUser): string {
  if (user.role === "administrador") return "Control total del sistema";
  const labels = permissionsOf(user).map((key) => AREAS.find((a) => a.key === key)?.label ?? key);
  return labels.length ? labels.join(", ") : "Sin módulos asignados";
}

// NUEVO (auditoría): indica si un rol (o un personalizado con sus áreas) incluye la auditoría.
export function grantsAuditArea(role: Role, areas: readonly Area[]): boolean {
  if (role === "personalizado") return areas.includes("auditoria");
  const preset = ROLE_INFO[role].areas;
  return preset === "all" || preset.includes("auditoria");
}

// Cada entrada del menú principal pertenece a un área. Lo no listado queda solo para administradores.
const LABEL_GUARD: Record<string, Guard> = {
  Inicio: "public",
  "Obtén tu firma!": "firma", // NUEVO: antes era público
  Ventas: "ventas",
  "Documentos SRI": "ventas",
  "Órdenes de trabajo": "ventas",
  "Servicio Técnicos": "ventas",
  Clientes: "clientes",
  CRM: "clientes-avanzado", // NUEVO: CRM es parte de lo avanzado de clientes
  Productos: "productos",
  Almacén: "inventario",
  Producción: "inventario",
  Compras: "compras",
  "Reportes Inteligentes": "reportes",
  Tesorería: "finanzas",
  Contabilidad: "finanzas",
  "Recursos Humanos": "rrhh",
  Restaurante: "restaurante", // NUEVO
  "Menú Digital": "menu-digital", // NUEVO
  AUDITORIAS: "auditoria", // NUEVO (auditoría): antes caía en "configuracion" y solo lo veía el administrador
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
const CHILD_GUARD: Record<string, Guard> = {
  "restaurante-cobrar": "cobro-restaurante",
  "menu-digital-configuracion": "configuracion", // NUEVO: solo el administrador configura el menú digital
};

export function guardForPath(pathname: string): Guard {
  if (pathname.startsWith("/modulo/")) {
    const slug = pathname.slice("/modulo/".length);
    if (CHILD_GUARD[slug]) return CHILD_GUARD[slug];
    const label = topLabelForSlug(slug);
    // NUEVO: los submenús de Clientes distintos de la lista requieren el permiso avanzado.
    if (label === "Clientes" && slug !== "clientes-clientes") return "clientes-avanzado";
    return label ? guardForLabel(label) : "configuracion";
  }
  const label = PATH_LABEL[pathname];
  return label ? guardForLabel(label) : "public";
}

export type LoginMode = "staff" | "mesero";

// NUEVO: valida credenciales. Las cuentas de mesero sólo entran por el acceso de Meseros, y viceversa.
export async function findLogin(
  users: AppUser[],
  username: string,
  password: string,
  mode: LoginMode,
): Promise<{ user: AppUser; upgraded?: AppUser } | { error: string }> {
  const found = users.find((u) => u.username === username.trim().toLowerCase());
  if (!found) return { error: "Usuario o contraseña incorrectos." };
  // NUEVO: se compara con el hash; solo una cuenta aún en texto plano se compara directamente.
  const valid = found.passwordHash
    ? await verifyPassword(password, found.passwordHash)
    : found.password !== undefined && found.password === password;
  if (!valid) return { error: "Usuario o contraseña incorrectos." };
  if (!found.active) return { error: "Esta cuenta está desactivada. Consulta al administrador." };
  if (mode === "mesero" && found.role !== "mesero") return { error: "Esta cuenta no es de mesero. Usa el acceso administrativo." };
  if (mode === "staff" && found.role === "mesero") return { error: "Las cuentas de mesero ingresan por el acceso de Meseros." };
  if (found.passwordHash) return { user: found };
  // NUEVO: primer inicio de sesión exitoso de una cuenta antigua: se guarda solo el hash.
  const upgraded = (await migratePlaintextUsers([found]))[0]!;
  return { user: upgraded, upgraded };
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

export async function checkUserChange(users: AppUser[], input: UserInput, editingId?: string): Promise<string | null> {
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
  login: (username: string, password: string, mode?: LoginMode) => Promise<string | null>;
  logout: () => void;
  saveUser: (input: UserInput, id?: string) => Promise<string | null>;
  removeUser: (id: string) => Promise<string | null>;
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
  // NUEVO: el hook guarda el valor inicial al hidratar, así que las contraseñas en texto plano se convierten a hash aquí.
  // NUEVO (auditoría): la cuenta de auditor se agrega una sola vez a navegadores antiguos.
  // La marca evita que reaparezca si el administrador la elimina.
  const auditorSeedStore = useLocalStorage<boolean>("eqsoft-seed-auditor-v1", false);
  const seedAuditor = SEED_USERS.find((u) => u.role === "auditor")!;
  const needsAuditorSeed = auditorSeedStore.ready && !auditorSeedStore.value;
  const setAuditorSeeded = auditorSeedStore.update;
  // NUEVO (auditoría): la cuenta de mesero de navegadores antiguos no tenía empresas; se le asigna la de cabecera una vez.
  const meseroScopeStore = useLocalStorage<boolean>("eqsoft-seed-mesero-scope-v1", false);
  const needsMeseroScope = meseroScopeStore.ready && !meseroScopeStore.value;
  const setMeseroScoped = meseroScopeStore.update;
  useEffect(() => {
    if (!usersStore.ready || !auditorSeedStore.ready || !meseroScopeStore.ready) return;
    const needsMesero = !hasMesero;
    const needsAuditor = needsAuditorSeed && !savedUsers.some((u) => u.role === "auditor");
    const needsHash = savedUsers.some((u) => u.password !== undefined);
    if (!needsMesero && !needsAuditor && !needsHash && !needsMeseroScope) {
      if (needsAuditorSeed) setAuditorSeeded(true);
      return;
    }
    let cancelled = false;
    void (async () => {
      const current = await migratePlaintextUsers(savedUsers);
      const base = needsMeseroScope
        ? current.map((u) =>
            u.id === "u-mesero" && u.role === "mesero" && !u.empresaIds?.length ? { ...u, empresaIds: [EMPRESAS[0]!.id] } : u,
          )
        : current;
      const extra = [...(needsMesero ? [seedMesero] : []), ...(needsAuditor ? [seedAuditor] : [])];
      const seeded = await migratePlaintextUsers(extra);
      if (cancelled) return;
      setUsers([...base, ...seeded]);
      if (needsAuditorSeed) setAuditorSeeded(true);
      if (needsMeseroScope) setMeseroScoped(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [
    usersStore.ready,
    auditorSeedStore.ready,
    meseroScopeStore.ready,
    needsAuditorSeed,
    needsMeseroScope,
    hasMesero,
    savedUsers,
    setUsers,
    seedMesero,
    seedAuditor,
    setAuditorSeeded,
    setMeseroScoped,
  ]);
  const setSession = sessionStore.update;
  const ready = usersStore.ready && sessionStore.ready;

  const user = useMemo(
    () => (ready && sessionId ? (users.find((u) => u.id === sessionId && u.active) ?? null) : null),
    [ready, sessionId, users],
  );

  const login = useCallback(
    async (username: string, password: string, mode: LoginMode = "staff") => {
      const result = await findLogin(users, username, password, mode);
      if ("error" in result) return result.error;
      if (result.upgraded) {
        const upgraded = result.upgraded; // NUEVO: guarda el hash de la cuenta antigua
        setUsers((prev) => prev.map((u) => (u.id === upgraded.id ? upgraded : u)));
      }
      setSession(result.user.id);
      return null;
    },
    [users, setSession, setUsers],
  );

  const logout = useCallback(() => setSession(null), [setSession]);

  const saveUser = useCallback(
    async (input: UserInput, id?: string) => {
      const error = await checkUserChange(users, input, id);
      if (error) return error;
      const previous = users.find((u) => u.id === id);
      const password = input.password || "";
      // NUEVO: si no se escribe contraseña nueva se conserva la anterior, ya como hash.
      const passwordHash = password
        ? await hashPassword(password)
        : (previous?.passwordHash ?? (previous?.password !== undefined ? await hashPassword(previous.password) : undefined));
      const record: AppUser = {
        id: id ?? newId(), // CAMBIO: funciona también sin contexto seguro
        username: input.username.trim().toLowerCase(),
        name: input.name.trim(),
        role: input.role,
        areas: input.role === "personalizado" ? input.areas : [],
        active: input.active,
        // NUEVO (auditoría): solo los auditores conservan la lista de empresas.
        ...(grantsAuditArea(input.role, input.areas) ? { empresaIds: input.empresaIds ?? [] } : {}),
        ...(passwordHash ? { passwordHash } : {}),
      };
      // NUEVO: cualquier cuenta en texto plano se convierte antes de guardar la lista.
      const migrated = await migratePlaintextUsers(users);
      setUsers(id ? migrated.map((u) => (u.id === id ? record : u)) : [...migrated, record]);
      return null;
    },
    [users, setUsers],
  );

  const removeUser = useCallback(
    async (id: string) => {
      const error = checkUserRemoval(users, id, sessionId ?? "");
      if (error) return error;
      const migrated = await migratePlaintextUsers(users); // NUEVO
      setUsers(migrated.filter((u) => u.id !== id));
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

// NUEVO (auditoría): usuario de la sesión actual, o null fuera del proveedor.
export function useCurrentUser(): AppUser | null {
  return useContext(AuthContext)?.user ?? null;
}
