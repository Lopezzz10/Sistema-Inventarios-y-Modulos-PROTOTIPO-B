import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { FileText, Wallet, Tags, Truck, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { DataScreenConfig, Row, Tone } from "./data-screen";
import { PageHeader } from "./page";
import { slugify } from "./navigation";

/* ------------------------------------------------------------------ */
/* Submódulos de Compras: tablas con alta, edición, vista y eliminación */
/* ------------------------------------------------------------------ */

export const purchaseTableScreens: Record<string, DataScreenConfig> = {
  "compras-facturas": {
    title: "Facturas de Compra",
    columns: ["Fecha", "Número", "Proveedor", "Subtotal", "IVA", "Total", "Estado"],
    rows: [
      ["2026-12-09", "003-001-000000412", "Redes del Pacífico", "520.00", "78.00", "598.00", "Pendiente"],
      ["2026-12-03", "001-001-000000841", "Distribuidora Tecno S.A.", "1,200.00", "180.00", "1,380.00", "Pagada"],
      ["2026-12-07", "002-001-000001127", "Papelería Central", "85.40", "12.81", "98.21", "Pendiente"],
    ],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva factura", tone: "blue", add: true }],
    addLabel: "Registrar factura de compra",
    dateFilters: true,
  },
  "compras-gastos": {
    title: "Gastos",
    columns: ["Fecha", "Descripción", "Categoría", "Proveedor", "Monto"],
    rows: [
      ["2026-12-09", "Resmas de papel", "Suministros", "Papelería Central", "18.75"],
      ["2026-12-05", "Pago de internet", "Servicios básicos", "Proveedor Net", "35.00"],
      ["2026-12-08", "Combustible de reparto", "Transporte", "Gasolinera Norte", "22.50"],
    ],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Añadir gasto", tone: "orange", add: true }],
    addLabel: "Registrar gasto",
    dateFilters: true,
  },
  "compras-categoria-gastos": {
    title: "Categorías de Gastos",
    columns: ["Código", "Nombre", "Descripción"],
    rows: [
      ["CG-01", "Servicios básicos", "Luz, agua, internet y teléfono"],
      ["CG-02", "Transporte", "Combustible y fletes"],
      ["CG-03", "Suministros", "Útiles y material de oficina"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "green", add: true }],
    addLabel: "Añadir categoría",
  },
  "compras-proveedores": {
    title: "Proveedores",
    columns: ["Nombre", "RUC", "Teléfono", "Correo", "Ciudad"],
    rows: [
      ["Redes del Pacífico", "0991122334001", "04 255 8899", "ventas@redes.example", "Guayaquil"],
      ["Distribuidora Tecno S.A.", "1790011223001", "02 234 5678", "ventas@tecno.example", "Quito"],
      ["Papelería Central", "0992233445001", "04 230 1122", "info@papeleria.example", "Guayaquil"],
    ],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Añadir proveedor", tone: "purple", add: true }],
    addLabel: "Añadir proveedor",
  },
};

/* ------------------------------------------------------------------ */
/* Resumen de Compras (módulo padre)                                   */
/* ------------------------------------------------------------------ */

const subModules: { label: string; tone: Tone }[] = [
  { label: "Facturas", tone: "blue" },
  { label: "Gastos", tone: "orange" },
  { label: "Categoría - Gastos", tone: "green" },
  { label: "Proveedores", tone: "purple" },
];

function initialRows(config: DataScreenConfig): Row[] {
  return config.rows.map((r, i) => {
    const row = { __id: String(i + 1) } as Row;
    config.columns.forEach((col, j) => (row[col] = r[j] ?? ""));
    return row;
  });
}

const parseMoney = (v: string | undefined) => Number((v ?? "0").replace(/,/g, "")) || 0;
const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

function Kpi({ tone, value, label, icon }: { tone: Tone; value: string; label: string; icon: ReactNode }) {
  return (
    <div className={`kpi-card tone-${tone}`}>
      <div>
        <strong>{value}</strong>
        <p>{label}</p>
      </div>
      {icon}
    </div>
  );
}

function PurchasesOverview() {
  // Mismo storage key que usa la tabla: el resumen refleja los cambios reales.
  const invoicesCfg = purchaseTableScreens["compras-facturas"]!;
  const expensesCfg = purchaseTableScreens["compras-gastos"]!;
  const providersCfg = purchaseTableScreens["compras-proveedores"]!;
  const { value: invoices } = useLocalStorage<Row[]>("eqsoft-screen-compras-facturas-v2", initialRows(invoicesCfg));
  const { value: expenses } = useLocalStorage<Row[]>("eqsoft-screen-compras-gastos-v2", initialRows(expensesCfg));
  const { value: providers } = useLocalStorage<Row[]>("eqsoft-screen-compras-proveedores-v2", initialRows(providersCfg));

  const purchased = invoices.reduce((s, r) => s + parseMoney(r["Total"]), 0);
  const spent = expenses.reduce((s, r) => s + parseMoney(r["Monto"]), 0);
  const pending = invoices.filter((r) => r["Estado"] === "Pendiente").length;

  return (
    <>
      <PageHeader title="Compras" subtitle="Resumen de compras, gastos y proveedores" />

      <div className="kpi-grid">
        <Kpi tone="blue" value={fmt(purchased)} label="Total en facturas de compra" icon={<FileText />} />
        <Kpi tone="orange" value={fmt(spent)} label="Total de gastos" icon={<Wallet />} />
        <Kpi tone="red" value={String(pending)} label="Facturas pendientes de pago" icon={<Inbox />} />
        <Kpi tone="purple" value={String(providers.length)} label="Proveedores registrados" icon={<Truck />} />
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Accesos rápidos</h2>
            <p>Módulos de compras</p>
          </div>
          <Tags className="text-primary" size={20} />
        </div>
        <div className="flex flex-wrap gap-2 p-4">
          {subModules.map((m) => (
            <Button key={m.label} asChild size="sm" className={`tone-${m.tone} border-0`}>
              <Link to="/modulo/$slug" params={{ slug: slugify(`Compras ${m.label}`) }}>
                {m.label}
              </Link>
            </Button>
          ))}
        </div>
      </section>
    </>
  );
}

export const purchaseCustomScreens: Record<string, () => ReactNode> = {
  compras: PurchasesOverview,
};
