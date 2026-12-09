import { createFileRoute, Link } from "@tanstack/react-router";
import { Construction, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, pageHead } from "@/features/eqsoft/page";
import { navigation, slugify } from "@/features/eqsoft/navigation";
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
    pageHead(moduleName(params.slug), "Este módulo forma parte de una próxima fase de EQSOFT."),
  component: Module,
});
function Module() {
  const { slug } = Route.useParams();
  return (
    <>
      <PageHeader title={moduleName(slug)} subtitle="Próxima fase" />
      <div className="empty-state py-20">
        <Construction size={44} />
        <h3>Este módulo todavía no está habilitado</h3>
        <p>En esta fase están disponibles Inicio, Productos, Clientes y Facturar.</p>
        <Button asChild className="mt-6" variant="outline">
          <Link to="/">
            <ArrowLeft />
            Volver al inicio
          </Link>
        </Button>
      </div>
    </>
  );
}
