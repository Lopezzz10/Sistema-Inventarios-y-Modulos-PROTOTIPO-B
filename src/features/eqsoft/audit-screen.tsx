// NUEVO ARCHIVO (auditoría): pantalla de Auditorías conectada a la bitácora real.
import { useMemo, useState, type FormEvent } from "react";
import { Download, Inbox, Plus, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageHeader } from "./page";
import { EMPRESAS, canAccess, nombresDeEmpresas, useAuth } from "./auth";
import {
  AUDIT_ACTIONS,
  AUDIT_SCOPES,
  canReadAudit,
  filterAuditEntries,
  isAuditScope,
  scopeLabel,
  etiquetaEmpresaAuditoria,
  toAuditCsv,
  visibleAuditEntries,
  type AuditAction,
  type AuditEntry,
  type ChainCheck,
} from "./audit-log";
import { EMPRESA_ACTUAL, useAudit } from "./audit-store";
import { downloadFile } from "./products";

const ACTION_LABEL: Record<AuditAction, string> = {
  crear: "Crear",
  editar: "Editar",
  eliminar: "Eliminar",
  aprobar: "Aprobar",
  rechazar: "Rechazar",
  iniciar_sesion: "Inicio de sesión",
  cerrar_sesion: "Cierre de sesión",
  intento_fallido: "Intento fallido de inicio de sesión",
  cambiar_permisos: "Cambio de permisos",
  consultar: "Consulta / exportación",
  auditoria: "Auditoría manual",
};

const MAX_ROWS = 200;

// NUEVO: nombre de la empresa, o el del negocio cuando la auditoría tiene ámbito (p. ej. "El buen comer").
function etiquetaEmpresa(empresaId: string, ambito?: string): string {
  return etiquetaEmpresaAuditoria(empresaId, ambito, nombresDeEmpresas([empresaId]));
}

function IntegrityBanner({ chain }: { chain: ChainCheck | null }) {
  if (!chain) return <p className="px-4 pt-2 text-sm text-muted-foreground">Verificando integridad…</p>;
  if (chain.ok) {
    return (
      <div role="status" className="tone-green rounded-md px-4 py-3 text-sm font-semibold flex items-center gap-2">
        <ShieldCheck /> Bitácora íntegra ✓ · {chain.length} entradas verificadas
      </div>
    );
  }
  return (
    <div role="alert" className="tone-red rounded-md px-4 py-3 text-sm font-semibold flex items-center gap-2">
      <ShieldAlert /> Alerta: la entrada #{chain.brokenAt + 1} está dañada. {chain.reason}
    </div>
  );
}

