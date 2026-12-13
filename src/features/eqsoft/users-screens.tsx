// NUEVO ARCHIVO: gestión de usuarios, roles y permisos. Solo accesible para el administrador.
import { useState, type FormEvent, type ReactNode } from "react";
import { Pencil, Trash2, Search, Inbox, Users, UserCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageHeader } from "./page";
import { ToneButton, type Tone } from "./data-screen";
import { useAudit } from "./audit-store"; // NUEVO (auditoría)
import {
  AREAS,
  EMPRESAS,
  ROLE_INFO,
  nombresDeEmpresas,
  ROLE_ORDER,
  describePermissions,
  grantsAuditArea,
  permissionsOf,
  useAuth,
  type Area,
  type AppUser,
  type Role,
  type UserInput,
} from "./auth";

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

function UserForm({
  editing,
  onSave,
  onCancel,
}: {
  editing: AppUser | null;
  onSave: (input: UserInput) => Promise<string | null>; // NUEVO: asíncrono (hash)
  onCancel: () => void;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [username, setUsername] = useState(editing?.username ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>(editing?.role ?? "vendedor");
  const [areas, setAreas] = useState<Area[]>(editing ? permissionsOf(editing) : []);
  const [active, setActive] = useState(editing?.active ?? true);
  // NUEVO (auditoría): empresas que puede consultar un auditor
  const [empresaIds, setEmpresaIds] = useState<string[]>(editing?.empresaIds ?? []);
  const toggleEmpresa = (id: string) =>
    setEmpresaIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleArea = (key: Area) =>
    setAreas((prev) => (prev.includes(key) ? prev.filter((a) => a !== key) : [...prev, key]));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const error = await onSave({
      name,
      username,
      password: password || undefined,
      role,
      areas,
      active,
      empresaIds,
    });
    if (error) toast.error(error);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="form-grid">
        <label>
          Nombre
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        </label>
        <label>
          Usuario
          <Input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={40} autoComplete="off" />
        </label>
        <label>
          {editing ? "Nueva contraseña" : "Contraseña"}
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={editing ? "Dejar vacío para mantener" : "Mínimo 4 caracteres"}
            autoComplete="new-password"
          />
        </label>
        <label>
          Rol
          <select className="native-select" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLE_ORDER.map((r) => (
              <option key={r} value={r}>
                {ROLE_INFO[r].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Estado
          <select
            className="native-select"
            value={active ? "activo" : "inactivo"}
            onChange={(e) => setActive(e.target.value === "activo")}
          >
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
          </select>
        </label>
      </div>

      <p className="text-xs text-muted-foreground">{ROLE_INFO[role].description}</p>

      {role === "personalizado" && (
        // NUEVO: permisos por módulo cuando el rol es personalizado
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-medium">Permisos de acceso</legend>
          {AREAS.map((a) => (
            <label key={a.key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={areas.includes(a.key)}
                onChange={() => toggleArea(a.key)}
              />
              {a.label}
            </label>
          ))}
        </fieldset>
      )}

      {grantsAuditArea(role, areas) && (
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">Empresas que puede auditar</legend>
          {EMPRESAS.map((emp) => (
            <label key={emp.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={empresaIds.includes(emp.id)}
                onChange={() => toggleEmpresa(emp.id)}
              />
              {emp.nombre}
            </label>
          ))}
          {!empresaIds.length && (
            <p className="text-xs text-destructive">Sin empresas asignadas, esta cuenta no verá ningún registro de auditoría.</p>
          )}
        </fieldset>
      )}

      <div className="form-actions">
        <Button variant="outline" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

export function UsersScreen() {
  const { users, user: me, saveUser, removeUser } = useAuth();
  const audit = useAudit(); // NUEVO (auditoría)
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const filtered = users.filter((u) =>
    [u.username, u.name, ROLE_INFO[u.role].label].some((v) => v.toLowerCase().includes(query.toLowerCase())),
  );
  const admins = users.filter((u) => u.role === "administrador" && u.active).length;

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (u: AppUser) => {
    setEditing(u);
    setFormOpen(true);
  };
  const save = async (input: UserInput) => {
    // CAMBIO: cualquier fallo (p. ej. contexto no seguro) se muestra en pantalla en lugar de perderse.
    let error: string | null;
    try {
      error = await saveUser(input, editing?.id);
    } catch (err) {
      return err instanceof Error ? err.message : "No se pudo guardar el usuario.";
    }
    if (error) return error;
    audit.record({
      area: "Usuarios",
      action: "cambiar_permisos",
      target: input.username,
      detail: `${editing ? "Cuenta actualizada" : "Cuenta creada"} · ${ROLE_INFO[input.role].label}${
        grantsAuditArea(input.role, input.areas) ? ` · empresas: ${nombresDeEmpresas(input.empresaIds)}` : ""
      }`,
    });
    setFormOpen(false);
    toast.success(editing ? "Usuario actualizado" : "Usuario añadido");
    return null;
  };
  const remove = async (u: AppUser) => {
    const error = await removeUser(u.id); // NUEVO: asíncrono
    if (error) toast.error(error);
    else {
      audit.record({ area: "Usuarios", action: "cambiar_permisos", target: u.username, detail: "Cuenta eliminada" });
      toast.success("Usuario eliminado");
    }
  };

  return (
    <>
      <PageHeader
        title="Usuarios"
        subtitle="Cuentas, roles y permisos de acceso a cada módulo"
        actions={
          <ToneButton tone="green" onClick={openAdd}>
            + Añadir usuario
          </ToneButton>
        }
      />
      <div className="kpi-grid">
        <Kpi tone="green" value={String(users.length)} label="Usuarios" icon={<Users />} />
        <Kpi tone="blue" value={String(users.filter((u) => u.active).length)} label="Activos" icon={<UserCheck />} />
        <Kpi tone="orange" value={String(admins)} label="Administradores activos" icon={<ShieldCheck />} />
      </div>

      <section className="panel">
        <div className="table-toolbar">
          <label className="text-xs flex items-center gap-2">
            Buscar:
            <div className="search-field">
              <Search />
              <Input aria-label="Buscar usuarios" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </label>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Acción</th>
                <th>Usuario</th>
                <th>Nombre</th>
                <th>Rol</th>
                <th>Permisos</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        className="tone-green border-0 h-7 w-7"
                        title="Editar"
                        aria-label={`Editar ${u.username}`}
                        onClick={() => openEdit(u)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        size="icon"
                        className="tone-red border-0 h-7 w-7"
                        title="Eliminar"
                        aria-label={`Eliminar ${u.username}`}
                        disabled={u.id === me?.id}
                        onClick={() => remove(u)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                  <td>{u.username}</td>
                  <td>{u.name}</td>
                  <td>{ROLE_INFO[u.role].label}</td>
                  {/* CAMBIO: la celda de permisos hace salto de línea y no invade la columna de estado */}
                  <td className="min-w-[220px] max-w-md whitespace-normal break-words text-xs leading-relaxed">
                    {describePermissions(u)}
                    {/* CAMBIO: el administrador ve todas las empresas, así que no se muestra la línea */}
                    {u.role !== "administrador" && grantsAuditArea(u.role, permissionsOf(u)) && (
                      <div>Empresas: {nombresDeEmpresas(u.empresaIds)}</div>
                    )}
                  </td>
                  <td>{u.active ? "Activo" : "Inactivo"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Inbox />
            <h3>{query ? "Sin coincidencias" : "No hay usuarios"}</h3>
          </div>
        )}
        <div className="table-foot">
          <span>
            Mostrando {filtered.length} de {users.length} usuarios
          </span>
        </div>
      </section>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogTitle>{editing ? "Editar usuario" : "Añadir usuario"}</DialogTitle>
          <DialogDescription>Roles y permisos de acceso</DialogDescription>
          <UserForm key={editing?.id ?? "new"} editing={editing} onSave={save} onCancel={() => setFormOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
