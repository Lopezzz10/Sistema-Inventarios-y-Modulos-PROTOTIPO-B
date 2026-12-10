import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, TrendingUp, Trophy, Download, DatabaseBackup, Package, Users, Truck, Receipt, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { DataScreenConfig, Row, Tone } from "./data-screen";
import { PageHeader } from "./page";
import { useEqsoft } from "./store";
import { money } from "./model";
import { slugify } from "./navigation";
import { purchaseTableScreens } from "./purchases-screens";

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

function useTable(key: string, config: DataScreenConfig): Row[] {
  return useLocalStorage<Row[]>(`eqsoft-screen-${key}-v2`, initialRows(config)).value;
}

const num = (v: string | undefined) => Number((v ?? "0").replace(/,/g, "")) || 0;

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
            {m.label === "Inventario Valorado" ? (
              <Link to="/reportes">{m.label}</Link>
            ) : (
              <Link to="/modulo/$slug" params={{ slug: slugify(`${parent} ${m.label}`) }}>
                {m.label}
              </Link>
            )}
          </Button>
        ))}
      </div>
    </section>
  );
}

function SimpleTable({ headers, rows, empty }: { headers: string[]; rows: ReactNode[][]; empty: string }) {
  return (
    <section className="panel">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <div className="empty-state">
          <h3>{empty}</h3>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Reportes Inteligentes: tablas editables                             */
/* ------------------------------------------------------------------ */

export const smartReportTableScreens: Record<string, DataScreenConfig> = {
  "reportes-inteligentes-ranking-de-vendedores": {
    title: "Ranking de Vendedores",
    columns: ["Vendedor", "Facturas", "Monto vendido"],
    rows: [
      ["Carla Benítez", "15", "2,910.50"],
      ["Andrea Molina", "24", "5,480.00"],
      ["Luis Vera", "17", "3,920.50"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "green", add: true }],
    addLabel: "Añadir vendedor",
  },
  "reportes-inteligentes-historico-de-precios": {
    title: "Histórico de Precios",
    columns: ["Fecha", "Producto", "Precio anterior", "Precio nuevo"],
    rows: [
      ["2026-11-15", "Laptop Lenovo ThinkPad E14", "899.00", "850.00"],
      ["2026-12-01", "Monitor Samsung 24 pulgadas", "175.00", "189.90"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Registrar cambio", tone: "blue", add: true }],
    addLabel: "Registrar cambio de precio",
    dateFilters: true,
  },
};

const smartSubModules: { label: string; tone: Tone }[] = [
  { label: "Inventario Valorado", tone: "celeste" },
  { label: "Top de clientes", tone: "green" },
  { label: "top de productos", tone: "blue" },
  { label: "Ranking de Vendedores", tone: "purple" },
  { label: "Historico de Precios", tone: "orange" },
  { label: "Producto menos vendido", tone: "red" },
  { label: "Reporte de Utilidades", tone: "dark" },
];

/* Agrega las líneas de todas las facturas reales. */
function useSales() {
  const { data } = useEqsoft();
  const lines = data.invoices.flatMap((inv) => inv.items.map((it) => ({ ...it, customer: inv.customer })));
  return { invoices: data.invoices, products: data.products, lines };
}

function SmartOverview() {
  const { invoices, lines } = useSales();
  const total = invoices.reduce((s, i) => s + i.total, 0);
  return (
    <>
      <PageHeader title="Reportes Inteligentes" subtitle="Indicadores calculados desde tus ventas" />
      <div className="kpi-grid">
        <Kpi tone="green" value={money(total)} label="Ventas facturadas" icon={<TrendingUp />} />
        <Kpi tone="blue" value={String(invoices.length)} label="Facturas" icon={<BarChart3 />} />
        <Kpi tone="purple" value={String(lines.reduce((s, l) => s + l.quantity, 0))} label="Unidades vendidas" icon={<Trophy />} />
      </div>
      <QuickLinks parent="Reportes Inteligentes" items={smartSubModules} />
    </>
  );
}

function TopClients() {
  const { invoices } = useSales();
  const map = new Map<string, { count: number; total: number }>();
  invoices.forEach((i) => {
    const cur = map.get(i.customer) ?? { count: 0, total: 0 };
    map.set(i.customer, { count: cur.count + 1, total: cur.total + i.total });
  });
  const rows = [...map.entries()].sort((a, b) => b[1].total - a[1].total);
  return (
    <>
      <PageHeader title="Top de clientes" subtitle="Clientes ordenados por monto facturado" />
      <SimpleTable
        headers={["Cliente", "Facturas", "Total"]}
        rows={rows.map(([name, v]) => [name, String(v.count), money(v.total)])}
        empty="Aún no hay ventas. Factura desde Ventas › Facturar."
      />
    </>
  );
}

function TopProducts() {
  const { lines } = useSales();
  const map = new Map<string, { qty: number; revenue: number }>();
  lines.forEach((l) => {
    const cur = map.get(l.name) ?? { qty: 0, revenue: 0 };
    map.set(l.name, { qty: cur.qty + l.quantity, revenue: cur.revenue + l.quantity * l.price });
  });
  const rows = [...map.entries()].sort((a, b) => b[1].qty - a[1].qty);
  return (
    <>
      <PageHeader title="Top de productos" subtitle="Productos más vendidos" />
      <SimpleTable
        headers={["Producto", "Unidades", "Ingreso"]}
        rows={rows.map(([name, v]) => [name, String(v.qty), money(v.revenue)])}
        empty="Aún no hay ventas de productos."
      />
    </>
  );
}

function LeastSold() {
  const { products, lines } = useSales();
  const sold = (name: string) => lines.filter((l) => l.name === name).reduce((s, l) => s + l.quantity, 0);
  const rows = products.map((p) => ({ name: p.name, qty: sold(p.name) })).sort((a, b) => a.qty - b.qty);
  return (
    <>
      <PageHeader title="Producto menos vendido" subtitle="Incluye productos sin ventas" />
      <SimpleTable
        headers={["Producto", "Unidades vendidas"]}
        rows={rows.map((r) => [r.name, String(r.qty)])}
        empty="No hay productos registrados."
      />
    </>
  );
}

function Utilities() {
  const { lines } = useSales();
  const COST_RATE = 0.6; // supuesto del prototipo: costo = 60% del ingreso
  const map = new Map<string, number>();
  lines.forEach((l) => map.set(l.name, (map.get(l.name) ?? 0) + l.quantity * l.price));
  const rows = [...map.entries()].map(([name, revenue]) => {
    const cost = revenue * COST_RATE;
    return [name, money(revenue), money(cost), money(revenue - cost)];
  });
  return (
    <>
      <PageHeader title="Reporte de Utilidades" subtitle="Costo estimado: 60% del ingreso (supuesto del prototipo)" />
      <SimpleTable
        headers={["Producto", "Ingreso", "Costo estimado", "Utilidad"]}
        rows={rows}
        empty="Aún no hay ventas para calcular utilidades."
      />
    </>
  );
}

export const smartReportCustomScreens: Record<string, () => ReactNode> = {
  "reportes-inteligentes": SmartOverview,
  "reportes-inteligentes-top-de-clientes": TopClients,
  "reportes-inteligentes-top-de-productos": TopProducts,
  "reportes-inteligentes-producto-menos-vendido": LeastSold,
  "reportes-inteligentes-reporte-de-utilidades": Utilities,
};

/* ------------------------------------------------------------------ */
/* Respaldo                                                            */
/* ------------------------------------------------------------------ */

function downloadJson(name: string, payload: unknown, label: string) {
  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Respaldo de ${label} descargado`);
  } catch {
    toast.error("No se pudo generar el respaldo.");
  }
}

const today = () => new Date().toISOString().slice(0, 10);

function BackupPanel({ title, count, unit, file, getPayload }: { title: string; count: number; unit: string; file: string; getPayload: () => unknown }) {
  return (
    <>
      <PageHeader title={title} subtitle="Descarga una copia en formato JSON" />
      <div className="kpi-grid">
        <Kpi tone="green" value={String(count)} label={unit} icon={<DatabaseBackup />} />
      </div>
      <section className="panel p-6 flex flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">
          El archivo contiene los datos actuales de este módulo. Guárdalo en un lugar seguro.
        </p>
        <Button className="tone-green border-0" onClick={() => downloadJson(`${file}-${today()}.json`, getPayload(), title)}>
          <Download /> Descargar respaldo
        </Button>
      </section>
    </>
  );
}

function BackupProducts() {
  const { data } = useEqsoft();
  return <BackupPanel title="Respaldo de Productos" count={data.products.length} unit="Productos" file="eqsoft-respaldo-productos" getPayload={() => data.products} />;
}

function BackupCustomers() {
  const { data } = useEqsoft();
  return <BackupPanel title="Respaldo de Clientes" count={data.customers.length} unit="Clientes" file="eqsoft-respaldo-clientes" getPayload={() => data.customers} />;
}

function BackupSales() {
  const { data } = useEqsoft();
  return <BackupPanel title="Respaldo de Ventas" count={data.invoices.length} unit="Facturas" file="eqsoft-respaldo-ventas" getPayload={() => data.invoices} />;
}

function BackupSuppliers() {
  const suppliers = useTable("compras-proveedores", purchaseTableScreens["compras-proveedores"]!);
  return <BackupPanel title="Respaldo de Proveedores" count={suppliers.length} unit="Proveedores" file="eqsoft-respaldo-proveedores" getPayload={() => suppliers} />;
}

function BackupPurchases() {
  const { data } = useEqsoft();
  const invoices = data.purchases; // NUEVO: compras desde el estado compartido
  const expenses = useTable("compras-gastos", purchaseTableScreens["compras-gastos"]!);
  return (
    <BackupPanel
      title="Respaldo de Compras"
      count={invoices.length + expenses.length}
      unit="Facturas y gastos"
      file="eqsoft-respaldo-compras"
      getPayload={() => ({ facturas: invoices, gastos: expenses })}
    />
  );
}

/* Solo en el navegador: localStorage no existe durante el render del servidor. */
const eqsoftKeys = () => (typeof window === "undefined" ? [] : Object.keys(localStorage).filter((k) => k.startsWith("eqsoft")));

function BackupFull() {
  const [count, setCount] = useState(0);
  useEffect(() => setCount(eqsoftKeys().length), []);
  const getPayload = () => {
    const payload: Record<string, unknown> = {};
    eqsoftKeys().forEach((k) => {
      try {
        payload[k] = JSON.parse(localStorage.getItem(k) ?? "null");
      } catch {
        payload[k] = null;
      }
    });
    return payload;
  };
  return (
    <BackupPanel
      title="Bajar respaldos completos"
      count={count}
      unit="Bloques de datos guardados"
      file="eqsoft-respaldo-completo"
      getPayload={getPayload}
    />
  );
}

const backupSubModules: { label: string; tone: Tone; icon: ReactNode }[] = [
  { label: "Bajar respaldos completos", tone: "dark", icon: <DatabaseBackup /> },
  { label: "Productos", tone: "green", icon: <Package /> },
  { label: "Clientes", tone: "blue", icon: <Users /> },
  { label: "Proveedores", tone: "purple", icon: <Truck /> },
  { label: "Ventas", tone: "orange", icon: <Receipt /> },
  { label: "Compras", tone: "celeste", icon: <ShoppingBag /> },
];

function BackupOverview() {
  return (
    <>
      <PageHeader title="Respaldo" subtitle="Descarga copias de tus datos" />
      <section className="panel">
        <div className="flex flex-wrap gap-2 p-4">
          {backupSubModules.map((m) => (
            <Button key={m.label} asChild size="sm" className={`tone-${m.tone} border-0`}>
              <Link to="/modulo/$slug" params={{ slug: slugify(`Respaldo ${m.label}`) }}>
                {m.icon}
                {m.label}
              </Link>
            </Button>
          ))}
        </div>
      </section>
    </>
  );
}

export const backupCustomScreens: Record<string, () => ReactNode> = {
  respaldo: BackupOverview,
  "respaldo-bajar-respaldos-completos": BackupFull,
  "respaldo-productos": BackupProducts,
  "respaldo-clientes": BackupCustomers,
  "respaldo-proveedores": BackupSuppliers,
  "respaldo-ventas": BackupSales,
  "respaldo-compras": BackupPurchases,
};
