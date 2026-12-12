import { bankExpensesTotal } from "./model"; // NUEVO
import { useEqsoft } from "./store"; // NUEVO
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Landmark, Wallet, HandCoins, Wrench, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { DataScreenConfig, Row, Tone } from "./data-screen";
import { PageHeader } from "./page";
import { slugify } from "./navigation";

/* ------------------------------------------------------------------ */
/* Servicio Técnicos                                                   */
/* ------------------------------------------------------------------ */

export const technicalServiceScreens: Record<string, DataScreenConfig> = {
  "servicio-tecnicos": {
    title: "Servicio Técnico",
    subtitle: "Equipos recibidos para reparación o mantenimiento",
    columns: ["Fecha", "Cliente", "Equipo", "Técnico", "Diagnóstico", "Estado"],
    rows: [
      ["2026-12-09", "Diego Salazar", "Monitor Samsung 24 pulgadas", "Luis Vera", "Sin imagen", "Entregado"],
      ["2026-12-07", "María Fernanda López", "Laptop Lenovo ThinkPad E14", "Luis Vera", "Cambio de disco SSD", "En reparación"],
      ["2026-12-08", "Comercial Andina S.A.", "Impresora Epson EcoTank L3250", "Andrea Molina", "Cabezal obstruido", "Recibido"],
    ],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva orden", tone: "blue", add: true }],
    addLabel: "Registrar equipo",
    dateFilters: true,
  },
};

/* ------------------------------------------------------------------ */
/* Tesorería                                                           */
/* ------------------------------------------------------------------ */

export const treasuryTableScreens: Record<string, DataScreenConfig> = {
  "tesoreria-creditos-c-x-cobrar": {
    title: "Créditos · Cuentas por Cobrar",
    columns: ["Cliente", "Documento", "Emisión", "Vencimiento", "Monto", "Saldo", "Estado"],
    rows: [
      ["Ferretería El Tornillo", "001-001-000000118", "2026-11-05", "2026-12-05", "420.00", "420.00", "Vencida"],
      ["Comercial Andina S.A.", "001-001-000000125", "2026-11-20", "2026-12-20", "1,150.00", "600.00", "Abono parcial"],
      ["María Fernanda López", "001-001-000000131", "2026-12-01", "2026-12-31", "189.90", "189.90", "Pendiente"],
    ],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nuevo crédito", tone: "green", add: true }],
    addLabel: "Registrar crédito",
    dateFilters: true,
  },
  "tesoreria-cuentas-por-pagar": {
    title: "Cuentas por Pagar",
    columns: ["Proveedor", "Factura", "Emisión", "Vencimiento", "Monto", "Saldo", "Estado"],
    rows: [
      ["Redes del Pacífico", "003-001-000000412", "2026-12-09", "2027-01-09", "598.00", "598.00", "Pendiente"],
      ["Distribuidora Tecno S.A.", "001-001-000000841", "2026-12-03", "2027-01-03", "1,380.00", "1,380.00", "Pendiente"],
      ["Papelería Central", "002-001-000001127", "2026-12-07", "2027-01-07", "98.21", "0.00", "Pagada"],
    ],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva cuenta", tone: "red", add: true }],
    addLabel: "Registrar cuenta por pagar",
    dateFilters: true,
  },
};

const treasurySubModules: { label: string; tone: Tone }[] = [
  { label: "Créditos | C x Cobrar", tone: "green" },
  { label: "Cuentas por Pagar", tone: "red" },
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

function TreasuryOverview() {
  // Mismos storage keys que usan las tablas: el resumen refleja los cambios reales.
  const cxc = treasuryTableScreens["tesoreria-creditos-c-x-cobrar"]!;
  const { data } = useEqsoft(); // NUEVO: cuentas por pagar desde las compras
  const { value: receivables } = useLocalStorage<Row[]>("eqsoft-screen-tesoreria-creditos-c-x-cobrar-v2", initialRows(cxc));

  const toCollect = receivables.reduce((s, r) => s + parseMoney(r["Saldo"]), 0);
  const toPay = data.purchases.filter((p) => p.status === "Pendiente").reduce((s, p) => s + p.total, 0);
  const overdue = receivables.filter((r) => r["Estado"] === "Pendiente").length;

  return (
    <>
      <PageHeader title="Tesorería" subtitle="Saldos de cuentas por cobrar y por pagar" />

      <div className="kpi-grid">
        <Kpi tone="green" value={fmt(toCollect)} label="Saldo por cobrar" icon={<HandCoins />} />
        <Kpi tone="red" value={fmt(toPay)} label="Saldo por pagar" icon={<Wallet />} />
        <Kpi tone="orange" value={String(overdue)} label="Créditos pendientes" icon={<Inbox />} />
        <Kpi tone="orange" value={fmt(bankExpensesTotal(data))} label="Gastos pagados con banco" icon={<Wallet />} /> {/* NUEVO */}
        <Kpi tone="blue" value={fmt(toCollect - toPay - bankExpensesTotal(data))} label="Posición neta" icon={<Landmark />} />
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Accesos rápidos</h2>
            <p>Módulos de tesorería</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 p-4">
          {treasurySubModules.map((m) => (
            <Button key={m.label} asChild size="sm" className={`tone-${m.tone} border-0`}>
              <Link to="/modulo/$slug" params={{ slug: slugify(`Tesorería ${m.label}`) }}>
                {m.label}
              </Link>
            </Button>
          ))}
        </div>
      </section>
    </>
  );
}

export const servicesCustomScreens: Record<string, () => ReactNode> = {
  tesoreria: TreasuryOverview,
};
