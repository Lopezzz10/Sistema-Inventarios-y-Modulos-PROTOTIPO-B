import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Scale, Palette, BookOpen, Factory, ClipboardList, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { DataScreenConfig, Row, Tone } from "./data-screen";
import { PageHeader } from "./page";
import { slugify } from "./navigation";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function initialRows(config: DataScreenConfig): Row[] {
  return config.rows.map((r, i) => {
    const row = { __id: String(i + 1) } as Row;
    config.columns.forEach((col, j) => (row[col] = r[j] ?? ""));
    return row;
  });
}

/* Lee la misma clave de storage que usa la tabla: el resumen refleja los cambios reales. */
function useTable(key: string, config: DataScreenConfig): Row[] {
  return useLocalStorage<Row[]>(`eqsoft-screen-${key}-v2`, initialRows(config)).value;
}

const num = (v: string | undefined) => Number((v ?? "0").replace(/,/g, "")) || 0;
const fmt = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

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

function QuickLinks({ parent, items }: { parent: string; items: { label: string; tone: Tone }[] }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Accesos rápidos</h2>
          <p>Módulos de {parent}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 p-4">
        {items.map((m) => (
          <Button key={m.label} asChild size="sm" className={`tone-${m.tone} border-0`}>
            <Link to="/modulo/$slug" params={{ slug: slugify(`${parent} ${m.label}`) }}>
              {m.label}
            </Link>
          </Button>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Contabilidad                                                        */
/* ------------------------------------------------------------------ */

export const accountingTableScreens: Record<string, DataScreenConfig> = {
  "contabilidad-registro-de-asientos": {
    title: "Registro de Asientos",
    columns: ["Fecha", "Número", "Cuenta", "Descripción", "Debe", "Haber"],
    rows: [
      ["2026-12-07", "AS-0005", "1101 Caja", "Venta de contado", "655.16", "0.00"],
      ["2026-12-07", "AS-0005", "4101 Ventas", "Venta de contado", "0.00", "655.16"],
      ["2026-12-01", "AS-0001", "1101 Caja", "Apertura de caja", "100.00", "0.00"],
      ["2026-12-01", "AS-0001", "3101 Capital", "Apertura de caja", "0.00", "100.00"],
      ["2026-12-08", "AS-0002", "4101 Ventas", "Ventas del día", "0.00", "245.50"],
      ["2026-12-08", "AS-0002", "1101 Caja", "Ventas del día", "245.50", "0.00"],
    ],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nuevo asiento", tone: "green", add: true }],
    addLabel: "Registrar asiento",
    dateFilters: true,
  },
  "contabilidad-plan-de-cuentas": {
    title: "Plan de Cuentas",
    columns: ["Código", "Cuenta", "Tipo", "Naturaleza"],
    rows: [
      ["1102", "Bancos", "Activo", "Deudora"],
      ["2101", "Proveedores", "Pasivo", "Acreedora"],
      ["1101", "Caja", "Activo", "Deudora"],
      ["1102", "Bancos", "Activo", "Deudora"],
      ["3101", "Capital", "Patrimonio", "Acreedora"],
      ["4101", "Ventas", "Ingreso", "Acreedora"],
      ["5101", "Costo de ventas", "Costo", "Deudora"],
    ],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Añadir cuenta", tone: "blue", add: true }],
    addLabel: "Añadir cuenta",
  },
  "contabilidad-ejercicios-contables": {
    title: "Ejercicios Contables",
    columns: ["Ejercicio", "Inicio", "Fin", "Estado"],
    rows: [
      ["2025", "2025-01-01", "2025-12-31", "Cerrado"],
      ["2026", "2026-01-01", "2026-12-31", "Abierto"],
    ],
    actions: ["view", "edit"],
    buttons: [{ label: "+ Nuevo ejercicio", tone: "orange", add: true }],
    addLabel: "Añadir ejercicio",
  },
  "contabilidad-concepto-retencion": {
    title: "Conceptos de Retención",
    columns: ["Código", "Concepto", "Porcentaje"],
    rows: [
      ["312", "Honorarios profesionales", "10%"],
      ["303", "Servicios profesionales", "8%"],
      ["304", "Arriendo de inmuebles", "8%"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "purple", add: true }],
    addLabel: "Añadir concepto",
  },
  "contabilidad-categorias": {
    title: "Categorías Contables",
    columns: ["Código", "Nombre"],
    rows: [
      ["A", "Activos"],
      ["P", "Pasivos"],
      ["PT", "Patrimonio"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "green", add: true }],
    addLabel: "Añadir categoría",
  },
  "contabilidad-configuracion": {
    title: "Configuración Contable",
    columns: ["Parámetro", "Valor"],
    rows: [
      ["Moneda", "USD"],
      ["Régimen", "General"],
      ["Cuenta de caja por defecto", "1101 Caja"],
      ["Cuenta de ventas por defecto", "4101 Ventas"],
    ],
    actions: ["edit"],
    buttons: [{ label: "+ Añadir", tone: "blue", add: true }],
    addLabel: "Añadir parámetro",
  },
};

const accountingSubModules: { label: string; tone: Tone }[] = [
  { label: "Registro de Asientos", tone: "green" },
  { label: "Plan de Cuentas", tone: "blue" },
  { label: "Ejercicios Contables", tone: "orange" },
  { label: "Concepto Retención", tone: "purple" },
  { label: "Categorías", tone: "celeste" },
  { label: "Configuración", tone: "gray" },
  { label: "Reportes", tone: "dark" },
];

function AccountingOverview() {
  const entries = useTable("contabilidad-registro-de-asientos", accountingTableScreens["contabilidad-registro-de-asientos"]!);
  const debit = entries.reduce((s, r) => s + num(r["Debe"]), 0);
  const credit = entries.reduce((s, r) => s + num(r["Haber"]), 0);
  const diff = Math.round((debit - credit) * 100) / 100;

  return (
    <>
      <PageHeader title="Contabilidad" subtitle="Asientos, plan de cuentas y reportes" />
      <div className="kpi-grid">
        <Kpi tone="blue" value={String(entries.length)} label="Líneas de asientos" icon={<BookOpen />} />
        <Kpi tone="green" value={fmt(debit)} label="Total debe" icon={<Calculator />} />
        <Kpi tone="orange" value={fmt(credit)} label="Total haber" icon={<Scale />} />
        <Kpi tone={diff === 0 ? "green" : "red"} value={fmt(diff)} label={diff === 0 ? "Asientos cuadrados" : "Diferencia debe − haber"} icon={<Scale />} />
      </div>
      <QuickLinks parent="Contabilidad" items={accountingSubModules} />
    </>
  );
}

function AccountingReports() {
  const entries = useTable("contabilidad-registro-de-asientos", accountingTableScreens["contabilidad-registro-de-asientos"]!);
  const accounts = useTable("contabilidad-plan-de-cuentas", accountingTableScreens["contabilidad-plan-de-cuentas"]!);
  const byAccount = accounts.map((a) => {
    const code = a["Código"] ?? "";
    const lines = entries.filter((e) => (e["Cuenta"] ?? "").startsWith(code));
    const balance = lines.reduce((s, e) => s + num(e["Debe"]) - num(e["Haber"]), 0);
    return { id: a.__id, name: `${code} ${a["Cuenta"] ?? ""}`, lines: lines.length, balance };
  });

  return (
    <>
      <PageHeader title="Reportes Contables" subtitle="Saldo por cuenta, calculado desde los asientos" />
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Cuenta</th>
                <th>Movimientos</th>
                <th>Saldo (debe − haber)</th>
              </tr>
            </thead>
            <tbody>
              {byAccount.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.lines}</td>
                  <td>{fmt(r.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Producción                                                          */
/* ------------------------------------------------------------------ */

export const productionTableScreens: Record<string, DataScreenConfig> = {
  "produccion-formulas": {
    title: "Fórmulas de Producción",
    columns: ["Código", "Producto", "Ingrediente", "Cantidad", "Unidad"],
    rows: [
      ["F-001", "Kit de oficina", "Mouse inalámbrico Logitech M185", "1", "u"],
      ["F-001", "Kit de oficina", "Teclado mecánico Redragon K552", "1", "u"],
      ["F-002", "Paquete de impresión", "Impresora Epson EcoTank L3250", "1", "u"],
    ],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Nueva fórmula", tone: "green", add: true }],
    addLabel: "Añadir ingrediente",
  },
  "produccion-orden-de-produccion": {
    title: "Órdenes de Producción",
    columns: ["Número", "Fecha", "Producto", "Cantidad", "Estado"],
    rows: [
      ["OP-0003", "2026-12-09", "Kit de oficina", "15", "En proceso"],
      ["OP-0001", "2026-12-05", "Kit de oficina", "20", "Terminada"],
      ["OP-0002", "2026-12-09", "Paquete de impresión", "5", "En proceso"],
    ],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva orden", tone: "blue", add: true }],
    addLabel: "Registrar orden de producción",
    dateFilters: true,
  },
  "produccion-orden-de-compra": {
    title: "Órdenes de Compra de Insumos",
    columns: ["Número", "Fecha", "Proveedor", "Monto", "Estado"],
    rows: [
      ["OC-0003", "2026-12-09", "Distribuidora Tecno S.A.", "920.00", "Pendiente"],
      ["OC-0001", "2026-12-04", "Distribuidora Tecno S.A.", "640.00", "Recibida"],
      ["OC-0002", "2026-12-08", "Papelería Central", "120.00", "Pendiente"],
    ],
    actions: ["view", "approve", "reject", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva orden", tone: "orange", add: true }],
    addLabel: "Registrar orden de compra",
    dateFilters: true,
  },
};

const productionSubModules: { label: string; tone: Tone }[] = [
  { label: "Fórmulas", tone: "green" },
  { label: "Orden de producción", tone: "blue" },
  { label: "Orden de compra", tone: "orange" },
  { label: "Reportes", tone: "dark" },
];

function ProductionOverview() {
  const formulas = useTable("produccion-formulas", productionTableScreens["produccion-formulas"]!);
  const orders = useTable("produccion-orden-de-produccion", productionTableScreens["produccion-orden-de-produccion"]!);
  const purchases = useTable("produccion-orden-de-compra", productionTableScreens["produccion-orden-de-compra"]!);
  const inProgress = orders.filter((o) => o["Estado"] === "En proceso").length;
  const pending = purchases.filter((o) => o["Estado"] === "Pendiente").length;

  return (
    <>
      <PageHeader title="Producción" subtitle="Fórmulas, órdenes de producción y compra de insumos" />
      <div className="kpi-grid">
        <Kpi tone="green" value={String(formulas.length)} label="Ingredientes en fórmulas" icon={<Palette />} />
        <Kpi tone="blue" value={String(inProgress)} label="Órdenes en proceso" icon={<Factory />} />
        <Kpi tone="orange" value={String(pending)} label="Compras de insumos pendientes" icon={<ClipboardList />} />
      </div>
      <QuickLinks parent="Producción" items={productionSubModules} />
    </>
  );
}

function ProductionReports() {
  const orders = useTable("produccion-orden-de-produccion", productionTableScreens["produccion-orden-de-produccion"]!);
  const states = [...new Set(orders.map((o) => o["Estado"] ?? "Sin estado"))];
  const units = (s: string) => orders.filter((o) => (o["Estado"] ?? "Sin estado") === s).reduce((t, o) => t + num(o["Cantidad"]), 0);

  return (
    <>
      <PageHeader title="Reportes de Producción" subtitle="Unidades por estado de orden" />
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Estado</th>
                <th>Órdenes</th>
                <th>Unidades</th>
              </tr>
            </thead>
            <tbody>
              {states.map((s) => (
                <tr key={s}>
                  <td>{s}</td>
                  <td>{orders.filter((o) => (o["Estado"] ?? "Sin estado") === s).length}</td>
                  <td>{units(s)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export const accountingProductionCustomScreens: Record<string, () => ReactNode> = {
  contabilidad: AccountingOverview,
  "contabilidad-reportes": AccountingReports,
  produccion: ProductionOverview,
  "produccion-reportes": ProductionReports,
};
