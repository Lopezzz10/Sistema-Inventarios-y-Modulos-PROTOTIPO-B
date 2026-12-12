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
  "cambiar_permisos",
  "consultar",
  "auditoria", // NUEVO: nota manual de auditoría
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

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
};

type Unsigned = Omit<AuditEntry, "hash">;

/* ------------------------------------------------------------------ */
/* Hash y cadena                                                       */
/* ------------------------------------------------------------------ */

// Orden fijo de campos: el mismo contenido siempre produce el mismo hash.
export function canonicalize(e: Unsigned): string {
  return JSON.stringify([
    e.seq,
    e.at,
    e.empresaId,
    e.sucursal,
    e.actorId,
    e.actorName,
    e.area,
    e.action,
    e.target,
    e.detail,
    e.prevHash,
  ]);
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

export type AuditViewer = { role: Role; active: boolean; canAudit: boolean; empresaIds?: readonly string[] | undefined };

// Puede consultar quien tenga el área de auditoría (auditor, mesero o personalizado con ese permiso).
// Administrador: todas las empresas. Los demás: solo las empresas asignadas.
// Sin empresas asignadas no ve nada (predeterminado seguro).
export function canReadAudit(viewer: AuditViewer | null, empresaId: string): boolean {
  if (!viewer || !viewer.active || !viewer.canAudit) return false;
  if (viewer.role === "administrador") return true;
  return (viewer.empresaIds ?? []).includes(empresaId);
}

export function visibleAuditEntries(viewer: AuditViewer | null, entries: readonly AuditEntry[]): AuditEntry[] {
  return entries.filter((e) => canReadAudit(viewer, e.empresaId));
}

/* ------------------------------------------------------------------ */
/* Consulta y exportación                                              */
/* ------------------------------------------------------------------ */

export type AuditFilter = {
  empresaId?: string | undefined;
  sucursal?: string | undefined;
  action?: AuditAction | undefined;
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
      (!f.from || day >= f.from) &&
      (!f.to || day <= f.to)
    );
  });
}

const CSV_HEADER = ["Fecha", "Empresa", "Sucursal", "Usuario", "Área", "Acción", "Objetivo", "Detalle", "Hash"];

function csvCell(value: string): string {
  return /[",;\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

// BOM al inicio para que Excel reconozca tildes y ñ.
export function toAuditCsv(entries: readonly AuditEntry[]): string {
  const lines = entries.map((e) =>
    [e.at, e.empresaId, e.sucursal ?? "", e.actorName, e.area, e.action, e.target, e.detail, e.hash].map(csvCell).join(","),
  );
  return "\uFEFF" + [CSV_HEADER.join(","), ...lines].join("\n");
}
