import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Gift, PackageCheck, Megaphone, MonitorSmartphone, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
/* Extras                                                              */
/* ------------------------------------------------------------------ */

export const extrasTableScreens: Record<string, DataScreenConfig> = {
  "extras-obsequios": {
    title: "Obsequios",
    columns: ["Código", "Obsequio", "Disponibles", "Motivo"],
    rows: [
      ["OB-01", "Mouse inalámbrico", "10", "Compra mayor a $200"],
      ["OB-02", "Funda para laptop", "5", "Cliente frecuente"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir obsequio", tone: "green", add: true }],
    addLabel: "Añadir obsequio",
  },
  "extras-entregados": {
    title: "Obsequios Entregados",
    columns: ["Fecha", "Cliente", "Obsequio", "Cantidad", "Responsable"],
    rows: [
      ["2026-12-08", "Comercial Andina S.A.", "Mouse inalámbrico", "2", "Luis Vera"],["2026-12-06", "María Fernanda López", "Mouse inalámbrico", "1", "Andrea Molina"]],
    actions: ["view", "delete"],
    buttons: [{ label: "+ Registrar entrega", tone: "blue", add: true }],
    addLabel: "Registrar entrega",
    dateFilters: true,
  },
};

const extrasSubModules: { label: string; tone: Tone }[] = [
  { label: "Obsequios", tone: "green" },
  { label: "Entregados", tone: "blue" },
  { label: "Banner", tone: "orange" },
];

function ExtrasOverview() {
  const gifts = useTable("extras-obsequios", extrasTableScreens["extras-obsequios"]!);
  const delivered = useTable("extras-entregados", extrasTableScreens["extras-entregados"]!);
  return (
    <>
      <PageHeader title="Extras" subtitle="Obsequios y mensaje destacado" />
      <div className="kpi-grid">
        <Kpi tone="green" value={String(gifts.length)} label="Tipos de obsequio" icon={<Gift />} />
        <Kpi tone="blue" value={String(delivered.length)} label="Entregas registradas" icon={<PackageCheck />} />
      </div>
      <QuickLinks parent="Extras" items={extrasSubModules} />
    </>
  );
}

/* Banner: texto y color que se muestran en la parte superior de la app. */
type BannerConfig = { text: string; tone: Tone; active: boolean };
const bannerDefault: BannerConfig = { text: "Bienvenido a EQSOFT", tone: "blue", active: true };
const bannerTones: Tone[] = ["green", "blue", "orange", "red", "purple", "celeste", "dark", "gray"];

function BannerEditor() {
  const { value: banner, update } = useLocalStorage<BannerConfig>("eqsoft-banner-v1", bannerDefault);
  const set = (patch: Partial<BannerConfig>) => update((prev) => ({ ...prev, ...patch }));

  return (
    <>
      <PageHeader title="Banner" subtitle="Mensaje destacado para tu equipo" />
      <section className="panel">
        <div className="p-4 grid gap-4">
          <label className="text-xs font-medium grid gap-2">
            Texto del banner
            <Input aria-label="Texto del banner" value={banner.text} maxLength={120} onChange={(e) => set({ text: e.target.value })} />
          </label>
          <label className="text-xs font-medium grid gap-2 max-w-xs">
            Color
            <select aria-label="Color del banner" className="native-select" value={banner.tone} onChange={(e) => set({ tone: e.target.value as Tone })}>
              {bannerTones.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium flex items-center gap-2">
            <input type="checkbox" checked={banner.active} onChange={(e) => set({ active: e.target.checked })} />
            Mostrar banner en la aplicación
          </label>
        </div>
      </section>
      <section className="panel mt-6 p-4">
        <p className="text-xs text-muted-foreground mb-2">Vista previa</p>
        {banner.active && banner.text.trim() ? (
          <div className={`tone-${banner.tone} rounded-md px-4 py-3 text-sm font-semibold`} role="status">
            {banner.text}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">El banner está oculto.</p>
        )}
      </section>
    </>
  );
}

/* Muestra el banner configurado en la parte superior de la aplicación. */
export function AppBanner() {
  const { value: banner } = useLocalStorage<BannerConfig>("eqsoft-banner-v1", bannerDefault);
  if (!banner.active || !banner.text.trim()) return null;
  return (
    <div className={`tone-${banner.tone} px-4 py-2 text-center text-sm font-semibold`} role="status">
      {banner.text}
    </div>
  );
}

export const extrasCustomScreens: Record<string, () => ReactNode> = {
  extras: ExtrasOverview,
  "extras-banner": BannerEditor,
};

/* ------------------------------------------------------------------ */
/* Asistencia remota (solicitudes, sin conexión real)                  */
/* ------------------------------------------------------------------ */

export const remoteSupportScreens: Record<string, DataScreenConfig> = {
  "asistencia-remota": {
    title: "Asistencia Remota",
    subtitle: "Solicitudes de soporte",
    columns: ["Fecha", "Cliente", "Equipo", "Problema", "Estado"],
    rows: [
      ["2026-12-09", "Ferretería El Tornillo", "Impresora de bodega", "No imprime en red", "Pendiente"],["2026-12-08", "Comercial Andina S.A.", "PC de caja 2", "Sistema lento al facturar", "Atendida"]],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva solicitud", tone: "dark", add: true }],
    addLabel: "Registrar solicitud",
    dateFilters: true,
    banner: (
      <div className="flex items-start gap-2 rounded-md border px-4 py-3 text-xs text-muted-foreground mb-4">
        <Info size={15} className="mt-0.5 shrink-0" />
        <span>
          <MonitorSmartphone className="inline mr-1" size={13} />
          Prototipo: estas solicitudes se registran, pero no se conecta a ningún equipo. La conexión remota estará disponible en una próxima fase.
        </span>
      </div>
    ),
  },
};
