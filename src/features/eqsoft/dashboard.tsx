import { activeInvoices } from "./model"; // NUEVO
import { Link } from "@tanstack/react-router";
import {
  Package,
  ShoppingCart,
  FileCheck2,
  ChartNoAxesCombined,
  ArrowRight,
  CalendarDays,
  Plus,
  Users,
  TrendingUp,
  ChevronRight,
  Download,
  ArrowUpRight,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useEqsoft } from "./store";
import { money } from "./model";
import { PageHeader } from "./page";
const demoWeek = [
  { day: "Lun", ventas: 680 },
  { day: "Mar", ventas: 950 },
  { day: "Mié", ventas: 760 },
  { day: "Jue", ventas: 1260 },
  { day: "Vie", ventas: 1080 },
  { day: "Sáb", ventas: 1520 },
  { day: "Dom", ventas: 840 },
];
export function SalesChart({ real = false }: { real?: boolean }) {
  const { data } = useEqsoft();
  const [period, setPeriod] = useState("week");
  const records = real
    ? demoWeek.map((d, i) => ({
        ...d,
        ventas: activeInvoices(data)
          .filter((inv) => (new Date(inv.date).getDay() + 6) % 7 === i)
          .reduce((sum, inv) => sum + inv.total, 0),
      }))
    : period === "week"
      ? demoWeek
      : demoWeek.map((d) => ({ ...d, ventas: d.ventas * 3 }));
  const total = records.reduce((sum, d) => sum + d.ventas, 0);
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Resumen de ventas</h2>
          <p>{real ? "Facturas simuladas registradas" : "El pulso de tu negocio, día a día"}</p>
        </div>
        <select
          aria-label="Periodo de ventas"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="border rounded-md px-2 py-1.5 text-[10px] bg-card text-muted-foreground"
        >
          <option value="week">Esta semana</option>
          <option value="month">Este mes</option>
        </select>
      </div>
      <div className="chart-stats">
        <strong>{money(total)}</strong>
        {!real && (
          <>
            <span className="trend">
              <TrendingUp size={11} />
              12.8%
            </span>
            <span className="text-[9px] text-muted-foreground">vs. período anterior</span>
          </>
        )}
      </div>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={records} barSize={26} margin={{ top: 18, right: 5, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} strokeDasharray="4 4" />
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
              dy={9}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
              tickFormatter={(v) => `$${v}`}
              width={53}
            />
            <Tooltip
              cursor={{ fill: "var(--accent)" }}
              formatter={(value: number) => [money(value), "Ventas"]}
              contentStyle={{
                background: "var(--card)",
                borderColor: "var(--border)",
                borderRadius: 6,
                fontSize: 12,
              }}
            />
            <Bar dataKey="ventas" fill="var(--primary)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-footer">
        <span className="chart-dot" />
        {real ? "Ventas simuladas" : "Ventas · Datos de demostración"}
      </div>
    </section>
  );
}
export function Dashboard() {
  const { data } = useEqsoft();
  const sales = activeInvoices(data).reduce((sum, i) => sum + i.total, 0);
  const stats = [
    {
      title: "Productos",
      value: String(data.products.length).padStart(2, "0"),
      subtitle: "Productos en tu inventario",
      type: "product",
      icon: Package,
      to: "/productos",
    },
    {
      title: "Ventas",
      value: money(sales),
      subtitle: "Total de ventas registradas",
      type: "sales",
      icon: ShoppingCart,
      to: "/ventas",
    },
    {
      title: "Facturas electrónicas",
      value: String(activeInvoices(data).length).padStart(2, "0"),
      subtitle: "Comprobantes simulados",
      type: "electronic",
      icon: FileCheck2,
      to: "/documentos",
    },
    {
      title: "Reportes",
      value: "03",
      subtitle: "Todo tu negocio en números",
      type: "reports",
      icon: ChartNoAxesCombined,
      to: "/reportes",
    },
  ] as const;
  const quick = [
    {
      title: "Nueva factura",
      description: "Registra una venta en segundos",
      icon: Plus,
      type: "sales",
      to: "/ventas",
    },
    {
      title: "Agregar producto",
      description: "Mantén tu inventario al día",
      icon: Package,
      type: "product",
      to: "/productos",
    },
    {
      title: "Registrar cliente",
      description: "Haz crecer tu cartera de clientes",
      icon: Users,
      type: "",
      to: "/clientes",
    },
    {
      title: "Consultar reportes",
      description: "Toma decisiones con información",
      icon: ChartNoAxesCombined,
      type: "reports",
      to: "/reportes",
    },
  ] as const;
  return (
    <>
      <PageHeader
        title="Inicio"
        subtitle="¡Bienvenido de nuevo! Así va tu negocio hoy."
        actions={
          <>
            <div className="date-chip">
              <CalendarDays size={13} />
              {new Intl.DateTimeFormat("es-EC", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              }).format(new Date())}
            </div>
            <Button size="sm" asChild>
              <Link to="/ventas">
                <Plus />
                Nueva factura
              </Link>
            </Button>
          </>
        }
      />
      <div className="summary-grid">
        {stats.map((s) => (
          <section className={`summary-card ${s.type}`} key={s.title}>
            <div className="summary-body">
              <s.icon className="summary-icon" />
              <h2>{s.title}</h2>
              <div className="stat-number">{s.value}</div>
              <p>{s.subtitle}</p>
            </div>
            <Link className="summary-link" to={s.to}>
              Ver más
              <ArrowRight size={13} />
            </Link>
          </section>
        ))}
      </div>
      <div className="dashboard-grid">
        <SalesChart />
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Accesos rápidos</h2>
              <p>Lo que necesitas, a un clic</p>
            </div>
            <ArrowUpRight size={16} className="text-muted-foreground" />
          </div>
          <div className="quick-list">
            {quick.map((q) => (
              <Link className="quick-item" to={q.to} key={q.title}>
                <span className={`quick-icon ${q.type}`}>
                  <q.icon size={18} />
                </span>
                <div>
                  <h3>{q.title}</h3>
                  <p>{q.description}</p>
                </div>
                <ChevronRight className="quick-arrow" />
              </Link>
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="panel-heading pb-4">
          <div>
            <h2>Productos en inventario</h2>
            <p>Un vistazo a tus existencias actuales</p>
          </div>
          <Button asChild variant="link" size="sm">
            <Link to="/productos">
              Ver todos
              <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Precio</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.products.slice(0, 5).map((p) => (
                <tr key={p.id}>
                  <td className="text-muted-foreground">{p.code}</td>
                  <td className="font-medium">{p.name}</td>
                  <td className="text-muted-foreground">{p.category}</td>
                  <td>
                    {p.stock} <span className="text-muted-foreground">uds.</span>
                  </td>
                  <td className="font-semibold">{money(p.price)}</td>
                  <td>
                    <span className={`status ${p.stock <= (p.minStock ?? 5) ? "warning" : ""}`}>
                      <span className="status-dot" />
                      {p.stock === 0 ? "Agotado" : p.stock <= (p.minStock ?? 5) ? "Stock bajo" : "Disponible"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-foot">
          <span>
            Mostrando {Math.min(5, data.products.length)} de {data.products.length} productos
          </span>
          <span className="flex gap-1.5 items-center">
            <ShieldIcon />
            Datos guardados en tu navegador
          </span>
        </div>
      </section>
    </>
  );
}
function ShieldIcon() {
  return <Download size={11} />;
}
