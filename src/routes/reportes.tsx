import { createFileRoute } from "@tanstack/react-router";
import { Reports } from "@/features/eqsoft/reports";
import { pageHead } from "@/features/eqsoft/page";
export const Route = createFileRoute("/reportes")({
  head: () =>
    pageHead("Reportes", "Consulta el resumen de ventas y el inventario valorado de tu negocio."),
  component: Reports,
});
