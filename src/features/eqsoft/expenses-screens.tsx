// NUEVO ARCHIVO: proveedores, gastos y categorías. Viven en el estado compartido de EQSOFT.
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Inbox, Plus, Pencil, Trash2, Truck, Wallet, Landmark, Tags } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "./page";
import { ToneButton, type Tone } from "./data-screen";
import { useEqsoft } from "./store";
import {
  money,
  openCashSession,
  bankExpensesTotal,
  localDayKey, // NUEVO: fecha por defecto del gasto
  addSupplier,
  updateSupplier,
  removeSupplier,
  registerExpense,
  removeExpense,
  addExpenseCategory,
  removeExpenseCategory,
  PAYMENT_METHODS,
  type PaymentMethod,
  type Supplier,
  type SupplierInput,
} from "./model";

function Kpi({ tone, value, label, icon }: { tone: Tone; value: string; label: string; icon: ReactNode }) {
  return (
    <div className={`kpi-card tone-${tone}`}>
      <div>
        <strong>{value}</strong>
        <p>{label}</p>
      </div>
      {icon}
    </div>
  );
}

const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString("es-EC");

/* ------------------------------------------------------------------ */
/* Compras → Proveedores                                               */
/* ------------------------------------------------------------------ */

const emptySupplier: SupplierInput = { name: "", ruc: "", phone: "", email: "", city: "" };

