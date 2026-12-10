import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/features/eqsoft/page";
import { navigation, slugify } from "@/features/eqsoft/navigation";
import { DataScreen } from "@/features/eqsoft/data-screen";
import { customScreens, tableScreens } from "@/features/eqsoft/screens";
import { connectedScreens } from "@/features/eqsoft/connected-screens"; // NUEVO: pantallas conectadas entre módulos
import { PageHeader } from "@/features/eqsoft/page"; // NUEVO
import { isSlugEnabled } from "@/features/eqsoft/modules"; // NUEVO
import { useModules } from "@/features/eqsoft/store"; // NUEVO
function moduleName(slug: string) {
  for (const item of navigation) {
    if (slugify(item.label) === slug) return item.label;
    if ("children" in item) {
      for (const child of item.children ?? []) {
        if (slugify(`${item.label} ${child}`) === slug) return `${item.label} · ${child}`;
      }
    }
  }
  return "Módulo no disponible";
}
export const Route = createFileRoute("/modulo/$slug")({
  head: ({ params }) =>
    pageHead(moduleName(params.slug), "Gestión del módulo en EQSOFT."),
  component: Module,
});
function Module() {
  const { slug } = Route.useParams();
  const modules = useModules(); // NUEVO
  if (!isSlugEnabled(modules.state, slug)) {
    // NUEVO: módulo desactivado por el administrador; no se puede abrir por URL
    return (
      <>
        <PageHeader title="Módulo desactivado" subtitle="Este módulo fue desactivado en Configuración" />
        <section className="panel">
          <div className="empty-state">
            <h3>Módulo desactivado</h3>
            <p>Un administrador puede volver a activarlo en Configuración · Módulos.</p>
          </div>
        </section>
      </>
    );
  }
  const Custom = connectedScreens[slug] ?? customScreens[slug]; // NUEVO: prioridad a las pantallas conectadas
  if (Custom) return <Custom />;
  const table = tableScreens[slug];
  if (table) return <DataScreen key={slug} storageKey={slug} config={table} />;
  return (
    <DataScreen
      key={slug}
      storageKey={slug}
      config={{
        title: moduleName(slug),
        subtitle: "Registro general del módulo",
        columns: ["Código", "Nombre", "Descripción", "Estado"],
        rows: [
          ["MOD-001", "Registro de ejemplo", "Primer registro del módulo", "Activo"],
          ["MOD-002", "Registro de ejemplo", "Segundo registro del módulo", "Activo"],
        ],
        actions: ["edit", "view", "delete"],
        buttons: [{ label: "+ Añadir", tone: "green", add: true }],
        addLabel: "Añadir registro",
        empty: "No hay registros en este módulo",
      }}
    />
  );
}
