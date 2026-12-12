import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2, DollarSign, Clock, AlertTriangle, RefreshCw, Search, Menu, Plus, Check,
  MessageCircle, BarChart3, Pencil, MessagesSquare, LayoutGrid, Settings, List, Bell,
  SlidersHorizontal, X, Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import firmaImg from "@/assets/firma-electronica.jpg";
import { DataScreen, ToneButton, later, type DataScreenConfig } from "./data-screen";
import { PageHeader } from "./page";
import { useEqsoft } from "./store";
import { firmaPrices } from "./firma";
import { dateRangeError, filterInvoicesByDate, invoiceTotals, monthRange, money } from "./model"; // NUEVO
import { openReportPdf, salesReport } from "./report-exports"; // NUEVO: PDF de facturas
import { salesCustomScreens, salesTableScreens } from "./sales-screens";
import { purchaseCustomScreens, purchaseTableScreens } from "./purchases-screens";
import { servicesCustomScreens, technicalServiceScreens, treasuryTableScreens } from "./services-screens";
import { auditCustomScreens, digitalMenuCustomScreens, digitalMenuTableScreens } from "./digital-audit-screens";
import { warehouseCustomScreens, warehouseTableScreens } from "./warehouse-screens";
import { accountingProductionCustomScreens, accountingTableScreens, productionTableScreens } from "./accounting-production-screens";
import { hrCustomScreens, hrTableScreens } from "./hr-ats-screens";
import { backupCustomScreens, smartReportCustomScreens, smartReportTableScreens } from "./reports-backup-screens";
import { configCustomScreens, configTableScreens, toolsCustomScreens, toolsTableScreens } from "./tools-config-screens";
import { extrasCustomScreens, extrasTableScreens, remoteSupportScreens } from "./extras-remote-screens";

const sel = (opts: string[], label: string) => (
  <label>
    {label}
    <select className="native-select">{opts.map((o) => <option key={o}>{o}</option>)}</select>
  </label>
);
const reload = (
  <ToneButton tone="green" title="Recargar" onClick={() => toast.success("Listado actualizado")}>
    <RefreshCw />
  </ToneButton>
);

const banks = ["Amazonas 000000000", "Austro", "Capital", "Citybank", "COFIEC", "Comercial de Manabi", "Del Bank", "Finca", "General Rumiñahui", "Guayaquil"];
const cards = ["American Express", "Bankard Bolivariano", "Diners Club", "Discover", "Interdin", "Mastercard", "PacifiCard", "visa"];

