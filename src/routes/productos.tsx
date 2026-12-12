import { createFileRoute } from "@tanstack/react-router";
import { Products } from "@/features/eqsoft/products";
import { pageHead } from "@/features/eqsoft/page";
export const Route = createFileRoute("/productos")({
  head: () =>
    pageHead("Productos", "Administra el inventario y registra nuevos productos en EQSOFT."),
  component: Products,
});
