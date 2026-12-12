import { createFileRoute } from "@tanstack/react-router";
import { Customers } from "@/features/eqsoft/customers";
import { pageHead } from "@/features/eqsoft/page";
export const Route = createFileRoute("/clientes")({
  head: () => pageHead("Clientes", "Gestiona los datos y contactos de tus clientes con EQSOFT."),
  component: Customers,
});
