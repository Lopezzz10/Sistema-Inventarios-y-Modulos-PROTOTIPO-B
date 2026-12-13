// Pantalla de inicio de sesión. NUEVO: dos accesos independientes (administrativo y meseros).
import { useState, type FormEvent } from "react";
import { LogIn, UtensilsCrossed, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth, ROLE_INFO, SEED_USERS, type LoginMode } from "./auth";
import { useAudit } from "./audit-store"; // NUEVO (auditoría)

export function LoginScreen() {
  const { login } = useAuth();
  const audit = useAudit(); // NUEVO (auditoría)
  const [mode, setMode] = useState<LoginMode>("staff"); // NUEVO
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // CAMBIO: un error inesperado (p. ej. contexto no seguro) se muestra al usuario.
    let result: string | null;
    try {
      result = await login(username, password, mode); // NUEVO: login es asíncrono (hash)
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
      return;
    }
    if (result) {
      // NUEVO (auditoría): registra el rechazo sin guardar la contraseña ni su longitud.
      audit.record({
        area: "Sesión",
        action: "intento_fallido",
        target: username.trim().toLowerCase() || "—",
        detail: `${mode === "mesero" ? "Acceso de meseros" : "Acceso administrativo"} · ${result}`,
        actorOverride: { id: "sin-sesion", name: "Sin sesión" },
      });
    }
    setError(result ?? "");
  };

  const switchMode = (next: LoginMode) => {
    setMode(next);
    setError("");
    setUsername("");
    setPassword("");
  };

  const demo = SEED_USERS.filter((u) => (mode === "mesero" ? u.role === "mesero" : u.role !== "mesero"));

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="brand-symbol" />
          <div className="brand-name text-2xl">
            E<b>Q</b>SOFT
          </div>
          <div className="brand-caption">FACTURACIÓN · INVENTARIO · CONTABILIDAD</div>
        </div>

        {/* NUEVO: selector de acceso */}
        <div className="tab-row mb-4" role="tablist" aria-label="Tipo de acceso">
          <button role="tab" aria-selected={mode === "staff"} onClick={() => switchMode("staff")}>
            <ShieldCheck className="inline mr-1" size={14} /> Administración y cajeros
          </button>
          <button role="tab" aria-selected={mode === "mesero"} onClick={() => switchMode("mesero")}>
            <UtensilsCrossed className="inline mr-1" size={14} /> Meseros
          </button>
        </div>

        <section className="panel p-6">
          <h1 className="text-xl font-semibold text-foreground">
            {mode === "mesero" ? "Acceso de meseros" : "Iniciar sesión"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "mesero"
              ? "Ingresa con tu usuario de mesero para atender mesas y pedidos."
              : "Ingresa con el usuario asignado por el administrador."}
          </p>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="grid gap-1 text-sm">
              Usuario
              <Input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </label>
            <label className="grid gap-1 text-sm">
              Contraseña
              <Input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full">
              <LogIn /> Entrar
            </Button>
          </form>
        </section>

        <section className="panel mt-4 p-4 text-xs">
          <h2 className="mb-2 font-semibold text-foreground">Cuentas iniciales de demostración</h2>
          <ul className="space-y-1 text-muted-foreground">
            {demo.map((u) => (
              <li key={u.id}>
                <b className="text-foreground">{u.username}</b> / {u.password} · {ROLE_INFO[u.role].label}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
