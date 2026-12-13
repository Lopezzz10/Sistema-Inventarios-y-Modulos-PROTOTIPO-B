// NUEVO ARCHIVO (auditoría): bitácora encadenada por hash y reglas de acceso por empresa.
// Funciones puras: no leen ni escriben almacenamiento; la persistencia la hace el store.
// Limitación: en el navegador, quien tenga acceso al equipo puede reconstruir la cadena.
// La integridad real requiere guardar y firmar las entradas en un servidor.
import type { Role } from "./auth";

export const GENESIS_HASH = "0".repeat(64);

export const AUDIT_ACTIONS = [
  "crear",
  "editar",
  "eliminar",
  "aprobar",
  "rechazar",
  "iniciar_sesion",
  "cerrar_sesion",
  "intento_fallido", // NUEVO: inicio de sesión rechazado (sin guardar la contraseña)
  "cambiar_permisos",
  "consultar",
  "auditoria", // NUEVO: nota manual de auditoría
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

// NUEVO: ámbitos a los que se puede asociar una auditoría. Sin ámbito = toda la empresa (general).
// "negocio" es el nombre comercial que reemplaza al de la empresa cuando la auditoría es de ese ámbito;
// "empresaId" indica en qué empresa opera ese negocio.
export type AuditScopeDef = { key: string; label: string; negocio?: string; empresaId?: string };
export const AUDIT_SCOPES: readonly AuditScopeDef[] = [
  { key: "restaurante", label: "Restaurante", negocio: "El buen comer", empresaId: "comercial-demo" },
];
export type AuditScope = "restaurante";

export function isAuditScope(value: string): value is AuditScope {
  return AUDIT_SCOPES.some((s) => s.key === value);
}

// Texto de empresa en auditorías: "El buen comer" si es del restaurante de esa empresa,
// o "NOMBRE · Ámbito" si el ámbito pertenece a otra empresa, o solo el nombre si es general.
export function etiquetaEmpresaAuditoria(empresaId: string, ambito: string | undefined, nombreEmpresa: string): string {
  if (!ambito) return nombreEmpresa;
  const def = AUDIT_SCOPES.find((s) => s.key === ambito);
  if (def?.negocio && def.empresaId === empresaId) return def.negocio;
  return `${nombreEmpresa} · ${def?.label ?? ambito}`;
}

export function scopeLabel(ambito?: string): string {
  if (!ambito) return "General";
  return AUDIT_SCOPES.find((s) => s.key === ambito)?.label ?? ambito;
}

export type AuditEntry = {
  seq: number; // posición en la bitácora, empieza en 1
  at: string; // ISO 8601 en UTC
  empresaId: string; // a qué negocio pertenece el registro
  sucursal: string | null;
  actorId: string;
  actorName: string;
  area: string; // módulo del menú, p. ej. "Caja" o "Auditorías"
  action: AuditAction;
  target: string; // sobre qué se actuó, p. ej. "Factura 001-001-000000125"
  detail: string;
  prevHash: string; // hash de la entrada anterior
  hash: string; // SHA-256 de esta entrada, incluido prevHash
  ambito?: string; // NUEVO: negocio o módulo al que pertenece la auditoría; ausente = general
};

export type NewAuditEntry = {
  empresaId: string;
  sucursal: string | null;
  actorId: string;
  actorName: string;
  area: string;
  action: AuditAction;
  target: string;
  detail?: string;
  ambito?: string | undefined; // NUEVO
};

type Unsigned = Omit<AuditEntry, "hash">;

/* ------------------------------------------------------------------ */
/* Hash y cadena                                                       */
/* ------------------------------------------------------------------ */

// Orden fijo de campos: el mismo contenido siempre produce el mismo hash.
export function canonicalize(e: Unsigned): string {
  const base = [e.seq, e.at, e.empresaId, e.sucursal, e.actorId, e.actorName, e.area, e.action, e.target, e.detail, e.prevHash];
  // NUEVO: el ámbito se añade al final solo si existe; las entradas antiguas conservan el mismo hash.
  return JSON.stringify(e.ambito === undefined ? base : [...base, e.ambito]);
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Agrega una entrada al final. No modifica el arreglo recibido.
export async function appendAuditEntry(
  log: readonly AuditEntry[],
  input: NewAuditEntry,
  now: Date = new Date(),
): Promise<AuditEntry[]> {
  const target = input.target.trim();
  if (!target) throw new Error("La entrada de auditoría necesita un objetivo.");
  const last = log[log.length - 1];
  const unsigned: Unsigned = {
    seq: last ? last.seq + 1 : 1,
    at: now.toISOString(),
    empresaId: input.empresaId,
    sucursal: input.sucursal,
    actorId: input.actorId,
    actorName: input.actorName,
    area: input.area,
    action: input.action,
    target,
    detail: (input.detail ?? "").trim(),
    prevHash: last ? last.hash : GENESIS_HASH,
    ...(input.ambito ? { ambito: input.ambito } : {}),
  };
  const hash = await sha256Hex(canonicalize(unsigned));
  return [...log, { ...unsigned, hash }];
}

export type ChainCheck = { ok: true; length: number } | { ok: false; brokenAt: number; reason: string };

// Recalcula toda la cadena. Detecta cambios de contenido, entradas borradas o reordenadas.
export async function verifyAuditChain(log: readonly AuditEntry[]): Promise<ChainCheck> {
  let prev = GENESIS_HASH;
  for (let i = 0; i < log.length; i++) {
    const entry = log[i]!;
    if (entry.seq !== i + 1) return { ok: false, brokenAt: i, reason: "La secuencia de números no es continua." };
    if (entry.prevHash !== prev) return { ok: false, brokenAt: i, reason: "El enlace con la entrada anterior no coincide." };
    const { hash, ...rest } = entry;
    const expected = await sha256Hex(canonicalize(rest));
    if (expected !== hash) return { ok: false, brokenAt: i, reason: "El contenido de la entrada fue modificado." };
    prev = hash;
  }
  return { ok: true, length: log.length };
}

/* ------------------------------------------------------------------ */
/* Acceso por empresa                                                  */
/* ------------------------------------------------------------------ */

export type AuditViewer = {
  role: Role;
  active: boolean;
  canAudit: boolean;
  id?: string | undefined; // NUEVO: necesario para que el mesero vea solo sus acciones
  empresaIds?: readonly string[] | undefined;
};

// Puede consultar quien tenga el área de auditoría (auditor, mesero o personalizado con ese permiso).
// Administrador: todas las empresas. Los demás: solo las empresas asignadas.
// Sin empresas asignadas no ve nada (predeterminado seguro).
export function canReadAudit(viewer: AuditViewer | null, empresaId: string): boolean {
  if (!viewer || !viewer.active || !viewer.canAudit) return false;
  if (viewer.role === "administrador") return true;
  return (viewer.empresaIds ?? []).includes(empresaId);
}

// NUEVO: el mesero consulta la auditoría, pero solo ve las entradas que él mismo generó.
export function ownActionsOnly(viewer: AuditViewer | null): boolean {
  return viewer?.role === "mesero";
}

// NUEVO: las auditorías manuales del restaurante se comparten con el personal del restaurante.
// No incluye los cambios automáticos de mesas y pedidos de otros usuarios.
export function isSharedRestaurantAudit(e: AuditEntry): boolean {
  return e.action === "auditoria" && e.ambito === "restaurante";
}

export function visibleAuditEntries(viewer: AuditViewer | null, entries: readonly AuditEntry[]): AuditEntry[] {
  return entries.filter(
    (e) =>
      canReadAudit(viewer, e.empresaId) &&
      (!ownActionsOnly(viewer) || (!!viewer?.id && e.actorId === viewer.id) || isSharedRestaurantAudit(e)),
  );
}

/* ------------------------------------------------------------------ */
/* Consulta y exportación                                              */
/* ------------------------------------------------------------------ */

export type AuditFilter = {
  empresaId?: string | undefined;
  sucursal?: string | undefined;
  action?: AuditAction | undefined;
  ambito?: string | undefined; // "general" = sin ámbito; "restaurante"; vacío = todos
  from?: string | undefined; // YYYY-MM-DD, inclusive
  to?: string | undefined; // YYYY-MM-DD, inclusive
};

export function filterAuditEntries(entries: readonly AuditEntry[], f: AuditFilter): AuditEntry[] {
  return entries.filter((e) => {
    const day = e.at.slice(0, 10);
    return (
      (!f.empresaId || e.empresaId === f.empresaId) &&
      (!f.sucursal || e.sucursal === f.sucursal) &&
      (!f.action || e.action === f.action) &&
      (!f.ambito || (f.ambito === "general" ? !e.ambito : e.ambito === f.ambito)) &&
      (!f.from || day >= f.from) &&
      (!f.to || day <= f.to)
    );
  });
}

const CSV_HEADER = ["Fecha", "Empresa", "Sucursal", "Usuario", "Área", "Ámbito", "Acción", "Objetivo", "Detalle", "Hash"];

function csvCell(value: string): string {
  return /[",;\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

// BOM al inicio para que Excel reconozca tildes y ñ.
export function toAuditCsv(entries: readonly AuditEntry[]): string {
  const lines = entries.map((e) =>
    [e.at, e.empresaId, e.sucursal ?? "", e.actorName, e.area, scopeLabel(e.ambito), e.action, e.target, e.detail, e.hash]
      .map(csvCell)
      .join(","),
  );
  return "\uFEFF" + [CSV_HEADER.join(","), ...lines].join("\n");
}

/* ------------------------------------------------------------------ */
/* Cambios de datos detectados en el estado central                    */
/* ------------------------------------------------------------------ */

export type DataChange = { area: string; action: AuditAction; target: string; detail: string; ambito?: string };

// Colecciones del estado central que se auditan. Cualquier cambio que pase por el store queda registrado,
// sin depender de que cada pantalla llame a la bitácora.
const AUDITED_COLLECTIONS: { key: string; area: string; ambito?: string }[] = [
  { key: "products", area: "Productos" },
  { key: "customers", area: "Clientes" },
  { key: "invoices", area: "Ventas · Facturas" },
  { key: "purchases", area: "Compras" },
  { key: "cashSessions", area: "Caja · Sesiones" },
  { key: "cashMovements", area: "Caja · Movimientos" },
  { key: "suppliers", area: "Proveedores" },
  { key: "expenses", area: "Gastos" },
  { key: "restaurantTables", area: "Restaurante · Mesas", ambito: "restaurante" },
  { key: "restaurantOrders", area: "Restaurante · Pedidos", ambito: "restaurante" },
];

const LABEL_FIELDS = ["number", "code", "name", "description", "concept", "title", "id"];

type Row = Record<string, unknown>;

function labelOf(item: Row): string {
  for (const f of LABEL_FIELDS) {
    const v = item[f];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "—";
}

// Compara dos versiones del estado y devuelve los cambios. Solo registra nombres de campos y
// transiciones de estado; nunca vuelca datos completos (evita guardar información sensible).
export function diffDataChanges(prev: Row, next: Row): DataChange[] {
  const changes: DataChange[] = [];

  for (const coll of AUDITED_COLLECTIONS) {
    const { key, area } = coll;
    const scope = coll.ambito ? { ambito: coll.ambito } : {};
    const before = (Array.isArray(prev[key]) ? prev[key] : []) as Row[];
    const after = (Array.isArray(next[key]) ? next[key] : []) as Row[];
    const beforeById = new Map(before.map((r) => [String(r["id"]), r]));
    const afterIds = new Set(after.map((r) => String(r["id"])));

    for (const item of after) {
      const id = String(item["id"]);
      const old = beforeById.get(id);
      if (!old) {
        changes.push({ area, action: "crear", target: labelOf(item), detail: "Registro añadido", ...scope });
        continue;
      }
      if (JSON.stringify(old) === JSON.stringify(item)) continue;
      const fields = [...new Set([...Object.keys(old), ...Object.keys(item)])].filter(
        (f) => JSON.stringify(old[f]) !== JSON.stringify(item[f]),
      );
      const parts = [`Campos: ${fields.join(", ")}`];
      if (fields.includes("status") || fields.includes("estado")) {
        const f = fields.includes("status") ? "status" : "estado";
        parts.push(`Estado: ${String(old[f] ?? "—")} → ${String(item[f] ?? "—")}`);
      }
      changes.push({ area, action: "editar", target: labelOf(item), detail: parts.join(" · "), ...scope });
    }

    for (const old of before) {
      if (!afterIds.has(String(old["id"]))) {
        changes.push({ area, action: "eliminar", target: labelOf(old), detail: "Registro eliminado", ...scope });
      }
    }
  }

  // Categorías de gastos: lista de textos.
  const prevCats = Array.isArray(prev["expenseCategories"]) ? (prev["expenseCategories"] as string[]) : [];
  const nextCats = Array.isArray(next["expenseCategories"]) ? (next["expenseCategories"] as string[]) : [];
  for (const c of nextCats.filter((c) => !prevCats.includes(c))) {
    changes.push({ area: "Gastos · Categorías", action: "crear", target: c, detail: "Categoría añadida" });
  }
  for (const c of prevCats.filter((c) => !nextCats.includes(c))) {
    changes.push({ area: "Gastos · Categorías", action: "eliminar", target: c, detail: "Categoría eliminada" });
  }

  return changes;
}
