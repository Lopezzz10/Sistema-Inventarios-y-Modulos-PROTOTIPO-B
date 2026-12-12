import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { dateRangeError, monthRange } from "./model"; // NUEVO
import { ArrowUpDown, Pencil, Trash2, Eye, Check, X, Search, Inbox } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { PageHeader } from "./page";
import { isReadOnlyUser, useCurrentUser } from "./auth"; // NUEVO (auditoría)
import { useAudit } from "./audit-store"; // NUEVO (auditoría)

export type Tone = "green" | "red" | "blue" | "celeste" | "orange" | "purple" | "gray" | "dark";
export type RowAction = "edit" | "delete" | "view" | "approve" | "reject";
export type Row = { __id: string } & Record<string, string>;
export interface TopButton {
  label: string;
  tone: Tone;
  add?: boolean;
}
export interface DataScreenConfig {
  title: string;
  subtitle?: string;
  crumbs?: string[];
  columns: string[];
  rows: string[][];
  actions?: RowAction[];
  actionPosition?: "start" | "end";
  actionLabel?: string;
  buttons?: TopButton[];
  empty?: string;
  pageSize?: number;
  showLength?: boolean;
  dateFilters?: boolean;
  extraFilters?: ReactNode;
  addLabel?: string;
  banner?: ReactNode;
}

export function ToneButton({
  tone,
  children,
  onClick,
  title,
}: {
  tone: Tone;
  children: ReactNode;
  onClick?: () => void;
  title?: string;
}) {
  return (
    <Button className={`tone-${tone} border-0`} onClick={onClick} title={title} aria-label={title}>
      {children}
    </Button>
  );
}

const actionMeta: Record<RowAction, { tone: Tone; icon: typeof Pencil; label: string }> = {
  edit: { tone: "green", icon: Pencil, label: "Editar" },
  delete: { tone: "red", icon: Trash2, label: "Eliminar" },
  view: { tone: "blue", icon: Eye, label: "Ver" },
  approve: { tone: "green", icon: Check, label: "Aprobar" },
  reject: { tone: "red", icon: X, label: "Rechazar" },
};

export const later = (what: string) => toast.success(`${what} (simulado)`);