export const tableScreens: Record<string, DataScreenConfig> = {
  ...salesTableScreens,
  ...purchaseTableScreens,
  ...technicalServiceScreens,
  ...treasuryTableScreens,
  ...digitalMenuTableScreens,
  ...warehouseTableScreens,
  ...accountingTableScreens,
  ...productionTableScreens,
  ...hrTableScreens,
  ...smartReportTableScreens,
  ...toolsTableScreens,
  ...configTableScreens,
  ...extrasTableScreens,
  ...remoteSupportScreens,
  "administracion-empresa": {
    title: "Listado de las Empresas",
    columns: ["Estado", "Nombre", "R.U.C.", "Razón"],
    rows: [["Activo", "COMERCIAL DEMO", "1790012345001", "Comercial Demo S.A."]],
    actions: ["edit", "delete", "view"],
  },
  "administracion-sucursal": {
    title: "Listado de las Sucursales",
    columns: ["Nombre", "Dirección", "Teléfono", "Correo Electrónico", "Encargado"],
    rows: [["Matriz", "Av. Amazonas N24-03, Quito", "02 255 0000", "matriz@comercialdemo.ec", "Andrea Molina"]],
    actions: ["edit", "delete"],
    buttons: [{ label: "Añadir Sucursal", tone: "green", add: true }],
    addLabel: "Añadir Sucursal",
  },
  "administracion-puntos-de-emision": {
    title: "Datos de Puntos de Emisión",
    columns: ["Sucursal", "Establecimiento", "Punto Emisión", "Consec.Factura", "Consec.Nota", "Consec.Retención", "Consec.Pago"],
    rows: [["Matriz", "001", "001", "000000125", "000000004", "000000010", "000000032"]],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "green", add: true }],
  },
  "administracion-bancos": {
    title: "Datos del Banco",
    columns: ["Id", "Tipo", "Nombre"],
    rows: Array.from({ length: 64 }, (_, i) => [String(i + 1), i % 3 === 2 ? "Cooperativa" : "Banco", banks[i] ?? `Entidad financiera ${i + 1}`]),
    actions: ["edit", "delete"],
    actionPosition: "end",
    buttons: [{ label: "+ Añadir", tone: "red", add: true }],
  },
  "administracion-tarjetas": {
    title: "Datos de la Tarjeta",
    columns: ["Nombre", "Comisión Débito", "Comisión Crédito"],
    rows: cards.map((n) => [n, "2.00%", "4.50%"]),
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "orange", add: true }],
  },
  "clientes-suscripcion-mensualidad": {
    title: "Suscripciones",
    columns: ["Cliente", "Descripción", "Servicios asociados", "Monto recurrente", "Frecuencia", "Próximo cobro", "Estado"],
    rows: [],
    actions: ["edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [
      { label: "+ Nueva suscripción", tone: "blue", add: true },
      { label: "Crear suscripción", tone: "green", add: true },
      { label: "Importar Excel", tone: "green" },
      { label: "Descargar plantilla", tone: "dark" },
    ],
    addLabel: "Crear suscripción",
    empty: "No hay suscripciones registradas",
  },
  "clientes-control-cobros": {
    title: "Cobros pendientes de revisión",
    crumbs: ["Inicio", "Cobros"],
    columns: ["Cliente", "Periodo", "Monto", "Comprobante", "Estado", "Intentos", "Recibido"],
    rows: [],
    actions: ["approve", "reject"],
    actionPosition: "end",
    actionLabel: "Acciones",
    empty: "No hay comprobantes pendientes de revisión",
  },
  "clientes-seguimiento-sri": {
    title: "Seguimiento de facturas SRI",
    crumbs: ["Inicio", "Cobros", "Seguimiento SRI"],
    columns: ["Cliente", "Periodo", "Monto Venta", "# Creada", "Estado SRI", "Intentos", "Último mensaje"],
    rows: [],
    actions: ["view"],
    actionPosition: "end",
    actionLabel: "Acciones",
    empty: "No hay facturas pendientes de seguimiento SRI",
  },
  "documentos-sri-notas-de-credito": {
    title: "Listado de Notas de Crédito",
    columns: ["Fecha", "Nro.Nota", "Cliente", "Subtotal", "Descuento", "Monto IVA", "Total"],
    rows: [],
    actions: ["view", "delete"],
    actionPosition: "end",
    dateFilters: true,
    extraFilters: <>{reload}<span className="text-sm font-semibold self-center">Monto: 0,00</span></>,
    buttons: [{ label: "Reporte", tone: "blue" }, { label: "+ Añadir", tone: "blue", add: true }],
  },
  "documentos-sri-guias-de-remision": {
    title: "Listado de Guías de Remisión",
    columns: ["Fecha", "Nro.Guía", "Transportista", "Punto Partida", "Inicio", "Fin", "Comprobante Venta", "Destinatario"],
    rows: [],
    actions: ["view", "delete"],
    dateFilters: true,
    extraFilters: <>{sel(["Todas las sucursales", "Matriz"], "Sucursal")}{reload}</>,
    buttons: [{ label: "Reporte", tone: "blue" }, { label: "+ Añadir", tone: "blue", add: true }],
  },
  "documentos-sri-notificaciones-sri": {
    title: "Notificaciones SRI",
    columns: ["Fecha", "Documento", "# Documento", "Respuesta SRI"],
    rows: [],
    dateFilters: true,
    buttons: [{ label: "Generar Reporte", tone: "celeste" }],
  },
};

function Kpi({ tone, value, label, icon, children }: { tone: string; value: string; label: string; icon: ReactNode; children?: ReactNode }) {
  return (
    <div className={`kpi-card tone-${tone}`}>
      <div>
        <strong>{value}</strong>
        <p>{label}</p>
        {children}
      </div>
      {icon}
    </div>
  );
}

