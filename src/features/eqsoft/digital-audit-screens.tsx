import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { FileDigit, QrCode, Settings, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { DataScreenConfig, Row, Tone } from "./data-screen";
import { PageHeader } from "./page";
import { slugify } from "./navigation";

/* ------------------------------------------------------------------ */
/* Menú Digital                                                        */
/* ------------------------------------------------------------------ */

export const digitalMenuTableScreens: Record<string, DataScreenConfig> = {
  "menu-digital-configuracion": {
    title: "Configuración del Menú Digital",
    subtitle: "Parámetros que se muestran al cliente",
    columns: ["Parámetro", "Valor", "Visible"],
    rows: [
      ["Nombre del local", "COMERCIAL DEMO", "Sí"],
      ["Moneda", "USD", "Sí"],
      ["Mostrar IVA", "Sí (15%)", "Sí"],
      ["Mostrar fotos de productos", "No", "No"],
      ["Pedidos en línea", "No", "No"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir parámetro", tone: "green", add: true }],
    addLabel: "Añadir parámetro",
  },
};

const digitalSubModules: { label: string; tone: Tone }[] = [
  { label: "Configuración", tone: "blue" },
  { label: "Generar QR", tone: "purple" },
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

function DigitalMenuOverview() {
  const cfg = digitalMenuTableScreens["menu-digital-configuracion"]!;
  const initial = cfg.rows.map((r, i) => {
    const row = { __id: String(i + 1) } as Row;
    cfg.columns.forEach((col, j) => (row[col] = r[j] ?? ""));
    return row;
  });
  const { value: params } = useLocalStorage<Row[]>("eqsoft-screen-menu-digital-configuracion-v2", initial);
  const visible = params.filter((p) => p["Visible"] === "Sí").length;

  return (
    <>
      <PageHeader title="Menú Digital" subtitle="Carta digital para tus clientes" />
      <div className="kpi-grid">
        <Kpi tone="blue" value={String(params.length)} label="Parámetros configurados" icon={<Settings />} />
        <Kpi tone="green" value={String(visible)} label="Parámetros visibles" icon={<FileDigit />} />
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Accesos rápidos</h2>
            <p>Módulos del menú digital</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 p-4">
          {digitalSubModules.map((m) => (
            <Button key={m.label} asChild size="sm" className={`tone-${m.tone} border-0`}>
              <Link to="/modulo/$slug" params={{ slug: slugify(`Menú Digital ${m.label}`) }}>
                {m.label}
              </Link>
            </Button>
          ))}
        </div>
      </section>
    </>
  );
}

/* QR de demostración: patrón determinista a partir del texto (no es un QR válido para escanear). */
function demoPattern(text: string, size = 21) {
  let seed = 0;
  for (const ch of text) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const cells: boolean[][] = [];
  for (let y = 0; y < size; y++) {
    cells[y] = [];
    for (let x = 0; x < size; x++) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      cells[y]![x] = (seed >>> 16) % 2 === 0;
    }
  }
  const finder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const edge = y === 0 || y === 6 || x === 0 || x === 6;
        const core = y >= 2 && y <= 4 && x >= 2 && x <= 4;
        cells[oy + y]![ox + x] = edge || core;
      }
  };
  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);
  return cells;
}

function GenerateQr() {
  const [place, setPlace] = useState("Mesa 1");
  const [url, setUrl] = useState("https://menu.comercialdemo.ec");
  const [generated, setGenerated] = useState<{ place: string; url: string } | null>(null);
  const { value: history, update: setHistory } = useLocalStorage<{ id: string; place: string; url: string }[]>("eqsoft-qr-history-v1", []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!place.trim() || !url.trim()) {
      toast.error("Completa el lugar y el enlace.");
      return;
    }
    const item = { place: place.trim(), url: url.trim() };
    setGenerated(item);
    setHistory((prev) => [{ id: crypto.randomUUID(), ...item }, ...prev].slice(0, 10));
    toast.success("QR generado (simulado)");
  };

  const pattern = useMemo(() => (generated ? demoPattern(generated.url + generated.place) : null), [generated]);

  return (
    <>
      <PageHeader title="Generar QR" subtitle="Código QR para la carta digital (simulado)" />
      <div className="pos-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Datos del código</h2>
              <p>Un QR por mesa o punto de atención</p>
            </div>
            <QrCode className="text-primary" size={20} />
          </div>
          <form onSubmit={submit} className="p-4 grid gap-3">
            <label className="text-xs font-medium grid gap-2">
              Lugar o mesa
              <Input aria-label="Lugar o mesa" value={place} maxLength={60} onChange={(e) => setPlace(e.target.value)} />
            </label>
            <label className="text-xs font-medium grid gap-2">
              Enlace de la carta
              <Input aria-label="Enlace de la carta" value={url} maxLength={120} onChange={(e) => setUrl(e.target.value)} />
            </label>
            <Button type="submit" className="mt-2">
              <QrCode /> Generar QR
            </Button>
          </form>
        </section>

        <section className="panel self-start">
          <div className="panel-heading">
            <div>
              <h2>Vista previa</h2>
              <p>{generated ? generated.place : "Aún no has generado un QR"}</p>
            </div>
          </div>
          <div className="p-4 flex flex-col items-center gap-3">
            {pattern ? (
              <>
                <svg viewBox="0 0 21 21" width="220" height="220" role="img" aria-label={`QR simulado para ${generated?.place}`} className="bg-card text-foreground rounded-md p-2 border">
                  {pattern.map((row, y) =>
                    row.map((on, x) =>
                      on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null,
                    ),
                  )}
                </svg>
                <p className="text-xs text-muted-foreground break-all text-center">{generated?.url}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => toast.success("Enlace copiado (simulado)")}>
                    <Copy /> Copiar enlace
                  </Button>
                  <Button size="sm" className="tone-green border-0" onClick={() => toast.info("Descarga disponible en una próxima fase.")}>
                    <Download /> Descargar
                  </Button>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <QrCode />
                <h3>Sin vista previa</h3>
                <p>Completa los datos y genera el código.</p>
              </div>
            )}
          </div>
          {history.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Lugar</th>
                    <th>Enlace</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td>{h.place}</td>
                      <td className="break-all">{h.url}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export const digitalMenuCustomScreens: Record<string, () => ReactNode> = {
  "menu-digital": DigitalMenuOverview,
  "menu-digital-generar-qr": GenerateQr,
};

/* ------------------------------------------------------------------ */
/* Auditorías                                                          */
/* ------------------------------------------------------------------ */

export const auditTableScreens: Record<string, DataScreenConfig> = {
  auditorias: {
    title: "Auditorías",
    subtitle: "Revisiones internas de ventas, inventario y caja",
    columns: ["Fecha", "Área", "Auditor", "Hallazgos", "Estado"],
    rows: [
      ["2026-12-08", "Caja", "Luis Vera", "Sin novedades", "Cerrada"],
      ["2026-12-09", "Bodega", "Andrea Molina", "Producto sin etiqueta", "Abierta"],
      ["2026-12-01", "Inventario", "Andrea Molina", "2 diferencias de stock", "Cerrada"],
      ["2026-12-05", "Caja", "Luis Vera", "Sin novedades", "Cerrada"],
      ["2026-12-08", "Facturación", "Andrea Molina", "1 factura sin comprobante", "En revisión"],
    ],
    actions: ["view", "approve", "reject", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva auditoría", tone: "dark", add: true }],
    addLabel: "Registrar auditoría",
    dateFilters: true,
  },
};
