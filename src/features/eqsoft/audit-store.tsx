// NUEVO ARCHIVO (auditoría): bitácora conectada a la app. Registra sesiones, datos y permisos.
// Va dentro de AuthProvider. Las escrituras se encolan para que dos acciones seguidas no
// se pisen la cadena de hash.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { EMPRESAS, useAuth, type AppUser } from "./auth";
import { useEqsoft } from "./store"; // NUEVO: cambios de datos centrales
import type { AppData } from "./model"; // NUEVO
import { DEMO_AUDIT_ENTRIES } from "./audit-demo"; // NUEVO (datos de ejemplo)
import {
  appendAuditEntry,
  diffDataChanges,
  verifyAuditChain,
  type AuditAction,
  type AuditEntry,
  type ChainCheck,
  type NewAuditEntry,
} from "./audit-log";

// Mientras el sistema tenga un solo negocio, todo se registra en la primera empresa.
export const EMPRESA_ACTUAL = EMPRESAS[0]!.id;

const STORAGE_KEY = "eqsoft-audit-v1";

export type RecordInput = {
  area: string;
  action: AuditAction;
  target: string;
  detail?: string;
  sucursal?: string | null;
  empresaId?: string;
  actor?: AppUser | null; // por defecto, el usuario de la sesión; null = no registrar
  actorOverride?: { id: string; name: string }; // NUEVO: p. ej. intentos de inicio sin sesión
  ambito?: string | undefined; // NUEVO: p. ej. "restaurante"; vacío = general
};

type AuditValue = {
  ready: boolean;
  entries: AuditEntry[];
  chain: ChainCheck | null;
  record: (input: RecordInput) => void;
};

const NO_AUDIT: AuditValue = { ready: false, entries: [], chain: null, record: () => undefined };
const AuditContext = createContext<AuditValue | null>(null);

export function AuditProvider({ children }: { children: ReactNode }) {
  const { user, ready: authReady } = useAuth();
  const store = useLocalStorage<AuditEntry[]>(STORAGE_KEY, []);
  const { value: entries, update, ready } = store;
  const [chain, setChain] = useState<ChainCheck | null>(null);

  // Copia de trabajo: solo se toma del almacenamiento al hidratar; después la mantiene la cola.
  const logRef = useRef<AuditEntry[]>([]);
  const hydrated = useRef(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const userRef = useRef<AppUser | null>(user);
  const prevUser = useRef<AppUser | null | undefined>(undefined);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    if (ready && !hydrated.current) {
      hydrated.current = true;
      // La bitácora solo crece, así que vacía significa que nunca se usó: se cargan los ejemplos una vez.
      if (entries.length) {
        logRef.current = entries;
      } else {
        logRef.current = DEMO_AUDIT_ENTRIES;
        update(DEMO_AUDIT_ENTRIES);
      }
    }
  }, [ready, entries, update]);

  useEffect(() => {
    let alive = true;
    void verifyAuditChain(entries).then((result) => {
      if (alive) setChain(result);
    });
    return () => {
      alive = false;
    };
  }, [entries]);

  const record = useCallback(
    (input: RecordInput) => {
      const actor = input.actor === undefined ? userRef.current : input.actor;
      const who = input.actorOverride ?? (actor ? { id: actor.id, name: actor.name } : null);
      if (!who) return;
      const entry: NewAuditEntry = {
        empresaId: input.empresaId ?? EMPRESA_ACTUAL,
        sucursal: input.sucursal ?? null,
        actorId: who.id,
        actorName: who.name,
        area: input.area,
        action: input.action,
        target: input.target || "—",
        detail: input.detail ?? "",
        ...(input.ambito ? { ambito: input.ambito } : {}),
      };
      queue.current = queue.current
        .then(async () => {
          const next = await appendAuditEntry(logRef.current, entry);
          logRef.current = next;
          update(next);
        })
        .catch(() => undefined); // un fallo no debe cortar la cola
    },
    [update],
  );

  // Inicio y cierre de sesión: se detectan por cambios del usuario. La primera carga no cuenta
  // como inicio de sesión, porque solo restaura una sesión que ya existía.
  useEffect(() => {
    if (!authReady || !ready) return;
    const before = prevUser.current;
    prevUser.current = user;
    if (before === undefined || before?.id === user?.id) return;
    if (user) record({ area: "Sesión", action: "iniciar_sesion", target: user.username, actor: user });
    else if (before) record({ area: "Sesión", action: "cerrar_sesion", target: before.username, actor: before });
  }, [authReady, ready, user, record]);

  const value = useMemo<AuditValue>(() => ({ ready, entries, chain, record }), [ready, entries, chain, record]);
  return <AuditContext.Provider value={value}>{children}</AuditContext.Provider>;
}

// NUEVO: observa el estado central y registra cada cambio de datos (crear, editar, eliminar).
// Así cualquier pantalla que guarde datos queda auditada, incluidas las futuras, sin tocar cada una.
// La primera carga solo fija la línea base: no es una acción del usuario.
export function AuditDataWatcher() {
  const { data, ready } = useEqsoft();
  const audit = useAudit();
  const lastRef = useRef<AppData | null>(null);
  const { record } = audit;

  useEffect(() => {
    if (!ready) return;
    const prev = lastRef.current;
    lastRef.current = data;
    if (!prev || prev === data) return;
    for (const change of diffDataChanges(prev as unknown as Record<string, unknown>, data as unknown as Record<string, unknown>)) {
      record(change);
    }
  }, [ready, data, record]);

  return null;
}

// Fuera del proveedor no hace nada, así las pantallas siguen funcionando si se usan aisladas.
export function useAudit(): AuditValue {
  return useContext(AuditContext) ?? NO_AUDIT;
}
