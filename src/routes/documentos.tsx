import { createFileRoute } from "@tanstack/react-router";
import { Documents } from "@/features/eqsoft/reports";
import { pageHead } from "@/features/eqsoft/page";
export const Route = createFileRoute("/documentos")({
  head: () =>
    pageHead(
      "Facturas electrónicas",
      "Consulta los comprobantes simulados de tus ventas en EQSOFT.",
    ),
  component: Documents,
});
