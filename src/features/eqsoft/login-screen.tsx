// NUEVO ARCHIVO: pantalla de inicio de sesión.
import { useState, type FormEvent } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth, ROLE_INFO, SEED_USERS } from "./auth";

export function LoginScreen() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(login(username, password) ?? "");
  };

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

        <section className="panel p-6">
          <h1 className="text-xl font-semibold text-foreground">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ingresa con el usuario asignado por el administrador.</p>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="grid gap-1 text-sm">
              Usuario
              <Input
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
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
            {SEED_USERS.map((u) => (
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