export function AuditScreen() {
  const { user } = useAuth();
  const audit = useAudit();
  const [empresa, setEmpresa] = useState("");
  const [sucursal, setSucursal] = useState("");
  const [action, setAction] = useState("");
  const [ambito, setAmbito] = useState(""); // NUEVO: "" todos, "general" o un ámbito
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [formAmbito, setFormAmbito] = useState("general"); // NUEVO: ámbito elegido en el formulario
  const isAdmin = user?.role === "administrador";

  const viewer = useMemo(
    () =>
      user
        ? { role: user.role, active: user.active, canAudit: canAccess(user, "auditoria"), id: user.id, empresaIds: user.empresaIds }
        : null,
    [user],
  );
  const viewable = useMemo(() => visibleAuditEntries(viewer, audit.entries), [viewer, audit.entries]);
  const empresas = EMPRESAS.filter((e) => canReadAudit(viewer, e.id));
  const sucursales = useMemo(
    () => [...new Set(viewable.map((e) => e.sucursal).filter((s): s is string => !!s))].sort(),
    [viewable],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = filterAuditEntries(viewable, {
      empresaId: empresa || undefined,
      sucursal: sucursal || undefined,
      action: (action || undefined) as AuditAction | undefined,
      ambito: ambito || undefined,
      from: from || undefined,
      to: to || undefined,
    });
    const matches = q
      ? base.filter((e) => [e.target, e.detail, e.actorName, e.area].some((v) => v.toLowerCase().includes(q)))
      : base;
    return [...matches].reverse(); // más recientes primero
  }, [viewable, empresa, sucursal, action, ambito, from, to, query]);

  const shown = filtered.slice(0, MAX_ROWS);

  // NUEVO (auditoría): nota manual; queda en la bitácora con cadena de hash y no se puede editar.
  const submitManual = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const area = String(form.get("area") ?? "").trim();
    const target = String(form.get("target") ?? "").trim();
    const hallazgo = String(form.get("hallazgo") ?? "").trim();
    const sucursal = String(form.get("sucursal") ?? "").trim();
    const empresaId = String(form.get("empresa") ?? EMPRESA_ACTUAL);
    const ambitoElegido = String(form.get("ambito") ?? "general"); // NUEVO
    if (!area || !target || !hallazgo) {
      toast.error("Completa área, objetivo y hallazgo.");
      return;
    }
    const ambitoNuevo = ambitoElegido !== "general" && isAuditScope(ambitoElegido) ? ambitoElegido : undefined; // NUEVO
    audit.record({
      area,
      action: "auditoria",
      target,
      detail: hallazgo,
      sucursal: sucursal || null,
      empresaId,
      ambito: ambitoNuevo,
    });
    setFormOpen(false);
    toast.success("Auditoría registrada", {
      description: ambitoNuevo ? `Ámbito: ${scopeLabel(ambitoNuevo)}` : "Ámbito: General",
    });
  };

  const exportCsv = () => {
    const day = new Date().toISOString().slice(0, 10);
    downloadFile(`auditoria-${day}.csv`, toAuditCsv(filtered));
    audit.record({
      area: "Auditorías",
      action: "consultar",
      target: `Exportación CSV (${filtered.length} registros)`,
      empresaId: EMPRESA_ACTUAL,
    });
    toast.success("CSV exportado");
  };

  return (
    <>
      <PageHeader
        title="Auditorías"
        subtitle="Bitácora de sesiones, datos y permisos. Se guarda en este navegador."
        actions={
          <>
            {isAdmin && (
              <Button
                className="tone-green border-0"
                onClick={() => {
                  setFormAmbito("general");
                  setFormOpen(true);
                }}
              >
                <Plus /> Registrar auditoría
              </Button>
            )}
            <Button className="tone-dark border-0" onClick={exportCsv} disabled={!filtered.length}>
              <Download /> Exportar CSV
            </Button>
          </>
        }
      />
      <IntegrityBanner chain={audit.chain} />
      <section className="panel">
        <div className="filter-bar">
          <label>
            Empresa
            <select className="native-select" value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
              <option value="">Todas</option>
              {empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {nombresDeEmpresas([e.id])}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sucursal
            <select className="native-select" value={sucursal} onChange={(e) => setSucursal(e.target.value)}>
              <option value="">Todas</option>
              {sucursales.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ámbito
            <select className="native-select" value={ambito} onChange={(e) => setAmbito(e.target.value)}>
              <option value="">Todos</option>
              <option value="general">General</option>
              {AUDIT_SCOPES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Acción
            <select className="native-select" value={action} onChange={(e) => setAction(e.target.value)}>
              <option value="">Todas</option>
              {AUDIT_ACTIONS.map((a) => (
                <option key={a} value={a}>
                  {ACTION_LABEL[a]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Desde
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            Hasta
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <div className="table-toolbar">
          <label className="text-xs flex items-center gap-2">
            Buscar:
            <div className="search-field">
              <Search />
              <Input aria-label="Buscar en auditorías" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </label>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Empresa</th>
                <th>Sucursal</th>
                <th>Usuario</th>
                <th>Área</th>
                <th>Ámbito</th>
                <th>Acción</th>
                <th>Objetivo</th>
                <th>Detalle</th>
                <th>Hash</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e: AuditEntry) => (
                <tr key={e.seq}>
                  <td>{new Date(e.at).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td>{etiquetaEmpresa(e.empresaId, e.ambito)}</td>
                  <td>{e.sucursal ?? "—"}</td>
                  <td>{e.actorName}</td>
                  <td>{e.area}</td>
                  <td>{scopeLabel(e.ambito)}</td>
                  <td>{ACTION_LABEL[e.action]}</td>
                  <td>{e.target}</td>
                  <td className="max-w-xs text-xs">{e.detail || "—"}</td>
                  <td className="font-mono text-xs" title={e.hash}>
                    {e.hash.slice(0, 10)}…
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shown.length && (
          <div className="empty-state">
            <Inbox />
            <h3>{audit.entries.length ? "Sin coincidencias" : "Aún no hay registros"}</h3>
            <p>Cada inicio de sesión, guardado y cambio de permisos aparecerá aquí.</p>
          </div>
        )}
        <div className="table-foot">
          <span>
            Mostrando {shown.length} de {filtered.length} registros
            {filtered.length > MAX_ROWS ? ` (exporta el CSV para ver todos)` : ""}
          </span>
        </div>
      </section>
      {isAdmin && (
        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogContent>
            <DialogTitle>Registrar auditoría</DialogTitle>
            <DialogDescription>Queda en la bitácora y no se puede editar después.</DialogDescription>
            <form onSubmit={submitManual} className="space-y-3">
              <div className="form-grid">
                <label>
                  Empresa
                  <select name="empresa" className="native-select" defaultValue={EMPRESA_ACTUAL}>
                    {EMPRESAS.map((e) => (
                      <option key={e.id} value={e.id}>
                        {formAmbito !== "general" ? etiquetaEmpresa(e.id, formAmbito) : e.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Sucursal
                  <Input name="sucursal" maxLength={60} placeholder="Opcional, p. ej. Matriz" />
                </label>
                <label>
                  Área
                  <Input name="area" maxLength={80} placeholder="p. ej. Caja" required />
                </label>
                <label>
                  Objetivo
                  <Input name="target" maxLength={120} placeholder="p. ej. Cierre del 10/12" required />
                </label>
                <label>
                  Ámbito
                  <select
                    name="ambito"
                    className="native-select"
                    value={formAmbito}
                    onChange={(ev) => setFormAmbito(ev.target.value)}
                  >
                    <option value="general">General (toda la empresa)</option>
                    {AUDIT_SCOPES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block">
                Hallazgo
                <Textarea name="hallazgo" rows={4} maxLength={400} required />
              </label>
              <div className="form-actions">
                <Button variant="outline" type="button" onClick={() => setFormOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Guardar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
