import { activeInvoices } from "./model"; // NUEVO
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { DollarSign, PackageX, Receipt, TrendingUp, Inbox, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DataScreenConfig, Tone } from "./data-screen";
import { PageHeader } from "./page";
import { useEqsoft } from "./store";
import { money } from "./model";
import { slugify } from "./navigation";

/* ------------------------------------------------------------------ */
/* Submódulos de Ventas: tablas con alta, edición, vista y eliminación */
/* ------------------------------------------------------------------ */

export const salesTableScreens: Record<string, DataScreenConfig> = {
  "ventas-cajas": {
    title: "Listado de Cajas",
    columns: ["Código", "Nombre", "Sucursal", "Responsable", "Estado"],
    rows: [
      ["CJ-01", "Caja Principal", "Matriz", "Andrea Molina", "Cerrada"],
      ["CJ-02", "Caja Mostrador", "Matriz", "Luis Vera", "Cerrada"],
    ],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Añadir", tone: "green", add: true }],
    addLabel: "Añadir Caja",
  },
  "ventas-apertura": {
    title: "Apertura de Caja",
    columns: ["Fecha", "Caja", "Responsable", "Monto inicial", "Estado"],
    rows: [["2026-12-09", "CJ-01", "Andrea Molina", "100.00", "Abierta"]],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Nueva apertura", tone: "blue", add: true }],
    addLabel: "Registrar apertura",
    dateFilters: true,
  },
  "ventas-cierre": {
    title: "Cierre de Caja",
    columns: ["Fecha", "Caja", "Responsable", "Monto esperado", "Monto contado", "Diferencia"],
    rows: [["2026-12-08", "CJ-02", "Luis Vera", "245.50", "245.50", "0.00"]],
    actions: ["view", "edit", "delete"],
    buttons: [{ label: "+ Nuevo cierre", tone: "red", add: true }],
    addLabel: "Registrar cierre",
    dateFilters: true,
  },
  "ventas-movimientos": {
    title: "Movimientos de Caja",
    columns: ["Fecha", "Caja", "Tipo", "Concepto", "Monto"],
    rows: [
      ["2026-12-09", "CJ-01", "Egreso", "Compra de suministros", "18.75"],
      ["2026-12-09", "CJ-01", "Ingreso", "Venta de contado", "85.10"],
      ["2026-12-09", "CJ-01", "Ingreso", "Venta de contado", "125.50"],
      ["2026-12-09", "CJ-01", "Egreso", "Compra de suministros", "15.00"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "blue", add: true }],
    addLabel: "Añadir movimiento",
    dateFilters: true,
  },
  "ventas-caja-chica": {
    title: "Caja Chica",
    columns: ["Fecha", "Concepto", "Responsable", "Monto", "Estado"],
    rows: [["2026-12-08", "Útiles de oficina", "Andrea Molina", "12.40", "Liquidado"]],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Añadir", tone: "orange", add: true }],
    addLabel: "Añadir gasto de caja chica",
  },
  "ventas-caja-efectivo": {
    title: "Caja Efectivo · Arqueo",
    subtitle: "Conteo de billetes y monedas",
    columns: ["Denominación", "Cantidad", "Subtotal"],
    rows: [
      ["Billete $20", "5", "100.00"],
      ["Billete $10", "4", "40.00"],
      ["Billete $5", "6", "30.00"],
      ["Billete $1", "10", "10.00"],
      ["Monedas", "1", "5.50"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir denominación", tone: "celeste", add: true }],
    addLabel: "Añadir denominación",
  },
  "ventas-proformas": {
    title: "Proformas",
    columns: ["Número", "Fecha", "Cliente", "Validez", "Total", "Estado"],
    rows: [
      ["PF-000003", "2026-12-08", "Unidad Educativa Horizonte", "30 días", "4,887.50", "Aprobada"],
      ["PF-000001", "2026-12-05", "Comercial Andina S.A.", "15 días", "1,150.00", "Enviada"],
      ["PF-000002", "2026-12-07", "María Fernanda López", "7 días", "189.90", "Enviada"],
    ],
    actions: ["view", "approve", "reject", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva proforma", tone: "blue", add: true }],
    addLabel: "Crear proforma",
    dateFilters: true,
  },
  "ventas-notas-de-entrega": {
    title: "Notas de Entrega",
    columns: ["Fecha", "Número", "Cliente", "Dirección", "Total", "Estado"],
    rows: [
      ["2026-12-09", "NE-000002", "Ferretería El Tornillo", "Av. de la Prensa, Quito", "316.25", "Pendiente"],["2026-12-07", "NE-000001", "María Fernanda López", "Av. Amazonas N24-03, Quito", "850.00", "Entregada"]],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Añadir", tone: "celeste", add: true }],
    addLabel: "Añadir nota de entrega",
    dateFilters: true,
  },
  "ventas-adicionales-venta": {
    title: "Adicionales de Venta",
    subtitle: "Cargos extra que se pueden agregar a una factura",
    columns: ["Código", "Descripción", "Tipo", "Valor", "Aplica IVA"],
    rows: [
      ["AD-01", "Empaque para regalo", "Servicio", "3.00", "Sí"],
      ["AD-02", "Envío a domicilio", "Servicio", "5.00", "Sí"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "purple", add: true }],
    addLabel: "Añadir adicional",
  },
};

/* ------------------------------------------------------------------ */
/* Resumen de Ventas (módulo padre)                                    */
/* ------------------------------------------------------------------ */

const subModules: { label: string; tone: Tone; to?: "/ventas" | "/reportes" }[] = [
  { label: "Facturar", tone: "green", to: "/ventas" },
  { label: "Cajas", tone: "blue" },
  { label: "Apertura", tone: "celeste" },
  { label: "Cierre", tone: "red" },
  { label: "Movimientos", tone: "blue" },
  { label: "Caja Chica", tone: "orange" },
  { label: "Caja Efectivo", tone: "celeste" },
  { label: "Proformas", tone: "purple" },
  { label: "Notas de Entrega", tone: "dark" },
  { label: "Reportes", tone: "gray", to: "/reportes" },
  { label: "Adicionales Venta", tone: "purple" },
];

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

function SalesOverview() {
  const { data, ready } = useEqsoft();
  const invoices = ready ? activeInvoices(data) : [];
  const total = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const average = invoices.length ? total / invoices.length : 0;
  const lowStock = data.products.filter((p) => p.stock <= (p.minStock ?? 5)).length;
  const recent = invoices.slice(0, 5);

  return (
    <>
      <PageHeader title="Ventas" subtitle="Resumen de ventas y accesos rápidos" />

      <div className="kpi-grid">
        <Kpi tone="green" value={money(total)} label="Total facturado" icon={<DollarSign />} />
        <Kpi tone="blue" value={String(invoices.length)} label="Facturas emitidas" icon={<Receipt />} />
        <Kpi tone="celeste" value={money(average)} label="Ticket promedio" icon={<TrendingUp />} />
        <Kpi tone="orange" value={String(lowStock)} label="Productos con stock bajo" icon={<PackageX />} />
      </div>

      <section className="panel mb-6">
        <div className="panel-heading">
          <div>
            <h2>Accesos rápidos</h2>
            <p>Módulos de ventas</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 p-4">
          {subModules.map((m) => (
            <Button key={m.label} asChild size="sm" className={`tone-${m.tone} border-0`}>
              {m.to ? (
                <Link to={m.to}>{m.label}</Link>
              ) : (
                <Link to="/modulo/$slug" params={{ slug: slugify(`Ventas ${m.label}`) }}>
                  {m.label}
                </Link>
              )}
            </Button>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Facturas recientes</h2>
            <p>Últimas facturas autorizadas (simuladas)</p>
          </div>
          <FileCheck2 className="text-primary" size={20} />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Número</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((inv) => (
                <tr key={inv.id}>
                  <td>{inv.number}</td>
                  <td>{new Date(inv.date).toLocaleDateString("es-EC")}</td>
                  <td>{inv.customer}</td>
                  <td>{money(inv.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!recent.length && (
          <div className="empty-state">
            <Inbox />
            <h3>Aún no hay facturas</h3>
            <p>Crea tu primera venta desde Facturar.</p>
            <Button asChild className="mt-4" variant="outline">
              <Link to="/ventas">Ir a Facturar</Link>
            </Button>
          </div>
        )}
      </section>
    </>
  );
}

export const salesCustomScreens: Record<string, () => ReactNode> = {
  ventas: SalesOverview,
};
