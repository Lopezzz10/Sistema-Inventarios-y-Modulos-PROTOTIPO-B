import { activeInvoices } from "./model"; // NUEVO
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Wallet, LineChart, Wrench, Users, Printer, Settings2, Mail, Package, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { DataScreenConfig, Row, Tone } from "./data-screen";
import { PageHeader } from "./page";
import { useEqsoft } from "./store";
import { money } from "./model";
import { slugify } from "./navigation";
import { useAuth } from "./auth"; // NUEVO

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
/* Herramientas                                                        */
/* ------------------------------------------------------------------ */

export const toolsTableScreens: Record<string, DataScreenConfig> = {
  "herramientas-mis-pagos": {
    title: "Mis Pagos",
    subtitle: "Pagos de tu suscripción a EQSOFT",
    columns: ["Fecha", "Concepto", "Método", "Monto", "Estado"],
    rows: [
      ["2026-12-01", "Suscripción mensual diciembre", "Tarjeta Visa", "35.00", "Pagado"],
      ["2026-11-01", "Suscripción mensual noviembre", "Tarjeta Visa", "35.00", "Pagado"],
    ],
    actions: ["view"],
    dateFilters: true,
  },
  "herramientas-tutoriales": {
    title: "Tutoriales",
    subtitle: "Guías rápidas para usar EQSOFT",
    columns: ["Tema", "Duración", "Nivel"],
    rows: [
      ["Primera factura", "5 min", "Básico"],
      ["Control de inventario", "8 min", "Básico"],
      ["Cierre de caja", "6 min", "Intermedio"],
      ["Reporte ATS", "10 min", "Avanzado"],
    ],
    actions: ["view"],
  },
};

const toolsSubModules: { label: string; tone: Tone }[] = [
  { label: "Mis pagos", tone: "green" },
  { label: "Análisis", tone: "blue" },
  { label: "Utilitarios", tone: "orange" },
  { label: "Tutoriales", tone: "purple" },
];

function ToolsOverview() {
  const payments = useTable("herramientas-mis-pagos", toolsTableScreens["herramientas-mis-pagos"]!);
  const paid = payments.filter((p) => p["Estado"] === "Pagado").reduce((s, p) => s + (Number(p["Monto"]) || 0), 0);
  return (
    <>
      <PageHeader title="Herramientas" subtitle="Análisis, utilitarios y tutoriales" />
      <div className="kpi-grid">
        <Kpi tone="green" value={money(paid)} label="Pagado en suscripción" icon={<Wallet />} />
      </div>
      <QuickLinks parent="Herramientas" items={toolsSubModules} />
    </>
  );
}

function Analysis() {
  const { data } = useEqsoft();
  const avg = activeInvoices(data).length ? activeInvoices(data).reduce((s, i) => s + i.total, 0) / activeInvoices(data).length : 0;
  const noStock = data.products.filter((p) => p.stock === 0).length;
  return (
    <>
      <PageHeader title="Análisis" subtitle="Indicadores generales del negocio" />
      <div className="kpi-grid">
        <Kpi tone="blue" value={String(data.customers.length)} label="Clientes" icon={<Users />} />
        <Kpi tone="green" value={String(data.products.length)} label="Productos" icon={<Package />} />
        <Kpi tone="celeste" value={money(avg)} label="Ticket promedio" icon={<LineChart />} />
        <Kpi tone="red" value={String(noStock)} label="Productos sin stock" icon={<ShieldCheck />} />
      </div>
    </>
  );
}

function Utilities() {
  const restore = () => {
    if (!window.confirm("¿Restaurar los datos de demostración? Se borrarán los cambios guardados en este navegador.")) return;
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("eqsoft"))
        .forEach((k) => localStorage.removeItem(k));
      toast.success("Datos de demostración restaurados");
      setTimeout(() => window.location.reload(), 600);
    } catch {
      toast.error("No se pudieron restaurar los datos.");
    }
  };
  return (
    <>
      <PageHeader title="Utilitarios" subtitle="Herramientas de mantenimiento del prototipo" />
      <section className="panel p-6 flex flex-col items-start gap-3">
        <h2 className="font-semibold flex items-center gap-2">
          <Wrench size={18} /> Restaurar datos de demostración
        </h2>
        <p className="text-sm text-muted-foreground">
          Vuelve a los datos iniciales. Se borran las facturas, productos, tablas y cambios guardados en este navegador.
        </p>
        <Button className="tone-red border-0" onClick={restore}>
          Restaurar datos
        </Button>
      </section>
    </>
  );
}

export const toolsCustomScreens: Record<string, () => ReactNode> = {
  herramientas: ToolsOverview,
  "herramientas-analisis": Analysis,
  "herramientas-utilitarios": Utilities,
};

