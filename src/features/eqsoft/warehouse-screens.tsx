import { useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Warehouse, Package, Boxes, DollarSign, PackageX, Percent, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DataScreenConfig, Tone } from "./data-screen";
import { PageHeader } from "./page";
import { useEqsoft } from "./store";
import { money } from "./model";
import { slugify } from "./navigation";

/* ------------------------------------------------------------------ */
/* Submódulos de Almacén con tablas (alta, edición, vista, eliminar)   */
/* ------------------------------------------------------------------ */

export const warehouseTableScreens: Record<string, DataScreenConfig> = {
  "almacen-clasificacion": {
    title: "Clasificación de Productos",
    columns: ["Código", "Nombre", "Descripción"],
    rows: [
      ["CL-01", "Equipos de cómputo", "Laptops, desktops y tablets"],
      ["CL-02", "Periféricos", "Mouse, teclados y monitores"],
      ["CL-03", "Impresión", "Impresoras y suministros"],
    ],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Añadir", tone: "green", add: true }],
    addLabel: "Añadir clasificación",
  },
  "almacen-categorias": {
    title: "Categorías",
    columns: ["Código", "Nombre", "Productos"],
    rows: [
      ["CAT-01", "Computación", "2"],
      ["CAT-02", "Accesorios", "2"],
      ["CAT-03", "Impresión", "1"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "blue", add: true }],
    addLabel: "Añadir categoría",
  },
  "almacen-precios": {
    title: "Lista de Precios",
    subtitle: "Precios base y mayoristas por producto",
    columns: ["Código", "Producto", "Precio base", "Precio mayorista"],
    rows: [
      ["PRD-001", "Laptop Lenovo ThinkPad E14", "850.00", "800.00"],
      ["PRD-002", "Mouse inalámbrico Logitech M185", "18.50", "16.00"],
      ["PRD-003", "Monitor Samsung 24 pulgadas", "189.90", "175.00"],
    ],
    actions: ["edit", "view"],
    buttons: [{ label: "+ Añadir", tone: "orange", add: true }],
    addLabel: "Añadir precio",
  },
  "almacen-descuentos": {
    title: "Descuentos",
    columns: ["Código", "Descripción", "Porcentaje", "Vigencia", "Estado"],
    rows: [
      ["DS-01", "Temporada de regreso a clases", "10%", "2026-12-31", "Activo"],
      ["DS-02", "Cliente frecuente", "5%", "2027-06-30", "Activo"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "red", add: true }],
    addLabel: "Añadir descuento",
  },
  "almacen-unidades-medidas": {
    title: "Unidades de Medida",
    columns: ["Código", "Unidad", "Abreviatura"],
    rows: [
      ["UM-01", "Unidad", "u"],
      ["UM-02", "Caja", "cj"],
      ["UM-03", "Kilogramo", "kg"],
    ],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "celeste", add: true }],
    addLabel: "Añadir unidad",
  },
  "almacen-kardex": {
    title: "Kardex",
    subtitle: "Entradas y salidas por producto",
    columns: ["Fecha", "Producto", "Tipo", "Cantidad", "Saldo"],
    rows: [
      ["2026-12-07", "Monitor Samsung 24 pulgadas", "Salida", "3", "8"],
      ["2026-12-09", "Mouse inalámbrico Logitech M185", "Salida", "4", "48"],
      ["2026-12-01", "Laptop Lenovo ThinkPad E14", "Entrada", "15", "15"],
      ["2026-12-06", "Laptop Lenovo ThinkPad E14", "Salida", "3", "12"],
      ["2026-12-02", "Mouse inalámbrico Logitech M185", "Entrada", "50", "50"],
    ],
    actions: ["view", "delete"],
    buttons: [{ label: "+ Registrar", tone: "blue", add: true }],
    addLabel: "Registrar movimiento",
    dateFilters: true,
  },
  "almacen-movimientos": {
    title: "Movimientos de Almacén",
    columns: ["Fecha", "Producto", "Tipo", "Cantidad", "Motivo"],
    rows: [
      ["2026-12-09", "Teclado mecánico Redragon K552", "Ingreso", "10", "Compra a proveedor"],["2026-12-04", "Monitor Samsung 24 pulgadas", "Ajuste", "-1", "Producto dañado"]],
    actions: ["edit", "delete"],
    buttons: [{ label: "+ Añadir", tone: "blue", add: true }],
    addLabel: "Añadir movimiento",
    dateFilters: true,
  },
  "almacen-devoluciones": {
    title: "Devoluciones",
    columns: ["Fecha", "Factura", "Cliente", "Producto", "Cantidad", "Motivo"],
    rows: [["2026-12-08", "001-001-000000119", "María Fernanda López", "Mouse inalámbrico Logitech M185", "1", "Cambio por defecto"]],
    actions: ["view", "edit", "delete"],
    actionPosition: "end",
    actionLabel: "Acciones",
    buttons: [{ label: "+ Nueva devolución", tone: "orange", add: true }],
    addLabel: "Registrar devolución",
    dateFilters: true,
  },
  "almacen-control-de-serie": {
    title: "Control de Series",
    columns: ["Serie", "Producto", "Estado", "Ubicación"],
    rows: [
      ["SAM-24-0007", "Monitor Samsung 24 pulgadas", "Vendido", "Cliente"],
      ["LNV-E14-0001", "Laptop Lenovo ThinkPad E14", "Disponible", "Matriz"],
      ["LNV-E14-0002", "Laptop Lenovo ThinkPad E14", "Vendida", "—"],
    ],
    actions: ["view", "edit", "delete"],
    buttons: [{ label: "+ Añadir serie", tone: "dark", add: true }],
    addLabel: "Añadir serie",
  },
  "almacen-transportistas": {
    title: "Transportistas",
    columns: ["Nombre", "RUC", "Teléfono", "Placa"],
    rows: [["Carlos Mendoza", "1712345670001", "0998765432", "PCX-1234"]],
    actions: ["edit", "view", "delete"],
    buttons: [{ label: "+ Añadir", tone: "purple", add: true }],
    addLabel: "Añadir transportista",
  },
};

