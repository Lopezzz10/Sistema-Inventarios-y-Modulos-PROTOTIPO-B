// NUEVO ARCHIVO: Configuración · Módulos (RNF-06). Solo el administrador cambia el estado.
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "./page";
import { useAuth } from "./auth";
import { MODULES } from "./modules";
import { useModules } from "./store";
import { useAudit } from "./audit-store"; // NUEVO (auditoría)

export function ModulesSettings() {
  const { user } = useAuth();
  const modules = useModules();
  const audit = useAudit(); // NUEVO (auditoría)
  const isAdmin = user?.role === "administrador";

  const toggle = (key: string, name: string, enabled: boolean) => {
    try {
      modules.setEnabled(key, enabled, user?.role);
      audit.record({
        area: "Configuración · Módulos",
        action: "cambiar_permisos",
        target: name,
        detail: enabled ? "Módulo activado" : "Módulo desactivado",
      });
      toast.success(enabled ? `${name} activado` : `${name} desactivado`, {
        description: enabled ? "Vuelve a aparecer en el menú." : "Sale del menú y no se puede abrir por URL.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo cambiar el módulo.");
    }
  };

  return (
    <>
      <PageHeader title="Módulos" subtitle="Activa o desactiva módulos del menú" />
      {!isAdmin && (
        <section className="panel p-4">
          <p className="text-sm">Solo el administrador puede cambiar esta configuración.</p>
        </section>
      )}
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Módulo</th>
                <th>Grupo de menú</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {MODULES.map((m) => (
                <tr key={m.key}>
                  <td>{m.name}</td>
                  <td>{m.menuLabel}</td>
                  <td>
                    {m.core ? (
                      <span className="status">Núcleo · siempre activo</span>
                    ) : (
                      <Switch
                        aria-label={`Activar ${m.name}`}
                        checked={modules.state[m.key] !== false}
                        disabled={!isAdmin}
                        onCheckedChange={(v) => toggle(m.key, m.name, v)}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export const modulesConnectedScreens: Record<string, () => ReactNode> = {
  "configuracion-modulos": ModulesSettings,
};