function ClientReports() {
  return (
    <>
      <PageHeader title="Reportes de cobros" subtitle="Indicadores de recaudación de clientes" />
      <div className="kpi-grid">
        <Kpi tone="green" value="0" label="Pagados hoy" icon={<CheckCircle2 />} />
        <Kpi tone="celeste" value="$0.00" label="Recaudado hoy" icon={<DollarSign />} />
        <Kpi tone="orange" value="0" label="Pendientes de pago/revisión" icon={<Clock />} />
        <Kpi tone="red" value="0" label="Atrasados / requieren atención" icon={<AlertTriangle />}>
          <Button size="sm" variant="outline" className="mt-3 text-ink" onClick={() => later("Detalle de atrasados")}>
            <AlertTriangle /> Ver detalle
          </Button>
        </Kpi>
      </div>
      <div className="flex flex-wrap gap-2">
        <ToneButton tone="red" onClick={() => later("Cobros atrasados")}>Cobros atrasados</ToneButton>
        <ToneButton tone="orange" onClick={() => later("Historial por cliente")}>Historial por cliente</ToneButton>
        <ToneButton tone="green" onClick={() => later("Recaudación por período")}>Recaudación por período</ToneButton>
      </div>
    </>
  );
}

function WhatsappConfig() {
  return (
    <>
      <PageHeader title="Configuración del Bot de WhatsApp" subtitle="Conecta tu bot para enviar cobros y recordatorios" />
      <div className="alert-box tone-orange"><AlertTriangle size={18} /> No se pudo comunicar con el bot: Could not resolve host: IP_O_DOMINIO_DEL_BOT</div>
      <div className="alert-box tone-red"><X size={18} /> No se pudo cargar la configuración desde el bot...</div>
      <form
        className="panel p-5 max-w-xl"
        onSubmit={(e) => {
          e.preventDefault();
          toast.info("Datos guardados en este navegador. La conexión real con el bot no está habilitada en esta versión.");
        }}
      >
        <div className="form-grid">
          <label className="wide">URL del Bot<Input required type="url" placeholder="https://bot.midominio.com" /></label>
          <label className="wide">API Key<Input required type="password" /></label>
        </div>
        <div className="form-actions"><Button type="submit" className="tone-green">Guardar y Conectar</Button></div>
      </form>
    </>
  );
}