const warehouseSubModules: { label: string; tone: Tone; to?: "/productos" }[] = [
  { label: "Clasificación", tone: "green" },
  { label: "Categorías", tone: "blue" },
  { label: "Precios", tone: "orange" },
  { label: "Descuentos", tone: "red" },
  { label: "Unidades Medidas", tone: "celeste" },
  { label: "Ajustar Precios", tone: "purple" },
  { label: "Kardex", tone: "blue" },
  { label: "Movimientos", tone: "gray" },
  { label: "Devoluciones", tone: "orange" },
  { label: "Existencia", tone: "green", to: "/productos" },
  { label: "Control de Serie", tone: "dark" },
  { label: "Transportistas", tone: "purple" },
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

function WarehouseOverview() {
  const { data } = useEqsoft();
  const units = data.products.reduce((s, p) => s + p.stock, 0);
  const value = data.products.reduce((s, p) => s + p.stock * p.price, 0);
  const lowStock = data.products.filter((p) => p.stock <= (p.minStock ?? 5)).length;

  return (
    <>
      <PageHeader title="Almacén" subtitle="Inventario, precios y movimientos de productos" />
      <div className="kpi-grid">
        <Kpi tone="blue" value={String(data.products.length)} label="Productos" icon={<Package />} />
        <Kpi tone="green" value={String(units)} label="Unidades en stock" icon={<Boxes />} />
        <Kpi tone="celeste" value={money(value)} label="Valor del inventario" icon={<DollarSign />} />
        <Kpi tone="orange" value={String(lowStock)} label="Productos con stock bajo" icon={<PackageX />} />
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Accesos rápidos</h2>
            <p>Módulos de almacén</p>
          </div>
          <Warehouse className="text-primary" size={20} />
        </div>
        <div className="flex flex-wrap gap-2 p-4">
          {warehouseSubModules.map((m) => (
            <Button key={m.label} asChild size="sm" className={`tone-${m.tone} border-0`}>
              {m.to ? (
                <Link to={m.to}>{m.label}</Link>
              ) : (
                <Link to="/modulo/$slug" params={{ slug: slugify(`Almacén ${m.label}`) }}>
                  {m.label}
                </Link>
              )}
            </Button>
          ))}
        </div>
      </section>
    </>
  );
}

/* Ajustar Precios: cambia el precio real de los productos de la app. */
function AdjustPrices() {
  const { data, setData } = useEqsoft();
  const categories = useMemo(() => ["Todas", ...new Set(data.products.map((p) => p.category))], [data.products]);
  const [category, setCategory] = useState("Todas");
  const [percent, setPercent] = useState("10");

  const factor = 1 + (Number(percent) || 0) / 100;
  const affected = data.products.filter((p) => category === "Todas" || p.category === category);
  const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

  const apply = () => {
    const pct = Number(percent);
    if (!Number.isFinite(pct) || pct <= -100) {
      toast.error("Ingresa un porcentaje válido (mayor que -100).");
      return;
    }
    setData({
      ...data,
      products: data.products.map((p) =>
        category === "Todas" || p.category === category
          ? { ...p, price: round(p.price * factor) }
          : p,
      ),
    });
    toast.success(`Precios actualizados (${pct > 0 ? "+" : ""}${pct}%)`);
  };

  return (
    <>
      <PageHeader title="Ajustar Precios" subtitle="Aumenta o reduce precios por categoría" />
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Ajuste masivo</h2>
            <p>Usa un valor negativo para reducir precios</p>
          </div>
          <Percent className="text-primary" size={20} />
        </div>
        <div className="p-4 flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium grid gap-2">
            Categoría
            <select
              aria-label="Categoría a ajustar"
              className="native-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium grid gap-2">
            Porcentaje (%)
            <Input
              aria-label="Porcentaje de ajuste"
              type="number"
              step="0.5"
              className="w-32"
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
            />
          </label>
          <Button onClick={apply} className="tone-green border-0">
            <Save /> Aplicar ajuste
          </Button>
        </div>
      </section>
      <section className="panel mt-6">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Precio actual</th>
                <th>Precio ajustado</th>
              </tr>
            </thead>
            <tbody>
              {affected.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td>{money(p.price)}</td>
                  <td>{money(round(p.price * factor))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export const warehouseCustomScreens: Record<string, () => ReactNode> = {
  almacen: WarehouseOverview,
  "almacen-ajustar-precios": AdjustPrices,
};
