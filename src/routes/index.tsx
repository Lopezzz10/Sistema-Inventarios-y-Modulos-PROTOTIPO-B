import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/features/eqsoft/dashboard";
import { pageHead } from "@/features/eqsoft/page";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Inicio",
      "Gestiona las ventas, el inventario y los clientes de tu negocio con EQSOFT.",
    ),
  component: Dashboard,
});