const chats = [
  { name: "Ferretería El Clavo", phone: "+593 99 123 4567", msgs: [["in", "Buenos días, ¿me envían mi factura?"], ["out", "¡Claro! Se la enviamos en unos minutos."]] },
  { name: "María Fernanda López", phone: "+593 98 765 4321", msgs: [["in", "Ya realicé el pago de diciembre."], ["out", "Gracias, lo revisaremos hoy."]] },
];
function Chats() {
  const [active, setActive] = useState(0);
  const chat = chats[active] ?? chats[0]!;
  return (
    <>
      <PageHeader title="Conversaciones de WhatsApp" subtitle="Vista simulada de chats con clientes" />
      <section className="panel overflow-hidden mb-5">
        <div className="chat-split">
          <div className="border-r">
            {chats.map((c, i) => (
              <button key={c.name} onClick={() => setActive(i)} className={`w-full text-left p-3 border-b text-sm ${i === active ? "bg-accent" : ""}`}>
                <b>{c.name}</b><br /><span className="text-xs text-muted-foreground">{c.phone}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col">
            <div className="p-3 border-b font-semibold text-sm">{chat.name}</div>
            <div className="flex-1 p-4 bg-background">
              {chat.msgs.map(([dir, text], i) => (
                <div key={i} className={`bubble ${dir === "out" ? "ml-auto tone-green" : "bg-card"}`}>{text}</div>
              ))}
            </div>
            <form className="p-3 border-t flex gap-2" onSubmit={(e) => { e.preventDefault(); later("Envío de mensajes"); }}>
              <Input placeholder="Escribe un mensaje…" aria-label="Mensaje" />
              <Button type="submit" className="tone-green" aria-label="Enviar"><Send /></Button>
            </form>
          </div>
        </div>
      </section>
      <section className="panel table-wrap">
        <table className="data-table">
          <thead><tr><th>Cliente</th><th>WhatsApp</th><th>Mensajes</th><th>Última actividad</th><th>Acciones</th></tr></thead>
          <tbody>
            {chats.map((c, i) => (
              <tr key={c.name}><td>{c.name}</td><td>{c.phone}</td><td>{c.msgs.length}</td><td>Hoy</td>
                <td><Button size="sm" className="tone-blue" onClick={() => setActive(i)}>Abrir</Button></td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

const stages = ["Prospecto", "Contactado", "Propuesta", "Negociación", "Ganado"];
function Crm() {
  const [deals, setDeals] = useState([
    { id: 1, name: "Licencias EQSOFT x5", client: "Ferretería El Clavo", value: 450, stage: 0 },
    { id: 2, name: "Implementación inventario", client: "Distribuidora Andina", value: 1200, stage: 2 },
    { id: 3, name: "Firma electrónica 2 años", client: "María Fernanda López", value: 26.5, stage: 3 },
  ]);
  const [q, setQ] = useState("");
  const rail = [Menu, Plus, Check, MessageCircle, BarChart3, Pencil, MessagesSquare, LayoutGrid, Settings];
  return (
    <>
      <PageHeader title="Tablero de Oportunidades" subtitle="Embudo de ventas" />
      <div className="panel p-3 mb-4 flex flex-wrap items-center gap-2">
        <div className="search-field mx-auto"><Search /><Input placeholder="Buscar oportunidad o cliente..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Button variant="outline" onClick={() => later("Filtros")}><SlidersHorizontal /> Filtros</Button>
        <Button variant="ghost" size="icon" aria-label="Vista lista"><List /></Button>
        <Button variant="ghost" size="icon" aria-label="Vista cuadrícula"><LayoutGrid /></Button>
        <Button variant="ghost" size="icon" aria-label="Notificaciones"><Bell /></Button>
        <div className="user-avatar">AD</div>
      </div>
      <div className="flex gap-3">
        <div className="panel p-1 flex flex-col gap-1 self-start">
          {rail.map((Icon, i) => (
            <Button key={i} variant="ghost" size="icon" aria-label="Acción rápida" onClick={() => i === 1 ? setDeals((d) => [...d, { id: Date.now(), name: "Nueva oportunidad", client: "Cliente por definir", value: 0, stage: 0 }]) : later("Acción rápida")}><Icon /></Button>
          ))}
        </div>
        <div className="kanban flex-1">
          {stages.map((s, si) => {
            const list = deals.filter((d) => d.stage === si && `${d.name} ${d.client}`.toLowerCase().includes(q.toLowerCase()));
            return (
              <div key={s} className="kanban-col">
                <div className="flex justify-between text-xs font-semibold"><span>{s}</span><span>{list.length}</span></div>
                {list.map((d) => (
                  <div key={d.id} className="kanban-card">
                    <b>{d.name}</b>
                    <p className="text-muted-foreground">{d.client}</p>
                    <div className="flex justify-between items-center mt-2">
                      <span>${d.value.toFixed(2)}</span>
                      {si < stages.length - 1 && (
                        <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => setDeals((all) => all.map((x) => x.id === d.id ? { ...x, stage: si + 1 } : x))}>Avanzar →</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function WorkOrders() {
  const [tab, setTab] = useState("Listado de Órdenes");
  return (
    <>
      <PageHeader title="Órdenes de Trabajo" subtitle="Control de servicios técnicos" />
      <div className="kpi-grid">
        <Kpi tone="red" value="0" label="Pendientes" icon={<Clock />} />
        <Kpi tone="celeste" value="0" label="En proceso" icon={<RefreshCw />} />
        <Kpi tone="green" value="0" label="Completadas" icon={<CheckCircle2 />} />
        <Kpi tone="purple" value="0" label="Facturadas" icon={<DollarSign />} />
      </div>
      <section className="panel">
        <div className="tab-row" role="tablist">
          {["Listado de Órdenes", "Campos Creados", "Plantillas", "+ Nueva Orden"].map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => (t.startsWith("+") ? later("Nueva orden") : setTab(t))}>{t}</button>
          ))}
        </div>
        <div className="filter-bar">
          <label>Fecha Desde<Input type="date" /></label>
          <label>Fecha Hasta<Input type="date" /></label>
          <ToneButton tone="blue" onClick={() => toast.success("Filtro aplicado")}>Filtrar</ToneButton>
          <ToneButton tone="gray" onClick={() => toast.success("Mostrando todas")}>Mostrar Todas</ToneButton>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>N° Orden</th><th>Cliente / Descripción</th><th>Estado</th><th>Acciones</th></tr></thead>
          </table>
        </div>
        <div className="empty-state"><h3>{tab === "Listado de Órdenes" ? "No hay órdenes de trabajo" : `Sin ${tab.toLowerCase()}`}</h3></div>
      </section>
    </>
  );
}

function ElectronicInvoices() {
  const { data } = useEqsoft();
  const [tab, setTab] = useState("VENTAS");
  const [range, setRange] = useState(() => monthRange()); // NUEVO: mes en curso por defecto
  const rangeError = dateRangeError(range.from, range.to); // NUEVO
  const inRange = rangeError ? [] : filterInvoicesByDate(data.invoices, range.from, range.to); // NUEVO
  const totals = invoiceTotals(inRange); // NUEVO: solo facturas filtradas y no anuladas
  const rows = tab === "VENTAS" ? inRange : [];
  return (
    <>
      <PageHeader title="Facturas Electrónicas" subtitle="Comprobantes simulados (no se envían al SRI)" actions={
        <><ToneButton tone="blue" onClick={() => later("Enviar lote")}>Enviar Lote</ToneButton>
        <ToneButton tone="orange" onClick={() => later("Correo lote")}>Correo Lote</ToneButton></>} />
      <div className="tone-dark rounded-lg p-5 mb-5 text-center font-bold tracking-wide">
        ¡GRACIAS A EQSOFT HAS EMITIDO [ {data.invoices.length} ] DOCUMENTOS ELECTRÓNICOS!
      </div>
      <section className="panel">
        <div className="filter-bar">
          {/* NUEVO: campos controlados; antes eran valores fijos sin efecto */}
          <label>Desde<Input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
          <label>Hasta<Input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
          {sel(["Matriz"], "Sucursal")}
          {sel(["Ventas"], "Documento")}
          <ToneButton tone="green" onClick={() => setRange(monthRange())}>Mes en curso</ToneButton>
          {/* NUEVO: PDF con el mismo rango y los mismos totales que la pantalla */}
          <Button
            variant="outline"
            disabled={!!rangeError || totals.count === 0}
            onClick={() => {
              if (!openReportPdf(salesReport(data, range, new Date().toLocaleString("es-EC"))))
                toast.error("El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes para este sitio.");
            }}
          >
            Exportar PDF
          </Button>
        </div>
        {rangeError && <p role="alert" className="px-4 pt-2 text-sm text-destructive">{rangeError}</p>}
        <div className="tab-row" role="tablist">
          {["VENTAS", "RETENCIONES", "NOTAS DE CRÉDITO", "GUÍAS DE REMISIÓN", "LIQUIDACIÓN DE COMPRA"].map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
        {tab === "VENTAS" && !rangeError && (
          <p className="px-4 pt-3 text-sm" aria-live="polite">
            {rows.length} resultado{rows.length === 1 ? "" : "s"} · {totals.count} emitida{totals.count === 1 ? "" : "s"} sin anular · Base {money(totals.subtotal)} · IVA {money(totals.tax)} · Total {money(totals.total)}
          </p>
        )}
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr>{["Acción", "Fecha", "#Factura", "Estado", "Cliente", "Sucursal", "Clave Acceso", "Base IVA 15%", "Base IVA 5%", "Base DIFERENCIADO", "Base IVA 0%", "Monto IVA"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((inv) => (
                <tr key={inv.id}>
                  <td><Button asChild size="sm" className="tone-blue"><Link to="/documentos">Ver</Link></Button></td>
                  <td>{new Date(inv.date).toLocaleDateString("es-EC")}</td><td>{inv.number}</td>
                  {/* NUEVO: las anuladas se marcan en vez de mostrarse como emitidas */}
                  <td>{inv.status === "Anulada" ? <span className="status">Anulada</span> : <span className="status warning">Simulada</span>}</td>
                  <td>{inv.customer}</td><td>Matriz</td>
                  <td>—</td><td>${inv.subtotal.toFixed(2)}</td><td>$0.00</td><td>$0.00</td><td>$0.00</td><td>${inv.tax.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(tab !== "VENTAS" || !rows.length) && <div className="empty-state"><h3>No hay documentos en este periodo</h3></div>}
      </section>
    </>
  );
}

export function FirmaDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto p-0 border-0 [&>button:last-child]:hidden">
        <div className="relative tone-dark">
          <img src={firmaImg} alt="Dos profesionales firmando en una tablet" width={1280} height={768} className="absolute inset-0 w-full h-full object-cover opacity-40" />
          <div className="relative p-6">
            <div className="flex justify-between items-start">
              <div className="brand-name text-primary-foreground!">E<b>Q</b>SOFT</div>
              <Button size="icon" className="tone-red" aria-label="Cerrar" onClick={() => onOpenChange(false)}><X /></Button>
            </div>
            <DialogTitle className="text-2xl font-extrabold mt-2 text-center">¡FIRMA ELECTRÓNICA AL INSTANTE!</DialogTitle>
            <DialogDescription className="text-center text-highlight font-bold text-lg mt-1">¡OBTÉNLA EN SÓLO 5 MINUTOS!</DialogDescription>
            <div className="grid gap-4 mt-4 md:grid-cols-[2fr_3fr] items-start">
            <table className="price-table">
              <thead><tr><th>VIGENCIA</th><th>PRECIO (IVA INCLUIDO)</th></tr></thead>
              <tbody>{firmaPrices.map(([v, p]) => <tr key={v}><td>{v}</td><td>${p} USD</td></tr>)}</tbody>
            </table>
            <section className="min-w-0 mt-1 rounded-lg bg-card text-card-foreground p-4">
              <div className="flex justify-between items-center gap-3 flex-wrap">
                <h3 className="font-bold text-base">Solicitudes de firma electrónica</h3>
                <Button size="sm" className="tone-orange border-0" onClick={() => later("Solicitar firma electrónica")}><Plus />Solicitar firma electrónica</Button>
              </div>
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-sm">
                  <thead className="text-left">
                    <tr><th className="p-2">N.°</th><th className="p-2">Fecha de solicitud</th><th className="p-2">Solicitante</th><th className="p-2">Vigencia</th><th className="p-2">Estado</th></tr>
                  </thead>
                  <tbody>
                    <tr><td colSpan={5} className="p-4 text-center text-muted-foreground">No existen solicitudes registradas.</td></tr>
                  </tbody>
                </table>
              </div>
            </section>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FirmaPage() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <PageHeader title="Obtén tu firma!" subtitle="Firma electrónica" actions={<ToneButton tone="green" onClick={() => setOpen(true)}>Ver precios</ToneButton>} />
      <FirmaDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export const customScreens: Record<string, () => ReactNode> = {
  ...salesCustomScreens,
  ...purchaseCustomScreens,
  ...servicesCustomScreens,
  ...digitalMenuCustomScreens,
  ...auditCustomScreens, // NUEVO (auditoría)
  ...warehouseCustomScreens,
  ...accountingProductionCustomScreens,
  ...hrCustomScreens,
  ...smartReportCustomScreens,
  ...backupCustomScreens,
  ...toolsCustomScreens,
  ...configCustomScreens,
  ...extrasCustomScreens,
  "obten-tu-firma": FirmaPage,
  "clientes-reportes": ClientReports,
  "clientes-configuracion": WhatsappConfig,
  "clientes-historical-chats": Chats,
  crm: Crm,
  "ordenes-de-trabajo": WorkOrders,
  "documentos-sri-facturas-electronicas": ElectronicInvoices,
};