export function DataScreen({ storageKey, config }: { storageKey: string; config: DataScreenConfig }) {
  const c = config;
  const readOnly = isReadOnlyUser(useCurrentUser()); // NUEVO (auditoría): el auditor solo consulta
  const audit = useAudit(); // NUEVO (auditoría)
  const initial = useMemo(
    () =>
      c.rows.map((r, i) => {
        const row: Row = { __id: String(i + 1) } as Row;
        c.columns.forEach((col, j) => (row[col] = r[j] ?? ""));
        return row;
      }),
    [c],
  );
  const { value: rows, update } = useLocalStorage<Row[]>(`eqsoft-screen-${storageKey}-v2`, initial);
  const [query, setQuery] = useState("");
  const [range, setRange] = useState(() => monthRange()); // NUEVO: mes en curso por defecto
  const rangeError = c.dateFilters ? dateRangeError(range.from, range.to) : null; // NUEVO
  const [size, setSize] = useState(c.pageSize ?? 10);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ col: string; dir: 1 | -1 } | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [viewing, setViewing] = useState<Row | null>(null);

  const filtered = rows
    .filter((r) => c.columns.some((col) => (r[col] ?? "").toLowerCase().includes(query.toLowerCase())))
    .sort((a, b) =>
      sort ? (a[sort.col] ?? "").localeCompare(b[sort.col] ?? "", "es", { numeric: true }) * sort.dir : 0,
    );
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * size, current * size);
  const actions = (c.actions ?? []).filter((a) => !readOnly || a === "view"); // MODIFICADO (auditoría)

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (readOnly) return; // NUEVO (auditoría)
    const form = new FormData(e.currentTarget);
    const row = { __id: editing?.__id ?? crypto.randomUUID() } as Row;
    c.columns.forEach((col) => (row[col] = String(form.get(col) ?? "").trim()));
    if (!row[c.columns[0] ?? ""]) {
      toast.error(`Completa el campo ${c.columns[0]}.`);
      return;
    }
    update((prev) => (editing ? prev.map((r) => (r.__id === editing.__id ? row : r)) : [...prev, row]));
    setFormOpen(false);
    audit.record({
      area: c.title,
      action: editing ? "editar" : "crear",
      target: row[c.columns[0] ?? ""] ?? "",
      detail: auditSummary(row, c.columns),
      sucursal: row["Sucursal"] || null,
    });
    toast.success(editing ? "Registro actualizado" : "Registro añadido");
  };
  const act = (a: RowAction, r: Row) => {
    if (readOnly && a !== "view") return; // NUEVO (auditoría)
    if (a === "edit") {
      setEditing(r);
      setFormOpen(true);
    } else if (a === "delete") {
      update((prev) => prev.filter((x) => x.__id !== r.__id));
      audit.record({
        area: c.title,
        action: "eliminar",
        target: r[c.columns[0] ?? ""] ?? "",
        sucursal: r["Sucursal"] || null,
      });
      toast.success("Registro eliminado");
    } else if (a === "view") setViewing(r);
    else {
      const state = a === "approve" ? "Aprobado" : "Rechazado";
      update((prev) => prev.map((x) => (x.__id === r.__id ? { ...x, Estado: state } : x)));
      audit.record({
        area: c.title,
        action: a === "approve" ? "aprobar" : "rechazar",
        target: r[c.columns[0] ?? ""] ?? "",
        detail: `Estado: ${state}`,
        sucursal: r["Sucursal"] || null,
      });
      toast.success(`Comprobante ${state.toLowerCase()}`);
    }
  };
  const actionCell = (r: Row) => (
    <td>
      <div className="flex gap-1">
        {actions.map((a) => {
          const m = actionMeta[a];
          return (
            <Button
              key={a}
              size="icon"
              className={`tone-${m.tone} border-0 h-7 w-7`}
              title={m.label}
              aria-label={`${m.label} ${r[c.columns[0] ?? ""] ?? ""}`}
              onClick={() => act(a, r)}
            >
              <m.icon />
            </Button>
          );
        })}
      </div>
    </td>
  );
  const pagerNums = Array.from({ length: pages }, (_, i) => i + 1);

  return (
    <>
      <PageHeader
        title={c.title}
        subtitle={c.subtitle ?? (c.crumbs ? c.crumbs.map((x, i) => `${i + 1}. ${x}`).join(" › ") : "")}
        actions={c.buttons?.filter((b) => !readOnly || !b.add).map((b) => (  // MODIFICADO (auditoría)
          <ToneButton key={b.label} tone={b.tone} onClick={b.add ? openAdd : () => later(b.label)}>
            {b.label}
          </ToneButton>
        ))}
      />
      {c.banner}
      {readOnly && (
        // NUEVO (auditoría)
        <p role="status" className="px-4 pt-2 text-sm text-muted-foreground">
          Modo solo lectura: tu rol de auditor puede consultar, pero no modificar datos.
        </p>
      )}
      <section className="panel">
        {(c.dateFilters || c.extraFilters) && (
          <div className="filter-bar">
            {c.dateFilters && (
              <>
                <label>
                  Desde
                  <Input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
                </label>
                <label>
                  Hasta
                  <Input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
                </label>
              </>
            )}
            {c.extraFilters}
          </div>
        )}
        {rangeError && <p role="alert" className="px-4 pt-2 text-sm text-destructive">{rangeError}</p>}
        <div className="table-toolbar">
          <label className="text-xs flex items-center gap-2">
            Mostrar
            <select
              className="native-select"
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {[10, 25, 50].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            registros
          </label>
          <label className="text-xs flex items-center gap-2">
            Buscar:
            <div className="search-field">
              <Search />
              <Input
                aria-label={`Buscar en ${c.title}`}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </label>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {actions.length > 0 && c.actionPosition !== "end" && <th>{c.actionLabel ?? "Acción"}</th>}
                {c.columns.map((col) => (
                  <th
                    key={col}
                    className="sort-th"
                    onClick={() =>
                      setSort((s) => ({ col, dir: s?.col === col && s.dir === 1 ? -1 : 1 }))
                    }
                  >
                    {col}
                    <ArrowUpDown />
                  </th>
                ))}
                {actions.length > 0 && c.actionPosition === "end" && <th>{c.actionLabel ?? "Acción"}</th>}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.__id}>
                  {actions.length > 0 && c.actionPosition !== "end" && actionCell(r)}
                  {c.columns.map((col) => (
                    <td key={col}>{r[col] || "—"}</td>
                  ))}
                  {actions.length > 0 && c.actionPosition === "end" && actionCell(r)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && (
          <div className="empty-state">
            <Inbox />
            <h3>{query ? "Sin coincidencias" : (c.empty ?? "No hay registros")}</h3>
          </div>
        )}
        <div className="table-foot flex flex-wrap justify-between items-center gap-2">
          <span>
            Mostrando {visible.length ? (current - 1) * size + 1 : 0} a{" "}
            {(current - 1) * size + visible.length} de {filtered.length} registros
          </span>
          <div className="pager">
            <button disabled={current === 1} onClick={() => setPage(current - 1)}>
              Anterior
            </button>
            {pagerNums.map((n) => (
              <button key={n} aria-current={n === current ? "page" : undefined} onClick={() => setPage(n)}>
                {n}
              </button>
            ))}
            <button disabled={current === pages} onClick={() => setPage(current + 1)}>
              Siguiente
            </button>
          </div>
        </div>
      </section>
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogTitle>{editing ? "Editar registro" : (c.addLabel ?? "Añadir registro")}</DialogTitle>
          <DialogDescription>{c.title}</DialogDescription>
          <form onSubmit={submit} key={editing?.__id ?? "new"}>
            <div className="form-grid">
              {c.columns.map((col) => (
                <label key={col}>
                  {col}
                  <Input name={col} defaultValue={editing?.[col] ?? ""} maxLength={120} />
                </label>
              ))}
            </div>
            <div className="form-actions">
              <Button variant="outline" type="button" onClick={() => setFormOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!viewing} onOpenChange={(v) => !v && setViewing(null)}>
        <DialogContent>
          <DialogTitle>Detalle</DialogTitle>
          <DialogDescription>{c.title}</DialogDescription>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            {c.columns.map((col) => (
              <div key={col}>
                <dt className="text-muted-foreground text-xs">{col}</dt>
                <dd>{viewing?.[col] || "—"}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  );
}

// NUEVO (auditoría): resumen corto de un registro para la bitácora.
function auditSummary(row: Row, columns: string[]): string {
  return columns.slice(1).map((col) => row[col]).filter(Boolean).join(" · ").slice(0, 200);
}
