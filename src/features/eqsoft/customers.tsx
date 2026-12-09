import { useState, type FormEvent } from "react";
import { Plus, Search, Pencil, Trash2, Users, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useEqsoft } from "./store";
import type { Customer } from "./model";
import { PageHeader } from "./page";
export function Customers() {
  const { data, setData, ready } = useEqsoft();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Customer | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<Customer | null>(null);
  const filtered = data.customers.filter((c) =>
    `${c.name} ${c.document} ${c.email}`.toLowerCase().includes(query.toLowerCase()),
  );
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name")).trim();
    const document = String(form.get("document")).trim();
    if (!name || !document) {
      toast.error("Completa el nombre y la identificación.");
      return;
    }
    if (data.customers.some((c) => c.document === document && c.id !== editing?.id)) {
      toast.error("Ya existe un cliente con esa identificación.");
      return;
    }
    const customer: Customer = {
      id: editing?.id ?? crypto.randomUUID(),
      name,
      document,
      email: String(form.get("email")).trim(),
      phone: String(form.get("phone")).trim(),
    };
    setData((prev) => ({
      ...prev,
      customers: editing
        ? prev.customers.map((c) => (c.id === editing.id ? customer : c))
        : [...prev.customers, customer],
    }));
    setOpen(false);
    toast.success(editing ? "Cliente actualizado" : "Cliente registrado");
  };
  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle="Conoce a tus clientes y mantén sus datos actualizados."
        actions={
          <Button
            disabled={!ready}
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus />
            Nuevo cliente
          </Button>
        }
      />
      <section className="panel">
        <div className="table-toolbar">
          <div className="search-field">
            <Search />
            <Input
              aria-label="Buscar clientes"
              placeholder="Buscar cliente, RUC o correo…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {data.customers.length} clientes registrados
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Cliente / Razón social</th>
                <th>RUC / Cédula</th>
                <th>Correo electrónico</th>
                <th>Teléfono</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="font-semibold">{c.name}</td>
                  <td>{c.document}</td>
                  <td className="text-muted-foreground">{c.email || "—"}</td>
                  <td>{c.phone || "—"}</td>
                  <td>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Editar cliente"
                        aria-label={`Editar ${c.name}`}
                        onClick={() => {
                          setEditing(c);
                          setOpen(true);
                        }}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        title="Eliminar cliente"
                        aria-label={`Eliminar ${c.name}`}
                        onClick={() => setDeleting(c)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Users />
            <h3>No hay clientes que coincidan</h3>
            <p>Prueba otra búsqueda o registra un nuevo cliente.</p>
          </div>
        )}
        <div className="table-foot">Mostrando {filtered.length} clientes</div>
      </section>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{editing ? "Editar cliente" : "Registrar nuevo cliente"}</DialogTitle>
          <DialogDescription>Información de contacto y facturación del cliente.</DialogDescription>
          <form onSubmit={submit} key={editing?.id ?? "new"}>
            <div className="form-grid">
              <label className="wide">
                Nombre / Razón social
                <Input name="name" required defaultValue={editing?.name ?? ""} maxLength={120} />
              </label>
              <label className="wide">
                RUC / Cédula
                <Input
                  name="document"
                  required
                  defaultValue={editing?.document ?? ""}
                  maxLength={20}
                />
              </label>
              <label>
                Correo electrónico
                <Input type="email" name="email" defaultValue={editing?.email ?? ""} />
              </label>
              <label>
                Teléfono
                <Input type="tel" name="phone" defaultValue={editing?.phone ?? ""} maxLength={25} />
              </label>
            </div>
            <div className="form-actions">
              <Button variant="outline" type="button" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar cliente</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <DialogContent>
          <DialogTitle>Eliminar cliente</DialogTitle>
          <DialogDescription>
            ¿Deseas eliminar a {deleting?.name}? Esta acción no se puede deshacer.
          </DialogDescription>
          <div className="form-actions">
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                setData((prev) => ({
                  ...prev,
                  customers: prev.customers.filter((c) => c.id !== deleting.id),
                }));
                setDeleting(null);
                toast.success("Cliente eliminado");
              }}
            >
              <Trash2 />
              Eliminar cliente
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