export function SuppliersScreen() {
  const { data, setData } = useEqsoft();
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierInput | null>(null);
  const [query, setQuery] = useState("");

  const visible = data.suppliers.filter((s) => `${s.name} ${s.ruc} ${s.city}`.toLowerCase().includes(query.toLowerCase()));

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptySupplier });
  };
  const openEdit = (s: Supplier) => {
    setEditing(s);
    setForm({ name: s.name, ruc: s.ruc, phone: s.phone, email: s.email, city: s.city });
  };
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form) return;
    try {
      setData(editing ? updateSupplier(data, editing.id, form) : addSupplier(data, form));
      toast.success(editing ? "Proveedor actualizado" : "Proveedor registrado");
      setForm(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el proveedor.");
    }
  };
  const remove = (s: Supplier) => {
    try {
      setData(removeSupplier(data, s.id));
      toast.success("Proveedor eliminado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar el proveedor.");
    }
  };

  return (
    <>
      <PageHeader
        title="Proveedores"
        subtitle="Catálogo usado en compras y gastos"
        actions={<ToneButton tone="purple" onClick={openNew}>+ Añadir proveedor</ToneButton>}
      />
      <div className="kpi-grid">
        <Kpi tone="purple" value={String(data.suppliers.length)} label="Proveedores registrados" icon={<Truck />} />
      </div>

      {form && (
        <section className="panel p-4">
          <h2 className="mb-3 text-base font-semibold">{editing ? "Editar proveedor" : "Nuevo proveedor"}</h2>
          <form onSubmit={save} className="space-y-4">
            <div className="form-grid">
              {(
                [
                  ["name", "Nombre"],
                  ["ruc", "RUC"],
                  ["phone", "Teléfono"],
                  ["email", "Correo"],
                  ["city", "Ciudad"],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <Input value={form[key]} maxLength={120} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                </label>
              ))}
            </div>
            <div className="form-actions">
              <Button variant="outline" type="button" onClick={() => setForm(null)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar</Button>
            </div>
          </form>
        </section>
      )}

      <section className="panel">
        <div className="table-toolbar">
          <label className="text-xs flex items-center gap-2">
            Buscar:
            <div className="search-field">
              <Input aria-label="Buscar proveedores" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </label>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Acción</th>
                <th>Nombre</th>
                <th>RUC</th>
                <th>Teléfono</th>
                <th>Correo</th>
                <th>Ciudad</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div className="flex gap-1">
                      <Button size="icon" className="tone-green border-0 h-7 w-7" title="Editar" aria-label={`Editar ${s.name}`} onClick={() => openEdit(s)}>
                        <Pencil />
                      </Button>
                      <Button size="icon" className="tone-red border-0 h-7 w-7" title="Eliminar" aria-label={`Eliminar ${s.name}`} onClick={() => remove(s)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                  <td>{s.name}</td>
                  <td>{s.ruc || "—"}</td>
                  <td>{s.phone || "—"}</td>
                  <td>{s.email || "—"}</td>
                  <td>{s.city || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && (
          <div className="empty-state">
            <Inbox />
            <h3>{query ? "Sin coincidencias" : "No hay proveedores"}</h3>
          </div>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Compras → Gastos                                                    */
/* ------------------------------------------------------------------ */

export function ExpensesScreen() {
  const { data, setData } = useEqsoft();
  const session = openCashSession(data);
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(data.expenseCategories[0] ?? "");
  const [supplierId, setSupplierId] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("Efectivo");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(localDayKey()); // NUEVO: fecha del gasto, hoy por defecto

  const total = data.expenses.reduce((s, e) => s + e.amount, 0);
  const cash = data.expenses.filter((e) => e.paymentMethod === "Efectivo").reduce((s, e) => s + e.amount, 0);
  const supplierName = (id?: string) => data.suppliers.find((s) => s.id === id)?.name ?? "—";

  const save = () => {
    try {
      setData(
        registerExpense(data, {
          description,
          category,
          paymentMethod: method,
          amount: Number(amount),
          date, // NUEVO
          ...(supplierId ? { supplierId } : {}),
        }),
      );
      setDescription("");
      setAmount("");
      setDate(localDayKey()); // NUEVO: vuelve a hoy tras guardar
      setOpen(false);
      toast.success("Gasto registrado", {
        description: method === "Efectivo" ? "Se descontó de la caja abierta." : `Salió de ${method.toLowerCase()} y se refleja en Tesorería.`,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo registrar el gasto.");
    }
  };

  const remove = (id: string) => {
    try {
      setData(removeExpense(data, id));
      toast.success("Gasto eliminado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar el gasto.");
    }
  };

  return (
    <>
      <PageHeader
        title="Gastos"
        subtitle="Los gastos en efectivo salen de la caja; los bancarios, de Tesorería"
        actions={
          <ToneButton tone="orange" onClick={() => setOpen((v) => !v)}>
            {open ? "Cerrar registro" : "+ Añadir gasto"}
          </ToneButton>
        }
      />
      <div className="kpi-grid">
        <Kpi tone="orange" value={money(total)} label="Total de gastos" icon={<Wallet />} />
        <Kpi tone="green" value={money(cash)} label="Pagados en efectivo" icon={<Wallet />} />
        <Kpi tone="blue" value={money(bankExpensesTotal(data))} label="Pagados con banco" icon={<Landmark />} />
      </div>

      {open && (
        <section className="panel p-4 space-y-4">
          {!session && (
            <p className="text-sm text-destructive">
              No hay caja abierta: los gastos en efectivo requieren caja. Abre una en{" "}
              <Link to="/modulo/$slug" params={{ slug: "ventas-apertura" }} className="underline">
                Ventas · Apertura
              </Link>
              .
            </p>
          )}
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs font-medium grid gap-2">
              Descripción
              <Input value={description} maxLength={120} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <label className="text-xs font-medium grid gap-2">
              Categoría
              <select className="native-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {data.expenseCategories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium grid gap-2">
              Proveedor (opcional)
              <select className="native-select" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                <option value="">Sin proveedor</option>
                {data.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium grid gap-2">
              Forma de pago
              <select className="native-select" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium grid gap-2">
              Fecha
              {/* NUEVO: no permite fechas posteriores a hoy; la validación final está en registerExpense */}
              <Input type="date" max={localDayKey()} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="text-xs font-medium grid gap-2">
              Monto (USD)
              <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
          </div>
          <div className="form-actions">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={!description.trim() || !amount || !date || (method === "Efectivo" && !session)}>
              <Plus /> Registrar gasto
            </Button>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Acción</th>
                <th>Fecha</th>
                <th>Descripción</th>
                <th>Categoría</th>
                <th>Proveedor</th>
                <th>Forma de pago</th>
                <th>Monto</th>
              </tr>
            </thead>
            <tbody>
              {data.expenses.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Button size="icon" className="tone-red border-0 h-7 w-7" title="Eliminar" aria-label={`Eliminar gasto ${e.description}`} onClick={() => remove(e.id)}>
                      <Trash2 />
                    </Button>
                  </td>
                  <td>{fechaCorta(e.date)}</td>
                  <td>{e.description}</td>
                  <td>{e.category}</td>
                  <td>{supplierName(e.supplierId)}</td>
                  <td>{e.paymentMethod}</td>
                  <td>{money(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.expenses.length && (
          <div className="empty-state">
            <Inbox />
            <h3>No hay gastos registrados</h3>
          </div>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Compras → Categorías de gastos                                      */
/* ------------------------------------------------------------------ */

export function ExpenseCategoriesScreen() {
  const { data, setData } = useEqsoft();
  const [name, setName] = useState("");

  const add = () => {
    try {
      setData(addExpenseCategory(data, name));
      setName("");
      toast.success("Categoría añadida");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo añadir la categoría.");
    }
  };
  const remove = (c: string) => {
    try {
      setData(removeExpenseCategory(data, c));
      toast.success("Categoría eliminada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar la categoría.");
    }
  };

  return (
    <>
      <PageHeader title="Categorías de Gastos" subtitle="Clasifican los gastos registrados" />
      <section className="panel p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium grid gap-2">
            Nueva categoría
            <Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          </label>
          <Button onClick={add} disabled={!name.trim()}>
            <Tags /> Añadir categoría
          </Button>
        </div>
        <ul className="divide-y">
          {data.expenseCategories.map((c) => (
            <li key={c} className="flex items-center justify-between py-2 text-sm">
              <span>{c}</span>
              <Button size="icon" className="tone-red border-0 h-7 w-7" aria-label={`Eliminar categoría ${c}`} onClick={() => remove(c)}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export const expenseConnectedScreens: Record<string, () => ReactNode> = {
  "compras-proveedores": SuppliersScreen,
  "compras-gastos": ExpensesScreen,
  "compras-categoria-gastos": ExpenseCategoriesScreen,
};
