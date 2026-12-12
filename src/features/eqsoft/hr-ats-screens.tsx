import { activeInvoices } from "./model"; // NUEVO
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { UsersRound, CalendarOff, Wallet, Clock, Gavel, FileText } from "lucide-react";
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
/* Recursos Humanos: tablas                                            */
/* ------------------------------------------------------------------ */

export const hrTableScreens: Record<string, DataScreenConfig> = {
  "recursos-humanos-empleados": {
    title: "Empleados",
    columns: ["Código", "Nombre", "Cargo", "Sucursal", "Ingreso", "Estado"],
    rows: [
      ["EMP-003", "Carla Benítez", "Cajera", "Matriz", "2024-06-15", "Activo"],
      ["EMP-004", "Marco Tipán", "Bodeguero", "Matriz", "2025-02-01", "Activo"],
      ["EMP-001", "Andrea Molina", "Gerente de ventas", "Matriz", "2022-03-01", "Activo"],
      ["EMP-002", "Luis Vera", "Técnico de servicio", "Matriz", "2023-07-15", "Activo"],
    ],
    actions: ["view", "edit", "delete"],
    buttons: [{ label: "+ Añadir empleado", tone: "green", add: true }],
    addLabel: "Añadir empleado",
  },
  "recursos-humanos-novedades-empleado": {
    title: "Novedades de Empleados",
    columns: ["Fecha", "Empleado", "Novedad", "Detalle", "Valor"],
    rows: [["2026-12-02", "Luis Vera", "Horas extra", "4 horas en diciembre", "60.00"]],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "blue", add: true }],
    addLabel: "Registrar novedad",
    dateFilters: true,
  },
  "recursos-humanos-anticipos": {
    title: "Anticipos",
    columns: ["Fecha", "Empleado", "Monto", "Cuotas", "Saldo"],
    rows: [["2026-11-20", "Luis Vera", "300.00", "6", "250.00"]],
    actions: ["view", "edit", "delete"],
    buttons: [{ label: "+ Nuevo anticipo", tone: "orange", add: true }],
    addLabel: "Registrar anticipo",
    dateFilters: true,
  },
  "recursos-humanos-bonos-descuentos": {
    title: "Bonos y Descuentos",
    columns: ["Fecha", "Empleado", "Tipo", "Concepto", "Monto"],
    rows: [
      ["2026-12-05", "Carla Benítez", "Descuento", "Atrasos", "10.00"],
      ["2026-12-01", "Andrea Molina", "Bono", "Meta de ventas cumplida", "120.00"],
      ["2026-12-05", "Luis Vera", "Descuento", "Llegada tardía", "10.00"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "purple", add: true }],
    addLabel: "Añadir bono o descuento",
    dateFilters: true,
  },
  "recursos-humanos-roles": {
    title: "Roles de Pago",
    columns: ["Código", "Rol", "Descripción", "Empleados"],
    rows: [
      ["RP-01", "Mensual", "Pago fin de mes", "2"],
      ["RP-02", "Quincenal", "Pago cada 15 días", "0"],
    ],
    actions: ["view", "edit", "delete"],
    buttons: [{ label: "+ Nuevo rol", tone: "blue", add: true }],
    addLabel: "Añadir rol",
  },
  "recursos-humanos-asistencias": {
    title: "Asistencias",
    columns: ["Fecha", "Empleado", "Entrada", "Salida", "Estado"],
    rows: [
      ["2026-12-09", "Carla Benítez", "08:15", "17:00", "Atraso"],
      ["2026-12-08", "Andrea Molina", "08:02", "17:05", "Puntual"],
      ["2026-12-08", "Luis Vera", "08:25", "17:00", "Atraso"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Registrar", tone: "green", add: true }],
    addLabel: "Registrar asistencia",
    dateFilters: true,
  },
  "recursos-humanos-registro": {
    title: "Registro de Marcaciones",
    columns: ["Fecha", "Empleado", "Tipo", "Hora", "Observación"],
    rows: [["2026-12-09", "Andrea Molina", "Entrada", "08:01", "Manual"]],
    actions: ["view", "delete"],
    buttons: [{ label: "+ Añadir marcación", tone: "celeste", add: true }],
    addLabel: "Añadir marcación",
    dateFilters: true,
  },
  "recursos-humanos-horarios": {
    title: "Horarios",
    columns: ["Código", "Horario", "Entrada", "Salida", "Días"],
    rows: [
      ["H-01", "Administrativo", "08:00", "17:00", "Lunes a viernes"],
      ["H-02", "Ventas", "09:00", "18:00", "Lunes a sábado"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir horario", tone: "dark", add: true }],
    addLabel: "Añadir horario",
  },
  "recursos-humanos-permisos-de-ausencia": {
    title: "Permisos de Ausencia",
    columns: ["Desde", "Hasta", "Empleado", "Tipo", "Motivo", "Estado"],
    rows: [["2026-12-15", "2026-12-16", "Luis Vera", "Calamidad doméstica", "Trámite familiar", "Pendiente"]],
    actions: ["view", "approve", "reject", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nuevo permiso", tone: "orange", add: true }],
    addLabel: "Registrar permiso",
    dateFilters: true,
  },
  "recursos-humanos-tipos-de-permisos": {
    title: "Tipos de Permisos",
    columns: ["Código", "Tipo", "Remunerado", "Días máximos"],
    rows: [
      ["TP-01", "Calamidad doméstica", "Sí", "3"],
      ["TP-02", "Cita médica", "Sí", "1"],
      ["TP-03", "Asunto personal", "No", "2"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir tipo", tone: "green", add: true }],
    addLabel: "Añadir tipo de permiso",
  },
};

const hrSubModules: { label: string; tone: Tone }[] = [
  { label: "Empleados", tone: "green" },
  { label: "Novedades empleado", tone: "blue" },
  { label: "Anticipos", tone: "orange" },
  { label: "Bonos/Descuentos", tone: "purple" },
  { label: "Roles", tone: "blue" },
  { label: "Reporte Bonos", tone: "dark" },
  { label: "Asistencias", tone: "green" },
  { label: "Registro", tone: "celeste" },
  { label: "Horarios", tone: "dark" },
  { label: "Permisos de Ausencia", tone: "orange" },
  { label: "Tipos de Permisos", tone: "green" },
  { label: "Reporte asistencia", tone: "gray" },
];

function HrOverview() {
  const employees = useTable("recursos-humanos-empleados", hrTableScreens["recursos-humanos-empleados"]!);
  const leaves = useTable("recursos-humanos-permisos-de-ausencia", hrTableScreens["recursos-humanos-permisos-de-ausencia"]!);
  const advances = useTable("recursos-humanos-anticipos", hrTableScreens["recursos-humanos-anticipos"]!);
  const pendingLeaves = leaves.filter((l) => l["Estado"] === "Pendiente").length;
  const balance = advances.reduce((s, a) => s + num(a["Saldo"]), 0);

  return (
    <>
      <PageHeader title="Recursos Humanos" subtitle="Empleados, asistencia, permisos y pagos" />
      <div className="kpi-grid">
        <Kpi tone="green" value={String(employees.length)} label="Empleados" icon={<UsersRound />} />
        <Kpi tone="orange" value={String(pendingLeaves)} label="Permisos pendientes" icon={<CalendarOff />} />
        <Kpi tone="blue" value={fmt(balance)} label="Saldo de anticipos" icon={<Wallet />} />
      </div>
      <QuickLinks parent="Recursos Humanos" items={hrSubModules} />
    </>
  );
}

function BonusReport() {
  const bonuses = useTable("recursos-humanos-bonos-descuentos", hrTableScreens["recursos-humanos-bonos-descuentos"]!);
  const people = [...new Set(bonuses.map((b) => b["Empleado"] ?? ""))];
  const sum = (who: string, tipo: string) =>
    bonuses.filter((b) => b["Empleado"] === who && b["Tipo"] === tipo).reduce((s, b) => s + num(b["Monto"]), 0);

  return (
    <>
      <PageHeader title="Reporte de Bonos" subtitle="Bonos y descuentos por empleado" />
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Bonos</th>
                <th>Descuentos</th>
                <th>Neto</th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p}>
                  <td>{p || "—"}</td>
                  <td>{fmt(sum(p, "Bono"))}</td>
                  <td>{fmt(sum(p, "Descuento"))}</td>
                  <td>{fmt(sum(p, "Bono") - sum(p, "Descuento"))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function AttendanceReport() {
  const records = useTable("recursos-humanos-asistencias", hrTableScreens["recursos-humanos-asistencias"]!);
  const states = [...new Set(records.map((r) => r["Estado"] ?? "Sin estado"))];

  return (
    <>
      <PageHeader title="Reporte de Asistencia" subtitle="Registros de asistencia por estado" />
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Estado</th>
                <th>Registros</th>
              </tr>
            </thead>
            <tbody>
              {states.map((s) => (
                <tr key={s}>
                  <td>{s}</td>
                  <td>{records.filter((r) => (r["Estado"] ?? "Sin estado") === s).length}</td>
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
/* Reporte ATS (simulado: no se envía al SRI)                          */
/* ------------------------------------------------------------------ */

function AtsReport() {
  const { data } = useEqsoft();
  const purchases = useTable("compras-facturas", purchaseTableScreens["compras-facturas"]!);

  const salesBase = activeInvoices(data).reduce((s, i) => s + i.subtotal, 0);
  const salesIva = activeInvoices(data).reduce((s, i) => s + i.tax, 0);
  const purchBase = purchases.reduce((s, p) => s + num(p["Subtotal"]), 0);
  const purchIva = purchases.reduce((s, p) => s + num(p["IVA"]), 0);

  const toast_ = () => toast.info("Envío al SRI: no disponible en el prototipo.");

  return (
    <>
      <PageHeader
        title="Reporte ATS"
        subtitle="Anexo transaccional · resumen simulado"
        actions={
          <Button variant="outline" onClick={toast_}>
            <FileText /> Generar anexo
          </Button>
        }
      />
      <div className="kpi-grid">
        <Kpi tone="green" value={fmt(salesBase)} label="Base de ventas" icon={<Gavel />} />
        <Kpi tone="blue" value={fmt(salesIva)} label="IVA ventas" icon={<Gavel />} />
        <Kpi tone="orange" value={fmt(purchBase)} label="Base de compras" icon={<Clock />} />
        <Kpi tone="celeste" value={fmt(purchIva)} label="IVA compras" icon={<Clock />} />
      </div>
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Comprobantes</th>
                <th>Base imponible</th>
                <th>IVA</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Ventas con IVA 15%</td>
                <td>{activeInvoices(data).length}</td>
                <td>{fmt(salesBase)}</td>
                <td>{fmt(salesIva)}</td>
              </tr>
              <tr>
                <td>Compras</td>
                <td>{purchases.length}</td>
                <td>{fmt(purchBase)}</td>
                <td>{fmt(purchIva)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <p className="text-center text-[10px] text-muted-foreground mt-3">
        Resumen simulado · Sin envío al SRI · Período no filtrado en el prototipo
      </p>
    </>
  );
}

export const hrCustomScreens: Record<string, () => ReactNode> = {
  "recursos-humanos": HrOverview,
  "recursos-humanos-reporte-bonos": BonusReport,
  "recursos-humanos-reporte-asistencia": AttendanceReport,
  "reporte-ats": AtsReport,
};
