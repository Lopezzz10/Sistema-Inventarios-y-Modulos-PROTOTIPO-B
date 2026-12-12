import { createFileRoute } from "@tanstack/react-router";
import { Sales } from "@/features/eqsoft/sales";
import { pageHead } from "@/features/eqsoft/page";
export const Route = createFileRoute("/ventas")({
  head: () =>
    pageHead("Facturar", "Crea facturas simuladas con IVA del 15% y actualiza tu inventario."),
  component: Sales,
});
