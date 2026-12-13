import { useState, type FormEvent } from "react";
import { Package, Plus, Search, Download, Pencil, Power } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useEqsoft } from "./store";
import { isReadOnlyFor, useCurrentUser } from "./auth"; // NUEVO: solo lectura para el mesero
import {
  money,
  saveProduct,
  setProductActive,
  isProductActive,
  minStockOf,
  taxRateOf,
  TAX_RATES,
  type Product,
  type ProductInput,
  isRestaurantDish, // NUEVO
} from "./model";
import { PageHeader } from "./page";

export function downloadFile(name: string, content: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const csv = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;

// Formulario de alta y edición. El stock sólo se fija al crear; después cambia con compras y ventas.
function ProductForm({
  editing,
  onSave,
  onCancel,
}: {
  editing: Product | null;
  onSave: (input: ProductInput) => void;
  onCancel: () => void;
}) {
  const [code, setCode] = useState(editing?.code ?? "");
  const [name, setName] = useState(editing?.name ?? "");
  const [category, setCategory] = useState(editing?.category ?? "");
  const [price, setPrice] = useState(editing ? String(editing.price) : "");
  const [taxRate, setTaxRate] = useState(String(editing ? taxRateOf(editing) : 15));
  const [minStock, setMinStock] = useState(String(editing ? minStockOf(editing) : 5));
  const [stock, setStock] = useState("0");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSave({
      code,
      name,
      category,
      price: Number(price),
      taxRate: Number(taxRate),
      minStock: Number(minStock),
      ...(editing ? {} : { stock: Number(stock) }),
    });
  };

  return (
    <form onSubmit={submit}>
      <div className="form-grid">
        <label>
          Código
          <Input value={code} onChange={(e) => setCode(e.target.value)} maxLength={30} placeholder="PRD-006" />
        </label>
        <label>
          Categoría
          <Input value={category} onChange={(e) => setCategory(e.target.value)} maxLength={50} placeholder="General" />
        </label>
        <label className="wide">
          Nombre del producto
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        </label>
        <label>
          Precio sin IVA ($)
          <Input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label>
          IVA
          <select className="native-select" value={taxRate} onChange={(e) => setTaxRate(e.target.value)}>
            {TAX_RATES.map((r) => (
              <option key={r} value={r}>
                {r}%
              </option>
            ))}
          </select>
        </label>
        <label>
          Stock mínimo (alerta)
          <Input type="number" min="0" step="1" value={minStock} onChange={(e) => setMinStock(e.target.value)} />
        </label>
        {editing ? (
          <label>
            Stock actual
            <Input value={`${editing.stock} uds. (se ajusta con compras y ventas)`} readOnly />
          </label>
        ) : (
          <label>
            Stock inicial
            <Input type="number" min="0" step="1" value={stock} onChange={(e) => setStock(e.target.value)} />
          </label>
        )}
      </div>
      <div className="form-actions">
        <Button variant="outline" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">
          <Plus />
          {editing ? "Guardar cambios" : "Guardar producto"}
        </Button>
      </div>
    </form>
  );
}