/* ------------------------------------------------------------------ */
/* Configuración                                                       */
/* ------------------------------------------------------------------ */

export const configTableScreens: Record<string, DataScreenConfig> = {
  "configuracion-usuarios": {
    title: "Usuarios",
    columns: ["Usuario", "Nombre", "Rol", "Sucursal", "Estado"],
    rows: [
      ["admin", "Andrea Molina", "Administrador", "Matriz", "Activo"],
      ["caja1", "Luis Vera", "Cajero", "Matriz", "Activo"],
    ],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Añadir usuario", tone: "green", add: true }],
    addLabel: "Añadir usuario",
  },
  "configuracion-vendedores": {
    title: "Vendedores",
    columns: ["Código", "Nombre", "Comisión", "Sucursal"],
    rows: [
      ["V-01", "Andrea Molina", "3%", "Matriz"],
      ["V-02", "Luis Vera", "2.5%", "Matriz"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir vendedor", tone: "blue", add: true }],
    addLabel: "Añadir vendedor",
  },
  "configuracion-impresoras": {
    title: "Impresoras",
    columns: ["Nombre", "Tipo", "Puerto", "Predeterminada"],
    rows: [
      ["Caja principal", "Térmica 80mm", "USB001", "Sí"],
      ["Oficina", "Láser A4", "IP 192.168.1.20", "No"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir impresora", tone: "dark", add: true }],
    addLabel: "Añadir impresora",
  },
  "configuracion-parametros": {
    title: "Parámetros",
    columns: ["Parámetro", "Valor"],
    rows: [
      ["IVA general", "15%"],
      ["Ambiente SRI", "Pruebas"],
      ["Decimales en precios", "2"],
      ["Moneda", "USD"],
    ],
    actions: ["edit"],
    buttons: [{ label: "+ Añadir parámetro", tone: "orange", add: true }],
    addLabel: "Añadir parámetro",
  },
  "configuracion-correo": {
    title: "Correo de Envío",
    columns: ["Parámetro", "Valor"],
    rows: [
      ["Servidor SMTP", "smtp.comercialdemo.ec"],
      ["Puerto", "587"],
      ["Remitente", "facturacion@comercialdemo.ec"],
    ],
    actions: ["edit"],
    buttons: [{ label: "+ Añadir", tone: "blue", add: true }],
    addLabel: "Añadir parámetro de correo",
  },
  "configuracion-adicionales-servicio": {
    title: "Adicionales de Servicio",
    columns: ["Código", "Descripción", "Valor"],
    rows: [
      ["AS-01", "Visita a domicilio", "10.00"],
      ["AS-02", "Repuesto de urgencia", "5.00"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "purple", add: true }],
    addLabel: "Añadir adicional de servicio",
  },
  "configuracion-detalles-de-servicio": {
    title: "Detalles de Servicio",
    columns: ["Código", "Servicio", "Detalle", "Tiempo estimado"],
    rows: [
      ["DS-01", "Mantenimiento preventivo", "Limpieza y revisión general", "1 h"],
      ["DS-02", "Reparación de laptop", "Diagnóstico y cambio de piezas", "3 h"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "green", add: true }],
    addLabel: "Añadir detalle de servicio",
  },
};

const configSubModules: { label: string; tone: Tone }[] = [
  { label: "Usuarios", tone: "green" },
  { label: "Vendedores", tone: "blue" },
  { label: "Impresoras", tone: "dark" },
  { label: "Parámetros", tone: "orange" },
  { label: "Correo", tone: "celeste" },
  { label: "Adicionales Servicio", tone: "purple" },
  { label: "Detalles de Servicio", tone: "green" },
];

function ConfigOverview() {
  const { users } = useAuth(); // NUEVO: usuarios reales del sistema de acceso
  const sellers = users.filter((u) => u.role === "vendedor" || u.role === "administrador"); // NUEVO: desde usuarios
  const params = useTable("configuracion-parametros", configTableScreens["configuracion-parametros"]!);
  const mail = useTable("configuracion-correo", configTableScreens["configuracion-correo"]!);
  return (
    <>
      <PageHeader title="Configuración" subtitle="Usuarios, vendedores, impresoras y parámetros" />
      <div className="kpi-grid">
        <Kpi tone="green" value={String(users.length)} label="Usuarios" icon={<Users />} />
        <Kpi tone="blue" value={String(sellers.length)} label="Vendedores" icon={<Settings2 />} />
        <Kpi tone="orange" value={String(params.length)} label="Parámetros" icon={<Printer />} />
        <Kpi tone="celeste" value={String(mail.length)} label="Datos de correo" icon={<Mail />} />
      </div>
      <QuickLinks parent="Configuración" items={configSubModules} />
    </>
  );
}

export const configCustomScreens: Record<string, () => ReactNode> = {
  configuracion: ConfigOverview,
};