export function Products() {
  const { data, setData, ready } = useEqsoft();
  const user = useCurrentUser(); // NUEVO
  const readOnly = isReadOnlyFor(user, "productos"); // NUEVO: el mesero solo consulta
  // NUEVO: el mesero solo ve los productos del restaurante; el resto ve el catálogo completo.
  const catalog = user?.role === "mesero" ? data.products.filter(isRestaurantDish) : data.products;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [category, setCategory] = useState("Todas");
  const filtered = catalog.filter(
    (p) =>
      `${p.name} ${p.code}`.toLowerCase().includes(query.toLowerCase()) &&
      (category === "Todas" || p.category === category),
  );

  const openNew = () => {
    if (readOnly) return;
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (p: Product) => {
    if (readOnly) return;
    setEditing(p);
    setOpen(true);
  };
  const save = (input: ProductInput) => {
    if (readOnly) return;
    try {
      setData(saveProduct(data, input, editing?.id));
      setOpen(false);
      toast.success(editing ? "Producto actualizado" : "Producto creado correctamente");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el producto.");
    }
  };
  const toggle = (p: Product) => {
    if (readOnly) return;
    const active = !isProductActive(p);
    setData(setProductActive(data, p.id, active));
    toast.success(active ? "Producto activado" : "Producto inactivado", {
      description: active ? "Vuelve a estar disponible para vender y comprar." : "Ya no aparece para vender ni comprar.",
    });
  };

  return (
    <>
      <PageHeader
        title="Productos"
        subtitle={readOnly ? "Consulta de precios y disponibilidad. Solo lectura." : "Tu inventario organizado, siempre al día."}
        actions={
          readOnly ? undefined : (
            <Button onClick={openNew} disabled={!ready}>
              <Plus />
              Nuevo producto
            </Button>
          )
        }
      />
      <div className="report-grid">
        <section className="panel report-stat">
          <p>Productos registrados</p>
          <strong>{catalog.length}</strong>
        </section>
        <section className="panel report-stat">
          <p>Unidades en inventario</p>
          <strong>{catalog.reduce((s, p) => s + p.stock, 0)}</strong>
        </section>
        <section className="panel report-stat">
          <p>Valor del inventario</p>
          <strong>{money(catalog.reduce((s, p) => s + p.stock * p.price, 0))}</strong>
        </section>
      </div>
      <section className="panel">
        <div className="table-toolbar">
          <div className="search-field">
            <Search />
            <Input
              placeholder="Buscar por nombre o código…"
              aria-label="Buscar productos"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <select
              aria-label="Filtrar categoría"
              className="border rounded-md text-xs px-2 bg-card"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>Todas</option>
              {[...new Set(catalog.map((p) => p.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadFile(
                  "productos.csv",
                  "Código,Nombre,Categoría,Stock,Stock mínimo,IVA,Precio,Estado\n" +
                    filtered
                      .map((p) =>
                        [
                          p.code,
                          p.name,
                          p.category,
                          p.stock,
                          minStockOf(p),
                          taxRateOf(p),
                          p.price,
                          isProductActive(p) ? "Activo" : "Inactivo",
                        ]
                          .map(csv)
                          .join(","),
                      )
                      .join("\n"),
                )
              }
            >
              <Download />
              Exportar
            </Button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Acción</th>
                <th>Código</th>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Mínimo</th>
                <th>IVA</th>
                <th>Precio</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const low = p.stock <= minStockOf(p);
                const label = !isProductActive(p)
                  ? "Inactivo"
                  : p.stock === 0
                    ? "Agotado"
                    : low
                      ? "Stock bajo"
                      : "Disponible";
                return (
                  <tr key={p.id} className={isProductActive(p) ? "" : "opacity-60"}>
                    <td>
                      {readOnly ? (
                        <span className="text-muted-foreground text-xs">Solo consulta</span>
                      ) : (
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          className="tone-green border-0 h-7 w-7"
                          title="Editar"
                          aria-label={`Editar ${p.name}`}
                          onClick={() => openEdit(p)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          size="icon"
                          className={`${isProductActive(p) ? "tone-orange" : "tone-blue"} border-0 h-7 w-7`}
                          title={isProductActive(p) ? "Inactivar" : "Activar"}
                          aria-label={`${isProductActive(p) ? "Inactivar" : "Activar"} ${p.name}`}
                          onClick={() => toggle(p)}
                        >
                          <Power />
                        </Button>
                      </div>
                      )}
                    </td>
                    <td className="text-muted-foreground">{p.code}</td>
                    <td className="font-medium">{p.name}</td>
                    <td>{p.category}</td>
                    <td>{p.stock} uds.</td>
                    <td>{minStockOf(p)}</td>
                    <td>{taxRateOf(p)}%</td>
                    <td className="font-semibold">{money(p.price)}</td>
                    <td>
                      <span className={`status ${low && isProductActive(p) ? "warning" : ""}`}>
                        <span className="status-dot" />
                        {label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Package />
            <h3>No se encontraron productos</h3>
            <p>Prueba con otro nombre o código.</p>
          </div>
        )}
        <div className="table-foot">{filtered.length} productos · Precios sin IVA</div>
      </section>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{editing ? "Editar producto" : "Crear nuevo producto"}</DialogTitle>
          <DialogDescription>
            {editing ? "Cambia los datos del producto." : "Completa los datos para agregarlo a tu inventario."}
          </DialogDescription>
          <ProductForm key={editing?.id ?? "new"} editing={editing} onSave={save} onCancel={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
